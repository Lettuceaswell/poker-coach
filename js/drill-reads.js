// The table model's read on each opponent still in a ClubWPT drill spot, shown with the spot BEFORE he answers (Levi, 2026-12-08:
// a reason that says "a maniac" must not rest on a read the spot never showed). The read is the model's posterior over the five
// pool types given this hand's betting (poolbr posteriorSummary), stored per spot as reads: [{pos, arch, p, arch2?, p2?}].
// Pure: tools/add-drill-reads.mjs writes the field, club-lessons-ui.js renders readsLine().
export const READ_NAMES = { reg: 'a regular', casual: 'a casual player', fish: 'a calling station', bigfish: 'a big fish', maniac: 'a maniac' };
const POS = ['BTN', 'SB', 'BB', 'UTG', 'UTG+1', 'MP', 'HJ', 'CO'];
const SECOND_MIN = 0.25; // name a second type only when it is a real alternative

export function readsOf(spot, summary) {
  const n = spot.nSeats || 8;
  return spot.live.filter(s => s !== spot.heroSeat).map(s => {
    const m = (summary[s] && summary[s].marg) || {};
    const ks = Object.keys(m).sort((a, b) => m[b] - m[a]);
    const r = { pos: POS[(s - spot.button + n) % n], arch: ks[0], p: +m[ks[0]].toFixed(2) };
    if (ks[1] && m[ks[1]] >= SECOND_MIN) { r.arch2 = ks[1]; r.p2 = +m[ks[1]].toFixed(2); }
    return r;
  });
}
const tenths = (p) => Math.max(1, Math.min(9, Math.round(p * 10)));
export function readOne(r) {
  const a = `${READ_NAMES[r.arch]} (about ${tenths(r.p)} in 10)`;
  return `${r.pos} is most likely ${a}${r.arch2 ? `, else ${READ_NAMES[r.arch2]}` : ''}`;
}
export function readsLine(reads) {
  if (!Array.isArray(reads) || !reads.length) return '';
  return `Our read from how they played this hand: ${reads.map(readOne).join('; ')}.`;
}
