// ClubWPT home card + Progress row (run 8, VAL-HOME-001 / VAL-PROOF-001). Pure strings; no DOM, no storage.
// Every number printed here is passed in by the caller straight from js/club-post.js / js/ledger.js (topLeak, chances, closed
// state, prices), never recomputed. HEAL W1-LEDGER: one cost unit (BB per 100 hands played, B-132), the real close bar and the
// distance to it (B-209), before -> now coloured only past the noise guard (B-142), the one-button baseline beside the score
// (B-230), "vs this table" on every price and on the closed card (B-121), the equity line only under light-call with a window (B-122).
import { LEAK_WORDS, CLOSED_WORDS, OTHER, LEAK_ACT_WORDS, habitGoal } from './club-post-leaks.js';
import { wilson } from './noise.js';
import { Z, barText, tallyOf } from './leakstate.js';
import { whyText } from './why-text.js';
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// B-012 sample floors: a BB price needs PRICE_MIN graded spots of that leak; before -> now needs WINDOW_MIN spots in EACH window
// (first and latest). Under them the card says "early read".
export const PRICE_MIN = 10, WINDOW_MIN = 10;
export const spotsTxt = (n) => `${n} spot${n === 1 ? '' : 's'}`;
const TAG = '<em class="alab">vs this table</em>';
const kOf = (w) => (w.k != null ? w.k : Math.round(w.pct * w.n / 100));
const pctOk = (c) => c && c.before && c.now && c.before.pct != null && c.now.pct != null && c.before.n >= WINDOW_MIN && c.now.n >= WINDOW_MIN;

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
// HEAL W2-CLIMB B-121 / B-122 / B-136 UI: the leak-fixed moment. Past tense, "vs this table", the BB it was costing, the time
// frame (first spots -> latest spots), the tally ("1 of 7 fixed") and what is next. Tappable (opens Progress). The caller marks
// it shown. m = {id, words, before:{pct,n}, now:{pct,n}, price?, fixed?, of?, next?}
export function closedMomentHTML(m) {
  const t = m.words || CLOSED_WORDS[m.id] || LEAK_WORDS[m.id] || m.id;
  const bb = m.price && m.price.per100Hands != null ? `Was costing you ${m.price.per100Hands} BB per 100 hands. ` : '';
  return `<div class="leak-closed" data-earned="leak-closed" data-leak-closed="${esc(m.id)}" data-acc-before="${m.before.pct}" data-acc-now="${m.now.pct}">
    <div class="lc-k">&#10003; Leak fixed · vs this table</div><div class="lc-t">${esc(t)}</div>
    <p class="lc-s">${bb}Right ${m.before.pct}% in your first ${m.before.n} spots, ${m.now.pct}% in your last ${m.now.n}.</p></div>`;
}
// GD-54: a closed leak that cost him again. The hand or spot that brought it back, in one line: what he held, what he did, what was better.
// back = club-post.js backOf(): {miss: {src, hand, board, chose, pick, bb}, log}. '' when an old record names no spot.
const SRC = { table: 'At the table', test: 'On the weekly test', today: 'In a Today spot' };
const DID = { fold: 'folded', check: 'checked', call: 'called', bet: 'bet', raise: 'raised' }, DOING = { fold: 'Folding', check: 'Checking', call: 'Calling', bet: 'Betting', raise: 'Raising' };
const cardsTxt = (s) => String(s || '').replace(/T/g, '10').replace(/(10|[2-9JQKA])([shdc])/g, (_, r, u) => r + { s: '♠', h: '♥', d: '♦', c: '♣' }[u]).replace(/ /g, '\u00a0');
export function backSpot(back) {
  const m = back && back.miss; if (!m || !m.hand) return '';
  const a = String(m.chose).split(':')[0], p = String(m.pick).split(':')[0];
  return `${SRC[m.src] || SRC.table}: ${cardsTxt(m.hand)} on ${cardsTxt(m.board)}. You ${DID[a] || a}. ${a === p ? 'Another size' : DOING[p] || p} was ${m.bb.toFixed(1)} BB better.`;
}
export const BACK_K = 'Back: it cost you again';
export function reopenMomentHTML(r) {
  const spot = backSpot(r.back), t = r.back && r.back.log && tallyOf(r.back.log);
  return `<div class="leak-closed lc-back" data-leak-reopened="${esc(r.id)}">
    <div class="lc-k">${BACK_K}</div><div class="lc-t">${esc(r.spot || r.words)}</div>
    ${spot ? `<p class="lc-s" data-back-spot>${esc(spot)}</p>` : ''}<p class="lc-s">${t ? `${t.k} right in ${t.n} later spots, ${t.bb.toFixed(1)} BB lost.` : 'You slipped here in your latest table spots.'} It is a goal again.</p></div>`;
}
// GD-54: strong leaks wait for their later check. rows = progressRows() that are strong: the spot in plain words, and what closes it
export function strongHTML(rows) {
  if (!rows.length) return '';
  return `<div class="sec-h">Strong now</div><div class="leaks" data-strong-leaks>${rows.map(r => `<div class="leak lk-strong" data-leak-state="strong" data-club-strong="${esc(r.id)}"><b>&#9679;</b><span>${esc(r.spot)}<small class="cp-verdict">${esc(r.chances.bar.text)}</small></span></div>`).join('')}</div>`;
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
// ---------------- HEAL W2-CLIMB: the climb strip and the home card (B-231 a, B-240, B-241, B-105, B-230 / B-246 UI) ----------------
// One short line per question. Every number comes from the caller (ledger / club-post / stage / club-post-drills); nothing here counts.
// The short goal name per leak and the action he gets wrong there (the act is read from the leak's own sentence, club-post-leaks).
export const GOALS = {
  'club-post-light-call': { call: 'Call less light', raise: 'Raise less light', _: 'Call less light' },
  'club-post-over-fold': { fold: 'Fold less to flop and turn bets', call: 'Raise your strong hands more', raise: 'Just call more often', size: 'Raise the right size', _: 'Fold less to flop and turn bets' },
  'club-post-fold-river': { call: 'Fold more to big river bets', raise: 'Stop raising big river bets', fold: 'Call big river bets at a good price', size: 'Raise the river the right size', _: 'Fold more to big river bets' },
  'club-post-no-bluff-station': { bet: 'Stop bluffing calling stations', check: 'Bet more with no pair', size: 'Bluff the right size', _: 'Stop bluffing calling stations' },
  'club-post-thin-value': { check: 'Bet one pair for value', bet: 'Check more one pairs', size: 'Bet small with one pair', _: 'Bet one pair for value' },
  'club-post-mw-cbet': { bet: 'Bet less into many players', check: 'Bet more into many players', size: 'Bet the right size multiway', _: 'Bet less into many players' },
  'club-post-call-maniac': { fold: 'Call maniacs more', call: 'Raise maniacs for value', raise: 'Just call maniacs more', size: 'Raise maniacs the right size', _: 'Call maniacs more' },
  'club-post-pot-control': { bet: 'Keep one-pair pots small', raise: 'Keep one-pair pots small', call: 'Fold one pair multiway more', fold: 'Keep calling with one pair multiway', check: 'Bet small with one pair', size: 'Bet small with one pair', _: 'Keep one-pair pots small' },
  'club-post-big-hand-check': { check: 'Bet your very strong hands', bet: 'Check very strong hands more', size: 'Bet very strong hands the right size', _: 'Bet your very strong hands' },
  'club-post-river-call': { call: 'Fold one pair to river bets more', fold: 'Call river bets at a good price', raise: 'Stop raising the river with one pair', size: 'Raise one pair the right size on the river', _: 'Fold one pair to river bets more' },
  [OTHER]: { _: 'Clean up your other spots' },
};
export function goalName(id, words) {
  const hg = habitGoal(words); if (hg) return hg; // v11-leaks: a habit sentence carries its own short goal name
  const g = GOALS[id]; if (!g) return String(words || id).split('.')[0];
  const act = Object.entries(LEAK_ACT_WORDS[id] || {}).find(([, w]) => w === words);
  return (act && g[act[0]]) || g._;
}
const nOf = (x, w) => `${x} ${w}${x === 1 ? '' : 's'}`;
// B-248 a: the orbit review is offered as a dismissible card on top of My hands, never a panel over Next
export function orbitCardHTML(o) {
  if (!o) return '';
  return `<div class="orbit-card" data-orbit-card="${esc(o.key)}"><span>Orbit ${esc(String(o.key).replace(/^[sco]/, ''))} review ready · ${nOf(o.n, 'hand')}</span><button class="btn oc-go" type="button" data-orbit-go>Review</button><button class="oc-x" type="button" data-orbit-x aria-label="Dismiss the orbit review">&#10005;</button></div>`;
}
// the full leak card for the Leaks panel (B-115 a): the sentence, cost, the long bar and the skill line
// B-122: the equity-vs-price line sits here, only under light-call (the top leak), with its window
// v12-why: `why` (js/why.js whyOf, or null) adds one block under the bar: the two numbers, which kind of leak it is, one next step.
export function leakPanelHTML(top, chances, eq = null, why = null, back = null) {
  if (!top) return '';
  const bar = chances ? chances.bar : null;
  const eqL = top.id === 'club-post-light-call' && eq && eq.m ? `<p class="small ch-eq" data-eq-light data-k="${eq.m}" data-n="${eq.n}">Also: ${eq.m} of ${eq.n} calls below the price when no table answer showed.${eq.latest && eq.before && eq.n > eq.before.n ? ` Latest ${eq.latest.n}: ${eq.latest.m}; first ${eq.before.n}: ${eq.before.m}.` : ''}</p>` : '';
  return `<div class="wl-sent" data-club-top-leak="${esc(top.id)}">${esc(top.words)}</div>${back ? `<p class="small wl-back" data-leak-back><b>${BACK_K}.</b> ${esc(backSpot(back))}</p>` : ''}<div class="wl-cost">${costHTML(top)}</div>${bar && bar.text ? `<p class="small ch-bar" data-bar>${esc(bar.text)}</p>` : ''}${eqL}${why ? whyHTML(why) : ''}`;
}
function whyHTML(w) {
  const t = whyText(w);
  return `<div class="wl-why" data-why="${esc(w.kind)}" data-why-when="${w.when ? esc(w.when.kind) : ''}"><p data-why-line>${esc(t.line)}</p><p data-why-verdict>${esc(t.verdict)}</p><p class="wl-next" data-why-next>${esc(t.next)}</p></div>`;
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
    return `${since.trim()} It comes back if it costs you again.`;
  }
  if (r.other) return 'Mistakes in spots none of the leak types cover. Counted so the totals stay true; it never closes.';
  const bar = r.bar || barText(r.chances);
  return bar.text;
}
function costRow(r) {
  if (!r.price || !r.m || r.closed || r.strong) return '';
  return `<small class="cp-cost" data-per100h="${r.price.per100Hands}">${r.loss} BB lost ${TAG} in ${spotsTxt(r.n)}: costs you about ${r.price.per100Hands} per 100 hands you play${r.n >= PRICE_MIN && r.price.raw !== r.price.per100Hands ? ' (steadied toward your average while spots are few)' : ''}</small>`;
}
export function progressRowsHTML(rows) {
  if (!rows.length) return '';
  return `<div class="sec-h">ClubWPT postflop · vs this table</div><div class="leaks" data-club-progress>${rows.map(r => `<div class="leak cp-row${r.closed ? ' leak-done' : ''}" data-club-post-row="${esc(r.id)}" data-leak-state="${r.closed ? 'closed' : r.strong ? 'strong' : r.chances && r.chances.state === 'fine' ? 'fine' : 'open'}"><b>${r.closed ? '&#10003;' : r.strong ? '&#9679;' : ''}</b><span>${esc(r.words || LEAK_WORDS[r.id] || r.id)}${r.back ? `<small class="cp-verdict wl-back" data-leak-back><b>${BACK_K}.</b> ${esc(backSpot(r.back))}</small>` : ''}<small class="cp-verdict" data-verdict>${esc(verdictTxt(r))}</small>${costRow(r)}</span>${(r.n ?? (r.chances && r.chances.n)) ? rowStat(r) : ''}${r.eq && r.eq.n ? eqLineHTML(r.eq, 'cp-eq') : ''}</div>`).join('')}</div>`;
}
export { OTHER };
