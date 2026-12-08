// One club-aware reader for every review screen (B-009). Pure of DOM, no top-level side effects (node tests import it).
// Two hand stores exist: the 6-max history (poker-coach-history-v1, js/history.js) and the ClubWPT store (pc-club-v1,
// js/club-store.js). Review, Report, Progress, Analysis (Leaks, Stats, Range) and "Where it happened" read through here.
//
// API (wave 2: Today tile, Hands list, home):
//   hands({mode, live})       hands oldest first; mode 'all' | 'clubwpt' | 'six'; live (default true) adds the in-progress hand
//   decisions({mode, own})    [{hand, d}] oldest first, decisions that carry a mix; own = drop assisted ones
//   assistedCount({mode})     {assisted, own, all}
//   gradeOf(d)                {balanced, table, ungraded, likely}: the two grades kept apart (see below)
//   costOf(d)                 {bb, kind}: the priced BB cost of the decision, or bb null = "no BB price" (B-046 c)
//   likelyMistake(d)          B-019 flag: ungraded estimate, Balanced top (fold) >= 90%, called/raised with equity far under the price
//   isMistake(d)              a mistake of either kind, or the likely-mistake flag (what the Mistakes filter counts)
//   handMistake(h), handDot(h)  per hand: any mistake; dot 'r' | 'y' | 'g' | 'n' (grey: only ungraded estimates) | ''
//   byCost(a, b)              sort comparator for mistakes: priced first by BB, then unpriced
//   clubPostLeaks()           ClubWPT postflop leaks (vs this table) from pc-club-post-v1, priced per 100 chances; words = the leak
//                             sentence from what he chose in his mistakes (club-post.js wordsOf, the same line as the home card)
//   clubPostOf(h)             one hand's graded ClubWPT postflop spots {n, ok, bb}
//   clubPostSpots({since})    ClubWPT postflop graded spots: {n, ok, bb} (same rule as club-post.js counts / isMistake)
//   drillStats(mode)          {n, ok}: 6-max drills (history) or ClubWPT warm-up/drills (pc-club-post-sched-v1)
//   netSummary(mode, {days})  {hands, net, mistakes...} over stored hands, for Stats (B-041)
// Balanced = the solver's equilibrium (rec.mix, rec.grade/gcls on 6-max and ClubWPT preflop). vs this table = the pool model
// (ClubWPT postflop rec.br, ClubWPT preflop rec.pool). No aggregate here ever adds one kind into the other.
import * as H from './history.js';
import * as CLUB from './club-store.js';
import * as CP from './club-post.js';
import * as CPD from './club-post-drills.js';
import { isMistake as clubPostMistake, LEAK_IDS } from './club-post-leaks.js';

const DAY = 86400000;
const r1 = (x) => Math.round(x * 10) / 10;

function storeHands(mode, live) {
  const six = H.history, club = CLUB.load();
  const out = [];
  if (mode !== 'clubwpt') { out.push(...six.hands); if (live && six.live && !six.hands.some(x => x.no === six.live.no)) out.push(six.live); }
  if (mode !== 'six') { out.push(...club.hands); if (live && club.live && !club.hands.some(x => x.no === club.live.no)) out.push(club.live); }
  return out;
}
export function hands({ mode = 'all', live = true } = {}) {
  const out = storeHands(mode, live);
  return mode === 'all' ? out.sort((a, b) => (a.t || 0) - (b.t || 0)) : out;
}
export const isClubHand = (h) => !!h && h.mode === 'clubwpt';
export const tableOf = (h) => (isClubHand(h) ? 'ClubWPT' : '6-max');

export function decisions({ mode = 'all', own = false } = {}) {
  const out = [];
  for (const h of hands({ mode })) for (const d of h.decisions || []) if (d.mix && d.mix.length && !(own && d.assisted)) out.push({ hand: h, d });
  return out;
}
export function assistedCount({ mode = 'all' } = {}) {
  let n = 0, all = 0;
  for (const h of hands({ mode })) for (const d of h.decisions || []) { all++; if (d.assisted) n++; }
  return { assisted: n, own: all - n, all };
}

// ---- grades ----
const isClubPost = (d) => d.mode === 'clubwpt' && d.street && d.street !== 'preflop';
const byT = (mix) => { const o = {}; (mix || []).forEach(m => { o[m.t] = (o[m.t] || 0) + m.freq; }); return o; };
export function balancedTop(d) {
  const o = byT(d.mix), ks = Object.keys(o);
  if (!ks.length) return null;
  const t = ks.reduce((a, b) => (o[b] > o[a] ? b : a));
  return { t, freq: o[t] };
}
// Balanced BB: only real solver option values (history.priceOf postflop with a measured exploit; preflop option values aligned to the mix)
function balancedBB(d) {
  if (d.street === 'preflop') return d.values && d.mix && d.values.length === d.mix.length ? r1(H.preflopPrice(d)) : null;
  const p = H.priceOf(d);
  return p == null ? null : r1(p);
}
// B-019: how far under the price his equity must be to flag a call/raise against a >= 90% Balanced fold: under half the price
export const LIKELY_TOP = 0.9, LIKELY_EQ_SHARE = 0.5;
export function gradeOf(d) {
  let balanced = null, table = null;
  if (d.mix && d.mix.length && !isClubPost(d) && (d.quality === 'exact' || d.quality === 'solved') && d.estimate !== true) {
    balanced = { word: d.grade, cls: d.gcls, mistake: d.gcls === 'r', bb: balancedBB(d) };
  }
  if (isClubPost(d) && d.br && d.answerKind === 'table' && d.estimate !== true) {
    table = { word: d.grade, cls: d.gcls, mistake: clubPostMistake(d), bb: typeof d.br.lossBB === 'number' ? r1(Math.max(0, d.br.lossBB)) : null };
  } else if (d.mode === 'clubwpt' && d.street === 'preflop' && d.pool && d.answerKind !== 'estimate') {
    table = { word: d.pool.grade, cls: d.pool.gcls, mistake: d.pool.gcls === 'r', bb: null };
  }
  const ungraded = !balanced && !table;
  return { balanced, table, ungraded, likely: ungraded && likelyRaw(d) };
}
function likelyRaw(d) {
  if (!d.facing || d.need == null || d.eq == null || d.chosen === 'f') return false;
  const top = balancedTop(d);
  return !!top && top.t === 'f' && top.freq >= LIKELY_TOP && d.eq < d.need * LIKELY_EQ_SHARE;
}
export const likelyMistake = (d) => gradeOf(d).likely;
export function isMistake(d) { const g = gradeOf(d); return !!(g.balanced?.mistake || g.table?.mistake || g.likely); }
// priced cost of a mistake: the table cost on ClubWPT postflop, the Balanced cost elsewhere; null when no real BB value exists
export function costOf(d) {
  const g = gradeOf(d);
  if (g.table && g.table.bb != null) return { bb: g.table.bb, kind: 'table' };
  if (g.balanced && g.balanced.bb != null) return { bb: g.balanced.bb, kind: 'balanced' };
  return { bb: null, kind: g.table ? 'table' : g.balanced ? 'balanced' : null };
}
export const byCost = (a, b) => { const x = costOf(a.d || a).bb, y = costOf(b.d || b).bb; return (y ?? -1) - (x ?? -1); };
export const handMistake = (h) => (h.decisions || []).some(isMistake);
export function handDot(h) {
  const ds = h.decisions || [];
  if (!ds.length) return '';
  const gs = ds.map(gradeOf);
  if (ds.some(isMistake)) return 'r';
  const cls = gs.flatMap(g => [g.table?.cls, g.balanced?.cls]).filter(Boolean);
  if (cls.includes('y')) return 'y';
  return cls.length ? 'g' : 'n';
}

// ---- ClubWPT postflop (vs this table) ----
// one hand's graded ClubWPT postflop spots
export function clubPostOf(h) {
  let n = 0, ok = 0, bb = 0;
  for (const d of (h && h.decisions) || []) {
    if (!CP.counts(d)) continue;
    n++;
    if (clubPostMistake(d)) bb += Math.max(0, d.br.lossBB || 0); else ok++;
  }
  return { n, ok, bb };
}
export function clubPostSpots({ since = 0, until = Infinity } = {}) {
  let n = 0, ok = 0, bb = 0;
  for (const h of hands({ mode: 'clubwpt' })) {
    if ((h.t || 0) < since || (h.t || 0) >= until) continue;
    const s = clubPostOf(h); n += s.n; ok += s.ok; bb += s.bb;
  }
  return { n, ok, bb: r1(bb) };
}
export function clubPostLeaks() {
  const ids = CP.data().ids, closed = new Set(CP.closed());
  return LEAK_IDS.filter(id => ids[id] && ids[id].m).map(id => {
    const L = ids[id];
    return { id, words: CP.wordsOf(id), n: L.n, m: L.m, loss: r1(L.loss), per100: r1(100 * L.loss / L.n), closed: closed.has(id) };
  }).sort((a, b) => b.per100 - a.per100);
}

// ---- drills / warm-up ----
export function drillStats(mode) {
  if (mode === 'clubwpt') { const s = CPD.load().stats || { n: 0, ok: 0 }; return { n: s.n || 0, ok: s.ok || 0 }; }
  const d = H.history.drills || { n: 0, good: 0 };
  return { n: d.n || 0, ok: d.good || 0 };
}

// ---- Stats (B-041): long-run result over stored hands, unaffected by a new table ----
// mistakes: priced BB lost to mistakes, per kind; *Unpriced = mistakes of that kind with no real BB value (counted, never priced)
export function netSummary(mode, { days = null, now = Date.now() } = {}) {
  const since = days ? now - days * DAY : 0;
  const hs = hands({ mode, live: false }).filter(h => (h.t || 0) >= since);
  let net = 0, tbl = 0, bal = 0, tu = 0, bu = 0, tn = 0, bn = 0;
  for (const h of hs) {
    net += h.net / h.bb;
    for (const d of h.decisions || []) {
      if (d.assisted) continue;
      const g = gradeOf(d);
      if (g.table?.mistake) { if (g.table.bb != null) { tbl += g.table.bb; tn++; } else tu++; }
      if (g.balanced?.mistake) { if (g.balanced.bb != null) { bal += g.balanced.bb; bn++; } else bu++; }
    }
  }
  const per100 = (x, k) => (hs.length && k ? r1(100 * x / hs.length) : null); // null = no priced mistake of that kind
  return { hands: hs.length, net: r1(net), tablePer100: per100(tbl, tn), balancedPer100: per100(bal, bn), tablePriced: tn, balancedPriced: bn, tableBB: r1(tbl), balancedBB: r1(bal), tableUnpriced: tu, balancedUnpriced: bu };
}

// ---- small shared text ----
export function actionText(d) {
  if (d.chosen === 'f') return 'Fold';
  if (d.chosen === 'r') return d.size ? `${d.sizeWord || 'Bet'} ${+d.size.toFixed(1)}` : (d.facing ? 'Raise' : 'Bet');
  return d.facing || d.street === 'preflop' ? 'Call' : 'Check';
}
export const bbText = (x) => `${x.toFixed(1)} BB`;
// one line for a replay row / review card: the price where a real BB value exists, "no BB price" otherwise (B-046 c)
export function costLineHTML(d) {
  const g = gradeOf(d);
  const part = (k, gr) => gr ? `<span class="ah-cost" data-kind="${k}"><em class="alab">${k === 'table' ? 'vs this table' : 'Balanced'}</em> ${gr.bb != null ? (gr.bb > 0 ? `cost ${bbText(gr.bb)}` : 'cost 0 BB') : 'no BB price'}</span>` : '';
  const html = part('table', g.table) + part('balanced', g.balanced);
  return html ? `<p class="small ah-costs">${html}</p>` : '';
}
// B-019 chip: red-outlined "Likely mistake vs price", no BB claimed
export function likelyHTML(d) {
  if (!likelyMistake(d)) return '';
  const top = balancedTop(d);
  return `<span class="ah-likely" data-likely title="Not graded: Balanced folds ${Math.round(top.freq * 100)}%, your equity ${Math.round(d.eq * 100)}% against a price of ${Math.round(d.need * 100)}%. No BB price.">Likely mistake vs price</span>`;
}
export function likelyText(d) {
  const top = balancedTop(d);
  return `Not graded (no table answer was ready), but Balanced folds ${Math.round(top.freq * 100)}% here and your equity was ${Math.round(d.eq * 100)}% against a price of ${Math.round(d.need * 100)}%. Likely a mistake; no BB price is claimed.`;
}
