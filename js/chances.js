// Per-leak chances: how often each spot type came up for an unassisted exact/solved decision, and how often he got it
// right, live and in drills, bucketed by local day. Store pc-chances-v1 (the pc- prefix is included in "Back up my play").
//   {v:1, backfilled:bool, spots:{<where>:{days:{<YYYY-MM-DD>:{live:[chances,correct], drill:[chances,correct]}},
//                                          seq:{live|drill|all:{f:<first 20 results>, l:<last 100 results>}}}}}
// <where> is the where-part of a leak key (history.spotOf), so a spot's "too tight" and "too loose" leaks share one record.
// Correct = not a leak for that spot (the chosen action is in the solver mix at 15% or more, same rule as history.leakOf).
// No imports: history.js registers its spotOf/leakOf with setClassifier and calls recordLive/recordDrill from its own
// recording functions, so real play and injected decisions count the same.
export const KEY = 'pc-chances-v1';
export const CLUB_KEY = 'pc-chances-club-v1'; // ClubWPT chances: same shape, separate store, never read by the 6-max views
const keyOf = (mode) => (mode === 'clubwpt' ? CLUB_KEY : KEY);
export const WINDOW = 20;   // size of the "before" and "now" windows
const KEEP = 100;           // most recent results kept per spot for lastN

let classifier = null;      // { spotOf, leakOf }
export function setClassifier(spotOf, leakOf) { classifier = { spotOf, leakOf }; }

let store = null, clubStore = null;
const fresh = () => ({ v: 1, backfilled: false, spots: {} });
function load(mode) {
  const club = mode === 'clubwpt', K = keyOf(mode);
  if (club ? clubStore : store) return club ? clubStore : store;
  const keep = (o) => (club ? (clubStore = o) : (store = o));
  let raw = null;
  try { raw = localStorage.getItem(K); } catch { /* no storage */ }
  if (raw) {
    try { const o = JSON.parse(raw); if (o && o.v === 1 && o.spots && typeof o.spots === 'object') return keep(o); } catch { /* fall through */ }
    // unreadable: keep the raw text aside, never overwrite it silently
    try { localStorage.setItem(K + '-corrupt', raw); } catch { /* ignore */ }
  }
  return keep(fresh());
}
function save(mode) { try { localStorage.setItem(keyOf(mode), JSON.stringify(load(mode))); } catch { /* storage full: counts stay in memory */ } }
export function reset() { store = null; clubStore = null; }   // re-read from storage (tests, restore)
export const data = (mode) => load(mode);

export const dayOf = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function bump(st, where, source, ok, t, noSeq) {
  const sp = st.spots[where] || (st.spots[where] = { days: {}, seq: {} });
  const day = (sp.days[dayOf(t)] ||= {});
  const c = (day[source] ||= [0, 0]);
  c[0]++; if (ok) c[1]++;
  const bit = ok ? '1' : '0';
  for (const s of [source, 'all']) {
    const q = (sp.seq[s] ||= { f: '', l: '' });
    if (q.f.length < WINDOW) q.f += bit;
    q.l = (q.l + bit).slice(-KEEP);
  }
}

// a decision counts when it is unassisted and graded exact/solved; correct when it is not a leak for its spot
export function chanceOf(rec) {
  if (!classifier || !rec || rec.assisted || rec.estimate === true || !rec.mix || !rec.mix.length || !(rec.quality === 'exact' || rec.quality === 'solved')) return null;
  return { where: classifier.spotOf(rec), ok: !classifier.leakOf(rec) };
}
export function recordLive(decision, t = Date.now()) {
  const c = chanceOf(decision); if (!c) return false;
  const m = decision.mode === 'clubwpt' ? 'clubwpt' : '';
  bump(load(m), c.where, 'live', c.ok, t); save(m); return true;
}
// item.where (postflop drills) or item.type "preflop <pos> <sit>" (preflop drills)
export function recordDrill(item, correct, t = Date.now()) {
  let where = item && item.where;
  if (!where && item && typeof item.type === 'string' && item.type.startsWith('preflop ')) where = item.type.slice(8);
  if (!where) return false;
  bump(load(), where, 'drill', !!correct, t); save(); return true;
}

// One-time rebuild from stored hands (live decisions only; old drill answers kept no spot or day). Idempotent via the flag.
export function backfill(hands) {
  const st = load();
  if (st.backfilled) return false;
  for (const h of hands || []) for (const d of h.decisions || []) {
    const c = chanceOf(d);
    if (c) bump(st, c.where, 'live', c.ok, h.t);
  }
  st.backfilled = true; save();
  return true;
}

const sum = (sp, source) => {
  let n = 0, k = 0;
  for (const day of Object.values(sp.days)) for (const s of source === 'all' ? ['live', 'drill'] : [source]) if (day[s]) { n += day[s][0]; k += day[s][1]; }
  return { chances: n, correct: k };
};
const pctOf = (k, n) => (n ? k / n : null);
// accuracy over everything stored, or over the last N results: {chances, correct, pct (0..1 or null)}
export function accuracy(where, { source = 'all', lastN, mode } = {}) {
  const sp = load(mode).spots[where];
  if (!sp) return { chances: 0, correct: 0, pct: null };
  if (lastN > 0) {
    const l = (sp.seq[source] || { l: '' }).l.slice(-lastN), k = [...l].filter(c => c === '1').length;
    return { chances: l.length, correct: k, pct: pctOf(k, l.length) };
  }
  const t = sum(sp, source);
  return { ...t, pct: pctOf(t.correct, t.chances) };
}
// First window vs most recent window (WINDOW results each, shrunk to half the total when there are fewer than 2 x WINDOW)
export function beforeNow(where, { source = 'all', w = WINDOW, mode } = {}) {
  const sp = load(mode).spots[where], q = sp && sp.seq[source];
  const empty = { pct: null, n: 0 };
  if (!q) return { before: empty, now: empty };
  const total = sum(sp, source).chances, bn = Math.min(w, Math.floor(total / 2)), nn = Math.min(w, total - bn);
  const pc = (s) => ({ pct: pctOf([...s].filter(c => c === '1').length, s.length), n: s.length });
  return { before: bn ? pc(q.f.slice(0, bn)) : empty, now: nn ? pc(q.l.slice(-nn)) : empty };
}
export function summary(mode) {
  return Object.entries(load(mode).spots).map(([where, sp]) => {
    const live = sum(sp, 'live'), drill = sum(sp, 'drill'), all = sum(sp, 'all');
    return { where, live, drill, chances: all.chances, correct: all.correct, pct: pctOf(all.correct, all.chances) };
  }).sort((a, b) => b.chances - a.chances);
}
