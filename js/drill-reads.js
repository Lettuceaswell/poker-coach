// The table model's read on each opponent still in, shown with the spot (drills: before he answers; table: beside the answer).
// Levi, 2026-12-08: a reason that says "a maniac" must not rest on a read the screen never showed. The reads come from
// poolbr readsFor(): [{seat, pos, arch, p, arch2?, p2?, group?, why?}], why = the one action that moved the read most.
// Display only: never written into spot.reads (that field is his own read-the-table answer, which the posterior uses).
export const READ_NAMES = { reg: 'a regular', casual: 'a casual player', fish: 'a calling station', bigfish: 'a big fish', maniac: 'a maniac' };
const tenths = (p) => Math.max(1, Math.min(9, Math.round(p * 10)));
// one opponent: the full sentence; several: one short line each (no second type), so a 4-way spot still fits above the buttons
export function readOne(r, short = false) {
  const grp = r.group ? `; ${r.group.name} about ${tenths(r.group.p)} in 10` : '';
  const alt = !short && r.arch2 ? `, else ${READ_NAMES[r.arch2]}` : '';
  return `${r.pos} is most likely ${READ_NAMES[r.arch]} (about ${tenths(r.p)} in 10${grp})${alt}${r.why ? `, mostly from ${r.why}` : ''}`;
}
// compact (drills, before he answers): type and odds only, so the hole cards stay clear of the pinned answer row;
// the full lines (with "mostly from ...") come with the answer, in the numbers panel
export function readsLines(reads, { compact = false } = {}) {
  if (!Array.isArray(reads) || !reads.length) return [];
  if (!compact && reads.length === 1) return [`Our read: ${readOne(reads[0])}.`];
  if (compact) return ['Our read: ' + reads.map(r => `${r.pos} ${READ_NAMES[r.arch].replace(/^an? /, '')} ${tenths(r.p)} in 10${r.group ? ` (${r.group.name} ${tenths(r.group.p)} in 10)` : ''}`).join(' · ') + '.'];
  return ['Our read:', ...reads.map(r => readOne(r, true) + '.')];
}
export const readsLine = (reads, o) => readsLines(reads, o).join(' ');
// HTML: one line per opponent (text escaped by the caller's esc)
export const readsHTML = (reads, esc, o) => readsLines(reads, o).map(esc).join('<br>');
// after he answers (drills): what each read rests on, the action that moved it most
export const readsWhyHTML = (reads, esc) => (Array.isArray(reads) ? reads.filter(r => r.why) : []).map(r => esc(`Why we read ${r.pos} that way: mostly from ${r.why}.`)).join('<br>');
