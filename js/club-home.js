// ClubWPT home card + Progress row (run 8, VAL-HOME-001 / VAL-PROOF-001). Pure strings; no DOM, no storage.
// Every number printed here is passed in by the caller straight from js/club-post.js / js/ledger.js (topLeak, chances, closed
// state, prices), never recomputed. HEAL W1-LEDGER: one cost unit (BB per 100 hands played, B-132), the real close bar and the
// distance to it (B-209), before -> now coloured only past the noise guard (B-142), the one-button baseline beside the score
// (B-230), "vs this table" on every price and on the closed card (B-121), the equity line only under light-call with a window (B-122).
import { LEAK_WORDS, CLOSED_WORDS, OTHER } from './club-post-leaks.js';
import { wilson } from './noise.js';
import { Z, barText } from './leakstate.js';
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// B-012 sample floors: a BB price needs PRICE_MIN graded spots of that leak; before -> now needs WINDOW_MIN spots in EACH window
// (first and latest); "nothing leaking" needs CLEAN_MIN graded spots in all. Under them the card says "early read".
export const PRICE_MIN = 10, WINDOW_MIN = 10, CLEAN_MIN = 20;
export const spotsTxt = (n) => `${n} spot${n === 1 ? '' : 's'}`;
const TAG = '<em class="alab">vs this table</em>';
const kOf = (w) => (w.k != null ? w.k : Math.round(w.pct * w.n / 100));
const pctOk = (c) => c && c.before && c.now && c.before.pct != null && c.now.pct != null && c.before.n >= WINDOW_MIN && c.now.n >= WINDOW_MIN;

// before -> now: share of live, unassisted chances at this leak played right, first window (frozen) vs the latest window after it
export function beforeNowHTML(c) {
  if (!pctOk(c)) return `<p class="small dim" data-before-note>Too early to compare: your first spots and your latest spots each need ${WINDOW_MIN} spots${c && c.n ? ` (you have ${spotsTxt(c.n)} in all)` : ''}. Play more of them without peeking.</p>`;
  const d = dirOf(c), word = d === 'up' ? ' Better.' : d === 'down' ? ' Worse.' : ' No clear change yet.';
  return `<p class="ch-bn dir-${d}" data-before-now data-before="${c.before.pct}" data-now="${c.now.pct}" data-dir="${d}">Played right <b>${c.before.pct}%</b> of the time in your first ${spotsTxt(c.before.n)}, <b>${c.now.pct}%</b> over your latest ${c.now.n}.${word}</p>`;
}
// the cost of a leak: BB per 100 hands played (headline), per 100 spots like it (second number), k of n, early read under PRICE_MIN
function costHTML(top) {
  const kn = `Mistake in ${top.m ?? '?'} of ${spotsTxt(top.n)} like this.`;
  const big = top.maxShare >= 0.4 && top.n < 40 ? ` One hand is ${Math.round(100 * top.maxShare)}% of this.` : '';
  if (top.n >= PRICE_MIN) return `<span class="ch-cost" data-k="${top.m}" data-n="${top.n}">${kn} Costs you about <b>${top.bb} BB per 100 hands</b> you play ${TAG} (${top.perSpot ?? '?'} BB per 100 spots like this).${big}</span>`;
  return `<span class="ch-cost" data-k="${top.m}" data-n="${top.n}" data-early>${kn} Early read: ${top.loss != null ? `${top.loss} BB lost so far ${TAG}; ` : ''}a price shows at ${PRICE_MIN} spots.${big}</span>`;
}
// the one finish line (B-209) and the one-button baseline (B-230), from ledger.barText / chances().gate
function barHTML(bar, c) {
  if (!bar || !bar.text) return '';
  const g = c && c.gate && c.gate.base ? ` data-skill data-you="${c.gate.you.k}" data-base="${c.gate.base.k}"` : ''; // the numbers are in bar.text (leakstate barText)
  return `<p class="small ch-bar" data-bar data-need="${bar.need ?? ''}" data-at="${bar.at ?? ''}"${g}>${esc(bar.text)}</p>`;
}
// closed = [{id, words, before:{pct,n}, now:{pct,n}, price?}] moments not shown yet (the caller marks them shown). B-121: past-tense
// line per id, "vs this table", and the BB it was costing.
export function closedMomentHTML(m) {
  const t = m.words || CLOSED_WORDS[m.id] || LEAK_WORDS[m.id] || m.id;
  const bb = m.price && m.price.per100Hands != null ? ` It was costing you ${m.price.per100Hands} BB per 100 hands.` : '';
  return `<div class="leak-closed" data-earned="leak-closed" data-leak-closed="${esc(m.id)}" data-acc-before="${m.before.pct}" data-acc-now="${m.now.pct}">
    <div class="lc-k">Leak closed · vs this table</div><div class="lc-t">${esc(t)}</div>
    <div class="lc-n"><span>${m.before.pct}%</span> <i>to</i> <b>${m.now.pct}%</b></div>
    <p class="lc-s">Right ${m.before.pct} percent of the time in your first ${m.before.n} spots here, ${m.now.pct} percent over your last ${m.now.n}, and better than pressing one button. Played without coach help.${bb} It reopens if your play slips; a check-up comes in about a week.</p></div>`;
}
// B-058 / B-122: light calls graded by equity vs price (no table answer), with their window; shown only under light-call
export function eqLineHTML(eq, cls = 'small ch-eq') {
  if (!eq || !eq.n) return '';
  const w = eq.latest && eq.before && eq.n > eq.before.n ? ` Latest ${eq.latest.n}: ${eq.latest.m}; first ${eq.before.n}: ${eq.before.m}.` : '';
  // B-098 (W1-WIRE): withheld turn/river answers are graded two-sided on price, so the line names which side it counts
  const what = eq.id === 'club-post-over-fold' ? `you folded ${eq.m} of ${eq.n} turn bets your hand could pay for`
    : eq.id === 'club-post-other' ? `${eq.m} of your ${eq.n} river choices went against the price`
    : `${eq.m} of your ${eq.n} flop and turn calls were with hands too weak for the price`;
  return `<p class="${cls}" data-eq-light data-k="${eq.m}" data-n="${eq.n}"><em class="alab">Equity vs price</em> When no table answer was shown, ${what}.${w}</p>`;
}
// top = club-post topLeak() | null; chances = chances(top.id); bar = ledger.barText(chances); totalN = all graded spots so far;
// pending = unshown closed moments; eq = eqSummary() (B-058); reopened = club-post pendingReopened() (B-136)
export function homeInnerHTML({ top, chances, bar = chances ? barText(chances) : null, totalN = 0, pending = [], eq = null, reopened = [] }) {
  let body;
  if (top) body = `<span class="mode-title" data-club-top-leak="${esc(top.id)}"${top.n >= PRICE_MIN ? ` data-bb="${top.bb}"` : ' data-early="1"'}>${esc(top.words)} ${costHTML(top)}</span>${beforeNowHTML(chances)}${barHTML(bar, chances)}`;
  else if (totalN >= CLEAN_MIN) body = `<span class="mode-title" data-club-empty="leakless">No open ClubWPT postflop leak</span><span class="mode-sub">Nothing is leaking over ${totalN} graded spots so far ${TAG}. It shows here the moment one does.</span>`;
  else if (totalN) body = `<span class="mode-title" data-club-empty="early">No ClubWPT postflop mistake yet</span><span class="mode-sub">${spotsTxt(totalN)} graded so far: too few graded spots to call it clean (${CLEAN_MIN} needed). Keep playing without peeking.</span>`;
  else body = `<span class="mode-title" data-club-empty="1">No ClubWPT postflop hands graded yet</span><span class="mode-sub">Play a few hands at the ClubWPT table. Your top postflop habit shows up here.</span>`;
  const re = reopened.map(r => `<p class="small lc-reopen" data-leak-reopened="${esc(r.id)}"><b>Leak reopened</b> ${TAG}: ${esc(r.words)} Your last 15 spots there slipped under 65% right.</p>`).join('');
  return `${pending.map(closedMomentHTML).join('')}${re}<span class="mode-kicker" data-leak-card="postflop">Postflop (priority) · top ClubWPT leak</span>${body}${top && top.id === 'club-post-light-call' && eq && eq.m ? eqLineHTML(eq) : ''}
    <button id="clubHomeStart" class="btn primary wide" type="button">Warm up, then play</button>`;
}
// Progress: one row per leak he has committed (club-post.js progressRows). rows = [{id, words, n, m, chances, closed, closedInfo, price, bar}]
// B-142: better / worse only when the latest window's 99% Wilson interval clears the first window's (the close rule's guard); else grey.
export const VERDICT_N = 40, FLAT_PTS = 5;
export function dirOf(c) {
  if (!pctOk(c)) return 'pending';
  const a = wilson(kOf(c.before), c.before.n, Z), b = wilson(kOf(c.now), c.now.n, Z);
  return b.lo > a.hi ? 'up' : b.hi < a.lo ? 'down' : 'flat';
}
const DIR_WORD = { up: 'better', down: 'worse', flat: 'no clear change yet', pending: 'early read' };
const fmtDate = (t) => { try { return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); } catch { return ''; } };
function rowStat(r) {
  const c = r.chances || {}, n = r.n ?? c.n ?? 0, dir = dirOf(c);
  if (dir === 'pending') {
    const right = r.m != null ? n - r.m : null;
    return `<em class="cp-dir dir-pending" data-dir="pending">${right != null ? `Played right ${right} of ${spotsTxt(n)}` : spotsTxt(n)} · early read</em>`;
  }
  return `<em class="cp-dir dir-${dir}" data-dir="${dir}" data-before-now data-before="${c.before.pct}" data-now="${c.now.pct}" title="${DIR_WORD[dir]}">Played right ${c.before.pct}% &rarr; ${c.now.pct}% (${spotsTxt(n)}) · ${DIR_WORD[dir]}</em>`;
}
function verdictTxt(r) {
  const n = r.n ?? (r.chances && r.chances.n) ?? 0;
  if (!n) return 'No spot graded vs this table yet.';
  if (r.closed) {
    const ci = r.closedInfo;
    const since = ci ? ` Closed since ${fmtDate(ci.at)}${ci.sinceN ? `: ${ci.k} of ${ci.sinceN} right since` : ''}.` : ' Closed.';
    const ret = ci && ci.retain ? (ci.retain.done ? (ci.retain.held ? ' Week check-up: held.' : ' Week check-up: slipped.') : ` Check-up from ${fmtDate(ci.retain.due)}.`) : '';
    return `${since.trim()}${ret} It reopens if your play slips.`;
  }
  if (r.other) return 'Mistakes in spots none of the leak types cover. Counted so the totals stay true; it never closes.';
  const bar = r.bar || barText(r.chances);
  return bar.text;
}
function costRow(r) {
  if (!r.price || !r.m || r.closed) return '';
  return `<small class="cp-cost" data-per100h="${r.price.per100Hands}">${r.loss} BB lost ${TAG} in ${spotsTxt(r.n)}: costs you about ${r.price.per100Hands} per 100 hands you play${r.n >= PRICE_MIN && r.price.raw !== r.price.per100Hands ? ' (steadied toward your average while spots are few)' : ''}</small>`;
}
export function progressRowsHTML(rows) {
  if (!rows.length) return '';
  return `<div class="sec-h">ClubWPT postflop · vs this table</div><div class="leaks" data-club-progress>${rows.map(r => `<div class="leak cp-row${r.closed ? ' leak-done' : ''}" data-club-post-row="${esc(r.id)}" data-leak-state="${r.closed ? 'closed' : r.chances && r.chances.state === 'fine' ? 'fine' : 'open'}"><b>${r.closed ? '&#10003;' : ''}</b><span>${esc(r.words || LEAK_WORDS[r.id] || r.id)}<small class="cp-verdict" data-verdict>${esc(verdictTxt(r))}</small>${costRow(r)}</span>${(r.n ?? (r.chances && r.chances.n)) ? rowStat(r) : ''}${r.eq && r.eq.n ? eqLineHTML(r.eq, 'cp-eq') : ''}</div>`).join('')}</div>`;
}
export { OTHER };
