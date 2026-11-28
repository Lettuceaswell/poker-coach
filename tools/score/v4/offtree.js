// Gauge v4 off-tree category (VAL-G4-008), 10 points = 6 spots x 10/6.
// Per spot: the candidate's respond(spot) returns the hero's response subtree for the EXACT villain size.
//  1. validity: tree-pin.js checkTree (pinned exact-size subtree spec spot.tree) + checkStrategies (ranges at the node), plus a local root check; invalid => 0 points for the spot.
//  2. loss = (frozen-br villain best-response value vs the hero's response  -  stored equilibrium villain value)
//     / root pot * 100  (% pot), clamped below at FLOOR before the log curve.
//  3. points = 10/6 * clamp( ln(LOSS_ZERO / max(loss, FLOOR)) / ln(LOSS_ZERO / LOSS_FULL), 0, 1 )
//     full marks at loss <= LOSS_FULL = 0.05% pot, zero at >= LOSS_ZERO = 25% pot, log-linear between.
// Fixed wall budget per spot incl. any re-solve: river 1000 ms, turn 4000 ms (opts.budgetMs passed to respond).
import fs from 'node:fs';
import { bestResponse } from '../frozen-br.js';
import { checkTree, checkStrategies } from './tree-pin.js';
export const FLOOR = 0.003, LOSS_FULL = 0.05, LOSS_ZERO = 25, MAX = 10;
export const curve = loss => Math.max(0, Math.min(1, Math.log(LOSS_ZERO / Math.max(loss, FLOOR)) / Math.log(LOSS_ZERO / LOSS_FULL)));
const FX = new URL('./fixtures/offtree-spots.json', import.meta.url);

async function pinCheck(api, spot) {
  const root = api.nodeInfo([]);
  const want = spot.subgame, bad = [];
  if (!root || root.type !== 'action') bad.push('root not an action node');
  else {
    if (root.player !== want.toAct) bad.push('wrong player to act');
    if (Math.abs(root.pot - spot.pot) > 1e-6) bad.push('pot');
    if (!root.bets || root.bets[0] !== want.bets[0] || root.bets[1] !== want.bets[1]) bad.push('bets');
  }
  const rangeW = spot.ranges.map(r => { const w = new Float64Array(1326); for (const [i, x] of r) w[i] = x; return w; });
  const tc = checkTree(api, spot.tree);
  if (!tc.ok) bad.push('tree-mismatch ' + JSON.stringify(tc.firstDiff));
  else { const sv = checkStrategies(api, spot.tree, rangeW); if (!sv.ok) bad.push('strategy-invalid ' + JSON.stringify(sv.firstBad)); }
  const pinned = 'tree-pin';
  return { ok: !bad.length, bad, pinned };
}

export function scoreSpot(api, spot) {
  const vil = 1 - spot.hero;
  const br = bestResponse(api, spot);
  const rootPot = spot.eq.rootPot;
  const lossPct = (br.br[vil] - spot.eq.villainBR) / rootPot * 100;
  return { lossPct, pts: MAX / 6 * curve(lossPct) };
}

export async function run(ctx = {}) {
  const fx = JSON.parse(fs.readFileSync(FX));
  const cand = ctx.respond || (await import(ctx.entry || '../../../js/postflop/offtree.js')).respond;
  const items = [];
  for (const spot of fx.spots) {
    const budget = fx.budgets_ms[spot.street];
    const t0 = performance.now();
    let item;
    try {
      const api = await cand(spot, { budgetMs: budget });
      const wall = performance.now() - t0;
      const v = await pinCheck(api, spot);
      if (!v.ok) item = { name: spot.name, points: 0, max: MAX / 6, invalid: v.bad, wall_ms: Math.round(wall) };
      else {
        const s = scoreSpot(api, spot);
        item = { name: spot.name, points: +s.pts.toFixed(3), max: +(MAX / 6).toFixed(3), loss_pct_pot: +s.lossPct.toFixed(4), wall_ms: Math.round(wall), budget_ms: budget, over_budget: wall > budget * 1.25, validity: v.pinned };
        if (item.over_budget) { item.points = 0; item.invalid = ['wall budget exceeded']; }
      }
    } catch (e) { item = { name: spot.name, points: 0, max: MAX / 6, error: String(e.message || e) }; }
    items.push(item);
  }
  const points = +items.reduce((a, b) => a + b.points, 0).toFixed(3);
  return { points, max: MAX, items, notes: `curve: ${MAX / 6}*ln(${LOSS_ZERO}/max(loss,${FLOOR}))/ln(${LOSS_ZERO}/${LOSS_FULL}) clamped 0..1; loss in % root pot; budgets river 1000 ms, turn 4000 ms` };
}
if (process.argv[1] && process.argv[1].endsWith('v4/offtree.js')) {
  const entry = process.argv[2];
  const r = await run(entry ? { entry: new URL(entry, 'file://' + process.cwd() + '/').href } : {});
  console.log(JSON.stringify(r, null, 1));
}
