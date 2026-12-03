// Which preflop spots are exact and which are estimates (VAL-TABLE-007). Pure + node-safe.
import { mapSpot, nodeVis, hasTableAnswer } from './coach.js';

export const RARE_VIS = 4 * 16; // log2(visits)*4 below this = thin data (< ~65k visits)

// Pure rule. q = mapSpot quality, vis = the node's vis byte (undefined = unknown), limpers = limpers the tree skipped,
// big = 7/8 seats at the ClubWPT table, hasPool = a table answer exists for this seat count.
export function spotClass({ quality, vis, limpers = 0, big = false, hasPool = false }) {
  if (quality === 'off') return 'off';
  if (quality !== 'exact') return 'estimate';
  if (vis != null && vis < RARE_VIS) return 'estimate';
  if (big && limpers > 0 && !hasPool) return 'estimate';
  return 'exact';
}

// Preflop only. mode 'clubwpt' applies the 7/8-seat limp rule; any other mode uses the thin/approx rules alone.
export function classifySpot(g, seat, mode) {
  if (g.street !== 'preflop') return 'off';
  if (seat != null && seat !== g.toAct) return 'off'; // mapSpot reads the player to act
  const n = g.players.filter(p => !p.out).length;
  const m = mapSpot(g);
  if (m.quality === 'off') return 'off';
  return spotClass({ quality: m.quality, vis: nodeVis(n, m.node.id), limpers: m.limpers, big: mode === 'clubwpt' && n >= 7, hasPool: hasTableAnswer(n) });
}
