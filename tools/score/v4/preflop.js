// Gauge v4 category: preflop (25 pts) = 7 v1 bands (15) + seeded exact-spot share (10).
import { bandsOfRoot } from './bands.js';
import { exactShare } from './exact-share.js';
import { r3 } from './lib.js';

export async function run(ctx) {
  const b = bandsOfRoot(ctx.root);
  const vetoes = b.layoutChange ? [{ id: 'layout-change', why: b.error }] : [];
  let ex;
  try { ex = await exactShare(ctx.root); }
  catch (e) { ex = { points: 0, max: 10, share: 0, error: String(e.stack || e).slice(0, 400) }; }
  const items = [...b.items.map(i => ({ ...i, group: 'band' })),
    { name: 'preflop exact share', group: 'share', points: ex.points, max: 10, share_pct: ex.share === undefined ? undefined : r3(ex.share), decisions: ex.decisions, exact: ex.exact, reasons: ex.reasons, perSeed: ex.perSeed, source: ex.source, seeds: ex.seeds, hands_per_seed: ex.hands, error: ex.error }];
  return { points: r3(b.points + ex.points), max: 25, items, vetoes, notes: { bandsPoints: b.points, sharePoints: ex.points, bandsError: b.error } };
}
