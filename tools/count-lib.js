// Counting helpers for the built-by-counting Ladder items (HEAL W2-CURRICULUM): tools/build-floor-items.js, tools/build-club-post-items.js.
// Ranges are "every combo at least as strong as a reference", the reference picked by its REAL category (js/handclass.js), so a
// reference never turns into a straight by accident (A-4 on 5-3-2 is a wheel, not ace-high).
import { classify } from '../js/handclass.js';
import { evalCards } from '../js/postflop/eval7.js';
const RK = '23456789TJQKA';
export const rakeOf = (pot, cap = 6) => Math.min(0.05 * pot, cap); // ClubWPT 5%, default stake cap (CLUBWPT.md)
export function rangeAtLeast(boardC, dead, ref) {
  const d = new Set([...dead, ...boardC]), out = [];
  for (let a = 0; a < 52; a++) { if (d.has(a)) continue; for (let b = a + 1; b < 52; b++) { if (d.has(b)) continue; const s = evalCards([...boardC, a, b]); if (s >= ref) out.push([a, b, s]); } }
  return out;
}
// the weakest holding of a kind on this board: 'ace-high' (falls to king-high with an ace on board), 'pair:<rank>' (one pair of that rank),
// 'twopair' (two pair using both hole cards), 'any'
export function refOfKind(boardC, dead, kind) {
  if (kind === 'any') return -1;
  if (kind === 'ace-high' && boardC.some(c => (c >> 2) === 12)) kind = 'king-high';
  const d = new Set([...dead, ...boardC]); let best = null;
  const want = kind.endsWith('-high') ? { r: kind === 'ace-high' ? 12 : 11, cat: 0 } : kind === 'twopair' ? { r: -1, cat: 2 } : { r: RK.indexOf(kind.slice(5)), cat: 1 };
  for (let a = 0; a < 52; a++) { if (d.has(a) || (want.r >= 0 && (a >> 2) !== want.r)) continue;
    for (let b = 0; b < 52; b++) { if (b === a || d.has(b) || (want.r >= 0 && (b >> 2) === want.r)) continue;
      const c = classify([a, b], boardC); if (c.cat !== want.cat || (kind === 'twopair' && c.holeMade < 2)) continue;
      const sc = evalCards([...boardC, a, b]); if (best == null || sc < best) best = sc; } }
  if (best == null) throw new Error('no reference holding ' + kind);
  return best;
}
// share of the range his hand beats on this board (ties half)
export function eqNow(boardC, heroC, range) { if (!range.length) return 1; const hs = evalCards([...boardC, ...heroC]); let w = 0; for (const [, , s] of range) w += hs > s ? 1 : hs === s ? 0.5 : 0; return w / range.length; }
// chance to be best after ONE more card (ties half)
export function eqNext(boardC, heroC, range) {
  let w = 0, n = 0;
  for (const [a, b] of range) for (let c = 0; c < 52; c++) {
    if (c === a || c === b || heroC.includes(c) || boardC.includes(c)) continue;
    const bd = [...boardC, c], hs = evalCards([...bd, ...heroC]), vs = evalCards([...bd, a, b]);
    w += hs > vs ? 1 : hs === vs ? 0.5 : 0; n++;
  }
  return n ? w / n : 1;
}
export const boardRanks = (boardC) => boardC.map(c => RK[c >> 2]).sort((x, y) => RK.indexOf(y) - RK.indexOf(x));
