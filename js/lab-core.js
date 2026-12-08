// Lab core: range text -> combo weights, fixed-iteration root solve (deterministic), mix formatting.
// Runs the existing postflop solver (js/postflop/solver.js); no constants stand in for results.
import { createSolver, comboIndex, comboCards } from './postflop/solver.js';
import { createSolver3 } from './postflop/solver3.js';

const RK = '23456789TJQKA';
export function parseRange(text, dead = []) {
  const w = new Float32Array(1326); const d = new Set(dead);
  const add = (r1, r2, kind) => { // kind: 'p' pair, 's', 'o'
    for (let s1 = 0; s1 < 4; s1++) for (let s2 = 0; s2 < 4; s2++) {
      if (kind === 'p' ? !(r1 === r2 && s1 < s2) : (r1 === r2)) continue;
      if (kind === 's' && s1 !== s2) continue; if (kind === 'o' && s1 === s2) continue;
      const a = r1 * 4 + s1, b = r2 * 4 + s2; if (d.has(a) || d.has(b)) continue;
      const i = comboIndex(a, b); if (i >= 0) w[i] = 1;
    }
  };
  const addClass = (hi, lo, suit) => { if (hi === lo) add(hi, lo, 'p'); else { if (suit !== 'o') add(hi, lo, 's'); if (suit !== 's') add(hi, lo, 'o'); } };
  for (const tok of String(text).split(/[\s,;]+/).filter(Boolean)) {
    const m = tok.toUpperCase().match(/^([2-9TJQKA])([2-9TJQKA])([SO]?)(\+?)(?:-([2-9TJQKA])([2-9TJQKA])([SO]?))?$/);
    if (!m) continue;
    let a = RK.indexOf(m[1]), b = RK.indexOf(m[2]); const suit = (m[3] || m[7] || '').toLowerCase();
    if (a < b) [a, b] = [b, a];
    if (a === b) { // pairs
      let lo = a, hi = a;
      if (m[4]) hi = 12; else if (m[5]) { const e = RK.indexOf(m[5]); lo = Math.min(a, e); hi = Math.max(a, e); }
      for (let r = lo; r <= hi; r++) addClass(r, r, '');
    } else {
      if (m[4]) for (let l = b; l < a; l++) addClass(a, l, suit);
      else if (m[5]) { const e = RK.indexOf(m[6]); for (let l = Math.min(b, e); l <= Math.max(b, e); l++) addClass(a, l, suit); }
      else addClass(a, b, suit);
    }
  }
  return w;
}
export const cardsOf = (s) => (String(s).replace(/\s+/g, '').match(/[2-9TJQKA][shdc]/gi) || []).map(x => RK.indexOf(x[0].toUpperCase()) * 4 + 'shdc'.indexOf(x[1].toLowerCase()));

const NAME = { fold: 'Fold', check: 'Check', call: 'Call', bet: 'Bet', raise: 'Raise', allin: 'AllIn' };
// Solve with a fixed iteration count (same inputs -> same numbers), return the acting player's range-weighted root mix.
export function rootMix(input, iters = 600, onProgress) {
  const solver = createSolver(input);
  // B-052: step in chunks so the worker can report progress (same total iterations: same numbers)
  const chunk = Math.max(10, Math.ceil(iters / 20));
  for (let done = 0; done < iters;) { const k = Math.min(chunk, iters - done); solver.step(k); done += k; if (onProgress) onProgress(done, iters); }
  const actions = solver.actionsAt([]);
  const info = solver.nodeInfo([]); const pl = info.player;
  const tot = new Float64Array(actions.length); let wsum = 0;
  const w = input.ranges[pl];
  for (let h = 0; h < 1326; h++) {
    if (!(w[h] > 0)) continue;
    const p = solver.strategyAt([], h); if (!p) continue;
    for (let a = 0; a < actions.length; a++) tot[a] += w[h] * p[a];
    wsum += w[h];
  }
  const byName = new Map();
  actions.forEach((a, i) => byName.set(NAME[a.type] || a.type, (byName.get(NAME[a.type] || a.type) || 0) + tot[i] / (wsum || 1)));
  return { player: pl, mix: roundMix([...byName]), iters, combos: [...w].filter(x => x > 0).length };
}
// integer percents summing to exactly 100 (largest remainder)
export function roundMix(pairs) {
  const s = pairs.reduce((t, [, v]) => t + v, 0) || 1;
  const q = pairs.map(([n, v]) => [n, 100 * v / s]);
  const fl = q.map(([n, v]) => [n, Math.floor(v), v - Math.floor(v)]);
  let rest = 100 - fl.reduce((t, x) => t + x[1], 0);
  [...fl].sort((a, b) => b[2] - a[2]).slice(0, rest).forEach(x => { x[1]++; });
  return fl.map(([n, v]) => [n, v]);
}
export const mixLine = (label, mix) => `${label}: ${mix.map(([n, v]) => `${n} ${v}%`).join('  ')}`;

// ---- per-street node-lock report (turn + river spot) -------------------------------------------
// Range- and reach-weighted action mix of the player to act at `path`.
// B-021 (Lab half): a node that (almost) no hand reaches under the locked/solved strategies keeps a flat placeholder row
// (50/50, 33/33/33); it reports UNREACHED instead of a mix. The solver's rangeAt falls back to a uniform step on a
// zero-reach line, so reach is recomputed here from strategyAt (which returns the lock on locked nodes).
// Reached = both players still hold at least REACH_MIN of their starting range weight.
export const UNREACHED = 'unreached';
export const REACH_MIN = 0.005;
export function reachShare(solver, path, p, w) {
  const r = Float64Array.from(w); let r0 = 0; for (let h = 0; h < 1326; h++) if (r[h] > 0) r0 += r[h];
  if (!(r0 > 0)) return 0;
  for (let i = 0; i < path.length; i++) {
    const pre = path.slice(0, i), info = solver.nodeInfo(pre);
    if (info.type !== 'action' || info.player !== p) continue;
    for (let h = 0; h < 1326; h++) { if (!(r[h] > 0)) continue; const s = solver.strategyAt(pre, h); r[h] *= s ? s[path[i]] : 0; }
  }
  const dead = new Set(solver.nodeInfo(path).board);
  let t = 0; for (let h = 0; h < 1326; h++) { if (!(r[h] > 0)) continue; const [a, b] = comboCards(h); if (!dead.has(a) && !dead.has(b)) t += r[h]; }
  return t / r0;
}
function reached(solver, path, ranges) {
  return [0, 1].every(p => reachShare(solver, path, p, ranges[p]) >= REACH_MIN);
}
function nodeMix(solver, path, ranges) {
  const info = solver.nodeInfo(path);
  if (info.type !== 'action') return null;
  if (ranges && !reached(solver, path, ranges)) return UNREACHED;
  const actions = solver.actionsAt(path), pl = info.player;
  const w = solver.rangeAt(path, pl);
  const tot = new Float64Array(actions.length); let ws = 0;
  for (let h = 0; h < 1326; h++) {
    if (!(w[h] > 0)) continue;
    const p = solver.strategyAt(path, h); if (!p) continue;
    for (let a = 0; a < actions.length; a++) tot[a] += w[h] * p[a];
    ws += w[h];
  }
  if (!(ws > 0)) return ranges ? UNREACHED : null;
  const by = new Map();
  actions.forEach((a, i) => { const n = NAME[a.type] || a.type; by.set(n, (by.get(n) || 0) + tot[i] / ws); });
  return roundMix([...by]);
}
const firstBet = (solver, path) => solver.actionsAt(path).findIndex(a => a.type === 'bet' || a.type === 'allin');
// locks: [{ player, street: 'turn'|'river', bet }] ; board has 4 cards (turn spot). Fixed iterations: deterministic.
export function lockReport(input, locks, iters = 400) {
  const solver = createSolver({ ...input, locks });
  solver.step(iters);
  const R = input.ranges;
  const out = { iters, turn: {}, river: {} };
  out.turn.oop = nodeMix(solver, [], R);
  const tb = firstBet(solver, []);
  if (tb >= 0) out.turn.ipVsBet = nodeMix(solver, [tb], R);
  const tc = solver.actionsAt([]).findIndex(a => a.type === 'check');
  out.turn.ipAfterCheck = nodeMix(solver, [tc], R);
  // river: after check-check on the turn, the first river card that can be dealt
  const cc = solver.actionsAt([tc]).findIndex(a => a.type === 'check');
  if (cc >= 0) {
    const info = solver.nodeInfo([tc, cc]);
    const card = (info.cards || [])[0];
    if (card !== undefined) {
      const base = [tc, cc, card];
      out.river.card = card;
      out.river.oop = nodeMix(solver, base, R);
      const rb = firstBet(solver, base);
      if (rb >= 0) out.river.ipVsBet = nodeMix(solver, [...base, rb], R);
      const rc = solver.actionsAt(base).findIndex(a => a.type === 'check');
      out.river.ipAfterCheck = nodeMix(solver, [...base, rc], R);
    }
  }
  return out;
}

// ---- three-way river solve (solver3): fixed iterations -> deterministic ---------------------------
// Returns each seat's first-decision mix (seat 0 acts first, seat 1 after a check, seat 2 after two checks),
// and the best-response gain per player in % of the pot (how far from stable the average strategies are).
export function threeWaySolve(input, iters, onProgress) {
  const s = createSolver3(input);
  const chunk = 10;
  for (let done = 0; done < iters;) { const k = Math.min(chunk, iters - done); s.step(k); done += k; if (onProgress) onProgress(done, iters); }
  const seats = [0, 1, 2].map(p => {
    const m = s.rootMix(p);
    if (!m) return null;
    const by = new Map();
    for (const a of m) { const n = NAME[a.type] || a.type; by.set(n, (by.get(n) || 0) + a.freq); }
    return roundMix([...by]);
  });
  const g = s.bestResponseGain();
  return { iters, seats, gain: g.gain, combos: [0, 1, 2].map(p => s.combos(p).length), nodes: s.nodeCount };
}

// ---- B-059: one validator for every Lab input (custom solve, node lock, 3-way, stacks) ----------------------------
// Returns a list of plain messages; empty means the spot is fine. Nothing is clamped or replaced silently.
const RANGE_TOK = /^([2-9TJQKA])([2-9TJQKA])([SO]?)(\+?)(?:-([2-9TJQKA])([2-9TJQKA])([SO]?))?$/;
export function badRangeTokens(text) {
  return String(text).split(/[\s,;]+/).filter(Boolean).filter(t => !RANGE_TOK.test(t.toUpperCase()) || (t[0].toUpperCase() === t[1].toUpperCase() && /[so]/i.test(t[2] || '')));
}
export function checkNumber(label, raw, lo, hi, unit = '') {
  const t = String(raw ?? '').trim();
  if (t === '') return `${label} is empty: type a number from ${lo} to ${hi}${unit}.`;
  const v = Number(t);
  if (!Number.isFinite(v)) return `${label} "${t}" is not a number.`;
  if (v < lo || v > hi) return `${label} must be from ${lo} to ${hi}${unit}; you typed ${t}.`;
  return null;
}
export function checkBoard(label, raw, lengths) {
  const t = String(raw ?? '').replace(/\s+/g, '');
  if (!/^([2-9TJQKA][shdc])+$/i.test(t)) return `${label} "${String(raw).trim()}" has text that is not a card. Write cards like Kd7c2h9s4d (rank 2-9, T, J, Q, K, A, then suit s, h, d, c).`;
  const b = cardsOf(t);
  if (new Set(b).size !== b.length) return `${label} has the same card twice.`;
  if (!lengths.includes(b.length)) return `${label} needs ${lengths.join(' or ')} cards; it has ${b.length}.`;
  return null;
}
export function checkRange(label, raw, board) {
  const bad = badRangeTokens(raw);
  if (bad.length) return `${label}: "${bad.slice(0, 3).join('", "')}" is not a hand group. Use groups like AA-TT, AKs, KQo, A5s-A2s, QQ+ (weights like @50% and single combos like AhKh are not supported).`;
  if (!String(raw).trim()) return `${label} is empty.`;
  const all = parseRange(raw, []), live = parseRange(raw, board);
  if (!all.some(x => x > 0)) return `${label} has no hands.`;
  if (!live.some(x => x > 0)) return `${label}: every hand is blocked by the board.`;
  return null;
}
// spot = { board, boardLengths, ranges: [[label, text]...], size, pot, stack } (any field may be left out)
export function validateLab(spot) {
  const err = [];
  if (spot.board != null) { const e = checkBoard(spot.boardLabel || 'Board', spot.board, spot.boardLengths || [3, 4, 5]); if (e) err.push(e); }
  const b = err.length ? [] : cardsOf(spot.board || '');
  for (const [label, text] of spot.ranges || []) { const e = checkRange(label, text, b); if (e) err.push(e); }
  if (spot.size !== undefined) { const e = checkNumber('Bet size', spot.size, 5, 300, ' percent of the pot'); if (e) err.push(e); }
  if (spot.pot !== undefined) { const t = String(spot.pot ?? '').trim(), v = Number(t); if (t === '' || !Number.isFinite(v) || !(v > 0) || v > 1000) err.push(`Pot must be above 0 BB (up to 1000); you typed ${t || 'nothing'}.`); }
  if (spot.stack !== undefined) { const e = checkNumber('Stack', spot.stack, 1, 500, ' BB'); if (e) err.push(e); }
  return err;
}
// 3-way: can the three ranges be dealt at the same time (three hands with no shared card)? Depth-first, stops at the first deal.
export function canDeal3(ws) {
  const L = ws.map(w => { const o = []; for (let i = 0; i < 1326; i++) if (w[i] > 0) o.push(i); return o; });
  const cards = (h) => comboCards(h);
  for (const h0 of L[0]) { const c0 = cards(h0);
    for (const h1 of L[1]) { const c1 = cards(h1); if (c1.some(c => c0.includes(c))) continue;
      for (const h2 of L[2]) { const c2 = cards(h2); if (!c2.some(c => c0.includes(c) || c1.includes(c))) return true; } } }
  return false;
}
