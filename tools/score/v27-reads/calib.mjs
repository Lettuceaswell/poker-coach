// Gauge v27-reads (B-300): when a loose-table player bets into him, is the read ("maniac about 5 in 10") right that often?
// Bots of the shipped ClubWPT pool play full hands; at each postflop bet the hero faces, the engine's read of the bettor is set
// against who the bettor really is.   node tools/score/v27-reads/calib.mjs [--min 15] [--workers 4] [--seed 81000000]
// Set before the run: a type is misread when mean said minus true is over 5 points and its 95% range excludes 0.
// One decision per hand (the first bet faced), so decisions are independent.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Game } from '../../../js/engine.js';
import { makeBot, decide } from '../../../js/bots.js';
import { spotFromGame, _parts } from '../../../js/postflop/poolbr.js';
const rngOf = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
if (!isMainThread) {
  const { s0, ms } = workerData, rows = [], t0 = performance.now();
  for (let h = 0; performance.now() - t0 < ms; h++) {
    const rng = rngOf(s0 + h), g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 6 } }), taken = new Set();
    for (let i = 0; i < 8; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), stack: 1000, isHero: i === 0 });
    g.startHand(); let k = 0;
    while (!g.handOver && k++ < 250) {
      const s = g.toAct;
      if (s === 0 && g.street !== 'preflop') {
        const sp = spotFromGame(g, 0), ag = sp.toCall > 0 && [...g.history].reverse().find(x => x.street === g.street && x.type === 'raise' && x.seat !== 0);
        if (ag) { rows.push({ t: g.players[ag.seat].persona, m: _parts.prepare(sp, {}, 'clubwpt').marg[ag.seat], st: g.street }); break; }
      }
      const d = decide(g, s, rng); g.act(d.type, d.to);
    }
  }
  parentPort.postMessage(rows);
} else {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : d; };
  const W = arg('--workers', 4), ms = arg('--min', 15) * 60000, seed = arg('--seed', 81000000);
  const all = (await Promise.all(Array.from({ length: W }, (_, i) => new Promise((a, b) => { const w = new Worker(new URL(import.meta.url), { workerData: { s0: seed + i * 1e6, ms } }); w.on('message', a); w.on('error', b); })))).flat();
  const n = all.length, mean = (f, r = all) => r.reduce((s, x) => s + f(x), 0) / r.length;
  console.log(`decisions ${n}`);
  const types = ['maniac', 'reg', 'casual', 'fish', 'bigfish', 'nit'], topOf = (m) => types.reduce((a, b) => ((m[b] || 0) > (m[a] || 0) ? b : a));
  for (const a of types) {
    const d = (x) => (x.m[a] || 0) - (x.t === a ? 1 : 0), md = mean(d), se = Math.sqrt(mean(x => (d(x) - md) ** 2) / n);
    console.log(`${a.padEnd(8)} true ${(100 * mean(x => x.t === a)).toFixed(1)}  said ${(100 * mean(x => x.m[a] || 0)).toFixed(1)}  gap ${(100 * md).toFixed(1)} +-${(196 * se).toFixed(1)}  named ${(100 * mean(x => topOf(x.m) === a)).toFixed(1)}  ${md > 0.05 && md - 1.96 * se > 0 ? 'MISREAD (too often)' : 'ok'}`);
  }
  for (const st of ['flop', 'turn', 'river']) { const r = all.filter(x => x.st === st); if (r.length) console.log(`${st}: n ${r.length} maniac true ${(100 * mean(x => x.t === 'maniac', r)).toFixed(0)} said ${(100 * mean(x => x.m.maniac || 0, r)).toFixed(0)}`); }
  for (const [lo, hi] of [[0, 0.3], [0.3, 0.4], [0.4, 0.5], [0.5, 0.65], [0.65, 1.01]]) { const r = all.filter(x => x.m.maniac >= lo && x.m.maniac < hi); if (r.length) console.log(`maniac said ${lo}-${hi}: n ${r.length} said ${(100 * mean(x => x.m.maniac, r)).toFixed(0)} true ${(100 * mean(x => x.t === 'maniac', r)).toFixed(0)}`); }
}
