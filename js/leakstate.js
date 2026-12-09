// Leak closed / reopened. A leak spot ("where", the spot part of a leak key) is CLOSED when, over its last N live unassisted
// chances (table play only; drills never count), it clears ONE of two paths (HEAL B-100 a) AND, where the record knows what a
// one-button player would have scored (ClubWPT postflop), it beats the best one-button policy on the same spots (HEAL B-230 gate):
//   path 'gain' (first window under 55% right): latest 20 >= 80%, a 15 point gain, and the 99% Wilson bounds of the two windows
//                apart (VAL-PT-007 style; a flat learner does not close);
//   path 'abs'  (first window 55% or more): 58 of the latest 60 right after the first window. Re-checked (HEAL): the decision's
//                "latest 20 >= 80% with Wilson lo >= 0.65" let a player who is only AT the bar (flat 80%) close in ~28% of runs;
//                58 of 60 closes 0.2% of flat-80% runs (30 seeds x 200, tools/run6-leakclosed-test.js budget 1%), while a
//                learner who goes 65% -> 95% closes in a median ~90 chances. Before HEAL a first window over ~50% could never
//                close (B-100);
//   'fine'      (first window already >= 80%): not a leak, nothing to close.
// B-103: "before" is the FIRST min(20, n) chances, anchored at the first chance (frozen once 20 exist); "now" is the latest 20
// chances after it, never overlapping. B-209: judge() returns the one bar and the distance to it (need = right answers out of
// 20 that close it, at = right now). A closed spot REOPENS when its last REOPEN_N live chances fall below REOPEN_BAR (B-136:
// recorded as a reopen event); to close again it needs REOPEN_FRESH new chances and the full criterion anew.
// Store pc-leakstate-v1 (picked up by "Back up my play"):
//   {v:1, spots:{<where>:{state:'open'|'closed', before:{pct,n}, now:{pct,n}, at:<ms>, total:<live count at last change>, shown:bool}}}
// Sequences: '1'/'0' per chance (6-max, chances.js), or one letter 'a'..'p' per chance (ClubWPT, club-post.js): code = letter - 'a',
// bit 0 = he was right, bits 1..3 = the fold / call / bet one-button policies were right on that spot (club-post-leaks policiesOf).
import { accuracy, data } from './chances.js';
import { wilson, MIN_GAIN } from './noise.js';

export const KEY = 'pc-leakstate-v1';
export const N = 20;            // live chances in each window; also the minimum before anything can close (needs 2N in total)
export const BAR = 0.8;         // accuracy over the last N live chances
export const REOPEN_N = 15;
export const REOPEN_BAR = 0.65;
export const Z = 2.58;          // Wilson bound (99%) for the close claim
export const REOPEN_FRESH = 10; // new live chances after a reopen before it may close again
export const ABS_FIRST = 0.55;  // first window at or above this: the absolute path
export const ABS_N = 60, ABS_K = 58; // absolute path: right answers over the latest 40 after the first window
export const FINE_FIRST = 0.8;  // first window at or above this: "not a leak"
export const BASE_MARGIN = 0.1; // must beat the best one-button policy by 10 points on the same spots
export const EARLY_MIN = 10;    // each window needs this many chances before before -> now is shown
export const RETAIN_DAYS = 7, RETAIN_N = 5; // B-136: a retention check about a week after a close, over the next 5 chances

const dec = (c) => (c === '1' || c === '0') ? { r: +c, p: null } : (() => { const x = c.charCodeAt(0) - 97; return { r: x & 1, p: [(x >> 1) & 1, (x >> 2) & 1, (x >> 3) & 1] }; })();
export const decode = (s) => [...String(s || '')].map(dec);
export const encode = (right, pol) => (pol ? String.fromCharCode(97 + ((right ? 1 : 0) | (pol.fold ? 2 : 0) | (pol.call ? 4 : 0) | (pol.bet ? 8 : 0))) : (right ? '1' : '0'));
export const POL_NAMES = ['fold', 'call', 'bet'];
const winOf = (xs) => { const k = xs.filter(x => x.r).length, n = xs.length; return { k, n, pct: n ? Math.round(100 * k / n) : null }; };
// windows of one sequence: before = first min(N, n), now = the latest N after before (non-overlapping)
export function windows(seq, n = null) {
  const xs = decode(seq), bn = Math.min(N, xs.length);
  const before = winOf(xs.slice(0, bn)), now = winOf(xs.slice(bn).slice(-N));
  return { before, now, n: n ?? xs.length, early: before.n < EARLY_MIN || now.n < EARLY_MIN, xs };
}
// the best one-button policy on a set of decoded spots: {policy, k, n, pct} or null when any spot lacks policy bits
export function baseline(xs) {
  if (!xs.length || xs.some(x => !x.p)) return null;
  const ks = POL_NAMES.map((_, i) => xs.filter(x => x.p[i]).length);
  const i = ks.indexOf(Math.max(...ks));
  return { policy: POL_NAMES[i], k: ks[i], n: xs.length, pct: Math.round(100 * ks[i] / xs.length) };
}
const passGain = (k, before) => k / N >= BAR && (k / N - before.k / before.n) >= MIN_GAIN && wilson(k, N, Z).lo > wilson(before.k, before.n, Z).hi;
const passAbs = (k) => k >= ABS_K;
// the bar for a first window: path + the right answers out of N that close it (null = none can)
export function barOf(before) {
  if (!before || before.n < N) return { path: null, need: null };
  const b = before.k / before.n;
  if (b >= FINE_FIRST) return { path: 'fine', need: null };
  const path = b < ABS_FIRST ? 'gain' : 'abs';
  if (path === 'abs') return { path, need: ABS_K, of: ABS_N };
  for (let k = 0; k <= N; k++) if (passGain(k, before)) return { path, need: k, of: N };
  return { path, need: null, of: N };
}
// pure. seq = this spot's sequence oldest->newest (live only). prev = stored spot record or undefined. total = all live chances.
// fam = sequences of the other halves of the same decision type (light-call <-> over-fold): the one-button gate is judged on the
// latest window of this spot plus their latest windows, so a constant player who is "right" on one half fails on the other.
export function judge(seq, prev, total = String(seq || '').length, fam = []) {
  const st = prev && prev.state;
  const w = windows(seq, total), now = w.now, nowR = winOf(w.xs.slice(-REOPEN_N)), now40 = winOf(w.xs.slice(w.before.n).slice(-ABS_N)) /* the absolute path's window (60) */;
  const bar = barOf(w.before);
  const gateXs = [...w.xs.slice(w.before.n).slice(-N), ...fam.flatMap(f => { const v = windows(f); return v.xs.slice(v.before.n).slice(-N); })];
  const base = baseline(gateXs), gk = winOf(gateXs);
  const gate = base ? { ok: gk.n > 0 && gk.k / gk.n - base.k / base.n >= BASE_MARGIN, you: gk, base } : { ok: true, you: gk, base: null };
  const info = { before: w.before, now, now40, bar, gate, early: w.early };
  if (st === 'closed') {
    if (nowR.n >= REOPEN_N && nowR.k / nowR.n < REOPEN_BAR) return { state: 'open', reopened: true, ...info };
    return { state: 'closed', ...info };
  }
  if (total < 2 * N || now.n < N) return { state: 'open', ...info };
  if (bar.path === 'fine') { // "not a leak" only when the first windows also beat pressing one button (a constant folder is not "fine" at light-call)
    const bx = [...w.xs.slice(0, w.before.n), ...fam.flatMap(f => { const v = windows(f); return v.xs.slice(0, v.before.n); })], bb = baseline(bx), bk = winOf(bx);
    if (!bb || bk.k / bk.n - bb.k / bb.n >= BASE_MARGIN) return { state: 'fine', ...info };
    info.bar = { path: 'abs', need: ABS_K, of: ABS_N }; // high but no better than one button: it must prove itself on the absolute path
  }
  if (prev && prev.reopenedAt != null && total - prev.reopenedAt < REOPEN_FRESH) return { state: 'open', ...info };
  const pass = info.bar.path === 'gain' ? passGain(now.k, w.before) : now40.n >= ABS_N && passAbs(now40.k);
  if (pass && gate.ok) return { state: 'closed', closed: true, path: info.bar.path, ...info, before: { pct: w.before.pct, n: w.before.n, k: w.before.k }, now: { pct: now.pct, n: now.n, k: now.k } };
  return { state: 'open', blocked: pass && !gate.ok ? 'baseline' : null, ...info };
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
    const reopens = (prev && prev.reopens) || [];
    if (j.closed) { st.spots[where] = { state: 'closed', before: j.before, now: j.now, at: Date.now(), total, shown: false, path: j.path, reopens, retainDue: Date.now() + RETAIN_DAYS * 864e5 }; out.push(where); dirty = true; }
    else if (j.reopened) { st.spots[where] = { state: 'open', at: Date.now(), total, reopenedAt: total, shown: true, reopens: [...reopens, { at: Date.now(), total, closedAt: prev.at }].slice(-10), reopenSeen: false }; dirty = true; }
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

// B-209: the one finish line in words + numbers: "closes at 80% right over your latest 20 (16 of 20); you are at 12 of 20"
// the three one-button players in his words: each checks when it can (B-230)
export const POL_WORDS = { fold: 'check or fold', call: 'check or call', bet: 'bet or raise' };
export const polWord = (p) => POL_WORDS[p] || p;
export function barText(c) {
  if (!c || !c.n) return { text: 'No spot graded vs this table yet.', need: null, at: null, of: N };
  if (c.state === 'closed') return { text: 'Closed.', need: null, at: c.now.k, of: c.now.n };
  if (c.state === 'fine') return { text: `Not a leak: you played ${c.before.pct}% of your first ${c.before.n} right.`, need: null, at: null, of: N };
  const abs = c.bar && c.bar.path === 'abs', of = abs ? ABS_N : N, need = c.bar && c.bar.need != null ? c.bar.need : abs ? ABS_K : 16;
  const firstLeft = Math.max(0, N - c.before.n), win = abs ? (c.now40 || c.now) : c.now;
  const at = firstLeft ? `you have ${c.before.n} of your first ${N} spots; the latest ${of} count after them` : `you are at ${win.k} of ${win.n}${win.n < of ? ` (${of - win.n} more spots to fill it)` : ''}`;
  // the one-button gate (B-230), its numbers once: on the light-call / over-fold pair it covers every flop and turn bet he faced
  const g = c.gate, base = g && g.base ? ` and beat pressing one button${c.fam ? ' on all flop and turn bets' : ''} (lately you ${g.you.k} of ${g.you.n}, always ${polWord(g.base.policy)} ${g.base.k} of ${g.base.n})` : '';
  return { text: `Closes at ${need} of ${of} right over your latest ${of}${base}; ${at}.`, need, at: firstLeft ? null : win.k, of, base: c.gate && c.gate.base };
}
