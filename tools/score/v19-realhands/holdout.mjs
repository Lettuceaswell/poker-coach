// Gauge v19 addendum N1-N4: held-out spots from seeded bot games. One-draw answer vs the pooled live answer vs truth (8 seeds x 1.5 s).
//   node tools/score/v19-realhands/holdout.mjs [spots=260] [seed=9100000]     exit 0 when N1-N4 pass
import { fork } from 'child_process';
import { Game } from '../../../js/engine.js'; import { makeBot, decide } from '../../../js/bots.js';
import * as BR from '../../../js/postflop/poolbr.js'; import { brAnswerMulti } from '../../multiseed-price.js';
import { gradeOptions } from '../../../js/br-view.js'; import { fineBar } from '../../../js/grade.js';
const rngOf = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const W = process.argv[2] === 'worker', N = W ? 0 : +process.argv[2] || 260, S0 = W ? 0 : +process.argv[3] || 9100000;
if (W) {
  const slim = (x) => ({ pick: x.pick, opts: x.options.map(o => ({ key: o.key, bb: o.bb, lo: o.lo, hi: o.hi })) });
  process.on('message', ({ spot }) => { if (!spot) process.exit(0); const time = (f) => { const t = Date.now(), r = slim(f()); r.ms = Date.now() - t; return r; };
    const truth = slim(brAnswerMulti(spot, { pool: 'clubwpt', seed: 4242, timeBudgetMs: 1500, K: 8, robust: false, sensitivity: false, flips: false }));
    const one = time(() => BR.brAnswer(spot, { pool: 'clubwpt' })), many = time(() => BR.brAnswer(spot, { pool: 'clubwpt', draws: BR.LIVE_DRAWS }));
    process.send({ pot: spot.pot / spot.bb, street: spot.street, truth, one, many }); });
  process.send({ ready: 1 });
} else {
  const spots = [];
  for (let h = 0; spots.length < N; h++) { const rng = rngOf(S0 + h), g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 6 } }), taken = new Set();
    for (let i = 0; i < 8; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), stack: 1000, isHero: i === 0 });
    g.startHand(); let guard = 0; const mine = [];
    while (!g.handOver && guard++ < 250) { const s = g.toAct; if (s === 0 && (g.street === 'flop' || g.street === 'turn')) mine.push(BR.spotFromGame(g, 0)); const m = decide(g, s, rng); g.act(m.type, m.amount ?? m.to); }
    if (mine.length) spots.push(mine[Math.floor(rng() * mine.length)]); }
  const R = []; let next = 0; const t0 = Date.now();
  await Promise.all(Array.from({ length: 12 }, () => new Promise(done => { const w = fork(process.argv[1], ['worker']); w.on('message', (m) => { if (!m.ready) R.push(m); w.send(next < N ? { spot: spots[next++] } : {}); }); w.on('exit', done); })));
  const top = (o) => o.reduce((a, b) => b.bb > a.bb ? b : a), med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
  const score = (k) => { let red = 0, bad = 0, real = 0, miss = 0, off = 0; for (const r of R) { const T = r.truth.opts, best = top(T), bar = fineBar(r.pot), at = (x) => best.bb - T.find(o => o.key === x).bb, pk = r[k].opts.find(o => o.key === r[k].pick); if (at(pk.key) > bar) off++;
      for (const o of r[k].opts) { const real1 = at(o.key) > bar, m = gradeOptions(pk, o, r.pot, { street: r.street }).tier === 'mistake'; if (m) { red++; if (!real1) bad++; } if (real1) { real++; if (!m) miss++; } } }
    return { red, wrongRed: +(100 * bad / red).toFixed(1), missed: +(100 * miss / real).toFixed(1), pickOff: +(100 * off / R.length).toFixed(1), ms: med(R.map(r => r[k].ms)) }; };
  const a = score('one'), b = score('many'); console.log('spots', R.length, 'flop', R.filter(r => r.street === 'flop').length, 'took', Math.round((Date.now() - t0) / 1000) + 's'); console.log('one draw', a); console.log('pooled  ', b);
  const P = { N1: b.wrongRed <= a.wrongRed / 2 && b.wrongRed <= 6, N2: b.missed <= a.missed + 5, N3: b.pickOff <= a.pickOff / 2, N4: b.ms <= 1.6 * a.ms }; console.log(P); process.exit(Object.values(P).every(Boolean) ? 0 : 1);
}
