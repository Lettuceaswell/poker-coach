// ClubWPT home card + Progress row (run 8, VAL-HOME-001 / VAL-PROOF-001). Pure strings from the club-post store numbers; no DOM, no storage.
// Every number printed here is passed in by the caller straight from js/club-post.js (topLeak / chances / closed state), never recomputed.
import { LEAK_WORDS } from './club-post-leaks.js';
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// B-012 sample floors: a BB-per-100 price needs PRICE_MIN graded spots of that leak; before -> now needs WINDOW_MIN spots in EACH
// window (first and latest); "nothing leaking" needs CLEAN_MIN graded spots in all. Under them the card says "early read".
export const PRICE_MIN = 10, WINDOW_MIN = 10, CLEAN_MIN = 20;
export const spotsTxt = (n) => `${n} spot${n === 1 ? '' : 's'}`;
const pctOk = (c) => c && c.before && c.now && c.before.pct != null && c.now.pct != null && c.before.n >= WINDOW_MIN && c.now.n >= WINDOW_MIN;

// before -> now: the share of live, unassisted chances at this leak played right, first window vs latest window
export function beforeNowHTML(c) {
  if (!pctOk(c)) return `<p class="small dim" data-before-note>Too early to compare: before and now each need ${WINDOW_MIN} spots like this${c && c.n ? ` (you have ${spotsTxt(c.n)} in all)` : ''}. Play more of them without peeking.</p>`;
  return `<p class="ch-bn" data-before-now data-before="${c.before.pct}" data-now="${c.now.pct}">Played right <b>${c.before.pct}%</b> of the time in your first ${spotsTxt(c.before.n)}, <b>${c.now.pct}%</b> over your latest ${c.now.n}.</p>`;
}
// "k of n spots" under the leak sentence, always; the BB/100 price only from PRICE_MIN spots, else an early read with the real loss so far
function costHTML(top) {
  const kn = `Mistake in ${top.m ?? '?'} of ${spotsTxt(top.n)} like this.`;
  if (top.n >= PRICE_MIN) return `<span class="ch-cost" data-k="${top.m}" data-n="${top.n}">${kn} Costs you about ${top.bb} BB every 100 spots like this.</span>`;
  return `<span class="ch-cost" data-k="${top.m}" data-n="${top.n}" data-early>${kn} Early read: ${top.loss != null ? `${top.loss} BB lost so far; ` : ''}a price per 100 spots shows at ${PRICE_MIN} spots.</span>`;
}
// closed = [{id, before:{pct,n}, now:{pct,n}}] moments not shown yet (the caller marks them shown)
export function closedMomentHTML(m) {
  return `<div class="leak-closed" data-earned="leak-closed" data-leak-closed="${esc(m.id)}" data-acc-before="${m.before.pct}" data-acc-now="${m.now.pct}">
    <div class="lc-k">Leak closed</div><div class="lc-t">${esc(m.words || LEAK_WORDS[m.id] || m.id)}</div>
    <div class="lc-n"><span>${m.before.pct}%</span> <i>to</i> <b>${m.now.pct}%</b></div>
    <p class="lc-s">Right ${m.before.pct} percent of the time in your first ${m.before.n} spots here, ${m.now.pct} percent over your last ${m.now.n}. Played without coach help.</p></div>`;
}
// B-058: light calls graded by equity vs price (no table answer): their own line, never a table grade and never priced in BB
export function eqLineHTML(eq, cls = 'small ch-eq') {
  if (!eq || !eq.n) return '';
  return `<p class="${cls}" data-eq-light data-k="${eq.m}" data-n="${eq.n}"><em class="alab">Equity vs price</em> (no table answer): you called ${eq.m} of ${eq.n} flop and turn bet${eq.n === 1 ? '' : 's'} your hand could not pay for (equity under the price). Not a table grade; no BB price.</p>`;
}
// top = club-post topLeak() | null; chances = chances(top.id); totalN = all club postflop chances so far; pending = unshown closed moments;
// eq = club-post eqSummary() (B-058), shown only when it holds a mistake
export function homeInnerHTML({ top, chances, totalN = 0, pending = [], eq = null }) {
  let body;
  if (top) body = `<span class="mode-title" data-club-top-leak="${esc(top.id)}"${top.n >= PRICE_MIN ? ` data-bb="${top.bb}"` : ' data-early="1"'}>${esc(top.words)} ${costHTML(top)}</span>${beforeNowHTML(chances)}`;
  else if (totalN >= CLEAN_MIN) body = `<span class="mode-title" data-club-empty="leakless">No open ClubWPT postflop leak</span><span class="mode-sub">Nothing is leaking over ${totalN} graded spots so far. It shows here the moment one does.</span>`;
  else if (totalN) body = `<span class="mode-title" data-club-empty="early">No ClubWPT postflop mistake yet</span><span class="mode-sub">${spotsTxt(totalN)} graded so far: too few graded spots to call it clean (${CLEAN_MIN} needed). Keep playing without peeking.</span>`;
  else body = `<span class="mode-title" data-club-empty="1">No ClubWPT postflop hands graded yet</span><span class="mode-sub">Play a few hands at the ClubWPT table. Your top postflop habit shows up here.</span>`;
  return `${pending.map(closedMomentHTML).join('')}<span class="mode-kicker" data-leak-card="postflop">Postflop (priority) · top ClubWPT leak</span>${body}${eq && eq.m ? eqLineHTML(eq) : ''}
    <button id="clubHomeStart" class="btn primary wide" type="button">Warm up, then play</button>`;
}
// Progress: one row per leak he has committed (club-post.js progressRows). rows = [{id, words, n, m, chances, closed:boolean}]
// B-016: "Played right 64% -> 71% (n spots)", coloured by direction (better / worse; grey when flat or still an early read), and how far
// the leak-closed verdict is: it needs VERDICT_N live chances (20 in the first window, 20 in the latest; js/leakstate.js judge).
export const VERDICT_N = 40, FLAT_PTS = 5;
export function dirOf(c) {
  if (!pctOk(c)) return 'pending';
  const d = c.now.pct - c.before.pct;
  return Math.abs(d) < FLAT_PTS ? 'flat' : d > 0 ? 'up' : 'down';
}
const DIR_WORD = { up: 'better', down: 'worse', flat: 'about the same', pending: 'early read' };
function rowStat(r) {
  const c = r.chances || {}, n = r.n ?? c.n ?? 0, dir = dirOf(c);
  if (dir === 'pending') {
    const right = r.m != null ? n - r.m : null;
    return `<em class="cp-dir dir-pending" data-dir="pending">${right != null ? `Played right ${right} of ${spotsTxt(n)}` : spotsTxt(n)} · early read</em>`;
  }
  return `<em class="cp-dir dir-${dir}" data-dir="${dir}" data-before-now data-before="${c.before.pct}" data-now="${c.now.pct}" title="${DIR_WORD[dir]}">Played right ${c.before.pct}% &rarr; ${c.now.pct}% (${spotsTxt(n)})</em>`;
}
function verdictTxt(r) {
  const n = r.n ?? (r.chances && r.chances.n) ?? 0;
  if (!n) return 'No spot graded vs this table yet.';
  if (r.closed) return 'Closed: played right over your latest 20 spots. It reopens if your play slips.';
  if (n < VERDICT_N) return `${n} of ${VERDICT_N} chances to a verdict (20 before, 20 now)`;
  return 'Verdict: still open. It closes at 80% right over your latest 20.';
}
export function progressRowsHTML(rows) {
  if (!rows.length) return '';
  return `<div class="sec-h">ClubWPT postflop · vs this table</div><div class="leaks" data-club-progress>${rows.map(r => `<div class="leak cp-row${r.closed ? ' leak-done' : ''}" data-club-post-row="${esc(r.id)}" data-leak-state="${r.closed ? 'closed' : 'open'}"><b>${r.closed ? '&#10003;' : ''}</b><span>${esc(r.words || LEAK_WORDS[r.id] || r.id)}<small class="cp-verdict" data-verdict>${verdictTxt(r)}</small></span>${(r.n ?? (r.chances && r.chances.n)) ? rowStat(r) : ''}${r.eq && r.eq.n ? eqLineHTML(r.eq, 'cp-eq') : ''}</div>`).join('')}</div>`;
}
