// PHASE-B wave 2 (SPEC "The high score" #1 #2 #3 #4 #7 #8): what the Table Rating looks like, the placement test pick and the
// weekly check-up pick + store. Pure of DOM (node-importable: tools/rating-ui-test.js). Every number comes from js/rating.js
// (the store pc-rating-v1) or from the check-up store below; nothing here rates anything.
import * as RT from './rating.js';
import { itemPolicies } from './ledger.js';

const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DAY = 86400000;
const r0 = (x) => Math.round(x);
const SUIT = { s: '♠', h: '♥', d: '♦', c: '♣' };
export const cardsTxt = (h) => (h || []).map(c => String(c)[0].replace('T', '10') + (SUIT[String(c)[1]] || '')).join('');

// "9♦Q♠ flop, 3 players, facing 7 BB" (the biggest-move line names the spot this way)
export function spotHead(sp) {
  if (!sp) return '';
  return `${cardsTxt(sp.hand)} ${sp.street}, ${sp.nPlayers} players, ${sp.toCall > 0 ? `facing ${sp.toCall} BB` : 'checked to you'}`;
}

// #4: the line on the reveal
export const spotLineHTML = (sr, p) => (sr && Number.isFinite(sr.r) && p ? `<p class="small dim rv-spot-rating" data-spot-rating="${r0(sr.r)}" data-you="${r0(p.r)}">Spot rating ${r0(sr.r)} · Your rating ${r0(p.r)}</p>` : '');

// ---- seeded pieces ----
export function rngOf(seed) { let s = 0; for (const ch of String(seed)) s = (Math.imul(s, 31) + ch.charCodeAt(0)) >>> 0; s = s || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const shuffle = (a, rng) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const usable = (sp) => sp && Array.isArray(sp.opts) && sp.opts.some(o => o.key === sp.pick) && !sp.close && !sp.tableDep; // D21: a "depends on the table" spot is never a rated test

// ---- answer strata: js/strata.js (shared with the Today plan) ----
import { STRATA, stratumOf, strataTargets } from './strata.js';
export { STRATA, stratumOf, strataTargets };
// a spot where only one button is right tells more than one where two are (check spots: check/fold and check/call both are)
const onlyOne = (sp) => { try { return Object.values(itemPolicies(sp)).reduce((a, b) => a + b, 0) <= 1; } catch { return true; } };
const countBy = (xs, f) => { const o = {}; for (const x of xs) { const k = f(x); o[k] = (o[k] || 0) + 1; } return o; };

// ---- the placement test (#7): 15 drill spots, ~3 per quintile of the drill spot ratings, heads-up and multiway mixed ----
export const PLACEMENT_N = 15;
// ratings: sets.drills ({id: {r, rd}}); seen: Set of ids he has seen (first sight only)
export function pickPlacement(spots, ratings, { seen = new Set(), rng = Math.random, n = PLACEMENT_N } = {}) {
  if (!ratings) return [];
  const pool = spots.filter(sp => usable(sp) && ratings[sp.id] && Number.isFinite(ratings[sp.id].r) && !seen.has(sp.id))
    .sort((a, b) => ratings[a.id].r - ratings[b.id].r);
  if (!pool.length) return [];
  // strata first (overseer: the rating is fair only when no one button is right on most spots), spread over the drill ratings:
  // slot k draws from rating-rank band k of n (about 3 per quintile), taking the stratum with the most still owed that the band
  // holds; one-button-only spots first, heads-up and multiway alternating
  const tgt = { ...strataTargets(n, countBy(pool, stratumOf)) }, out = [], used = new Set(), N = pool.length;
  const left = () => Object.keys(tgt).filter(st => tgt[st] > 0).sort((x, y) => tgt[y] - tgt[x]);
  for (let k = 0; k < n; k++) {
    const mw = k % 2 === 1;
    let x = null; // one-button-only first, widening the band up to a quintile before settling for less
    for (const pass of [s => onlyOne(s) && (s.nPlayers >= 3) === mw, onlyOne, () => true]) {
      for (let wid = 0; !x && wid <= (pass === onlyOne || pass.length ? N / 5 : N); wid += Math.ceil(N / n)) {
        const lo = Math.max(0, Math.floor(k * N / n) - wid), hi = Math.min(N, Math.floor((k + 1) * N / n) + wid);
        const band = shuffle(pool.slice(lo, hi).filter(s => !used.has(s.id)), rng);
        for (const st of left()) { x = band.find(s => stratumOf(s) === st && pass(s)) || null; if (x) { tgt[st]--; break; } }
      }
      if (x) break;
    }
    if (x) { used.add(x.id); out.push(x); }
  }
  return shuffle(out, rng);
}

// ---- the weekly check-up (#3) ----
export const CHECKUP_KEY = 'pc-checkup-v1', CHECKUP_N = 20, CHECKUP_RIVERS = 3;
// ISO 8601 week: "2026-W51"
export function isoWeek(t = Date.now()) {
  const d = new Date(t), u = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const wd = u.getUTCDay() || 7; u.setUTCDate(u.getUTCDate() + 4 - wd);
  const y = u.getUTCFullYear(), w = Math.ceil(((u - Date.UTC(y, 0, 1)) / DAY + 1) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}
const ls = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export function loadCheckup() { try { const o = JSON.parse(ls().getItem(CHECKUP_KEY)); if (o && o.v === 1 && o.weeks) return o; } catch { /* fresh */ } return { v: 1, weeks: {} }; }
export function saveCheckup(o) { try { ls().setItem(CHECKUP_KEY, JSON.stringify(o)); } catch { /* memory only */ } }
export const weekDone = (o, wk) => !!(o.weeks[wk] && o.weeks[wk].ids && o.weeks[wk].answers.length >= o.weeks[wk].ids.length);
// the week's 20: answer strata (STRATA), never close, >= 3 rivers where the strata allow, leaks in proportion inside each stratum, no spot from an earlier week until the pool runs out
export function pickCheckup(spots, wk, store = { weeks: {} }) {
  const pool = spots.filter(usable), rng = rngOf('checkup ' + wk);
  const used = new Set(); for (const [w, x] of Object.entries(store.weeks || {})) if (w < wk) (x.ids || []).forEach(id => used.add(id));
  let avail = pool.filter(s => !used.has(s.id));
  const n = Math.min(CHECKUP_N, pool.length), out = [];
  if (avail.length < n) { out.push(...avail); avail = shuffle(pool.filter(s => used.has(s.id)), rng); } // pool exhausted: start over for the rest
  const need = n - out.length;
  if (need > 0) {
    // strata first (counted with the spots already taken from the fresh pool), then leaks in proportion inside each stratum
    const tgt = strataTargets(n, countBy([...out, ...avail], stratumOf)), had = countBy(out, stratumOf);
    for (const st of Object.keys(STRATA)) {
      const sa = avail.filter(s => stratumOf(s) === st), m = Math.min(sa.length, n - out.length, Math.max(0, tgt[st] - (had[st] || 0))); // never over n: the week the pool runs out can already hold too many of one stratum
      if (!m) continue;
      const by = {}; for (const s of sa) (by[s.leak] || (by[s.leak] = [])).push(s);
      const quota = Object.fromEntries(Object.entries(by).map(([k, a]) => [k, m * a.length / sa.length]));
      const take = Object.fromEntries(Object.keys(quota).map(k => [k, Math.floor(quota[k])]));
      let left = m - Object.values(take).reduce((a, b) => a + b, 0);
      for (const k of Object.keys(quota).sort((a, b) => (quota[b] % 1) - (quota[a] % 1) || (a < b ? -1 : 1))) { if (left <= 0) break; take[k]++; left--; }
      for (const k of Object.keys(by).sort()) out.push(...shuffle(by[k], rng).sort((x, y) => onlyOne(y) - onlyOne(x)).slice(0, take[k]));
    }
    if (out.length < n) { const ids = new Set(out.map(s => s.id)); out.push(...avail.filter(s => !ids.has(s.id)).slice(0, n - out.length)); }
  }
  // at least 3 rivers: swap a non-river of the same leak (else any) for an unused river
  const ids = () => new Set(out.map(s => s.id));
  let rivers = out.filter(s => s.street === 'river').length;
  const spare = shuffle(pool.filter(s => s.street === 'river' && !ids().has(s.id)), rng).sort((a, b) => (used.has(a.id) ? 1 : 0) - (used.has(b.id) ? 1 : 0));
  while (rivers < CHECKUP_RIVERS && spare.length) {
    const r = spare.shift(), i = out.findIndex(s => s.street !== 'river' && stratumOf(s) === stratumOf(r)); // the strata stay as served
    if (i < 0) continue; out[i] = r; rivers++;
  }
  return shuffle(out, rngOf('order ' + wk));
}
// the result numbers: k of n right and the cost of mistakes per 100 decisions (lossBB summed over all answers)
export function checkupScore(w) {
  if (!w || !w.answers || !w.answers.length) return null;
  const n = w.answers.length, k = w.answers.filter(a => a.ok).length, bb = w.answers.reduce((a, x) => a + (x.lossBB || 0), 0);
  return { k, n, per100: Math.round(1000 * bb / n) / 10 };
}
// the latest finished week before wk
export function lastWeek(o, wk) { const ws = Object.keys(o.weeks).filter(w => w < wk && weekDone(o, w)).sort(); return ws.length ? ws[ws.length - 1] : null; }
export function checkupResultHTML(cur, prev) {
  if (!cur) return '';
  const cmp = prev ? (cur.per100 < prev.per100 ? 'better' : cur.per100 > prev.per100 ? 'worse' : 'the same') : null;
  return `<h3 class="rung-title" data-checkup-score data-k="${cur.k}" data-n="${cur.n}" data-per100="${cur.per100}">${cur.k} of ${cur.n} right on the weekly test</h3>
    <p data-checkup-cost>You lost ${(cur.per100 / 100).toFixed(1)} BB per decision on average <em class="alab">vs this table</em></p>
    ${prev ? `<p class="small" data-checkup-last="${prev.per100}" data-checkup-dir="${cmp}">${cmp === 'the same' ? `Same as last week (${(prev.per100 / 100).toFixed(1)} BB).` : `Last week ${(prev.per100 / 100).toFixed(1)} BB. ${cmp === 'better' ? 'Better: you lose less now.' : 'Worse: you lose more now.'}`}</p>` : '<p class="small dim">Lower is better. Next week you can compare.</p>'}`;
}

// ---- the rating history (#10): Progress chart over time, band shading, check-up dots, exam flags; one row per check-up week,
// open it for that week's misses. log = RT.load().log, weeks = loadCheckup().weeks, at = exams passed ({n: week}),
// spotOf(id) -> the check-up spot (for the misses' one-line heads)
export function historySeries(log, track = 'table') {
  const L = (log || []).filter(x => x.track === track && Number.isFinite(x.t)), by = new Map();
  for (const x of L) by.set(Math.floor(x.t / DAY), { day: Math.floor(x.t / DAY), r: x.r1, u: 2 * x.rd }); // u: the band half-width
  return [...by.values()].sort((a, b) => a.day - b.day);
}
export function historyHTML(log, weeks = {}, at = {}, spotOf = () => null) {
  const pts = historySeries(log), W = Object.keys(weeks).sort().filter(wk => weeks[wk].stamp);
  if (pts.length < 2 && !W.length) return '<section class="rh" data-rating-history="0"><h3>Table Rating over time</h3><p class="small dim">Your chart starts after a few days of rated play.</p></section>';
  const w = 320, h = 150, pad = 30;
  const dots = W.map(wk => { const s = weeks[wk].stamp; return { wk, s, day: s.t ? Math.floor(s.t / DAY) : null, r: s.r }; }).filter(d => d.day != null && Number.isFinite(d.r));
  const days = [...pts.map(p => p.day), ...dots.map(d => d.day)], d0 = Math.min(...days), dn = Math.max(1, Math.max(...days) - d0);
  const vals = [...pts.map(p => p.r), ...dots.map(d => d.r)]; // the axis follows the line and dots; the early wide band is clipped
  const lo = Math.floor((Math.min(...vals) - 60) / 50) * 50, hi = Math.ceil((Math.max(...vals) + 60) / 50) * 50;
  const X = (d) => pad + (w - pad - 6) * (d - d0) / dn, Y = (r) => h - 16 - (h - 26) * (Math.min(hi, Math.max(lo, r)) - lo) / (hi - lo);
  const line = pts.map(p => `${X(p.day).toFixed(1)},${Y(p.r).toFixed(1)}`).join(' ');
  const band = pts.length >= 2 ? [...pts.map(p => `${X(p.day).toFixed(1)},${Y(p.r + p.u).toFixed(1)}`), ...pts.slice().reverse().map(p => `${X(p.day).toFixed(1)},${Y(p.r - p.u).toFixed(1)}`)].join(' ') : '';
  const exWeek = Object.fromEntries(Object.entries(at).map(([n, wk]) => [wk, +n]));
  const svg = `<svg class="rh-chart" viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Table Rating from ${r0(pts[0] ? pts[0].r : dots[0].r)} to ${r0(pts.length ? pts[pts.length - 1].r : dots[dots.length - 1].r)}, shaded band = how sure the number is">
    <text x="2" y="${Y(hi) + 4}" class="rh-ax">${hi}</text><text x="2" y="${Y(lo)}" class="rh-ax">${lo}</text>
    ${band ? `<polygon points="${band}" class="rh-band"/>` : ''}${pts.length >= 2 ? `<polyline points="${line}" class="rh-line" fill="none"/>` : ''}
    ${dots.map(d => `<circle cx="${X(d.day).toFixed(1)}" cy="${Y(d.r).toFixed(1)}" r="5" class="rh-dot${exWeek[d.wk] ? ' rh-exam' : ''}" data-rh-dot="${d.wk}"/>${exWeek[d.wk] ? `<text x="${X(d.day).toFixed(1)}" y="${(Y(d.r) - 9).toFixed(1)}" text-anchor="middle" class="rh-flag">Exam ${exWeek[d.wk]}</text>` : ''}`).join('')}</svg>`;
  const rows = W.slice().reverse().map(wk => { const x = weeks[wk], s = x.stamp, miss = x.answers.filter(a => !a.ok);
    return `<details class="rh-week" data-rh-week="${wk}"><summary><b>${s.k} of ${s.n}</b> · ${(s.per100 / 100).toFixed(1)} BB lost a decision${exWeek[wk] ? ` · <span class="rh-pass">Exam ${exWeek[wk]} passed</span>` : ''}<span class="small dim"> · week ${esc(wk.split('-W')[1])}</span></summary>
      ${miss.length ? `<ul class="rh-miss">${miss.map(a => { const sp = spotOf(a.id); return `<li>${esc(sp ? spotHead(sp) : 'spot ' + a.id)}: cost ${(a.lossBB || 0).toFixed(1)} BB</li>`; }).join('')}</ul>` : '<p class="small">No misses.</p>'}</details>`; }).join('');
  /* v120: one point draws no line, so show the number itself, not an empty chart */
  const one = pts.length < 2 && dots.length < 2, r1 = pts.length ? pts[pts.length - 1].r : dots.length ? dots[0].r : null;
  const body = one && r1 != null ? `<div class="rh-one"><b>${r0(r1)}</b><span class="small dim">Your line starts at your next weekly test.</span></div>`
    : `${svg}<p class="small dim">Line: your rating. Shade: how sure the number is (it narrows as you play). Dots: weekly tests.</p>`;
  return `<section class="rh" data-rating-history="${pts.length}" data-rh-weeks="${W.length}"><h3>Table Rating over time <em class="alab">vs this table</em></h3>${body}${rows ? `<h4>Weekly tests</h4>${rows}` : ''}</section>`;
}
