// Gauge v4 pinned-tree reference + checker (VAL-G4-005). FROZEN code once v4 is frozen.
//
// A fixture pins its tree as a `spec`:
//   { board:[cards], pot, stack, start?:{bets:[a,b],toAct,nBets?},
//     sizes:{ bet:[pot fractions], raise:[multiples of facing bet], allin:bool, maxBets, allinThreshold },
//     depth:'full' | 'limited' }       // limited: a 3-card board closes at the turn into a 'runout' leaf
// The reference tree below is built from these rules, written here independently of the solver:
//   * OOP (player 0) acts first; no bets => actions [check, bet sizes..., allin]; facing a bet =>
//     [fold, call, raise sizes..., allin]. Bets/raises only while nBets < maxBets.
//   * bet to  = my + max(frac * (pot + puts0 + puts1), 1);  raise to = max(m * oppPut, 2*oppPut - myPut).
//   * a size that is >= stack, or whose added chips exceed allinThreshold * remaining stack, becomes
//     the all-in (amount = stack). Duplicate amounts collapse (first wins, never a fold). Sorted ascending.
//   * raising is offered only if the opponent's put < stack. All-in is offered when remaining > 0 / opp < stack.
//   * check-check or a call closes the street: river => showdown; flop+depth 'limited' => a runout leaf only
//     when the street closes on the TURN (and also on a flop all-in: runout leaf with the 3-card board);
//     all-in (no stack left) before the river => runout leaf; otherwise a chance node whose cards are
//     EVERY card not on the board (isomorphic grouping is a solver-internal detail; the candidate must
//     expose all of them through nodeInfo(path).cards and accept each as a path element).
// checkTree walks reference and candidate in lockstep. Candidate = { nodeInfo(path), actionsAt(path) }
// (the shape of a js/postflop/solver.js solver). strategyTable is read only by checkStrategies.
const EPS = 1e-9, TOL = 1e-6;
const NUM_COMBOS = 1326;
const CC1 = [], CC2 = [];
for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) { CC1.push(a); CC2.push(b); }

export const RIVER_SIZES = Object.freeze({ bet: [0.33, 0.75], raise: [3], allin: true, maxBets: 3, allinThreshold: 0.67 });
export const ONE_SIZE = Object.freeze({ bet: [0.66], raise: [3], allin: true, maxBets: 3, allinThreshold: 0.67 });

function refActions(spec, P, stack, puts, me, nBets) {
  const S = spec.sizes, my = puts[me], opp = puts[1 - me], remaining = stack - my, acts = [];
  const add = (type, amount) => { if (!acts.some(a => Math.abs(a.amount - amount) < TOL && a.type !== 'fold')) acts.push({ type, amount }); };
  const sized = to => (to >= stack - EPS || to - my > S.allinThreshold * remaining) ? stack : to;
  if (opp > my + EPS) {
    acts.push({ type: 'fold', amount: my }, { type: 'call', amount: opp });
    if (opp < stack - EPS && nBets < S.maxBets) {
      const r = S.raise.map(m => sized(Math.max(m * opp, 2 * opp - my)));
      if (S.allin) r.push(stack);
      for (const to of r.sort((a, b) => a - b)) add(to >= stack - EPS ? 'allin' : 'raise', to);
    }
  } else {
    acts.push({ type: 'check', amount: my });
    if (remaining > EPS && nBets < S.maxBets) {
      const potNow = P + puts[0] + puts[1];
      const l = S.bet.map(f => sized(my + Math.max(f * potNow, 1)));
      if (S.allin) l.push(stack);
      for (const to of l.sort((a, b) => a - b)) add(to >= stack - EPS ? 'allin' : 'bet', to);
    }
  }
  return acts;
}

function startOf(spec) {
  const st = spec.start || {};
  const bets = st.bets ? [+st.bets[0] || 0, +st.bets[1] || 0] : [0, 0];
  let toAct = st.toAct ?? (bets[0] > bets[1] ? 1 : 0);
  if (bets[0] !== bets[1] && bets[toAct] > bets[1 - toAct]) toAct = 1 - toAct;
  const nBets = st.nBets ?? (Math.max(...bets) === 0 ? 0 : Math.min(...bets) > 0 ? 2 : 1);
  const checks = (bets[0] === 0 && bets[1] === 0 && toAct === 1) ? 1 : 0;
  return { bets, toAct, nBets, checks };
}

function closed(spec, board, P, stack, matched) { // street closes: returns terminal descriptor or chance descriptor
  const P2 = P + 2 * matched, s2 = stack - matched;
  if (board.length === 5) return { type: 'showdown', board };
  if (s2 <= EPS || (spec.depth === 'limited' && board.length === 4)) return { type: 'runout', board };
  return { type: 'chance', board, pot: P2, stack: s2 };
}

// Reference node: {type, board, player?, pot?, stack?, bets?, actions?, kid(i)->node, cards?, deal(c)->node}
function actNode(spec, board, P, stack, puts, toAct, nBets, checks) {
  const actions = refActions(spec, P, stack, puts, toAct, nBets), me = toAct, op = 1 - me;
  return {
    type: 'action', board, player: me, pot: P, stack, bets: puts.slice(), actions,
    kid(i) {
      const a = actions[i];
      switch (a.type) {
        case 'fold': return { type: 'fold', board };
        case 'check': return checks >= 1 ? term(spec, closed(spec, board, P, stack, puts[me])) : actNode(spec, board, P, stack, puts, op, nBets, 1);
        case 'call': return term(spec, closed(spec, board, P, stack, puts[op]));
        default: { const np = puts.slice(); np[me] = a.amount; return actNode(spec, board, P, stack, np, op, nBets + 1, 0); }
      }
    },
  };
}
function term(spec, d) {
  if (d.type !== 'chance') return d;
  const onBoard = new Set(d.board), cards = [];
  for (let c = 0; c < 52; c++) if (!onBoard.has(c)) cards.push(c);
  return { type: 'chance', board: d.board, cards, deal: c => actNode(spec, [...d.board, c], d.pot, d.stack, [0, 0], 0, 0, 0) };
}

/** Build the reference tree for a spec: returns the root reference node (lazy children). */
export function buildReference(spec) {
  const board = Array.from(spec.board);
  if (board.length < 3 || board.length > 5) throw new Error('spec board must have 3-5 cards');
  const s = startOf(spec);
  return actNode(spec, board, +spec.pot, +spec.stack, s.bets, s.toAct, s.nBets, s.checks);
}

const sameSet = (a, b) => a.length === b.length && [...a].sort((x, y) => x - y).every((v, i) => v === [...b].sort((x, y) => x - y)[i]);
const near = (a, b) => Math.abs(a - b) <= TOL;

/**
 * Compare the candidate against the reference tree below `rootPath` (candidate path of the spot root).
 * Returns { ok, nodes, firstDiff } where firstDiff = { path, what, expected, got } (path relative to rootPath
 * with chance cards as card numbers and action indices as indices) or null. `maxNodes` guards runaway trees.
 */
export function checkTree(candidate, spec, rootPath = [], opts = {}) {
  const maxNodes = opts.maxNodes ?? 2e6;
  let nodes = 0, firstDiff = null;
  const bad = (path, what, expected, got) => { if (!firstDiff) firstDiff = { path: path.slice(), what, expected, got }; return false; };
  const full = p => rootPath.concat(p);
  function walk(ref, path) {
    if (++nodes > maxNodes) return bad(path, 'node-limit', maxNodes, '>');
    let info;
    try { info = candidate.nodeInfo(full(path)); } catch (e) { return bad(path, 'nodeInfo-throws', 'node', String(e.message || e)); }
    if (!info || info.type !== ref.type) return bad(path, 'type', ref.type, info && info.type);
    if (!sameSet(info.board || [], ref.board)) return bad(path, 'board', ref.board, info.board);
    let acts;
    try { acts = candidate.actionsAt(full(path)) || []; } catch (e) { return bad(path, 'actionsAt-throws', 'actions', String(e.message || e)); }
    if (ref.type === 'action') {
      if (info.player !== ref.player) return bad(path, 'player', ref.player, info.player);
      if (!near(info.pot, ref.pot)) return bad(path, 'pot', ref.pot, info.pot);
      if (!near(info.stack, ref.stack)) return bad(path, 'stack', ref.stack, info.stack);
      if (!info.bets || !near(info.bets[0], ref.bets[0]) || !near(info.bets[1], ref.bets[1])) return bad(path, 'bets', ref.bets, info.bets);
      if (acts.length !== ref.actions.length) return bad(path, 'action-count', ref.actions.map(a => a.type + '@' + a.amount), acts.map(a => a.type + '@' + a.amount));
      for (let i = 0; i < acts.length; i++) {
        if (acts[i].type !== ref.actions[i].type || !near(acts[i].amount, ref.actions[i].amount)) return bad(path, 'action', ref.actions[i], acts[i]);
      }
      for (let i = 0; i < acts.length; i++) if (!walk(ref.kid(i), path.concat(i))) return false;
      return true;
    }
    if (acts.length) return bad(path, 'terminal-has-actions', 0, acts.length);
    if (ref.type === 'chance') {
      if (!Array.isArray(info.cards) || !sameSet(info.cards, ref.cards)) return bad(path, 'chance-cards', ref.cards, info.cards);
      for (const c of ref.cards) if (!walk(ref.deal(c), path.concat(c))) return false;
    }
    return true;
  }
  const ok = walk(buildReference(spec), []);
  return { ok: ok && !firstDiff, nodes, firstDiff };
}

/**
 * Strategy validity (VAL-G4-005): at every acting node of the pinned tree, every combo with positive
 * range weight that is not blocked by the board/dealt cards must have a finite, >=0 row summing to 1 +-1e-6.
 * ranges = [Float32Array|Float64Array(1326) oop, ip] or [[idx, w]...] lists. candidate needs strategyTable.
 * Returns { ok, firstBad, rows } (firstBad = { path, player, combo, what }).
 */
export function checkStrategies(candidate, spec, ranges, rootPath = [], opts = {}) {
  const W = ranges.map(r => {
    if (r instanceof Float32Array || r instanceof Float64Array || (Array.isArray(r) && typeof r[0] === 'number')) return r;
    const w = new Float64Array(NUM_COMBOS); for (const [i, x] of r) w[i] = x; return w;
  });
  let rows = 0, firstBad = null;
  const bad = (path, player, combo, what) => { if (!firstBad) firstBad = { path: path.slice(), player, combo, what }; };
  const full = p => rootPath.concat(p);
  function walk(ref, path) {
    if (firstBad) return;
    if (ref.type === 'chance') { for (const c of ref.cards) { walk(ref.deal(c), path.concat(c)); if (firstBad) return; } return; }
    if (ref.type !== 'action') return;
    let tab;
    try { tab = candidate.strategyTable(full(path)); } catch (e) { return bad(path, ref.player, -1, 'strategyTable throws: ' + (e.message || e)); }
    const A = ref.actions.length, p = ref.player;
    if (!tab || tab.k !== A || !tab.probs || tab.probs.length < NUM_COMBOS * A) return bad(path, p, -1, 'strategyTable shape');
    const blocked = new Set(ref.board);
    for (let i = 0; i < NUM_COMBOS; i++) {
      if (!(W[p][i] > 0) || blocked.has(CC1[i]) || blocked.has(CC2[i])) continue;
      let s = 0;
      for (let a = 0; a < A; a++) {
        const v = tab.probs[i * A + a];
        if (!Number.isFinite(v) || v < 0) { bad(path, p, i, `entry ${a} = ${v}`); return; }
        s += v;
      }
      if (Math.abs(s - 1) > TOL) { bad(path, p, i, `row sum ${s}`); return; }
      rows++;
    }
    for (let a = 0; a < A; a++) { walk(ref.kid(a), path.concat(a)); if (firstBad) return; }
  }
  walk(buildReference(spec), []);
  return { ok: !firstBad, firstBad, rows };
}

/**
 * Speed-category hook (speed-worker.js): verify the SHIPPED solver object against the pinned tree for this spot.
 * The pinned spec is fixed by the gauge, not read from the candidate: flop/turn use ONE_SIZE, river RIVER_SIZES;
 * a 3-card board is depth-limited, 4/5-card boards are full. Returns { ok, nodes, rows, firstDiff?, firstBad? }.
 */
export async function verify(solver, spot, input) {
  const board = input.board;
  const spec = { board, pot: input.pot, stack: input.stack, sizes: board.length === 5 ? RIVER_SIZES : ONE_SIZE, depth: board.length === 3 ? 'limited' : 'full' };
  const t = checkTree(solver, spec);
  if (!t.ok) return { ok: false, stage: 'tree', nodes: t.nodes, firstDiff: t.firstDiff };
  const s = checkStrategies(solver, spec, input.ranges);
  return { ok: s.ok, stage: 'strategies', nodes: t.nodes, rows: s.rows, firstBad: s.firstBad };
}
