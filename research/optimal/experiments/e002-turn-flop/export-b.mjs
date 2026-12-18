// E002b: export.mjs with STACK, TARGET and CAP from the environment (same rng draws, so boards and ranges match the seed).
// E002 step 1: solve a TURN spot (4-card board, river chance + full river betting) or a depth-limited FLOP spot
// (flop + turn betting, turn chance, turn close = showdown equity over every river card) with the app's solver,
// and dump what the independent oracle needs: ranges, the full tree (every chance card), the per-card average
// strategy as strategyAt() returns it, and the solver's own numbers.
//   node export.mjs <seed> <out.json> <street turn|flop> <combosPerSide> <sym|asym> [rake]
// Board suits: odd seeds two of a suit, even seeds three of a suit (turn: 3 of one suit + 1; flop: monotone or two-tone).
// 'sym' ranges: weight depends only on the two ranks and suited/offsuit, so every suit permutation fixing the
// board leaves them unchanged and the solver's one-subtree-per-orbit shortcut is in use (solver.isomorphism > 1).
import fs from 'fs';
import { createSolver, comboCards, NUM_COMBOS } from '../../../../js/postflop/solver.js';
const [seedArg, out, street, perSideArg, symArg, rakeArg] = process.argv.slice(2);
const SEED = +seedArg, PER_SIDE = +perSideArg, SYM = symArg === 'sym', RAKE = rakeArg === 'rake';
let seed = (SEED * 2654435761) >>> 0 || 1;
const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
const nB = street === 'turn' ? 4 : 3;
/* board: ranks distinct; suits: [s,s,x,(y)] or [s,s,s,(x)] */
const ranks = []; while (ranks.length < nB) { const r = Math.floor(rnd() * 13); if (!ranks.includes(r)) ranks.push(r); }
const three = SEED % 2 === 0, s0 = Math.floor(rnd() * 4), sOther = [0, 1, 2, 3].filter(s => s !== s0);
const suits = three ? [s0, s0, s0, sOther[0]] : [s0, s0, sOther[0], sOther[1]];
const board = ranks.map((r, i) => r * 4 + suits[i]);
const onBoard = c => board.includes(c);
const W = [1, 1, 0.75, 0.5, 0.25];
const mkRange = () => {
  const w = new Float32Array(NUM_COMBOS);
  if (!SYM) {
    let n = 0;
    while (n < PER_SIDE) { const i = Math.floor(rnd() * NUM_COMBOS), [a, b] = comboCards(i); if (w[i] || onBoard(a) || onBoard(b)) continue; w[i] = W[Math.floor(rnd() * 5)]; n++; }
    return w;
  }
  /* symmetric: pick whole (rank pair, suited?) classes until about PER_SIDE live combos */
  const classW = new Map(); let n = 0, guard = 0;
  while (n < PER_SIDE && guard++ < 10000) {
    const r1 = Math.floor(rnd() * 13), r2 = Math.floor(rnd() * 13), suited = r1 !== r2 && rnd() < 0.3;
    const key = `${Math.max(r1, r2)},${Math.min(r1, r2)},${suited}`; if (classW.has(key)) continue;
    const wt = W[Math.floor(rnd() * 5)]; classW.set(key, wt);
    for (let i = 0; i < NUM_COMBOS; i++) { const [a, b] = comboCards(i); const ra = a >> 2, rb = b >> 2;
      if (`${Math.max(ra, rb)},${Math.min(ra, rb)},${(a & 3) === (b & 3) && ra !== rb}` !== key) continue;
      if (onBoard(a) || onBoard(b)) continue; w[i] = wt; n++; }
  }
  return w;
};
const ranges = [mkRange(), mkRange()];
const pot = 10, stack = (r => +process.env.STACK || r)([15, 30, 60][Math.floor(rnd() * 3)]);
const sizes = { bet: [0.66], raise: [3], allin: true, maxBets: 3, allinThreshold: 0.67 };
const spec = { board, pot, stack, ranges, sizes };
if (street === 'flop') spec.depthLimited = true;
if (RAKE) spec.rake = { pct: 0.05, capBB: 6, chipBB: 0.1 };
const solver = createSolver(spec);
const TARGET = +process.env.TARGET || (street === 'turn' ? 0.01 : 0.05), CAP = +process.env.CAP || (street === 'turn' ? 20000 : 6000);
let ex = Infinity; const t0 = Date.now();
while (solver.iterations < CAP) { solver.step(street === 'turn' ? 100 : 50); ex = solver.exploitability(); if (ex <= TARGET) break; }
const nodes = [], strat = {};
(function walk(path) {
  const info = solver.nodeInfo(path);
  const node = { path: path.slice(), type: info.type };
  nodes.push(node);
  if (info.type === 'chance') { node.cards = info.cards; for (const c of info.cards) walk([...path, c]); return; }
  if (info.type !== 'action') return;
  node.player = info.player; node.pot = info.pot; node.stack = info.stack; node.bets = info.bets;
  node.actions = solver.actionsAt(path);
  const rows = {};
  for (let i = 0; i < NUM_COMBOS; i++) { if (!(ranges[info.player][i] > 0)) continue; const p = solver.strategyAt(path, i); if (p) rows[comboCards(i).join(',')] = p; }
  strat[path.join('.')] = rows;
  node.actions.forEach((a, k) => walk([...path, k]));
})([]);
const rangeOut = r => { const o = {}; for (let i = 0; i < NUM_COMBOS; i++) if (r[i] > 0) o[comboCards(i).join(',')] = r[i]; return o; };
fs.writeFileSync(out, JSON.stringify({ seed: SEED, street, sym: SYM, board, pot, stack, sizes, rake: spec.rake || null, ranges: ranges.map(rangeOut), nodes, strat,
  solver: { iterations: solver.iterations, seconds: (Date.now() - t0) / 1000, exploitabilityPct: ex, nashConvPct: solver.nashConv(), evs: solver.evs(), br: solver.bestResponseValues(), isomorphism: solver.isomorphism, combos: solver.combos, depthLimited: solver.depthLimited } }));
console.log(`seed ${SEED} ${street} ${SYM ? 'sym' : 'asym'}${RAKE ? ' rake' : ''}: board ${board} stack ${stack} combos ${solver.combos} iso ${solver.isomorphism} nodes ${nodes.length} iters ${solver.iterations} exploit ${ex.toFixed(5)}% ${((Date.now() - t0) / 1000).toFixed(1)}s`);
