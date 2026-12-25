// W1-WARM (SPEC #11, PHASE-B wave 1): the pre-session warm-up. Pure: picks "only hands that matter" for the table he is about to
// sit at, and turns what he missed into three reminders for tonight. Node-importable (tools/warmup-test.js); the screen lives in
// app.js (sheet + end card) and club-lessons-ui.js (the drill items themselves, graded exactly as Drills).
// Learning design: retrieval practice right before performance (Roediger & Karpicke 2006), interleaved leaks and streets
// (Rohrer & Taylor 2007); the end card turns misses into implementation intentions ("if X, then Y", Gollwitzer 1999).

import { isClear } from './strata.js';
export const KEY = 'pc-warmup-v1';
export const MINUTES = [3, 5, 8], DEF_MIN = 5, DEF_PACE = 20;
export const TYPES = [
  ['limpers', 'Lots of limpers'], ['maniac', 'A maniac (raises everything)'], ['stations', 'Calling stations (never fold)'], ['tight', 'Tight / quiet'],
];
export const FLAT_BB = 0.5;     // all sensible options within this: the spot teaches nothing
const RECENT_DAYS = 2;          // a spot dealt as new this recently is avoided when alternatives exist
const TYPE_SHARE = 0.5;         // with chips picked, up to half the set comes from spots that match the table he described
const MAX_RUN = 2;              // at most 2 in a row of one leak

const fam = (k) => String(k || '').split(':')[0];
// BB at stake: the best option minus the worst sensible option. "Sensible" = the best size of each action (fold, check, call,
// bet, raise), so a silly oversize does not make a spot look important.
export function matters(sp) {
  const best = {};
  for (const o of sp && Array.isArray(sp.opts) ? sp.opts : []) { if (!Number.isFinite(o.bb)) continue; const f = fam(o.key); if (!(f in best) || o.bb > best[f]) best[f] = o.bb; }
  const v = Object.values(best);
  return v.length >= 2 ? Math.max(...v) - Math.min(...v) : 0;
}
// a table-type chip -> does the spot show it?
export function typeMatch(sp, type) {
  const archs = (sp.reads || []).map(r => r.arch);
  if (type === 'maniac') return archs.includes('maniac');
  if (type === 'stations') return archs.includes('fish') || archs.includes('bigfish');
  if (type === 'tight') return archs.includes('reg') || archs.includes('nit');
  if (type === 'limpers') return /limp/i.test(sp.line || '') || (sp.nPlayers || 0) >= 3;
  return false;
}
export const countFor = (minutes, pace) => Math.max(3, Math.round((minutes || DEF_MIN) * 60 / (pace > 0 ? pace : DEF_PACE)));

// opts: {table, types, minutes, stake}; ctx: {spots, leaks (top first, ids), due (ids), shown ({id: day}), today, checkup (ids), pace, rng}
export function planWarmup({ table = 'clubwpt', types = [], minutes = DEF_MIN, seats = null } = {}, ctx = {}) {
  const rng = ctx.rng || Math.random, n = countFor(minutes, ctx.pace);
  const top = (ctx.leaks || []).slice(0, 2), due = new Set(ctx.due || []), check = new Set(ctx.checkup || []), shown = ctx.shown || {};
  const today = ctx.today ?? 0;
  let pool = (ctx.spots || []).filter(sp => sp && Array.isArray(sp.opts) && sp.opts.some(o => o.key === sp.pick) && isClear(sp) && !check.has(sp.id) && matters(sp) > FLAT_BB);
  const fresh = pool.filter(sp => !(sp.id in shown) || today - shown[sp.id] >= RECENT_DAYS || due.has(sp.id));
  if (fresh.length >= n) pool = fresh;
  const tmatch = (sp) => types.some(t => typeMatch(sp, t));
  // the table size he picked: full tables (8-9) see more multiway pots, short ones (6) more heads-up
  const seatFit = (sp) => (seats == null ? 0 : seats >= 8 ? ((sp.nPlayers || 2) >= 3 ? 0.12 : 0) : ((sp.nPlayers || 2) === 2 ? 0.12 : 0));
  const score = (sp) => Math.min(matters(sp), 10) / 5 + (sp.leak === top[0] ? 4 : sp.leak === top[1] ? 3 : 0) + (due.has(sp.id) ? 2.5 : 0) + (types.length && tmatch(sp) ? 3 : 0) + seatFit(sp) + rng() * 0.5;
  const scored = pool.map(sp => ({ sp, s: score(sp) })).sort((a, b) => b.s - a.s);
  const pick = [], used = new Set();
  const take = (x) => { pick.push(x); used.add(x.sp.id); };
  // the table he described: up to half the set from matching spots (best first)
  if (types.length) { const want = Math.ceil(n * TYPE_SHARE); for (const x of scored) { if (pick.length >= want) break; if (tmatch(x.sp)) take(x); } }
  for (const x of scored) { if (pick.length >= n) break; if (!used.has(x.sp.id)) take(x); }
  // at least one river spot
  if (pick.length && !pick.some(x => x.sp.street === 'river')) {
    const r = scored.find(x => x.sp.street === 'river' && !used.has(x.sp.id));
    if (r) { let k = -1; for (let i = pick.length - 1; i >= 0; i--) if (!(types.length && tmatch(pick[i].sp))) { k = i; break; } if (k < 0) k = pick.length - 1; used.delete(pick[k].sp.id); pick[k] = r; used.add(r.sp.id); }
  }
  return order(pick).map(x => x.sp);
}
// interleave: highest score first, never more than MAX_RUN of one leak in a row, a new street when one is available
function order(items) {
  const left = items.slice().sort((a, b) => b.s - a.s), out = [];
  const runOf = (l) => { let r = 0; while (r < out.length && out[out.length - 1 - r].sp.leak === l) r++; return r; };
  /* after taking x, can what is left still avoid a third in a row? each other item opens room for two more of a leak */
  const fits = (x) => {
    const n = {}; for (const y of left) if (y !== x) n[y.sp.leak] = (n[y.sp.leak] || 0) + 1;
    const rest = left.length - 1, run = runOf(x.sp.leak) + 1;
    return run <= MAX_RUN && Object.keys(n).every(k => n[k] <= MAX_RUN * (rest - n[k]) + MAX_RUN - (k === x.sp.leak ? run : 0));
  };
  while (left.length) {
    const prevStreet = out.length ? out[out.length - 1].sp.street : null, ok = left.map(fits);
    let i = left.findIndex((x, k) => ok[k] && x.sp.street !== prevStreet);
    if (i < 0) i = ok.indexOf(true);
    if (i < 0) i = Math.max(0, left.findIndex(x => runOf(x.sp.leak) < MAX_RUN));
    out.push(left.splice(i, 1)[0]);
  }
  return out;
}

// one line per leak, in table words: "when you see this, do that"
export const REMIND = {
  'club-post-fold-river': 'A passive player bets big on the river: fold your medium pair.',
  'club-post-no-bluff-station': 'A calling station is in the hand: do not bluff, bet your good hands.',
  'club-post-thin-value': 'Checked to you with a decent hand: bet it, loose players call with worse.',
  'club-post-mw-cbet': 'Three or more players see the flop: check unless you hit it hard.',
  'club-post-call-maniac': 'The maniac keeps betting: call with your medium hands, do not fold them.',
  'club-post-pot-control': 'One pair against several players: keep the pot small.',
  'club-post-light-call': 'A real bet and your hand is weak: fold when the price is too high.',
  'club-post-over-fold': 'A small bet into you: call with a pair, the price is cheap.',
};
const FALLBACK = ['club-post-thin-value', 'club-post-fold-river', 'club-post-mw-cbet'];
// results: [{leak, miss}] in play order; leaks: his top leaks (ids). -> three distinct lines
export function reminders(results = [], leaks = []) {
  const by = {};
  for (const r of results) if (r && r.miss && REMIND[r.leak]) by[r.leak] = (by[r.leak] || 0) + 1;
  const ids = Object.keys(by).sort((a, b) => by[b] - by[a]);
  for (const id of [...leaks, ...results.map(r => r && r.leak), ...FALLBACK]) if (REMIND[id] && !ids.includes(id)) ids.push(id);
  return ids.slice(0, 3).map(id => ({ id, text: REMIND[id], missed: by[id] || 0 }));
}
// last choices
export function loadPrefs(store = globalThis.localStorage) {
  try { const o = JSON.parse(store.getItem(KEY)); if (o && typeof o === 'object') return { table: o.table === '6max' ? '6max' : 'clubwpt', seats: [6, 8, 9].includes(o.seats) ? o.seats : null, types: Array.isArray(o.types) ? o.types.filter(t => TYPES.some(x => x[0] === t)) : [], minutes: MINUTES.includes(o.minutes) ? o.minutes : DEF_MIN, stake: o.stake || null }; } catch { /* fresh */ }
  return { table: null, types: [], minutes: DEF_MIN, stake: null };
}
export function savePrefs(p, store = globalThis.localStorage) { try { store.setItem(KEY, JSON.stringify(p)); } catch { /* memory only */ } }
