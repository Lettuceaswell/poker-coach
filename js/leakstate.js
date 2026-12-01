// Leak closed / reopened. A leak spot ("where", the spot part of a leak key) is CLOSED when, over its last N live
// unassisted chances (table play only; drills never count), accuracy is at or above the bar AND the gain over its
// "before" window (its first N live chances) clears the Wilson noise guard (noise.js wilson at z=2.58, plus a 15 point gain; VAL-PT-007 style). A closed spot
// REOPENS (silently) when its last REOPEN_N live chances fall below REOPEN_BAR; to close again it needs REOPEN_FRESH
// new live chances and the full close criterion anew. Store pc-leakstate-v1 (picked up by "Back up my play").
//   {v:1, spots:{<where>:{state:'open'|'closed', before:{pct,n}, now:{pct,n}, at:<ms>, total:<live count at last change>, shown:bool}}}
// Why these numbers: N=20 per window matches chances.WINDOW and the gauge's 20 chances/leak; the three guards together (80% bar, 15 point gain, non-overlapping 99% Wilson bounds) mean a stagnant or flat learner does not close. Reopen bar 65% over 15 is
// deliberately below the 80% close bar (hysteresis) so ordinary variance around 80% does not flip the state.
import { accuracy, data } from './chances.js';
import { wilson, MIN_GAIN } from './noise.js';

export const KEY = 'pc-leakstate-v1';
export const N = 20;            // live chances in each window; also the minimum before anything can close (needs 2N in total)
export const BAR = 0.8;         // accuracy over the last N live chances
export const REOPEN_N = 15;
export const REOPEN_BAR = 0.65;
export const Z = 2.58;          // Wilson bound (99%) for the close claim; the 80% bar and a 15 point gain are the other two guards
export const REOPEN_FRESH = 10; // new live chances after a reopen before it may close again

// pure: results strings are '1'/'0' oldest->newest, live only. prev = stored spot record or undefined.
export function judge(live, prev, total = live.length) {
  const st = prev && prev.state;
  const win = (s) => ({ k: [...s].filter(c => c === '1').length, n: s.length });
  const now = win(live.slice(-N)), nowR = win(live.slice(-REOPEN_N));
  if (st === 'closed') {
    if (nowR.n >= REOPEN_N && nowR.k / nowR.n < REOPEN_BAR) return { state: 'open', reopened: true };
    return { state: 'closed' };
  }
  if (total < 2 * N) return { state: 'open' };
  if (prev && prev.reopenedAt != null && total - prev.reopenedAt < REOPEN_FRESH) return { state: 'open' };
  const before = win(live.slice(0, N));
  if (now.k / now.n >= BAR && (now.k / now.n - before.k / before.n >= MIN_GAIN && wilson(now.k, now.n, Z).lo > wilson(before.k, before.n, Z).hi)) {
    const p = (w) => Math.round(100 * w.k / w.n);
    return { state: 'closed', closed: true, before: { pct: p(before), n: before.n }, now: { pct: p(now), n: now.n } };
  }
  return { state: 'open' };
}

let store = null;
function load() {
  if (store) return store;
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1 && o.spots) return (store = o); } catch { /* fresh */ }
  return (store = { v: 1, spots: {} });
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(load())); } catch { /* memory only */ } }
export function reset() { store = null; }
export const spots = () => load().spots;

// Live results for a spot, oldest->newest. chances.js keeps the first 20 ("f") and the last 100 ("l"); with fewer than
// 120 results the two overlap/cover everything, so rebuild the full order when total <= 100, else use f + l.
function liveSeq(where) {
  const sp = data().spots[where], q = sp && sp.seq.live;
  if (!q) return '';
  const total = accuracy(where, { source: 'live' }).chances;
  return total <= q.l.length ? q.l : q.f + q.l;
}

// Re-judge every spot that has a recorded leak. Returns the spots that closed on this call.
export function evaluate(leaks) {
  const st = load(), out = [];
  const wheres = new Set(Object.keys(st.spots));
  for (const k of Object.keys(leaks || {})) wheres.add(k.split('|')[0]);
  let dirty = false;
  for (const where of wheres) {
    const live = liveSeq(where), prev = st.spots[where];
    const total = accuracy(where, { source: 'live' }).chances;
    const j = judge(live, prev, total);
    if (j.closed) { st.spots[where] = { state: 'closed', before: j.before, now: j.now, at: Date.now(), total, shown: false }; out.push(where); dirty = true; }
    else if (j.reopened) { st.spots[where] = { state: 'open', at: Date.now(), total, reopenedAt: total, shown: true }; dirty = true; }
  }
  if (dirty) save();
  return out;
}
export const isClosed = (where) => (load().spots[where] || {}).state === 'closed';
export const whereOf = (leakKey) => String(leakKey).split('|')[0];
// closed spots whose moment has not been shown yet
export function pendingClosed() {
  return Object.entries(load().spots).filter(([, s]) => s.state === 'closed' && !s.shown).map(([where, s]) => ({ where, ...s }));
}
export function markShown(where) { const s = load().spots[where]; if (s) { s.shown = true; save(); } }
export const closedList = () => Object.entries(load().spots).filter(([, s]) => s.state === 'closed').map(([where, s]) => ({ where, ...s }));

export function momentHTML(c, leakLabel, leakKey) {
  return `<div class="leak-closed" data-earned="leak-closed" data-leak="${leakKey}" data-acc-before="${c.before.pct}" data-acc-now="${c.now.pct}">
    <div class="lc-k">Leak closed</div><div class="lc-t">${leakLabel}</div>
    <div class="lc-n"><span>${c.before.pct}%</span> <i>to</i> <b>${c.now.pct}%</b></div>
    <p class="lc-s">Right ${c.before.pct} percent of the time in your first ${c.before.n} table hands here, ${c.now.pct} percent over your last ${c.now.n}. Played without coach help.</p>
    <button class="btn primary wide" data-dismiss>Keep going</button></div>`;
}
