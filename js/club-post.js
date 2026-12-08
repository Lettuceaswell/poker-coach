// ClubWPT postflop grading vs the table answer (run 8, VAL-GRADE-001). Pure of DOM; localStorage only through the two stores below.
//   pc-club-post-v1        {v:1, ids:{<leak id>:{n:<chances>, m:<mistakes>, loss:<sum lossBB over mistakes>, seq:{f:<first 20 results>, l:<last 100>}, last:<ms>}}}
//   pc-club-post-state-v1  {v:1, ids:{<leak id>:{state:'open'|'closed', before, now, at, total, shown}}}   (same rule as leakstate.js)
// Both keys start with pc- so "Back up my play" holds them. 6-max stores (history, chances, leakstate) are never read or written here.
// A chance = a live, unassisted ClubWPT postflop decision whose answerKind is 'table' (engine ready at the decision) and whose
// spot type is one of the seven leaks (club-post-leaks.js). Right = not a mistake. Mistake = br-view.js tierOf on the CHOSEN option vs the
// shown pick (B-003: no spot-level veto): the chosen option's band does not reach the pick's and the loss is over 0.5 BB.
// Chances count only while gradingOn() is true: data/pool-check.json says the pool model is in band for the current persona hash.
import { leakOfPost, isMistake, LEAK_IDS, handClassOf, leakWords, actKind, eqLightCall } from './club-post-leaks.js';
import { judge, N } from './leakstate.js';
import { gradeOptions } from './br-view.js';
import * as CLUB from './club-store.js';

export const KEY = 'pc-club-post-v1', STATE_KEY = 'pc-club-post-state-v1';
const KEEP = 100;
let store = null, state = null, check = null, personaHash = null;

// ---- gradingOn ----
// check = parsed data/pool-check.json {hash, inBand, stats}; hash = the current persona hash (poolbr.js PERSONA_HASH; "clubwpt-<hash>" also accepted)
export function setPoolCheck(obj, hash) { check = obj || null; if (hash !== undefined) personaHash = hash; }
export function gradingOn() {
  if (!check || check.inBand !== true || !personaHash) return false;
  const h = String(check.hash || '');
  return h === personaHash || h === 'clubwpt-' + personaHash;
}
// browser: load the file and the persona hash once. Missing file or failed import leaves gradingOn false.
export async function init(url = 'data/pool-check.json') {
  try {
    const [r, m] = await Promise.all([fetch(url, { cache: 'no-store' }), import('./postflop/poolbr.js')]);
    setPoolCheck(r.ok ? await r.json() : null, m.PERSONA_HASH);
  } catch { setPoolCheck(null); }
  return gradingOn();
}

// ---- stores ----
const fresh = () => ({ v: 1, ids: {} });
function loadKey(k) {
  try { const o = JSON.parse(localStorage.getItem(k)); if (o && o.v === 1 && o.ids && typeof o.ids === 'object') return o; } catch { /* fresh */ }
  return fresh();
}
const load = () => store || (store = loadKey(KEY));
const loadState = () => state || (state = loadKey(STATE_KEY));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(load())); } catch { /* memory only */ } };
const saveState = () => { try { localStorage.setItem(STATE_KEY, JSON.stringify(loadState())); } catch { /* memory only */ } };
export function reset() { store = null; state = null; }   // re-read from storage (tests, restore)
export const data = () => load();

// ---- decorate: add br / answerKind / postLeak to a ClubWPT postflop record ----
// ctx = {br: cs.br, brState: cs.brState, to: chosen raise-to in BB (or null), hero:[c,c], players: live players incl. hero, bettor: seat|null, live: [opp seats]}
export function chosenKey(options, t, toBB) {
  const keys = (options || []).map(o => o.key);
  if (t === 'f') return keys.includes('fold') ? 'fold' : null;
  if (t === 'c') return keys.includes('check') ? 'check' : keys.includes('call') ? 'call' : null;
  const agg = (options || []).filter(o => /^(bet|raise):/.test(o.key));
  if (!agg.length) return null;
  const bb = (o) => +o.key.split(':')[1];
  return agg.reduce((a, o) => (Math.abs(bb(o) - toBB) < Math.abs(bb(a) - toBB) ? o : a)).key;
}
export function decorate(rec, ctx) {
  if (!rec || rec.street === 'preflop' || !ctx || !ctx.brState) return rec;
  if (ctx.brState !== 'ready' || !ctx.br || !ctx.br.options) { rec.answerKind = 'estimate'; return rec; }
  const o = ctx.br.options, key = chosenKey(o, rec.chosen, ctx.to);
  const pk = o.find(x => x.key === ctx.br.pick), ch = o.find(x => x.key === key);
  if (!pk || !ch) { rec.answerKind = 'estimate'; return rec; }
  rec.answerKind = 'table';
  const r1 = (x) => +x.toFixed(3);
  const g = gradeOptions(pk, ch); // the shared rule (br-view.js): close = the CHOSEN option overlaps the pick, never the whole spot
  rec.br = { pick: pk.key, chosen: ch.key, chosenBB: r1(ch.bb), bestBB: r1(Math.max(...o.map(x => x.bb))), lossBB: r1(pk.bb - ch.bb), close: g.close, tier: g.tier };
  return enrich(rec, ctx.br, ctx);
}
// Add the fields the classifier reads to a record that already has rec.br {pick, chosen, ...} (app.js builds the core; tests use decorate()).
// ctx = {hero:[c,c], players: live players incl. hero, bettor: seat|null, live: [opp seats]}
export function enrich(rec, br, ctx) {
  const o = (br && br.options) || [], pk = o.find(x => x.key === rec.br.pick), ch = o.find(x => x.key === rec.br.chosen);
  if (pk) rec.br.pickLo = +pk.lo.toFixed(3);
  if (ch) rec.br.chosenHi = +ch.hi.toFixed(3);
  rec.br.posterior = (br && br.posterior) || {}; rec.br.bettor = ctx.bettor ?? null; rec.br.live = ctx.live || [];
  rec.hero = ctx.hero; rec.players = ctx.players; rec.hclass = handClassOf(ctx.hero, rec.board);
  rec.postLeak = leakOfPost(rec);
  return rec;
}

// ---- chances ----
export function counts(rec) {
  return !!(rec && rec.mode === 'clubwpt' && rec.street && rec.street !== 'preflop' && rec.answerKind === 'table' && !rec.assisted && rec.estimate !== true && rec.postLeak && rec.br);
}
export const LIGHT = 'club-post-light-call';
// B-058: a light call with no table answer, graded by equity vs price (club-post-leaks.js eqLightCall). Kept in ids[LIGHT].eq
// {n, m, seq}, apart from the vs-this-table n / m / loss / seq: never priced in BB, never in topLeak's price, never in leak-closed.
// The record is tagged rec.eqGrade {kind:'equity-vs-price', mistake} so screens can name what it was graded against. Counted once.
function recordEq(rec, t) {
  const g = eqLightCall(rec);
  if (!g || rec.eqGrade) return false;
  rec.eqGrade = { kind: 'equity-vs-price', mistake: g.mistake };
  const s = load(), L = s.ids[LIGHT] || (s.ids[LIGHT] = { n: 0, m: 0, loss: 0, seq: { f: '', l: '' }, last: 0 });
  const E = L.eq || (L.eq = { n: 0, m: 0, seq: { f: '', l: '' } });
  E.n++; if (g.mistake) E.m++;
  E.seq.f.length < N && (E.seq.f += g.mistake ? '0' : '1');
  E.seq.l = (E.seq.l + (g.mistake ? '0' : '1')).slice(-KEEP);
  L.last = t; save();
  return true;
}
export const eqSummary = () => { const E = (load().ids[LIGHT] || {}).eq; return E ? { n: E.n, m: E.m } : { n: 0, m: 0 }; };
export function recordDecision(rec, t = Date.now()) {
  if (!gradingOn()) return false;
  if (!counts(rec)) return recordEq(rec, t);
  const s = load(), L = s.ids[rec.postLeak] || (s.ids[rec.postLeak] = { n: 0, m: 0, loss: 0, seq: { f: '', l: '' }, last: 0 });
  const bad = isMistake(rec);
  L.n++; if (bad) { L.m++; L.loss += rec.br.lossBB; const k = actKind(rec.br.chosen); if (k) { L.acts = L.acts || {}; L.acts[k] = (L.acts[k] || 0) + 1; } } // B-007: what he chose in his mistakes
  L.seq.f.length < N && (L.seq.f += bad ? '0' : '1');
  L.seq.l = (L.seq.l + (bad ? '0' : '1')).slice(-KEEP);
  L.last = t; save();
  evaluate();
  return true;
}
const seqOf = (L) => (L.n <= L.seq.l.length ? L.seq.l : L.seq.f + L.seq.l);
const win = (s) => (s.length ? { pct: Math.round(100 * [...s].filter(c => c === '1').length / s.length), n: s.length } : { pct: null, n: 0 });
export function chances(id) {
  const L = load().ids[id];
  if (!L) return { before: { pct: null, n: 0 }, now: { pct: null, n: 0 }, n: 0 };
  const q = seqOf(L), bn = Math.min(N, Math.floor(L.n / 2)), nn = Math.min(N, L.n - bn);
  return { before: bn ? win(q.slice(0, bn)) : win(''), now: nn ? win(q.slice(-nn)) : win(''), n: L.n };
}

// ---- leak-closed: js/leakstate.js judge() (2x20 live chances, 80% bar, 15 point gain, Wilson) on this store ----
export function evaluate() {
  const st = loadState(), out = [];
  for (const id of Object.keys(load().ids)) {
    const L = load().ids[id], prev = st.ids[id], j = judge(seqOf(L), prev, L.n);
    if (j.closed) { st.ids[id] = { state: 'closed', before: j.before, now: j.now, at: Date.now(), total: L.n, shown: false }; out.push(id); }
    else if (j.reopened) st.ids[id] = { state: 'open', at: Date.now(), total: L.n, reopenedAt: L.n, shown: true };
  }
  if (out.length || Object.keys(st.ids).length) saveState();
  return out;
}
export const closed = () => Object.entries(loadState().ids).filter(([, s]) => s.state === 'closed').map(([id]) => id);
export const pendingClosed = () => Object.entries(loadState().ids).filter(([, s]) => s.state === 'closed' && !s.shown).map(([id, s]) => ({ id, ...s, words: wordsOf(id) }));
// B-007: the sentence for a leak id, built from what he chose in his mistakes there (club-post-leaks.js leakWords)
export const wordsOf = (id) => { fillActs(); return leakWords(id, (load().ids[id] || {}).acts); };
// stores written before B-007 have no acts: rebuild them once from the stored ClubWPT hands (pc-club-v1, newest 400 hands), counting
// the chosen kind of every counted mistake. Wording only; n / m / loss are never touched.
function fillActs() {
  const s = load();
  if (s.actsFilled || !Object.values(s.ids).some(L => L.m && !L.acts)) return;
  s.actsFilled = 1;
  const need = new Set(Object.keys(s.ids).filter(id => s.ids[id].m && !s.ids[id].acts));
  try {
    const st = CLUB.load(), hs = [...(st.hands || []), ...(st.live && !(st.hands || []).some(h => h.no === st.live.no) ? [st.live] : [])];
    for (const h of hs) for (const d of h.decisions || []) {
      const L = counts(d) && need.has(d.postLeak) && s.ids[d.postLeak], k = L && actKind(d.br.chosen);
      if (!L || !k || !isMistake(d)) continue;
      L.acts = L.acts || {}; L.acts[k] = (L.acts[k] || 0) + 1;
    }
  } catch { /* no club store: default sentences */ }
  save();
}
export function markShown(id) { const s = loadState().ids[id]; if (s) { s.shown = true; saveState(); } }

// Top leak by cost: BB lost per 100 chances = (sum of lossBB over mistakes) / chances x 100, among ids with a mistake that are not closed.
// B-012: a per-100 rate from a handful of spots is noise, so ids with PRICED_MIN chances or more rank first (by the rate); with none
// that big, the early reads rank by the BB actually lost so far. -> {id, words, bb, n, m, loss, early} (n = chances) or null.
export const PRICED_MIN = 10;
export function topLeak() {
  const cl = new Set(closed());
  let best = null;
  const score = (x) => [x.early ? 0 : 1, x.early ? x.loss : x.bb];
  for (const id of LEAK_IDS) {
    const L = load().ids[id];
    if (!L || !L.m || cl.has(id)) continue;
    const x = { id, words: wordsOf(id), bb: +(100 * L.loss / L.n).toFixed(1), n: L.n, m: L.m, loss: +L.loss.toFixed(1), early: L.n < PRICED_MIN };
    const a = score(x), b = best && score(best);
    if (!best || a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])) best = x;
  }
  return best;
}
// Progress rows (B-007): one per leak id he has actually committed (a mistake recorded) or closed; ids with chances but no
// mistake are hidden. -> [{id, words, n, m, loss, chances, closed}]
export function progressRows() {
  const cl = new Set(closed());
  return LEAK_IDS.filter(id => { const L = load().ids[id]; return L && ((L.n && (L.m || cl.has(id))) || (L.eq && L.eq.m)); })
    .map(id => { const L = load().ids[id]; return { id, words: wordsOf(id), n: L.n, m: L.m, loss: +L.loss.toFixed(1), chances: chances(id), closed: cl.has(id), eq: L.eq ? { n: L.eq.n, m: L.eq.m } : null }; });
}
// B-005: decisions he made before the table answer was ready (shown "Not graded" at the table) and how many were graded later.
// Stored beside the leak ids in pc-club-post-v1 as early:{n, late}; the review screen reads earlyCount().
export function noteEarly() { const s = load(); s.early = s.early || { n: 0, late: 0 }; s.early.n++; save(); }
export function noteLate() { const s = load(); s.early = s.early || { n: 0, late: 0 }; s.early.late++; save(); }
// B-057: table answers withheld because an option value was impossible (poolbr sanityGate): gate:{n, last}
export function noteGate(why) { const s = load(); s.gate = s.gate || { n: 0, last: '' }; s.gate.n++; s.gate.last = String(why || '').slice(0, 160); save(); }
export const gateCount = () => (load().gate || { n: 0, last: '' }).n;
export const earlyCount = () => { const e = load().early || { n: 0, late: 0 }; return { n: e.n || 0, late: e.late || 0, ungraded: Math.max(0, (e.n || 0) - (e.late || 0)) }; };
export const api = () => ({ topLeak, chances, closed, earlyCount, gateCount, eqSummary, get gradingOn() { return gradingOn(); } });
