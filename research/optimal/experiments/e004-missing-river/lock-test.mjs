// PROOF run 4, Part A test 1: the per-combo node lock (input.lockStrategy) on rivers.
// Solve a river spot, lock EVERY decision node of both players at the solved strategy, re-solve
// (more CFR passes: nothing may move), and compare EVs, best-response values and exploitability.
// Also locks one player only and checks the locked player's strategy is untouched by CFR.
//   node lock-test.mjs [spots=6]
// Pass: EVs unchanged to 1e-12 BB, locked-game exploitability 0, the free player's best response to a one-sided
// lock equals its best response to the same strategy in the unlocked solve to 1e-12 BB, locked rows bit-identical.
import { createSolver, comboCards, NUM_COMBOS } from '../../../../js/postflop/solver.js';
const SPOTS = +(process.argv[2] || 6);
let seed = 987654321;
const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
const W = [1, 1, 0.75, 0.5, 0.25];

/* raw strategy sums of every decision node on a river tree (no chance nodes), as lock tables */
function rawTables(solver, onlyPlayer = null) {
  const ctx = solver._ctx, out = {};
  (function walk(node, path) {
    if (!node.kids || node.t === 3) return;
    if (node.actions) {
      if (onlyPlayer === null || node.player === onlyPlayer) {
        const L = ctx.lists[node.player], A = node.actions.length, n = L.n;
        const tab = new Float32Array(NUM_COMBOS * A).fill(NaN);
        for (let h = 0; h < n; h++) for (let a = 0; a < A; a++) tab[L.ids[h] * A + a] = node.sum[a * n + h];
        out[path.join('.')] = tab;
      }
      node.kids.forEach((k, a) => walk(k, [...path, a]));
    }
  })(ctx.root, []);
  return out;
}

let worst = 0, worst3 = 0, fails = 0;
for (let s = 0; s < SPOTS; s++) {
  const board = []; while (board.length < 5) { const c = Math.floor(rnd() * 52); if (!board.includes(c)) board.push(c); }
  const mk = () => { const w = new Float32Array(NUM_COMBOS); let n = 0; const per = 120 + Math.floor(rnd() * 120);
    while (n < per) { const i = Math.floor(rnd() * NUM_COMBOS), [a, b] = comboCards(i); if (w[i] || board.includes(a) || board.includes(b)) continue; w[i] = W[Math.floor(rnd() * 5)]; n++; } return w; };
  const ranges = [mk(), mk()];
  const stack = [15, 30, 60][s % 3];
  const spec = { board, pot: 10, stack, ranges, sizes: { bet: [0.66], raise: [3], allin: true, maxBets: 3, allinThreshold: 0.67 } };
  if (s % 2) spec.rake = { pct: 0.05, capBB: 6, chipBB: 0.1 };
  const A = createSolver(spec);
  while (A.iterations < 3000) { A.step(100); if (A.exploitability() < 0.01) break; }
  const ref = { ev: A.evs(), br: A.bestResponseValues(), ex: A.exploitability() };
  // (1) everything locked, re-solved 300 passes
  const B = createSolver({ ...spec, lockStrategy: rawTables(A) });
  B.step(300);
  const got = { ev: B.evs(), br: B.bestResponseValues(), ex: B.exploitability() };
  /* with every node locked nobody can deviate, so the locked game's exploitability is 0 and BR == EV */
  const d1 = Math.max(...[0, 1].map(p => Math.abs(got.ev[p] - ref.ev[p])), ...[0, 1].map(p => Math.abs(got.br[p] - got.ev[p])), Math.abs(got.ex));
  // (2) one player locked (alternating): its strategy must stay bit-identical through CFR
  const P = s % 2, C = createSolver({ ...spec, lockStrategy: rawTables(A, P) });
  /* before any pass: the free player's best response to the locked strategy == the reference's */
  const d3 = Math.abs(C.bestResponseValues()[1 - P] - ref.br[1 - P]);
  C.step(200);
  let d2 = 0;
  const tA = rawTables(A, P), tC = rawTables(C, P);
  for (const k of Object.keys(tA)) for (let i = 0; i < tA[k].length; i++) if (!Number.isNaN(tA[k][i])) d2 = Math.max(d2, Math.abs(tA[k][i] - tC[k][i]));


  const freeGain = C.evs()[1 - P] - ref.ev[1 - P];
  const ok = d1 <= 1e-12 && d2 === 0 && d3 <= 1e-12;
  worst = Math.max(worst, d1); worst3 = Math.max(worst3, d3); if (!ok) fails++;
  console.log(JSON.stringify({ spot: s, stack, raked: !!spec.rake, combos: A.combos, iters: A.iterations, exploitPct: +ref.ex.toFixed(5), allLocked_maxDiff: d1, oneLocked_player: P, oneLocked_stratDiff: d2, oneLocked_freeBR_diff: d3, free_gain_bb: +freeGain.toFixed(6), pass: ok }));
}
console.log(fails ? `FAIL ${fails}/${SPOTS}` : `PASS ${SPOTS}/${SPOTS}: all-locked re-solve max diff ${worst.toExponential(2)}, free-player BR diff ${worst3.toExponential(2)}`);
process.exit(fails ? 1 : 0);
