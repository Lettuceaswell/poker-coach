// ClubWPT postflop leak classifier (run 8; HEAL W1-LEDGER rules v2). Pure: no DOM, no storage.
// HEAL R2 (B-097, B-195): a leak is a DECISION TYPE, scored in both directions. leakOfPost(rec) names the spot type from the
// situation only (street, bet faced, players, hand class, who bet), never from the right answer, so every spot of the type is a
// chance whatever the pick, and a one-button player (always fold / always call / always bet) scores what that button is worth there.
// The one exception is the flop/turn facing-a-bet pair: the same type split by the table answer into its two habits,
// light-call (the answer is fold: he continues too light) and its mirror over-fold (the answer is to continue: he folds too much).
// A close on either side is judged on BOTH halves together (leakstate.js judge, FAMILY below), so folding every bet cannot close it.
// bookOf(rec) = leakOfPost(rec) || OTHER: every graded table spot is booked once (B-099 c: "other spots" holds what no type claims).
// Whether he got it wrong is isMistake(rec), separate. Record fields read (written by club-post.js decorate()/enrich()):
//   street, facing (bool), need (toCall/(pot+toCall)), players (live players incl. hero), hero [c,c] + board [c..] (hand class),
//   br: {pick, chosen, chosenBB, bestBB, lossBB, close, pickLo, chosenHi, opts:[{k,bb,lo,hi}], posterior:{seat:{...}}, bettor, live}
// Cards are ints 0..51 (rank = c>>2, 0 = deuce .. 12 = ace).
// Order (first match wins): fold-river, call-maniac, thin-value, flop/turn facing a bet (light-call | over-fold), no-bluff-station,
// mw-cbet, pot-control, mw-value (a very strong hand, 3+ players, no bet to face); else other.
// B-058: light-call is also graded by equity vs price when the table answer is withheld: eqLightCall(rec) below. That grade is its
// own record (pc-club-post-v1 ids[light-call].eq), never a vs-this-table grade.
import { tierOf } from './br-view.js';
import { legacyClassOf } from './handclass.js';
import { gradeWithheld } from './trust-gate.js';

// LEAK_IDS: the nine drill-backed types (mw-value since 2026-12-15, over-fold since 2026-12-14; it shares light-call's family, so "fixed N of 7" is unchanged) (data/*club* files tag items with these); RECORD_IDS adds the over-fold mirror (B-097);
// BOOK_IDS adds the "other spots" bucket (B-099 c). Screens list RECORD_IDS as leaks and OTHER as its own line.
export const LEAK_IDS = ['club-post-fold-river', 'club-post-no-bluff-station', 'club-post-thin-value', 'club-post-mw-cbet', 'club-post-call-maniac', 'club-post-pot-control', 'club-post-light-call', 'club-post-over-fold', 'club-post-mw-value'];
export const OVER_FOLD = 'club-post-over-fold', MW_VALUE = 'club-post-mw-value', OTHER = 'club-post-other';
export const RECORD_IDS = [...LEAK_IDS]; // over-fold joined LEAK_IDS 2026-12-14 (its own drill spots)
export const BOOK_IDS = [...RECORD_IDS, OTHER];
// the two halves of one decision type: a close needs skill on both (B-097 + the one-button gate)
export const FAMILY = { 'club-post-light-call': ['club-post-light-call', OVER_FOLD], [OVER_FOLD]: ['club-post-light-call', OVER_FOLD] };
export const familyOf = (id) => FAMILY[id] || [id];
// The spot type in plain words (no fault): headings, the closed card, rows with no mistake yet
export const SPOT_WORDS = {
  'club-post-fold-river': 'Big river bets from passive players, with a medium hand',
  'club-post-no-bluff-station': 'No pair, no bet to face, a calling station in the hand',
  'club-post-thin-value': 'One pair heads-up, no bet to face',
  'club-post-mw-cbet': 'The flop against several players, no bet to face, without a strong hand',
  'club-post-call-maniac': 'A maniac bets into your pair',
  'club-post-pot-control': 'One pair against several players',
  'club-post-light-call': 'Flop and turn bets where folding is right',
  [OVER_FOLD]: 'Flop and turn bets where calling or raising is right',
  [MW_VALUE]: 'A very strong hand against several players, no bet to face',
  [OTHER]: 'Other graded spots',
};
// Default sentence per id (the type's classic fault). Shown only when no mistake has been recorded yet; leakWords() below picks
// the sentence for what he actually chose.
export const LEAK_WORDS = {
  'club-post-fold-river': 'You call big river bets from passive players with medium hands. They are value most of the time.',
  'club-post-no-bluff-station': 'You bluff when a calling station is in the hand. They call too often for a bluff to work.',
  'club-post-thin-value': 'You check behind hands that are worth a bet. Loose players call with worse, so you leave money on the table.',
  'club-post-mw-cbet': 'You bet the flop too often when several players see it. Someone usually has a piece, so check more.',
  'club-post-call-maniac': 'You fold too much against a maniac. They bet with a lot of weak hands, so your medium hands can call.',
  'club-post-pot-control': 'You bet or raise one pair too big against several players. Keep the pot small with one pair.',
  'club-post-light-call': 'You call or raise flop and turn bets with too little. Fold when your hand cannot win often enough for the price.',
  [OVER_FOLD]: 'You fold to flop and turn bets too often. When the price is small for your hand, call.',
  [MW_VALUE]: 'You check your big hands when several players are in. Bet them: someone will pay you.',
  [OTHER]: 'Mistakes in other spots: none of the leak types above.',
};
// B-007 / B-195: the sentence he reads = id + the action family he chose in his mistakes there (actKey: fold | check | call | bet |
// raise, or 'size' when he chose the right action at the wrong size). Every action that can be a mistake in a type has its own
// sentence, so a tie or an unusual action never falls back to a bet/raise default. No sentence appears under two ids (tested).
export const LEAK_ACT_WORDS = {
  'club-post-fold-river': {
    call: LEAK_WORDS['club-post-fold-river'],
    raise: 'You raise big river bets from passive players with medium hands. They are value most of the time.',
    fold: 'You fold medium hands to big river bets from passive players when the price is good enough to call.',
    size: 'You raise big river bets from passive players at the wrong size.',
  },
  'club-post-no-bluff-station': {
    bet: LEAK_WORDS['club-post-no-bluff-station'],
    check: 'You check with no pair where a bet works, even with a calling station in the hand.',
    size: 'You bet with no pair into a calling station at the wrong size.',
  },
  'club-post-thin-value': {
    check: 'You check behind one pair heads-up when it is worth a bet. Loose players call with worse.',
    bet: 'You bet one pair heads-up where checking is better. Worse hands fold and better hands call.',
    size: 'You bet the wrong size with one pair heads-up. Bet small so worse hands call.',
  },
  'club-post-mw-cbet': {
    bet: LEAK_WORDS['club-post-mw-cbet'],
    check: 'You check the flop against several players where a bet is better.',
    size: 'You bet the flop against several players at the wrong size.',
  },
  'club-post-call-maniac': {
    fold: LEAK_WORDS['club-post-call-maniac'],
    call: 'You just call a maniac with hands worth a raise. They bet weak hands, so raise for value.',
    raise: 'You raise a maniac with medium hands where calling is better. Let them keep betting their weak hands.',
    size: 'You raise a maniac at the wrong size.',
  },
  'club-post-pot-control': {
    bet: 'You bet one pair too big against several players. Keep the pot small with one pair.',
    raise: 'You raise one pair against several players. Keep the pot small with one pair.',
    call: 'You call one pair multiway when folding is better. Against several players one pair is often beaten.',
    fold: 'You fold one pair multiway when a call is better. Keep the pot small, but do not give up.',
    check: 'You check one pair against several players where a small bet is better.',
    size: 'You bet one pair at the wrong size against several players. Keep it small.',
  },
  'club-post-light-call': {
    call: LEAK_WORDS['club-post-light-call'],
    raise: LEAK_WORDS['club-post-light-call'], // one name everywhere (READING-SCORE-2): Home and Today must not disagree
  },
  [OVER_FOLD]: {
    fold: LEAK_WORDS[OVER_FOLD],
    call: 'You just call flop and turn bets with hands worth a raise.',
    raise: 'You raise flop and turn bets where just calling is better.',
    size: 'You raise flop and turn bets at the wrong size.',
  },
  [MW_VALUE]: {
    check: LEAK_WORDS[MW_VALUE],
    bet: 'You bet a big hand against several players where checking is better.',
    size: 'You bet your big hand against several players at the wrong size.',
  },
  [OTHER]: {
    fold: 'Other spots: you fold where a call or a raise is better.',
    check: 'Other spots: you check where a bet is better.',
    call: 'Other spots: you call where a fold or a raise is better.',
    bet: 'Other spots: you bet where a check is better.',
    raise: 'Other spots: you raise where a fold or a call is better.',
    size: 'Other spots: you pick the right action at the wrong size.',
  },
};
// tie order per id: the type's classic fault first (used only when two actions have the same count AND the same BB)
const TIE_ORDER = ['call', 'bet', 'fold', 'raise', 'check', 'size'];
export const actKind = (k) => { const x = String(k || '').split(':')[0]; return ['fold', 'check', 'call', 'bet', 'raise'].includes(x) ? x : null; };
// the action family of a mistake: 'size' when the chosen action is the pick's action at another size, else its kind
export function actKey(rec) {
  const b = rec && rec.br; if (!b) return null;
  const c = actKind(b.chosen), p = actKind(b.pick);
  return c && c === p && b.chosen !== b.pick ? 'size' : c;
}
// acts = {<key>: <mistakes with that key>}, actLoss = {<key>: BB}. Most frequent wins, then most BB, then TIE_ORDER; an act with no
// sentence of its own (cannot happen for a type's reachable actions) uses the type's default.
export function leakWords(id, acts, actLoss) {
  const own = LEAK_ACT_WORDS[id] || {};
  const ks = Object.entries(acts || {}).filter(([, v]) => v > 0).map(([k]) => k);
  if (!ks.length) return LEAK_WORDS[id] || id;
  ks.sort((a, b) => (acts[b] - acts[a]) || (((actLoss || {})[b] || 0) - ((actLoss || {})[a] || 0)) || (TIE_ORDER.indexOf(a) - TIE_ORDER.indexOf(b)));
  return own[ks[0]] || LEAK_WORDS[id] || id;
}
// HEAL A-SHIP2: the habit a drill spot tests, read from its own answer. Each type's default sentence names its classic fault (FAULT_ACT:
// fold-river = calling, thin-value = checking, ...). When the spot's answer IS that action (its contrast half, e.g. a heads-up river
// call the A-RIVER gate now shows), the habit it tests is the opposite fault (HABIT_FLIP), so the card never calls the right answer
// a leak. own: false hides the type's idea line under it (that line argues for the default fault's fix).
const FAULT_ACT = { 'club-post-fold-river': 'call', 'club-post-no-bluff-station': 'bet', 'club-post-thin-value': 'check', 'club-post-mw-cbet': 'bet', 'club-post-call-maniac': 'fold', 'club-post-mw-value': 'check' };
const HABIT_FLIP = {
  'club-post-fold-river': LEAK_ACT_WORDS['club-post-fold-river'].fold,
  'club-post-no-bluff-station': LEAK_ACT_WORDS['club-post-no-bluff-station'].check,
  'club-post-thin-value': LEAK_ACT_WORDS['club-post-thin-value'].bet,
  'club-post-mw-cbet': LEAK_ACT_WORDS['club-post-mw-cbet'].check,
  'club-post-mw-value': LEAK_ACT_WORDS['club-post-mw-value'].bet,
  'club-post-call-maniac': 'You call a maniac with hands too weak for the price. Even a maniac has a real hand some of the time.',
};
export function spotHabit(id, pickKey) {
  const fam = String(pickKey || '').split(':')[0];
  if (fam && FAULT_ACT[id] === fam && HABIT_FLIP[id]) return { words: HABIT_FLIP[id], own: false };
  return { words: LEAK_WORDS[id] || '', own: true };
}
// B-121: the closed phrasing (past habit, now fixed), per id
export const CLOSED_WORDS = {
  'club-post-fold-river': 'You now play big river bets from passive players right with medium hands.',
  'club-post-no-bluff-station': 'You now play hands with nothing right when a calling station is in.',
  'club-post-thin-value': 'You now bet one pair heads-up when it is worth a bet.',
  'club-post-mw-cbet': 'You now play the flop right against several players.',
  'club-post-call-maniac': 'You now play your pairs right against a maniac.',
  'club-post-pot-control': 'You now keep the pot the right size with one pair multiway.',
  'club-post-light-call': 'You now fold the flop and turn bets your hand cannot pay for.',
  [OVER_FOLD]: 'You now call the flop and turn bets your hand can pay for.',
  [MW_VALUE]: 'You now bet your big hands when several players are in.',
  [OTHER]: 'Your other spots are clean.',
};
export const MISTAKE_BB = 0.5;       // loss vs the shown pick must exceed this
export const BIG_NEED = 1 / 3;       // a bet of half the pot or more: toCall/(pot+toCall) >= 1/3
export const PASSIVE_MIN = 0.6;      // posterior weight (casual+fish+bigfish) to call the bettor passive
export const MANIAC_MIN = 0.5;
export const STATION_MIN = 0.5;      // posterior weight (fish+bigfish) to call a seat a calling station

// Hand class vs the board: 'air' | 'medium' | 'strong' | 'monster' (the leak thresholds' 4-word list).
// HEAL W1-WIRE: one source for what he holds. This is handclass.js classify() mapped back by legacyClass(), so the leak types keep
// their thresholds and only the known classifier fixes move (B-110 board-made hands = air, B-145 board-paired two pair rated by his
// own pair, weak-kicker trips = strong). rec.strength (club-post.js) carries the 7-word class for anything that names the hand.
export const handClassOf = (hero, board) => (!hero || hero.length < 2 || !board || board.length < 3 ? null : legacyClassOf(hero, board));

const sumArch = (p, ks) => (p ? ks.reduce((s, k) => s + (p[k] || 0), 0) : 0);
const PASSIVE = ['casual', 'fish', 'bigfish', 'nit'], STATION = ['fish', 'bigfish'];
export const potOf = (rec) => { const p = rec && ((rec.br && rec.br.pot) ?? rec.pot); return typeof p === 'number' && p > 0 ? p : undefined; };
const optKind = (k) => String(k || '').split(':')[0];

// B-003: the CHOSEN option vs the pick only (br-view.js tierOf), the same rule as the table chip; the stored spot-level close flag is ignored.
export function isMistake(rec) {
  const b = rec && rec.br;
  if (!b || b.chosen == null || typeof b.lossBB !== 'number') return false;
  const overlap = typeof b.chosenHi === 'number' && typeof b.pickLo === 'number' && b.chosenHi >= b.pickLo;
  // HEAL W1-WIRE (W1-GRADE hand-off): the Fine bar follows the pot, the same as the chip, so the record agrees with what he saw
  return tierOf(b.chosen === b.pick, b.lossBB, overlap, potOf(rec)) === 'mistake';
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
  // 1. a big river bet from a passive player into a medium hand (call, fold or raise all scored)
  if (rec.street === 'river' && facing && (rec.need || 0) >= BIG_NEED && passiveBettor && medium) return LEAK_IDS[0];
  // 2. a maniac bets into his pair
  if (facing && maniacBettor && onePair) return LEAK_IDS[4];
  // 3. one pair (not a monster) heads-up with no bet to face: bet for thin value or check
  if (!facing && n <= 2 && onePair) return LEAK_IDS[2];
  // 4. a flop or turn bet (B-097): every one is a chance; the table answer only says which half of the pair it tests
  if ((rec.street === 'flop' || rec.street === 'turn') && facing) return pick === 'fold' ? LEAK_IDS[6] : OVER_FOLD;
  // 5. no pair, no bet to face, a calling station in the hand (B-195: never a facing spot, so never "you call ...")
  if (!facing && hc === 'air' && station) return LEAK_IDS[1];
  // 6. the flop against several players with no bet to face and no strong hand: c-bet or check
  if (rec.street === 'flop' && !facing && n >= 3 && hc !== 'monster' && hc !== 'strong') return LEAK_IDS[3];
  // 7. one pair against several players: keep the pot small (any action scored)
  if (n >= 3 && onePair) return LEAK_IDS[5];
  // 8. a very strong hand against several players with no bet to face: bet it or check (2026-12-15, the multiway value bet is shown now)
  if (!facing && n >= 3 && hc === 'monster') return MW_VALUE;
  return null;
}
// every graded table spot books to exactly one id (B-099 c)
export const bookOf = (rec) => (rec && rec.br && rec.br.pick && rec.street && rec.street !== 'preflop' ? leakOfPost(rec) || OTHER : null);

// ---- one-button policies (B-230 / HEAL R2): what a player who always pressed one button would score on the same spot ----
// fold: fold to a bet, else check. call: call a bet, else check. bet: raise a bet / bet when checked to (its best-graded size, so
// the baseline is never underrated). Graded with the same tierOf rule as his choice, against the options stored on the record
// (rec.br.opts [{k, bb, lo, hi}]). Records without options fall back to "the policy's action is the pick's action".
export const POLICIES = ['fold', 'call', 'bet'];
const polKeys = (pol, facing) => pol === 'fold' ? [facing ? 'fold' : 'check'] : pol === 'call' ? [facing ? 'call' : 'check'] : [facing ? 'raise' : 'bet'];
export function policyRight(rec, pol) {
  const b = rec && rec.br; if (!b || !b.pick) return null;
  const want = polKeys(pol, !!rec.facing), opts = b.opts || [];
  const pk = opts.find(o => o.k === b.pick);
  const mine = opts.filter(o => want.includes(actKind(o.k)));
  if (pk && mine.length) {
    return mine.some(o => {
      const same = o.k === b.pick, loss = Math.max(0, pk.bb - o.bb);
      const overlap = !same && typeof o.hi === 'number' && typeof pk.lo === 'number' && o.hi >= pk.lo;
      return tierOf(same, loss, overlap, potOf(rec)) !== 'mistake';
    });
  }
  if (opts.length && !mine.length) return false;       // the button is not on offer here (e.g. no raise left): counts as wrong
  return want.includes(actKind(b.pick));              // old record without options: right only when it is the pick's action
}
// {fold, call, bet} -> 1/0 per policy
export const policiesOf = (rec) => Object.fromEntries(POLICIES.map(p => [p, policyRight(rec, p) ? 1 : 0]));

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

// ---- B-098 (HEAL W1-WIRE, the W1-POOL hand-off): a WITHHELD table answer facing a turn or river bet, graded two-sided on price ----
// The trust gate withholds some table answers (trust-gate.js untrustedPick); app.js stores the engine's price on the decision as
// rec.wprice = {eq, need, n} (eq = his chance vs the hands that act this way, need = the price). trust-gate.gradeWithheld judges it:
// more than 10 points over the price, folding is the miss (over-fold); more than 10 under, calling or raising is the miss
// (over-call); inside the margin it is not graded either way. Booked as an equity-vs-price record (never a vs-this-table grade,
// never priced in BB): turn spots on the light-call / over-fold pair by which answer the price says, river spots on "other spots".
// -> null | {id, mistake, side, eq, need}
export function withheldGrade(rec) {
  if (!rec || rec.mode !== 'clubwpt' || !rec.facing || !rec.wprice || !(rec.street === 'turn' || rec.street === 'river')) return null;
  if (rec.answerKind === 'table' || rec.assisted || rec.auto || rec.unreached) return null;
  const chosen = rec.chosen === 'f' ? 'fold' : rec.chosen === 'c' ? 'call' : rec.chosen === 'r' ? 'raise' : null;
  if (!chosen) return null;
  const g = gradeWithheld({ street: rec.street, toCall: 1, price: rec.wprice, chosen });
  if (!g) return null;
  const callRight = g.eq >= g.need + g.margin, foldRight = g.eq <= g.need - g.margin;
  if (!callRight && !foldRight) return null;
  const id = rec.street === 'river' ? OTHER : foldRight ? 'club-post-light-call' : OVER_FOLD;
  return { id, mistake: g.verdict === 'miss', side: g.side || (foldRight ? 'over-call' : 'over-fold'), eq: g.eq, need: g.need };
}
