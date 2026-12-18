// Today: the daily session (run 6). One tap from home. A short block of real hands at the table (they count as live
// play and feed per-leak chances), then drills aimed at the top priced leak at his edge, then the spaced reviews due
// today, then a summary: top leak accuracy before -> now (true numbers from chances.js), BB saved in his play (only
// what a noise-gated gain supports, otherwise zero) and what comes back tomorrow and why.
// Research behind the shape: deliberate practice on the specific weakness (Ericsson et al. 1993), retrieval practice
// and expanding review gaps (Roediger & Karpicke 2006; Cepeda et al. 2006), interleaving the non-focus items (Rohrer
// & Taylor 2007), immediate specific feedback (Hattie & Timperley 2007). Length: 8-12 minutes from his measured
// seconds per item (median of recent sessions; defaults until measured). No reward unless earned: this screen shows
// numbers only. Store pc-today-v1 (picked up by "Back up my play" by prefix): today's plan, position and item results,
// measured seconds, and the first leak found by the placement round.
import * as SCH from './schedule.js';
import * as CH from './chances.js';
import { leakPlan, leakLabel } from './skill.js';
import { leakSentence, leakWhere } from './leak-words.js';
import { gainOk, wilson } from './noise.js';
import * as AH from './all-hands.js';

export const KEY = 'pc-today-v1';
// seconds per drill item = deciding (about 9) + reading the reveal and tapping Next (about 15); measured from the item
// appearing to the Next tap once he has done 5 (the old 9 s counted the decision only, so the card promised 44 drills)
export const DEF_SEC_DRILL = 24, DEF_SEC_DECIDE = 9, DEF_SEC_HAND = 35, TARGET_SEC = 500, HANDS = 3, MAX_REVIEWS = 6, MAX_ITEMS = 60, MIN_ITEMS = 10;
// placement round: spread over the ladder's spot types (preflop first in / facing an open / facing a 3-bet, flop facing a
// bet and checked to, turn and river facing a bet)
export const PLACEMENT = [
  { where: 'UTG first in' }, { where: 'flop facing a bet', street: 'flop', facing: true }, { where: 'BB vs open' },
  { where: 'flop checked to', street: 'flop', facing: false }, { where: 'BTN first in' }, { where: 'turn facing a bet', street: 'turn', facing: true },
  { where: 'CO vs 3-bet' }, { where: 'river facing a bet', street: 'river', facing: true }, { where: 'SB first in' }, { where: 'HJ vs open' },
];

const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const dayKey = (t = Date.now()) => CH.dayOf(t);
const dayNum = (t = Date.now()) => SCH.dayOf(t);

// ---------- store ----------
let store = null;
const fresh = () => ({ v: 1, hist: { drill: [], hand: [], item: [] }, firstLeak: null, placed: false, sess: null });
export function load() {
  if (store) return store;
  let raw = null; try { raw = localStorage.getItem(KEY); } catch { /* none */ }
  if (raw) {
    try { const o = JSON.parse(raw); if (o && o.v === 1 && o.hist) return (store = o); } catch { /* corrupt */ }
    try { localStorage.setItem(KEY + '-corrupt', raw); } catch { /* ignore */ }
  }
  return (store = fresh());
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(load())); } catch { /* memory only */ } }
export function reset() { store = null; }
export const firstLeak = () => load().firstLeak;
export function cur() { const s = load().sess; return s && s.day === dayKey() ? s : null; }

// ---------- plan ----------
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const itemHist = (hist) => hist.item || [];
// HEAL B-148: the measured pace is floored at SEC_FLOOR (taps faster than that are skipping, not reading), so a mashed day cannot size the next plan
export const SEC_FLOOR = 12;
const secPer = (arr, def) => (arr && arr.length >= 5 ? Math.max(SEC_FLOOR, median(arr.slice(-40))) : def);
// B-009: a placement round only for someone with no play anywhere: hands at either table (6-max or ClubWPT, through the one
// club-aware reader) and drills of either kind count, so a ClubWPT regular is never sent to placement
export function isPlacementDue(H) {
  const st = load();
  if (st.placed || (H.history.hands || []).length) return false;
  let club = 0, clubDrills = 0;
  try { club = AH.hands({ mode: 'clubwpt', live: false }).length; clubDrills = AH.drillStats('clubwpt').n; } catch { /* no club store */ }
  return !club && (H.history.drills.n || 0) + clubDrills < 10;
}
export function buildPlan(H, hist = load().hist) {
  const itemSecs = itemHist(hist);
  if (isPlacementDue(H)) {
    const secD = secPer(itemSecs, DEF_SEC_DRILL);
    return { placement: true, hands: 0, drills: PLACEMENT.length, reviews: 0, secD, secH: DEF_SEC_HAND, estSec: Math.round(PLACEMENT.length * secD), focusText: 'Placement round: one spot of each type to find your first leak' };
  }
  const secD = secPer(itemSecs, DEF_SEC_DRILL), secH = secPer(hist.hand, DEF_SEC_HAND);
  let n = Math.round((TARGET_SEC - HANDS * secH) / secD);
  n = Math.max(MIN_ITEMS, Math.min(MAX_ITEMS, n));
  const reviews = Math.min(SCH.dueCount(), MAX_REVIEWS, Math.floor(n / 3));
  const top = leakPlan(H).top[0], fl = firstLeak();
  const focusText = top ? leakLabel(top) : fl ? `Your first leak, found in placement: ${fl.text}` : 'No leak on record yet: mixed spots to find your level';
  return { placement: false, hands: HANDS, drills: n - reviews, reviews, secD, secH, estSec: Math.round(HANDS * secH + n * secD), focusText };
}
const mins = (s) => Math.max(1, Math.round(s / 60));
const total = (p) => p.hands + p.drills + p.reviews;

// focus object for a where-key (postflop street/facing, preflop spot) in the shape drill-plan.js expects
export function focusFromWhere(where) {
  const m = /^(flop|turn|river) (facing a bet|acting first|checked to|first to act)$/.exec(where);
  if (m) return { leak: null, key: where, post: true, street: m[1], facing: m[2] === 'facing a bet', where };
  return { leak: null, key: where, post: false, preKey: where, where };
}
const whereText = (where) => leakWhere(where + '|');

// ---------- session ----------
function newSession(H) {
  const plan = buildPlan(H), ch = {};
  for (const [w, sp] of Object.entries(CH.data().spots)) { const a = CH.accuracy(w); ch[w] = [a.chances, a.correct]; }
  const s = { day: dayKey(), mode: plan.placement ? 'placement' : 'daily', plan, step: 'plan', started: false, handsDone: 0, handT0: 0, items: [], ch, t0: Date.now(), done: false, summary: null };
  load().sess = s; save();
  return s;
}
const stepItems = (s, step) => s.items.filter(i => i.step === step);
// due reviews can come up inside the drill stream; they count toward the session's reviews, not its drills,
// so the session is drills + reviews items in all (the card's numbers), however they interleave
const drillsDone = (s) => stepItems(s, 'drill').filter(i => !i.review).length;
export const drillStepDone = (s) => drillsDone(s) >= s.plan.drills || stepItems(s, 'drill').length >= s.plan.drills + (s.plan.reviews || 0); // misses coming back count as items: never more than drills + reviews
const reviewsDone = (s) => s.items.filter(i => i.review && i.step !== 'placement').length;
const doneCount = (s) => s.handsDone + s.items.length;
export const sessionTotal = (s) => (s.mode === 'placement' ? PLACEMENT.length : total(s.plan));

function rootAttrs(s, step) { return `data-today="${step}" data-today-index="${doneCount(s)}" data-today-total="${sessionTotal(s)}"`; }

// ---------- module state ----------
let C = null;            // ctx from app.js
let shownAt = 0, installed = false;
const $ = (id) => document.getElementById(id);

export function install(ctx) {
  C = ctx;
  if (installed) return; installed = true;
  window.addEventListener('click', onNextCapture, true);
  document.addEventListener('click', onAnswer);
}
const todayRoot = () => document.querySelector('#panel.on [data-today]');

function markRoot(step) {
  const s = cur(), v = C.panelView();
  if (!s || !v) return;
  v.setAttribute('data-today', step); v.setAttribute('data-today-index', doneCount(s)); v.setAttribute('data-today-total', sessionTotal(s));
  const label = step === 'placement' ? 'Placement' : step === 'review' ? 'Review' : 'Drill';
  const inStep = step === 'placement' ? PLACEMENT.length : step === 'review' ? s.stepTotal || 0 : s.plan.drills;
  const n = step === 'drill' ? drillsDone(s) : stepItems(s, step).length;
  v.insertAdjacentHTML('afterbegin', `<p class="td-prog small dim" data-td-prog>${label} ${Math.min(n + 1, inStep)} of ${inStep} · Today item ${doneCount(s) + 1} of ${sessionTotal(s)}</p>`);
  shownAt = Date.now();
}

// an answered item inside Today: record result and measured seconds
function onAnswer(e) {
  const b = e.target.closest && e.target.closest('.drill-acts .btn, .quiz-acts .btn');
  if (!b || !todayRoot()) return;
  const s = cur(); if (!s || !['drill', 'review', 'placement'].includes(s.step)) return;
  const acts = b.closest('.drill-acts, .quiz-acts'), root = b.closest('[data-judgment]');
  if (!acts || !root || !acts.dataset.done || root.dataset.tdCounted) return;
  root.dataset.tdCounted = '1';
  const g = root.querySelector('.drill-out .grade, .quiz-out .grade');
  const gc = g ? (g.classList.contains('g') || g.classList.contains('qok') ? 'g' : g.classList.contains('y') ? 'y' : 'r') : 'r';
  const pre = root.dataset.judgment === 'drill-preflop';
  const ok = gc === 'g' || (!pre && gc === 'y' && root.dataset.judgment !== 'quiz');
  const sec = Math.max(1, Math.min(120, Math.round((Date.now() - shownAt) / 1000)));
  const best = /best:(\d+)/.exec(root.dataset.solver || ''), idx = [...acts.querySelectorAll('.btn')].findIndex(x => x.classList.contains('chosen'));
  const it = { step: s.step, jud: root.dataset.judgment, ok, sec, leak: root.getAttribute('data-leak') || '', why: root.getAttribute('data-why') || '',
    spot: ((root.querySelector('.drill-spot') || {}).textContent || '').trim(), dif: +root.dataset.dif || 0, review: root.dataset.review === '1', pre };
  if (s.step === 'placement') {
    it.tag = PLACEMENT[s.items.length] ? PLACEMENT[s.items.length].where : '';
    if (pre && !ok && best && idx >= 0) it.dir = idx > +best[1] ? 'too loose' : 'too tight'; // more aggressive than the solver's pick, or less
  }
  s.items.push(it);
  const h = load().hist; h.drill.push(sec); if (h.drill.length > 60) h.drill.shift();
  save();
  const top = document.querySelector('#panel.on [data-today]');
  if (top) { top.setAttribute('data-today-index', doneCount(s)); }
  const pg = document.querySelector('#panel.on [data-td-prog]');
  if (pg) pg.textContent = `${pg.textContent.split(' · ')[0]} done · Today item ${doneCount(s)} of ${sessionTotal(s)}`;
}

// the "Next" of a Today drill item: stay in the stream until the step's count is reached, then move on
function onNextCapture(e) {
  const b = e.target.closest && e.target.closest('.drill-next');
  if (!b || !todayRoot()) return;
  const s = cur(); if (!s) return;
  if (['drill', 'review', 'placement'].includes(s.step) && shownAt) { // full item time: shown -> Next (reveal reading included)
    const h = load().hist; (h.item = h.item || []).push(Math.max(2, Math.min(180, Math.round((Date.now() - shownAt) / 1000)))); if (h.item.length > 60) h.item.shift(); shownAt = 0; save();
  }
  if (s.step === 'placement') { e.stopImmediatePropagation(); e.preventDefault(); placementNext(s); return; }
  if (s.step === 'drill' && drillStepDone(s)) { e.stopImmediatePropagation(); e.preventDefault(); toStep('review'); return; }
  if (s.step === 'review' && stepItems(s, 'review').length >= (s.stepTotal || 0)) { e.stopImmediatePropagation(); e.preventDefault(); toStep('summary'); }
}

// ---------- screens ----------
const show = (html) => C.openPanel('Today', html);

export function openToday(ctx, opts = {}) {
  install(ctx);
  let s = cur();
  if (!s) s = newSession(ctx.H);
  if (opts.interstitial && s.step === 'hands') return showHandsStop(s);
  route(s);
}
function route(s) {
  hideBar();
  if (s.step === 'plan') return showPlan(s);
  if (s.step === 'hands') return startHands(s);
  if (s.step === 'drill') return runStream(s, 'drill');
  if (s.step === 'review') return runStream(s, 'review');
  if (s.step === 'placement') return placementRun(s);
  if (s.step === 'placementResult') return showPlacementResult(s);
  return showSummary(s);
}
function toStep(step) {
  const s = cur(); if (!s) return;
  if (step === 'review') {
    const n = Math.min(SCH.dueCount(), Math.max(0, (s.plan.reviews || 0) - reviewsDone(s)));
    if (!s.plan.reviews || n <= 0) step = 'summary'; else s.stepTotal = n;
  }
  s.step = step; save(); route(s);
}

function showPlan(s) {
  const p = s.plan, resume = s.started;
  const lines = p.placement
    ? [`<li>${p.drills} quick spots, one of each type</li>`, '<li>Ends by naming your first leak</li>']
    : [`<li>${p.hands} hands at the table</li>`, `<li>${p.drills} drills, most on your top leak</li>`, p.reviews ? `<li>${p.reviews} review${p.reviews > 1 ? 's' : ''} due today</li>` : '<li>No reviews due today</li>'];
  show(`<div class="td" ${rootAttrs(s, 'plan')}>
    <h2 class="td-h">About ${mins(p.estSec)} min</h2>
    <ul class="td-plan">${lines.join('')}</ul>
    <p class="td-focus">${esc(p.focusText)}</p>
    <p class="small dim">Estimated from your pace: ${Math.round(p.secD)} s per drill, reveal included${p.placement ? '' : `, ${Math.round(p.secH)} s per hand`}${itemHist(load().hist).length >= 5 ? ' (measured)' : ' (a default until I have measured you)'}.</p>
    <div class="drill-next-bar"><button class="btn primary wide" data-today-start>${resume ? 'Resume' : 'Start'}</button></div></div>`);
  C.panelView().querySelector('[data-today-start]').addEventListener('click', () => {
    s.started = true; s.t0 = s.t0 || Date.now();
    s.step = s.mode === 'placement' ? 'placement' : s.plan.hands > 0 && s.handsDone < s.plan.hands ? 'hands' : 'drill'; save(); route(s);
  });
}

// ----- hands -----
function hideBar() { const b = $('todayBar'); if (b) b.hidden = true; }
function paintBar(s) {
  const b = $('todayBar'); if (!b) return;
  b.hidden = false; b.setAttribute('data-today', 'hands'); b.setAttribute('data-today-index', doneCount(s)); b.setAttribute('data-today-total', sessionTotal(s));
  b.querySelector('.td-bar-t').textContent = `Today · hand ${Math.min(s.handsDone + 1, s.plan.hands)} of ${s.plan.hands}`;
}
function startHands(s) {
  if (s.handsDone >= s.plan.hands) { s.step = 'drill'; save(); return route(s); }
  s.handT0 = Date.now(); save();
  paintBar(s); C.playTable();
}
// true while the hands block is on screen (app.js skips the orbit review panel then: it would cover the table mid-block)
export const handsActive = () => { const b = $('todayBar'); return !!b && !b.hidden; };
// app.js calls this after every finished hand; true when the planned hands are done and the app should return to Today
export function handDone() {
  const s = cur(), b = $('todayBar');
  if (!s || s.step !== 'hands' || !b || b.hidden) return false;
  const h = load().hist; h.hand.push(Math.max(5, Math.min(300, Math.round((Date.now() - s.handT0) / 1000)))); if (h.hand.length > 60) h.hand.shift();
  s.handsDone++; s.handT0 = Date.now(); save(); paintBar(s);
  if (s.handsDone >= s.plan.hands) { s.step = 'drill'; save(); return true; }
  return false;
}
// app.js: after the menu is up again (planned hands done, or the player tapped Back to Today)
export function afterHands(manual) {
  const s = cur(); if (!s) return;
  hideBar();
  if (manual && s.step === 'hands') return showHandsStop(s);
  route(s);
}
function showHandsStop(s) {
  show(`<div class="td" ${rootAttrs(s, 'hands')}>
    <h2 class="td-h">Hands: ${s.handsDone} of ${s.plan.hands} played</h2>
    <p class="dim">They count as real play. Finish them, or skip to the drills.</p>
    <div class="drill-next-bar"><button class="btn primary wide" data-today-next>Back to the table</button></div>
    <p><button class="btn wide" data-today-skip>Skip the rest of the hands</button></p></div>`);
  const v = C.panelView();
  v.querySelector('[data-today-next]').addEventListener('click', () => { s.handT0 = Date.now(); paintBar(s); C.playTable(); });
  v.querySelector('[data-today-skip]').addEventListener('click', () => { s.step = 'drill'; save(); route(s); });
}
export function wireBar() {
  const b = $('todayBar'); if (!b) return;
  b.querySelector('[data-today-back]').addEventListener('click', () => C.backToToday());
}

// ----- drills / reviews -----
function drillCtx() {
  const base = C.drillCtx();
  return { ...base, openPanel: (t, h) => { C.openPanel('Today', h); markRoot(cur().step); } };
}
async function runStream(s, step) {
  const H = C.H, dctx = drillCtx(), inst = C.installPostflopDrills, start = C.startDrills;
  inst(dctx, C.openDrills);
  let focus;
  if (step === 'review') focus = null;                       // no focus: due items go first
  else if (!leakPlan(H).top.length && firstLeak()) focus = focusFromWhere(firstLeak().where); // the placement round's first leak
  await start(dctx, focus === undefined ? {} : { focus });
}

// ----- placement -----
function placementRun(s) {
  const n = s.items.length;
  if (n >= PLACEMENT.length) { s.step = 'placementResult'; save(); return route(s); }
  const dctx = drillCtx();
  C.installPostflopDrills(dctx, C.openDrills);
  return C.startDrills(dctx, { focus: focusFromWhere(PLACEMENT[n].where) });
}
function placementNext(s) {
  if (s.items.length >= PLACEMENT.length) { s.step = 'placementResult'; save(); return route(s); }
  placementRun(s);
}
// weakest spot type by result: a miss on a clear spot (low solver difficulty) first; with no miss, the hardest spot
export function weakest(items) {
  const miss = items.filter(i => !i.ok && i.tag);
  if (miss.length) return miss.slice().sort((a, b) => a.dif - b.dif)[0];
  return items.filter(i => i.tag).sort((a, b) => b.dif - a.dif)[0] || null;
}
function showPlacementResult(s) {
  if (!s.placement) {
    const w = weakest(s.items), missed = w && !w.ok;
    const key = w ? (w.dir ? `${w.tag}|${w.dir}` : w.tag) : '';
    s.placement = w ? { where: w.tag, key, text: whereText(w.tag), missed: !!missed, right: s.items.filter(i => i.ok).length, of: s.items.length } : null;
    if (s.placement) { load().firstLeak = { where: w.tag, key, text: s.placement.text, day: s.day }; }
    load().placed = true; save();
  }
  const p = s.placement;
  show(`<div class="td" ${rootAttrs(s, 'placement')}>
    <h2 class="td-h">${p ? p.right + ' of ' + p.of + ' right' : 'Placement done'}</h2>
    ${p ? `<p class="td-first" data-placement-leak="${esc(p.key)}">${p.missed ? 'Your weakest spot' : 'No miss, so the hardest spot'}: <b>${esc(p.text)}</b></p>
    <p class="dim">Your next session aims at it, and it shows on your leak card.</p>` : '<p class="dim">No result to name yet.</p>'}
    <div class="drill-next-bar"><button class="btn primary wide" data-today-next>See what comes next</button></div></div>`);
  C.panelView().querySelector('[data-today-next]').addEventListener('click', () => { s.step = 'summary'; save(); route(s); });
}

// ---------- summary ----------
const pct100 = (x) => Math.round(100 * x);
export function leakRows(H) {
  const rows = [], seen = new Set(), fl = firstLeak();
  const keys = leakPlan(H).top.slice(0, 3).map(l => ({ key: l.key, where: l.key.split('|')[0], l }));
  if (!keys.length && fl) keys.push({ key: fl.key, where: fl.where, l: null });
  for (const { key, where, l } of keys) {
    if (seen.has(where)) continue; seen.add(where);
    const bn = CH.beforeNow(where);
    if (!bn.before.n || !bn.now.n || bn.before.pct == null || bn.now.pct == null) continue;
    rows.push({ key, where, before: pct100(bn.before.pct), now: pct100(bn.now.pct), nb: bn.before.n, nn: bn.now.n, l });
  }
  return rows;
}
// BB saved in his play today: a spot counts only when the gain clears the noise guard; then the misses it avoided today
// (versus the "before" error rate) times the average price of one miss. Zero otherwise.
export function bbSaved(H, s) {
  let saved = 0;
  for (const l of leakPlan(H).top) {
    if (!(l.ev > 0 && l.n > 0)) continue;
    const where = l.key.split('|')[0], bn = CH.beforeNow(where), a = CH.accuracy(where), s0 = s.ch[where] || [0, 0];
    const dn = a.chances - s0[0], dk = a.correct - s0[1];
    if (dn <= 0 || !bn.before.n || !bn.now.n) continue;
    const ok = gainOk({ k: Math.round(bn.now.pct * bn.now.n), n: bn.now.n }, { k: Math.round(bn.before.pct * bn.before.n), n: bn.before.n });
    if (!ok) continue;
    const expected = (1 - bn.before.pct) * dn, actual = dn - dk;
    if (expected > actual) saved += (expected - actual) * (l.ev / l.n);
  }
  return Math.round(saved * 10) / 10;
}
const STEP_WORDS = ['next day', '3 days after a right answer', '7 days', '16 days'];
export function dueTomorrow() {
  const today = dayNum(), out = [];
  const label = (e) => e.kind === 'pre' && e.spec && e.spec.label ? e.spec.label : e.kind === 'post' ? 'Postflop spot' : e.kind === 'quiz' ? 'Quiz question' : 'Drill spot';
  for (const e of Object.values(SCH.dump().items)) {
    if (e.due > today + 1) continue;
    const why = e.due <= today ? 'Still due, not reached today' : e.step === 0 && e.last === today ? 'Missed today' : `Scheduled review (step ${e.step + 1} of 4)`;
    out.push({ text: label(e), why, due: e.due, step: e.step });
  }
  const g = new Map();
  for (const d of out) { const k = d.text + '|' + d.why, e = g.get(k); if (e) e.n++; else g.set(k, { ...d, n: 1 }); }
  return [...g.values()].map(d => ({ ...d, text: d.n > 1 ? `${d.text} (${d.n} hands)` : d.text })).sort((a, b) => (a.why === 'Missed today' ? 0 : 1) - (b.why === 'Missed today' ? 0 : 1));
}
/* before -> now is % played right; the word says which way, and only when the gap beats noise */
const DIR_WORD = { up: 'Better.', down: 'Worse.', flat: 'No clear change yet.' };
function rowDir(r) {
  const a = wilson(Math.round(r.before * r.nb / 100), r.nb), b = wilson(Math.round(r.now * r.nn / 100), r.nn);
  return b.lo > a.hi ? 'up' : b.hi < a.lo ? 'down' : 'flat';
}
function showSummary(s) {
  if (!s.summary) {
    const H = C.H, elapsed = Math.round((Date.now() - (s.t0 || Date.now())) / 1000);
    s.summary = { rows: leakRows(H).map(r => ({ key: r.key, where: r.where, before: r.before, now: r.now, nb: r.nb, nn: r.nn, text: r.l ? leakSentence(r.l) : r.where })), bb: bbSaved(H, s), due: dueTomorrow(), elapsed };
    s.done = true; save();
  }
  const m = s.summary, miss = s.items.filter(i => !i.ok).length;
  // B-025: the misses themselves, tappable (spot and what it trains), deduped by spot text
  const seenM = new Set(), missList = s.items.filter(i => !i.ok && i.spot && !seenM.has(i.spot) && seenM.add(i.spot)).slice(0, 12)
    .map(i => `<details class="rv-miss" data-miss><summary><span class="grade r">Miss</span> ${esc(i.spot)}</summary>${i.why || i.leak ? `<p class="small dim">${esc(i.why || i.leak)}</p>` : ''}<p class="small dim">${i.pre ? 'Preflop' : 'Postflop'} drill${i.review ? ', a review' : ''}.</p></details>`).join('');
  const rows = m.rows.map(r => `<div class="td-row" data-leak-row data-leak="${esc(r.key)}" data-acc-before="${r.before}" data-acc-now="${r.now}">
      <span class="td-row-n">${esc(r.text)}</span><b>${r.before}% → ${r.now}%</b><i class="small dim">played right in your first ${r.nb} chances → your latest ${r.nn}. <em class="dir-${rowDir(r)}">${DIR_WORD[rowDir(r)]}</em></i></div>`).join('');
  const shown = m.due.slice(0, 8);
  const due = shown.map(d => `<li data-due-tomorrow data-why="${esc(d.why)}"><span>${esc(d.text)}</span><em>${esc(d.why)}</em></li>`).join('');
  const fl = s.placement ? `<p class="td-first">Your first leak: <b>${esc(s.placement.text)}</b>. The next session aims at it.</p>` : '';
  show(`<div class="td td-sum" ${rootAttrs(s, 'summary')}>
    <h2 class="td-h">Today in numbers</h2>
    <p class="dim">${s.items.length} answered, ${miss} missed${s.handsDone ? `, ${s.handsDone} hand${s.handsDone > 1 ? 's' : ''} played` : ''}, ${mins(m.elapsed)} min since you started today.</p>
    ${fl}
    ${rows ? `<div class="sec-h">Your top leak${m.rows.length > 1 ? "s" : ""}</div>${rows}` : '<p class="dim">No spot has enough answers yet to show before and now.</p>'}
    <div class="td-bb" data-bb-saved="${m.bb.toFixed(1)}">${m.bb > 0 ? `About ${m.bb.toFixed(1)} BB saved in your play today` : 'No BB saved in your play yet: it counts only when a real gain shows up.'}</div>
    <div class="sec-h">Tomorrow</div>
    ${due ? `<ul class="td-dlist">${due}</ul>${m.due.length > shown.length ? `<p class="small dim">${m.due.length - shown.length} more</p>` : ''}` : '<p class="dim">Nothing is scheduled for tomorrow.</p>'}
    ${missList ? `<div class="sec-h">What you missed (tap to see it)</div><div class="rv-misses">${missList}</div>` : ''}
    <div class="td-end-btns"><button class="btn primary wide" type="button" data-today-play>Play a new table</button>
    <button class="btn ghost wide" type="button" data-today-again>More drills</button><button class="btn ghost wide" type="button" data-today-leaks>Leak card</button></div>
    <div class="drill-next-bar"><button class="btn wide" data-today-close>Done</button></div></div>`);
  const v = C.panelView(), go = (id) => () => { C.closePanel(); const b = document.getElementById(id); if (b) b.click(); };
  v.querySelector('[data-today-close]').addEventListener('click', () => C.closePanel());
  v.querySelector('[data-today-play]').addEventListener('click', go('modeCash')); // Play from home: always a fresh table
  v.querySelector('[data-today-again]').addEventListener('click', go('modeDrills'));
  v.querySelector('[data-today-leaks]').addEventListener('click', go('menuLeaks'));
}

// ---------- home ----------
export function homeUpdate(H) {
  const el = $('todaySub'), dn = document.querySelector('#modeToday [data-due-count]');
  if (!el) return;
  const s = cur(), due = SCH.dueCount();
  if (dn) dn.textContent = String(due);
  const dl = $('todayDue'); if (dl) dl.lastChild.textContent = ` due ${due === 1 ? 'review' : 'reviews'}`;
  if (s && s.done) el.textContent = 'Done for today. Tap to see the summary.';
  else if (s && s.started) el.textContent = `Resume: ${doneCount(s)} of ${sessionTotal(s)} done`;
  else {
    const p = buildPlan(H);
    el.textContent = p.placement ? `Placement round, about ${mins(p.estSec)} min` : `${p.hands} hands, ${p.drills} drills${p.reviews ? `, ${p.reviews} reviews` : ''} · about ${mins(p.estSec)} min`;
  }
}
