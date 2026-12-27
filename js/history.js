// Hand log, leak tracking, orbit bookkeeping and calibration stats (localStorage).
import * as G from './grade.js';
import { className, handClass } from './coach.js';
import { EQ_VS_RANDOM } from './strength.js';
import * as CH from './chances.js';
import * as CLUB from './club-store.js';
import * as CP from './club-post.js';
import * as CPL from './club-post-leaks.js';

const KEY = 'poker-coach-history-v1';
const MAX_HANDS = 400;
const load = () => {
  let raw = null;
  try { raw = localStorage.getItem(KEY); return JSON.parse(raw) || {}; } catch {
    // unreadable stored history: keep the raw text aside so a later save cannot destroy it
    try { if (raw) localStorage.setItem(KEY + '-corrupt', raw); } catch { /* ignore */ }
    return {};
  }
};
const db = { hands: [], orbit: 1, orbitStart: 0, reviews: {}, calib: { n: 0, hits: 0, width: 0 }, leaks: {}, drills: { n: 0, good: 0, queue: [] }, ...load() };
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { db.hands = db.hands.slice(-150); } };

export const history = db;
export const clubHands = () => CLUB.hands();
export const clubLive = () => CLUB.load().live || null;
/* the loose-table orbit that ends with hand no: his hands after his previous BB hand, up to it */
export function clubOrbit(no) {
  const hs = CLUB.hands(), end = hs.findIndex(h => h.no === no);
  if (end < 0) return [];
  let st = end - 1; while (st >= 0 && hs[st].pos !== 'BB') st--;
  return hs.slice(st + 1, end + 1);
}
// Every played hand, 6-max and ClubWPT, oldest first by when it was dealt (the two tables keep separate stores and numbers).
// key = 's:<no>' or 'c:<no>' so a ClubWPT hand 12 and a 6-max hand 12 never collide.
export const handKey = (h) => (h.mode === 'clubwpt' ? 'c:' : 's:') + h.no;
export function allHands() { return [...db.hands, ...CLUB.hands()].sort((a, b) => (a.t || 0) - (b.t || 0)); }
// final pot in BB; hands logged before 2026-12-06 have none: the biggest pot he faced in a decision, or what changed hands
export const potOf = (h) => (h.pot != null ? h.pot : Math.max(Math.abs(h.net / h.bb), ...(h.decisions || []).map(d => d.pot || 0)));
export const handMistake = (h) => (h.decisions || []).some(d => (d.pool ? d.pool.gcls || d.gcls : d.gcls) === 'r');
export function findHand(key) { const k = String(key); const [m, n] = k.includes(':') ? k.split(':') : ['s', k]; return (m === 'c' ? CLUB.hands() : db.hands).find(h => h.no === +n) || null; }
export const clubLeaks = () => CLUB.leaks();
let cur = null;
// v12-why (gauge tools/score/v12-why): two facts the why tag reads, ClubWPT only and going forward. turnStart() is called when his turn shows;
// logDecision then stamps rec.ms (how long he took, capped). beginHand stamps hand.sit, the time its sitting began: a hand dealt less than
// SIT_GAP after the previous stored one takes that hand's sit, a later one starts a new sitting. A hand after a stored hand with no sit gets
// none (the sitting began before the field existed), so nothing about an old hand is ever guessed.
export const SIT_GAP = 30 * 60e3, MS_CAP = 120000;
let turnT0 = 0;
export function turnStart() { turnT0 = Date.now(); }
// a choice of his the coach has no answer for (no chart row, answers still loading): kept as {street, act}, so no recap reads a hand as fully graded
export function noteUngraded(gap) { if (cur) (cur.gaps ||= []).push(gap); }

// mode 'clubwpt': the hand, its decisions, leaks and chances go to the ClubWPT stores (club-store.js, chances.js); default = 6-max
// Skip to the flop (I-041): while the coach plays before the flop nothing is written; a hand that ends there leaves no row. The hand he
// lands on carries skip = { n, net, net2 }: the hands dealt before it and their result in BB (ledger.js counts them), and its number moves on by n.
let held = false;
export function holdLive(on) { held = on; if (!on && cur && cur.mode === 'clubwpt' && cur.decisions.length) { CLUB.load().live = cur; CLUB.persist(); } }
export function setSkip(s) { if (cur && s && s.n) { cur.no += s.n - (cur.skip ? cur.skip.n : 0); cur.skip = { n: s.n, net: +s.net.toFixed(2), net2: +s.net2.toFixed(2) }; } }
export function beginHand(game, mode) {
  const heroI = game.players.findIndex(p => p.isHero);
  const pos = game.positions();
  const club = mode === 'clubwpt';
  cur = {
    no: ((club ? CLUB.hands() : db.hands).at(-1)?.no || 0) + 1, orbit: db.orbit, t: Date.now(),
    pos: pos[heroI], cards: game.players[heroI].cards.slice(), n: game.players.filter(p => !p.out).length,
    // stack before the blinds went in, so blind hands show their real result
    start: game.players[heroI].stack + game.players[heroI].totalIn, bb: game.bb, decisions: [],
  };
  if (stampFn) stampFn(cur); // I-341: cur.v = app + model version
  if (club) {
    cur.mode = 'clubwpt';
    const prev = CLUB.hands().at(-1);
    if (!prev || cur.t - prev.t >= SIT_GAP) cur.sit = cur.t; else if (prev.sit != null) cur.sit = prev.sit;
  }
}

// rec: { street, mix, pick, chosen: 't', label, grade, cls, quality, nodeId, facts, need, eq, values, sit }
export function logDecision(rec) {
  if (!cur) return;
  if (cur.mode === 'clubwpt') {
    // HEAL B-162: ClubWPT chances, leaks and the vs-this-table record are written when the hand is SAVED (endHand), so a
    // mid-hand reload that drops the hand leaves no orphan mistake behind
    rec.mode = 'clubwpt';
    if (turnT0 && !rec.auto) rec.ms = Math.min(Date.now() - turnT0, MS_CAP); // v12-why
    turnT0 = 0;
    cur.decisions.push(rec);
    if (held) return;
    CLUB.load().live = cur;
    CLUB.persist();
    return;
  }
  cur.decisions.push(rec);
  db.live = cur; // in-progress hand, so review/report see it before the hand ends
  CH.recordLive(rec); // per-spot chance (graded, unassisted, exact/solved); correct = not a leak. Uses the mix, so the async postflop price does not matter
  if (!rec.assisted) addLeak(rec.leak); // assisted decisions (solver pick shown before he acted) stay out of his record
  persist();
}

// B-005: a ClubWPT postflop decision made before the table answer landed was graded later (app.js lateGrade). rec is the same object
// already stored in the live or finished hand, so this only records its chance (club-post counts it once: counts() was false at
// log time because it was an estimate, and rec.lateGraded stops a second write-back) and persists the store that holds it.
export function lateGraded(rec, graded) {
  if (!rec) return;
  const live = !!(cur && cur.decisions.includes(rec)); // HEAL B-162: still in the live hand: endHand writes it with the rest
  if (graded && !rec.lateCounted) { rec.lateCounted = true; if (rec.mode === 'clubwpt' && !live) CP.recordDecision(rec); }
  else if (!graded && rec.mode === 'clubwpt' && !live) CP.recordDecision(rec); // R1 B-058: the late answer was withheld: a light call is graded by equity vs price (once)
  if (rec.mode === 'clubwpt') CLUB.persist(); else persist();
}
// HEAL B-162: write a finished ClubWPT hand's decisions into the per-spot chances, the leak list and the vs-this-table record
function bookClubHand(h) {
  for (const rec of h.decisions || []) {
    if (rec.booked) continue;
    rec.booked = 1;
    CH.recordLive(rec);
    CP.recordDecision(rec); // postflop vs the table answer: counts only when gradingOn (club-post.js); once (rec.cp)
    if (!rec.assisted && rec.estimate !== true) addLeak(rec.leak);
  }
}

// leaks: only clear mistakes on exact/solved spots count
export function addLeak(leak) {
  if (!leak || leak.added) return;
  leak.added = 1; // once per decision (the 6-max price lands async; ClubWPT books at endHand)
  if (leak.mode === 'clubwpt') { CLUB.addLeak(leak); const L = CLUB.leaks()[leak.key]; if (L && leak.kind) L.kind = leak.kind; CLUB.persist(); return; }
  const L = db.leaks[leak.key] || { key: leak.key, label: leak.label, n: 0, cost: 0, ev: 0, last: 0 };
  L.n++; L.cost += leak.cost; if (leak.ev) L.ev += leak.ev; L.last = Date.now();
  db.leaks[leak.key] = L;
  persist();
}

export function endHand(game) {
  if (!cur) return null;
  const heroI = game.players.findIndex(p => p.isHero);
  const h = game.players[heroI];
  const club = cur.mode === 'clubwpt';
  cur.board = (game.board || []).slice();
  cur.net = h.stack - cur.start;
  cur.folded = h.folded;
  cur.showdown = !!game.result?.showdown;
  { const f = (game.history || []).find(x => x.seat === heroI && x.type === 'fold'); if (f) cur.foldStreet = f.street; } // shape.js: did he see the flop (exact, going forward)
  cur.pot = +(game.totalPot / game.bb).toFixed(1); // final pot in BB, for sorting the history
  cur.street = game.board?.length >= 5 ? 'river' : game.board?.length === 4 ? 'turn' : game.board?.length === 3 ? 'flop' : 'preflop';
  cur.shown = game.players.filter((p, i) => i !== heroI && p.shown && !p.folded).map(p => ({ name: p.name, pos: game.positions()[game.players.indexOf(p)], cards: p.cards.slice() }));
  const done = cur;
  cur = null;
  if (club) {
    const S = CLUB.load();
    S.hands.push(done);
    S.live = null;
    bookClubHand(done);
    if (S.hands.length > MAX_HANDS) S.hands = capStore(S, S.hands, 'clubwpt');
    CLUB.persist();
    return done;
  }
  db.hands.push(done);
  if (db.hands.length > MAX_HANDS) db.hands = capStore(db, db.hands, 'six');
  db.live = null;
  persist();
  return done;
}

// HEAL B-126 / B-129: the 400-hand store cap. Hands that leave the store are first added to the ledger's permanent per-day totals
// (ledger.js retire), so lifetime counts never fall as he plays; a dropped hand that holds a priced mistake of a leak that is still
// open is kept in store.pinned (newest PIN_MAX), so the hands behind a live leak's price stay reachable ("Where it happened").
export const PIN_MAX = 60;
let retireFn = null;
export function setRetire(fn) { retireFn = fn; }
// I-341 part 1: ledger.js stampRow tags every hand row with the app + table model version when it is begun (setStamp from ledger.js)
let stampFn = null;
export function setStamp(fn) { stampFn = fn; }
function capStore(S, hands, scope) {
  const drop = hands.slice(0, hands.length - MAX_HANDS), keep = hands.slice(-MAX_HANDS);
  if (retireFn) for (const h of drop) retireFn(h, scope);
  const pin = drop.filter(h => pinnable(h, scope));
  if (pin.length) S.pinned = [...(S.pinned || []), ...pin].slice(-PIN_MAX);
  if (S.pinned) S.pinned = S.pinned.filter(h => pinnable(h, scope)); // a leak that closed releases its hands
  return keep;
}
function pinnable(h, scope) {
  const ds = h.decisions || [];
  if (scope === 'clubwpt') { const cl = new Set([...CP.closed(), ...CP.strong()]); return ds.some(d => d.cp && d.postLeak && !cl.has(d.postLeak) && d.br && d.br.lossBB > 0 && CPL.isMistake(d)); }
  return ds.some(d => d.leak && d.leak.ev > 0 && !d.assisted && db.leaks[d.leak.key]);
}
export const pinnedHands = (scope) => ((scope === 'clubwpt' ? CLUB.load().pinned : db.pinned) || []);

// After the hero's BB hand the orbit closes. Returns the orbit's hands or null.
export function closeOrbitIfDue(lastHand) {
  if (!lastHand || lastHand.pos !== 'BB') return null;
  /* playtest 2026-12-17: the loose table closes orbits too (it never did, so orbit review never came); its own store only */
  if (lastHand.mode === 'clubwpt') { const hs = clubOrbit(lastHand.no); return hs.length ? hs : null; }
  const hands = db.hands.filter(x => x.orbit === db.orbit);
  db.orbit++;
  persist();
  return hands.length ? hands : null;
}

export const strengthOf = (cards) => EQ_VS_RANDOM[handClass(cards)];
export const handName = (cards) => className(handClass(cards));


// ---------- BB price of a postflop decision (VAL-PT-004) ----------
// Measured on 30 reproduced river spots (tools/run6-price-test.js, LOG.md): values read when the solve is at the old
// "solved" bar (15% of pot exploitable) miss the converged values by a median 0.4 pot and up to 0.9 pot; at 1% the
// worst miss is 0.2 pot, at 0.3% 0.06 pot. So a decision is priced only when the solve was measured at or below
// PRICE_EXPLOIT percent of pot (rec.exploit, written at grading time), the price is lowered by the measured error
// (about 0.2 x exploit x pot), and it can never exceed what the spot could have cost (pot + amount at risk).
// HEAL W1-GRADE: one source, js/grade.js (balancedLoss, riskOf, priceBound); re-exported here for old importers.
export { PRICE_EXPLOIT, ERR_PER_EXPLOIT, riskOf, priceBound } from './grade.js';
export const priceOf = (rec) => G.balancedLoss(rec);

// Preflop price in BB: best option value minus the chosen option's value, when the decision carries solver option
// values aligned to the mix (else 0, ranked by mistake rate). Capped at the stack so a bad value cannot dominate.
export function preflopPrice(rec) {
  if (!rec.values || !rec.values.length || !rec.mix || rec.values.length !== rec.mix.length) return 0;
  const best = Math.max(...rec.values);
  const mine = rec.mix.map((m, i) => ({ m, v: rec.values[i] })).filter(x => x.m.t === rec.chosen && Number.isFinite(x.v)).map(x => x.v);
  if (!mine.length || !Number.isFinite(best)) return 0;
  return Math.min(100, Math.max(0, best - Math.max(...mine)));
}

// One-time migration (db.evv 2): stored postflop leak prices were taken from unconverged solves with no way to tell
// how unconverged, so they are set aside (kept as evRaw) and the totals are rebuilt from decisions that carry a measured
// exploit. Idempotent: the flag, and the rebuild is a pure function of the stored decisions.
const isPostKey = (k) => /^(flop|turn|river) /.test(k);
export function migrateEv(d = db) {
  if (d.evv === 2) return false;
  const sum = {};
  for (const h of [...(d.hands || []), ...(d.live ? [d.live] : [])]) for (const r of h.decisions || []) {
    if (!r.leak || r.street === 'preflop') continue;
    if (r.leak.evRaw == null) r.leak.evRaw = r.leak.ev || 0;
    r.leak.ev = r.assisted ? 0 : (priceOf(r) ?? 0);
    if (!r.assisted) sum[r.leak.key] = (sum[r.leak.key] || 0) + r.leak.ev;
  }
  for (const L of Object.values(d.leaks || {})) if (isPostKey(L.key)) { if (L.evRaw == null) L.evRaw = L.ev || 0; L.ev = sum[L.key] || 0; }
  d.evv = 2;
  return true;
}
if (migrateEv()) persist();

// ---------- leaks ----------
// The where-part of a leak key ("<where>|<dir>"). Preflop: "<pos> <sit>". Postflop:
// "<street> facing a bet" | "<street> acting first" (hero opens the street, out of position) |
// "<street> checked to" (no bet to face, someone acted before hero, so in position).
// Legacy "<street> first to act" keys (unfaced, IP and OOP mixed) are still stored/read, never rewritten.
// Decisions logged before rec.firstAct existed map to the legacy key.
export function spotOf(d) {
  if (d.street === 'preflop') return `${d.pos} ${d.sit || ''}`.trim();
  if (d.facing) return `${d.street} facing a bet`;
  if (d.firstAct === undefined) return `${d.street} first to act`;
  return `${d.street} ${d.firstAct ? 'acting first' : 'checked to'}`;
}
// Classify a decision against the solver mix: too tight / loose / passive / aggressive
// HEAL B-198: at the ClubWPT table a preflop leak is graded on the TABLE answer (rec.tmix, the mix that coloured his chip) when one
// existed, booked under '<where>|<dir>|table' with kind 'table'; without one it is a Balanced leak (kind 'balanced'), kept in its
// own list. The two are never ranked or summed together (CLAUDE.md).
export function leakOf(rec) {
  if (rec.assisted || rec.estimate === true) return null;
  const tbl = rec.mode === 'clubwpt' && rec.street === 'preflop' && rec.tmix && rec.tmix.length;
  const mix = tbl ? rec.tmix : rec.mix;
  if (!mix || !mix.length || !(tbl || rec.quality === 'exact' || rec.quality === 'solved')) return null;
  const by = {}; mix.forEach(m => { by[m.t] = (by[m.t] || 0) + m.freq; });
  const f = by[rec.chosen] ?? 0;
  // B-255 (HEAL W1-WIRE, W1-GRADE hand-off): a Balanced decision is a leak only when grade.js calls it a Mistake (priced by EV loss
  // when the solve gives values; unpriced: outside the mix, under 3%). A zero-cost equilibrium play is never a leak. The table
  // answer (pool best response, near-pure mixes) keeps the 15% frequency rule.
  if (tbl ? f >= 0.15 : !G.balancedIsMistake(rec)) return null;
  const play = (by.c || 0) + (by.r || 0);
  let dir;
  if (rec.chosen === 'f') dir = 'too tight';
  else if ((by.f || 0) >= 0.5) dir = 'too loose';
  else if (rec.chosen === 'c') dir = 'too passive';
  else dir = 'too aggressive';
  const where = spotOf(rec);
  const cost = 1 - f;
  const ev = tbl ? 0 : rec.street === 'preflop' ? preflopPrice(rec) : (priceOf(rec) ?? 0);
  const out = { key: `${where}|${dir}${tbl ? '|table' : ''}`, label: `${where}: ${dir}`, cost, ev, play };
  if (rec.mode === 'clubwpt') { out.mode = 'clubwpt'; out.kind = tbl ? 'table' : 'balanced'; }
  return out;
}

// assisted decisions: logged with assisted:true, kept in hand history, excluded from every stat
export const isAssisted = (d) => !!(d && d.assisted);
export function assistedCount() {
  let n = 0, all = 0;
  for (const h of [...db.hands, ...(db.live && !db.hands.some(x => x.no === db.live.no) ? [db.live] : [])]) for (const d of h.decisions || []) { all++; if (d.assisted) n++; }
  return { assisted: n, own: all - n, all };
}

// mode 'clubwpt' reads the ClubWPT leak store; default = 6-max (club leaks never mix in)
export function topLeaks(n = 5, mode) {
  if (mode === 'clubwpt') return CLUB.topLeaks(n);
  return Object.values(db.leaks).filter(l => l.mode !== 'clubwpt').sort((a, b) => (b.ev || b.cost) - (a.ev || a.cost)).slice(0, n);
}

// ---------- chances (js/chances.js) ----------
// One-time back-fill of per-spot chances from the stored hands, plus a version marker on the history (db.chv).
// Idempotent (flag inside pc-chances-v1), never touches hands or leaks.
CH.setClassifier(spotOf, leakOf);
export function migrateChances(d = db) {
  const did = CH.backfill([...(d.hands || []), ...(d.live && !(d.hands || []).some(x => x.no === d.live.no) ? [d.live] : [])]);
  const marked = d.chv !== 1;
  d.chv = 1;
  return did || marked;
}
if (migrateChances()) persist();

// ---------- calibration ----------
export function recordCalibration(lo, hi, truth) {
  const hit = truth >= lo && truth <= hi;
  db.calib.n++; if (hit) db.calib.hits++; db.calib.width += hi - lo;
  persist();
  return hit;
}

// ---------- drills ----------
// Leitner-lite expanding intervals (Cepeda et al. 2006): a miss returns in 2-3 items (box 0);
// each correct recall of a queued item moves it to a longer gap (box 1: ~10 items), then it graduates.
// Items answered right the first time are not queued, so a miss always returns sooner than a correct spot.
const GAPS = [[2, 3], [9, 11]];
const gapFor = (box) => { const g = GAPS[Math.min(box, GAPS.length - 1)]; return g[0] + Math.floor(Math.random() * (g[1] - g[0] + 1)); };
export function recordDrill(ok, item) {
  CH.recordDrill(item, ok);
  const d = db.drills;
  d.n++; if (ok) d.good++;
  d.recent = (d.recent || []).concat(ok ? 1 : 0).slice(-20);
  if (item.type) {
    d.types = d.types || {}; d.types[item.type] = (d.types[item.type] || []).concat(ok ? 1 : 0).slice(-20);
    // longer per-type tail (optional field, absent on old data) so an "improved" claim can compare the last 20 with the 40 before
    d.typesLong = d.typesLong || {}; d.typesLong[item.type] = (d.typesLong[item.type] || d.types[item.type].slice(0, -1)).concat(ok ? 1 : 0).slice(-60);
  }
  if (!d.queue) d.queue = [];
  const box = item.box || 0;
  if (!ok) d.queue.push({ ...item, box: 0, due: d.n + gapFor(0) });
  else if (item.review && box + 1 < GAPS.length) d.queue.push({ ...item, box: box + 1, due: d.n + gapFor(box + 1) });
  persist();
}
export function dueDrill(hold) {
  const q = db.drills.queue || [];
  let best = -1;
  q.forEach((x, k) => { if (x.due <= db.drills.n && !(hold && hold(x)) && (best < 0 || x.due < q[best].due)) best = k; });
  if (best < 0) return null;
  const it = q.splice(best, 1)[0];
  return { ...it, review: true };
}
// rolling accuracy over the last 20 answers (falls back to lifetime), or null with no history
export function drillAccuracy() {
  const d = db.drills;
  if (d.recent && d.recent.length >= 5) return d.recent.reduce((s, x) => s + x, 0) / d.recent.length;
  return d.n >= 5 ? d.good / d.n : null;
}

// rolling accuracy on one spot type (last 20), for the reward prediction error; { acc, n }
export function typeAccuracy(type) {
  const r = (db.drills.types || {})[type] || [];
  return { n: r.length, acc: r.length ? r.reduce((s, x) => s + x, 0) / r.length : 0 };
}

// recent window (last 20) vs the earlier window (up to 40 before it) for one drill type: { recent:{k,n}, earlier:{k,n} }
export function typeSplit(type) {
  const r = ((db.drills.typesLong || {})[type]) || (db.drills.types || {})[type] || [];
  const sum = (a) => a.reduce((s, x) => s + x, 0), rc = r.slice(-20), ea = r.slice(0, -20);
  return { recent: { k: sum(rc), n: rc.length }, earlier: { k: sum(ea), n: ea.length } };
}

export function resetHistory() {
  Object.assign(db, { hands: [], orbit: 1, calib: { n: 0, hits: 0, width: 0 }, leaks: {}, drills: { n: 0, good: 0, queue: [] } });
  persist();
}
export function save() { persist(); }
