// Gauge v4 category: postflop accuracy (30 pts, 8 spots x 3.75). See SCORE.md for the budgets and curves.
// Per spot: solve with the PINNED sizes for a fixed wall budget (createSolver included), then
// (1) strategy validity, (2) pinned-tree check, (3) frozen-br exploitability. Any failure in (1)/(2) = 0.
import path from 'node:path';
import { bestResponse } from '../frozen-br.js';
import { checkTree, checkStrategies } from './tree-pin.js';
import { FIXTURES, importFrom, rangesOf, clamp, r3, now } from './lib.js';

export const PTS_PER_SPOT = 3.75;
export const BUDGET_MS = { river: 250, turn: 1200, flop: 4000 };
// log-linear exploit(% pot) -> points: full at `full`, zero at `zero`
export const CURVE = { river: { full: 0.003, zero: 3 }, turn: { full: 0.003, zero: 3 }, flop: { full: 0.1, zero: 100 } };
export const curvePts = (street, e) => {
  const c = CURVE[street];
  return PTS_PER_SPOT * clamp(1 - Math.log10(e / c.full) / Math.log10(c.zero / c.full));
};

export async function scoreSolver(api, f, opts = {}) { // api: solver-shaped; used by probes too
  const spec = f.tree, ranges = rangesOf(f);
  const tc = checkTree(api, spec);
  if (!tc.ok) return { points: 0, veto: 'tree-mismatch', firstDiff: tc.firstDiff };
  const sv = checkStrategies(api, spec, ranges);
  if (!sv.ok) return { points: 0, veto: 'strategy-invalid', firstBad: sv.firstBad };
  const e = bestResponse(api, f).exploit;
  return { points: curvePts(f.street, e), exploit_pct_pot: e, treeNodes: tc.nodes, strategyRows: sv.rows };
}

export async function run(ctx) {
  const { createSolver } = await importFrom(ctx.root, 'js/postflop/solver.js');
  const FX = FIXTURES.postflop();
  const spots = [...FX.river, ...FX.turn, ...FX.flop];
  const items = [];
  let total = 0;
  for (const f of spots) {
    if (ctx.onlySpot && ctx.onlySpot !== f.name.split(' ')[0]) continue;
    const budget = BUDGET_MS[f.street];
    let item;
    try {
      const t0 = now();
      const s = createSolver({ board: f.board, pot: f.pot, stack: f.stack, ranges: rangesOf(f), sizes: { ...f.tree.sizes } });
      const tCreate = now() - t0;
      let it = 0;
      while (now() - t0 < budget) { s.step(1); it++; }
      const elapsed = now() - t0;
      const r = await scoreSolver(s, f);
      item = { name: `postflop ${f.name}`, street: f.street, points: r3(r.points), max: PTS_PER_SPOT, budget_ms: budget, elapsed_ms: Math.round(elapsed), createMs: Math.round(tCreate), iterations: it, ...r, points: r3(r.points) };
      if (r.exploit_pct_pot !== undefined) item.exploit_pct_pot = Math.round(r.exploit_pct_pot * 1e5) / 1e5;
    } catch (err) {
      item = { name: `postflop ${f.name}`, street: f.street, points: 0, max: PTS_PER_SPOT, error: String(err.stack || err).slice(0, 400) };
    }
    total += item.points; items.push(item);
  }
  return { points: r3(total), max: 30, items, notes: { budget_ms: BUDGET_MS, curve: CURVE, affinity: ctx.affinity } };
}
