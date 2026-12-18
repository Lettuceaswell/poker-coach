// ClubWPT home card + Progress row (run 8, VAL-HOME-001 / VAL-PROOF-001). Pure strings; no DOM, no storage.
// Every number printed here is passed in by the caller straight from js/club-post.js / js/ledger.js (topLeak, chances, closed
// state, prices), never recomputed. HEAL W1-LEDGER: one cost unit (BB per 100 hands played, B-132), the real close bar and the
// distance to it (B-209), before -> now coloured only past the noise guard (B-142), the one-button baseline beside the score
// (B-230), "vs this table" on every price and on the closed card (B-121), the equity line only under light-call with a window (B-122).
import { LEAK_WORDS, CLOSED_WORDS, OTHER, LEAK_ACT_WORDS, habitGoal } from './club-post-leaks.js';
import { wilson } from './noise.js';
import { Z, barText } from './leakstate.js';
import { whyText } from './why-text.js';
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
// HEAL W2-CLIMB B-121 / B-122 / B-136 UI: the leak-fixed moment. Past tense, "vs this table", the BB it was costing, the time
// frame (first spots -> latest spots), the tally ("1 of 7 fixed") and what is next. Tappable (opens Progress). The caller marks
// it shown. m = {id, words, before:{pct,n}, now:{pct,n}, price?, fixed?, of?, next?}
export function closedMomentHTML(m) {
  const t = m.words || CLOSED_WORDS[m.id] || LEAK_WORDS[m.id] || m.id;
  const bb = m.price && m.price.per100Hands != null ? `Was costing you ${m.price.per100Hands} BB per 100 hands. ` : '';
  const tally = m.fixed != null ? ` · ${m.fixed} of ${m.of || 7}` : '';
  return `<div class="leak-closed" role="button" tabindex="0" data-go="progress" data-earned="leak-closed" data-leak-closed="${esc(m.id)}" data-acc-before="${m.before.pct}" data-acc-now="${m.now.pct}"${m.fixed != null ? ` data-fixed="${m.fixed}"` : ''}>
    <div class="lc-k">&#10003; Leak fixed${tally} · vs this table</div><div class="lc-t">${esc(t)}</div>
    <p class="lc-s">${bb}Right ${m.before.pct}% in your first ${m.before.n} spots, ${m.now.pct}% in your last ${m.now.n}.</p>${m.next ? `<p class="lc-next" data-next-up>Next up: <b>${esc(m.next)}</b></p>` : ''}</div>`;
}
// B-136: a reopen is as visible as the close: same card, its own colour
export function reopenMomentHTML(r) {
  return `<div class="leak-closed lc-back" role="button" tabindex="0" data-go="progress" data-leak-reopened="${esc(r.id)}">
    <div class="lc-k">Leak back · vs this table</div><div class="lc-t">${esc(r.words)}</div>
    <p class="lc-s">Your last 15 spots there slipped under 65% right. It is a goal again.</p></div>`;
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
// the bar (B-209) as two lines from the one bar object (HEAL W2-CLIMB send-back: one window for every number):
// "Right lately: 4 of 8 (tapping one button: 8)" / "Fixed at about 31 of 35, and beating one button"
export function barShort(bar, c) {
  if (!bar) return '';
  if (bar.path === 'closed' || bar.path === 'fine') return '';
  if (bar.line1) return bar.line1;
  if (bar.at == null) { const seen = c && c.before ? c.before.n : 0; return `${seen} of your first ${20} spots played: the count starts after them`; }
  const winN = (bar.of || 0) - (bar.left || 0);
  return `Right lately: ${bar.at} of ${winN}`;
}
export const barTarget = (bar) => (bar && bar.line2 && bar.path !== 'closed' && bar.path !== 'fine' ? bar.line2 : '');
// the skill line (B-230): "You: 4 of 12 · one button: 8 of 12" (same spots on both sides)
export const skillShort = (g) => (g && g.base && g.you && g.you.n ? `You: ${g.you.k} of ${g.you.n} · one button: ${g.base.k} of ${g.base.n}` : '');
// the win rate (B-246 UI): plain words, buy-ins first, BB and dollars after. wr = ledger winRate(); stake = $ per big blind or null
const bi = (x) => { const a = Math.abs(x); return a >= 1 ? String(Math.round(a)) : a >= 0.05 ? a.toFixed(1) : '0'; };
export function resultsText(wr, stake = null) {
  if (!wr || !wr.n) return null;
  if (wr.n < 30) return { head: `Too few hands to tell if you are winning (${nOf(wr.n, 'hand')})`, sub: '', sure: false };
  const up = wr.per100 >= 0, lo = wr.buyinsLo, hi = wr.buyinsHi;
  const range = lo >= 0 ? `from ${bi(lo)} to ${bi(hi)} buy-ins up` : hi <= 0 ? `from ${bi(hi)} to ${bi(lo)} buy-ins down` : `from ${bi(lo)} down to ${bi(hi)} up`;
  const usd = stake ? ` · about $${Math.abs(wr.per100 * stake).toFixed(2)}` : '';
  return { head: `${up ? 'Winning' : 'Losing'} about ${bi(wr.buyins)} buy-ins per 100 hands`, sub: `${up ? '+' : '−'}${Math.abs(wr.per100)} BB per 100${usd} · could be anywhere ${range}`, sure: wr.sure === 'some', up };
}
// the table session recap (B-105 a): s = ledger summary {window:'session'}
export function recapText(s) {
  if (!s || !s.hands) return '';
  const net = s.net || 0, m = s.m || 0;
  return `Last table: ${nOf(s.hands, 'hand')} · ${net >= 0 ? '+' : '−'}${Math.abs(net).toFixed(1)} BB${s.n ? ` · ${nOf(m, 'mistake')}` : ''}`;
}
// B-083: the first-run orientation, 3 short cards (one shows at a time; "Next" / "Got it")
export const FIRST_RUN = [
  { t: 'What this is', s: 'A poker coach for loose online cash games. You play practice hands here; the app checks each choice and finds your leaks.' },
  { t: 'What to tap', s: 'The big white button starts. At the table tap Fold, Check, Call or Raise, or swipe your cards up to fold. Tap any dotted word to see what it means.' },
  { t: 'Which seat is you', s: 'You are the seat at the bottom with your two cards face up. The ring that lights up shows whose turn it is.' },
];
export function firstRunHTML(i = 0) {
  const c = FIRST_RUN[i] || FIRST_RUN[0], last = i >= FIRST_RUN.length - 1;
  return `<div class="first-run" data-first-run="${i}"><div class="fr-k">Start here · ${i + 1} of ${FIRST_RUN.length}</div><div class="fr-t">${esc(c.t)}</div><p class="fr-s">${esc(c.s)}</p>
    <div class="fr-row"><span class="fr-dots">${FIRST_RUN.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</span><button class="btn fr-next" type="button" data-fr-next="${last ? 'done' : i + 1}">${last ? 'Got it' : 'Next'}</button></div></div>`;
}
// B-248 a: the orbit review is offered as a dismissible card on home, never a panel over Next
export function orbitCardHTML(o) {
  if (!o) return '';
  return `<div class="orbit-card" data-orbit-card="${esc(o.key)}"><span>Orbit ${esc(String(o.key).replace(/^[sco]/, ''))} review ready · ${nOf(o.n, 'hand')}</span><button class="btn oc-go" type="button" data-orbit-go>Review</button><button class="oc-x" type="button" data-orbit-x aria-label="Dismiss the orbit review">&#10005;</button></div>`;
}
// the climb strip. k = {stage, name, next, fixed, of, closedList:[{id,name,held}], top, chances, practice, fixedToday}
export function climbHTML(k) {
  const pips = Array.from({ length: k.of || 7 }, (_, i) => `<i class="${i < (k.fixed || 0) ? 'on' : ''}"></i>`).join('');
  const done = (k.closedList || []).length ? `<div class="cl-done" data-closed-list>${k.closedList.map(c => `<span data-closed-id="${esc(c.id)}">&#10003; ${esc(c.name)}${c.held === true ? ' · held' : c.held === false ? ' · slipping' : ''}</span>`).join('')}</div>` : '';
  let goal = '';
  if (k.top) {
    const t = k.top, g = t.n >= PRICE_MIN ? ` data-bb="${t.bb}"` : ' data-early="1"';
    const bar = k.chances ? (k.chances.bar && k.chances.bar.text != null ? k.chances.bar : barText(k.chances)) : null, b = barShort(bar, k.chances);
    const tg = barTarget(bar), need = bar && bar.need != null ? bar.need : null; // one window: line 1, the meter and line 2 all read the bar object
    const fill = need && bar.at != null ? Math.max(0, Math.min(100, Math.round(100 * bar.at / need))) : null;
    const pr = k.practice && k.practice.n ? `<p class="cl-prac" data-practice data-k="${k.practice.ok}" data-n="${k.practice.n}">Practice: ${k.practice.ok} of ${k.practice.n} right${k.practice.base ? ` (one button ${k.practice.base.k})` : ''} · only table hands fix it</p>` : '';
    goal = `<div class="cl-goal" role="button" tabindex="0" data-go="leaks" data-club-top-leak="${esc(t.id)}"${g}><span class="cl-gk">Goal</span> ${esc(goalName(t.id, t.words))}</div>`
      + (b ? `<p class="cl-bar" data-bar data-need="${bar.need ?? ''}" data-at="${bar.at ?? ''}" data-of="${bar.of ?? ''}" data-win="${bar.win ? bar.win.n : ''}" data-one="${bar.one ?? ''}">${esc(b)}</p>` : '')
      + (fill != null ? `<div class="cl-meter" data-meter="${fill}" role="img" aria-label="${bar.at} right of the ${need} that fix it"><i style="width:${fill}%"></i></div>` : '')
      + (tg ? `<p class="cl-target" data-target>${esc(tg)}</p>` : '')
      + pr;
  } else if (k.empty) goal = `<div class="cl-goal cl-none" data-club-empty="${k.empty}">${esc(k.emptyText || '')}</div>`;
  const fx = k.fixedToday ? `<p class="cl-fixit" data-fixed-it="${k.fixedToday}">&#10003; Fixed it: ${nOf(k.fixedToday, 'practice miss', )} right on the second try today</p>` : '';
  if (k.stage === 0 && !k.top) goal = ''; // stage 0: the next line says it once
  const nx = !k.next ? '' : k.stage === 0 ? `<p class="cl-next cl-first" data-next-stage="1"${k.empty ? ` data-club-empty="${k.empty}"` : ''}>Play a few hands: your first leak shows up here.</p>`
    : `<p class="cl-next" data-next-stage="${k.next.stage}">Stage ${k.next.stage} next: ${esc(k.next.need)}.${k.next.opens ? ` Opens ${esc(k.next.opens)}.` : ''}</p>`;
  // stage 4-5 (stageGates.thinkingPlayers): the entry to the thinking-players layer (the Lab's node lock today; W3-DEPTH grows it)
  const tp = k.stage >= 4 ? `<button class="ch-link cl-think" type="button" data-go="lab" data-thinking>Thinking players: test your answer against opponents who adjust (Lab)</button>` : '';
  return `<div class="climb" data-climb data-stage="${k.stage}"><div class="cl-k">Stage ${k.stage} · ${esc(k.name)}</div>`
    + (k.of ? `<div class="cl-fixed" data-fixed="${k.fixed || 0}" data-of="${k.of}"><span>Leaks fixed <b>${k.fixed || 0} of ${k.of}</b></span><span class="cl-pips" aria-hidden="true">${pips}</span></div>` : '')
    + done + goal + fx + nx + tp + '</div>';
}
// the hero (B-105 a): practice first; once today's practice is done (or at stage 0) the table, practice as a small link.
// h = {mode:'practice'|'play', line, link, status}. status = the daily set's own line (W2-SESSIONS homeStatusHTML: resume, backlog,
// due counts, the [data-club-quick] button), already HTML; it replaces the plain line when given (HEAL W2-WIRE).
export function heroHTML(h) {
  const play = h.mode === 'play';
  return `${h.status ? h.status : h.line ? `<span class="mode-sub ch-today" data-today-status="${h.done ? 'done' : 'todo'}">${esc(h.line)}</span>` : ''}<button id="clubHomeStart" class="btn primary wide" type="button" data-hero="${play ? 'play' : 'practice'}">${play ? 'Play at the ClubWPT table' : "Today's practice"}</button>`
    + (h.link ? `<button class="ch-link" type="button" data-hero-link="${play ? 'practice' : 'play'}">${esc(h.link)}</button>` : '');
}
// the whole ClubWPT card. Old inputs (top, chances, totalN, pending, eq, reopened) keep their meaning; climb + hero are new.
export function homeInnerHTML({ top, chances, totalN = 0, pending = [], eq = null, reopened = [], climb = null, hero = null, first = null, orbit = null }) {
  const k = { stage: 1, name: 'Learning', of: 7, fixed: 0, ...(climb || {}), top, chances };
  if (!top) {
    if (totalN >= CLEAN_MIN) { k.empty = 'leakless'; k.emptyText = `Nothing is leaking over ${totalN} graded spots. Keep playing.`; }
    else if (totalN) { k.empty = 'early'; k.emptyText = `${spotsTxt(totalN)} graded: too few graded spots to call it clean (${CLEAN_MIN} needed).`; }
    else { k.empty = '1'; k.emptyText = 'No leak yet. Play a few hands: your first leak shows up here.'; }
  }
  return `${first != null ? firstRunHTML(first) : ''}${orbitCardHTML(orbit)}${pending.map(closedMomentHTML).join('')}${reopened.map(reopenMomentHTML).join('')}${climbHTML(k)}${heroHTML(hero || { mode: 'practice' })}`;
}
// the full leak card for the Leaks panel (B-115 a): the sentence, cost, the long bar and the skill line
// B-122: the equity-vs-price line sits here, only under light-call (the top leak), with its window
// v12-why: `why` (js/why.js whyOf, or null) adds one block under the bar: the two numbers, which kind of leak it is, one next step.
export function leakPanelHTML(top, chances, eq = null, why = null) {
  if (!top) return '';
  const bar = chances ? chances.bar : null;
  const eqL = top.id === 'club-post-light-call' && eq && eq.m ? `<p class="small ch-eq" data-eq-light data-k="${eq.m}" data-n="${eq.n}">Also: ${eq.m} of ${eq.n} calls below the price when no table answer showed.${eq.latest && eq.before && eq.n > eq.before.n ? ` Latest ${eq.latest.n}: ${eq.latest.m}; first ${eq.before.n}: ${eq.before.m}.` : ''}</p>` : '';
  return `<div class="wl-sent" data-club-top-leak="${esc(top.id)}">${esc(top.words)}</div><div class="wl-cost">${costHTML(top)}</div>${bar && bar.text ? `<p class="small ch-bar" data-bar>${esc(bar.text)}</p>` : ''}${eqL}${why ? whyHTML(why) : ''}`;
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
