// The why tag on a leak (gauge v12-why, SPEC "The why tag"; research/leak-library-2026-12-15.md 3a). Two kinds for an open leak, from what the app already keeps:
//   unknown ("doesn't know it"): not right in drills and not right at the table.
//   knows   ("knows it, loses it at the table"): right in drills (80%+) and clearly worse at the table; then, optionally, WHEN: after a big loss
//           (tilt), late in a sitting (fade) or on his quickest third of decisions (fast).
// The kind needs a real gap (the leak-closed rule: 15 points and 95% Wilson intervals apart). A when is judged on HIS OWN baseline with spot
// difficulty controlled (Anderson, Kleinberg & Mullainathan 2016): each decision's chance of being right comes from its spot rating
// (js/rating.js expect; ratings as data/spot-ratings.json, method tools/rate-spots.js) at the one rating that reproduces his accuracy outside
// the condition. The tilt, fade and fast reads are speculative (thin evidence). Nothing about an old hand is guessed: a hand or decision
// without sit / ms is unknown to the when reads. Pure but for whyFor (reads the drill store).
import { wilson, MIN_GAIN } from './noise.js';
import { expect } from './rating.js';
import { gradeOptions } from './br-view.js';
import { isMistake } from './club-post-leaks.js';
import { counts } from './club-post.js';
import { drillChances } from './club-post-drills.js';
export { whyText } from './why-text.js';

export const C = { DRILL_MIN: 12, TABLE_MIN: 20, KNOW: 0.8, GAP: MIN_GAIN, Z: 1.96, COND_MIN: 20, BASE_MIN: 40, EVENTS_MIN: 3, BIG_LOSS_BB: 50, WINDOW: 12, LATE_MIN: 90, FAST_SHARE: 1 / 3 };

// ---- spot difficulty of a stored decision ----
// tools/rate-spots.js rates a drill spot by how often four beginner habits would be right on it (pHabit), then reads a rating off that.
// A stored decision keeps the same options (rec.br.opts), pick, hand class and pot, so the same pHabit gives it the same rating. The nine
// points are read off data/spot-ratings.json (habit -> r, rd); other values interpolate. null when the options were not stored.
const HABIT_R = [[0, 1800, 100], [0.15, 1655, 92], [0.3, 1520, 90], [0.35, 1480, 90], [0.5, 1345, 92], [0.65, 1200, 100], [0.7, 1145, 104], [0.85, 925, 133], [1, 800, 159]];
function rateAt(p) {
  for (let i = 1; i < HABIT_R.length; i++) {
    const a = HABIT_R[i - 1], b = HABIT_R[i];
    if (p <= b[0]) { const f = (p - a[0]) / (b[0] - a[0]); return { r: Math.round(a[1] + f * (b[1] - a[1])), rd: Math.round(a[2] + f * (b[2] - a[2])) }; }
  }
  return { r: HABIT_R.at(-1)[1], rd: HABIT_R.at(-1)[2] };
}
export function liveRating(rec) {
  const b = rec && rec.br, opts = b && b.opts;
  if (!opts || opts.length < 2 || !b.pick) return null;
  const pk = opts.find(o => o.k === b.pick); if (!pk) return null;
  const ks = opts.map(o => o.k), facing = ks.includes('fold');
  const agg = ks.filter(k => /^(bet|raise)/.test(k)).sort((x, y) => parseFloat(x.split(':')[1]) - parseFloat(y.split(':')[1]));
  const mid = agg[Math.floor((agg.length - 1) / 2)] || null, small = agg[0] || null, pass = facing ? 'fold' : 'check', call = facing ? 'call' : 'check';
  const hc = rec.hclass, rule = hc === 'monster' || hc === 'strong' ? (mid || call) : hc === 'medium' ? call : pass;
  const habits = [[rule, 0.35], [pass, 0.35], [call, 0.15], [small || call, 0.15]].filter(([k]) => ks.includes(k));
  const wsum = habits.reduce((a, [, w]) => a + w, 0); if (!wsum) return null;
  const as = (o) => ({ key: o.k, bb: o.bb, lo: o.lo, hi: o.hi }), pot = rec.pot ?? b.pot;
  const right = (k) => k === b.pick || !gradeOptions(as(pk), as(opts.find(o => o.k === k)), pot).mistake;
  return rateAt(habits.reduce((a, [k, w]) => a + (right(k) ? w : 0), 0) / wsum);
}

// ---- the rows: one per counted table decision of one leak, oldest first ----
// {ok, ms, late, after, rating}: ms / late / after are null when the hand or decision predates the fields (unknown, never guessed).
// late: at least LATE_MIN minutes into its sitting. after: 0 (not near a big loss), or the hand number of the big loss (a loss of
// BIG_LOSS_BB or more) within the WINDOW hands before it, in the same sitting.
export function rowsOf(hands, id) {
  const rows = []; let sit = null, idx = 0, big = null;
  for (const h of hands || []) {
    const known = typeof h.sit === 'number';
    if (!known) { sit = null; big = null; }
    else if (h.sit !== sit) { sit = h.sit; idx = 0; big = null; } else idx++;
    for (const d of h.decisions || []) {
      if (d.postLeak !== id || !d.cp || !counts(d)) continue;
      rows.push({ ok: !isMistake(d), ms: typeof d.ms === 'number' ? d.ms : null, late: known ? (h.t - h.sit) / 6e4 >= C.LATE_MIN : null, after: known ? (big && idx - big.idx <= C.WINDOW ? big.no : 0) : null, rating: liveRating(d) });
    }
    if (known && h.bb > 0 && h.net / h.bb <= -C.BIG_LOSS_BB) big = { no: h.no, idx };
  }
  return rows;
}

// ---- the reads ----
const tally = (rs) => ({ k: rs.filter(r => r.ok).length, n: rs.length });
const apart = (hi, lo) => hi.k / hi.n - lo.k / lo.n >= C.GAP && wilson(hi.k, hi.n, C.Z).lo > wilson(lo.k, lo.n, C.Z).hi;
const chance = (p, r) => expect({ r: p }, r.rating);
// the one rating at which his baseline decisions are right as often as they were (expect rises with the rating)
function fitRating(base) {
  const k = base.filter(r => r.ok).length; let lo = 300, hi = 3200;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (base.reduce((a, r) => a + chance(mid, r), 0) < k) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
// his own quickest third by decision time (only decisions that have a time and a rating)
function fastCut(rows) {
  const s = rows.filter(r => r.ms != null).map(r => r.ms).sort((a, b) => a - b), k = Math.floor(s.length * C.FAST_SHARE);
  return k >= 1 ? s[k - 1] : null;
}
function worse(cond, base) { // the condition against what his own baseline predicts for the same spots
  const p = fitRating(base), e = cond.reduce((a, r) => a + chance(p, r), 0) / cond.length, c = tally(cond), eb = { k: Math.round(e * base.length), n: base.length };
  if (e - c.k / c.n < C.GAP || !(wilson(c.k, c.n, C.Z).hi < wilson(eb.k, eb.n, C.Z).lo)) return null;
  return { gap: e - c.k / c.n, expect: e };
}
function readWhen(all) {
  const rows = all.filter(r => r.rating), cut = fastCut(rows);
  const SPLITS = [['tilt', (r) => (r.after == null ? null : r.after > 0)], ['fade', (r) => r.late], ['fast', (r) => (r.ms == null || cut == null ? null : r.ms <= cut)]];
  let best = null;
  for (const [kind, f] of SPLITS) {
    const cond = [], base = [];
    for (const r of rows) { const v = f(r); if (v === true) cond.push(r); else if (v === false) base.push(r); }
    if (cond.length < C.COND_MIN || base.length < C.BASE_MIN) continue;
    const events = kind === 'tilt' ? new Set(cond.map(r => r.after)).size : null;
    if (events != null && events < C.EVENTS_MIN) continue;
    const w = worse(cond, base);
    if (w && (!best || w.gap > best.gap)) best = { kind, cond: tally(cond), base: tally(base), expect: +w.expect.toFixed(3), gap: +w.gap.toFixed(3), ...(events != null ? { events } : {}) };
  }
  return best;
}
// drill = {k, n} unhinted drill answers on the leak; rows = rowsOf(...). null under a floor or when neither kind is clear.
export function whyOf({ drill, rows }) {
  if (!drill || !rows || drill.n < C.DRILL_MIN || rows.length < C.TABLE_MIN) return null;
  const table = tally(rows), d = drill.k / drill.n, t = table.k / table.n;
  const kind = d < C.KNOW && t < C.KNOW ? 'unknown' : d >= C.KNOW && apart(drill, table) ? 'knows' : null;
  if (!kind) return null;
  return { kind, drill: { k: drill.k, n: drill.n }, table, when: kind === 'knows' ? readWhen(rows) : null };
}
export function whyFor(id, hands) {
  const L = drillChances(id), h = L.hint || { n: 0, ok: 0 };
  return whyOf({ drill: { k: L.ok - h.ok, n: L.n - h.n }, rows: rowsOf(hands, id) });
}
