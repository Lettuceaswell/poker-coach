// Off-tree response (gauge v4, VAL-G4-008). CANDIDATE entry point: not frozen, later lanes improve it.
// respond(spot, opts) -> { nodeInfo, actionsAt, strategyTable, meta } over the subtree rooted at the hero
// facing the villain's EXACT action (paths are relative to that root).
// BASE ADAPTER = what the app does today (worker.js mapActs, postflop-coach.js solve): solve the street from its
// root with the product tree, snap the villain's real action to the nearest tree size by |log| ratio, and play the
// snapped node's subtree strategy (mapped by action kind/index) on the exact-size tree.
import { createSolver, DEFAULT_SIZES } from './solver.js';
import { mapActs } from './worker.js';

export const TURN_SIZES = { bet: [0.66], raise: [3], allin: true, maxBets: 3, allinThreshold: 0.67 };

export const productSizes = spot => spot.street === 'river' ? { ...DEFAULT_SIZES } : { ...TURN_SIZES };
const toF32 = r => { const w = new Float32Array(1326); for (const [i, x] of r) w[i] = x; return w; };

/** Solver input for the street root (the product tree the app solves). */
export function rootInput(spot) {
  return { board: spot.board.slice(), pot: spot.pot, stack: spot.stack, ranges: spot.ranges.map(toF32), sizes: productSizes(spot) };
}
/** Solver input for the exact-size subgame root: hero facing the exact action. */
export function subgameInput(spot) {
  return { ...rootInput(spot), start: { bets: spot.subgame.bets.slice(), toAct: spot.subgame.toAct, nBets: spot.subgame.nBets } };
}
/** Steps the solver until the wall budget (ms) is spent (iteration granularity). */
export function solveFor(solver, ms) {
  const t0 = performance.now();
  do solver.step(1); while (performance.now() - t0 < ms);
  return solver.iterations;
}
const kindOf = (acts, i) => {
  const t = acts[i].type;
  if (t === 'fold' || t === 'allin') return t;
  if (t === 'check' || t === 'call') return 'cc';
  let k = 0; for (let j = 0; j < i; j++) if (acts[j].type === 'bet' || acts[j].type === 'raise') k++;
  return 'br' + k;
};
// index in `acts` of the action playing the role of exact action i
function mapAction(exact, i, snapped) {
  const key = kindOf(exact, i);
  let j = snapped.findIndex((_, q) => kindOf(snapped, q) === key);
  if (j < 0 && key.startsWith('br')) { // fewer raise sizes in the snapped node: nearest raise, else all-in
    const idx = []; snapped.forEach((a, q) => { if (a.type === 'bet' || a.type === 'raise') idx.push(q); });
    j = idx.length ? idx[idx.length - 1] : snapped.findIndex(a => a.type === 'allin');
  }
  return j;
}

/** Base adapter. opts.budgetMs = wall budget including the solve (river 1000, turn 4000 by default). */
export async function respond(spot, opts = {}) {
  const budget = opts.budgetMs ?? (spot.street === 'river' ? 1000 : 4000);
  const t0 = performance.now();
  // the exact-size tree (shape only; never stepped)
  const shell = createSolver(subgameInput(spot));
  // product-tree solve from the street root, then snap the real line
  const solver = createSolver(rootInput(spot));
  solveFor(solver, Math.max(50, budget - (performance.now() - t0) - 20));
  const { path: snapPath } = mapActs(solver, spot.line);
  const snapped = []; // snapped path for a path in the exact subtree
  function mapPath(path) {
    let sp = snapPath.slice(), ep = [];
    for (const a of path) {
      const ea = shell.actionsAt(ep);
      if (ea === undefined) return null;
      const info = shell.nodeInfo(ep);
      if (info.type === 'chance') { sp = sp.concat(a); ep = ep.concat(a); continue; }
      const j = mapAction(ea, a, solver.actionsAt(sp));
      if (j < 0) return null;
      sp = sp.concat(j); ep = ep.concat(a);
    }
    return sp;
  }
  return {
    meta: { base: true, budgetMs: budget, elapsedMs: performance.now() - t0, iterations: solver.iterations, snapPath },
    nodeInfo: p => shell.nodeInfo(p),
    actionsAt: p => shell.actionsAt(p),
    strategyTable(p) {
      const ea = shell.actionsAt(p), sp = mapPath(p);
      const k = ea.length, probs = new Float32Array(1326 * k).fill(NaN);
      const tab = sp && solver.strategyTable(sp);
      if (!tab) return { player: shell.nodeInfo(p).player, k, probs };
      const sa = solver.actionsAt(sp), m = ea.map((_, i) => mapAction(ea, i, sa));
      for (let c = 0; c < 1326; c++) {
        if (Number.isNaN(tab.probs[c * tab.k])) continue;
        let tot = 0;
        for (let a = 0; a < k; a++) { const v = m[a] >= 0 ? tab.probs[c * tab.k + m[a]] : 0; probs[c * k + a] = v; tot += v; }
        for (let a = 0; a < k; a++) probs[c * k + a] = tot > 0 ? probs[c * k + a] / tot : 1 / k;
      }
      return { player: tab.player, k, probs };
    },
  };
}

/** Reference: re-solve the exact subgame directly within the same budget. */
export async function resolveExact(spot, opts = {}) {
  const budget = opts.budgetMs ?? (spot.street === 'river' ? 1000 : 4000);
  const t0 = performance.now();
  const s = createSolver(subgameInput(spot));
  solveFor(s, Math.max(50, budget - (performance.now() - t0) - 20));
  return { meta: { reference: true, budgetMs: budget, elapsedMs: performance.now() - t0, iterations: s.iterations }, nodeInfo: p => s.nodeInfo(p), actionsAt: p => s.actionsAt(p), strategyTable: p => s.strategyTable(p) };
}
