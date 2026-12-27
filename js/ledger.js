// HEAL W1-LEDGER (R1): ONE ledger. Every count a screen shows about his play comes from here: graded spots, right / mistake
// counts, BB lost, per-leak chances / mistakes / cost, hands played, net and win rate, the one-button baseline, and the label of
// the window the numbers cover. Home, Progress, Analysis (Stats, Leaks), Report and the end-of-table line read these functions;
// they never count for themselves. Pure of DOM; one store of its own (pc-ledger-v1, in "Back up my play").
//
// Scopes: 'clubwpt' (pc-club-v1, his real game) and 'six' (poker-coach-history-v1). Never summed together.
// Windows: {window:'all'} lifetime | {window:'last', n} his last n stored hands | {window:'day', day} one calendar day (default
//          today) | {window:'session', since} hands dealt since a time (this table) | {window:'days', days} the last N days.
//
// The rules (one predicate each, shared with the Hands list and the stores):
//   ClubWPT postflop graded spot = a decision counted in the vs-this-table record (rec.cp, club-post.js recordDecision): live,
//     unassisted, the table answer was ready, booked to a leak type or "other spots" (B-099 c). Right = not a mistake
//     (club-post-leaks isMistake = the table chip's rule; Fine counts as right). BB lost = lossBB of its mistakes (all priced).
//   ClubWPT preflop: graded vs the table answer when one coloured the chip (rec.pool), else Balanced; two separate tallies (B-198).
//   There is no Balanced postflop grade at the ClubWPT table (B-210): balancedPost is reported as "not measured", never as 0.
//   6-max graded spot = a decision with a solver mix on an exact/solved spot (Balanced); mistake = a recorded leak or a red chip
//     (B-099: a red chip is never read as right); BB lost = the leak's measured price (unpriced mistakes are counted, not priced).
//
// Lifetime totals never fall (B-126): the hand stores keep the newest 400 hands; a hand leaving a store is first added to
// per-day totals here (retire, called by history.js), and "all" = retired days + stored hands. Hands that left the store before
// the ledger existed are counted from the hand numbers (legacyHands) and, for ClubWPT graded spots, from the old record's totals
// (club-post.js legacy); both are labelled and never enter the win rate (their results are unknown).
import * as H from './history.js';
import * as CLUB from './club-store.js';
import * as CP from './club-post.js';
import * as AH from './all-hands.js';
import * as LS from './leakstate.js';
import { barText } from './leakstate.js';
import { isMistake as postMistake, RECORD_IDS, BOOK_IDS, OTHER, policiesOf, policyRight, POLICIES } from './club-post-leaks.js';
import { leakSentence, dropThinPairs } from './leak-words.js';
import { dayOf } from './schedule.js';
import { STAMP_TAG } from './model.js';

export const KEY = 'pc-ledger-v1';
const DAY = 864e5;
const r1 = (x) => Math.round(x * 10) / 10;
let store = null;
function load() {
  if (store) return store;
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1 && o.retired) return (store = o); } catch { /* fresh */ }
  return (store = { v: 1, retired: { clubwpt: {}, six: {} } });
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(load())); } catch { /* memory only */ } };
export function reset() { store = null; }

// ---- one hand -> its tallies (the only place a decision is counted) ----
const zero = () => ({ hands: 0, known: 0, net: 0, net2: 0, n: 0, ok: 0, m: 0, bb: 0, unpriced: 0, ungraded: 0, assisted: 0, likely: 0, decisions: 0,
  pre: { tn: 0, tm: 0, bn: 0, bm: 0 }, leaks: {}, pol: { fold: 0, call: 0, bet: 0 }, polN: 0, polOk: 0 });
export const isClubGraded = (d) => !!(d && d.cp && CP.counts(d));
export const isSixGraded = (d) => !!(d && d.mode !== 'clubwpt' && !d.assisted && d.estimate !== true && !d.unreached && d.mix && d.mix.length && (d.quality === 'exact' || d.quality === 'solved'));
export const isSixMistake = (d) => !!(d.leak || d.gcls === 'r');
export function handTally(h, scope = h && h.mode === 'clubwpt' ? 'clubwpt' : 'six') {
  const T = zero();
  if (!h) return T;
  T.hands = 1;
  if (typeof h.net === 'number' && h.bb) { const v = h.net / h.bb; T.known = 1; T.net = v; T.net2 = v * v; }
  if (h.skip && h.skip.n > 0) { T.hands += h.skip.n; T.known += h.skip.n; T.net += h.skip.net; T.net2 += h.skip.net2; } /* I-041: hands the coach played for him before the flop */
  for (const d of h.decisions || []) {
    T.decisions++;
    if (d.assisted) { T.assisted++; continue; }
    if (scope === 'clubwpt') {
      if (d.street && d.street !== 'preflop') {
        if (isClubGraded(d)) {
          const bad = postMistake(d), loss = bad ? Math.max(0, d.br.lossBB || 0) : 0, id = d.postLeak;
          T.n++; if (bad) { T.m++; T.bb += loss; } else T.ok++;
          const L = T.leaks[id] || (T.leaks[id] = [0, 0, 0]); L[0]++; if (bad) { L[1]++; L[2] += loss; }
          const p = policiesOf(d); T.polN++; if (!bad) T.polOk++; for (const k of POLICIES) T.pol[k] += p[k];
        } else { T.ungraded++; if (AH.likelyMistake(d)) T.likely++; }
      } else {
        const g = AH.gradeOf(d);
        if (g.table) { T.pre.tn++; if (g.table.mistake) T.pre.tm++; }
        else if (g.balanced) { T.pre.bn++; if (g.balanced.mistake) T.pre.bm++; }
        else { T.ungraded++; if (g.likely) T.likely++; }
      }
    } else if (isSixGraded(d) && !(d.street && d.street !== 'preflop' && isSixMistake(d) && !(d.leak && d.leak.ev > 0))) { /* D19: an unpriced postflop frequency gap shows the chip but never counts */
      const bad = isSixMistake(d), ev = bad && d.leak && d.leak.ev > 0 ? d.leak.ev : 0;
      T.n++; if (bad) { T.m++; T.bb += ev; if (!ev) T.unpriced++; } else T.ok++;
      const id = bad ? (d.leak ? d.leak.key : OTHER) : (d.leak ? d.leak.key : null);
      if (id) { const L = T.leaks[id] || (T.leaks[id] = [0, 0, 0]); L[0]++; if (bad) { L[1]++; L[2] += ev; } }
    } else { T.ungraded++; if (AH.likelyMistake(d)) T.likely++; }
  }
  return T;
}
function add(A, B) {
  for (const k of ['hands', 'known', 'net', 'net2', 'n', 'ok', 'm', 'bb', 'unpriced', 'ungraded', 'assisted', 'likely', 'decisions', 'polN', 'polOk']) A[k] += B[k] || 0;
  for (const k of ['tn', 'tm', 'bn', 'bm']) A.pre[k] += (B.pre || {})[k] || 0;
  for (const k of POLICIES) A.pol[k] += (B.pol || {})[k] || 0;
  for (const [id, v] of Object.entries(B.leaks || {})) { const L = A.leaks[id] || (A.leaks[id] = [0, 0, 0]); L[0] += v[0]; L[1] += v[1]; L[2] += v[2]; }
  return A;
}

// ---- I-341 part 1 (Taste-Team round 4, 2026-12-18): the version stamp on every row written from now on ----
// row.v = 'a<app version>:<model hash>' (js/model.js STAMP_TAG): the app and the table model that graded it, so a later check can
// list the answers that changed after he was graded. Set once when the row is written; rows written before carry none and are
// never re-tagged. Rows: every hand (both scopes, history.js beginHand; its decisions are graded under the hand's stamp), every
// drill schedule item (club-post-drills.js record), and the retired day totals keep the set of tags they absorbed (vs).
export const STAMP = STAMP_TAG;
export function stampRow(row) { if (row && typeof row === 'object' && !row.v) row.v = STAMP_TAG; return row; }
H.setStamp(stampRow);

// ---- retire: a hand leaving the 400-hand store (history.js capStore) ----
export function retire(h, scope) {
  const s = load(), R = s.retired[scope] || (s.retired[scope] = {}), day = dayOf(h.t || 0);
  const T = handTally(h, scope), D = R[day] || (R[day] = zero());
  add(D, T);
  D.leaks = Object.fromEntries(Object.entries(D.leaks).map(([k, v]) => [k, [v[0], v[1], +v[2].toFixed(3)]]));
  D.net = +D.net.toFixed(3); D.net2 = +D.net2.toFixed(3); D.bb = +D.bb.toFixed(3);
  if (h.v && !(D.vs || []).includes(h.v)) D.vs = [...(D.vs || []), h.v]; // I-341: which versions graded the hands in this day's totals
  s.first = s.first || {}; if (!s.first[scope] || (h.t || 0) < s.first[scope]) s.first[scope] = h.t || 0;
  save();
}
H.setRetire(retire);
CP.setHandCount(() => handsPlayed('clubwpt'));

// stored hands of a scope (finished only; the live hand is not his result yet), oldest first
const stored = (scope) => AH.hands({ mode: scope === 'clubwpt' ? 'clubwpt' : 'six', live: false }).slice().sort((a, b) => (a.t || 0) - (b.t || 0));
const retiredDays = (scope) => load().retired[scope] || {};
const retiredTotal = (scope) => Object.values(retiredDays(scope)).reduce((A, D) => add(A, D), zero());
// hands that left the store before the ledger existed: counted from hand numbers (no result known)
export function legacyHands(scope) {
  const hs = stored(scope); if (!hs.length) return 0;
  const first = Math.min(...hs.map(h => (h.no || 1) - (h.skip ? h.skip.n : 0))), pinned = H.pinnedHands(scope).length;
  return Math.max(0, first - 1 - retiredTotal(scope).hands - pinned);
}
const skippedIn = (hs) => hs.reduce((a, h) => a + (h.skip ? h.skip.n : 0), 0);
export const netBB = (h) => (h.bb ? (h.net || 0) / h.bb : 0) + (h.skip ? h.skip.net : 0); // this hand, with the skipped hands before it
export const handsPlayed = (scope) => stored(scope).length + skippedIn(stored(scope)) + retiredTotal(scope).hands + legacyHands(scope);

// ---- windows ----
const fmtDate = (t) => { try { return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); } catch { return ''; } };
function pick(scope, w) {
  const hs = stored(scope), today = dayOf();
  switch (w.window) {
    case 'last': { const n = Math.max(1, w.n || 100), sel = hs.slice(-n); return { hands: sel, days: [], label: `Your last ${sel.length} hand${sel.length === 1 ? '' : 's'}`, short: `last ${sel.length} hands` }; }
    case 'day': { const d = w.day ?? today; return { hands: hs.filter(h => dayOf(h.t || 0) === d), days: [d], label: d === today ? 'Today' : fmtDate(d * DAY + 12 * 3600e3), short: d === today ? 'today' : 'that day' }; }
    case 'session': { const since = w.since || 0; return { hands: hs.filter(h => (h.t || 0) >= since), days: [], label: 'This table', short: 'this table' }; }
    case 'days': { const D = w.days || 30, from = (w.now || Date.now()) - D * DAY, d0 = dayOf(from); return { hands: hs.filter(h => (h.t || 0) >= from), days: Object.keys(retiredDays(scope)).map(Number).filter(d => d >= d0), label: `Last ${D} days`, short: `last ${D} days` }; }
    default: return { hands: hs, days: Object.keys(retiredDays(scope)).map(Number), all: true, label: 'All time', short: 'all time' };
  }
}
// win rate per 100 hands with a "how sure" range (B-246): normal approximation on per-hand results (SD from sum and sum of squares),
// 95% range = mean +- 1.96 SE; in BB and in buy-ins (100 BB). Under 30 hands the range is reported but flagged as too wide to read.
export function winRate(T) {
  const n = T.known; if (!n) return null;
  const mean = T.net / n, v = n > 1 ? Math.max(0, (T.net2 - n * mean * mean) / (n - 1)) : 0, se = Math.sqrt(v / n);
  const per100 = 100 * mean, lo = 100 * (mean - 1.96 * se), hi = 100 * (mean + 1.96 * se);
  return { n, per100: r1(per100), lo: r1(lo), hi: r1(hi), buyins: +(per100 / 100).toFixed(2), buyinsLo: +(lo / 100).toFixed(2), buyinsHi: +(hi / 100).toFixed(2), sure: n >= 30 && (hi - lo) < 400 ? 'some' : 'not yet' };
}
// the one-button baseline on a tally: {you:{k,n}, base:{policy,k,n}} (B-230)
export function skillOfTally(T) {
  if (!T.polN) return { you: { k: T.ok, n: T.n }, base: null };
  const best = POLICIES.reduce((a, b) => (T.pol[b] > T.pol[a] ? b : a));
  return { you: { k: T.polOk, n: T.polN }, base: { policy: best, k: T.pol[best], n: T.polN } }; // same spots on both sides
}
// everything a screen shows for one scope and window
export function summary({ scope = 'clubwpt', window = 'all', ...w } = {}) {
  const P = pick(scope, { window, ...w });
  const T = P.hands.reduce((A, h) => add(A, handTally(h, scope)), zero());
  for (const d of P.days) { const D = retiredDays(scope)[d]; if (D) add(T, D); }
  let legacy = null, legacyH = 0;
  if (P.all) {
    legacyH = legacyHands(scope); T.hands += legacyH;
    const lg = scope === 'clubwpt' ? CP.legacy() : null;
    if (lg) {
      legacy = lg; T.n += lg.n; T.m += lg.m; T.ok += lg.n - lg.m; T.bb += lg.loss;
      for (const [id, r] of Object.entries(lg.ids || {})) { const L = T.leaks[id] || (T.leaks[id] = [0, 0, 0]); L[0] += r.n; L[1] += r.m; L[2] += r.loss; }
    }
  }
  const first = P.hands.length ? P.hands[0].t : null, firstAll = P.all ? Math.min(...[first, (load().first || {})[scope]].filter(x => x != null)) : first;
  const leaks = Object.fromEntries(Object.entries(T.leaks).map(([id, [n, m, loss]]) => [id, { n, m, loss: r1(loss), per100Hands: T.hands ? r1(100 * loss / T.hands) : null, perSpot: n ? r1(100 * loss / n) : null }]));
  const label = P.all && T.hands ? `All time · ${T.hands} hand${T.hands === 1 ? '' : 's'}${Number.isFinite(firstAll) ? ` since ${fmtDate(firstAll)}` : ''}` : P.label;
  return {
    scope, window, label, short: P.short, hands: T.hands, storedHands: P.hands.length, legacyHands: legacyH,
    net: r1(T.net), winrate: winRate(T),
    n: T.n, ok: T.ok, m: T.m, pct: T.n ? Math.round(100 * T.ok / T.n) : null,
    bb: r1(T.bb), unpriced: T.unpriced,
    per100Hands: T.hands ? r1(100 * T.bb / T.hands) : null,   // B-132: the headline unit
    perSpot: T.n ? r1(100 * T.bb / T.n) : null,                // the labelled second number
    leaks, other: leaks[OTHER] || { n: 0, m: 0, loss: 0 },
    ungraded: T.ungraded, assisted: T.assisted, likely: T.likely, decisions: T.decisions,
    pre: { table: { n: T.pre.tn, m: T.pre.tm }, balanced: { n: T.pre.bn, m: T.pre.bm } },
    balancedPost: scope === 'clubwpt' ? { measured: false, why: 'There is no Balanced postflop grade at the ClubWPT table; your postflop spots there are graded vs this table only.' } : { measured: true },
    skill: skillOfTally(T), legacy,
  };
}
// per-day points for a trend (B-102 / B-126): every day he played, retired days included; n = graded spots that day
export function days(scope = 'clubwpt', { last = 30 } = {}) {
  const by = new Map();
  for (const h of stored(scope)) { const d = dayOf(h.t || 0); by.set(d, add(by.get(d) || zero(), handTally(h, scope))); }
  for (const [d, D] of Object.entries(retiredDays(scope))) by.set(+d, add(by.get(+d) || zero(), D));
  return [...by.entries()].sort((a, b) => a[0] - b[0]).slice(-last).map(([day, T]) => ({ day, hands: T.hands, n: T.n, ok: T.ok, bb: r1(T.bb), net: r1(T.net) }));
}

// ---- leaks ----
// ClubWPT postflop leaks, ranked by expected BB per 100 hands played (club-post.js rankedLeaks, B-129 a / B-132 a)
export const clubLeaks = () => CP.rankedLeaks();
export const clubTop = () => CP.topLeak();
// The card a home / Progress / Analysis row shows for one ClubWPT leak id: sentence, counts, cost in both units, before -> now,
// the close bar and distance (B-209), the one-button baseline (B-230), closed state (B-136). Every number from the stores above.
export function leakCard(id) {
  const L = CP.data().ids[id]; if (!L) return null;
  const c = CP.chances(id), p = CP.priceOf(id), info = CP.closedInfo(id);
  return { id, words: CP.wordsOf(id), n: L.n, m: L.m, loss: r1(L.loss), price: p, chances: c, closed: !!info, closedInfo: info, bar: barText(c), skill: c.gate };
}
export { barText };
export const polWord = LS.polWord;
// preflop and 6-max leak lists (B-177 / B-198): ONE ranked list per table and kind, the same for the home card and Analysis.
// Sort key: priced in BB first (by BB), then by how often. ClubWPT: kind 'table' (graded vs this table, the chip's engine) and
// kind 'balanced' (no table answer existed) are separate lists. 6-max: closed spots (leakstate.js) are listed apart.
const preKey = (l) => [l.ev > 0 ? 1 : 0, l.ev > 0 ? l.ev : (l.n || 0)];
const byPre = (a, b) => { const x = preKey(a), y = preKey(b); return (y[0] - x[0]) || (y[1] - x[1]) || ((b.n || 0) - (a.n || 0)); };
export const kindOf = (l) => (l.kind || (/\|table$/.test(l.key) ? 'table' : l.mode === 'clubwpt' ? 'balanced' : 'balanced'));
export function preLeaks(scope = 'six', { kind = null, open = true } = {}) {
  let ls = scope === 'clubwpt' ? Object.values(CLUB.leaks()) : Object.values(H.history.leaks).filter(l => l.mode !== 'clubwpt');
  if (scope === 'clubwpt' && kind) ls = ls.filter(l => kindOf(l) === kind);
  if (scope === 'six' && open) ls = ls.filter(l => !LS.isResting(LS.whereOf(l.key)));
  return dropThinPairs(ls.sort(byPre)).map(l => ({ ...l, kind: scope === 'clubwpt' ? kindOf(l) : 'balanced' }));
}
// the home preflop card at ClubWPT: the table-graded list first; Balanced only when no table-graded leak exists (labelled)
export function clubPreTop() {
  const t = preLeaks('clubwpt', { kind: 'table' })[0]; if (t) return t;
  return preLeaks('clubwpt', { kind: 'balanced' })[0] || null;
}

// ---- skill line (B-230) for any set of decisions ----
// items: [{right:bool, pol:{fold,call,bet}|null, key?:string}] in the order he answered. first-sight = the first answer to a key
// (drills repeat items; every table spot is a first sight). -> {you:{k,n}, base:{policy,k,n}|null, first:{k,n}, line}
export function skillOf(items) {
  const seen = new Set(), you = { k: 0, n: 0 }, first = { k: 0, n: 0 }, pol = { fold: 0, call: 0, bet: 0 };
  let polN = 0;
  for (const it of items || []) {
    you.n++; if (it.right) you.k++;
    const isFirst = it.key == null || !seen.has(it.key); if (it.key != null) seen.add(it.key);
    if (isFirst) { first.n++; if (it.right) first.k++; }
    if (it.pol) { polN++; for (const k of POLICIES) pol[k] += it.pol[k] ? 1 : 0; }
  }
  const base = polN === you.n && polN ? (() => { const b = POLICIES.reduce((a, c) => (pol[c] > pol[a] ? c : a)); return { policy: b, k: pol[b], n: polN }; })() : null;
  return { you, base, first, line: skillLine({ you, base }) };
}
export const skillLine = ({ you, base }) => `You: ${you.k} of ${you.n}${base ? ` · one button (always ${LS.polWord(base.policy)}): ${base.k} of ${base.n}` : ''}`;
// "better" only when he beats the baseline on the same spots by the close gate's margin and on enough spots
export const beatsBaseline = (s, margin = LS.BASE_MARGIN, minN = 10) => !!(s && s.base && s.you.n >= minN && s.you.k / s.you.n - s.base.k / s.base.n >= margin);
// one-button flags for a drill / warm-up item {pick, opts:[{key,bb,lo,hi}]} (club-post-drills, ladder items)
export function itemPolicies(item) {
  const opts = (item && item.opts) || [];
  const facing = opts.some(o => o.key === 'fold' || o.key === 'call');
  const rec = { facing, br: { pick: item.pick, opts: opts.map(o => ({ k: o.key, bb: o.bb, lo: o.lo, hi: o.hi })) } };
  return Object.fromEntries(POLICIES.map(p => [p, policyRight(rec, p) ? 1 : 0]));
}
// the skill line for a window of table play (graded ClubWPT postflop spots)
export const tableSkill = (opts = {}) => summary({ scope: 'clubwpt', ...opts }).skill;

// ---- per hand (B-114): the sum of its priced mistakes, with the count ----
export function handCost(h) {
  let bb = 0, n = 0, unpriced = 0, worst = null;
  for (const d of (h && h.decisions) || []) {
    if (d.assisted || !AH.isMistake(d) || AH.likelyMistake(d)) continue;
    const c = AH.costOf(d).bb; n++;
    if (c == null) unpriced++; else { bb += c; if (!worst || c > worst.bb) worst = { bb: c, street: d.street }; }
  }
  return { bb: r1(bb), n, unpriced, worst };
}
// decision counts for a scope (B-120 / B-150): all, own (unassisted), assisted, graded, ungraded; one rule with summary()
export function decisionCounts(opts = {}) {
  const s = summary(opts), graded = s.n + s.pre.table.n + s.pre.balanced.n;
  return { all: s.decisions, assisted: s.assisted, own: s.decisions - s.assisted, graded, ungraded: s.ungraded, likely: s.likely };
}
// hands that hold a leak id's mistakes, stored + pinned past the cap (B-129), newest first
export function leakHands(id, n = 3) {
  const hs = [...H.pinnedHands('clubwpt'), ...stored('clubwpt')];
  return hs.filter(h => (h.decisions || []).some(d => d.cp && d.postLeak === id && postMistake(d))).sort((a, b) => (b.t || 0) - (a.t || 0)).slice(0, n);
}
export { RECORD_IDS, BOOK_IDS, OTHER };
export const scopeName = (s) => (s === 'clubwpt' ? 'ClubWPT' : '6-max');
export const wordsForPre = (l) => leakSentence(l);
