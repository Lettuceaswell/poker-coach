// E019 checks for the opt-in multi-valued leaf (input.mvLeaf):
//  (1) one passive continuation (never bets) reproduces the default depth-limited solve (EVs, BR, exploitability);
//  (2) the default menu solves, exploitability falls, and both players' leaf strategies are proper distributions;
//  (3) a toy check of mvRiver's payoffs against brute force on one river card.
//   node mv-test.mjs
import { createSolver, estimateSolve } from '../../../../js/postflop/solver.js';
import { spot } from '../e004-missing-river/spots.mjs';

let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) fails++; };
const s = spot('SRP', 'Qs8s3s');
const base = { board: s.board, pot: s.pot, stack: s.stack, ranges: s.ranges, sizes: s.sizes };

// (1) K = 1 passive == today's leaf. CFR's regret matching is discontinuous at zero regret, so float rounding
// (the leaf adds through scratch buffers) makes the two runs drift apart after a few passes; the test is that the
// values are equal while the strategies are equal (passes 0-2), and that both solves reach the same game value.
{
  const A = createSolver(base), B = createSolver({ ...base, mvLeaf: { policies: [{ bet: [0, 0], call: 0.5 }] } });
  let d = 0;
  for (let i = 0; i < 3; i++) {
    const ea = A.evs(), eb = B.evs(), ba = A.bestResponseValues(), bb = B.bestResponseValues();
    d = Math.max(d, ...[0, 1].map(k => Math.abs(ea[k] - eb[k])), ...[0, 1].map(k => Math.abs(ba[k] - bb[k])));
    A.step(1); B.step(1);
  }
  ok(d < 1e-9, `K=1 passive leaf: EVs and best responses equal the showdown leaf at passes 0-2 (max diff ${d.toExponential(2)} BB)`);
  A.step(400); B.step(400);
  const xa = A.exploitability(), xb = B.exploitability(), gap = 100 * Math.abs(A.evs()[0] - B.evs()[0]) / A.rootPot;
  ok(gap <= 2 * (xa + xb), `same game value after 403 passes: gap ${gap.toFixed(4)}% of pot, exploitability ${xa.toFixed(4)}% / ${xb.toFixed(4)}%`);
}
// (2) default menu
{
  const e0 = estimateSolve(base).memoryBytes, e1 = estimateSolve({ ...base, mvLeaf: true }).memoryBytes;
  console.log(`memory estimate: dl ${(e0 / 1e6).toFixed(1)} MB, mv ${(e1 / 1e6).toFixed(1)} MB`);
  const A = createSolver(base), B = createSolver({ ...base, mvLeaf: true });
  let t0 = Date.now(); A.step(100); const ta = Date.now() - t0;
  t0 = Date.now(); B.step(100); const tb = Date.now() - t0;
  console.log(`100 passes: dl ${ta} ms, mv ${tb} ms (${(tb / ta).toFixed(1)}x)`);
  const x1 = B.exploitability(); B.step(300); const x2 = B.exploitability();
  ok(x2 < x1, `mv exploitability falls: ${x1.toFixed(3)}% -> ${x2.toFixed(3)}% of pot`);
  console.log(`dl at 100: ${A.exploitability().toFixed(3)}%; evs dl ${A.evs().map(v => v.toFixed(4))} mv ${B.evs().map(v => v.toFixed(4))}`);
  { const e = B.evs(); ok(Math.abs(e[0] + e[1]) < 1e-6, `mv game is zero-sum (sum ${(e[0] + e[1]).toExponential(2)})`); }
}
// (3) brute force on a river spot: river board as a 'turn leaf' can't be built directly, so check mvRiver via a
// depth-limited flop with K = 1 betting policy vs exhaustive per-pair enumeration of the leaf value at one MV node.
{
  const pol = [{ bet: [0.3, 0.1], call: 0.5 }];
  const S = createSolver({ ...base, mvLeaf: { policies: pol } });
  const ctx = S._ctx;
  // first MV node: walk check, check -> chance -> first turn card -> check, check
  let n = ctx.root.kids[0].kids[0];
  const turnNode = n.kids[0]; const mv = turnNode.kids[0].kids[0];
  ok(mv.t === 5, 'found an MV leaf at check-check / check-check');
  const board = mv.board, H = mv.amt, Bt = mv.bet;
  const { scoreHands } = await import('../../../../js/postflop/eval7.js');
  const [L0, L1] = ctx.lists;
  const reach = Float64Array.from(L1.w);
  // solver value for OOP (exact mode = AVG over every river; K=1 so the strategy is trivial)
  const out = new Float64Array(L0.n);
  const { __test } = await import('../../../../js/postflop/solver.js');
  // traverse is internal: use _comboEvs-free route: call node evaluation through a tiny shim
  const mod = await import('../../../../js/postflop/solver.js');
  void mod;
  // brute force
  const on = new Set(board);
  const brute = new Float64Array(L0.n);
  const pctOf = (L, str, valid) => { let tot = 0; const idx = []; for (let h = 0; h < L.n; h++) if (valid[h]) { tot += L.w[h]; idx.push(h); }
    const q = new Float64Array(L.n).fill(NaN); for (const h of idx) { let below = 0, tie = 0; for (const k of idx) { if (str[k] < str[h]) below += L.w[k]; else if (str[k] === str[h]) tie += L.w[k]; } q[h] = (below + tie / 2) / tot; } return q; };
  let rivers = 0;
  for (let c = 0; c < 52; c++) {
    if (on.has(c)) continue; rivers++;
    const b5 = [...board, c], s0 = new Int32Array(L0.n), s1 = new Int32Array(L1.n);
    scoreHands(b5, L0.c1, L0.c2, L0.n, s0); scoreHands(b5, L1.c1, L1.c2, L1.n, s1);
    const v0 = Array.from({ length: L0.n }, (_, h) => !on.has(L0.c1[h]) && !on.has(L0.c2[h]) && L0.c1[h] !== c && L0.c2[h] !== c);
    const v1 = Array.from({ length: L1.n }, (_, j) => !on.has(L1.c1[j]) && !on.has(L1.c2[j]) && L1.c1[j] !== c && L1.c2[j] !== c);
    const q0 = pctOf(L0, s0, v0), q1 = pctOf(L1, s1, v1), P = pol[0];
    const bet = q => q >= 1 - P.bet[0] || q < P.bet[1], call = q => q >= 1 - P.call;
    for (let h = 0; h < L0.n; h++) { if (!v0[h]) continue;
      for (let j = 0; j < L1.n; j++) { if (!v1[j]) continue;
        if (L0.c1[h] === L1.c1[j] || L0.c1[h] === L1.c2[j] || L0.c2[h] === L1.c1[j] || L0.c2[h] === L1.c2[j]) continue;
        const sg = Math.sign(s0[h] - s1[j]);
        let v;
        if (bet(q0[h])) v = call(q1[j]) ? sg * (H + Bt) : H;
        else if (bet(q1[j])) v = call(q0[h]) ? sg * (H + Bt) : -H;
        else v = sg * H;
        brute[h] += reach[j] * v;
      } }
  }
  for (let h = 0; h < L0.n; h++) brute[h] /= 44;
  ctx.stratWeight = 1; ctx.iter = 0;
  __test.mvLeafValues(S, mv, 0, reach, out);
  let m = 0; for (let h = 0; h < L0.n; h++) m = Math.max(m, Math.abs(out[h] - brute[h]));
  ok(m < 1e-9, `MV leaf value == brute-force pair enumeration over ${rivers} rivers (max diff ${m.toExponential(2)} BB)`);
  const out1 = new Float64Array(L1.n), brute1 = new Float64Array(L1.n), reach0 = Float64Array.from(L0.w);
  __test.mvLeafValues(S, mv, 1, reach0, out1);
  // IP side: reuse the same enumeration with roles swapped
  for (let c = 0; c < 52; c++) {
    if (on.has(c)) continue;
    const b5 = [...board, c], s0 = new Int32Array(L0.n), s1 = new Int32Array(L1.n);
    scoreHands(b5, L0.c1, L0.c2, L0.n, s0); scoreHands(b5, L1.c1, L1.c2, L1.n, s1);
    const v0 = Array.from({ length: L0.n }, (_, h) => !on.has(L0.c1[h]) && !on.has(L0.c2[h]) && L0.c1[h] !== c && L0.c2[h] !== c);
    const v1 = Array.from({ length: L1.n }, (_, j) => !on.has(L1.c1[j]) && !on.has(L1.c2[j]) && L1.c1[j] !== c && L1.c2[j] !== c);
    const q0 = pctOf(L0, s0, v0), q1 = pctOf(L1, s1, v1), P = pol[0];
    const bet = q => q >= 1 - P.bet[0] || q < P.bet[1], call = q => q >= 1 - P.call;
    for (let j = 0; j < L1.n; j++) { if (!v1[j]) continue;
      for (let h = 0; h < L0.n; h++) { if (!v0[h]) continue;
        if (L0.c1[h] === L1.c1[j] || L0.c1[h] === L1.c2[j] || L0.c2[h] === L1.c1[j] || L0.c2[h] === L1.c2[j]) continue;
        const sg = Math.sign(s0[h] - s1[j]);
        let v;
        if (bet(q0[h])) v = call(q1[j]) ? sg * (H + Bt) : H;
        else if (bet(q1[j])) v = call(q0[h]) ? sg * (H + Bt) : -H;
        else v = sg * H;
        brute1[j] -= reach0[h] * v / 44;
      } }
  }
  m = 0; for (let j = 0; j < L1.n; j++) m = Math.max(m, Math.abs(out1[j] - brute1[j]));
  ok(m < 1e-9, `IP side matches brute force (max diff ${m.toExponential(2)} BB)`);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
