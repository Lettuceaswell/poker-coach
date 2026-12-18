// PROOF run 4, Part A test 2: lock one player on a small TURN spot (input.lockStrategy), let CFR solve the
// other player (and the locked player's unlocked nodes), then dump everything for the E002 oracle, which
// computes its own best responses with the locked nodes held fixed (`locked` keys in the dump).
//   node export-lock.mjs <seed> <out.json> <combosPerSide> <sym|asym> <short|random> <all|turn> [rake]
// sym + short: the lock is a 40-pass solve of the same spot, read with strategyTable on EVERY real chance
//   card (so non-representative paths go through the suit permutation); the isomorphism stays on.
// asym + random: every locked combo plays a random mix (isomorphism is off for asym ranges anyway).
// all: every node of the locked player; turn: its turn nodes only (its river is solved by CFR).
import fs from 'fs';
import { createSolver, comboCards, comboIndex, NUM_COMBOS } from '../../../../js/postflop/solver.js';
const [seedArg, out, perSideArg, symArg, srcArg, scopeArg, rakeArg] = process.argv.slice(2);
const SEED = +seedArg, PER_SIDE = +perSideArg, SYM = symArg === 'sym', RAKE = rakeArg === 'rake';
let seed = (SEED * 2654435761) >>> 0 || 1;
const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
/* board and ranges: exactly as e002 export.mjs (turn) */
const nB = 4;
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
const pot = 10, stack = [15, 30, 60][Math.floor(rnd() * 3)];
const sizes = { bet: [0.66], raise: [3], allin: true, maxBets: 3, allinThreshold: 0.67 };
const spec = { board, pot, stack, ranges, sizes };
if (RAKE) spec.rake = { pct: 0.05, capBB: 6, chipBB: 0.1 };
const X = SEED % 2; /* locked player */

/* every decision path (real cards at chance nodes) of a solver's tree */
function paths(solver) {
  const acts = [];
  (function walk(path, street) {
    const info = solver.nodeInfo(path);
    if (info.type === 'chance') { for (const c of info.cards) walk([...path, c], street + 1); return; }
    if (info.type !== 'action') return;
    const k = solver.actionsAt(path).length;
    acts.push({ path: path.slice(), player: info.player, street, k });
    for (let a = 0; a < k; a++) walk([...path, a], street);
  })([], 4);
  return acts;
}
const lockStrategy = {};
const src = srcArg === 'short' ? createSolver(spec) : null;
if (src) src.step(40);
const shape = createSolver(spec);
for (const n of paths(shape)) {
  if (n.player !== X || (scopeArg === 'turn' && n.street !== 4)) continue;
  const key = n.path.join('.');
  if (src) { lockStrategy[key] = src.strategyTable(n.path).probs; continue; }
  const tab = new Float32Array(NUM_COMBOS * n.k).fill(NaN);
  for (let i = 0; i < NUM_COMBOS; i++) {
    if (!(ranges[X][i] > 0)) continue;
    for (let a = 0; a < n.k; a++) { const r = rnd(); tab[i * n.k + a] = r * r * r; }
  }
  lockStrategy[key] = tab;
}
const solver = createSolver({ ...spec, lockStrategy });
const t0 = Date.now();
while (solver.iterations < 4000) { solver.step(100); if (solver.exploitability() <= 0.005) break; }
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
/* the dumped strategy of a locked node must be the lock itself (strategyAt reads it back) */
let lockReadDiff = 0;
for (const key of Object.keys(lockStrategy)) {
  const tab = lockStrategy[key], rows = strat[key];
  for (const ck of Object.keys(rows)) {
    const [a, b] = ck.split(',').map(Number), ci = comboIndex(a, b);
    const k = rows[ck].length; let tot = 0; for (let q = 0; q < k; q++) tot += tab[ci * k + q];
    for (let q = 0; q < k; q++) lockReadDiff = Math.max(lockReadDiff, Math.abs(rows[ck][q] - tab[ci * k + q] / tot));
  }
}
const rangeOut = r => { const o = {}; for (let i = 0; i < NUM_COMBOS; i++) if (r[i] > 0) o[comboCards(i).join(',')] = r[i]; return o; };
fs.writeFileSync(out, JSON.stringify({ seed: SEED, street: 'turn', sym: SYM, board, pot, stack, sizes, rake: spec.rake || null, ranges: ranges.map(rangeOut), nodes, strat,
  locked: Object.keys(lockStrategy), lockedPlayer: X, lockSource: srcArg, lockScope: scopeArg, lockReadDiff,
  solver: { iterations: solver.iterations, seconds: (Date.now() - t0) / 1000, exploitabilityPct: solver.exploitability(), nashConvPct: solver.nashConv(), evs: solver.evs(), br: solver.bestResponseValues(), isomorphism: solver.isomorphism, combos: solver.combos, depthLimited: solver.depthLimited } }));
console.error(`seed ${SEED} ${SYM ? 'sym' : 'asym'} ${srcArg} ${scopeArg}${RAKE ? ' rake' : ''}: board ${board} stack ${stack} combos ${solver.combos} iso ${solver.isomorphism} locked ${Object.keys(lockStrategy).length} nodes (player ${X}) iters ${solver.iterations} lockReadDiff ${lockReadDiff.toExponential(2)} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
