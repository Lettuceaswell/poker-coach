// Solver-based range narrowing for multiway pots (replaces the fixed-percentile narrow() heuristic).
//
// For each postflop street a seat acted on, we solve that street heads-up (seat vs the average range
// of the other live players, js/postflop/solver.js, depth-limited on the flop) and weight every combo
// by the solved probability of the action path the seat actually took, so
//   range'(combo) = range(combo) * P_solver(actions taken | combo).
// That is a Bayesian range update with the solver's strategy as the likelihood. Bets keep value and
// the bluff mix the solve asks for, calls keep what continues, checks drop what would have bet.
//
// Honesty about what is an estimate (returned in `quality`, per street in `streets`):
//   'solver'   the solve ran enough iterations and the whole street's action line mapped onto its tree.
//   'estimate' no solve was usable (too few iterations in the time budget, the line left the tree after
//              a fold by a third player, a degenerate range ...): the old percentile heuristic is applied
//              for that street. Multiway pots are not heads-up: the field is merged into one opponent,
//              so even 'solver' is an approximation of the 3-way equilibrium (js/postflop/solver3.js
//              solves only the river with full trees and is not used here, see LOG.md run 4).
import { createSolver, DEFAULT_SIZES } from './postflop/solver.js';
import { COMBOS, narrow as heuristicNarrow } from './ranges.js';

const STREETS = ['flop', 'turn', 'river'];
const BOARD_N = { flop: 3, turn: 4, river: 5 };
// Per-street solve budgets (ms) and the iteration floor below which a solve is not trusted.
export const DEFAULTS = { totalMs: 1800, maxMs: { flop: 700, turn: 500, river: 350 }, maxIters: 400, minIters: 24, sizes: { ...DEFAULT_SIZES, bet: [0.33, 0.66, 1], raise: [3], maxBets: 3 } };

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function actingOrder(game, seat) { // lower acts first postflop (SB first, button last)
  const n = game.players.length;
  return ((seat - game.button - 1) % n + n) % n;
}

// Pot and effective stack (BB) at the start of `street`, from the action log.
function streetStart(game, street, a, b) {
  const last = {}; // (street, seat) -> final amount before `street`
  for (const h of game.history) { if (h.street === street) break; last[h.street + h.seat] = [h.seat, h.amount]; }
  let pot = 0; const put = new Map();
  for (const [seat, amt] of Object.values(last)) { pot += amt; put.set(seat, (put.get(seat) || 0) + amt); }
  if (game.street === street) pot = game.pot; // exact: everything in before this street's bets
  const stackOf = (s) => game.players[s].stack + game.players[s].totalIn - (put.get(s) || 0);
  return { pot: pot / game.bb, stack: Math.min(stackOf(a), stackOf(b)) / game.bb };
}

function mapAct(opts, a, bb) {
  if (a.type === 'fold') return opts.findIndex(o => o.type === 'fold');
  if (a.type === 'check' || a.type === 'call') return opts.findIndex(o => o.type === 'check' || o.type === 'call');
  let k = -1, best = Infinity;
  opts.forEach((o, i) => {
    if (!['bet', 'raise', 'allin'].includes(o.type)) return;
    const d = a.allIn && o.type === 'allin' ? -1 : Math.abs(Math.log((a.amount / bb) / o.amount));
    if (d < best) { best = d; k = i; }
  });
  return k;
}

function solveStreet(game, street, seat, others, ws, opts) {
  const n = BOARD_N[street];
  if (game.board.length < n) return null;
  const board = game.board.slice(0, n);
  const fieldSeats = others;
  const field = new Float32Array(1326);
  for (const s of fieldSeats) for (let i = 0; i < 1326; i++) field[i] += ws.get(s)[i] / fieldSeats.length;
  const me = ws.get(seat);
  // a seat acting first postflop is OOP (player 0) against the field's earliest-acting member
  const meOop = fieldSeats.every(s => actingOrder(game, seat) < actingOrder(game, s));
  const ranges = meOop ? [me, field] : [field, me];
  const mine = meOop ? 0 : 1;
  const opp = fieldSeats[0];
  const { pot, stack } = streetStart(game, street, seat, opp);
  if (!(pot > 0) || !(stack > 0)) return null;
  if (opts.deadline - now() <= 0) return null;
  let s;
  try { s = createSolver({ board, pot, stack, ranges, sizes: opts.sizes, depthLimited: true }); } catch (e) { return null; }
  const t0 = now(), budget = Math.min(opts.maxMs[street], opts.deadline - t0);
  let iters = 0;
  while (iters < opts.maxIters && now() - t0 < budget) { s.step(2); iters += 2; }
  if (iters < opts.minIters) return { iters, ok: false };
  // walk the street's action line, mapping each action by role (me / field); stop at the first mismatch
  const acts = game.history.filter(h => h.street === street && (h.seat === seat || fieldSeats.includes(h.seat)));
  const path = [], factors = [];
  for (const h of acts) {
    const tab = s.actionsAt(path);
    if (!tab.length) break;
    const info = s.nodeInfo(path);
    const role = h.seat === seat ? mine : 1 - mine;
    if (info.player !== role) {
      if (h.type === 'fold') continue; // a third player folding is not in a heads-up tree
      return { iters, ok: false, partial: factors };
    }
    const k = mapAct(tab, { type: h.type, amount: h.amount, allIn: game.players[h.seat].allIn }, game.bb);
    if (k < 0) return { iters, ok: false, partial: factors };
    if (role === mine) { const st = s.strategyTable(path); factors.push({ k: st.k, probs: st.probs, a: k }); }
    path.push(k);
    if (h.seat !== seat && h.type === 'fold') break;
  }
  return { iters, ok: true, factors };
}

/**
 * Narrow every live seat's combo weights in place, street by street.
 * ws: Map seat -> Float32Array(1326) (preflop range, board cards removed). Returns
 * { quality: 'solver'|'mixed'|'estimate', streets: [{street, seat, source, iters}] }.
 */
export function narrowAllSolved(game, seats, ws, options = {}) {
  const opts = { ...DEFAULTS, ...options, maxMs: { ...DEFAULTS.maxMs, ...(options.maxMs || {}) } };
  const report = [];
  opts.deadline = now() + opts.totalMs; // one wall-clock budget for the whole call: the caller is synchronous
  for (const st of STREETS) {
    if (game.board.length < BOARD_N[st]) break;
    const actors = seats.filter(s => game.history.some(h => h.street === st && h.seat === s && h.type !== 'fold'));
    const before = new Map(seats.map(s => [s, Float32Array.from(ws.get(s))]));
    for (const seat of actors) {
      const others = seats.filter(s => s !== seat);
      const res = others.length ? solveStreet(game, st, seat, others, new Map(seats.map(s => [s, before.get(s)])), opts) : null;
      const w = ws.get(seat);
      if (res && res.ok && res.factors.length) {
        for (const f of res.factors) for (let i = 0; i < 1326; i++) {
          if (!w[i]) continue;
          const p = f.probs[i * f.k + f.a];
          w[i] *= Number.isNaN(p) ? 0 : p;
        }
        if (!w.some(x => x > 0)) w.set(before.get(seat)); // degenerate: keep the pre-street range
        report.push({ street: st, seat, source: 'solver', iters: res.iters });
      } else {
        // labelled fallback: the percentile heuristic restricted to this street
        const sub = { board: game.board, history: game.history.filter(h => h.street === st) };
        heuristicNarrow(sub, seat, w);
        report.push({ street: st, seat, source: 'estimate', iters: res ? res.iters : 0 });
      }
    }
  }
  const kinds = new Set(report.map(r => r.source));
  const quality = !report.length || (kinds.size === 1 && kinds.has('solver')) ? 'solver' : kinds.size === 1 ? 'estimate' : 'mixed';
  return { quality: report.length ? quality : 'solver', streets: report };
}
