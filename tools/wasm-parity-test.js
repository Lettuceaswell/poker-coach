// JS vs WASM-SIMD agreement: node tools/wasm-parity-test.js [--quick]
// For each case, solves the same input with backend 'js' and with the WASM
// arena for N iterations and compares every regret and strategy-sum entry of
// every decision node, exploitability and EVs. Tolerance: max ABSOLUTE
// difference <= 1e-6 (regrets/sums are in BB-scale units; the kernels mirror
// the JS operation order so the diff is expected to be exactly 0).
// Exit 1 on any failure, or if the WASM backend is not active (then the test
// would compare JS with itself).
import { chen } from '../js/cards.js';
import { createSolver, comboCards, comboIndex, NUM_COMBOS, solverBackend } from '../js/postflop/solver.js';

const QUICK = process.argv.includes('--quick');
const C = s => s.match(/../g).map(t => '23456789TJQKA'.indexOf(t[0]) * 4 + 'shdc'.indexOf(t[1]));
function topRange(frac) {
  const sc = [];
  for (let i = 0; i < NUM_COMBOS; i++) { const [a, b] = comboCards(i); sc.push([chen([a, b]) + ((a >> 2) + (b >> 2)) / 100, i]); }
  sc.sort((x, y) => y[0] - x[0]);
  const cut = sc[Math.min(Math.round(frac * NUM_COMBOS), NUM_COMBOS - 1)][0];
  const w = new Float32Array(NUM_COMBOS);
  for (const [s, i] of sc) if (s >= cut) w[i] = 1;
  return w;
}
let seed = 4242;
const rng = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
function randomRange(d) { const w = new Float32Array(NUM_COMBOS); for (let i = 0; i < NUM_COMBOS; i++) if (rng() < d) w[i] = 0.2 + 0.8 * rng(); return w; }
function few(list) { const w = new Float32Array(NUM_COMBOS); for (const [a, b] of list) w[comboIndex(C(a)[0], C(b)[0])] = 1; return w; }

const cases = [
  ['river', { board: C('Qh8d5c4s2h'), pot: 10, stack: 40, ranges: [topRange(0.3), topRange(0.3)] }, 60],
  ['river weighted random', { board: C('Kd9c6s3h2c'), pot: 12, stack: 60, ranges: [randomRange(0.5), randomRange(0.5)] }, 60],
  ['turn', { board: C('Qh8d5c4s'), pot: 10, stack: 50, ranges: [topRange(0.2), topRange(0.2)] }, 20],
  ['turn iso off', { board: C('Qh8d5c4s'), pot: 10, stack: 50, ranges: [topRange(0.2), topRange(0.2)], isomorphism: false }, 10],
  ['flop depth-limited', { board: C('Ks9h6d'), pot: 10, stack: 40, ranges: [topRange(0.1), topRange(0.09)] }, QUICK ? 6 : 12],
  ['flop depth-limited asymmetric ranges', { board: C('As7d2c'), pot: 8, stack: 30, ranges: [randomRange(0.1), topRange(0.08)] }, QUICK ? 5 : 10],
  ['all-in heavy (shallow)', { board: C('AsJh7s4h'), pot: 10, stack: 6, ranges: [topRange(0.3), topRange(0.25)] }, 40],
  ['all-in heavy river', { board: C('Ad9h5c3s2d'), pot: 20, stack: 8, ranges: [topRange(0.4), topRange(0.35)] }, 60],
  ['monotone asymmetric board', { board: C('AsJs7s4h'), pot: 10, stack: 30, ranges: [topRange(0.25), topRange(0.22)] }, 20],
  ['paired board river', { board: C('8h8d8c4s4h'), pot: 10, stack: 30, ranges: [topRange(0.35), topRange(0.3)] }, 40],
  ['tiny ranges', { board: C('Jc9d4h2s7c'), pot: 6, stack: 20, ranges: [few([['Ah', 'Ad'], ['Kh', 'Kd'], ['Qh', 'Qd']]), few([['Th', 'Td'], ['Ah', 'Kc']])] }, 80],
  ['large ranges river', { board: C('Tc7d3h2s9h'), pot: 10, stack: 40, ranges: [topRange(0.9), topRange(0.9)] }, 30],
  ['large ranges turn', { board: C('Tc7d3h2s'), pot: 10, stack: 40, ranges: [topRange(0.7), topRange(0.7)] }, QUICK ? 4 : 8],
  ['lock (river, oop bets 50%)', { board: C('Qh8d5c4s2h'), pot: 10, stack: 40, ranges: [topRange(0.3), topRange(0.3)], locks: [{ player: 0, street: 'river', bet: 0.5 }] }, 40],
  ['lock (turn, ip)', { board: C('Qh8d5c4s'), pot: 10, stack: 40, ranges: [topRange(0.15), topRange(0.15)], locks: [{ player: 1, street: 'turn', bet: 0.3 }] }, 12],
  ['rake river (5% cap 6)', { board: C('Qh8d5c4s2h'), pot: 10, stack: 40, ranges: [topRange(0.3), topRange(0.3)], rake: { pct: 0.05, capBB: 6 } }, 60],
  ['rake flop depth-limited (5% cap 6)', { board: C('Ks9h6d'), pot: 10, stack: 40, ranges: [topRange(0.1), topRange(0.09)], rake: { pct: 0.05, capBB: 6 } }, QUICK ? 6 : 12],
  ['rake all-in heavy turn (cap binds)', { board: C('AsJh7s4h'), pot: 60, stack: 40, ranges: [topRange(0.3), topRange(0.25)], rake: { pct: 0.05, capBB: 6 } }, 40],
  ['subgame start (facing bet)', { board: C('Qh8d5c4s2h'), pot: 10, stack: 50, ranges: [topRange(0.3), topRange(0.3)], start: { bets: [4, 0], toAct: 1 } }, 40],
];
{ /* per-combo lock (input.lockStrategy): OOP root + IP after the check, from a 10-pass solve */
  const base = { board: C('Kd9c6s3h2c'), pot: 10, stack: 40, ranges: [topRange(0.3), randomRange(0.3)] };
  const pre = createSolver({ ...base, backend: 'js' }); pre.step(10);
  cases.push(['lockStrategy (river, per-combo)', { ...base, lockStrategy: { '': pre.strategyTable([]).probs, '0': pre.strategyTable([0]).probs } }, 40]);
}

function walk(a, b, out) {
  if (a.t === 0 && a.reg) { // ACT
    const d = (x, y) => { let m = 0; for (let i = 0; i < x.length; i++) { const e = Math.abs(x[i] - y[i]); if (e > m || e !== e) m = e; } return m; };
    out.reg = Math.max(out.reg, d(a.reg, b.reg)); out.sum = Math.max(out.sum, d(a.sum, b.sum)); out.nodes++;
  }
  if (a.kids) a.kids.forEach((k, i) => walk(k, b.kids[i], out));
}

let fail = 0;
if (solverBackend() !== 'wasm-simd') { console.log('FAIL: WASM backend not active (' + solverBackend() + ')'); process.exit(1); }
for (const [name, input, N] of cases) {
  const J = createSolver({ ...input, backend: 'js' }), W = createSolver(input);
  const usingWasm = !!W._ctx.W && !J._ctx.W;
  J.step(N); W.step(N);
  const out = { reg: 0, sum: 0, nodes: 0 };
  walk(J._ctx.root, W._ctx.root, out);
  const eJ = J.exploitability(), eW = W.exploitability();
  const evJ = J.evs(), evW = W.evs();
  const dE = Math.abs(eJ - eW), dEv = Math.max(Math.abs(evJ[0] - evW[0]), Math.abs(evJ[1] - evW[1]));
  const ok = usingWasm && out.nodes > 0 && out.reg <= 1e-6 && out.sum <= 1e-6 && dE <= 1e-6 && dEv <= 1e-6;
  if (!ok) fail++;
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${name}: N=${N} nodes=${out.nodes} wasm=${usingWasm} maxAbsDiff reg=${out.reg.toExponential(2)} sum=${out.sum.toExponential(2)} exploit=${dE.toExponential(2)} (${eW.toFixed(4)}%) ev=${dEv.toExponential(2)} arena=${(W._ctx.W.used() / 1e6).toFixed(1)}/${(W._ctx.W.size / 1e6).toFixed(1)}MB`);
}
console.log(fail ? `\n${fail} FAILED` : '\nall cases agree (<= 1e-6 absolute)');
process.exit(fail ? 1 : 0);
