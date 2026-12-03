// Toy river spots for the exactness oracle: explicit villain ranges + explicit tier policies (JSON specs so they cross worker threads).
// Used by brute.js (oracle) and handed to brAnswer as {villainRanges, policy}. Nothing here imports product code except js/cards.js (rules).
import { evalHand } from '../../../js/cards.js';
import { mulberry32 } from './lib.js';
export const BB = 10, SB = 5;
export const tierOf = (cards, board) => { const sc = evalHand([...cards, ...board]); const cat = Math.floor(sc / 16 ** 5); return cat >= 2 ? 2 : cat; }; // 0 high card, 1 pair, 2 two pair or better
// spec: {bet:[p0,p1,p2] (prob of betting 0.5 pot when checked to), size:0.5, fold:[..], raise:[..] (facing a bet; call = rest)}
export function makePolicy(specBySeat) {
  return (view) => {
    const sp = specBySeat[view.seat] || specBySeat.all, t = tierOf(view.cards, view.board);
    const rnd = (x) => Math.max(SB, Math.round(x / SB) * SB);
    if (view.toCall === 0) {
      const pb = sp.bet[t];
      return pb > 0 ? [{ type: 'raise', to: rnd(view.pot * (sp.size || 0.5)), p: pb }, { type: 'check', p: 1 - pb }] : [{ type: 'check', p: 1 }];
    }
    const pf = sp.fold[t], pr = view.raiseCount >= 3 ? 0 : sp.raise[t];
    const out = [{ type: 'fold', p: pf }, { type: 'call', p: Math.max(0, 1 - pf - pr) }];
    if (pr > 0) out.push({ type: 'raise', to: rnd(view.currentBet * 2.6 + view.pot * 0.1), p: pr });
    return out;
  };
}
const STATION = { bet: [0.05, 0.3, 0.6], size: 0.5, fold: [0.7, 0.2, 0], raise: [0, 0.03, 0.2] };
const NIT = { bet: [0, 0.2, 0.7], size: 0.66, fold: [0.95, 0.55, 0.05], raise: [0, 0, 0.35] };
const AGGRO = { bet: [0.4, 0.55, 0.85], size: 0.75, fold: [0.55, 0.15, 0], raise: [0.15, 0.2, 0.4] };
const PASSIVE_NORAISE = { bet: [0, 0.15, 0.5], size: 0.5, fold: [0.8, 0.35, 0.05], raise: [0, 0, 0] };
const SPECS = [STATION, NIT, AGGRO, PASSIVE_NORAISE];

// Deterministic generator. i in 0..11 = heads-up, 12..19 = 3-player. Returns {id, spot, ranges, policySpec, kind}.
export function toySpots() {
  const out = [];
  for (let i = 0; i < 20; i++) out.push(gen(i));
  return out;
}
function gen(i) {
  const rng = mulberry32(8800000 + 77 * i + 5), np = i < 12 ? 2 : 3, j = i < 12 ? i : i - 12;
  const used = new Set(), draw = () => { for (;;) { const c = Math.floor(rng() * 52); if (!used.has(c)) { used.add(c); return c; } } };
  const board = [0, 1, 2, 3, 4].map(draw), hero = [draw(), draw()];
  const ranges = {}; const nCombo = np === 2 ? 8 + Math.floor(rng() * 6) : 5 + Math.floor(rng() * 4);
  for (let v = 1; v < np; v++) {
    const r = [];
    for (let k = 0; k < nCombo; k++) { const a = draw(), b = draw(); r.push({ cards: [a, b], w: 1 + Math.floor(rng() * 4) }); }
    ranges[v] = r;
  }
  // cards are drawn without replacement across ranges, so no conflicts; keep it simple
  const pot0 = 10 * (12 + Math.floor(rng() * 20)); // chips
  const policySpec = { all: SPECS[j % 4] }; if (np === 3) policySpec[2] = SPECS[(j + 1) % 4];
  const facing = (np === 2 && j >= 8) || (np === 3 && j >= 6);
  let spot;
  const base = { street: 'river', board, heroSeat: 0, hero, bb: BB, sb: SB, rake: { pct: 0.05, capBB: 8 }, reads: {} };
  const stacks = {}; for (let s = 0; s < np; s++) stacks[s] = 90;
  if (!facing) {
    spot = { ...base, pot: pot0, toCall: 0, currentBet: 0, raiseCount: 0, stacks, live: [...Array(np).keys()], history: [] };
  } else {
    const bet = Math.round(pot0 * (0.5 + 0.1 * (j % 4)) / SB) * SB;
    spot = { ...base, pot: pot0 + bet, toCall: bet, currentBet: bet, raiseCount: 1, stacks, live: np === 2 ? [1, 0] : [1, 0, 2],
      history: [{ street: 'river', seat: 1, type: 'raise', amount: bet }] };
  }
  const kind = (facing ? 'facing-bet' : (j % 4 === 3 ? 'first-no-raise' : 'first-raise')) + '/' + np + 'p';
  return { id: 'toy' + i, np, kind, spot, ranges, policySpec };
}
export const STATION_SPEC = STATION;
