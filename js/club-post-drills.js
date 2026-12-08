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
import { dayOf } from './schedule.js';
import { LEAK_IDS, LEAK_WORDS } from './club-post-leaks.js';

export const KEY = 'pc-club-post-sched-v1';
export const STEPS = [1, 3, 7, 16];
export const GAPS = [[2, 3]];
export const TOP_SHARE = 0.5, MW_SHARE = 0.4, MAX_RUN = 4;
const MAX_ITEMS = 400;

const fresh = () => ({ v: 1, items: {}, stats: { n: 0, ok: 0 }, leaks: {} });
const ls = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export function load() {
  const s = ls();
  try {
    const o = JSON.parse(s.getItem(KEY));
    if (o && o.v === 1 && o.items && typeof o.items === 'object') { o.stats = o.stats || { n: 0, ok: 0 }; o.leaks = o.leaks || {}; return o; }
  } catch { /* fresh */ }
  return fresh();
}
function save(o) {
  const ks = Object.keys(o.items);
  if (ks.length > MAX_ITEMS) ks.sort((a, b) => o.items[a].due - o.items[b].due).slice(MAX_ITEMS).forEach(k => delete o.items[k]);
  try { ls().setItem(KEY, JSON.stringify(o)); } catch { /* memory only */ }
}
// day: override for tests (a day number as schedule.dayOf gives). scored false (an in-session sibling return, B-018): no stats,
// and a right answer changes nothing; a miss still puts the spot on tomorrow's queue.
export function record(id, leak, ok, day = dayOf(), { scored = true } = {}) {
  const o = load(), e = o.items[id];
  if (!scored) {
    if (ok) return e || null;
    o.items[id] = { id, leak, step: 0, due: day + STEPS[0], last: day, seen: (e ? e.seen : 0) + 1 };
    save(o); return o.items[id];
  }
  const step = !ok ? 0 : !e ? 1 : Math.min(e.step + 1, STEPS.length - 1);
  o.items[id] = { id, leak, step, due: day + STEPS[step], last: day, seen: (e ? e.seen : 0) + 1 };
  o.stats.n++; if (ok) o.stats.ok++;
  const L = o.leaks[leak] || (o.leaks[leak] = { n: 0, ok: 0 }); L.n++; if (ok) L.ok++;
  save(o); return o.items[id];
}
// servable: optional list of the spots a session can serve (trust-gated, not flat). Items outside it are dropped from the store,
// so the home tiles never count a review no session would serve (B-071).
export function dueIds(day = dayOf(), servable = null) {
  const o = load();
  if (servable) { const ok = new Set(servable.map(s => s.id)); let n = 0; for (const k of Object.keys(o.items)) if (!ok.has(o.items[k].id)) { delete o.items[k]; n++; } if (n) save(o); }
  return Object.values(o.items).filter(e => e.due <= day).sort((a, b) => a.due - b.due).map(e => e.id);
}
export const drillChances = (leak) => load().leaks[leak] || { n: 0, ok: 0 };
export function fadeOf() {
  const st = load().stats;
  return fadeLevel({ history: { drills: { n: st.n } }, drillAccuracy: () => (st.n ? st.ok / st.n : null) });
}

// ---- hints: one per leak; full = idea + method, mid = one method line, min = a few words ----
export const HINTS = {
  'club-post-fold-river': { idea: 'A passive player who bets big on the river has it most of the time.', steps: ['Count what the bettor can have that you beat.', 'Passive players rarely bluff the river, so that is a small group.', 'Compare it to the price you are asked to pay.'], brief: 'Passive plus a big river bet: what do they bluff with?', min: 'Who bluffs here?' },
  'club-post-no-bluff-station': { idea: 'A bluff needs a fold. Calling stations do not fold.', steps: ['Ask whether anyone in the hand folds a pair.', 'If a station is in, your bluff mostly loses its chips.', 'Check, and keep your bets for hands that win when called.'], brief: 'Will anyone here fold a pair?', min: 'Who folds?' },
  'club-post-thin-value': { idea: 'Loose players call with worse. A small bet with a decent hand earns.', steps: ['List the worse hands that call a small bet.', 'If there are plenty, bet small instead of checking.', 'Size it so they still call.'], brief: 'What worse hands call a small bet?', min: 'Who calls worse?' },
  'club-post-mw-cbet': { idea: 'With several players someone usually has a piece of the flop.', steps: ['Count the players still in.', 'Each extra player makes a c-bet with a weak hand lose more often.', 'Check weak hands, bet the strong ones.'], brief: 'How many players, and is my hand strong?', min: 'How many players?' },
  'club-post-call-maniac': { idea: 'A maniac bets with many weak hands. Your medium hand is often best.', steps: ['Think of all the hands a maniac bets with.', 'Most of them are weaker than your pair.', 'Call, and let them keep betting.'], brief: 'How many weak hands does a maniac bet?', min: 'Maniac range?' },
  'club-post-pot-control': { idea: 'One pair in a pot with several players is not worth a big pot.', steps: ['Count the players.', 'One pair rarely wins a big multiway pot.', 'Keep the pot small: check, call, or bet small.'], brief: 'Is one pair worth a big pot with this many players?', min: 'Keep it small?' },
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
export function planSession(spots0, { topLeak = null, n = 12, rng = Math.random, due = [], seen = new Set(), lessons = true } = {}) {
  const spots = spots0.filter(s => !isFlat(s));
  // one old preflop lesson in sessions of 12+ (at most 20%; the top-leak and multiway shares leave room for no more when the top leak is heads-up only)
  const nLess = lessons && n >= 12 ? 1 : 0, nPost = n - nLess;
  const hasTop = !!topLeak && spots.some(s => s.leak === topLeak);
  const kTopFix = hasTop ? Math.min(nPost, Math.ceil(n * TOP_SHARE)) : 0;
  const mwNeed = Math.min(nPost, Math.ceil(n * MW_SHARE));
  const pools = new Map(); // key "<top>|<mw>" -> spots (unseen first)
  const order = spots.slice().sort((a, b) => (seen.has(a.id) ? 1 : 0) - (seen.has(b.id) ? 1 : 0) || a.id - b.id);
  const bucket = (s) => `${s.leak === topLeak ? 1 : 0}|${s.nPlayers >= 3 ? 1 : 0}`;
  for (const s of order) { const k = bucket(s); (pools.get(k) || pools.set(k, []).get(k)).push(s); }
  const take = (top, mw) => { // unseen first; take from the front of the (shuffled within seen-group) pool
    const p = pools.get(`${top}|${mw}`); if (!p || !p.length) return null;
    const unseen = p.filter(s => !seen.has(s.id)), pool = unseen.length ? unseen : p;
    const s = pool[Math.floor(rng() * pool.length)]; p.splice(p.indexOf(s), 1); return s;
  };
  const chosen = [];
  // cross-day reviews take slots of their own. A heads-up spot of another leak is only injected when the top leak has multiway spots to
  // keep the 40% multiway share (otherwise it stays due for the next session); at most 2 reviews per session.
  const topMw = spots.some(s => s.leak === topLeak && s.nPlayers >= 3);
  const maxDue = Math.max(2, Math.floor(nPost / 3)); // B-018: up to a third of the session (at least 2) are reviews from earlier days
  const dueSpots = due.map(id => spots.find(s => s.id === id)).filter(s => s && (s.leak === topLeak || s.nPlayers >= 3 || topMw || !hasTop)).slice(0, maxDue);
  const dueSet = new Set(dueSpots.map(s => s.id));
  // injected cross-day reviews take a slot of their own category
  for (const s of dueSpots) { const k = bucket(s), p = pools.get(k); if (p) { const i = p.indexOf(s); if (i >= 0) p.splice(i, 1); } chosen.push(s); }
  const count = (f) => chosen.filter(f).length;
  while (chosen.length < nPost) {
    const topNow = count(s => s.leak === topLeak), mwNow = count(s => s.nPlayers >= 3);
    const wantTop = hasTop && topNow < kTopFix ? 1 : 0;
    const wantMw = mwNow < mwNeed ? 1 : 0;
    // preference order for the next slot: satisfy the scarcer quota first
    const prefs = [[wantTop, wantMw], [wantTop, 1 - wantMw], [1 - wantTop, wantMw], [1 - wantTop, 1 - wantMw]];
    let s = null;
    for (const [t, m] of prefs) { if (!t && hasTop && topNow < kTopFix && chosen.length >= nPost - (kTopFix - topNow)) continue; s = take(t, m); if (s) break; }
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
  const slots = out.map(spot => (dueSet.has(spot.id) ? { kind: 'post', spot, review: 'due' } : { kind: 'post', spot }));
  // spread the lessons through the session (never first)
  for (let i = 0; i < nLess; i++) slots.splice(Math.min(slots.length, 2 + Math.floor((i + 1) * slots.length / (nLess + 1)) - 1), 0, { kind: 'lesson' });
  // pool: the spots siblings are drawn from when a miss comes back (makeSession)
  return { slots, top: slots.filter(s => s.kind === 'post' && s.spot.leak === topLeak).length, mw: slots.filter(s => s.kind === 'post' && s.spot.nPlayers >= 3).length, lessons: nLess, due: dueSpots.length, pool: spots };
}

// ---- in-session returns (B-018) ----
// A live session wraps a plan; `next()` serves the next planned slot, but a missed item whose gap has elapsed comes back once,
// as a sibling (same leak, a spot not served or planned in this session; same pick family and category first), in the place of
// a planned slot of the same kind (top leak or not, multiway or not) so the quotas hold. One return per missed spot per session;
// a return is never requeued, whatever the answer. No unused sibling: the return is dropped (the miss is still due tomorrow).
const famOf = (sp) => String(sp.pick || '').split(':')[0];
export function siblingOf(spot, pool, used, cat) {
  const c = pool.filter(s => s.leak === spot.leak && s.id !== spot.id && !used.has(s.id));
  if (!c.length) return null;
  const score = (s) => (cat(s) === cat(spot) ? 2 : 0) + (famOf(s) && famOf(s) === famOf(spot) ? 1 : 0) + (s.street && s.street === spot.street ? 0.5 : 0);
  const top = Math.max(...c.map(score)), best = c.filter(s => score(s) === top);
  return best[Math.floor(Math.random() * best.length)];
}
export function makeSession(plan, topLeak) {
  const S = { slots: plan.slots.slice(), pos: 0, queue: [], served: [], topLeak, returned: new Set(), pool: plan.pool || plan.slots.filter(s => s.kind === 'post').map(s => s.spot) };
  const cat = (sp) => `${sp.leak === topLeak ? 1 : 0}|${sp.nPlayers >= 3 ? 1 : 0}`;
  const used = () => new Set([...S.served, ...S.slots].filter(s => s && s.kind === 'post').map(s => s.spot.id));
  S.next = () => {
    if (S.pos >= S.slots.length) return null;
    const di = S.queue.findIndex(q => q.due <= S.pos);
    if (di >= 0) {
      const q = S.queue.splice(di, 1)[0], sib = siblingOf(q.spot, S.pool, used(), cat);
      if (sib) {
        const ok = (s) => s.kind === 'post' && !s.review;
        // same category first; else a slot that can only lower neither quota (replaced slot is not top / not multiway unless the returning item is)
        let j = S.slots.findIndex((s, i) => i >= S.pos && ok(s) && cat(s.spot) === cat(sib));
        if (j < 0) { const [qt, qm] = cat(sib).split('|').map(Number); j = S.slots.findIndex((s, i) => { if (i < S.pos || !ok(s)) return false; const [t, m] = cat(s.spot).split('|').map(Number); return t <= qt && m <= qm; }); }
        if (j >= 0) { S.slots.splice(j, 1); S.slots.splice(S.pos, 0, { kind: 'post', spot: sib, review: 'missed', of: q.spot.id }); }
      }
    }
    const s = S.slots[S.pos++]; S.served.push(s); return s;
  };
  // a miss of a scored item queues its one return; returns themselves never queue again
  S.answer = (spot, ok) => {
    const cur = S.served[S.served.length - 1], isReturn = !!(cur && cur.spot && cur.spot.id === spot.id && cur.review === 'missed');
    if (ok || isReturn || S.returned.has(spot.id)) return;
    S.returned.add(spot.id);
    S.queue.push({ spot, due: S.pos - 1 + GAPS[0][0] + Math.floor(Math.random() * (GAPS[0][1] - GAPS[0][0] + 1)) });
  };
  return S;
}

export const leakName = (id) => LEAK_WORDS[id] || '';
export { LEAK_IDS };
