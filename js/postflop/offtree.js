// Off-tree response (gauge v4, VAL-G4-008). CANDIDATE entry point: not frozen, later lanes improve it.
// x-offtree: respond() RE-SOLVES the hero-facing-X subgame at the exact size within the budget; if the budget cannot
// pay for MIN_ITERS iterations (or opts.forceFallback) it plays PSEUDO-HARMONIC TRANSLATION (Ganzfried & Sandholm 2013):
// X between tree sizes A<X<B is read as A with prob f=(B-X)(1+A)/((B-A)(1+X)), else B; the two snapped subtrees' strategies
// are mixed with those weights. The old snapping adapter is kept as respondSnap (reference for tests).
// respond(spot, opts) -> { nodeInfo, actionsAt, strategyTable, meta } over the subtree rooted at the hero
// facing the villain's EXACT action (paths are relative to that root).
// BASE ADAPTER = what the app does today (worker.js mapActs, postflop-coach.js solve): solve the street from its
// root with the product tree, snap the villain's real action to the nearest tree size by |log| ratio, and play the
// snapped node's subtree strategy (mapped by action kind/index) on the exact-size tree.
import { createSolver, DEFAULT_SIZES } from './solver.js';
import { mapActs } from './worker.js';

export const TURN_SIZES = { bet: [0.66], raise: [3], allin: true, maxBets: 3, allinThreshold: 0.67 };

export const OFFTREE_BUDGET_MS = { river: 1000, other: 4000 }; // re-solve wall budgets (ms) the app uses; the gauge passes the same
export const productSizes = spot => spot.sizes ? { ...spot.sizes } : spot.street === 'river' ? { ...DEFAULT_SIZES } : { ...TURN_SIZES };
const toF32 = r => { if (ArrayBuffer.isView(r)) return Float32Array.from(r); const w = new Float32Array(1326); for (const [i, x] of r) w[i] = x; return w; };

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


export const MIN_ITERS = 100; // fewer iterations than this inside the budget => translation fallback

/** Pseudo-harmonic probability of reading X as the smaller size A (sizes are pot fractions, A < X < B). */
export const harmonicF = (A, X, B) => (B - X) * (1 + A) / ((B - A) * (1 + X));

// size of the bet/raise `a` (total put `amount`) at a node, as a fraction of the pot it is facing
function fraction(info, me, amount) {
  const opp = info.bets[1 - me], mine = info.bets[me];
  const pot = info.pot + info.bets[0] + info.bets[1] + (opp - mine);
  return (amount - opp) / pot;
}

/** Walk spot.line through the product tree (nearest-size snapping, as mapActs). Returns the translation plan for the LAST bet/raise:
 *  { prefix: path to the node where X was made, A: {idx, frac}|null, B, f, X, tol } or null when there is no bet/raise to translate. */
export function plan(root, line) {
  const path = []; let last = null, who = 0;
  for (const a of line) {
    const opts = root.actionsAt(path);
    if (!opts.length) return last && { ...last, short: true };
    let k = -1;
    if (a.type === 'fold') k = opts.findIndex(o => o.type === 'fold');
    else if (a.type === 'check' || a.type === 'call') k = opts.findIndex(o => o.type === 'check' || o.type === 'call');
    else {
      const info = root.nodeInfo(path), X = fraction(info, who, a.amount);
      const sizes = []; opts.forEach((o, i) => { if (['bet', 'raise', 'allin'].includes(o.type)) sizes.push({ idx: i, frac: fraction(info, who, o.amount), type: o.type, amount: o.amount }); });
      if (!sizes.length) return null;
      sizes.sort((p, q) => p.frac - q.frac);
      let A = null, B = null;
      for (const z of sizes) { if (z.frac <= X) A = z; else if (!B) B = z; }
      const near = z => z && Math.abs(Math.log(X / z.frac)) < 0.02;
      let f;
      if (a.allIn && sizes.some(z => z.type === 'allin')) { A = null; B = sizes.find(z => z.type === 'allin'); f = 0; }
      else if (near(A)) { B = null; f = 1; } else if (near(B)) { A = null; f = 0; }
      else if (!A) f = 0; else if (!B) f = 1; else f = harmonicF(A.frac, X, B.frac);
      last = { prefix: path.slice(), A, B, f, X, offTree: !(near(A) || near(B) || (a.allIn && sizes.some(z => z.type === 'allin'))), who };
      k = (f >= 0.5 ? A : B)?.idx ?? (A || B).idx; // the walk itself continues down the likelier branch
    }
    if (k < 0) return last;
    path.push(k); who = 1 - who;
  }
  return last;
}

/** Is the last bet/raise in `line` off the tree of `root` (a solver for the street's product tree)? */
export function isOffTree(root, line) {
  const p = plan(root, line);
  return !!(p && p.offTree);
}

// maps a path in the exact-size subtree to the snapped solver's path/strategy (base mapping by action kind)
function snapMapper(solver, shell, snapPath) {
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
  return p => {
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
  };
}

/** Translation: mix the strategies of the A-snapped and B-snapped subtrees of an already solved product tree. */
function translate(solver, shell, spot, pl) {
  const prefix = pl.prefix; // line before X, snapped path
  // snapped path of the steps before X is `prefix` (walked by plan); X itself goes to A / B
  const parts = [];
  if (pl.A && pl.f > 0) parts.push({ w: pl.f, get: snapMapper(solver, shell, prefix.concat(pl.A.idx)) });
  if (pl.B && pl.f < 1) parts.push({ w: 1 - pl.f, get: snapMapper(solver, shell, prefix.concat(pl.B.idx)) });
  return p => {
    const ea = shell.actionsAt(p), k = ea.length, tabs = parts.map(q => ({ w: q.w, t: q.get(p) }));
    const probs = new Float32Array(1326 * k).fill(NaN);
    for (let c = 0; c < 1326; c++) for (let a = 0; a < k; a++) {
      let v = 0, w = 0;
      for (const { w: ww, t } of tabs) { const x = t.probs[c * k + a]; if (!Number.isNaN(x)) { v += ww * x; w += ww; } }
      if (w > 0) probs[c * k + a] = v / w;
    }
    return { player: tabs[0].t.player, k, probs };
  };
}

/** respond(spot, opts): opts.budgetMs wall budget incl. the solve (river 1000, turn/flop 4000 by default);
 *  opts.forceFallback forces translation; opts.rootSolver an already-solved product-tree solver (the app's live job) for the fallback;
 *  opts.maxIters stops the re-solve early (tests: deterministic strategy); opts.yieldFn awaited between 40 ms slices (workers). meta.mode = 'resolve' | 'translate' | 'ontree'. */
export async function respond(spot, opts = {}) {
  const budget = opts.budgetMs ?? (spot.street === 'river' ? 1000 : 4000);
  const t0 = performance.now(), left = () => budget - (performance.now() - t0);
  const meta = { budgetMs: budget, minIters: MIN_ITERS };
  const shell = createSolver(subgameInput(spot)); // exact-size tree
  if (!opts.forceFallback) {
    shell.step(1);
    const one = performance.now();
    shell.step(1);
    const stepMs = Math.max(0.01, performance.now() - one);
    meta.stepMs = stepMs;
    if (left() - 20 >= MIN_ITERS * stepMs) {
      while (left() > 20 && !(opts.maxIters && shell.iterations >= opts.maxIters)) {
        const s0 = performance.now();
        do shell.step(1); while (performance.now() - s0 < 40 && left() > 20 && !(opts.maxIters && shell.iterations >= opts.maxIters));
        if (opts.yieldFn) await opts.yieldFn();
      }
      Object.assign(meta, { mode: 'resolve', elapsedMs: performance.now() - t0, iterations: shell.iterations, solver: shell });
      return { meta, nodeInfo: p => shell.nodeInfo(p), actionsAt: p => shell.actionsAt(p), strategyTable: p => shell.strategyTable(p) };
    }
  }
  // fallback: pseudo-harmonic translation over the product-tree solve
  const solver = opts.rootSolver || createSolver(rootInput(spot));
  if (!opts.rootSolver) solveFor(solver, Math.max(50, left() - 20));
  const pl = plan(solver, spot.line);
  if (!pl) throw new Error('offtree: no bet/raise to translate in the line');
  const strat = translate(solver, shell, spot, pl);
  Object.assign(meta, { mode: 'translate', f: pl.f, X: pl.X, A: pl.A && pl.A.frac, B: pl.B && pl.B.frac, elapsedMs: performance.now() - t0, iterations: solver.iterations, forced: !!opts.forceFallback, solver: null });
  return { meta, nodeInfo: p => shell.nodeInfo(p), actionsAt: p => shell.actionsAt(p), strategyTable: strat };
}

/** The OLD base adapter (nearest-size snapping), kept as a reference for tests/gauge comparisons. */
export async function respondSnap(spot, opts = {}) {
  const budget = opts.budgetMs ?? (spot.street === 'river' ? 1000 : 4000);
  const t0 = performance.now();
  const shell = createSolver(subgameInput(spot));
  const solver = createSolver(rootInput(spot));
  solveFor(solver, Math.max(50, budget - (performance.now() - t0) - 20));
  const { path: snapPath } = mapActs(solver, spot.line);
  return { meta: { base: true, budgetMs: budget, elapsedMs: performance.now() - t0, iterations: solver.iterations, snapPath }, nodeInfo: p => shell.nodeInfo(p), actionsAt: p => shell.actionsAt(p), strategyTable: snapMapper(solver, shell, snapPath) };
}

/** Reference: re-solve the exact subgame directly within the same budget. */
export async function resolveExact(spot, opts = {}) {
  const budget = opts.budgetMs ?? (spot.street === 'river' ? 1000 : 4000);
  const t0 = performance.now();
  const s = createSolver(subgameInput(spot));
  solveFor(s, Math.max(50, budget - (performance.now() - t0) - 20));
  return { meta: { reference: true, budgetMs: budget, elapsedMs: performance.now() - t0, iterations: s.iterations }, nodeInfo: p => s.nodeInfo(p), actionsAt: p => s.actionsAt(p), strategyTable: p => s.strategyTable(p) };
}
