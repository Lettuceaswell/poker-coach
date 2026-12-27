// ClubWPT postflop grading vs the table answer (run 8, VAL-GRADE-001; HEAL W1-LEDGER rules v2). Pure of DOM; localStorage only
// through the two stores below.
//   pc-club-post-v1        {v:1, rules:3, ids:{<id>:{n:<chances>, m:<mistakes>, loss:<sum lossBB over mistakes>, maxLoss, acts:{<actKey>:n},
//                           actLoss:{<actKey>:BB}, seq:{f:<first 20 codes>, l:<last 100 codes>}, last:<ms>, eq?,
//                           habits?:{<habit>:{n, m, loss, last, acts, actLoss}}}}, legacy?:{n,m,loss}, early, gate}   (habits: rules v3, gauge v11-leaks)
//   pc-club-post-state-v1  {v:1, rules:2, ids:{<id>:{state:'open'|'strong'|'closed', before, now, at, total, shown, path, reopens:[...],
//                           check:{due, log:[...]}, lastMiss?, back?}}}   (GD-54: closed is earned on a later check, laterCheck below)
// Both keys start with pc- so "Back up my play" holds them. 6-max stores (history, chances, leakstate) are never read or written here.
// A chance = a live, unassisted ClubWPT postflop decision whose answerKind is 'table' (engine ready at the decision), booked to its
// decision type (club-post-leaks.js bookOf: one of the eight leak types, else "other spots", B-099 c). Right = not a mistake.
// Mistake = br-view.js tierOf on the CHOSEN option vs the shown pick (B-003). Each chance also stores what the three one-button
// policies would have scored there (club-post-leaks policiesOf), so every score can sit beside its baseline (B-230) and a leak
// cannot close by pressing one button (leakstate.js judge gate).
// HEAL B-162: chances are written when the hand is SAVED (history.js endHand), not when he acts, so a mid-hand reload that drops
// the hand leaves no orphan mistake. rec.cp = 1 marks a counted decision (written once; the ledger counts exactly these).
// Chances count only while gradingOn() is true: data/pool-check.json says the pool model is in band for the current persona hash.
import { isUnproven } from './rung-value.js'; // HEAL W2-CURRICULUM B-243 (generated: tools/build-rung-value.js)
import { topAct, leakOfPost, bookOf, isMistake, LEAK_IDS, RECORD_IDS, BOOK_IDS, NEW_IDS, OTHER, OVER_FOLD, familyOf, handClassOf, leakWords, actKey, eqLightCall, withheldGrade, policiesOf, CLOSED_WORDS, SPOT_WORDS, LEAK_WORDS, habitOf, habitIds, namedHabit, habitSentence, HABIT_WORDS, BIG_CHECK, HABIT_MIN_M, HABIT_SHARE } from './club-post-leaks.js';
import { judge, N, REOPEN_FRESH, encode, windows, newCheck, laterVerdict, tallyOf, barText, FINE_FIRST } from './leakstate.js';
import { gradeOptions } from './br-view.js';
import * as CLUB from './club-store.js';
import { strengthOf } from './handclass.js';
import { PRICE_VERSION } from './model.js';

export const KEY = 'pc-club-post-v1', STATE_KEY = 'pc-club-post-state-v1', RULES = 3;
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
const fresh = () => ({ v: 1, rules: RULES, ids: {} });
function loadKey(k) {
  try { const o = JSON.parse(localStorage.getItem(k)); if (o && o.v === 1 && o.ids && typeof o.ids === 'object') return o; } catch { /* fresh */ }
  return fresh();
}
const load = () => { if (!store) { store = loadKey(KEY); if (store.rules === 2) migrate3(); else if (store.rules !== RULES) migrate(); } return store; };
const loadState = () => { if (!state) { load(); state = state || loadKey(STATE_KEY); } return state; };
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
  const g = gradeOptions(pk, ch, rec.pot); // the shared rule (br-view.js): the CHOSEN option vs the pick, Fine bar by the pot
  rec.br = { pick: pk.key, chosen: ch.key, chosenBB: r1(ch.bb), bestBB: r1(Math.max(...o.map(x => x.bb))), lossBB: r1(pk.bb - ch.bb), close: g.close, tier: g.tier, ...(g.costHi != null ? { costLo: g.costLo, costHi: g.costHi } : {}), ...(rec.pot > 0 ? { pot: +(+rec.pot).toFixed(1) } : {}) };
  return enrich(rec, ctx.br, ctx);
}
// Add the fields the classifier reads to a record that already has rec.br {pick, chosen, ...} (app.js builds the core; tests use decorate()).
// ctx = {hero:[c,c], players: live players incl. hero, bettor: seat|null, live: [opp seats], raised?: bool, behind?: count}
// rules v3 (v11-leaks): raised = he bet or raised this street and was raised; behind = players still to act behind him. Written
// only when the caller knows them (app.js enrichCtx from v3 on); older records never carry them.
// HEAL: every option keeps its value band (lo/hi) so the one-button baselines are graded by the same rule as his choice.
export function enrich(rec, br, ctx) {
  rec.pv = PRICE_VERSION; // which pricing engine graded this (regrade.js checks older flop and turn grades again)
  const o = (br && br.options) || [], pk = o.find(x => x.key === rec.br.pick), ch = o.find(x => x.key === rec.br.chosen);
  if (pk) rec.br.pickLo = +pk.lo.toFixed(3);
  if (ch) rec.br.chosenHi = +ch.hi.toFixed(3);
  if (o.length) {
    const old = rec.br.opts || [];
    rec.br.opts = o.map(x => ({ ...(old.find(y => y.k === x.key) || {}), k: x.key, bb: +(+x.bb).toFixed(2), ...(typeof x.lo === 'number' ? { lo: +x.lo.toFixed(2), hi: +x.hi.toFixed(2) } : {}) }));
  }
  rec.br.posterior = (br && br.posterior) || {}; rec.br.bettor = ctx.bettor ?? null; rec.br.live = ctx.live || [];
  rec.hero = ctx.hero; rec.players = ctx.players; rec.hclass = handClassOf(ctx.hero, rec.board);
  if (typeof ctx.raised === 'boolean') rec.raised = ctx.raised;
  if (Number.isFinite(ctx.behind)) rec.behind = ctx.behind;
  rec.strength = rec.hero && rec.board ? strengthOf(rec.hero, rec.board) : null; // HEAL W1-WIRE: the 7-word class (handclass.js) for names
  rec.postLeak = bookOf(rec);
  return rec;
}

// ---- chances ----
// the one predicate for a graded ClubWPT postflop spot (vs this table)
export function counts(rec) {
  return !!(rec && rec.mode === 'clubwpt' && rec.street && rec.street !== 'preflop' && rec.answerKind === 'table' && !rec.assisted && rec.estimate !== true && rec.postLeak && BOOK_IDS.includes(rec.postLeak) && rec.br);
}
export const LIGHT = 'club-post-light-call';
const blank = () => ({ n: 0, m: 0, loss: 0, maxLoss: 0, seq: { f: '', l: '' }, last: 0 });
// B-058: a light call with no table answer, graded by equity vs price (club-post-leaks.js eqLightCall). Kept in ids[LIGHT].eq
// {n, m, seq}, apart from the vs-this-table n / m / loss / seq: never priced in BB, never in topLeak's price, never in leak-closed.
// The record is tagged rec.eqGrade {kind:'equity-vs-price', mistake} so screens can name what it was graded against. Counted once.
function recordEq(rec, t) {
  if (rec.eqGrade) return false;
  // B-098 (W1-WIRE): a withheld turn/river table answer is graded two-sided on its price first; else the B-058 flop/turn light call
  const w = withheldGrade(rec), g = w ? null : eqLightCall(rec);
  if (!w && !g) return false;
  const id = w ? w.id : LIGHT, mistake = w ? w.mistake : g.mistake;
  rec.eqGrade = { kind: 'equity-vs-price', mistake, ...(w ? { id, side: w.side, withheld: true } : {}) };
  const s = load(), L = s.ids[id] || (s.ids[id] = blank());
  const E = L.eq || (L.eq = { n: 0, m: 0, seq: { f: '', l: '' } });
  E.n++; if (mistake) E.m++;
  E.seq.f.length < N && (E.seq.f += mistake ? '0' : '1');
  E.seq.l = (E.seq.l + (mistake ? '0' : '1')).slice(-KEEP);
  L.last = t; save();
  return true;
}
// B-122: the equity line keeps a window: latest 20 against the first 20, never a bare lifetime count
export function eqSummary(id = LIGHT) {
  const E = (load().ids[id] || {}).eq;
  if (!E) return { n: 0, m: 0 };
  const w = windows(E.n <= E.seq.l.length ? E.seq.l : E.seq.f + E.seq.l, E.n);
  return { id, n: E.n, m: E.m, before: { n: w.before.n, m: w.before.n - w.before.k }, latest: { n: w.now.n, m: w.now.n - w.now.k } };
}
// add one counted decision to the store (no save, no judge): shared by the live path and the migration rebuild
function book(s, rec, t) {
  const L = s.ids[rec.postLeak] || (s.ids[rec.postLeak] = blank());
  const bad = isMistake(rec), loss = bad ? Math.max(0, rec.br.lossBB) : 0;
  L.n++;
  if (bad) {
    L.m++; L.loss = +(L.loss + loss).toFixed(3); L.maxLoss = Math.max(L.maxLoss || 0, loss);
    const k = actKey(rec); if (k) { L.acts = L.acts || {}; L.acts[k] = (L.acts[k] || 0) + 1; L.actLoss = L.actLoss || {}; L.actLoss[k] = +((L.actLoss[k] || 0) + loss).toFixed(3); } // B-007
  }
  const c = encode(!bad, policiesOf(rec));
  L.seq.f.length < N && (L.seq.f += c);
  L.seq.l = (L.seq.l + c).slice(-KEEP);
  L.last = t;
  tallyHabit(L, rec, bad, loss, t, c);
  rec.cp = 1;
  return { L, bad };
}
// v11-leaks: the habit under the id (club-post-leaks habitOf). n / m / loss / last, plus what he chose in its mistakes (acts).
function tallyHabit(L, rec, bad, loss, t, code = encode(!bad, policiesOf(rec))) {
  const h = habitOf(rec);
  if (!h || !habitIds(h).includes(rec.postLeak)) return;
  const hs = L.habits || (L.habits = {}), H = hs[h] || (hs[h] = { n: 0, m: 0, loss: 0, last: 0 });
  H.n++; H.last = t;
  const q = H.seq || (H.seq = { f: '', l: '' }); q.f.length < N && (q.f += code); q.l = (q.l + code).slice(-KEEP); /* its own right/wrong sequence, judged like an id's */
  if (!bad) return;
  H.m++; H.loss = +(H.loss + loss).toFixed(3);
  const k = actKey(rec); if (k) { H.acts = H.acts || {}; H.acts[k] = (H.acts[k] || 0) + 1; H.actLoss = H.actLoss || {}; H.actLoss[k] = +((H.actLoss[k] || 0) + loss).toFixed(3); }
}
export function recordDecision(rec, t = Date.now()) {
  if (!gradingOn()) return false;
  if (rec && rec.cp) return false;   // counted once (live path, late grade, migration)
  if (!counts(rec)) return recordEq(rec, t);
  const s = load(), { bad } = book(s, rec, t);
  save();
  if (rec.br.tier !== 'close' && !rec.br.dep) laterCheck(rec.postLeak, { src: 'table', t, right: !bad, bb: bad ? rec.br.lossBB : 0, rec }); // neither right nor wrong: no evidence
  evaluate();
  return true;
}
// ---- the later check (GD-54; the rule is leakstate.js laterVerdict) ----
// A strong or closed leak is tested on spots met a week or more later. a = {src: 'table' | 'test' | 'today', t, right, bb (what the miss
// cost), rec (a table decision) or spot + chose (a drill or test spot)}. Answers too close to call never come here.
const cardTxt = (cs) => (cs || []).map(c => (typeof c === 'number' ? '23456789TJQKA'[c >> 2] + 'shdc'[c & 3] : c)).join(' ');
const refOf = (d) => [cardTxt(d.hero), cardTxt(d.board), d.street, d.pot].join('|'); // finds the same decision again after a regrade
const resting = (S) => !!S && (S.state === 'strong' || S.state === 'closed');
export function laterCheck(id, { src, t = Date.now(), right, bb = 0, rec = null, spot = null, chose = null }) {
  const S = loadState().ids[id]; if (!resting(S)) return null;
  const x = { src, t, ok: right ? 1 : 0, bb: right ? 0 : +(+bb || 0).toFixed(1) };
  if (rec) x.ref = refOf(rec);
  if (!right) { const d = rec || spot; Object.assign(x, { hand: cardTxt(rec ? rec.hero : spot.hand), board: cardTxt(d.board), chose: rec ? rec.br.chosen : chose, pick: rec ? rec.br.pick : spot.pick }); S.lastMiss = x; }
  const c = S.check || (S.check = newCheck(S.at || 0)); // a leak closed before GD-54 has none yet: its first one starts a week after it closed
  let v = null;
  if (t >= c.due) {
    c.log.push(x); v = laterVerdict(tallyOf(c.log));
    if (v === 'back') reopen(id, t, c.log);
    else if (v) {
      if (v === 'pass' && S.state === 'strong' && !openHabits(id).length) Object.assign(S, { state: 'closed', at: t, total: (load().ids[id] || {}).n || 0, now: ownChances(id).now, shown: false });
      S.check = newCheck(t);
    }
  }
  saveState();
  return v;
}
// strong or closed -> open. log: the later check that failed, or null (his latest table spots slipped under the bar, leakstate.js judge)
function reopen(id, t, log) {
  const st = loadState(), S = st.ids[id], total = (load().ids[id] || {}).n || 0, was = S.state === 'closed', reopens = S.reopens || [];
  const miss = log ? log.filter(x => !x.ok).sort((a, b) => b.bb - a.bb)[0] : S.lastMiss || null;
  st.ids[id] = { state: 'open', at: t, total, reopenedAt: total, shown: true, reopens: was ? [...reopens, { at: t, total, closedAt: S.at }].slice(-10) : reopens,
    ...(was ? { reopenSeen: false, back: { miss, log, was: { before: S.before, now: S.now, at: S.at, total: S.total, path: S.path } } } : {}) };
}
// after a regrade: the later checks read the new marks. A leak that came back on a mark that is gone is closed again.
function recheck(list) {
  const by = new Map(list.map(({ d }) => [refOf(d), d])), ids = loadState().ids;
  const fresh = (id, log) => log.map(x => { const d = x.ref && by.get(x.ref); if (!d) return x;
    if (!d.cp || d.postLeak !== id || (d.br && (d.br.tier === 'close' || d.br.dep))) return null;
    return isMistake(d) ? { ...x, ok: 0, bb: +Math.max(0, d.br.lossBB).toFixed(1), hand: cardTxt(d.hero), board: cardTxt(d.board), chose: d.br.chosen, pick: d.br.pick } : { ...x, ok: 1, bb: 0 }; }).filter(Boolean);
  for (const id of Object.keys(ids)) { const S = ids[id];
    if (resting(S)) { if (S.check) S.check.log = fresh(id, S.check.log); if (S.lastMiss) { S.lastMiss = fresh(id, [S.lastMiss]).find(x => !x.ok); if (!S.lastMiss) delete S.lastMiss; } }
    else if (S.back && S.back.log) { const log = fresh(id, S.back.log), v = laterVerdict(tallyOf(log));
      if (v === 'back') Object.assign(S.back, { log, miss: log.filter(x => !x.ok).sort((a, b) => b.bb - a.bb)[0] });
      else ids[id] = { state: 'closed', shown: true, ...S.back.was, reopens: (S.reopens || []).slice(0, -1), check: v ? newCheck(S.at) : { due: 0, log } }; }
  }
}
// ---- rebook: stored decisions got a new grade (js/regrade.js) ----
// The store is a sum over decisions, some of whose hands already left the 400-hand store. So: take the stored decisions' part out,
// let change() rewrite them, put them back. What is left over (hands that are gone, legacy) is never touched. Sequences are edited
// in place: pinned hands outlive their neighbours, so the gone ones can sit anywhere between the stored ones. A decision whose answer
// is now withheld has lost rec.cp and leaves the record.
const storedCounted = () => { let hs = []; try { const c = CLUB.load(); hs = [...new Set([...(c.pinned || []), ...(c.hands || [])])].sort((a, b) => (a.t || 0) - (b.t || 0)); } catch { /* no club store */ }
  return hs.flatMap(h => (h.decisions || []).filter(d => d.cp && eligible(d) && BOOK_IDS.includes(d.postLeak)).map(d => ({ d, t: h.t || 0 }))); };
const minus = (a = {}, b = {}) => { const o = {}; for (const k in a) { const v = +(a[k] - (b[k] || 0)).toFixed(3); if (v > 0.02) o[k] = v; } return o; };
function leftover(L, part) { // L's counts without the stored decisions' part
  const o = { ...L, seq: { f: '', l: '' }, n: Math.max(0, L.n - part.n), m: Math.max(0, L.m - part.m), loss: Math.max(0, +(L.loss - part.loss).toFixed(3)) };
  if (o.loss < 0.05) o.loss = 0;
  if ('maxLoss' in L) o.maxLoss = L.maxLoss > (part.maxLoss || 0) + 0.001 ? L.maxLoss : 0;
  for (const k of ['acts', 'actLoss']) { const x = minus(L[k], part[k]); if (Object.keys(x).length) o[k] = x; else delete o[k]; }
  delete o.habits;
  return o;
}
// which character of q each stored decision wrote: the cheapest in-order match. free = 'head' (q is a last-100 window, the oldest may be
// out of it) | 'tail' (q is the first window) | '' -> [{c, ref}], ref null for hands that are gone
function align(q, list, free) {
  const n = q.length, m = list.length, C = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = 0; i <= n; i++) for (let k = 1; k <= m; k++) {
    const skip = C[i][k - 1] + ((free === 'head' && i === 0) || (free === 'tail' && i === n) ? 0 : 3);
    C[i][k] = i ? Math.min(skip, C[i - 1][k], C[i - 1][k - 1] + (q[i - 1] === list[k - 1].c ? 0 : 1)) : skip;
  }
  const out = [...q].map(c => ({ c, ref: null })); let i = n, k = m;
  while (i > 0 && k > 0) {
    if (C[i][k] === C[i - 1][k - 1] + (q[i - 1] === list[k - 1].c ? 0 : 1)) { out[i - 1].ref = list[k - 1].d; i--; k--; }
    else if (C[i][k] === C[i - 1][k]) i--; else k--;
  }
  return out;
}
function reseq(q, was, now, free) { // was / now = [{d, c}] in time order
  const xs = align(q, was, free), had = new Map(was.map(x => [x.d, x.c])), code = new Map(now.map(x => [x.d, x.c]));
  const out = xs.filter(x => !x.ref || code.has(x.ref)).map(x => (x.ref && code.get(x.ref) !== had.get(x.ref) ? { ...x, c: code.get(x.ref) } : x));
  now.forEach(({ d, c }, i) => { if (had.has(d)) return; // new here: right after the stored decision before it
    let at = 0; for (let p = i - 1; p >= 0; p--) { const f = out.findIndex(x => x.ref === now[p].d); if (f >= 0) { at = f + 1; break; } } out.splice(at, 0, { c, ref: d }); });
  return out.map(x => x.c).join('');
}
const buckets = (list) => { const o = {}; for (const { d } of list) { if (!d.cp) continue; const x = { d, c: encode(!isMistake(d), policiesOf(d)) }, h = habitOf(d); (o[d.postLeak] ||= []).push(x); if (h && habitIds(h).includes(d.postLeak)) (o[d.postLeak + '|' + h] ||= []).push(x); } return o; };
export function rebook(change = () => {}) {
  const s = load(), part = { ids: {} }, list = storedCounted(), was = buckets(list), old = {}, ids = {};
  for (const { d, t } of list) book(part, d, t);
  for (const id of Object.keys(s.ids)) {
    const L = s.ids[id], P = part.ids[id] || blank(), hs = {}; ids[id] = leftover(L, P); old[id] = { ...L.seq };
    for (const h of Object.keys(L.habits || {})) { old[id + '|' + h] = { ...L.habits[h].seq }; hs[h] = leftover(L.habits[h], (P.habits || {})[h] || blank()); }
    if (Object.keys(hs).length) ids[id].habits = hs;
  }
  const out = change();
  s.ids = ids;
  for (const { d, t } of list) if (d.cp) book(s, d, t);
  const now = buckets(list), fix = (key, L) => { const q = old[key] || { f: '', l: '' }, a = was[key] || [], b = now[key] || [], full = q.l.length >= KEEP;
    const l = reseq(q.l, a, b, full ? 'head' : ''); L.seq = { f: full ? reseq(q.f, a, b.filter(x => a.some(y => y.d === x.d)), 'tail').slice(0, N) : l.slice(0, N), l: l.slice(-KEEP) }; };
  for (const id of Object.keys(s.ids)) { const L = s.ids[id]; fix(id, L); for (const h of Object.keys(L.habits || {})) { if (L.habits[h].n) fix(id + '|' + h, L.habits[h]); else delete L.habits[h]; } if (L.habits && !Object.keys(L.habits).length) delete L.habits; if (!L.n && !L.eq) delete s.ids[id]; }
  save(); recheck(list); evaluate();
  return out;
}
const seqOf = (L) => (L.n <= L.seq.l.length ? L.seq.l : L.seq.f + L.seq.l);
const famSeqs = (id) => familyOf(id).filter(x => x !== id).map(x => load().ids[x]).filter(Boolean).map(seqOf);
// before -> now for one id (B-103: before anchored at the first chance, now = the latest 20 after it, never overlapping), the one
// close bar and the distance to it (B-209), and the one-button baseline on the same spots (B-230). -> judge() info + n
// ---- habits judged on their own (v11-leaks send-back) ----
// Each habit keeps its own sequence and is judged by the same judge() as an id (first window, "not a leak", the close statistic,
// the one-button gate, reopen); the same habit under the other half of the flop/turn pair is its family window. A habit is OPEN
// when it has at least HABIT_JUDGE_N (10) chances and HABIT_MIN_M (3) mistakes, a sentence for what he does wrong there, is not
// closed, and: under 40 chances (too few for the judge to call it "not a leak") he is right in under 80% of them; from 40 on, the
// judge does not call it fine. An open habit keeps its parent open: a parent reads "not a leak" or closes only when no habit under
// it is open. When the parent's own record reads fine, the id is led by its costliest open habit: chances(id), its sentence and
// its place in rankedLeaks are the habit's (its own chances, mistakes, BB and bar).
export const HABIT_JUDGE_N = 10;
const hkey = (id, h) => id + '|' + h;
const habState = () => { const st = loadState(); return st.habits || (st.habits = {}); };
function habitJudge(id, h) {
  const H = ((load().ids[id] || {}).habits || {})[h]; if (!H || !H.seq) return null;
  const fam = familyOf(id).filter(x => x !== id).map(x => ((load().ids[x] || {}).habits || {})[h]).filter(x => x && x.seq).map(seqOf);
  return { H, j: judge(seqOf(H), habState()[hkey(id, h)], H.n, fam) };
}
export function openHabits(id) {
  const hs = (load().ids[id] || {}).habits || {}, out = [];
  for (const h of Object.keys(hs)) {
    const H = hs[h]; if (!H.seq || H.n < HABIT_JUDGE_N || (H.m || 0) < HABIT_MIN_M) continue;
    const w = habitSentence(id, h, H); if (!w) continue;
    const S = habState()[hkey(id, h)]; if (S && S.state === 'closed') continue;
    const { j } = habitJudge(id, h);
    if (j.state === 'fine') continue;
    if (H.n < 2 * N && (H.n - H.m) / H.n >= FINE_FIRST) continue;
    out.push({ habit: h, words: w.words, goal: w.goal, n: H.n, m: H.m, loss: H.loss, j });
  }
  return out.sort((a, b) => b.loss - a.loss);
}
// the open habit that leads its id: the costliest open one, when the parent's own record reads fine (then the row carries the
// habit's own count and cost). A parent open on its own keeps the whole leak's numbers, so no lost BB drops off the list.
// A closed parent is left alone.
function leadHabit(id, c = ownChances(id)) {
  if (c.state === 'closed' || c.state === 'strong') return null;
  const o = openHabits(id)[0];
  return o && c.state === 'fine' ? o : null;   /* an open parent keeps its own count and cost (its sentence still names a habit that holds most of the loss) */
}
export function chances(id) {
  const c = ownChances(id), lead = leadHabit(id, c);
  if (!lead) return c;
  const j = lead.j, h = { before: j.before, now: j.now, now40: j.now40, n: lead.n, early: j.early, bar: j.bar, gate: j.gate, fam: 0, state: 'open', blocked: j.blocked || null, habit: lead.habit };
  h.bar = barText(h);
  return h;
}
function ownChances(id) {
  const L = load().ids[id];
  if (!L || !L.n) return { before: { pct: null, n: 0, k: 0 }, now: { pct: null, n: 0, k: 0 }, n: 0, early: true, bar: { path: null, need: null }, gate: { ok: true, you: { k: 0, n: 0 }, base: null }, state: 'open' };
  const j = judge(seqOf(L), loadState().ids[id], L.n, famSeqs(id));
  const S = loadState().ids[id];
  const c = { before: j.before, now: j.now, now40: j.now40, n: L.n, early: j.early, bar: j.bar, gate: j.gate, fam: familyOf(id).length > 1 ? 1 : 0, ...(S && S.state === 'strong' ? { check: S.check } : {}), ...(S && S.state === 'open' && S.reopenedAt != null ? { wait: Math.max(0, REOPEN_FRESH - (L.n - S.reopenedAt)) } : {}), state: resting(S) ? S.state : j.state === 'fine' ? 'fine' : 'open', blocked: j.blocked || null };
  // v11-leaks: at a very strong hand with no bet to face one button (bet) IS the play (measured: right 95-99% of the time), so
  // nobody can beat it by 10 points. "Not a leak" there needs only the first window at 80%; a CLOSE still needs the gate.
  if (id === BIG_CHECK && c.state === 'open' && L.n >= 2 * N && j.now.n >= N && j.before.n >= N && j.before.k / j.before.n >= FINE_FIRST) c.state = 'fine';
  c.bar = barText(c); // B-209: the one bar object of this leak; every screen renders c.bar
  return c;
}

// ---- strong / slipped: js/leakstate.js judge() (two paths + the one-button gate, B-100 / B-230) on this store. Passing makes a leak
// strong; closing it is laterCheck's (GD-54). Returns the ids that turned strong on this call.
export function evaluate() {
  const st = loadState(), out = [];
  for (const id of RECORD_IDS) {
    const L = load().ids[id]; if (!L || !L.n) continue;
    const prev = st.ids[id], j = judge(seqOf(L), prev, L.n, famSeqs(id)), t = Date.now();
    if (j.closed && !openHabits(id).length) { st.ids[id] = { state: 'strong', before: j.before, now: j.now, at: t, total: L.n, path: j.path, reopens: (prev && prev.reopens) || [], check: newCheck(t) }; out.push(id); }
    else if (j.reopened) reopen(id, t, null);
  }
  // habits close and reopen by the same judge (state kept apart from the ids', so the ids' states stay as they were)
  let hab = false;
  for (const id of RECORD_IDS) for (const h of Object.keys((load().ids[id] || {}).habits || {})) {
    const r = habitJudge(id, h); if (!r || r.H.n < 2 * N) continue;
    const k = hkey(id, h), prev = habState()[k];
    if (r.j.closed) { habState()[k] = { state: 'closed', at: Date.now(), total: r.H.n }; hab = true; }
    else if (r.j.reopened) { habState()[k] = { state: 'open', at: Date.now(), total: r.H.n, reopenedAt: r.H.n }; hab = true; }
  }
  st.rules = RULES;
  if (out.length || hab || Object.keys(st.ids).length) saveState();
  return out;
}
export const strong = () => Object.entries(loadState().ids).filter(([, s]) => s.state === 'strong').map(([id]) => id);
export const closed = () => Object.entries(loadState().ids).filter(([, s]) => s.state === 'closed').map(([id]) => id);
export const pendingClosed = () => Object.entries(loadState().ids).filter(([, s]) => s.state === 'closed' && !s.shown).map(([id, s]) => ({ id, ...s, words: closedWordsOf(id), spot: spotOf(id) }));
// B-136: a reopen is an event he sees (as visible as the close), once
export const pendingReopened = () => Object.entries(loadState().ids).filter(([, s]) => s.state === 'open' && s.reopens && s.reopens.length && s.reopenSeen === false).map(([id, s]) => ({ id, ...s.reopens.at(-1), words: wordsOf(id), spot: spotOf(id), back: backShown(id, s.back) }));
// the leak came back: {miss: the hand or spot, log} until it is strong again
export const backOf = (id) => { const s = loadState().ids[id]; return s && s.state === 'open' ? backShown(id, s.back) : null; };
/* the hand shown under "Back" is the same kind of mistake as the sentence beside it ("You call ..." never shows a fold); the costliest one when none is */
function backShown(id, back) {
  if (!back || !back.log) return back || null;
  const L = load().ids[id] || {}, k = topAct(L.acts, L.actLoss), same = back.log.filter(x => !x.ok && actKey({ br: { chosen: x.chose, pick: x.pick } }) === k).sort((a, b) => b.bb - a.bb)[0];
  return same ? { ...back, miss: same } : back;
}
export function markReopenSeen(id) { const s = loadState().ids[id]; if (s) { s.reopenSeen = true; saveState(); } }
// B-136: "Closed since <date>, k of n right since" and the reopen history, per closed id
export function closedInfo(id) {
  const S = loadState().ids[id], L = load().ids[id];
  if (!S || S.state !== 'closed' || !L) return null;
  const since = Math.max(0, L.n - (S.total || L.n)), tail = since ? [...seqOf(L)].slice(-Math.min(since, KEEP)) : [];
  const k = windows(tail.join('')).xs.filter(x => x.r).length;
  return { at: S.at, since, k: since > KEEP ? null : k, sinceN: Math.min(since, KEEP), path: S.path || null, reopens: (S.reopens || []).length, before: S.before, now: S.now };
}
// B-007: the sentence for a leak id, built from what he chose in his mistakes there (club-post-leaks.js leakWords)
// v11-leaks: when one habit holds most of the leak's lost BB (club-post-leaks namedHabit: the one rule), the sentence, the spot
// words and the closed words name that habit; otherwise the type's own. Every screen reads these three.
export const habitNamed = (id) => { const L = load().ids[id]; return (L && L.n ? leadHabit(id) : null) || namedHabit(id, L); };
export const wordsOf = (id) => { const L = load().ids[id] || {}, h = habitNamed(id); return h ? h.words : leakWords(id, L.acts, L.actLoss); };
export const spotOf = (id) => { const h = habitNamed(id); return h ? HABIT_WORDS[h.habit].spot : SPOT_WORDS[id]; };
export const closedWordsOf = (id) => { const h = habitNamed(id); return h ? HABIT_WORDS[h.habit].closed : (CLOSED_WORDS[id] || wordsOf(id)); };
// per-habit tallies of one id, for screens and tests: [{habit, n, m, loss, last, spot}]
export const habitsOf = (id) => Object.entries((load().ids[id] || {}).habits || {}).map(([habit, H]) => ({ habit, n: H.n, m: H.m, loss: H.loss, last: H.last, spot: (HABIT_WORDS[habit] || {}).spot || habit }));
export function markShown(id) { const s = loadState().ids[id]; if (s) { s.shown = true; saveState(); } }

// ---- migration to rules v2 (HEAL W1-LEDGER) ----
// The leak types changed (two-sided, typed by situation, "other spots"), so per-type records are rebuilt from the stored ClubWPT
// hands (pc-club-v1, finished hands + pinned ones) under the new classifier, and every decision that counts gets rec.cp = 1 and its
// new postLeak. Spots the old store counted whose hands already left the 400-hand store cannot be re-typed: their totals are kept
// as legacy {n, m, loss} so lifetime totals never fall (the ledger adds them to "all time", labelled). The equity-vs-price light
// calls (B-058), early and gate counters carry over unchanged. Closed states are re-judged under the new rule; a leak closed by
// the old one-sided rule stays closed only if it passes the new one (B-097: a fold-everything close is not a close).
export const eligible = (d) => !!(d && d.mode === 'clubwpt' && d.street && d.street !== 'preflop' && d.answerKind === 'table' && !d.assisted && d.estimate !== true && d.br && d.br.pick);
function migrate() {
  const old = store, oldState = (() => { try { const o = JSON.parse(localStorage.getItem(STATE_KEY)); return o && o.ids ? o : null; } catch { return null; } })();
  const ns = { v: 1, rules: RULES, ids: {} };
  for (const k of ['early', 'gate', 'actsFilled']) if (old[k] != null) ns[k] = old[k];
  const oldIds = old.ids || {};
  if (oldIds[LIGHT] && oldIds[LIGHT].eq) ns.ids[LIGHT] = { ...blank(), eq: oldIds[LIGHT].eq };
  let hs = [];
  try { const cs = CLUB.load(); hs = [...(cs.pinned || []), ...(cs.hands || [])].sort((a, b) => (a.t || 0) - (b.t || 0)); } catch { /* no club store */ }
  const oldTot = { n: 0, m: 0, loss: 0 }, oldStored = { n: 0, m: 0, loss: 0 };
  for (const L of Object.values(oldIds)) { oldTot.n += L.n || 0; oldTot.m += L.m || 0; oldTot.loss += L.loss || 0; }
  let touched = false; const byId = {};
  for (const h of hs) for (const d of h.decisions || []) {
    if (!eligible(d)) continue;
    if (d.postLeak && old.rules !== RULES) {
      const b = byId[d.postLeak] || (byId[d.postLeak] = { n: 0, m: 0, loss: 0 });
      oldStored.n++; b.n++; if (isMistake(d)) { oldStored.m++; b.m++; const x = Math.max(0, d.br.lossBB || 0); oldStored.loss += x; b.loss += x; }
    }
    if (d.hero && d.board) { d.hclass = handClassOf(d.hero, d.board); d.strength = strengthOf(d.hero, d.board); } // re-read with handclass.js (W1-WIRE)
    d.postLeak = bookOf(d); delete d.cp;
    book(ns, d, h.t || 0); touched = true;
  }
  const lg = { n: Math.max(0, oldTot.n - oldStored.n), m: Math.max(0, oldTot.m - oldStored.m), loss: +Math.max(0, oldTot.loss - oldStored.loss).toFixed(2) };
  // per leak: chances whose hands are gone keep their old type (they cannot be re-read), so the record and its rank carry on;
  // n / m / loss only (the close rule reads the stored sequence, rebuilt above). Labelled legacy on every screen that totals them.
  lg.ids = {};
  for (const id of RECORD_IDS) {
    const o = oldIds[id], b = byId[id] || { n: 0, m: 0, loss: 0 }; if (!o) continue;
    const r = { n: Math.max(0, (o.n || 0) - b.n), m: Math.max(0, (o.m || 0) - b.m), loss: +Math.max(0, (o.loss || 0) - b.loss).toFixed(2) };
    r.m = Math.min(r.m, r.n); if (!r.n) continue;
    lg.ids[id] = r; const L = ns.ids[id] || (ns.ids[id] = blank()); L.n += r.n; L.m += r.m; L.loss = +(L.loss + r.loss).toFixed(2); L.legacy = r;
  }
  if (lg.n) ns.legacy = lg;
  store = ns;
  if (touched) try { CLUB.persist(); } catch { /* memory only */ }
  save();
  // re-judge: keep the close date of a leak that still passes, drop a close the new rule does not grant (recorded as revoked)
  const prevIds = (oldState && oldState.ids) || {};
  state = { v: 1, rules: RULES, ids: {} };
  evaluate();
  for (const [id, p] of Object.entries(prevIds)) {
    if (p.state !== 'closed') continue;
    const now = state.ids[id];
    if (resting(now)) Object.assign(now, { state: 'closed', at: p.at, shown: p.shown !== false, check: newCheck(p.at || 0) }); // it was closed already: it stays closed
    else state.ids[id] = { state: 'open', at: Date.now(), total: (ns.ids[id] || {}).n || 0, revoked: { at: Date.now(), closedAt: p.at, why: 'rules-v2' }, reopens: [] };
  }
  saveState();
}

// ---- migration rules v2 -> v3 (gauge v11-leaks, claim L5) ----
// Two types were carved out of "other spots" (big-hand-check, river-call) and habits were added under the ids. Nothing else may
// move, so this is NOT a rebuild: every existing id keeps its n / m / loss / seq / acts exactly and every closed state is left as
// stored. From the stored ClubWPT hands (finished + pinned, oldest first), each decision already counted (cp = 1):
//   - filed under "other spots" and typed as one of the two new ids now (its stored hand class, the same reader as before):
//     taken off other's n / m / loss / acts and its sequence, booked to the new id in time order, and re-tagged on the hand;
//   - any id: its habit is tallied (n / m / loss / last / acts). Decisions older than v3 have no raised / behind field, so they
//     never land on those two habits.
// Chances whose hands already left the store stay where they were (they cannot be re-read), so other + the two new ids always
// sum to the old other. Runs once: the store is saved with rules 3.
function migrate3() {
  const s = store, O = s.ids[OTHER];
  let hs = [];
  try { const cs = CLUB.load(); hs = [...(cs.pinned || []), ...(cs.hands || [])].sort((a, b) => (a.t || 0) - (b.t || 0)); } catch { /* no club store */ }
  for (const id of Object.keys(s.ids)) delete s.ids[id].habits; // a half-run migration starts clean
  const moved = [], kept = []; let touched = false, otherStored = 0;
  for (const h of hs) for (const d of h.decisions || []) {
    if (!eligible(d) || !d.cp || !d.postLeak || !BOOK_IDS.includes(d.postLeak)) continue;
    const t = h.t || 0;
    if (d.postLeak === OTHER) {
      otherStored++;
      const id = O && O.n > moved.length ? bookOf(d) : OTHER;
      if (NEW_IDS.includes(id)) { moved.push({ d, t, id }); continue; }
      kept.push(d);
    }
    const L = s.ids[d.postLeak]; if (!L) continue;
    const bad = isMistake(d); tallyHabit(L, d, bad, bad ? Math.max(0, d.br.lossBB) : 0, t);
  }
  if (moved.length && O) {
    // other's sequence: the chances of hands that are gone come first and keep their stored codes; the stored hands' chances that
    // stay are re-read in time order (the same code they were booked with), so the latest window is whole again
    const n0 = O.n, l0 = O.seq.l, f0 = O.seq.f, off = Math.max(0, n0 - otherStored); // off = chances whose hands are gone
    const codeOf = (d) => encode(!isMistake(d), policiesOf(d)), keptCodes = kept.map(codeOf).join('');
    for (const mv of moved) {
      const bad = isMistake(mv.d), loss = bad ? Math.max(0, mv.d.br.lossBB) : 0;
      O.n--; if (!bad) continue;
      O.m = Math.max(0, O.m - 1); O.loss = +Math.max(0, O.loss - loss).toFixed(3);
      const k = actKey(mv.d); if (k && O.acts && O.acts[k]) { O.acts[k]--; if (O.actLoss) O.actLoss[k] = +Math.max(0, (O.actLoss[k] || 0) - loss).toFixed(3); if (!O.acts[k]) { delete O.acts[k]; if (O.actLoss) delete O.actLoss[k]; } }
    }
    const goneInL = Math.max(0, Math.min(l0.length, off - (n0 - l0.length))); // gone-era codes still inside the last-100 window
    O.seq.l = (l0.slice(0, goneInL) + keptCodes).slice(-KEEP);
    O.seq.f = (f0.slice(0, Math.min(off, N)) + keptCodes).slice(0, N);
    if (kept.length === O.n) O.maxLoss = kept.reduce((a, d) => (isMistake(d) ? Math.max(a, Math.max(0, d.br.lossBB)) : a), 0);
    for (const mv of moved) { mv.d.postLeak = mv.id; delete mv.d.cp; book(s, mv.d, mv.t); touched = true; }
  }
  s.rules = RULES;
  if (touched) try { CLUB.persist(); } catch { /* memory only */ }
  save();
  // closed states are left exactly as stored; only the rules stamp moves (evaluate() judges the new ids like any other from here)
  try { const o = JSON.parse(localStorage.getItem(STATE_KEY)); if (o && o.v === 1 && o.ids && o.rules !== RULES) { o.rules = RULES; localStorage.setItem(STATE_KEY, JSON.stringify(o)); } } catch { /* none */ }
}

// ---- ranking (B-129 a, B-132 a): BB per 100 HANDS PLAYED, the one unit for every cost headline ----
// rate per spot is shrunk toward the pooled rate of all his graded spots (PRIOR_K pseudo-spots), so one huge hand at small n cannot
// carry a leak to #1; expected cost = shrunk rate x how often the spot comes up per hand x 100. handsPlayed() = ClubWPT hands he
// played in all (the ledger sets it: stored + retired); the per-100-spots rate is kept as a labelled second number.
export const PRICED_MIN = 10, PRIOR_K = 10;
let handsFn = () => { try { return CLUB.hands().length; } catch { return 0; } };
export function setHandCount(fn) { handsFn = fn; }
export const handsPlayed = () => Math.max(1, handsFn() || 0);
const r1 = (x) => Math.round(x * 10) / 10;
export function priceOf(id) {
  const L = load().ids[id];
  if (!L || !L.n) return null;
  return priceFor(L.n, L.loss, L.maxLoss);
}
function priceFor(n, loss, maxLoss) {
  const ids = load().ids, L = { n, loss, maxLoss };
  let pn = 0, pl = 0; for (const k of BOOK_IDS) { const x = ids[k]; if (x) { pn += x.n || 0; pl += x.loss || 0; } }
  const prior = pn ? pl / pn : 0, hands = handsPlayed();
  const shrunk = (L.loss + PRIOR_K * prior) / (L.n + PRIOR_K);
  return {
    // the headline and the ranking key are one number (B-129 a): from PRICED_MIN spots on, the steadied (shrunk) cost per 100 hands
    // played; under it (an early read, ranked last) what it cost so far. raw = BB lost / hands, kept for the arithmetic line.
    per100Hands: L.n >= PRICED_MIN ? r1(100 * shrunk * L.n / hands) : r1(100 * L.loss / hands),
    expected: r1(100 * shrunk * L.n / hands),
    raw: r1(100 * L.loss / hands),
    perSpot: r1(100 * L.loss / L.n),                   // per 100 spots like this (labelled second number)
    maxShare: L.loss > 0 ? +((L.maxLoss || 0) / L.loss).toFixed(2) : 0, // B-129: "one hand is 40% of this"
    hands,
  };
}
// Top leak: the open record type with a mistake and the highest expected BB per 100 hands; under PRICED_MIN chances it is an
// early read ranked after every priced leak by BB lost so far. Closed, "fine" and the other-spots bucket never lead.
// -> {id, words, bb (per 100 hands played), perSpot, n, m, loss, early, maxShare, hands} or null
// HEAL W2-CURRICULUM (B-243): the #1 leak is never a rung the Ladder marks unproven (its simulated value's 95% range reaches 0);
// those still rank (after the proven ones, marked unproven) on the leak lists, but never lead the home card.
export function topLeak() { return rankedLeaks().find(l => !l.unproven) || null; }
// the leak the drills aim at: the highest-ranked open leak that has drill spots (LEAK_IDS: all ten types since gauge v12-drills, so the
// two v11-leaks types are aimed at like the rest)
export function drillTop() { const r = rankedLeaks(); return r.find(l => LEAK_IDS.includes(l.id) && !l.unproven) || r.find(l => LEAK_IDS.includes(l.id)) || null; } // B-243: proven first
export function rankedLeaks() {
  const cl = new Set([...closed(), ...strong()]), out = []; // a strong leak waits for its later check: nothing to fix now
  for (const id of RECORD_IDS) {
    const L = load().ids[id];
    if (!L || !L.m || cl.has(id)) continue;
    const c = chances(id); if (c.state === 'fine') continue;
    const p = priceOf(id);
    const hb = habitNamed(id);
    if (c.habit && hb) { // led by an open habit (the parent's own record reads fine): the habit's own chances, mistakes and BB
      const hp = priceFor(hb.n, hb.loss, 0);
      out.push({ id, words: hb.words, habit: hb.habit, led: true, bb: hp.per100Hands, expected: hp.expected, perSpot: hp.perSpot, n: hb.n, m: hb.m, loss: r1(hb.loss), early: hb.n < PRICED_MIN, maxShare: 0, hands: hp.hands, unproven: isUnproven(id) });
      continue;
    }
    out.push({ id, words: wordsOf(id), habit: hb ? hb.habit : null, bb: p.per100Hands, expected: p.expected, perSpot: p.perSpot, n: L.n, m: L.m, loss: r1(L.loss), early: L.n < PRICED_MIN, maxShare: p.maxShare, hands: p.hands, unproven: isUnproven(id) });
  }
  return out.sort((a, b) => (a.unproven - b.unproven) || (a.early - b.early) || (a.early ? b.loss - a.loss : b.expected - a.expected)); // B-243: unproven last
}
// Progress rows (B-007): one per type he has actually committed (a mistake recorded) or closed, plus "other spots" when it holds a
// mistake (B-099 c). -> [{id, words, n, m, loss, chances, closed, closedInfo, price, eq}]
export function progressRows() {
  const cl = new Set(closed()), sg = new Set(strong());
  return BOOK_IDS.filter(id => { const L = load().ids[id]; return L && ((L.n && (L.m || cl.has(id))) || (L.eq && L.eq.m)); })
    .map(id => { const L = load().ids[id]; return { id, words: cl.has(id) ? closedWordsOf(id) : sg.has(id) ? spotOf(id) : wordsOf(id), spot: spotOf(id), strong: sg.has(id), back: backOf(id), n: L.n, m: L.m, loss: r1(L.loss), chances: chances(id), closed: cl.has(id), closedInfo: closedInfo(id), price: priceOf(id), other: id === OTHER, eq: L.eq && !cl.has(id) ? eqSummary(id) : null }; });
}
// B-005: decisions he made before the table answer was ready (shown "Not graded" at the table) and how many were graded later.
// Stored beside the leak ids in pc-club-post-v1 as early:{n, late}; the review screen reads earlyCount().
export function noteEarly() { const s = load(); s.early = s.early || { n: 0, late: 0 }; s.early.n++; save(); }
export function noteLate() { const s = load(); s.early = s.early || { n: 0, late: 0 }; s.early.late++; save(); }
// B-057: table answers withheld because an option value was impossible (poolbr sanityGate): gate:{n, last}
export function noteGate(why) { const s = load(); s.gate = s.gate || { n: 0, last: '' }; s.gate.n++; s.gate.last = String(why || '').slice(0, 160); save(); }
export const gateCount = () => (load().gate || { n: 0, last: '' }).n;
export const earlyCount = () => { const e = load().early || { n: 0, late: 0 }; return { n: e.n || 0, late: e.late || 0, ungraded: Math.max(0, (e.n || 0) - (e.late || 0)) }; };
export const legacy = () => load().legacy || null;
export const api = () => ({ topLeak, chances, closed, earlyCount, gateCount, eqSummary, rankedLeaks, closedInfo, get gradingOn() { return gradingOn(); } });
export { LEAK_IDS, RECORD_IDS, BOOK_IDS, NEW_IDS, OTHER, OVER_FOLD, LEAK_WORDS, SPOT_WORDS, CLOSED_WORDS, leakOfPost, habitOf };
