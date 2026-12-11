// Turns solver data and ranges into coaching: the "why" facts, range grids, where your
// hand sits in your range, board reads, blockers. Everything is computed, nothing invented.
import { mapSpot, treeFor, strategyAt, handClass, className, reachAt } from './coach.js';
import { POSITIONS, STACK } from './preflop-tree.js';
import { preflopRanges, toCombos, narrow, equityVsRanges, strengthTable, COMBOS } from './ranges.js';
import { EQ_VS_RANDOM } from './strength.js';
import { preflopNameOfClass, rangeStrengthWords } from './handclass.js';
import { rankOf, suitOf, evalHand, category } from './cards.js';
import { diffDir, buckets } from './answers.js';
import { diffLine } from './reason.js';

const RN = ['Twos', 'Threes', 'Fours', 'Fives', 'Sixes', 'Sevens', 'Eights', 'Nines', 'Tens', 'Jacks', 'Queens', 'Kings', 'Aces'];
const COMBOS169 = Array.from({ length: 169 }, (_, c) => { const x = Math.floor(c / 13), y = c % 13; return x === y ? 6 : x > y ? 4 : 12; });
const pct = (x) => `${Math.round(x * 100)}%`;
const bb = (game, chips) => { const v = chips / game.bb; return Number.isInteger(v) ? `${v}` : v.toFixed(1); };

// ---------- preflop ----------
// Mix per class at a tree node: [{t, freq}]
export function nodeMixes(strat, node) {
  return Array.from({ length: 169 }, (_, c) => {
    const p = strategyAt(strat, node, c);
    return p ? node.acts.map((a, i) => ({ t: a.t, to: a.to, freq: p[i] })) : null;
  });
}

// Share of all hands that continue (don't fold) at this node, combo-weighted
function playShare(mixes) {
  let w = 0, t = 0;
  mixes.forEach((m, c) => { if (!m) return; const f = m.filter(x => x.t !== 'f').reduce((s, x) => s + x.freq, 0); w += COMBOS169[c] * f; t += COMBOS169[c]; });
  return t ? w / t : 0;
}

// preflop action before the hero's decision: raises, and limps made while the pot was still unopened
function preflopBefore(game) {
  const before = [];
  for (const h of game.history) { if (h.street !== 'preflop') break; before.push(h); }
  const raises = [], limps = [];
  for (const h of before) { if (h.type === 'raise') raises.push(h); else if (h.type === 'call' && h.amount <= game.bb && !raises.length) limps.push(h); }
  return { raises, limps };
}

function situation(game, heroSeat) {
  const labels = game.positions();
  const { raises, limps } = preflopBefore(game);
  if (!raises.length) return limps.length ? `${limps.length} limper${limps.length > 1 ? 's' : ''} in, the pot is unopened` : 'Folded to you';
  const last = raises[raises.length - 1];
  const who = labels[last.seat];
  const word = raises.length === 1 ? 'open' : raises.length === 2 ? '3-bet' : raises.length === 3 ? '4-bet' : 'raise';
  const mine = raises.some(r => r.seat === heroSeat);
  return `Facing ${mine && raises.length >= 2 ? 'a ' : who + "'s "}${word}${mine && raises.length >= 2 ? ` from ${who}` : ''} to ${bb(game, last.amount)} BB`;
}

// Blockers: how much of a villain's premium hands your cards remove
function blockerFact(cards) {
  const ranks = cards.map(rankOf);
  const out = [];
  if (ranks.includes(12) && ranks[0] !== ranks[1]) out.push('your ace halves their AA combos and cuts AK by a quarter');
  else if (ranks.includes(11) && ranks[0] !== ranks[1]) out.push('your king halves their KK combos and cuts AK by a quarter');
  return out.length ? `Blockers: ${out[0]}.` : '';
}

// Everything the coach panel needs for a preflop decision.
// chosen ('f'|'c'|'r', optional): the action he took, when known (the logged record). B-022: each bullet is keyed on the spot:
// the price only when there is a raise to call, or limpers he actually over-limped behind (the big blind's posted chips are
// not a call in an unopened pot); the dead-money limper bullet only in an unopened pot with limpers in.
export function preflopDetail(game, heroSeat, strat, chosen = null) {
  const m = mapSpot(game);
  if (!m.node || !strat) return null;
  const hero = game.players[heroSeat];
  const cls = handClass(hero.cards);
  const mixes = nodeMixes(strat, m.node);
  const reach = reachAt(strat, n0(game), m.path, m.node.p);
  const mine = mixes[cls] || [];
  const facts = [];
  const n = game.players.filter(p => !p.out).length;
  const pos = game.positions()[heroSeat];
  facts.push(`${pos} · ${situation(game, heroSeat)}.`);
  const share = playShare(mixes.map((m, c) => (reach[c] >= 0.05 ? m : null)));
  facts.push(`From ${pos} here the solver plays ${pct(share)} of hands.`);

  // where this hand sits among the hands that play
  const played = [...Array(169).keys()].filter(c => reach[c] >= 0.05 && mixes[c] && mixes[c].filter(x => x.t !== 'f').reduce((s, x) => s + x.freq, 0) >= 0.5)
    .sort((a, b) => EQ_VS_RANDOM[b] - EQ_VS_RANDOM[a]);
  // HEAL W1-WIRE (B-206, B-168; the W1-HAND hand-off): hands are named in words by handclass.js ("pocket kings", "ace-king suited"),
  // and a hand near the top says where it ranks, not a share that reads as if kings were a top-18% hand
  const name = preflopNameOfClass(cls), Name = name.charAt(0).toUpperCase() + name.slice(1);
  const k = played.indexOf(cls);
  if (k >= 0) {
    const top = (k + 1) / played.length;
    facts.push(top <= 0.34 ? rangeStrengthWords(cls, top, name)
      : top >= 0.8 ? `${Name} is near the bottom of that range: one of the weakest hands that still plays.`
      : `${Name} sits in the middle of that range.`);
  } else if (played.length) {
    const weakest = played[played.length - 1];
    facts.push(`${Name} is outside the playing range; the weakest hand that plays here is ${preflopNameOfClass(weakest)}.`);
  }
  // mixed strategy
  const byT = {}; mine.forEach(x => { byT[x.t] = (byT[x.t] || 0) + x.freq; });
  const topF = Math.max(0, ...Object.values(byT));
  if (topF < 0.85 && topF > 0) facts.push('Mixed spot: the options are close in value, so the solver splits them and the die picks.');

  // facing a raise: price vs equity against their range
  const L = game.legal();
  let eqOut = null, needOut = null;
  const { raises: rz, limps: lz } = preflopBefore(game);
  const facingRaise = rz.length > 0 && rz[rz.length - 1].seat !== heroSeat;
  const overLimp = !rz.length && lz.length > 0 && chosen === 'c';
  if (L.toCall > 0 && (facingRaise || overLimp)) {
    const need = L.toCall / (game.totalPot + L.toCall);
    needOut = need;
    const raisers = game.history.filter(h => h.street === 'preflop' && h.type === 'raise');
    const agg = raisers.length ? raisers[raisers.length - 1].seat : null;
    if (agg !== null && agg !== heroSeat) {
      const { ranges } = preflopRanges(game, strat);
      const vr = toCombos(ranges.get(agg), hero.cards);
      const eq = equityVsRanges(hero.cards, [], [vr], 500);
      eqOut = eq;
      if (eq !== null) facts.push(`Price: you need ${pct(need)} to call; ${name} has ${pct(eq)} against ${game.positions()[agg]}'s range (before position effects).`);
    } else facts.push(`Price: you need ${pct(need)} to call.`);
  }
  if (m.limpers > 0 && !rz.length) facts.push('The solved tree has no limps, so this grid is the open range with the limper treated as dead money; raise a bit bigger (+1 BB per limper).');
  const bl = blockerFact(hero.cards);
  if (bl) facts.push(bl);
  if (reach[cls] < 0.05) facts.push(`The solver would almost never have ${name} here after your earlier action, so this spot has little data; treat the mix as rough.`);
  return { node: m.node, n, mixes, cls, facts, quality: m.quality, why: m.why, pos, eq: eqOut, need: needOut, reach, path: m.path };
}

const n0 = (game) => game.players.filter(p => !p.out).length;

// B-060: this street's action before his decision, as one line ("BTN bets 5 into 12 · CO raises to 15"). Amounts in BB.
// Preflop folds are left out (an 8-handed fold parade says nothing); postflop folds stay. His own earlier action reads "you".
export function streetLine(game, heroSeat) {
  const labels = game.positions(), bbv = game.bb;
  const f = (chips) => { const v = chips / bbv; return Number.isInteger(v) ? `${v}` : (+v.toFixed(1)).toString(); };
  const pre = game.street === 'preflop';
  const acts = game.history.filter(h => h.street === game.street);
  const contrib = new Map(); // street chips per seat, replayed from the history
  if (pre) { if (game.sbI != null) contrib.set(game.sbI, Math.min(game.sb, game.players[game.sbI].totalIn)); if (game.bbI != null) contrib.set(game.bbI, Math.min(bbv, game.players[game.bbI].totalIn)); }
  const streetStart = game.totalPot - game.players.reduce((t, p) => t + p.bet, 0);
  let cur = pre ? bbv : 0, folds = 0;
  const parts = [];
  for (const h of acts) {
    const who = h.seat === heroSeat ? 'you' : labels[h.seat];
    const potNow = streetStart + [...contrib.values()].reduce((t, x) => t + x, 0);
    if (h.type === 'fold') { if (pre) folds++; else parts.push(`${who} fold${who === 'you' ? '' : 's'}`); }
    else if (h.type === 'check') parts.push(`${who} check${who === 'you' ? '' : 's'}`);
    else if (h.type === 'call') parts.push(pre && cur <= bbv ? `${who} limp${who === 'you' ? '' : 's'}` : `${who} call${who === 'you' ? '' : 's'} ${f(h.amount)}`);
    else if (h.type === 'raise') {
      parts.push(!pre && cur === 0 ? `${who} bet${who === 'you' ? '' : 's'} ${f(h.amount)} into ${f(potNow)}` : `${who} raise${who === 'you' ? '' : 's'} to ${f(h.amount)}`);
      cur = Math.max(cur, h.amount);
    }
    if (h.type !== 'fold' && h.type !== 'check') contrib.set(h.seat, h.amount);
  }
  if (!parts.length) return pre ? (folds || !acts.length ? 'folded to you' : '') : 'you act first';
  return parts.join(' · ');
}
// His own action, for the end of that line
export function heroActWords(d) {
  if (d.chosen === 'f') return 'you fold';
  if (d.chosen === 'c') return d.facing ? 'you call' : 'you check';
  if (d.size) return `you ${(d.sizeWord || (d.street === 'preflop' ? 'Raise to' : 'Bet')).toLowerCase()} ${+d.size.toFixed(1)}${d.sizePct != null ? ` (${d.sizePct}%)` : ''}`;
  return d.facing ? 'you raise' : 'you bet';
}
// The replay row's one line: what happened before him on this street, then what he did. Old records (no rec.line) use only
// what they stored exactly: the bet he faced and the pot including it, or whether he was first in / checked to.
export function replayLine(d) {
  let before = d.line;
  if (before == null) {
    const m = /^Facing (?:(.+?)'s|a) (raise|bet) to ([\d.]+) BB · [\d.]+ BB to call into a ([\d.]+) BB pot/.exec(d.facingText || '');
    if (m) before = `${m[1] || 'a player'} ${m[2] === 'bet' ? 'bets' : 'raises to'} ${m[3]} (pot ${m[4]} with it)`;
    else if (d.street === 'preflop') before = d.sit === 'first in' ? 'folded to you' : d.sit === 'vs limpers' ? 'limpers in' : '';
    else before = d.firstAct ? 'you act first' : d.facing ? 'facing a bet' : d.firstAct === false ? 'checked to you' : '';
  }
  const mine = heroActWords(d);
  return before && before !== 'you act first' ? `${before} · ${mine}` : mine;
}

// ---------- B-061: why the table answer differs, from the model's own numbers ----------
// The old reason was one canned sentence per direction ("calls too much ... so raise more"), which could argue against the pick.
// This one reads the pool model's per-seat widths on the actual line: how wide the raiser is here (vs this table and Balanced),
// and how often they fold to his raise. A cause is stated only when those numbers support it; otherwise it says what they are
// and that the players still to act account for the rest. Pure: strategies in, { dir, text } out (dir = answers.diffDir).
const widthOf = (reach) => { let w = 0; for (let c = 0; c < 169; c++) w += COMBOS169[c] * reach[c]; return w / 1326; };
// One action's share of the FULL row. The pool tree has extra limp columns after the base ones; strategyAt() on a base node
// reads only the base columns and renormalises, which would drop the pool's limps and inflate its open width.
function fullShare(strat, node, c, ai) {
  const off = strat.offsets[node.id]; if (!(off >= 0)) return null;
  const K = strat.kx ? strat.kx[node.id] : node.acts.length;
  let sum = 0; for (let i = 0; i < K; i++) sum += strat.data[off + c * K + i];
  const j = strat.colOf ? strat.colOf(node.id, node.acts[ai]) : ai; // HEAL A-SHIP2: pool rows are in pool-tree column order
  if (j < 0) return 0;
  return sum ? strat.data[off + c * K + j] / sum : 1 / K;
}
function reachFull(strat, tree, path, p) {
  const r = new Float32Array(169).fill(1);
  for (const st of path) { if (st.p !== p) continue; const nd = tree.nodes[st.id]; for (let c = 0; c < 169; c++) { const x = nd ? fullShare(strat, nd, c, st.ai) : 0; r[c] *= x == null ? 0 : x; } }
  return r;
}
function foldShare(strat, node, reach) {
  const fi = node.acts.findIndex(a => a.t === 'f'); if (fi < 0) return null;
  let a = 0, t = 0;
  for (let c = 0; c < 169; c++) { const w = COMBOS169[c] * reach[c]; if (!w) continue; const p = fullShare(strat, node, c, fi); if (p == null) continue; a += w * p; t += w; }
  return t ? a / t : null;
}
const ACTW = { raise: 'raises', call: 'calls', fold: 'folds' };
export function exploitReason({ n, path, nodeId, tbl, bal }, balStrat, poolStrat) {
  const d = diffDir(tbl, bal);
  if (!d) { const L = diffLine(tbl, bal); return { dir: 'same', text: L.text }; } // HEAL W2-DECIDER B-204: agree only when action AND size agree
  const head = `The table answer ${ACTW[d.act]} ${pct(buckets(tbl)[d.act])} of the time here (Balanced: ${pct(buckets(bal)[d.act])}).`;
  const tree = n ? treeFor(n) : null, node = tree && nodeId != null ? tree.nodes[nodeId] : null;
  if (!node || !path || !balStrat || !poolStrat) return { dir: d.dir, text: head };
  const heroP = node.p, labels = POSITIONS[n] || [];
  let agg = null, raisesBefore = 0;
  path.forEach((s, i) => { const nd = tree.nodes[s.id]; const a = nd && nd.acts[s.ai]; if (a && a.t === 'r') { raisesBefore++; if (s.p !== heroP) agg = { p: s.p, k: raisesBefore, i }; } });
  if (!agg) return { dir: d.dir, text: head };
  const rB = reachFull(balStrat, tree, path, agg.p), rP = reachFull(poolStrat, tree, path, agg.p);
  const wB = widthOf(rB), wP = widthOf(rP);
  const who = labels[agg.p] || 'The raiser';
  const verb = agg.k === 1 ? 'opens' : agg.k === 2 ? '3-bets' : agg.k === 3 ? '4-bets' : 'raises';
  const parts = [head, `This table's ${who} ${verb} ${pct(wP)} of hands here (Balanced: ${pct(wB)}).`];
  // how the raiser answers his raise (players in between fold): the source of a raise's value
  let fB = null, fP = null;
  const ri = node.acts.reduce((best, a, i) => (a.t === 'r' && a.to < STACK && (best < 0 || a.to < node.acts[best].to) ? i : best), -1);
  if (ri >= 0 && (d.act === 'raise' || d.act === 'fold' || d.act === 'call')) {
    let nd = tree.nodes[node.acts[ri].next], guard = 0;
    while (nd && !nd.term && nd.p !== agg.p && guard++ < 10) { const f = nd.acts.find(a => a.t === 'f'); if (!f) { nd = null; break; } nd = tree.nodes[f.next]; }
    if (nd && !nd.term && nd.p === agg.p) { fB = foldShare(balStrat, nd, rB); fP = foldShare(poolStrat, nd, rP); }
    if (fB != null && fP != null) parts.push(`Against your raise they fold ${pct(fP)} (Balanced: ${pct(fB)}).`);
  }
  const wider = wP > wB * 1.15, tighter = wP < wB * 0.87;
  const foldLess = fB != null && fP < fB - 0.05, foldMore = fB != null && fP > fB + 0.05;
  let cause = '';
  if (d.dir === 'more-raise') cause = foldLess ? 'So the extra raises are for value: worse hands keep paying you, while pure bluffs gain less.' : foldMore ? 'So a raise wins the pot right away more often.' : wider ? 'Their hands are wider and weaker, so more of yours are ahead of them.' : '';
  else if (d.dir === 'less-raise') cause = foldLess ? 'They fold less to a raise, so bluff-raises lose and only strong hands should raise.' : tighter ? 'Their hands are stronger, so fewer of yours raise for value.' : '';
  else if (d.dir === 'more-call') cause = wider ? 'Their hands are wider and weaker, so more of yours can call.' : '';
  else if (d.dir === 'less-call') cause = tighter ? 'Their hands are stronger, so the close calls lose.' : foldMore ? 'They fold to a raise more often, so raising beats calling.' : '';
  else if (d.dir === 'more-fold') cause = tighter ? 'Their hands are stronger than Balanced assumes, so fold more.' : '';
  else if (d.dir === 'less-fold') cause = wider ? 'Their hands are wider and weaker, so fold less.' : foldMore ? 'They fold to a raise more often, so raise instead of folding.' : '';
  parts.push(cause || 'These numbers alone do not explain the change: the players still to act account for the rest.');
  return { dir: d.dir, text: parts.join(' ') };
}
export const exploitReasonHTML = (r) => `<p class="why-diff" data-why-diff data-dir="${r.dir}">${r.text}</p>`;

// B-022 for stored records (facts were baked into old records): does a price apply to this logged decision?
// Postflop: he faced a bet. Preflop: he faced a raise, or called behind limpers. First-in (incl. the SB completing) never.
export function priceApplies(d) {
  if (!d || d.need == null || !d.facing) return false;
  if (d.street !== 'preflop') return true;
  if (!d.sit) return true;
  if (d.sit === 'first in') return false;
  if (d.sit === 'vs limpers') return d.chosen === 'c';
  return true;
}
// Stored preflop facts minus the bullets that don't fit the spot (old records kept them all).
export function factsFor(d) {
  if (!d || !d.facts) return [];
  return d.facts.filter(f => {
    if (/^Price:/.test(f)) return priceApplies(d);
    if (/^The solved tree has no limps/.test(f)) return d.sit ? d.sit === 'vs limpers' : true;
    return true;
  });
}

// Rebuild a stored preflop decision's grid (for replays)
export function storedPreflopGrid(strategies, rec) {
  const S = strategies[rec.n];
  if (!S || !S.strat || rec.nodeId == null) return null;
  const node = treeFor(rec.n).nodes[rec.nodeId];
  return { mixes: nodeMixes(S.strat, node), reach: rec.path ? reachAt(S.strat, rec.n, rec.path, node.p) : null };
}

// ---------- postflop ----------
export function boardTags(board) {
  const tags = [];
  const ranks = board.map(rankOf), suits = board.map(suitOf);
  const sc = [0, 0, 0, 0]; suits.forEach(s => sc[s]++);
  const maxS = Math.max(...sc);
  tags.push(maxS >= 3 ? (board.length === 3 ? 'monotone' : 'flush possible') : maxS === 2 ? 'two-tone' : 'rainbow');
  if (new Set(ranks).size < ranks.length) tags.push('paired');
  const u = [...new Set(ranks)].sort((a, b) => a - b);
  let conn = 0;
  for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) if (u[j] - u[i] <= 4) conn++;
  if (u.includes(12)) for (const r of u) if (r <= 3) conn++;
  tags.push(conn >= 3 ? 'connected' : conn >= 1 ? 'some straight draws' : 'disconnected');
  const hi = Math.max(...ranks);
  tags.push(hi === 12 ? 'ace-high' : hi >= 9 ? 'broadway-high' : 'low');
  const wet = (maxS >= 2 ? 1 : 0) + (conn >= 2 ? 1 : 0);
  tags.unshift(wet >= 2 ? 'wet' : wet === 0 ? 'dry' : 'semi-wet');
  return tags;
}

export function draws(hole, board) {
  const out = [];
  if (board.length >= 5) return out;
  const all = [...hole, ...board];
  const sc = [0, 0, 0, 0]; all.forEach(c => sc[suitOf(c)]++);
  const fs = sc.findIndex(x => x === 4);
  if (fs >= 0 && hole.some(c => suitOf(c) === fs)) out.push('a flush draw (9 outs)');
  const ranks = new Set(all.map(rankOf)); if (ranks.has(12)) ranks.add(-1);
  const made = category(evalHand(all.length >= 5 ? all : [...all])) >= 4;
  if (!made) {
    for (let lo = -1; lo <= 8; lo++) {
      const win = [0, 1, 2, 3].map(k => ranks.has(lo + k));
      if (win.every(Boolean) && lo >= 0 && lo + 4 <= 12) { out.push('an open-ended straight draw (8 outs)'); break; }
    }
  }
  return out;
}

// weighted share of a combo range at or above a strength percentile
function share(w, pctTable, min) {
  let a = 0, t = 0;
  for (let i = 0; i < 1326; i++) if (w[i]) { t += w[i]; if (pctTable[i] >= min) a += w[i]; }
  return t ? a / t : 0;
}

// Range-vs-range equity by sampling one combo from each side
function rangeEquity(wA, wB, board, sims = 400) {
  const tA = wA.reduce((s, x) => s + x, 0), tB = wB.reduce((s, x) => s + x, 0);
  if (!tA || !tB) return null;
  const draw = (w, t) => { let r = Math.random() * t; for (let i = 0; i < 1326; i++) { r -= w[i]; if (r <= 0) return i; } return 1325; };
  let won = 0, n = 0;
  for (let s = 0; s < sims * 3 && n < sims; s++) {
    const [a1, a2] = COMBOS[draw(wA, tA)], [b1, b2] = COMBOS[draw(wB, tB)];
    const used = new Set([...board, a1, a2]);
    if (used.has(b1) || used.has(b2)) continue;
    used.add(b1); used.add(b2);
    const full = board.slice();
    while (full.length < 5) { const c = Math.floor(Math.random() * 52); if (!used.has(c)) { used.add(c); full.push(c); } }
    const x = evalHand([a1, a2, ...full]), y = evalHand([b1, b2, ...full]);
    won += x > y ? 1 : x === y ? 0.5 : 0; n++;
  }
  return n ? won / n : null;
}

// Postflop coaching detail. `solved` (optional) = worker detail for heads-up spots:
// { range (hero side, solver order), probs, actions, values, toRangesOrder }
export function postflopDetail(game, heroSeat, strat, solved = null, plain = false) {
  const hero = game.players[heroSeat];
  const { ranges } = preflopRanges(game, strat);
  const board = game.board;
  const dead = board;
  const own = narrow(game, heroSeat, toCombos(ranges.get(heroSeat), dead));
  const villains = [];
  game.players.forEach((p, i) => { if (i !== heroSeat && !p.folded && !p.out) villains.push({ seat: i, w: narrow(game, i, toCombos(ranges.get(i), [...dead, ...hero.cards])) }); });
  const table = strengthTable(board);
  const heroIdx = COMBOS.findIndex(([a, b]) => (a === hero.cards[0] && b === hero.cards[1]) || (a === hero.cards[1] && b === hero.cards[0]));
  // percentile of the hero's hand inside their own range
  let below = 0, tot = 0;
  for (let i = 0; i < 1326; i++) if (own[i]) { tot += own[i]; if (table[i] < table[heroIdx]) below += own[i]; }
  const rankInRange = tot ? below / tot : null;

  const facts = [];
  const tags = boardTags(board);
  facts.push(`Board: ${tags.join(', ')}.`);
  if (rankInRange !== null && plain) facts.push(`Among the hands you would play this way here, yours is ${rankInRange >= 0.8 ? 'one of the strong ones' : rankInRange >= 0.5 ? 'in the middle' : rankInRange >= 0.25 ? 'in the lower half' : 'one of the weakest'}.`); // HEAL W2-DECIDER B-201: one strength number (the win %), so this one is words
  else if (rankInRange !== null) facts.push(`Your hand beats ${pct(rankInRange)} of your own range here: ${rankInRange >= 0.8 ? 'a value hand' : rankInRange >= 0.5 ? 'medium strength' : rankInRange >= 0.25 ? 'a bluff-catcher or draw' : 'the bottom of your range'}.`);
  const dr = draws(hero.cards, board);
  if (dr.length) facts.push(`You have ${dr.join(' and ')}.`);
  const L = game.legal();
  const eq = equityVsRanges(hero.cards, board, villains.map(v => v.w), 600);
  if (eq !== null) {
    if (L.toCall > 0) {
      const need = L.toCall / (game.totalPot + L.toCall);
      facts.push(plain ? `Price: you need to win ${pct(need)} of the time to call; you win about ${pct(eq)} against the hands ${villains.length > 1 ? 'they play' : 'they play'} like this.`
        : `Price: you need ${pct(need)} to call; you have ${pct(eq)} against ${villains.length > 1 ? 'their ranges' : 'their range'}.`);
    } else facts.push(plain ? `How often you win against the hands they play like this: ${pct(eq)}.` : `Your equity against ${villains.length > 1 ? 'their ranges' : 'their range'}: ${pct(eq)}.`);
  }

  // board read: range advantage + strong-hand share, heads-up only (cleaner)
  let read = null;
  if (villains.length === 1) {
    const v = villains[0];
    const ownNoHero = toCombos(ranges.get(heroSeat), dead);
    const narrowed = narrow(game, heroSeat, ownNoHero);
    const re = rangeEquity(narrowed, v.w, board);
    read = {
      equity: re,
      nutsYou: share(narrowed, table, 0.9),
      nutsThem: share(v.w, table, 0.9),
      them: game.positions()[v.seat],
    };
    if (re !== null && plain) facts.push(`Across all the hands you would play this way: ${read.nutsYou > read.nutsThem * 1.3 ? 'you hold more of the strongest hands' : read.nutsThem > read.nutsYou * 1.3 ? 'they hold more of the strongest hands' : 'strong hands are split about evenly'}.`);
    else if (re !== null) facts.push(`Range vs range: your range has ${pct(re)} equity; ${read.nutsYou > read.nutsThem * 1.3 ? 'you hold more of the strongest hands' : read.nutsThem > read.nutsYou * 1.3 ? 'they hold more of the strongest hands' : 'strong hands are split about evenly'}.`);
  }

  // tiers: what the solver does with each fifth of your range (heads-up solved spots)
  let tiers = null;
  if (solved && solved.probs && solved.toSolver) {
    const k = solved.actions.length;
    const items = [];
    for (let j = 0; j < 1326; j++) {
      const si = solved.toSolver[j];
      const w = solved.range[si];
      if (!w || Number.isNaN(solved.probs[si * k])) continue;
      items.push({ s: table[j], w, p: Array.from(solved.probs.subarray(si * k, si * k + k)) });
    }
    items.sort((a, b) => b.s - a.s);
    const total = items.reduce((s, x) => s + x.w, 0);
    tiers = [];
    let acc = 0, bucket = 0, sums = Array(k).fill(0), wsum = 0;
    for (const it of items) {
      const b = Math.min(4, Math.floor((acc / total) * 5));
      if (b !== bucket) { tiers.push({ mix: sums.map(x => x / (wsum || 1)) }); sums = Array(k).fill(0); wsum = 0; bucket = b; }
      it.p.forEach((x, i) => { sums[i] += x * it.w; }); wsum += it.w; acc += it.w;
    }
    tiers.push({ mix: sums.map(x => x / (wsum || 1)) });
    while (tiers.length < 5) tiers.push({ mix: Array(k).fill(0) });
  }
  return { facts, tags, rankInRange, read, tiers, eq, villains };
}

// A villain's range as 169-class weights (for the peek grid), plus how much of it you beat
export function villainView(game, seat, heroSeat, strat) {
  const { ranges } = preflopRanges(game, strat);
  const hero = game.players[heroSeat];
  let w = toCombos(ranges.get(seat), [...game.board, ...hero.cards]);
  if (game.board.length) w = narrow(game, seat, w);
  const by = new Float32Array(169), cnt = new Float32Array(169);
  COMBOS.forEach(([a, b, c], i) => { cnt[c]++; by[c] += w[i]; });
  for (let c = 0; c < 169; c++) by[c] = cnt[c] ? by[c] / cnt[c] : 0;
  const mx = Math.max(...by) || 1;
  for (let c = 0; c < 169; c++) by[c] /= mx;
  const eq = equityVsRanges(hero.cards, game.board, [w], 600);
  const width = COMBOS.reduce((s, [a, b, c], i) => s + (w[i] > 0 ? w[i] : 0), 0) / 1326;
  return { weights: by, eq, width };
}
