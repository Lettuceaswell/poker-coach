// The Ladder (run 6): a short ordered path through the spot types that cost the most, one rung at a time.
// A rung = one idea, one worked example from solved data, fading drills, and a checkpoint (8 unassisted items,
// pass at 75%). Passing marks the rung done and opens the next. Mastery learning (Bloom 1968): move on only after
// the bar is met; interleaving and fading support live in the drills (drill-coach.js). Pure module: no DOM, so node
// tests import it. Store pc-ladder-v1 (picked up by "Back up my play"):
//   {v:1, done:[{id, at, score, n}], tries:{id:n}, best:{id:k}, drills:{id:n}, help:{id:rec}}
// Default order = data/ladder.json (built offline by tools/ladder-rank.js from the solver's own numbers); the rung of
// his top priced leak moves to the front of the unfinished rungs.

import { helpLevel, add as helpAdd } from './help-level.js';
export const KEY = 'pc-ladder-v1';
export const CP_N = 8, CP_PASS = 6; // 6 of 8 = 75%
export const DRILL_MIN = 4;         // drills answered before the checkpoint opens

const POS6 = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
const openSeat = (p) => (sc) => sc.type === 'first' && POS6[sc.hero] === p;
const flopNoBet = (s) => s.street === 'flop' && !s.facing;

// pre(sc): which preflop scenarios (drills.js scenarios) belong; post(spot): which solved postflop spots.
// idea: one screen, plain words. exKind: how the worked example is picked.
export const RUNGS = [
  { id: 'open-utg', name: 'Opening from UTG', seat: 'UTG', kind: 'pre', pre: openSeat('UTG'), idea: 'UTG acts first with five players behind, so it opens the fewest hands. If you are not sure a hand belongs, fold it. A tight, strong range keeps you out of trouble against five players who can still wake up with something.' },
  { id: 'open-hj', name: 'Opening from HJ', seat: 'HJ', kind: 'pre', pre: openSeat('HJ'), idea: 'The hijack has four players behind, so the range opens up a little from UTG: add more suited hands and connected cards. Still a raise or a fold, never a limp.' },
  { id: 'open-co', name: 'Opening from CO', seat: 'CO', kind: 'pre', pre: openSeat('CO'), idea: 'The cutoff has only the button and the blinds left to act. More hands make money here, so the range is wide, and weak offsuit hands are what you fold first.' },
  { id: 'open-btn', name: 'Opening from BTN', seat: 'BTN', kind: 'pre', pre: openSeat('BTN'), idea: 'The button acts last on every street after the flop, so it opens the most hands, nearly half of all hands. Position is worth real money. Raise or fold, and steal the blinds often.' },
  { id: 'open-sb', name: 'Opening from SB', seat: 'SB', kind: 'pre', pre: openSeat('SB'), idea: 'The small blind has already posted half a big blind, but it plays out of position after the flop against the big blind. Raise a strong, mixed range with a bigger size (about 3 BB); do not just complete.' },
  { id: 'vs-open', name: 'Facing an open: HJ, CO and BTN', seat: 'HJ CO BTN', kind: 'pre', pre: (sc) => sc.type === 'open' && !['BB', 'SB'].includes(POS6[sc.hero]), idea: 'When someone has raised in front of you, you need a better hand than if you were opening. Three choices: fold, call, or re-raise (3-bet). Strong hands 3-bet, good drawing and pair hands call, the rest fold. Position changes how much you can call.' },
  { id: 'blinds-steal', name: 'BB and SB against a steal', seat: 'BB SB', kind: 'pre', pre: (sc) => sc.type === 'open' && ['BB', 'SB'].includes(POS6[sc.hero]) && ['BTN', 'CO'].includes(POS6[sc.opener]), idea: 'The button and cutoff raise wide to steal the blinds. You already have money in, so the price to call is low and you defend a lot of hands, especially in the big blind. The small blind is out of position and mostly 3-bets or folds instead of calling.' },
  { id: 'vs-3bet', name: 'Facing a 3-bet', seat: 'UTG HJ CO BTN SB', kind: 'pre', pre: (sc) => sc.type === '3bet', idea: 'You raised and someone re-raised. Your best hands re-raise again (4-bet), good hands that play well call, and the rest fold. Folding is often right: the pot is big and you will be out of position or at risk of a big mistake with a medium hand.' },
  { id: 'cbet-flop', name: 'Flop: when no one has bet', seat: 'flop', kind: 'post', post: flopNoBet, idea: 'On the flop, when it is checked to you or you act first, you can bet or check. Bet small on boards that favor your range with hands that want money and with hands that need to win without showing down. Check hands that are better off seeing the next card cheaply.' },
  { id: 'flop-facing', name: 'Flop: facing a bet', seat: 'flop', kind: 'post', post: (s) => s.street === 'flop' && !!s.facing, idea: 'When someone bets, the price tells you how often you must win: bet divided by pot plus two bets. A half pot bet needs 25 percent equity. Raise your strongest hands and some draws, call hands with enough equity, and fold the rest without regret.' },
  { id: 'turn-basics', name: 'Turn basics', seat: 'turn', kind: 'post', post: (s) => s.street === 'turn', idea: 'The turn is where bets get big and ranges get narrow. Your hand is now either strong, a draw with one card to come, or weak. Keep betting hands that are strong or have good draws, give up hands with no future, and check the middle hands.' },
  { id: 'river-facing', name: 'River: facing a bet', seat: 'river', kind: 'post', post: (s) => s.street === 'river' && !!s.facing, idea: 'On the river there are no more cards, so a hand is a call or a fold based only on the price and how often they bluff. Call when your hand beats enough of what they bet; fold hands that only beat bluffs they rarely have.' },
  { id: 'river-nobet', name: 'River: when no one has bet', seat: 'river', kind: 'post', post: (s) => s.street === 'river' && !s.facing, idea: 'On the river with no bet in front of you, a bet is for value or a bluff. Bet when worse hands will call; check hands that are second best to everything that calls. Bluff with hands that cannot win at showdown.' },
];
export const RUNG = Object.fromEntries(RUNGS.map(r => [r.id, r]));

// ---------- default order (data/ladder.json) ----------
// data: parsed ladder.json {rungs:[{id, score, ...}], order:[ids]}; without it, the built-in order.
export function baseOrder(data) {
  const o = data && Array.isArray(data.order) ? data.order.filter(id => RUNG[id]) : [];
  for (const r of RUNGS) if (!o.includes(r.id)) o.push(r.id);
  return o;
}

// the rung that trains a leak key "<where>|<dir>" (history.leakOf)
export function rungOfLeak(key) {
  const where = String(key || '').split('|')[0];
  let m;
  if ((m = /^(UTG1|UTG|MP|HJ|CO|BTN|SB|BB) first in$/.exec(where))) return m[1] === 'BB' || m[1] === 'UTG1' || m[1] === 'MP' ? null : 'open-' + m[1].toLowerCase();
  if ((m = /^(UTG1|UTG|HJ|LJ|MP|CO|BTN|SB|BB) vs open$/.exec(where))) return ['BB', 'SB'].includes(m[1]) ? 'blinds-steal' : 'vs-open';
  if (/ vs 3-bet$/.test(where)) return 'vs-3bet';
  if ((m = /^(flop|turn|river) (facing a bet|acting first|checked to|first to act)$/.exec(where))) {
    const facing = m[2] === 'facing a bet';
    if (m[1] === 'flop') return facing ? 'flop-facing' : 'cbet-flop';
    if (m[1] === 'turn') return 'turn-basics';
    return facing ? 'river-facing' : 'river-nobet';
  }
  return null;
}

// ---------- store ----------
const mem = {};
const ls = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export function load() {
  const s = ls();
  let raw = null;
  try { raw = s ? JSON.parse(s.getItem(KEY)) : mem.v || null; } catch { raw = null; }
  const d = raw && typeof raw === 'object' && raw.v === 1 ? raw : { v: 1 };
  d.done = Array.isArray(d.done) ? d.done.filter(x => x && RUNG[x.id]) : [];
  d.tries = d.tries && typeof d.tries === 'object' ? d.tries : {};
  d.best = d.best && typeof d.best === 'object' ? d.best : {};
  d.drills = d.drills && typeof d.drills === 'object' ? d.drills : {};
  return d;
}
export function save(d) {
  const s = ls();
  if (s) { try { s.setItem(KEY, JSON.stringify(d)); } catch {} } else mem.v = JSON.parse(JSON.stringify(d));
}
export function reset() { const s = ls(); if (s) { try { s.removeItem(KEY); } catch {} } else delete mem.v; }

// ---------- state ----------
// The display order: done rungs (in the order passed), then the unfinished ones, his top leak's rung first.
// state: done | current | locked (exactly one current while any rung is left).
export function ladderState(data, topLeakKey, d = load()) {
  const base = baseOrder(data), doneIds = d.done.map(x => x.id);
  const rest = base.filter(id => !doneIds.includes(id));
  const lr = rungOfLeak(topLeakKey);
  if (lr && rest.includes(lr)) { rest.splice(rest.indexOf(lr), 1); rest.unshift(lr); }
  const order = [...doneIds, ...rest];
  const rows = order.map((id, i) => ({ id, name: RUNG[id].name, index: i + 1, state: i < doneIds.length ? 'done' : i === doneIds.length ? 'current' : 'locked', leak: id === lr }));
  const cur = rows.find(r => r.state === 'current') || null;
  return { rows, n: rows.length, doneN: doneIds.length, current: cur, place: cur ? cur.index : rows.length, complete: !cur };
}
export const placeText = (st) => st.complete ? `All ${st.n} rungs done` : `Rung ${st.current.index} of ${st.n}: ${st.current.name}`;

// ---------- checkpoint ----------
// results: array of booleans (one per item). Returns {pass, k, n, need, reason}.
export function judgeCheckpoint(results) {
  const k = results.filter(Boolean).length, n = results.length;
  const pass = n >= CP_N && k >= CP_PASS;
  const reason = pass ? `You got ${k} of ${n} right, over the bar of ${CP_PASS}.` : `You got ${k} of ${n} right. The bar is ${CP_PASS} of ${CP_N}. Go back to the drills for this spot, then try the checkpoint again.`;
  return { pass, k, n, need: CP_PASS, reason };
}
// records a finished checkpoint; passing marks the rung done (idempotent) and the next rung becomes current.
export function recordCheckpoint(id, results, d = load(), now = Date.now()) {
  const j = judgeCheckpoint(results);
  d.tries[id] = (d.tries[id] || 0) + 1;
  d.best[id] = Math.max(d.best[id] || 0, j.k); results.forEach(ok => noteHelp(d, id, !!ok, false)); // the checkpoint has no help
  if (j.pass && !d.done.some(x => x.id === id)) d.done.push({ id, at: now, score: j.k, n: j.n });
  save(d);
  return j;
}
export function noteDrill(id, d = load(), { ok = null, helped = false } = {}) { d.drills[id] = (d.drills[id] || 0) + 1; if (ok != null) noteHelp(d, id, ok, helped); save(d); return d.drills[id]; }
// GD-66: his record on each rung (help-level.js), under the additive key `help`. An old store only knows how many drills he did, not
// how many he got right, so it starts as unknown: full help.
function noteHelp(d, id, ok, helped) { const h = d.help && typeof d.help === 'object' ? d.help : (d.help = {}); h[id] = helpAdd(h[id], { ok, helped }); }
export const helpOf = (id, d = load()) => helpLevel((d.help || {})[id]);
