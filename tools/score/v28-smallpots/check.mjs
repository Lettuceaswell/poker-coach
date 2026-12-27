// Gauge v28-smallpots (bars in claims.md): node tools/score/v28-smallpots/check.mjs [spots=160] [jobs=4]
import fs from 'fs'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Game } from '../../../js/engine.js'; import { makeBot, decide } from '../../../js/bots.js'; import { spotFromGame, brAnswer } from '../../../js/postflop/poolbr.js'; import { gradeLoss } from '../../../js/grade.js';
const O = { pool: 'clubwpt', robust: false, sensitivity: false, flips: false };
const rngOf = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
if (!isMainThread) { const { from, step, N } = workerData; let seen = 0;
  for (let h = 0; seen < N; h++) { const rng = rngOf(28000000 + h), g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 6 } }), taken = new Set(), mine = [];
    for (let i = 0; i < 8; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), stack: 1000, isHero: i === 0 }); g.startHand(); let k = 0;
    while (!g.handOver && k++ < 250) { const s = g.toAct; if (s === 0 && (g.street === 'flop' || g.street === 'turn')) { const sp = spotFromGame(g, 0); if (sp.pot / sp.bb < 15) mine.push(sp); } const m = decide(g, s, rng); g.act(m.type, m.to); }
    if (!mine.length) continue; const sp = mine[Math.floor(rng() * mine.length)]; if (seen++ % step !== from) continue;
    const live = brAnswer(sp, { ...O, draws: 6 }), truth = {}; for (let j = 0; j < 8; j++) for (const o of brAnswer(sp, { ...O, seed: 7e6 + j * 104729, samples: 900 }).options) truth[o.key] = (truth[o.key] || 0) + o.bb / 8;
    parentPort.postMessage({ st: sp.street, pot: sp.pot / sp.bb, pick: live.pick, opts: live.options.map(o => ({ key: o.key, bb: o.bb, lo: o.lo, hi: o.hi })), truth }); }
} else { const N = +process.argv[2] || 160, J = +process.argv[3] || 4, R = [], t0 = Date.now();
  await Promise.all(Array.from({ length: J }, (_, i) => new Promise((a, b) => { const w = new Worker(new URL(import.meta.url), { workerData: { from: i, step: J, N } }); w.on('message', m => R.push(m)); w.on('error', b); w.on('exit', a); })));
  fs.writeFileSync(new URL('./rows.json', import.meta.url), JSON.stringify(R)); console.log(`${R.length} spots, ${Math.round((Date.now() - t0) / 1000)} s`);
  const today = (p) => Math.min(1.5, Math.max(1, 0.1 * p)), C = { today }; for (const s of [0.05, 0.1]) for (const f of [0.3, 0.5]) C[`${100 * s}% floor ${f}`] = (p) => Math.min(1.5, Math.max(f, s * p));
  const marks = (bar) => R.flatMap((r, i) => { const pk = r.opts.find(o => o.key === r.pick), best = Math.max(...Object.values(r.truth)); return r.opts.filter(o => o !== pk).map(o => { const loss = Math.max(0, pk.bb - o.bb), l = Math.round(loss * 10) / 10, over = o.hi >= pk.lo;
    return { id: i + o.key, red: l > bar(r.pot) && !(over && l < 3), t: best - r.truth[o.key], bar: bar(r.pot) }; }); }).filter(x => x.red);
  const base = new Set(marks(today).map(x => x.id)), wrong = (m) => 100 * m.filter(x => x.t <= x.bar).length / m.length, w0 = wrong(marks(today)); console.log(`today: ${base.size} red, wrong ${w0.toFixed(1)}%`);
  for (const [k, bar] of Object.entries(C)) { if (k === 'today') continue; const m = marks(bar), n = m.filter(x => !base.has(x.id)); const real = 100 * n.filter(x => x.t > x.bar).length / n.length, triv = 100 * n.filter(x => x.t < x.bar / 2).length / n.length, w = wrong(m);
    console.log(`${k}: ${m.length} red, ${n.length} new, real ${real.toFixed(0)}%, trivial ${triv.toFixed(1)}%, all wrong ${w.toFixed(1)}%  ${real >= 80 && triv < 5 && w <= w0 + 2 ? 'PASS' : 'FAIL'}`); } }
