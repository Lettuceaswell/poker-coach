// E001 step 1: solve a river spot with the app's solver and dump everything an
// independent oracle needs: ranges, the betting tree, the average strategy and
// the solver's own numbers.   node export.mjs <seed> <out.json> [combosPerSide] [rake]
// The oracle (oracle.py) shares no code with the solver.
import fs from 'fs';
import { createSolver, comboIndex, comboCards, NUM_COMBOS } from '../../../../js/postflop/solver.js';

const seedArg = +(process.argv[2] || 1), out = process.argv[3] || `spot-${seedArg}.json`;
const PER_SIDE = +(process.argv[4] || 120), RAKE = process.argv[5] === 'rake';
let seed = (seedArg * 2654435761) >>> 0 || 1;
const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };

/* random 5-card board */
const board = [];
while (board.length < 5) { const c = Math.floor(rnd() * 52); if (!board.includes(c)) board.push(c); }
/* random overlapping ranges with fractional weights (card removal matters) */
const mkRange = () => {
  const w = new Float32Array(NUM_COMBOS);
  let n = 0;
  while (n < PER_SIDE) {
    const i = Math.floor(rnd() * NUM_COMBOS), [a, b] = comboCards(i);
    if (w[i] || board.includes(a) || board.includes(b)) continue;
    w[i] = [1, 1, 0.75, 0.5, 0.25][Math.floor(rnd() * 5)]; n++;
  }
  return w;
};
const ranges = [mkRange(), mkRange()];
const pot = 10, stack = [15, 30, 60][Math.floor(rnd() * 3)];
const sizes = { bet: [0.66], raise: [3], allin: true, maxBets: 3, allinThreshold: 0.67 }; /* the live phone tree */
const spec = { board, pot, stack, ranges, sizes };
if (RAKE) spec.rake = { pct: 0.05, capBB: 6, chipBB: 0.1 };
const solver = createSolver(spec);
const TARGET = 0.002; /* % of pot */
let ex = Infinity;
const t0 = Date.now();
while (solver.iterations < 200000) { solver.step(200); ex = solver.exploitability(); if (ex <= TARGET) break; }

/* walk the tree */
const nodes = [];
const strat = {};
(function walk(path) {
  const info = solver.nodeInfo(path);
  const node = { path: path.slice(), type: info.type };
  nodes.push(node);
  if (info.type !== 'action') return;
  node.player = info.player; node.pot = info.pot; node.stack = info.stack; node.bets = info.bets;
  node.actions = solver.actionsAt(path);
  const rows = {};
  for (let i = 0; i < NUM_COMBOS; i++) {
    if (!(ranges[info.player][i] > 0)) continue;
    const p = solver.strategyAt(path, i);
    if (p) rows[comboCards(i).join(',')] = p;
  }
  strat[path.join('.')] = rows;
  node.actions.forEach((a, k) => walk([...path, k]));
})([]);

const rangeOut = r => { const o = {}; for (let i = 0; i < NUM_COMBOS; i++) if (r[i] > 0) o[comboCards(i).join(',')] = r[i]; return o; };
fs.writeFileSync(out, JSON.stringify({
  seed: seedArg, board, pot, stack, sizes, rake: spec.rake || null,
  ranges: ranges.map(rangeOut), nodes, strat,
  solver: { iterations: solver.iterations, seconds: (Date.now() - t0) / 1000, exploitabilityPct: ex, nashConvPct: solver.nashConv(), evs: solver.evs(), br: solver.bestResponseValues() },
}));
console.log(`seed ${seedArg}: board ${board} stack ${stack} nodes ${nodes.length} iters ${solver.iterations} exploit ${ex.toFixed(5)}% evs ${solver.evs().map(x => x.toFixed(6))}`);
