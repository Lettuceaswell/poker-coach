// E004 control (added during the run, decides nothing): lock player X's flop nodes in the full tree at the FULL
// solve's own flop strategy instead of the depth-limited one. The other player's gain must then be about 0 (inside
// the rigorous interval), so a gain against the depth-limited lock is the depth limit, not the lock or the tree.
//   node control.mjs <line> <flop> <X> [iters=500]    prints one JSON line
import { createSolver } from '../../../../js/postflop/solver.js';
import { spot } from './spots.mjs';
const [line, flop, xArg, itArg] = process.argv.slice(2);
const X = +xArg, Y = 1 - X, IT = +(itArg || 500);
const s = spot(line, flop);
const spec = { board: s.board, pot: s.pot, stack: s.stack, ranges: s.ranges, sizes: s.sizes, depthLimited: false, maxMemoryBytes: 8e9 };
const F = createSolver(spec); F.step(IT);
const fev = F.evs(), fbr = F.bestResponseValues(), fex = F.exploitability();
const lockStrategy = {};
(function walk(p) {
  const info = F.nodeInfo(p);
  if (info.type !== 'action') return; /* flop only: stop at the turn chance node */
  if (info.player === X) lockStrategy[p.join('.')] = F.strategyTable(p).probs;
  F.actionsAt(p).forEach((a, k) => walk([...p, k]));
})([]);
const R = createSolver({ ...spec, lockStrategy }); R.step(IT);
const rev = R.evs(), rbr = R.bestResponseValues(), P = s.pot;
console.log(JSON.stringify({ kind: 'control', line, flop, X, iters: IT, lockedNodes: Object.keys(lockStrategy).length, fullExploit: fex, lockExploit: R.exploitability(),
  gainPct: 100 * (rev[Y] - fev[Y]) / P, lo: 100 * (-rbr[X] - fbr[Y]) / P, hi: 100 * (rbr[Y] + fbr[X]) / P }));
