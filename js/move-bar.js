// The one bar for comparing moves (Levi's pick A, 2026-12-26; phone note 2 of 2026-12-18): the best move is the full bar, every other
// move is shorter by the BB it gives up, on one fixed scale. Fuller = better on every screen. Pure strings, no DOM.
// The missing piece is outlined and holds the cost; it is red only on his own mistake.
export const MOVE_SCALE_BB = 20; // 20 BB given up empties the bar, the same everywhere
const FLOOR = 6; // a sliver always shows, so the row still reads as a bar
/** cost = BB given up against the best move (<= 0.05 = nothing). o: best (green), mine (white), bad (his mistake: red), quiet (no number). */
export function moveBar(cost, { best = false, mine = false, bad = false, quiet = false } = {}) {
  const c = Math.max(0, +cost || 0), w = c < 0.05 ? 100 : Math.max(FLOOR, 100 - (100 * Math.min(c, MOVE_SCALE_BB)) / MOVE_SCALE_BB), miss = 100 - w;
  const num = c >= 0.05 && !quiet ? `−${c.toFixed(1)}` : '', inside = miss >= 18; // a small miss has no room: its number sits on the bar's end
  return `<span class="mb${best ? ' best' : ''}${mine ? ' mine' : ''}${bad ? ' bad' : ''}" data-cost="${c.toFixed(2)}"><b style="width:${w.toFixed(1)}%">${num && !inside ? `<em>${num}</em>` : ''}</b>${miss ? `<u style="width:${miss.toFixed(1)}%">${num && inside ? `<em>${num}</em>` : ''}</u>` : ''}</span>`;
}
export const moveTags = ({ mine = false, best = false } = {}) => `${mine ? '<span class="mb-tag you">You</span>' : ''}${best ? '<span class="mb-tag best">Best</span>' : ''}`;
