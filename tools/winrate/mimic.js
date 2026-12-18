#!/usr/bin/env node
// I-247 The Mimic + SPEC Phase B #9 "Am I winning?" (gauge tools/score/v16-winrate/claims.md, frozen first).
// The copy: a steady regular ('reg' bot) at the ClubWPT 8-max table, except in the seven priced spots (tools/club-post-lessons.js
// hero()), where it makes that spot's mistake with probability p[id]. Same engine, pool, rake and spot rules as the rung prices.
//   node tools/winrate/mimic.js base  [--hands 1200000] [--workers 12]   -> data/winrate.json: W0 and c[id] (paired seeds)
//   node tools/winrate/mimic.js check [--hands 400000]  [--workers 12]   -> tools/score/v16-winrate/check.json: W1 (12 random p)
// Long: run in a systemd-run --user unit (CLAUDE.md).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Game } from '../../js/engine.js';
import { decide, makeBot, CLUB_MODEL_VERSION } from '../../js/bots.js';
import { MODEL } from '../../js/model.js';
import { hero, draw, mulberry32, SEATS, RAKE, ALL } from '../club-post-lessons.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const IDS = ALL.map(l => l.id);
const SEED0 = 7700000, CHUNK = 5000;

// one hand for the copy: p = {id: miss rate}; the mistake coin is drawn from its own stream so arms stay paired elsewhere
function playHand(p, seed, g) {
  g.rng = mulberry32(seed);
  const rngP = mulberry32(seed ^ 0x9e3779b9), rngB = mulberry32(seed + 7), rngM = mulberry32(seed ^ 0x51ed27);
  g.players.forEach((q, i) => { q.persona = i === 0 ? 'reg' : draw(rngP); q.pool = 'clubwpt'; q.stack = 1000; });
  g.startHand();
  const st = { raisedPre: false };
  while (!g.handOver) {
    const s = g.toAct;
    let d = null;
    if (s === 0) {
      const coin = rngM();
      for (const id of IDS) { // first spot that fires decides; rule unless the coin says mistake
        const rule = !(coin < (p[id] || 0));
        const probe = hero(g, 0, mulberry32(seed ^ (g.history.length + 1)), id, rule, st);
        if (probe.fired) { d = probe.d; break; }
      }
      d = d || decide(g, 0, rngB);
      if (g.street === 'preflop' && d.type === 'raise') st.raisedPre = true;
    } else d = decide(g, s, rngB);
    g.act(d.type, d.to);
  }
  return (g.players[0].stack - 100 * g.bb) / g.bb;
}
const mkGame = () => { const g = new Game({ sb: 5, bb: 10, rng: Math.random, rake: RAKE }); for (let i = 0; i < SEATS; i++) g.addPlayer({ ...makeBot(new Set(), mulberry32(i + 1), { pool: 'clubwpt' }), stack: 1000 }); return g; };

// arms: [{p}] played on the same seeds; returns per-arm sums and paired sums vs arm 0, in BB per hand
function runSlice(arms, from, count) {
  const games = arms.map(mkGame);
  const k = arms.length, sum = new Array(k).fill(0), sq = new Array(k).fill(0), dsum = new Array(k).fill(0), dsq = new Array(k).fill(0);
  for (let h = from; h < from + count; h++) {
    const net = arms.map((a, i) => playHand(a.p, SEED0 + h, games[i]));
    for (let i = 0; i < k; i++) { sum[i] += net[i]; sq[i] += net[i] ** 2; const d = net[i] - net[0]; dsum[i] += d; dsq[i] += d * d; }
  }
  return { sum, sq, dsum, dsq, n: count };
}

if (!isMainThread && workerData && workerData.tool === 'mimic') {
  parentPort.on('message', (m) => { if (m.done) process.exit(0); parentPort.postMessage(runSlice(m.arms, m.from, m.count)); });
} else if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const mode = process.argv[2] || 'base', W = +arg('--workers', 12), hands = +arg('--hands', mode === 'base' ? 1200000 : 400000);
  const run = async (arms) => {
    const tot = { sum: arms.map(() => 0), sq: arms.map(() => 0), dsum: arms.map(() => 0), dsq: arms.map(() => 0), n: 0 };
    const workers = Array.from({ length: W }, () => new Worker(fileURLToPath(import.meta.url), { workerData: { tool: 'mimic' } }));
    let issued = 0;
    await new Promise((res) => {
      let busy = 0;
      const next = (w) => { if (issued >= hands) { if (!busy) res(); return; } const from = issued; issued += CHUNK; busy++; w.postMessage({ arms, from, count: CHUNK }); };
      for (const w of workers) {
        w.on('message', (r) => { busy--; for (const k of ['sum', 'sq', 'dsum', 'dsq']) r[k].forEach((v, i) => { tot[k][i] += v; }); tot.n += r.n; process.stderr.write(`${tot.n}\r`); next(w); });
        w.on('error', (e) => { console.error(e); process.exit(1); });
        next(w);
      }
    });
    workers.forEach(w => w.postMessage({ done: 1 }));
    const n = tot.n, ci = (s, q) => { const m = s / n, sd = Math.sqrt(Math.max(0, q / n - m * m)); return { bb100: +(100 * m).toFixed(2), ci95: +(100 * 1.96 * sd / Math.sqrt(n)).toFixed(2) }; };
    return arms.map((_, i) => ({ abs: ci(tot.sum[i], tot.sq[i]), diff: ci(tot.dsum[i], tot.dsq[i]) })).map(x => ({ ...x, hands: n }));
  };
  const t0 = Date.now();
  if (mode === 'base') {
    const arms = [{ p: {} }, ...IDS.map(id => ({ p: { [id]: 1 } }))];
    const r = await run(arms);
    const doc = {
      v: 1, model: MODEL, clubModel: CLUB_MODEL_VERSION, built: new Date().toISOString().slice(0, 10), hands: r[0].hands,
      note: 'vs this table (pool model). The copy plays like a steady regular everywhere except the seven priced spots.',
      names: Object.fromEntries(ALL.map(l => [l.id, l.name])),
      w0: r[0].abs, // BB/100 hands with every spot played by the rule
      cost: Object.fromEntries(IDS.map((id, i) => [id, { bb100: +(-r[i + 1].diff.bb100).toFixed(2), ci95: r[i + 1].diff.ci95 }])), // what always making the mistake costs, BB/100 hands
    };
    fs.writeFileSync(path.join(ROOT, 'data/winrate.json'), JSON.stringify(doc, null, 1) + '\n');
    console.log(JSON.stringify(doc, null, 1));
  } else {
    const rng = mulberry32(20261218), arms = [{ p: {} }];
    for (let k = 0; k < 12; k++) arms.push({ p: Object.fromEntries(IDS.map(id => [id, +rng().toFixed(3)])) });
    const r = await run(arms);
    const out = arms.map((a, i) => ({ p: a.p, abs: r[i].abs, diffVsPerfect: r[i].diff }));
    fs.writeFileSync(path.join(ROOT, 'tools/score/v16-winrate/check.json'), JSON.stringify({ hands: r[0].hands, rows: out }, null, 1) + '\n');
    console.log(JSON.stringify(out.map(x => [x.abs, x.diffVsPerfect])));
  }
  console.error(`done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
