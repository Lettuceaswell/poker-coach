#!/usr/bin/env node
// Gauge-owned pool statistics. CLI: node tools/pool-stats.js --seats 8 --hands 20000 --seed S [--pool clubwpt] [--json out]
// Imports the real engine and bots (no re-implementation). Importable: poolStats({root, ...}).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(HERE, '..');

export function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export async function loadProduct(root = DEFAULT_ROOT) {
  const u = (f) => pathToFileURL(path.join(root, 'js', f)).href;
  const { Game } = await import(u('engine.js'));
  const bots = await import(u('bots.js'));
  return { Game, makeBot: bots.makeBot, decide: bots.decide, CLUB_PERSONAS: bots.CLUB_PERSONAS };
}

const pct = (n, d) => (d ? 100 * n / d : null);
const inBand = (v, [lo, hi], n, min) => (v != null && n >= min && v >= lo && v <= hi);

export async function poolStats({ root = DEFAULT_ROOT, seats = 8, hands = 20000, seed = 1, pool = null, cfg = null } = {}) {
  const C = cfg || await import(pathToFileURL(path.join(HERE, 'score/v7/pool-config.js')).href);
  const P = await loadProduct(root);
  if (pool === 'clubwpt' && !P.CLUB_PERSONAS) return { pool, unsupported: true, reason: 'pool unsupported: js/bots.js has no CLUB_PERSONAS' };
  const rng = mulberry32(seed);
  const gOpts = { sb: 5, bb: 10, rng };
  if (pool === 'clubwpt') gOpts.rake = { pct: C.RAKE.pct, capBB: C.RAKE.capBB };
  const g = new P.Game(gOpts);
  const taken = new Set();
  for (let i = 0; i < seats; i++) g.addPlayer({ ...(pool ? P.makeBot(taken, rng, { pool }) : P.makeBot(taken, rng)), stack: 1000 });
  const mk = () => ({ obs: 0, vpip: 0, pfr: 0, olOpp: 0, ol: 0, f3Opp: 0, f3Fold: 0, rivAct: 0, rivAgg: 0 });
  const A = {}; const arch = (k) => (A[k] ||= mk());
  const seatArch = g.players.map(p => p.persona);
  let flops = 0, multi = 0, showdowns = 0, rake = 0;
  for (let h = 0; h < hands; h++) {
    if (h > 0 && h % 250 === 0) { // new table: redraw every seat so the archetype mix is sampled over many tables
      const t2 = new Set();
      g.players.forEach((p, i) => { const b = pool ? P.makeBot(t2, rng, { pool }) : P.makeBot(t2, rng); p.persona = b.persona; p.name = b.name; seatArch[i] = b.persona; });
    }
    for (const p of g.players) p.stack = 1000;
    g.startHand();
    const vp = new Set(), pr = new Set(), acted = new Set();
    let raises = 0, opener = -1, pendOpener = -1, sawFlop = false;
    while (!g.handOver) {
      const s = g.toAct, st = g.street, a = arch(seatArch[s]);
      const d = P.decide(g, s, rng);
      if (st === 'preflop') {
        if (raises === 0 && !acted.has(s) && s !== g.sbI && s !== g.bbI) { a.olOpp++; if (d.type === 'call') a.ol++; }
        if (s === pendOpener) { a.f3Opp++; if (d.type === 'fold') a.f3Fold++; pendOpener = -1; }
        if (d.type === 'raise') { pr.add(s); vp.add(s); raises++; if (raises === 1) opener = s; else if (raises === 2) pendOpener = opener; }
        else if (d.type === 'call') vp.add(s);
        acted.add(s);
      } else if (st === 'river') { a.rivAct++; if (d.type === 'raise') a.rivAgg++; }
      g.act(d.type, d.to);
      if (!sawFlop && g.street === 'flop' && !g.handOver) { sawFlop = true; flops++; if (g.players.filter(p => !p.folded && !p.out).length >= 3) multi++; }
    }
    for (let s = 0; s < seats; s++) { const a = arch(seatArch[s]); a.obs++; if (vp.has(s)) a.vpip++; if (pr.has(s)) a.pfr++; }
    if (g.result.showdown) showdowns++;
    rake += g.result.rake || 0;
  }
  const sum = (keys, f) => keys.reduce((t, k) => t + (A[k]?.[f] || 0), 0);
  const all = Object.keys(A), fish = ['fish', 'bigfish'].filter(k => A[k]), passive = ['casual', 'fish', 'bigfish'].filter(k => A[k]);
  const T = { obs: sum(all, 'obs'), vpip: sum(all, 'vpip'), pfr: sum(all, 'pfr'), olOpp: sum(all, 'olOpp'), ol: sum(all, 'ol') };
  const stats = {
    vpip: { v: pct(T.vpip, T.obs), n: T.obs },
    pfr: { v: pct(T.pfr, T.obs), n: T.obs },
    openLimp: { v: pct(T.ol, T.olOpp), n: T.olOpp },
    multiway: { v: pct(multi, flops), n: flops },
    fishFoldTo3bet: { v: pct(sum(fish, 'f3Fold'), sum(fish, 'f3Opp')), n: sum(fish, 'f3Opp') },
    passiveRiverAggr: { v: pct(sum(passive, 'rivAgg'), sum(passive, 'rivAct')), n: sum(passive, 'rivAct') },
  };
  for (const k of Object.keys(stats)) { const s = stats[k]; s.band = C.BANDS[k]; s.minSample = C.MIN_SAMPLE[k]; s.inBand = inBand(s.v, C.BANDS[k], s.n, C.MIN_SAMPLE[k]); s.enoughSample = s.n >= C.MIN_SAMPLE[k]; }
  const byArchetype = {};
  for (const k of all) { const a = A[k]; byArchetype[k] = { seatHands: a.obs, seatShare: pct(a.obs, T.obs) / 100, vpip: pct(a.vpip, a.obs), pfr: pct(a.pfr, a.obs), openLimp: pct(a.ol, a.olOpp), foldTo3bet: pct(a.f3Fold, a.f3Opp), foldTo3betN: a.f3Opp, riverAggr: pct(a.rivAgg, a.rivAct), riverN: a.rivAct }; }
  return { pool, seats, hands, seed, rakeOption: pool === 'clubwpt', rakeTaken: rake, stats, byArchetype,
    mix: Object.fromEntries(all.map(k => [k, byArchetype[k].seatShare])), flops, showdownPct: pct(showdowns, hands) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
  const r = await poolStats({ seats: +arg('seats', 8), hands: +arg('hands', 20000), seed: +arg('seed', 1), pool: arg('pool', null), root: arg('root', DEFAULT_ROOT) });
  if (r.unsupported) console.log(r.reason);
  else {
    console.log(`pool=${r.pool || 'default bots'} seats=${r.seats} hands=${r.hands} seed=${r.seed}`);
    for (const [k, s] of Object.entries(r.stats)) console.log(`${k.padEnd(17)} ${s.v == null ? 'n/a' : s.v.toFixed(1)}  n=${s.n}  band ${s.band.join('-')}  ${s.inBand ? 'IN' : 'out'}${s.enoughSample ? '' : ' (sample too small)'}`);
    for (const [k, a] of Object.entries(r.byArchetype)) console.log(`  ${k.padEnd(8)} share ${(100 * a.seatShare).toFixed(1)}%  VPIP ${a.vpip.toFixed(1)} PFR ${a.pfr.toFixed(1)} limp ${a.openLimp == null ? '-' : a.openLimp.toFixed(1)} f3b ${a.foldTo3bet == null ? '-' : a.foldTo3bet.toFixed(0)}(n${a.foldTo3betN}) riv ${a.riverAggr == null ? '-' : a.riverAggr.toFixed(0)}`);
  }
  const out = arg('json', null);
  if (out) fs.writeFileSync(out, JSON.stringify(r, null, 1));
}
