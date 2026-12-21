// ClubWPT postflop drills (run 8): session planner, in-session returns, cross-day schedule and hint fade. Pure of DOM.
// Spots come from data/postflop-club-drills.json (tools/build-club-drills.js). Rules (VAL-DRILL-002):
//   * >= 50% of a session's items are the top ClubWPT postflop leak (deliberate practice on the weak spot, Ericsson et al. 1993),
//     >= 40% are multiway; the other leaks interleave (Rohrer & Taylor 2007) with no more than 4 of one leak in a row
//     (unless only one leak exists); at most 20% are the older preflop club lessons.
//   * B-018: a missed item comes back ONCE later the same session (gap 2-3 items) as a SIBLING spot: same leak, new cards and numbers
//     (varied re-tests train the skill, identical ones train the item: Schmidt & Bjork 1992). The return is unscored: it never counts
//     in the session score or drill stats, and answering it right does not move the miss off tomorrow. A sibling missed is itself due
//     tomorrow. No sibling left unused: no return. The true repeat of the missed spot comes on later days: store pc-club-post-sched-v1,
//     steps 1 / 3 / 7 / 16 days (pc-sched-v1 is never written; schedule.js reads this store for the home tiles in ClubWPT mode).
//     Due reviews are served first in the session (up to a third of it) and carry review: 'due'.
//   * Hints fade with drill accuracy through drill-coach.js fadeLevel (Renkl & Atkinson 2003; Kalyuga et al. 2003).
//   * Drill results are kept per leak as drill chances. They never count toward "leak closed" (that reads live hands only).
import { fadeLevel } from './drill-coach.js';
import { bettorOf } from './drill-reads.js';
import { dayOf } from './schedule.js';
import { LEAK_IDS, LEAK_WORDS } from './club-post-leaks.js';
import { gradeOptions } from './br-view.js';
import * as RT from './rating.js';
import { STRATA, stratumOf, strataTargets } from './strata.js';
import { itemPolicies, stampRow } from './ledger.js';

export const KEY = 'pc-club-post-sched-v1';
export const STEPS = [1, 3, 7, 16];
export const GAPS = [[2, 3]];
export const TOP_SHARE = 0.5, MW_SHARE = 0.4, MAX_RUN = 4, ACT_SHARE = 0.3; // B-036: >= 30% of a set's answers bet, call or raise
const MAX_ITEMS = 400;
const ACT_FAMS = new Set(['bet', 'call', 'raise']);

const fresh = () => ({ v: 1, items: {}, stats: { n: 0, ok: 0 }, leaks: {}, shown: {}, reviews: { day: 0, n: 0 } });
const ls = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export function load() {
  const s = ls();
  try {
    const o = JSON.parse(s.getItem(KEY));
    if (o && o.v === 1 && o.items && typeof o.items === 'object') { o.stats = o.stats || { n: 0, ok: 0 }; o.leaks = o.leaks || {}; o.shown = o.shown || {}; o.reviews = o.reviews || { day: 0, n: 0 }; return o; }
  } catch { /* fresh */ }
  return fresh();
}
function save(o) {
  const ks = Object.keys(o.items);
  if (ks.length > MAX_ITEMS) ks.sort((a, b) => o.items[a].due - o.items[b].due).slice(MAX_ITEMS).forEach(k => delete o.items[k]);
  const sh = Object.keys(o.shown); // B-144: the days spots were last shown, newest 500 kept
  if (sh.length > 500) sh.sort((a, b) => o.shown[a] - o.shown[b]).slice(0, sh.length - 500).forEach(k => delete o.shown[k]);
  try { ls().setItem(KEY, JSON.stringify(o)); } catch { /* memory only */ }
}
// HEAL W2-SESSIONS. One store, one set of rules for what is due, what a review is, and when a spot is done.
//   B-130  at most REVIEW_CAP reviews are served a day; due ones go first (yesterday's misses, then the costliest), new spots take the rest
//   B-219  a cross-day review is served as a sibling (same leak, same answer class, other cards); a spot answered right on two
//          different days since its last miss is retired
//   B-190  a returned miss answered right with a different answer than the one that missed is "fixed it" (+ the BB it cost)
//   B-144  every spot's last shown day is kept (o.shown); new spots skip scheduled spots and spots shown in the last SEEN_DAYS days
//   B-163  hint fade is per leak, on answers given without opening the hint; hint-assisted answers are counted apart
// two answer classes are the same when the action is, and the size too when both name one
export function sameClass(a, b) { const [x, xs] = String(a).split(':'), [y, ys] = String(b).split(':'); return x === y && (xs == null || ys == null || xs === ys); }
export const REVIEW_CAP = 20, SEEN_DAYS = 7, NEW_HEAVY = 0.25, RETIRED = 1e9;
// day: override for tests (a day number as schedule.dayOf gives). scored false (an in-session sibling return, B-018): no stats,
// and a right answer changes nothing; a miss still puts the spot on tomorrow's queue.
// opts: scored, of (the scheduled spot this answer is a review of: a sibling was served instead of it), chose (option key), loss (BB the
// miss cost), hint (the hint was opened), review (a cross-day review: counts toward the day's review cap).
// -> the stored item (legacy shape); `record.last` holds {item, fixed, retired} of the latest call.
export function record(id, leak, ok, day = dayOf(), { scored = true, of = null, chose = null, loss = 0, hint = false, review = false, offered = null } = {}) {
  const o = load(), key = of != null ? of : id, e = o.items[key];
  o.shown[id] = day; if (of != null) o.shown[of] = day;
  const out = { item: null, fixed: null, retired: false };
  if (!scored) {
    if (ok) { out.item = e || null; record.last = out; save(o); return out.item; }
    o.items[id] = { id, leak, step: 0, due: day + STEPS[0], last: day, seen: (o.items[id] ? o.items[id].seen : 0) + 1, streak: 0, cost: Math.max(loss || 0, (o.items[id] || {}).cost || 0), miss: { ck: chose, loss: +(loss || 0).toFixed(2), day } }; stampRow(o.items[id]); /* I-341: version of this answer */
    save(o); out.item = o.items[id]; record.last = out; return out.item;
  }
  const step = !ok ? 0 : !e ? 1 : Math.min(e.step + 1, STEPS.length - 1);
  const sameDay = !!(e && e.rd === day);
  const streak = !ok ? 0 : sameDay ? (e.streak || 0) : ((e && e.streak) || 0) + 1;
  // "fixed it" (B-190): a different answer than the one that missed, and he could have repeated it (2026-12-14: a sibling spot
  // that doesn't offer the missed action, or whose sizes are another spot's, proves nothing; compare the action only there)
  const mAct = e && e.miss && e.miss.ck ? String(e.miss.ck).split(':')[0] : null;
  // and the answer he gives now was on offer when he missed (else a one-button player 'fixes' spots his button wasn't on)
  const nowOk = !(e && e.miss && e.miss.offered && chose && !e.miss.offered.includes(String(chose).split(':')[0]));
  if (ok && e && e.miss && nowOk && (!mAct || (!(offered && !offered.includes(mAct)) && !sameClass(of != null ? mAct : e.miss.ck, chose)))) out.fixed = { bb: e.miss.loss || 0 };
  const it = { id: key, leak: e ? e.leak : leak, step, due: day + STEPS[step], last: day, seen: (e ? e.seen : 0) + 1, streak, cost: Math.max(!ok ? loss || 0 : 0, (e && e.cost) || 0) };
  if (ok) it.rd = day;
  if (!ok) it.miss = { ck: chose, loss: +(loss || 0).toFixed(2), day, ...(offered ? { offered } : {}) }; // what he chose, what it cost: "fixed it" is judged against this
  if (ok && streak >= 2) { it.retired = 1; it.due = RETIRED; out.retired = true; } // right on two different days since the last miss
  o.items[key] = stampRow(it); /* I-341: the app + model version of the answer that wrote this row */
  o.stats.n++; if (ok) o.stats.ok++;
  const L = o.leaks[leak] || (o.leaks[leak] = { n: 0, ok: 0 }); L.n++; if (ok) L.ok++;
  const A = hint ? (L.hint || (L.hint = { n: 0, ok: 0 })) : (L.un || (L.un = { n: 0, ok: 0 })); A.n++; if (ok) A.ok++; // B-163
  if (review) { if (o.reviews.day !== day) o.reviews = { day, n: 0 }; o.reviews.n++; }
  save(o); out.item = it; record.last = out; return it;
}
record.last = null;
// the due reviews, in the order a session serves them (B-130): yesterday's misses first, then the costliest, then the oldest due.
// servable: optional list of the spots a session can serve (trust-gated, not flat). Items outside it are dropped from the store,
// so the home tiles never count a review no session would serve (B-071).
export function dueItems(day = dayOf(), servable = null) {
  const o = load();
  if (servable) { const ok = new Set(servable.map(s => s.id)); let n = 0; for (const k of Object.keys(o.items)) if (!ok.has(o.items[k].id)) { delete o.items[k]; n++; } if (n) save(o); }
  const y = (e) => (e.step === 0 && e.last >= day - 1 ? 0 : 1);
  return Object.values(o.items).filter(e => !e.retired && e.due <= day).sort((a, b) => y(a) - y(b) || (b.cost || 0) - (a.cost || 0) || a.due - b.due || a.id - b.id);
}
export const dueIds = (day = dayOf(), servable = null) => dueItems(day, servable).map(e => e.id);
export const reviewsToday = (day = dayOf()) => { const r = load().reviews; return r && r.day === day ? r.n : 0; };
// B-169: ONE answer to "what is due" for the home line, the Drills tile and every end screen. now = due today (overdue included),
// tomorrow = due exactly tomorrow; capLeft = reviews a set may still serve today; catchUpDays = days the backlog takes at the cap.
export function dueCounts(day = dayOf(), servable = null) {
  const now = dueItems(day, servable).length, tomorrow = Object.values(load().items).filter(e => !e.retired && e.due === day + 1).length;
  return { now, tomorrow, cap: REVIEW_CAP, capLeft: Math.max(0, REVIEW_CAP - reviewsToday(day)), catchUpDays: Math.max(1, Math.ceil(now / REVIEW_CAP)) };
}
export function backlogLine(c) {
  if (!c.now) return 'No reviews waiting.';
  if (c.now <= c.cap) return `${c.now} review${c.now === 1 ? '' : 's'} due today.`;
  return `${c.now} reviews waiting, about ${c.catchUpDays} days to catch up.`;
}
// "12 still due today, 15 tomorrow" (B-169)
export function leftLine(c) {
  const parts = [];
  if (c.now) parts.push(`${c.now} still due today`);
  if (c.tomorrow) parts.push(`${c.tomorrow} ${c.now ? 'more ' : ''}${c.tomorrow === 1 ? 'comes' : 'come'} back tomorrow`);
  return parts.length ? parts.join(', ') + '.' : 'Nothing comes back tomorrow.';
}
export const drillChances = (leak) => load().leaks[leak] || { n: 0, ok: 0 };
// B-163: with a leak id the level follows that leak's answers given WITHOUT opening the hint; without one, the old pooled level
export function fadeOf(leak = null) {
  const o = load(), L = leak ? o.leaks[leak] : null;
  const st = leak ? (L && L.un) || { n: 0, ok: 0 } : o.stats;
  return fadeLevel({ history: { drills: { n: st.n } }, drillAccuracy: () => (st.n ? st.ok / st.n : null) });
}

// ---- hints: one per leak; full = idea + method, mid = one method line, min = a few words ----
// B-266 (Reasons v2): hints teach a method and ask a question. No pool slogans ("loose players call with worse", "a maniac's
// medium hand is often best"): those are claims the engine never checked on the spot in front of him, and under one tag they
// argued opposite ways. What decided the spot is said on the reveal, from the engine's facts.
export const HINTS = {
  'club-post-fold-river': { idea: 'A river bet is a real hand or a bluff. The price says how often you must win.', steps: ['Count what the bettor can have that you beat.', 'Think about how often this player bluffs the river.', 'Compare how often you win to the price you are asked to pay.'], brief: 'How often does this bettor bluff the river?', min: 'Who bluffs here?' },
  'club-post-no-bluff-station': { idea: 'A bluff wins only when the other player folds.', steps: ['Ask whether anyone in the hand folds a pair.', 'If nobody folds, a bluff loses its chips.', 'A bet that wins when called is a different bet.'], brief: 'Will anyone here fold a pair?', min: 'Who folds?' },
  'club-post-thin-value': { idea: 'A bet earns when worse hands call it. It loses when only better hands call.', steps: ['List the worse hands that call a bet.', 'List the better hands that call or raise.', 'Weigh the two lists against each other.'], brief: 'Which worse hands call, and which better ones?', min: 'Who calls worse?' },
  'club-post-mw-cbet': { idea: 'Every extra player is one more hand that may beat yours.', steps: ['Count the players still in.', 'Ask how often all of them miss this flop.', 'Ask what your hand wins when one of them calls.'], brief: 'How many players, and how strong is my hand?', min: 'How many players?' },
  'club-post-call-maniac': { idea: 'A maniac bets many hands. The price still says how often you must win.', steps: ['Think of all the hands this player bets with.', 'Count how many of them your hand beats.', 'Compare that to the price you are asked to pay.'], brief: 'How many of his betting hands do I beat?', min: 'Maniac range?' },
  'club-post-pot-control': { idea: 'How big a pot a hand wants depends on how often it wins at showdown.', steps: ['Count the players.', 'Ask how often one pair is best against all of them.', 'Ask how big a pot that hand can win.'], brief: 'Is one pair worth a big pot with this many players?', min: 'Keep it small?' },
  'club-post-over-fold': { idea: 'A call has to win often enough to pay its price. A small price needs only a small win rate.', steps: ['Work out the price: what you call over the pot after your call.', 'Count how often your hand wins from here, draws included.', 'Compare the two numbers.'], brief: 'Is the price smaller than how often I win?', min: 'Price vs hand?' },
  'club-post-big-hand-check': { idea: 'A bet earns when worse hands call it.', steps: ['Ask which worse hands would call a bet.', 'Ask whether a check lets them bet into you.', 'Weigh the two against each other.'], brief: 'Will worse hands call a bet?', min: 'Who calls worse?' },
  'club-post-river-call': { idea: 'A river call has to win often enough to pay its price.', steps: ['Work out the price: what you call over the pot after your call.', 'Count how often one pair wins, given who bet and how big.', 'Compare the two numbers.'], brief: 'Does one pair win often enough for this price?', min: 'Price vs one pair?' },
  'club-post-light-call': { idea: 'A call has to win often enough to pay its price.', steps: ['Work out the price: what you call over the pot after your call.', 'Count how often your hand wins from here, draws included.', 'Compare the two numbers.'], brief: 'Does my hand win often enough for this price?', min: 'Price vs hand?' },
};
export function hintHTML(leak, lvl, esc = (x) => x) {
  const h = HINTS[leak] || HINTS['club-post-thin-value'];
  const body = lvl === 'full' ? `<p class="cb-def" data-coach="definition">${esc(h.idea)}</p><div class="cb-m" data-coach="method">${h.steps.map(s => `<p>${esc(s)}</p>`).join('')}</div>`
    : lvl === 'mid' ? `<div class="cb-m" data-coach="method"><p>${esc(h.brief)}</p></div>` : `<div class="cb-m" data-coach="method"><p>${esc(h.min)}</p></div>`;
  return `<div class="coach-box hint-box" data-hint data-fade="${lvl}" data-level="${lvl}"><button class="btn ghost hint-tog" type="button" data-coach="hint-toggle" aria-expanded="false">Hint</button><div class="cb-hint" data-coach="hint" hidden>${body}</div></div>`;
}

// ---- session planning ----
// B-071: a spot where every option is within half a BB of every other teaches nothing and is left out of scored sets
// (and out of the sibling pool). Same half-BB line as the shared grade rule (br-view MISTAKE_MIN_BB).
export const FLAT_BB = 0.5;
export function isFlat(sp) {
  const b = (sp && Array.isArray(sp.opts) ? sp.opts : []).map(o => o.bb).filter(Number.isFinite);
  return b.length >= 2 && Math.max(...b) - Math.min(...b) <= FLAT_BB;
}
const pickRand = (arr, rng) => arr.splice(Math.floor(rng() * arr.length), 1)[0];
// spots: [{id, leak, nPlayers}]; topLeak: leak id or null; n: items in the session (incl. lessons).
// -> {slots:[{kind:'post', spot}|{kind:'lesson'}], top, mw, lessons}
// edge serving (PHASE-B #5, desirable difficulty / zone of proximal development): with a rating, new spots he'd get right
// EDGE_LO-EDGE_HI of the time (Glicko expected score vs the spot's rating) are drawn first; unrated (close) spots count as in band
export const EDGE_LO = 0.70, EDGE_HI = 0.85;
export const edgeOf = (p, sp) => { const r = p && spotRating(sp); return r ? RT.expect(p, r) : null; };
export function planSession(spots0, { topLeak = null, n = 12, rng = Math.random, due = [], seen = new Set(), lessons = true, shareN = 0, edge = null } = {}) {
  const spots = spots0.filter(s => !isFlat(s)), nq = shareN || n; // nq: the size the top-leak / multiway / active shares are taken of (planDay counts its lesson slot)
  // one old preflop lesson in sessions of 12+ (at most 20%; the top-leak and multiway shares leave room for no more when the top leak is heads-up only)
  const nLess = lessons && n >= 12 ? 1 : 0, nPost = n - nLess;
  const hasTop = !!topLeak && spots.some(s => s.leak === topLeak);
  // quotas, capped by what the pool holds (a small top leak, e.g. 7 maniac spots, must not cut a 30-item Today short)
  const kTopFix = hasTop ? Math.min(nPost, Math.ceil(nq * TOP_SHARE), spots.filter(s => s.leak === topLeak).length) : 0;
  const mwNeed = Math.min(nPost, Math.ceil(nq * MW_SHARE), spots.filter(s => s.nPlayers >= 3).length);
  // B-036: at least ACT_SHARE of the set's answers are bet / call / raise, so always tapping Fold or Check cannot pass for skill
  // (only when the spots carry their pick). Among those, spots where the passive answer is graded a mistake go first.
  const isAct = (s) => ACT_FAMS.has(String(s.pick || '').split(':')[0]);
  const passMiss = (s) => isAct(s) && alwaysPassiveScore([s]).k === 0;
  const actNeed = spots.some(s => s.pick) ? Math.min(nPost, Math.ceil(nq * ACT_SHARE), spots.filter(isAct).length) : 0;
  const pools = new Map(); // key "<top>|<mw>|<act>" -> spots (unseen first)
  const order = spots.slice().sort((a, b) => (seen.has(a.id) ? 1 : 0) - (seen.has(b.id) ? 1 : 0) || a.id - b.id);
  const bucket = (s) => `${s.leak === topLeak ? 1 : 0}|${s.nPlayers >= 3 ? 1 : 0}|${isAct(s) ? 1 : 0}`;
  for (const s of order) { const k = bucket(s); (pools.get(k) || pools.set(k, []).get(k)).push(s); }
  const take = (key) => { // unseen first; active spots where Check/Fold is a mistake first; random within the group
    const p = pools.get(key); if (!p || !p.length) return null;
    const unseen = p.filter(s => !seen.has(s.id)); let pool = unseen.length ? unseen : p;
    const pm = pool.filter(passMiss); if (pm.length) pool = pm;
    if (edge) { const inB = pool.filter(z => { const e = edgeOf(edge, z); return e == null || (e >= EDGE_LO && e <= EDGE_HI); });
      if (inB.length) pool = inB; else { const d = (z) => Math.abs(edgeOf(edge, z) - (EDGE_LO + EDGE_HI) / 2); pool = pool.slice().sort((a, b) => d(a) - d(b)).slice(0, Math.max(1, Math.ceil(pool.length / 3))); } }
    const s = pool[Math.floor(rng() * pool.length)]; p.splice(p.indexOf(s), 1); return s;
  };
  const chosen = [];
  const count = (f) => chosen.filter(f).length;
  const avail = (f) => { let k = 0; for (const p of pools.values()) for (const s of p) if (f(s)) k++; return k; };
  // slots still needed to meet every quota after `extra` is added: top-leak items can also be multiway / active, others cannot be top
  const need = (extra = null) => {
    const c = (f) => count(f) + (extra && f(extra) ? 1 : 0);
    const dT = hasTop ? Math.max(0, kTopFix - c(s => s.leak === topLeak)) : 0, dM = Math.max(0, mwNeed - c(s => s.nPlayers >= 3)), dA = Math.max(0, actNeed - c(isAct));
    const tM = Math.min(dT, avail(s => s.leak === topLeak && s.nPlayers >= 3 && s !== extra)), tA = Math.min(dT, avail(s => s.leak === topLeak && isAct(s) && s !== extra));
    return Math.max(dT + Math.max(0, dM - tM), dT + Math.max(0, dA - tA), dM, dA);
  };
  // cross-day reviews take slots of their own (B-018: up to a third of the session, at least 2), first in line; a review that would
  // leave the quotas unreachable stays due for the next session. A heads-up spot of another leak is only injected when the top
  // leak has multiway spots to keep the 40% multiway share.
  const topMw = spots.some(s => s.leak === topLeak && s.nPlayers >= 3);
  const maxDue = Math.max(2, Math.floor(nPost / 3));
  const dueSpots = [];
  for (const s of due.map(id => spots.find(x => x.id === id)).filter(s => s && (s.leak === topLeak || s.nPlayers >= 3 || topMw || !hasTop))) {
    if (dueSpots.length >= maxDue) break;
    const k = bucket(s), p = pools.get(k), i = p ? p.indexOf(s) : -1;
    if (i < 0) continue;
    if (need(s) > nPost - chosen.length - 1) continue;
    p.splice(i, 1); chosen.push(s); dueSpots.push(s);
  }
  const dueSet = new Set(dueSpots.map(s => s.id));
  const KEYS = []; for (const t of [1, 0]) for (const m of [1, 0]) for (const a of [1, 0]) KEYS.push([t, m, a]);
  while (chosen.length < nPost) {
    const dT = hasTop ? Math.max(0, kTopFix - count(s => s.leak === topLeak)) : 0, dM = Math.max(0, mwNeed - count(s => s.nPlayers >= 3)), dA = Math.max(0, actNeed - count(isAct));
    const left = nPost - chosen.length - 1; // slots after this one
    // the next slot: the category that closes the most open quotas (top leak first, then multiway, then active) and keeps every
    // quota reachable; otherwise the best that is left
    let best = null, bestScore = -1;
    for (const [t, m, a] of KEYS) {
      const p = pools.get(`${t}|${m}|${a}`); if (!p || !p.length) continue;
      const probe = p[0];
      const fits = need(probe) <= left ? 1 : 0;
      const sc = fits * 100 + (dT && t ? 8 : 0) + (dM && m ? 4 : 0) + (dA && a ? 2 : 0) - (!dT && t ? 0.5 : 0) + rng() * 0.1;
      if (sc > bestScore) { bestScore = sc; best = `${t}|${m}|${a}`; }
    }
    const s = best && take(best);
    if (!s) break;
    chosen.push(s);
  }
  // arrange: no more than MAX_RUN of one leak in a row (when more than one leak): always take from the leak with most items left
  // among those not at the run limit; ties random (the classic "reorganize" greedy, which meets the limit whenever it can be met)
  const left = chosen.slice(), out = [], leaksIn = new Set(chosen.map(s => s.leak));
  while (left.length) {
    const lastL = out.length ? out[out.length - 1].leak : null; let k = 0;
    for (let i = out.length - 1; i >= 0 && out[i].leak === lastL; i--) k++;
    const cnt = {}; for (const s of left) cnt[s.leak] = (cnt[s.leak] || 0) + 1;
    let cand = left.filter(s => !(leaksIn.size > 1 && lastL === s.leak && k >= MAX_RUN));
    if (!cand.length) cand = left;
    // a leak that would still fit must not be starved: prefer the biggest remaining pile, but avoid extending a run past 2 while others wait
    // due reviews go first (B-018: the session opens on what came due), still under the run limit
    const dueC = cand.filter(s => dueSet.has(s.id)); if (dueC.length) cand = dueC;
    const mx = Math.max(...cand.map(s => cnt[s.leak] - (s.leak === lastL ? 0.5 : 0))), best = cand.filter(s => cnt[s.leak] - (s.leak === lastL ? 0.5 : 0) >= mx - 0.01);
    const s = best[Math.floor(rng() * best.length)]; left.splice(left.indexOf(s), 1); out.push(s);
  }
  const dueAll = new Set(due); // a due spot the quotas drew anyway is a review too
  const slots = out.map(spot => (dueAll.has(spot.id) ? { kind: 'post', spot, review: 'due' } : { kind: 'post', spot }));
  // spread the lessons through the session (never first)
  for (let i = 0; i < nLess; i++) slots.splice(Math.min(slots.length, 2 + Math.floor((i + 1) * slots.length / (nLess + 1)) - 1), 0, { kind: 'lesson' });
  // pool: the spots siblings are drawn from when a miss comes back (makeSession)
  return { slots, top: slots.filter(s => s.kind === 'post' && s.spot.leak === topLeak).length, mw: slots.filter(s => s.kind === 'post' && s.spot.nPlayers >= 3).length, lessons: nLess, due: dueSpots.length, pool: spots };
}

// ---- in-session returns (B-018) ----
// A live session wraps a plan; `next()` serves the next planned slot, but a missed item whose gap has elapsed comes back once,
// as a sibling (same leak, a spot not served or planned in this session; same pick family and category first), inserted as an
// extra unscored item so the planned set and its quotas never change. One return per missed spot, at most a third of the session
// (at least 2); a return is never requeued, whatever the answer. No unused sibling: the return is dropped (still due tomorrow).
const famOf = (sp) => String(sp.pick || '').split(':')[0];
// siblings of a missed spot, best first: same category, then same pick family, then same street (random within a score)
// score: the answer class first (B-219: same leak, same pick, same kind of decision), then the category and the street
const keyOf = (sp) => String(sp.pick || '');
const facingOf = (sp) => (sp.toCall > 0 ? 1 : 0);
export function siblingsOf(spot, pool, used, cat, rng = Math.random) {
  const c = pool.filter(s => s.leak === spot.leak && s.id !== spot.id && !used.has(s.id));
  const score = (s) => (keyOf(s) && keyOf(s) === keyOf(spot) ? 8 : 0) + (famOf(s) && famOf(s) === famOf(spot) ? 4 : 0) + (facingOf(s) === facingOf(spot) ? 3 : 0)
    + (cat(s) === cat(spot) ? 2 : 0) + (s.street && s.street === spot.street ? 0.5 : 0) + rng() * 0.1;
  return c.map(s => [score(s), s]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
}
export const siblingOf = (spot, pool, used, cat, rng = Math.random) => siblingsOf(spot, pool, used, cat, rng)[0] || null;
export function makeSession(plan, topLeak, { rng = Math.random } = {}) {
  const nPost0 = plan.slots.filter(s => s.kind === 'post').length;
  const S = { slots: plan.slots.slice(), pos: 0, queue: [], served: [], topLeak, returned: new Set(), retN: 0, maxRet: Math.max(2, Math.floor(nPost0 / 3)), missInfo: {},
    total0: plan.slots.length, pool: plan.pool || plan.slots.filter(s => s.kind === 'post').map(s => s.spot) };
  const cat = (sp) => `${sp.leak === topLeak ? 1 : 0}|${sp.nPlayers >= 3 ? 1 : 0}|${ACT_FAMS.has(famOf(sp)) ? 1 : 0}`;
  const used = () => new Set([...S.served, ...S.slots].filter(s => s && s.kind === 'post').map(s => s.spot.id));
  S.next = () => {
    if (S.pos >= S.slots.length) return null;
    const di = S.queue.findIndex(q => q.due <= S.pos);
    if (di >= 0) {
      // the sibling is inserted as an extra, unscored item: the scored set and its quotas (top leak, multiway, active) stay as
      // planned. At most maxRet returns per session; later misses wait for tomorrow.
      const q = S.queue.splice(di, 1)[0], sib = S.retN < S.maxRet ? siblingOf(q.spot, S.pool, used(), cat, rng) : null;
      if (sib) { S.retN++; S.slots.splice(S.pos, 0, { kind: 'post', spot: sib, review: 'missed', of: q.spot.id }); }
    }
    const s = S.slots[S.pos++]; S.served.push(s); return s;
  };
  // a miss of a scored item queues its one return; returns themselves never queue again. info: {ck, loss} what he chose and what it cost
  S.answer = (spot, ok, info = null) => {
    const cur = S.served[S.served.length - 1], isReturn = !!(cur && cur.spot && cur.spot.id === spot.id && cur.review === 'missed');
    if (ok || isReturn || S.returned.has(spot.id)) return;
    S.returned.add(spot.id); if (info) S.missInfo[spot.id] = { ...info, offered: (spot.opts || []).map(o => String(o.key).split(':')[0]) };
    S.queue.push({ spot, due: S.pos - 1 + GAPS[0][0] + Math.floor(rng() * (GAPS[0][1] - GAPS[0][0] + 1)) });
  };
  // B-137: what a reload needs (spots by id; the plan's pool comes back from the library)
  S.snapshot = (pending = false) => ({ slots: S.slots.map(x => (x.kind === 'post' ? { k: 'post', id: x.spot.id, review: x.review || null, of: x.of != null ? x.of : null, exact: x.exact ? 1 : 0 } : { k: 'lesson', item: x.lesson != null ? { lesson: x.lesson, drill: x.drill, focus: x.focus } : null })), pos: pending ? S.pos - 1 : S.pos, // B-281: pending = the item on screen is not answered yet; its dealt slot (a return's sibling included) is saved and served again as is
    queue: S.queue.map(q => ({ id: q.spot.id, due: q.due })), returned: [...S.returned], retN: S.retN, maxRet: S.maxRet, missInfo: S.missInfo, total0: S.total0, served: S.served.length - (pending ? 1 : 0) });
  return S;
}
// a session back from its snapshot; spots: the library's spots
export function restoreSession(snap, spots, topLeak, { rng = Math.random } = {}) {
  const byId = new Map(spots.map(s => [s.id, s]));
  const slots = [];
  for (const x of snap.slots) {
    if (x.k === 'post') { const sp = byId.get(x.id); if (!sp) return null; slots.push({ kind: 'post', spot: sp, ...(x.review ? { review: x.review } : {}), ...(x.of != null ? { of: x.of } : {}), ...(x.exact ? { exact: true } : {}) }); } else slots.push({ kind: 'lesson', ...(x.item || {}) });
  }
  const S = makeSession({ slots, pool: spots }, topLeak, { rng });
  S.slots = slots; S.pos = snap.pos; S.served = slots.slice(0, snap.served != null ? snap.served : snap.pos); S.retN = snap.retN || 0; S.maxRet = snap.maxRet || S.maxRet; S.total0 = snap.total0 || slots.length;
  S.returned = new Set(snap.returned || []); S.missInfo = snap.missInfo || {};
  S.queue = (snap.queue || []).map(q => ({ spot: byId.get(q.id), due: q.due })).filter(q => q.spot);
  return S;
}

// ---- the day's set (B-130, B-219, B-144) ----
// A sibling for a spot that is due: the SAME leak and kind of decision (facing a bet or not), the same answer class (the same pick, else
// the same pick family) and other cards. Spots that are scheduled or were shown lately are not used while another exists. null: no sibling.
// B-268: a return spot RETESTS a miss only when it asks the same question: same street, heads-up vs multiway, same bettor type and a price
// within PRICE_BAND points. Anything else can still be practice, but it never earns "Fixed it".
export const PRICE_BAND = 8;
export const bettorArch = (sp) => { const b = bettorOf(sp.line), r = (sp.reads || []).find(x => x.pos === b); return b && r ? r.arch : b ? '?' : null; };
export const pricePct = (sp) => (sp.toCall > 0 && sp.pot >= 0 ? (100 * sp.toCall) / (+sp.pot + +sp.toCall) : 0);
export function retests(orig, sp) {
  if (!orig || !sp) return true;
  if (orig.id === sp.id) return true;
  return orig.street === sp.street && (orig.nPlayers >= 3) === (sp.nPlayers >= 3) && bettorArch(orig) === bettorArch(sp) && Math.abs(pricePct(orig) - pricePct(sp)) <= PRICE_BAND;
}
export function twinOf(spot, pool, { used = new Set(), items = {}, shown = {}, day = dayOf(), rng = Math.random } = {}) {
  const base = pool.filter(s => s.leak === spot.leak && s.id !== spot.id && !used.has(s.id));
  const strict = base.filter(s => facingOf(s) === facingOf(spot) && famOf(s) === famOf(spot));
  const pickFrom = (c) => {
    const fresh = c.filter(s => !items[s.id] && !(shown[s.id] > day - SEEN_DAYS)), cand = fresh.length ? fresh : c.filter(s => !items[s.id]).length ? c.filter(s => !items[s.id]) : c;
    if (!cand.length) return null;
    const sc = (s) => (keyOf(s) === keyOf(spot) ? 8 : 0) + (s.street === spot.street ? 1 : 0) + ((s.nPlayers >= 3) === (spot.nPlayers >= 3) ? 1 : 0) + rng() * 0.1;
    return cand.map(s => [sc(s), s]).sort((a, b) => b[0] - a[0])[0][1];
  };
  return pickFrom(strict) || pickFrom(base.filter(s => facingOf(s) === facingOf(spot))) || pickFrom(base);
}
// The day's set. n items in all (a lesson slot counts); reviews first, up to the daily cap, as siblings; new spots take the rest, and
// fewer of them while the backlog is over the cap; a new spot is never one that is scheduled or was shown in the last SEEN_DAYS days
// (the set is shorter rather than a repeat). -> planSession's plan + {reviews, backlog, heavy, short}
export function planDay(spots0, { topLeak = null, n = 12, rng = Math.random, day = dayOf(), lessons = true, shortOnly = false, strata = true, edge = RT.get('table') } = {}) {
  const spots = spots0.filter(s => !isFlat(s)), o = load();
  const nLess = lessons && n >= 12 ? 1 : 0, nPost = n - nLess;
  const dueIt = dueItems(day, spots), capLeft = Math.max(0, REVIEW_CAP - reviewsToday(day)), heavy = dueIt.length > REVIEW_CAP;
  let rs = Math.min(dueIt.length, capLeft, nPost);
  if (heavy) rs = Math.min(rs, nPost - Math.min(nPost, Math.ceil(nPost * NEW_HEAVY)));
  const used = new Set(), revSlots = [];
  for (const e of dueIt) {
    if (revSlots.length >= rs) break;
    const orig = spots.find(x => x.id === e.id); if (!orig) continue;
    used.add(orig.id);
    const tw = twinOf(orig, spots, { used, items: o.items, shown: o.shown, day, rng });
    if (tw) { used.add(tw.id); revSlots.push({ kind: 'post', spot: tw, review: 'due', of: orig.id }); } else revSlots.push({ kind: 'post', spot: orig, review: 'due', of: orig.id, exact: true });
  }
  const newN = nPost - revSlots.length;
  const fresh = spots.filter(s => !used.has(s.id) && !o.items[s.id] && !(o.shown[s.id] > day - SEEN_DAYS));
  const np = newN > 0 && fresh.length ? planSession(fresh, { topLeak, n: newN, rng, due: [], seen: new Set(), lessons: false, shareN: newN + nLess, edge }) : { slots: [], top: 0, mw: 0 };
  const slots = [...revSlots, ...np.slots];
  if (strata) { balanceStrata(slots, fresh, topLeak); unrateOverStrata(slots); }
  for (let i = 0; i < nLess; i++) slots.splice(Math.min(slots.length, 2 + Math.floor((i + 1) * slots.length / (nLess + 1)) - 1), 0, { kind: 'lesson' });
  return { slots, top: slots.filter(s => s.kind === 'post' && s.spot.leak === topLeak).length, mw: slots.filter(s => s.kind === 'post' && s.spot.nPlayers >= 3).length, lessons: nLess,
    due: revSlots.length, reviews: revSlots.length, backlog: dueIt.length, heavy, short: np.slots.length < newN, pool: spots };
}
// One answer, booked once (the UI and the 21-day simulation both come through here). a: {key, mistake, loss, hint}.
// -> {ok, first (a spot he had never seen: counted for "better than last time"), fixed ({bb} or null: "Fixed it"), retired}
// the class of an answer: the action and, for a bet or raise, its size as a share of the pot (a "bet 33%" is the same answer in every spot)
export function classOf(sp, key) {
  const o = (sp.opts || []).find(x => x.key === key), m = o && /(\d+)% pot/.exec(o.label || '');
  return String(key).split(':')[0] + (m ? ':' + Math.round(+m[1] / 10) * 10 : '');
}
// spots over their answer stratum's share (when the top leak keeps one answer common) stay in the set as practice, unrated, so the
// rated part never lets one button win. -> slots, changed in place (slot.rkind = 'drill')
export function unrateOverStrata(slots) {
  const live = () => slots.filter(x => x.kind === 'post' && !x.spot.close && !x.review && x.rkind !== 'drill');
  for (let guard = 0; guard < 40; guard++) { // drop the latest spot of the stratum furthest over its share of the rated spots
    const L = live(), c = {}; L.forEach(x => c[stratumOf(x.spot)] = (c[stratumOf(x.spot)] || 0) + 1);
    const over = Object.keys(c).map(k => [k, c[k] - Math.max(1, Math.ceil(STRATA[k] * L.length))]).filter(z => z[1] > 0).sort((p, q) => q[1] - p[1])[0];
    if (!over) break;
    L.filter(x => stratumOf(x.spot) === over[0]).pop().rkind = 'drill';
  }
  for (let guard = 0; guard < 40; guard++) { // then no one button right on more than 45% of them (near-ties count for both)
    const L = live(); if (!L.length) break;
    const P = L.map(x => itemPolicies(x.spot)), worst = Object.keys(P[0] || {}).map(b => [b, P.filter(q => q[b]).length]).sort((p, q) => q[1] - p[1])[0];
    if (!worst || worst[1] <= Math.max(1, 0.45 * L.length)) break;
    const i = P.map((q, j) => [q, j]).filter(([q]) => q[worst[0]]).sort(([p], [q]) => Object.values(q).reduce((a, v) => a + v, 0) - Object.values(p).reduce((a, v) => a + v, 0))[0][1];
    L[i].rkind = 'drill';
  }
  return slots;
}
// PHASE-B W2 (overseer): the Today set is rated, so it is served in answer strata (js/strata.js: fold / call / agg .3, check .1)
// when the fresh pool has the spots. New spots are swapped (never reviews), same leak first so the top-leak share holds, then the
// same heads-up / multiway class so the multiway share holds, then any. -> the slots, changed in place
export function balanceStrata(slots, cand, topLeak = null) { // a top-leak spot is only swapped for another top-leak spot
  const post = slots.filter(x => x.kind === 'post'), have = {};
  const ids = new Set(post.map(x => x.spot.id)), spare = cand.filter(s => !ids.has(s.id));
  for (const s of [...post.map(x => x.spot), ...spare.filter(z => !z.close)]) have[stratumOf(s)] = (have[stratumOf(s)] || 0) + 1; // only clear spots can be swapped in
  const tgt = strataTargets(post.length, have), cnt = () => { const c = {}; for (const x of post) c[stratumOf(x.spot)] = (c[stratumOf(x.spot)] || 0) + 1; return c; };
  for (let guard = 0; guard < 40; guard++) {
    const c = cnt(), over = Object.keys(STRATA).filter(k => (c[k] || 0) > tgt[k]), under = Object.keys(STRATA).filter(k => (c[k] || 0) < tgt[k]);
    if (!over.length || !under.length) break;
    let done = false;
    for (const pass of [0, 1, 2, 3]) { // same leak (same mw, any mw), then other leaks (top leak kept at >= half; same mw, any mw)
      for (const x of post) {
        if (x.review || !over.includes(stratumOf(x.spot))) continue;
        const i = spare.findIndex(s => !s.close && under.includes(stratumOf(s)) && (pass > 1 ? !(topLeak && x.spot.leak === topLeak && s.leak !== topLeak && post.filter(y => y.spot.leak === topLeak).length - 1 <= Math.floor(post.length / 2)) : s.leak === x.spot.leak) && (pass % 2 === 1 || (s.nPlayers >= 3) === (x.spot.nPlayers >= 3)));
        if (i < 0) continue;
        const nw = spare.splice(i, 1)[0]; spare.push(x.spot); x.spot = nw; done = true; break;
      }
      if (done) break;
    }
    if (!done) break;
  }
  return slots;
}
// the rating moves only on policy-balanced sets (overseer): Today, the placement test, the check-up. Drills and the warm-up are practice.
export const RATED_KINDS = ['today', 'placement', 'checkup'];
// Table Rating (PHASE-B W1-RATE): spot ratings by set ('drills', 'checkup') from data/spot-ratings.json; the UI loads them
let SPOT_R = null;
export function setSpotRatings(sets) { SPOT_R = sets || null; }
export const spotRatingSets = () => SPOT_R;
export const spotRating = (sp) => (SPOT_R && SPOT_R[sp.set || 'drills'] && SPOT_R[sp.set || 'drills'][sp.id]) || null;
// why a rated answer is not rated ('' = it is). L4 (lead s22): with the engine's stored facts the spot's close flag is the stored
// margin's (facts.close), the same one the header and the Decides row use; the old build-time close / table flags apply without facts
export function rateSkip(sp, a) {
  const close = sp.facts ? !!sp.facts.close : !!sp.close, dep = sp.facts ? false : !!sp.tableDep;
  return close && !(a && a.mistake) ? 'close spot' : /* a Mistake header on a close spot is a miss the rating counts: the pick and its runner-up are close, this answer was not */ dep ? 'depends on the table' : a && a.close ? 'too close to call' : '';
}
export function answerSlot(S, slot, a, day = dayOf()) {
  a = { ...a, key: classOf(slot.spot, a.key) };
  const sp = slot.spot, ok = !a.mistake, unscored = slot.review === 'missed', o0 = load();
  const first = !unscored && !(sp.id in o0.shown) && !(sp.id in o0.items);
  record(sp.id, sp.leak, ok, day, { scored: !unscored, of: slot.review === 'due' && slot.of != null && slot.of !== sp.id ? slot.of : null, chose: a.key, loss: a.loss || 0, hint: !!a.hint, review: slot.review === 'due', offered: (sp.opts || []).map(o => String(o.key).split(':')[0]) });
  const out = record.last || {};
  S.answer(sp, ok, { ck: a.key, loss: a.loss || 0 });
  let fixed = out.fixed || null;
  if (unscored && ok) { const mi = S.missInfo[slot.of]; if (mi && (sp.opts || []).some(o => String(o.key).split(':')[0] === String(mi.ck).split(':')[0]) && (!mi.offered || mi.offered.includes(String(a.key).split(':')[0])) && !sameClass(String(mi.ck).split(':')[0], a.key)) fixed = { bb: mi.loss || 0, inSession: true }; } // a sibling is another spot: its sizes don't compare, only the action
  if (fixed && slot.of != null && slot.of !== sp.id && !retests((S.pool || []).find(x => x.id === slot.of), sp)) fixed = null; // B-268: a different question is practice, not "Fixed it"
  if (a.close) fixed = null; // D21/D24: an amber answer (too close to call, or the table read's play) is not a miss, but not "played it right" either
  // the rating moves only on a first-sight answer to a rated spot (drill spots are trust-gated at build; a hint shows the method,
  // never the answer, so it still counts, as on Lichess)
  // v9 gauge (2026-12-14): only policy-balanced sets move it; focused drills and the warm-up are practice
  const rkind = slot.rkind || S.rkind || 'drill';
  // a close spot (any answer within the noise) says nothing about skill: graded and scheduled, never rated (v9 gauge, 2026-12-14)
  // D24: an answer too close to call (the pick's range reaches it) is neither right nor wrong for the rating
  const skip = RATED_KINDS.includes(rkind) ? rateSkip(sp, a) : 'practice set';
  const rating = !skip ? RT.rateDecision({ track: 'table', id: sp.id, spot: spotRating(sp), ok, kind: rkind, first: first && !unscored, day }) : { skipped: skip }; // D21
  return { ok, first, fixed, retired: !!out.retired, rating };
}
// "better than last time": counted on spots he had never seen only, enough of them in both sets, a real step up, and only while he beats the
// best one-button play on the same spots (a player who taps one button gets no "better"). cur/prev: {fk, fn}; beats: bool
export function betterThanLast(cur, prev, beats, { minN = 6, step = 0.15 } = {}) {
  if (!cur || !prev || cur.fn < minN || prev.fn < minN) return false;
  return !!beats && cur.fk / cur.fn - prev.fk / prev.fn >= step;
}
// Pooled version (2026-12-14): a set usually has only 0-7 never-seen spots (reviews fill the rest), so two single sets rarely
// both reach minN and the message almost never fired. sets: [{fk, fn}] oldest -> newest, the current set last. The recent block is
// the current set plus earlier sets back until it holds >= minN never-seen spots; the earlier block is gathered the same way,
// starting `gap` sets before the recent block (a steady climb of a few points a set never shows between neighbouring blocks). Same step and same one-button guard. Returns { better, cur, prev } (prev null until there is one).
// Tuned 2026-12-14 on synthetic 21-set runs (0-7 new spots a set): an improver going 65% -> 93% sees it in 59% of runs
// (~1.8 times); a flat 60-75% player gets a false one in ~15% of runs. z = two-proportion z-score on the two blocks.
export function betterRecent(sets, beats, { minN = 15, step = 0.15, gap = 7, z = 1.64 } = {}) {
  const take = (i) => { const b = { fk: 0, fn: 0, sets: 0 }; while (i >= 0 && b.fn < minN) { b.fk += sets[i].fk || 0; b.fn += sets[i].fn || 0; b.sets++; i--; } return [b, i]; };
  const [cur, i] = take(sets.length - 1), [prev] = take(i - gap);
  const ready = cur.fn >= minN && prev.fn >= minN;
  const d = ready ? cur.fk / cur.fn - prev.fk / prev.fn : 0, q = ready ? (cur.fk + prev.fk) / (cur.fn + prev.fn) : 0;
  const se = Math.sqrt(q * (1 - q) * (1 / Math.max(cur.fn, 1) + 1 / Math.max(prev.fn, 1)));
  return { better: ready && !!beats && d >= step && (se > 0 ? d / se >= z : d > 0), cur, prev: prev.fn ? prev : null, ready };
}
// ---- the saved run (B-137): one store for the set he is in; a reload resumes it ----
export const RUN_KEY = 'pc-club-run-v1';
const runs = () => { try { const r = JSON.parse(ls().getItem(RUN_KEY)); return r && r.v === 2 && r.runs ? r : { v: 2, runs: {} }; } catch { return { v: 2, runs: {} }; } };
export const loadRun = (day = dayOf(), kind = 'today') => { const r = runs().runs[kind]; return r && r.day === day && !r.finished ? r : null; };
export const saveRun = (r) => { const o = runs(); o.runs[r.kind] = r; try { ls().setItem(RUN_KEY, JSON.stringify(o)); } catch { /* memory only */ } };
export const clearRun = (kind = null) => { const o = runs(); if (kind) delete o.runs[kind]; else o.runs = {}; try { ls().setItem(RUN_KEY, JSON.stringify(o)); } catch { /* none */ } };
// B-086: how sure he said he was, and how often that was right (calibration, kept apart from the score)
export function noteSure(level, ok) { const o = load(), c = o.cal || (o.cal = {}), L = c[level] || (c[level] = { n: 0, ok: 0 }); L.n++; if (ok) L.ok++; save(o); return L; }

// B-036 baseline: what always tapping the passive button (Check where it exists, else Fold) would score on these items, by the one
// shared grade rule (br-view gradeOptions), counted the way the warm-up / Today / Drills score counts an answer: right unless the
// tier is 'mistake' (B-004: an amber 'close' is not a mistake). items: spots ({opts, pick}) or session slots
// ({kind:'post', spot}); other entries (preflop lessons) are skipped. -> {k, n}: "always check/fold would get k of n".
export function alwaysPassiveScore(items) {
  let k = 0, n = 0;
  for (const x of items || []) {
    const sp = x && x.spot ? x.spot : x;
    if (!sp || !Array.isArray(sp.opts) || !sp.opts.length || (x && x.kind && x.kind !== 'post')) continue;
    const pk = sp.opts.find(o => o.key === sp.pick), ch = sp.opts.find(o => o.key === 'check') || sp.opts.find(o => o.key === 'fold');
    if (!pk) continue;
    n++;
    if (!ch) continue;
    const g = gradeOptions(pk, ch);
    if (g && !g.mistake) k++;
  }
  return { k, n };
}

// leak sentence without its closing full stop, for templates that add their own (B-045: no doubled full stop)
export const leakName = (id) => String(LEAK_WORDS[id] || '').replace(/\.\s*$/, '');
export { LEAK_IDS };
