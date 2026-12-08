// ClubWPT postflop leak classifier (run 8, HOOKS "ClubWPT postflop leaks"). Pure: no DOM, no storage.
// leakOfPost(rec) -> one of the seven ids or null. It names the SPOT TYPE where the table answer (rec.br.pick) is the action
// the leak fails to take, so every such decision is a chance; whether he got it wrong is isMistake(rec), separate.
// Record fields read (all written by club-post.js decorate()):
//   street, facing (bool), need (toCall/(pot+toCall)), players (live players incl. hero), hero [c,c] + board [c..] (hand class),
//   br: {pick, chosen, chosenBB, bestBB, lossBB, close, pickLo, chosenHi, posterior:{seat:{reg,casual,fish,bigfish,maniac}}, bettor:seat|null, live:[opp seats]}
// Cards are ints 0..51 (rank = c>>2, 0 = deuce .. 12 = ace).
// Order matters when two spot types overlap: fold-river, call-maniac, thin-value, light-call, no-bluff-station, mw-cbet, pot-control (first match wins).
// B-058: light-call (flop/turn bet, the table answer is fold) is also graded by equity vs price when the table answer is withheld:
// eqLightCall(rec) below. That grade is its own record (pc-club-post-v1 ids[light-call].eq), never a vs-this-table grade.
import { evalHand } from './cards.js';
import { tierOf } from './br-view.js';

export const LEAK_IDS = ['club-post-fold-river', 'club-post-no-bluff-station', 'club-post-thin-value', 'club-post-mw-cbet', 'club-post-call-maniac', 'club-post-pot-control', 'club-post-light-call'];
export const LEAK_WORDS = {
  'club-post-fold-river': 'You call big river bets from passive players with medium hands. They are value most of the time.',
  'club-post-no-bluff-station': 'You bluff when a calling station is in the hand. They call too often for a bluff to work.',
  'club-post-thin-value': 'You check behind hands that are worth a small bet. Loose players call with worse, so you leave money on the table.',
  'club-post-mw-cbet': 'You bet the flop too often when several players see it. Someone usually has a piece, so check more.',
  'club-post-call-maniac': 'You fold too much against a maniac. They bet with a lot of weak hands, so your medium hands can call.',
  'club-post-pot-control': 'You bet or raise one pair too big against several players. Keep the pot small with one pair.',
  'club-post-light-call': 'You call flop and turn bets with too little. Fold when your hand cannot win often enough for the price.',
};
// B-007: the leak id names the SPOT TYPE; the sentence he reads is built from the id plus the action family he chose in his
// mistakes there (actKind of rec.br.chosen: fold | check | call | bet | raise), so a call is never described as a bluff or a bet.
// LEAK_WORDS[id] is the default (the spot type's main error); a kind with no sentence of its own falls back to it.
export const LEAK_ACT_WORDS = {
  'club-post-fold-river': {
    raise: 'You raise big river bets from passive players with medium hands. They are value most of the time.',
  },
  'club-post-no-bluff-station': {
    call: 'You call bets with nothing when a calling station is in the hand. With no pair, fold.',
    fold: 'You fold hands with nothing that are worth a call when a calling station is in the hand.',
  },
  'club-post-thin-value': {
    bet: 'You bet the wrong size with hands worth a thin value bet. Bet small so worse hands call.',
  },
  'club-post-mw-cbet': {},
  'club-post-call-maniac': {
    call: 'You just call a maniac with hands worth a raise. They bet weak hands, so raise for value.',
    raise: 'You raise a maniac with medium hands where calling is better. Let them keep betting their weak hands.',
  },
  'club-post-pot-control': {
    call: 'You call one pair multiway when folding is better. Against several players one pair is often beaten.',
    fold: 'You fold one pair multiway when a call is better. Keep the pot small, but do not give up.',
    check: 'You check one pair against several players where a small bet is better.',
  },
  'club-post-light-call': {
    raise: 'You raise flop and turn bets with too little. Fold when your hand cannot win often enough for the price.',
  },
};
export const actKind = (k) => { const x = String(k || '').split(':')[0]; return ['fold', 'check', 'call', 'bet', 'raise'].includes(x) ? x : null; };
// acts = {<kind>: <mistakes with that chosen kind>} (pc-club-post-v1 ids[id].acts). The most frequent kind picks the sentence; ties go to the default.
export function leakWords(id, acts) {
  const own = LEAK_ACT_WORDS[id] || {};
  let best = null, bn = 0;
  for (const [k, v] of Object.entries(acts || {})) if (v > bn) { best = k; bn = v; } else if (v === bn) best = null;
  return (best && own[best]) || LEAK_WORDS[id] || id;
}
export const MISTAKE_BB = 0.5;       // loss vs the shown pick must exceed this
export const BIG_NEED = 1 / 3;       // a bet of half the pot or more: toCall/(pot+toCall) >= 1/3
export const PASSIVE_MIN = 0.6;      // posterior weight (casual+fish+bigfish) to call the bettor passive
export const MANIAC_MIN = 0.5;
export const STATION_MIN = 0.5;      // posterior weight (fish+bigfish) to call a seat a calling station

// Hand class vs the board: 'air' | 'medium' | 'strong' | 'monster'.
//   monster = two pair or better made with a hero card, set/trips, straight, flush (a board-only hand is air)
//   strong  = overpair, or top pair with a kicker of ten or better, or pocket pair over a paired board
//   medium  = one pair below top pair: underpair, second/third pair, or weak top pair (kicker below ten); also a pocket pair under a paired board
//   air     = no pair with a hero card (draws included: no made hand)
export function handClassOf(hero, board) {
  if (!hero || hero.length < 2 || !board || board.length < 3) return null;
  const all = [...hero, ...board], cnt = new Array(13).fill(0);
  for (const c of all) cnt[c >> 2]++;
  const hr = [hero[0] >> 2, hero[1] >> 2], bt = Math.max(...board.map(c => c >> 2));
  if (all.length >= 5) {
    const s = evalHand(all);
    if (Math.floor(s / 16 ** 5) >= 4 && !(board.length === 5 && evalHand(board) === s)) return 'monster'; // straight, flush, boat, quads
  }
  if (hr.some(r => cnt[r] >= 3)) return 'monster';
  const pocket = hr[0] === hr[1];
  const paired = [...new Set(hr)].filter(r => cnt[r] >= 2);   // hero ranks that make a pair or better
  if (!pocket && paired.length === 2) return 'monster';        // two pair, both hero cards
  if (pocket) {
    const bc = new Array(13).fill(0); for (const c of board) bc[c >> 2]++;
    const bpr = bc.reduce((m, c, r) => (c >= 2 ? r : m), -1);   // highest paired rank on the board
    if (bpr >= 0) return hr[0] > bpr ? 'strong' : 'medium';     // two pair with a board pair: only strong when ours is higher
    return hr[0] > bt ? 'strong' : 'medium';                   // overpair / underpair
  }
  if (paired.length === 1) {
    const pr = paired[0];
    if (pr === bt) { const kick = hr[0] === pr ? hr[1] : hr[0]; return kick >= 8 ? 'strong' : 'medium'; }
    return 'medium';
  }
  return 'air';
}

const sumArch = (p, ks) => (p ? ks.reduce((s, k) => s + (p[k] || 0), 0) : 0);
const PASSIVE = ['casual', 'fish', 'bigfish'], STATION = ['fish', 'bigfish'];
const optKind = (k) => String(k || '').split(':')[0];
const optBB = (k) => { const m = /:([\d.]+)/.exec(String(k || '')); return m ? +m[1] : 0; };

// B-003: the CHOSEN option vs the pick only (br-view.js tierOf), the same rule as the table chip; the stored spot-level close flag is ignored.
export function isMistake(rec) {
  const b = rec && rec.br;
  if (!b || b.chosen == null || typeof b.lossBB !== 'number') return false;
  const overlap = typeof b.chosenHi === 'number' && typeof b.pickLo === 'number' && b.chosenHi >= b.pickLo;
  return tierOf(b.chosen === b.pick, b.lossBB, overlap) === 'mistake';
}

export function leakOfPost(rec) {
  if (!rec || !rec.br || !rec.br.pick || rec.street === 'preflop' || !rec.street) return null;
  const b = rec.br, pick = optKind(b.pick), post = b.posterior || {}, n = rec.players || 2;
  const hc = rec.hclass || handClassOf(rec.hero, rec.board), facing = !!rec.facing;
  if (!hc) return null;
  const opps = (b.live && b.live.length ? b.live : Object.keys(post));
  const bet = b.bettor != null ? post[b.bettor] : null;
  const passiveBettor = sumArch(bet, PASSIVE) >= PASSIVE_MIN, maniacBettor = sumArch(bet, ['maniac']) >= MANIAC_MIN;
  const station = opps.some(s => sumArch(post[s], STATION) >= STATION_MIN);
  const medium = hc === 'medium', onePair = hc === 'medium' || hc === 'strong';
  const passive = pick === 'check' || pick === 'call' || pick === 'fold';
  // 1. calls a big river bet or raise from a passive player with a medium hand; the table answer is fold
  if (rec.street === 'river' && facing && (rec.need || 0) >= BIG_NEED && passiveBettor && medium && pick === 'fold') return LEAK_IDS[0];
  // 5. folds too much vs a maniac: facing a maniac's bet with a pair and the table answer is to continue
  if (facing && maniacBettor && onePair && (pick === 'call' || pick === 'raise')) return LEAK_IDS[4];
  // 3. checks behind a hand worth a thin value bet (heads-up, unbet, one pair or better but not a monster) and the answer is to bet
  if (!facing && n <= 2 && onePair && pick === 'bet') return LEAK_IDS[2];
  // 7. calls a flop or turn bet too light: facing a bet on the flop or turn and the table answer is fold (B-058)
  if ((rec.street === 'flop' || rec.street === 'turn') && facing && pick === 'fold') return LEAK_IDS[6];
  // 2. bluffs with nothing when a calling station is in; the answer is to give up
  if (hc === 'air' && station && !(pick === 'bet' || pick === 'raise')) return LEAK_IDS[1];
  // 4. c-bets the flop multiway with a hand that is not strong; the answer is to check
  if (rec.street === 'flop' && !facing && n >= 3 && hc !== 'monster' && hc !== 'strong' && pick === 'check') return LEAK_IDS[3];
  // 6. one pair multiway: the answer keeps the pot small (check, call, or a bet of half the pot or less)
  if (n >= 3 && onePair) {
    const small = pick === 'bet' && optBB(b.pick) <= 0.5 * (rec.pot || 0);
    if (passive || small) return LEAK_IDS[5];
  }
  return null;
}

// ---- B-058: equity vs price for light calls when the table answer is withheld ----
// A flop/turn decision facing a bet with no table grade (estimate: trust gate, sanity gate, solver error or no answer in time) is a
// light-call chance when his equity is clearly under the price: eq < need - EQ_MARGIN. Folding is right; calling is the mistake.
// Raises are left out (fold equity is not in this check). A decision still waiting for its late table answer (rec.early without
// rec.lateWithheld) is not graded here: the late table grade may still land. -> null | {mistake, eq, need}
export const EQ_MARGIN = 0.05;
export function eqLightCall(rec) {
  if (!rec || rec.mode !== 'clubwpt' || !(rec.street === 'flop' || rec.street === 'turn') || !rec.facing) return null;
  if (rec.answerKind === 'table' || rec.assisted || rec.auto || rec.unreached) return null;
  if (rec.early && !rec.lateWithheld) return null;
  if (typeof rec.eq !== 'number' || typeof rec.need !== 'number' || !(rec.chosen === 'c' || rec.chosen === 'f')) return null;
  if (!(rec.eq < rec.need - EQ_MARGIN)) return null;
  return { mistake: rec.chosen === 'c', eq: rec.eq, need: rec.need };
}
