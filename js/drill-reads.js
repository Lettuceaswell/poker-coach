// The table model's read on each opponent still in, shown with the spot (drills: before he answers; table: beside the answer).
// Levi, 2026-12-08: a reason that says "a maniac" must not rest on a read the screen never showed. The reads come from
// poolbr readsFor(): [{seat, pos, arch, p, arch2?, p2?, group?, why?}], why = the one action that moved the read most.
// Display only: never written into spot.reads (that field is his own read-the-table answer, which the posterior uses).
export const READ_NAMES = { reg: 'a regular', casual: 'a casual player', fish: 'a calling station', bigfish: 'a big fish', maniac: 'a maniac', nit: 'a nit' };
const tenths = (p) => Math.max(1, Math.min(9, Math.round(p * 10)));
// one opponent: the full sentence; several: one short line each (no second type), so a 4-way spot still fits above the buttons
export function readOne(r, short = false) {
  const grp = r.group ? `; ${r.group.name} about ${tenths(r.group.p)} in 10` : '';
  const alt = !short && r.arch2 ? `, else ${READ_NAMES[r.arch2]}` : '';
  return `${r.pos} is most likely ${READ_NAMES[r.arch]} (about ${tenths(r.p)} in 10${grp})${alt}${r.why ? `, mostly from ${r.why}` : ''}`;
}
// compact (drills, before he answers): type and odds only, so the hole cards stay clear of the pinned answer row;
// the full lines (with "mostly from ...") come with the answer, in the numbers panel
// B-236 (W2-CURRICULUM): the bettor is marked, and when the read on him is a guess (about 4 in 10 or less) the line says the default:
// play him as the table average (rule read.unsure). bettor: a seat name ('SB', 'UTG+1') or the read's own `bettor: true` mark.
export const UNSURE_AT = 0.45;
// B-270 (Reasons v2): an unsure read says the split the model actually prices with, never a "loose and passive" default over a
// maniac or regular read. Whether the answer holds or flips on it is said after he answers (reason.js readFactsWords).
export const UNSURE_WORDS = 'Not sure yet: the model plays the hand with these odds.';
export function unsureWords(r) {
  if (!r) return '';
  const t = (a) => READ_NAMES[a].replace(/^an? /, '');
  return `Not sure about ${String(r.pos).replace(/\s*\(?the bettor\)?/i, '')} yet: ${t(r.arch)} about ${tenths(r.p)} in 10${r.arch2 && READ_NAMES[r.arch2] ? `, ${t(r.arch2)} about ${tenths(r.p2 || 0)} in 10` : ''}.`;
}
// the seat that made the last bet or raise ON THE LAST STREET of an action line ("Turn: UTG bet 7 BB, MP raised to 23.5 BB").
// B-273: a preflop raiser is never "the bettor" of a street that was checked to him.
export function bettorOf(line) { const last = String(line || '').split(/(?:Preflop|Flop|Turn|River):/).pop(); const m = [...last.matchAll(/\b(UTG\+?\d?|MP|HJ|CO|BTN|SB|BB)\b (?:bet|bets|raised|raises)\b/g)].pop(); return m ? m[1] : null; }
// B-273: the bettor the Decider uses: the engine's facts.bettor, else the last raise by someone else on this street in the stored
// spot's history (seat -> its read's pos), else the action line. Null when nothing is faced.
export function bettorPos(sp) {
  if (!sp || !(sp.toCall > 0)) return null;
  if (sp.facts && sp.facts.bettor) return sp.facts.bettor.pos || ((sp.reads || []).find(r => r.seat === sp.facts.bettor.seat) || {}).pos || null;
  const S = sp._spot;
  if (S && Array.isArray(S.history)) {
    const H = S.history.filter(a => a.street === sp.street && a.type === 'raise' && a.seat !== S.heroSeat), seat = H.length ? H[H.length - 1].seat : null;
    const r = seat != null && (sp.reads || []).find(x => x.seat === seat); if (r) return r.pos;
  }
  return bettorOf(sp.line);
}
export function readsLines(reads, { compact = false, bettor = null } = {}) {
  if (!Array.isArray(reads) || !reads.length) return [];
  const isB = (r) => !!r.bettor || (bettor && r.pos === bettor) || (reads.length === 1 && /bettor/i.test(r.pos));
  const tag = (r) => (isB(r) && !/bettor/i.test(r.pos) ? `${r.pos} (the bettor)` : r.pos);
  const b = reads.find(isB), unsure = b && b.p < UNSURE_AT ? ` ${unsureWords(b)}` : '';
  if (!compact && reads.length === 1) return [`Our read: ${readOne({ ...reads[0], pos: tag(reads[0]) })}.${unsure}`];
  if (compact) return ['Our read: ' + reads.map(r => `${tag(r)} ${READ_NAMES[r.arch].replace(/^an? /, '')} ${tenths(r.p)} in 10${r.group ? ` (${r.group.name} ${tenths(r.group.p)} in 10)` : ''}`).join(' · ') + '.' + unsure];
  return ['Our read:', ...reads.map(r => readOne({ ...r, pos: tag(r) }, true) + '.'), ...(unsure ? [unsure.trim()] : [])];
}
export const readsLine = (reads, o) => readsLines(reads, o).join(' ');
// HTML: one line per opponent (text escaped by the caller's esc)
export const readsHTML = (reads, esc, o) => readsLines(reads, o).map(esc).join('<br>');
// after he answers (drills): what each read rests on, the action that moved it most
export const readsWhyHTML = (reads, esc) => (Array.isArray(reads) ? reads.filter(r => r.why) : []).map(r => esc(`Why we read ${r.pos} that way: mostly from ${r.why}.`)).join('<br>');
// READING.md Wave 3b: the compact read as one chip per opponent (seat, type, odds), the bettor first and marked; the unsure
// default as its own line. Same words as the compact line, so readers of the text keep working.
export function readsChipsHTML(reads, esc, { bettor = null } = {}) {
  if (!Array.isArray(reads) || !reads.length) return '';
  const isB = (r) => !!r.bettor || (bettor && r.pos === bettor) || (reads.length === 1 && /bettor/i.test(r.pos));
  const list = reads.slice().sort((a, b) => isB(b) - isB(a));
  const b = list.find(isB), unsure = b && b.p < UNSURE_AT ? unsureWords(b) : '';
  return `<div class="rd-chips" data-reads><span class="la-h">Our read</span>${list.map(r => `<span class="rd-chip${isB(r) ? ' rd-bettor' : ''}"><b>${esc(r.pos.replace(/\s*\(?the bettor\)?/i, ''))}</b>${isB(r) ? ' <small>(the bettor)</small>' : ''} <span class="kw-read">${esc(READ_NAMES[r.arch].replace(/^an? /, ''))}</span> <small>${tenths(r.p)} in 10${r.group ? ` · ${esc(r.group.name)} ${tenths(r.group.p)} in 10` : ''}</small></span>`).join('')}`
    + (unsure ? `<p class="small dim rd-unsure">${esc(unsure)}</p>` : '') + `</div>`;
}
