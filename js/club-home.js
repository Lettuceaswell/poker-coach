// ClubWPT home card + Progress row (run 8, VAL-HOME-001 / VAL-PROOF-001). Pure strings from the club-post store numbers; no DOM, no storage.
// Every number printed here is passed in by the caller straight from js/club-post.js (topLeak / chances / closed state), never recomputed.
import { LEAK_WORDS } from './club-post-leaks.js';
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pctOk = (c) => c && c.before && c.now && c.before.pct != null && c.now.pct != null && c.before.n > 0 && c.now.n > 0;

// before -> now: the share of live, unassisted chances at this leak played right, first window vs latest window
export function beforeNowHTML(c) {
  if (!pctOk(c)) return '<p class="small dim" data-before-note>Too early to compare. Play a few more hands like this without peeking.</p>';
  return `<p class="ch-bn" data-before-now data-before="${c.before.pct}" data-now="${c.now.pct}">Played right <b>${c.before.pct}%</b> of the time in your first ${c.before.n} spots, <b>${c.now.pct}%</b> over your latest ${c.now.n}.</p>`;
}
// closed = [{id, before:{pct,n}, now:{pct,n}}] moments not shown yet (the caller marks them shown)
export function closedMomentHTML(m) {
  return `<div class="leak-closed" data-earned="leak-closed" data-leak-closed="${esc(m.id)}" data-acc-before="${m.before.pct}" data-acc-now="${m.now.pct}">
    <div class="lc-k">Leak closed</div><div class="lc-t">${esc(m.words || LEAK_WORDS[m.id] || m.id)}</div>
    <div class="lc-n"><span>${m.before.pct}%</span> <i>to</i> <b>${m.now.pct}%</b></div>
    <p class="lc-s">Right ${m.before.pct} percent of the time in your first ${m.before.n} spots here, ${m.now.pct} percent over your last ${m.now.n}. Played without coach help.</p></div>`;
}
// top = club-post topLeak() | null; chances = chances(top.id); totalN = all club postflop chances so far; pending = unshown closed moments
export function homeInnerHTML({ top, chances, totalN = 0, pending = [] }) {
  let body;
  if (top) body = `<span class="mode-title" data-club-top-leak="${esc(top.id)}" data-bb="${top.bb}">${esc(top.words)} <span class="ch-cost">Costs you about ${top.bb} BB every 100 spots like this.</span></span>${beforeNowHTML(chances)}`;
  else if (totalN) body = `<span class="mode-title" data-club-empty="leakless">No open ClubWPT postflop leak</span><span class="mode-sub">Nothing is leaking over ${totalN} graded spots so far. It shows here the moment one does.</span>`;
  else body = `<span class="mode-title" data-club-empty="1">No ClubWPT postflop hands graded yet</span><span class="mode-sub">Play a few hands at the ClubWPT table. Your costliest postflop habit shows up here.</span>`;
  return `${pending.map(closedMomentHTML).join('')}<span class="mode-kicker">Your top ClubWPT postflop leak</span>${body}
    <button id="clubHomeStart" class="btn primary wide" type="button">Warm up, then play</button>`;
}
// Progress: one row per leak he has committed (club-post.js progressRows). rows = [{id, words, n, m, chances, closed:boolean}]
export function progressRowsHTML(rows) {
  if (!rows.length) return '';
  return `<div class="sec-h">ClubWPT postflop</div><div class="leaks" data-club-progress>${rows.map(r => `<div class="leak${r.closed ? ' leak-done' : ''}" data-club-post-row="${esc(r.id)}" data-leak-state="${r.closed ? 'closed' : 'open'}"><b>${r.closed ? '&#10003;' : ''}</b><span>${esc(r.words || LEAK_WORDS[r.id] || r.id)}</span>${pctOk(r.chances) ? `<em data-before-now data-before="${r.chances.before.pct}" data-now="${r.chances.now.pct}">${r.chances.before.pct}% to ${r.chances.now.pct}%</em>` : '<em>too early</em>'}</div>`).join('')}</div>`;
}
