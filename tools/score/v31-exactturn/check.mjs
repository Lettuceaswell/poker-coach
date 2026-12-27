// Gauge v31-exactturn (bars in claims.md):  node tools/score/v31-exactturn/check.mjs live [jobs=2] [again]   |   node tools/score/v31-exactturn/check.mjs same
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fork, execSync } from 'child_process'; import { fileURLToPath, pathToFileURL } from 'url';
import { Game } from '../../../js/engine.js'; import { makeBot, decide } from '../../../js/bots.js'; import * as APP from '../../../js/postflop/poolbr.js'; import { gradeOptions } from '../../../js/br-view.js'; import { fineBar } from '../../../js/grade.js';
import { exactTurn } from '../../../research/optimal/experiments/e011-later-play/exact.mjs';
const SELF = fileURLToPath(import.meta.url), HERE = path.dirname(SELF), ROOT = path.resolve(HERE, '../../..'), OLD_REF = '425b1523', A = process.argv;
const Q = { pool: 'clubwpt', robust: false, sensitivity: false, flips: false }, LIVE = { pool: 'clubwpt', draws: APP.LIVE_DRAWS };
const rngOf = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function spotsFrom(seed, N, streets, fits = () => true) { const out = []; for (let h = 0; out.length < N; h++) { const rng = rngOf(seed + h), g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 6 } }), taken = new Set();
  for (let i = 0; i < 8; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), stack: 1000, isHero: i === 0 }); g.startHand(); let guard = 0; const mine = [];
  while (!g.handOver && guard++ < 250) { const s = g.toAct; if (s === 0 && streets.includes(g.street)) { const x = APP.spotFromGame(g, 0); if (fits(x)) mine.push(x); } const m = decide(g, s, rng); g.act(m.type, m.amount ?? m.to); }
  if (mine.length) out.push(mine[Math.floor(rng() * mine.length)]); } return out; }
const hu = (s) => s.live.length === 2;
if (A[2] === 'worker') {
  const E = JSON.parse(A[3]); let q = 0; const fresh = (n) => import(pathToFileURL(path.join(E[n], 'js/postflop/poolbr.js')).href + '?' + q++), D = await fresh('old');
  process.on('message', async ({ spot, i }) => { if (!spot) process.exit(0);
    const r = { i, pot: spot.pot / spot.bb, truth: {}, deep: {} }; for (const o of exactTurn(spot).options) r.truth[o.key] = o.bb;
    const S = {}; for (let k = 0; k < 8; k++) for (const o of D.brAnswer(spot, { ...Q, seed: 7e6 + k * 104729, samples: 900 }).options) (S[o.key] ||= []).push(o.bb);
    for (const k in S) { const m = S[k].reduce((a, b) => a + b, 0) / 8; r.deep[k] = [m, Math.sqrt(S[k].reduce((a, b) => a + (b - m) ** 2, 0) / 7 / 8)]; }
    for (const n of i % 2 ? ['old', 'now'] : ['now', 'old']) { let P = await fresh(n), t = Date.now(); const x = P.brAnswer(spot, { ...Q, draws: P.LIVE_DRAWS }), ms = Date.now() - t; P = await fresh(n); t = Date.now(); P.brAnswer(spot, LIVE);
      r[n] = { ms, all: Date.now() - t, pick: x.pick, full: !!x.full, opts: x.options.map(o => ({ key: o.key, bb: o.bb, lo: o.lo, hi: o.hi })) }; }
    process.send(r); }); process.send({ ready: 1 });
} else {
  const dir = fs.mkdtempSync(path.join(os.homedir(), '.cache/pc-v31-')), E = { old: dir, now: ROOT }; execSync(`git archive ${OLD_REF} js data/rules.json package.json | tar -x -C ${dir}`, { cwd: ROOT });
  let out; const at = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * p)];
  if (A[2] === 'same') { const O = await import(pathToFileURL(path.join(dir, 'js/postflop/poolbr.js')).href), S = [...spotsFrom(41000000, 10, ['flop']), ...spotsFrom(41000000, 10, ['turn'], s => !hu(s)), ...spotsFrom(41000000, 10, ['river'])], num = (r) => JSON.stringify([r.options, r.pick, r.clear, r.win, r.posterior]);
    const same = S.filter(s => num(O.brAnswer(s, { ...Q, seed: 5, samples: 64, draws: 6 })) === num(APP.brAnswer(s, { ...Q, seed: 5, samples: 64, draws: 6 }))).length; out = { spots: S.length, same, P: { T8: same === S.length } }; }
  else { const again = A[4] === 'again', S = spotsFrom(again ? 42000000 : 40000000, 40, ['turn'], hu), R = [], J = +A[3] || 2; let next = 0;
    await Promise.all(Array.from({ length: J }, () => new Promise(done => { const go = () => { let n = 0; const w = fork(SELF, ['worker', JSON.stringify(E)]); w.on('message', (m) => { if (!m.ready) { R.push(m); console.log(R.length, m.i); } w.send(next < S.length && n++ < 6 ? { spot: S[next], i: next++ } : {}); }); w.on('exit', () => (next < S.length ? go() : done())); }; go(); })));
    if (R.length !== S.length) { console.log('NOT JUDGED: a worker died,', R.length, 'of', S.length); process.exit(2); }
    let worst = 0, lowOk = 0, lowN = 0; for (const r of R) { for (const o of r.now.opts) { if (r.now.full) worst = Math.max(worst, Math.abs(o.bb - r.truth[o.key])); const [m, se] = r.deep[o.key]; lowN++; if (o.bb >= m - 3 * se - 0.1) lowOk++; } }
    const score = (k) => { let se = 0, c = 0, red = 0, wrong = 0, real = 0, miss = 0; for (const r of R) { const best = Math.max(...Object.values(r.truth)), bar = fineBar(r.pot), pk = r[k].opts.find(o => o.key === r[k].pick);
        for (const o of r[k].opts) { if (o.key !== 'fold') { se += (o.bb - r.truth[o.key]) ** 2; c++; } const bad = best - r.truth[o.key] > bar, m = gradeOptions(pk, o, r.pot, { street: 'turn' }).tier === 'mistake'; if (m) { red++; if (!bad) wrong++; } if (bad) { real++; if (!m) miss++; } } }
      return { mse: +(se / c).toFixed(3), red, wrong, real, miss, ms: at(R.map(r => r[k].ms), .5), ms90: at(R.map(r => r[k].ms), .9), all: at(R.map(r => r[k].all), .5), all90: at(R.map(r => r[k].all), .9) }; };
    const a = score('old'), b = score('now'), fell = R.filter(r => !r.now.full).length;
    out = { spots: R.length, worstBB: worst, fell, notBelowDeep: `${lowOk} of ${lowN}`, old: a, now: b, P: { T1: worst <= 0.01, T2: fell <= 2, T3: b.mse <= 0.1 * a.mse, T4: b.wrong <= 0.05 * b.red && b.miss / b.real <= a.miss / a.real, T5: b.ms <= a.ms && b.ms90 <= a.ms90, T6: b.all <= a.all && b.all90 <= 1.2 * a.all90, T7: lowOk >= 0.97 * lowN } }; }
  fs.rmSync(dir, { recursive: true }); console.log(JSON.stringify(out, null, 1)); fs.writeFileSync(path.join(HERE, `result-${A[2]}${A[4] === 'again' ? '-2' : ''}.json`), JSON.stringify(out, null, 1)); process.exit(Object.values(out.P).every(Boolean) ? 0 : 1);
}
