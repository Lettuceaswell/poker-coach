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
import * as G from './grade.js';
import * as H from './history.js';
import * as CLUB from './club-store.js';
import * as CP from './club-post.js';
import * as CPD from './club-post-drills.js';
import { isMistake as clubPostMistake } from './club-post-leaks.js';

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
  if (d.mix && d.mix.length && !isClubPost(d) && (d.quality === 'exact' || d.quality === 'solved') && d.estimate !== true && !d.rough) { /* D29/D31: rough ranges never count */
    balanced = { word: d.grade, cls: d.gcls, mistake: d.gcls === 'r', bb: balancedBB(d) };
  }
  if (isClubPost(d) && d.br && d.answerKind === 'table' && d.estimate !== true) {
    table = { word: d.grade, cls: d.gcls, mistake: clubPostMistake(d), bb: typeof d.br.lossBB === 'number' ? r1(Math.max(0, d.br.lossBB)) : null };
  } else if (d.mode === 'clubwpt' && d.street === 'preflop' && d.pool && d.answerKind !== 'estimate' && d.estimate !== true) { /* D18: a thin-node estimate never counts */
    table = { word: d.pool.grade, cls: d.pool.gcls, mistake: d.pool.gcls === 'r', bb: null };
  }
  const ungraded = !balanced && !table;
  return { balanced, table, ungraded, likely: ungraded && likelyRaw(d) };
}
// 2026-12-22 (was HEAL B-119): a rough answer never makes a mistake (grade.js roughRecord), so an old red grade on a rough spot no longer
// reads as one; only a choice every chart rules out (rec.plain) still does. The replay chip follows the same rule (grade.js recordGrade).
const roughRed = (d) => !d.assisted && !d.unreached && d.gcls === 'r' && !!d.plain && !!(d.mix && d.mix.length);
function likelyRaw(d) {
  if (roughRed(d)) return true;
  if (!Number.isFinite(d.eq) || !Number.isFinite(d.need)) return false;
  if (!d.facing || d.need == null || d.eq == null || d.chosen === 'f') return false;
  const top = balancedTop(d);
  return !!top && top.t === 'f' && top.freq >= LIKELY_TOP && d.eq < d.need * LIKELY_EQ_SHARE;
}
export const likelyMistake = (d) => gradeOf(d).likely;
export function isMistake(d) { const g = gradeOf(d); if (d.mode === 'clubwpt' && g.table) return !!g.table.mistake; /* D25: Balanced and Table never mix: the table grade decides at the ClubWPT table */ return !!(g.balanced?.mistake || g.table?.mistake || g.likely); }
// priced cost of a mistake: the table cost on ClubWPT postflop, the Balanced cost elsewhere; null when no real BB value exists
export function costOf(d) {
  const g = gradeOf(d);
  if (g.table && g.table.bb != null) return { bb: g.table.bb, kind: 'table' };
  if (d.mode === 'clubwpt' && g.table) return { bb: null, kind: 'table' }; /* D25: no Balanced cost on a table-graded hand */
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
    if (!(d.cp && CP.counts(d))) continue; // the counted vs-this-table record (club-post.js rec.cp): same rule as js/ledger.js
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
// HEAL B-132 / B-177: the same ranking as the home card (club-post rankedLeaks: expected BB per 100 hands played), then closed ones
// (B-136: listed apart, priced on their latest window), then "other spots". per100 = BB per 100 hands played; perSpot = per 100 spots.
export function clubPostLeaks() {
  const ids = CP.data().ids, closed = new Set(CP.closed()), strong = new Set(CP.strong());
  const row = (id) => { const L = ids[id], p = CP.priceOf(id); return { id, words: strong.has(id) ? CP.spotOf(id) : CP.wordsOf(id), n: L.n, m: L.m, loss: r1(L.loss), per100: p.per100Hands, perSpot: p.perSpot, maxShare: p.maxShare, early: L.n < CP.PRICED_MIN, closed: closed.has(id), strong: strong.has(id), other: id === CP.OTHER }; };
  const open = CP.rankedLeaks().map(l => row(l.id));
  const shut = CP.RECORD_IDS.filter(id => (closed.has(id) || strong.has(id)) && ids[id]).map(row);
  const other = ids[CP.OTHER] && ids[CP.OTHER].m ? [row(CP.OTHER)] : [];
  return [...open, ...shut, ...other];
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
  let net = 0, N = 0, tbl = 0, bal = 0, tu = 0, bu = 0, tn = 0, bn = 0;
  for (const h of hs) {
    net += h.net / h.bb + (h.skip ? h.skip.net : 0); N += 1 + (h.skip ? h.skip.n : 0); /* I-041: with the hands the coach played for him */
    for (const d of h.decisions || []) {
      if (d.assisted) continue;
      const g = gradeOf(d);
      if (g.table?.mistake) { if (g.table.bb != null) { tbl += g.table.bb; tn++; } else tu++; }
      if (g.balanced?.mistake) { if (g.balanced.bb != null) { bal += g.balanced.bb; bn++; } else bu++; }
    }
  }
  const per100 = (x, k) => (N && k ? r1(100 * x / N) : null); // null = no priced mistake of that kind
  return { hands: N, net: r1(net), tablePer100: per100(tbl, tn), balancedPer100: per100(bal, bn), tablePriced: tn, balancedPriced: bn, tableBB: r1(tbl), balancedBB: r1(bal), tableUnpriced: tu, balancedUnpriced: bu };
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
  if (d.br && d.br.dep) return ''; // "Depends on the table" has no firm price
  const g = gradeOf(d);
  const part = (k, gr) => gr ? `<span class="ah-cost" data-kind="${k}"><em class="alab">${k === 'table' ? 'vs this table' : 'Balanced'}</em> ${gr.bb != null ? (gr.bb > 0 ? `cost ${bbText(gr.bb)}` : 'cost 0 BB') : 'no BB price'}</span>` : '';
  const html = part('table', g.table) + part('balanced', g.balanced);
  return html ? `<p class="small ah-costs">${html}</p>` : '';
}
// B-019 chip: red-outlined "Likely mistake vs price", no BB claimed
export function likelyHTML(d) {
  if (!likelyMistake(d)) return '';
  return `<span class="ah-likely" data-likely title="${likelyText(d)}">${roughRed(d) ? 'Wrong by any answer' : 'Likely mistake vs price'}</span>`;
}
export function likelyText(d) {
  const top = balancedTop(d), does = top.t === 'f' ? 'folds' : top.t === 'r' ? 'raises' : d.facing || d.street === 'preflop' ? 'calls' : 'checks', q = Math.round(top.freq * 100);
  if (roughRed(d)) return `This spot is only a rough match, but every answer we have ${does} here (${q}%). Wrong by any of them; no BB price is claimed.`;
  const price = Number.isFinite(d.eq) && Number.isFinite(d.need) ? ` and your equity was ${Math.round(d.eq * 100)}% against a price of ${Math.round(d.need * 100)}%` : '';
  return `Not graded (no table answer was ready), but Balanced ${does} ${q}% here${price}. Likely a mistake; no BB price is claimed.`;
}

// ---- the hand recap (reason.js handRecap): one stored choice as a step, the same for the live end-of-hand line and the replay.
// pending = its table answer is still being worked out right now (only the running app knows).
export const actWord = (d) => (d.chosen === 'f' ? 'fold' : d.chosen === 'r' ? (d.facing || d.street === 'preflop' ? 'raise' : 'bet') : d.facing ? 'call' : 'check');
export function recapStep(d, pending = false) {
  const s = { street: d.street, act: actWord(d), state: 'none', tier: null, lossBB: null, side: d.side || null };
  if (pending) return { ...s, state: 'pending' };
  if (d.plain && d.gcls === 'r') return { ...s, state: 'graded', tier: 'mistake' };
  const g = gradeOf(d), x = g.table || g.balanced;
  if (!x || x.cls === 'n' || d.unreached) return s;
  if (d.br) return { ...s, state: 'graded', tier: d.br.tier === 'mistake' ? 'mistake' : 'fine', lossBB: d.br.lossBB };
  return { ...s, state: 'graded', tier: x.mistake ? 'mistake' : 'fine', lossBB: x.bb };
}
export const recapSteps = (h, isPending = () => false) => [...(h.gaps || []).map(g => ({ ...g, state: 'none', tier: null })), ...(h.decisions || []).filter(d => !d.assisted && !d.auto).map(d => recapStep(d, isPending(d)))];
// every choice of his in the hand was graded and none was a mistake: the only hand that may be called "the cards"
export const allCards = (h) => { const st = recapSteps(h); return !!st.length && st.every(s => s.state === 'graded' && s.tier !== 'mistake'); };
