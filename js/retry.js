// Play it again (GD-91, GD-99, GD-109): the hands at the loose table that cost him the most, played again before the answer shows.
// ROADMAP phase F (the why he rereads) and C (learning from a miss). The number: how often he misses the same decision again.
// The first try keeps its grade. A retry is practice: no rating, no drill schedule, no table record; only its own small log.
//   pc-retry-v1 {v:1, t:{'<hand time>:<decision>': {n, ok, at, bb}}}    n tries, ok = the last one was right, bb = what the first try cost
// Rests: a mistake waits GAP_MS before it comes back (a second look works after a gap, not at once: E4 in research/game-design), a missed
// retry waits a day, and after MAX_TRIES or DAYS it is left alone. Pure except the log: no DOM.
import { rebuild } from './rebuild-spot.js';
import { posOf } from './felt.js';
export const KEY = 'pc-retry-v1';
export const GAP_MS = 10 * 60000, DAY = 86400000, DAYS = 14, MAX_TRIES = 3, SET = 3, KEEP = 300;
const RK = '23456789TJQKA', SU = 'shdc';
const cs = (c) => (typeof c === 'number' ? RK[c >> 2] + SU[c & 3] : c);
export function load(st = globalThis.localStorage) { try { const o = JSON.parse(st.getItem(KEY)); if (o && o.v === 1 && o.t) return o; } catch { /* fresh */ } return { v: 1, t: {} }; }
export function note(id, ok, bb, now = Date.now(), st = globalThis.localStorage) {
  const o = load(st), e = o.t[id] || { n: 0 };
  o.t[id] = { n: e.n + 1, ok: !!ok, at: now, bb: Math.round(bb * 10) / 10 };
  const ks = Object.keys(o.t); if (ks.length > KEEP) ks.sort((a, b) => o.t[a].at - o.t[b].at).slice(0, ks.length - KEEP).forEach(k => delete o.t[k]);
  try { st.setItem(KEY, JSON.stringify(o)); } catch { /* memory only */ }
}
// his own firm, priced mistake with its options kept
export const costly = (d) => !!(d && d.street !== 'preflop' && d.answerKind === 'table' && !d.auto && !d.assisted && d.br && d.br.tier === 'mistake' && !d.br.dep && !d.br.est && d.br.lossBB > 0
  && Array.isArray(d.br.opts) && d.br.opts.length > 1 && d.br.opts.some(o => o.k === d.br.pick));
// the stored decision as a practice spot (js/club-lessons-ui.js showPost), or null when the hand can't be rebuilt exactly
export function spotOf(h, i) {
  const d = h.decisions[i]; let r; try { r = rebuild(h).spots.find(x => x.d === d); } catch { return null; }
  if (!r || !r.ok || !r.spot) return null;
  const S = r.spot, reads = Object.entries(d.br.posterior || {}).filter(([s]) => S.live.includes(+s)).map(([s, m]) => { const [a, b] = Object.entries(m).sort((x, y) => y[1] - x[1]);
    return { seat: +s, pos: posOf(S, +s), arch: a[0], p: a[1], ...(b ? { arch2: b[0], p2: b[1] } : {}) }; });
  return { id: `${h.t}:${i}`, set: 'retry', street: d.street, nPlayers: S.live.length, board: S.board.map(cs), hand: S.hero.map(cs), pot: d.pot, toCall: d.toCallBB || 0, line: d.line, leak: d.postLeak || null,
    opts: d.br.opts.map(o => ({ key: o.k, label: o.l, bb: o.bb, lo: o.lo, hi: o.hi })), pick: d.br.pick, close: false, reason: (d.rs && d.rs.line) || '', reads, _spot: S, was: { key: d.br.chosen, bb: d.br.lossBB, no: h.no } };
}
// one set a day on Home, so "Done for today" still comes; My hands always has the rest
export const setToday = (now = Date.now(), log = load()) => { const d = new Date(now).toDateString(); return Object.values(log.t).some(e => new Date(e.at).toDateString() === d); };
// up to n spots, the costliest first, one a hand. skip(h, d): a grade still waiting to be checked again is not taught from
export function due(hands, { now = Date.now(), n = SET, log = load(), skip = () => false } = {}) {
  const c = [];
  for (const h of hands || []) {
    if (!h || !h.t || now - h.t < GAP_MS || now - h.t > DAYS * DAY) continue;
    let top = null;
    (h.decisions || []).forEach((d, i) => { if (!costly(d) || skip(h, d)) return; const e = log.t[`${h.t}:${i}`]; if (e && (e.ok || e.n >= MAX_TRIES || now - e.at < DAY)) return; if (!top || d.br.lossBB > top.bb) top = { h, i, bb: d.br.lossBB }; });
    if (top) c.push(top);
  }
  const out = [];
  for (const x of c.sort((a, b) => b.bb - a.bb)) { const sp = spotOf(x.h, x.i); if (sp) out.push(sp); if (out.length >= n) break; }
  return out;
}
