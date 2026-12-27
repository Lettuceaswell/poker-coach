// GD-54 (2026-12-27): THREE states. open -> strong -> closed. Passing the rule below ("CLOSED when ...", written before this) now only
// makes a leak STRONG: he plays it right today. CLOSED is earned later, on LATER_N spots of that kind met LATER_DAYS or more after it
// turned strong (table hands, the weekly test, Today spots he has not seen for a week): laterVerdict() below. The same check keeps
// running on a closed leak, and one that costs him more than the bar goes back to open. Leaks closed before this stay closed.
// Leak closed / reopened. A leak spot ("where", the spot part of a leak key) is CLOSED when, over its last N live unassisted
// chances (table play only; drills never count), it clears ONE of two paths (HEAL B-100 a) AND, where the record knows what a
// one-button player would have scored (ClubWPT postflop), it beats the best one-button policy on the same spots (HEAL B-230 gate):
//   path 'gain' (first window under 55% right): from 35 chances after the first window, the close statistic below plus a
//                15 point gain and the 95% Wilson bounds of the two windows apart (VAL-PT-007 style; a flat learner does not close);
//   path 'abs'  (first window 55% or more): over his latest ABS_MIN..ABS_MAX chances after the first window (all of them until
//                there are 100, then the latest 100), at least 82% right AND the 95% Wilson lower bound at least 0.71. Picked
//                against the overseer's operating targets by seeded simulation (tools/heal/constant-policy-test.js, 10000 runs
//                each, chances counted after the first window, checked after every chance): true 85% closes within 60 chances
//                in ~79-81% of runs, true 80% within 80 in ~53%, true 70% within 100 in ~5%, one-button players never (the
//                gate). "85% in >= 80%" and "70% in < 5%" together sit on the information limit for any rule checked after
//                every chance (sliding windows, growing Wilson windows, SPRT, CUSUM and block checks were searched); a sliding
//                20/30-chance window fires on a 70% player 25-40% of the time, a window that grows to 100 does not. Before HEAL a first window over ~50% could never close
//                (B-100); the first HEAL pick, 58 of 60, overcorrected (a steady 85% player almost never closed);
//   fast route  (either path): 37 of his latest 40 after the first window, so a learner's old misses in the long window do not
//                hold him back;
//   'fine'      (first window already >= 80%): not a leak, nothing to close.
// B-103: "before" is the FIRST min(20, n) chances, anchored at the first chance (frozen once 20 exist); "now" is the latest 20
// chances after it, never overlapping. B-209: judge() returns the one bar and the distance to it (need = right answers out of
// his latest `of` that close it, at = right now); barText() turns it into the one bar object every screen shows. A closed spot REOPENS when its last REOPEN_N live chances fall below REOPEN_BAR (B-136:
// recorded as a reopen event); to close again it needs REOPEN_FRESH new chances and the full criterion anew.
// Store pc-leakstate-v1 (picked up by "Back up my play"):
//   {v:1, spots:{<where>:{state:'open'|'strong'|'closed', before:{pct,n}, now:{pct,n}, at:<ms>, total:<live count at last change>, shown:bool}}}
// Sequences: '1'/'0' per chance (6-max, chances.js), or one letter 'a'..'p' per chance (ClubWPT, club-post.js): code = letter - 'a',
// bit 0 = he was right, bits 1..3 = the fold / call / bet one-button policies were right on that spot (club-post-leaks policiesOf).
import { accuracy, data, dayOf } from './chances.js';
import { wilson, MIN_GAIN } from './noise.js';

export const KEY = 'pc-leakstate-v1';
export const N = 20;            // live chances in each window; also the minimum before anything can close (needs 2N in total)
export const BAR = 0.8;         // accuracy over the last N live chances
export const REOPEN_N = 15;
export const REOPEN_BAR = 0.65;
export const Z = 2.58;          // Wilson bound (99%) for the close claim
export const REOPEN_FRESH = 10; // new live chances after a reopen before it may close again
export const ABS_FIRST = 0.55;  // first window at or above this: the absolute path
export const ABS_MIN = 40, ABS_MAX = 100, ABS_PCT = 0.82, ABS_Z = 1.96, ABS_LO = 0.71; // absolute path (see the header)
export const FINE_FIRST = 0.8;  // first window at or above this: "not a leak"
export const BASE_MARGIN = 0.1; // must beat the best one-button policy by 10 points on the same spots
export const EARLY_MIN = 10;    // each window needs this many chances before before -> now is shown
// ---- the later check (GD-54) ----
export const LATER_DAYS = 7;    // a week of forgetting and other spots in between: same-day play can't show that it stuck (Cepeda et al. 2008)
export const LATER_N = 5;       // spots per check
export const LATER_MISSES = 2;  // one miss is not a pattern: a steady 85% player misses one of five 39% of the time
export const LATER_BB = 2.5;    // the bar: BB lost per spot, over the check. The same number as exam 3 ("2.5 BB or less per decision")
export const newCheck = (at) => ({ due: at + LATER_DAYS * 864e5, log: [] });
export const tallyOf = (log) => ({ n: log.length, k: log.filter(x => x.ok).length, bb: +log.reduce((a, x) => a + (x.bb || 0), 0).toFixed(1) });
// c = {n, k, bb}; bb null = no BB price known (the 6-max record). null: not finished | 'pass': it stuck | 'back': it cost him again |
// 'again': in between, so nothing changes and a new check starts
export function laterVerdict({ n, k, bb = null }) {
  if (n < LATER_N) return null;
  const miss = n - k, over = bb == null ? miss > n / 2 : bb / n > LATER_BB;
  return miss >= LATER_MISSES && over ? 'back' : miss < LATER_MISSES && !(bb != null && over) ? 'pass' : 'again';
}
const dateOf = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
// one line for a strong leak: what closes it, and how far he is
export function strongText(check, now = Date.now()) {
  const { n, k } = tallyOf((check && check.log) || []), need = LATER_N - LATER_MISSES + 1;
  if (!check || now < check.due) return `Strong now. Does it stick? ${LATER_N} more spots like this${check ? ` from ${dateOf(check.due)}` : ''} will tell: ${need} right with no big miss closes it.`;
  return `Strong now. Does it stick? ${n ? `${k} right so far, ${LATER_N - n} to go` : `${LATER_N} more spots like this will tell`}: ${need} right with no big miss closes it.`;
}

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
export const GAIN_MIN = 35;
// the fast route (either path): 37 of his latest 40 right. A learner whose old misses still sit in the long window closes on
// what he plays now; a 70% player reaches 37 of 40 almost never (adds < 0.1 pt to the false-close rate in the simulation).
export const FAST_N = 40, FAST_K = 37;     // gain path: chances after the first window before it can close
// ONE close statistic for both paths, over all his chances after the first window (the latest ABS_MAX once there are more):
// at least ABS_PCT right and the 95% Wilson lower bound at least ABS_LO. The gain path (weak first window) may close from
// GAIN_MIN chances, and only when the gain is real (15 points, 95% Wilson bounds of the two windows apart); the absolute path
// from ABS_MIN.
const sure = (k, n) => n > 0 && k / n >= ABS_PCT && wilson(k, n, ABS_Z).lo >= ABS_LO;
export const passAbs = (k, n) => n >= ABS_MIN && sure(k, n);
export const passGain = (k, n, before) => n >= GAIN_MIN && sure(k, n) && (k / n - before.k / before.n) >= MIN_GAIN && wilson(k, n, ABS_Z).lo > wilson(before.k, before.n, ABS_Z).hi;
// right answers out of his latest `of` that close it on this path (of = the window he is filling: at least the path minimum)
export function needOf(path, n, before) {
  const min = path === 'gain' ? GAIN_MIN : ABS_MIN, of = Math.min(ABS_MAX, Math.max(min, n));
  for (let k = 0; k <= of; k++) if (path === 'gain' ? passGain(k, of, before) : passAbs(k, of)) return { need: k, of };
  return { need: null, of };
}
export const absNeed = (n) => needOf('abs', n);
// the path for a first window (null until it has N chances)
export function barOf(before, n = 0) {
  if (!before || before.n < N) return { path: null, need: null };
  const b = before.k / before.n;
  if (b >= FINE_FIRST) return { path: 'fine', need: null };
  const path = b < ABS_FIRST ? 'gain' : 'abs';
  return { path, ...needOf(path, n, before) };
}
// pure. seq = this spot's sequence oldest->newest (live only). prev = stored spot record or undefined. total = all live chances.
// fam = sequences of the other halves of the same decision type (light-call <-> over-fold): the close statistic, the fast route
// and the one-button gate are all judged on ONE family window (this spot's latest plus theirs, see below), so a constant player
// who is "right" on one half fails on the other, and the bar on home shows exactly the numbers the close uses.
export function judge(seq, prev, total = String(seq || '').length, fam = []) {
  const st = prev && prev.state;
  const w = windows(seq, total), now = w.now, nowR = winOf(w.xs.slice(-REOPEN_N));
  // HEAL W2-CLIMB: ONE family window for the bar, the close and the one-button gate. Each half of the decision (light-call +
  // over-fold = every flop/turn bet he faced) gives its latest chances after its own first window, the halves sharing ABS_MAX
  // (and FAST_N for the fast route) evenly; a one-sided half alone can no longer show "one button: 8 of 8". A leak with no
  // family (or whose other half has no chances yet) is exactly the old single-sequence rule.
  const halves = [w, ...fam.map(f => windows(f))].filter((v, i) => i === 0 || v.xs.length > v.before.n), H = halves.length;
  const famX = halves.flatMap(v => v.xs.slice(v.before.n).slice(-Math.floor(ABS_MAX / H)));
  const fastX = halves.flatMap(v => v.xs.slice(v.before.n).slice(-Math.floor(FAST_N / H)));
  const fb = H > 1 ? winOf(halves.flatMap(v => v.xs.slice(0, v.before.n))) : w.before; // the family's first windows (path choice)
  const now40 = { ...winOf(famX), base: baseline(famX) }; // the bar's window = the close window = the gate window
  const bar = barOf(fb, now40.n);
  const base = now40.base, gk = { k: now40.k, n: now40.n, pct: now40.pct };
  const gate = base ? { ok: gk.n > 0 && gk.k / gk.n - base.k / base.n >= BASE_MARGIN, you: gk, base } : { ok: true, you: gk, base: null };
  const fast = winOf(fastX); // the fast route: 37 of the family's latest 40 after the first windows
  const info = { before: w.before, now, now40, fast, bar, gate, early: w.early };
  if (st === 'closed' || st === 'strong') { // `closed: true` below = the rule is passed: the caller stores 'strong' (GD-54)
    if (nowR.n >= REOPEN_N && nowR.k / nowR.n < REOPEN_BAR) return { state: 'open', reopened: true, ...info };
    return { state: st, ...info };
  }
  if (total < 2 * N || now.n < N) return { state: 'open', ...info };
  if (bar.path === 'fine') { // "not a leak" only when the first windows also beat pressing one button (a constant folder is not "fine" at light-call)
    const bx = halves.flatMap(v => v.xs.slice(0, v.before.n)), bb = baseline(bx), bk = winOf(bx);
    if (!bb || bk.k / bk.n - bb.k / bb.n >= BASE_MARGIN) return { state: 'fine', ...info };
    info.bar = { path: 'abs', ...absNeed(now40.n) }; // high but no better than one button: it must prove itself on the absolute path
  }
  if (prev && prev.reopenedAt != null && total - prev.reopenedAt < REOPEN_FRESH) return { state: 'open', ...info };
  const fastOk = fast.n >= FAST_N && fast.k >= FAST_K;
  const pass = fastOk || (info.bar.path === 'gain' ? passGain(now40.k, now40.n, fb) : passAbs(now40.k, now40.n));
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

// his table answers on a spot from a local day on: {n, k}
function liveSince(where, day) { const ds = (data().spots[where] || {}).days || {}; let n = 0, k = 0; for (const d in ds) if (d >= day && ds[d].live) { n += ds[d].live[0]; k += ds[d].live[1]; } return { n, k }; }

// Re-judge every spot that has a recorded leak. Returns the spots that turned strong on this call.
export function evaluate(leaks) {
  const st = load(), out = [];
  const wheres = new Set(Object.keys(st.spots));
  for (const k of Object.keys(leaks || {})) wheres.add(k.split('|')[0]);
  let dirty = false;
  for (const where of wheres) {
    const live = liveSeq(where), prev = st.spots[where];
    const total = accuracy(where, { source: 'live' }).chances;
    const j = judge(live, prev, total);
    const reopens = (prev && prev.reopens) || [], was = prev && prev.state, t = Date.now();
    const back = () => { st.spots[where] = { state: 'open', at: t, total, reopenedAt: total, shown: true, reopens: was === 'closed' ? [...reopens, { at: t, total, closedAt: prev.at }].slice(-10) : reopens, ...(was === 'closed' ? { back: true, reopenSeen: false } : {}) }; dirty = true; };
    if (j.closed) { st.spots[where] = { state: 'strong', before: j.before, now: j.now, at: t, total, path: j.path, reopens, checkFrom: dayOf(t + LATER_DAYS * 864e5) }; out.push(where); dirty = true; }
    else if (j.reopened) back();
    else if (was === 'strong' || was === 'closed') { // the later check, read from the per-day table counts (no BB there)
      const S = st.spots[where]; if (!S.checkFrom) { S.checkFrom = dayOf((S.at || t) + LATER_DAYS * 864e5); dirty = true; }
      const c = liveSince(where, S.checkFrom), v = laterVerdict(c);
      if (v === 'back') back();
      else if (v) { if (v === 'pass' && was === 'strong') Object.assign(S, { state: 'closed', at: t, total, shown: false, now: j.now }); S.checkFrom = dayOf(t + LATER_DAYS * 864e5); dirty = true; }
    }
  }
  if (dirty) save();
  return out;
}
export const isClosed = (where) => (load().spots[where] || {}).state === 'closed';
export const isResting = (where) => ['closed', 'strong'].includes((load().spots[where] || {}).state); // not on the "fix this" lists
export const strongList = () => Object.entries(load().spots).filter(([, s]) => s.state === 'strong').map(([where, s]) => { const { n, k } = liveSince(where, s.checkFrom); return { where, ...s, text: strongText({ due: new Date(s.checkFrom + 'T00:00').getTime(), log: Array.from({ length: Math.min(n, LATER_N - 1) }, (_, i) => ({ ok: i < k })) }) }; });
export const isBack = (where) => { const s = load().spots[where] || {}; return s.state === 'open' && !!s.back; };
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
// B-209: ONE bar object per leak, the same on every screen (home card, Progress rows, Leaks): club-post chances(id).bar is this.
// {path, need, of, at, left, base, you, fam, text}: need right answers out of his latest `of`; at = where he is; left = spots
// still to fill the window; base / you = the one-button gate's numbers. A bar that already has text is returned as is.
export function barText(c) {
  if (c && c.bar && c.bar.text != null) return c.bar;
  if (!c || !c.n) return { text: 'No spot graded vs this table yet.', need: null, at: null, of: N, path: null };
  if (c.state === 'closed') return { text: 'Closed.', need: null, at: c.now.k, of: c.now.n, path: 'closed' };
  if (c.state === 'strong') return { text: strongText(c.check), need: null, at: c.now.k, of: c.now.n, path: 'strong' };
  if (c.state === 'fine') return { text: `Not a leak: you played ${c.before.pct}% of your first ${c.before.n} right.`, need: null, at: null, of: N, path: 'fine' };
  if (c.wait > 0) return { text: `Play ${c.wait} more spot${c.wait === 1 ? '' : 's'} like this well and it can count as strong again.`, need: null, at: null, of: N, path: 'wait' };
  const path = c.bar && c.bar.path, abs = path === 'abs', firstLeft = Math.max(0, N - c.before.n);
  const win = c.now40 || c.now, of = c.bar && c.bar.of ? c.bar.of : Math.min(ABS_MAX, Math.max(abs ? ABS_MIN : GAIN_MIN, win.n));
  const need = c.bar && c.bar.need !== undefined ? c.bar.need : null;
  const left = firstLeft ? null : Math.max(0, of - win.n);
  const at = firstLeft ? `you have ${c.before.n} of your first ${N} spots; the latest spots count after them` : `you are at ${win.k} of ${win.n}${left ? ` (${left} more spots to fill it)` : ''}`;
  // the one-button gate (B-230), shown on the bar's own window (HEAL W2-CLIMB: one window, one set of numbers; the close itself
  // still judges the gate on judge()'s gate window, which adds the other half of the family)
  const wb = win.base, g = c.gate, gated = !!(g && g.base);
  const oneLine = wb && !firstLeft ? ` (tapping one button: ${wb.k})` : '';
  const line1 = firstLeft ? `${c.before.n} of your first ${N} spots played: the count starts after them` : `Right lately: ${win.k} of ${win.n}${oneLine}`;
  const line2 = `Strong at about ${need == null ? `${FAST_K} of ${FAST_N}` : `${need} of ${of}`}${gated ? ', and beating one button' : ''}`;
  const base = gated ? ` and beat pressing one button${c.fam ? ' on all flop and turn bets' : ''}${wb && !firstLeft ? ` (always ${polWord(wb.policy)}: ${wb.k} of the same ${win.n})` : ''}` : '';
  const orFast = of > FAST_N ? ` (or ${FAST_K} of your latest ${FAST_N})` : '';
  const target = need == null ? `Strong at ${FAST_K} of your latest ${FAST_N} right` : `Strong at ${need} of your latest ${of} right${orFast}`;
  return { path, need, of, at: firstLeft ? null : win.k, win: firstLeft ? null : { k: win.k, n: win.n }, one: wb && !firstLeft ? wb.k : null, left, base: g && g.base, you: g && g.you, fam: !!c.fam, line1, line2, text: `${target}${base}; ${at}.` };
}
