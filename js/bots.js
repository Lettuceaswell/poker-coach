// "Normie" opponents: average-ish players with a leak each.
import { chen, equity } from './cards.js';

export const PERSONAS = {
  station: { play: 4, raise: 11, threeBet: 13, aggr: 0.2, bluff: 0.03, stick: 1.6, noise: 0.08 },
  rock: { play: 8, raise: 9, threeBet: 12, aggr: 0.4, bluff: 0.02, stick: 0.8, noise: 0.04 },
  maniac: { play: 3, raise: 5, threeBet: 9, aggr: 0.75, bluff: 0.28, stick: 1.2, noise: 0.12 },
  regular: { play: 7, raise: 7, threeBet: 11, aggr: 0.55, bluff: 0.1, stick: 1.0, noise: 0.05 },
  fish: { play: 5, raise: 12, threeBet: 14, aggr: 0.3, bluff: 0.08, stick: 1.35, noise: 0.18 },
};
export const PERSONA_KEYS = Object.keys(PERSONAS);

// ClubWPT Gold pool archetypes (opt-in via makeBot opts.pool === 'clubwpt'). Same fields as PERSONAS.
// Never shown on any screen before the read-the-table reveal.
export const CLUB_PERSONAS = {
  // Preflop fields (play, raise, threeBet, pstick, iso, noise) feed the preflop pool tree (data/preflop-8-pool.*, tools/pool-lock.js) and poolbr.preflopProb.
  // Real-pool retune 2026-12-11: preflop fields refit so each archetype's VPIP/PFR lands in its profile-card bucket (MEASURED, real-pool-check);
  // pstick (preflop call stickiness, apart from postflop stick) and iso (lower raise bar behind a limp) chase Levi's read (NOT measured):
  // more limping first in, more players to the flop. Postflop: reg fcut/fcutL/fcutR, casual fcut/fcutL/fcutR, maniac aggr/bluff/fcut/fcutL
  // re-fit to pool-targets.json bands after the preflop change (node tools/heal/pool-target-test.js).
  // Postflop fields retuned by HEAL/W1-POOL (B-096) to tools/score/pool-targets.json (ASSUMPTION bands, sources there); check with
  // node tools/heal/pool-target-test.js. fcut/fcutL/fcutR = fold bar flop/turn/river; mwk = multiway call softening (callEq);
  // bluff = flop/turn stab rate, bluffR = river (bluffOf); rraise = river raise bar.
  reg: { play: 5.5, raise: 5.8, threeBet: 12.5, aggr: 0.6, bluff: 0.45, bluffR: 0.25, bluffRR: 0.0375, pstick: 2.5, stick: 0.8, noise: 0.05, fcut: 0.22, fcutL: 0.26, fcutR: 0.38, rraise: 0.85, mwk: 0.4 , iso: 2.8},
  casual: { play: 5.2, raise: 7.6, threeBet: 16, aggr: 0.25, bluff: 0.3, bluffR: 0.02, pstick: 10, stick: 1.3, noise: 0.12, fcut: 0.42, fcutL: 0.55, fcutR: 0.6, rraise: 0.9, mwk: 0.4 , iso: 2},
  fish: { play: 4.6, raise: 6.3, threeBet: 15, aggr: 0.36, bluff: 0.3, bluffR: 0.03, pstick: 3, stick: 2.3, noise: 0.16, fcut: 0.8, fcutL: 0.85, fcutR: 0.95, rraise: 0.8, mwk: 0.4 , iso: 2.6},
  bigfish: { play: 2.8, raise: 9, threeBet: 15, aggr: 0.4, bluff: 0.3, bluffR: 0.03, pstick: 4, stick: 2.1, noise: 0.18, fcut: 0.5, fcutL: 0.62, fcutR: 0.74, rraise: 0.8, mwk: 0.4 , iso: 1.5},
  // HEAL/A-RIVER: river bluffR reg .15 -> .25, maniac .35 -> .80 (bluffRR keeps their river bluff-RAISE rate at the old .25 x bluffR), so the share of weak hands in their river bets sits in
  // pool-targets.json river.bands.betWeak (reg 8-35 from R6; maniac >= 28, at least the equilibrium bluff share, R5/R6). reg fcut .28 -> .26, fcutL .28 -> .30: flop fold toward R1
  // (41.9 overall, 46.0 vs half pot; was 55-60 vs a 2/3-pot bet) with WTSD and the v8 bands held.
  maniac: { play: 3.9, raise: 5.4, threeBet: 10, aggr: 0.9, bluff: 0.75, bluffR: 0.8, bluffRR: 0.0875, pstick: 5, stick: 1.2, noise: 0.12, fcut: 0.32, fcutL: 0.3, fcutR: 0.38, mwk: 0.4 , iso: 3.1},
  // Real-pool retune (2026-12-11): passive nit, MEASURED from profile cards 11/3 (62k hands), 11/9 (15k), 18/13
  // (research/clubwpt-profiles.md "What the cards show" #4). Limps or calls strong hands, raises only monsters.
  // v9 re-fit (2026-12-18): v9's size change left four stats on band edges (pool-check-r8 failed 3 of 3 seed pairs). Centred, one knob each:
  // nit fcutR .45 -> .55 (wtsd 30-32 -> 25-28, band 20-32), casual fcutR .65 -> .60 (wtsd 28-30 -> 30-31, band 28-38), bigfish fcut .60 -> .50
  // (fold to c-bet 33-36 -> 22-25, band 15-35), weights casual .20 -> .18 / reg .23 -> .25 (middle bucket 43 -> 41 vs measured 39.2 +-6). 6 of 6 seed pairs in band.
  nit: { play: 7, raise: 8.5, threeBet: 11, aggr: 0.35, bluff: 0.1, bluffR: 0.02, pstick: 3, stick: 0.9, noise: 0.05, fcut: 0.3, fcutL: 0.35, fcutR: 0.55, rraise: 0.9, mwk: 0.4 , iso: 1.5},
};
// Bump when a ClubWPT-only decide() formula changes without a CLUB_PERSONAS value change; folded into the pool hash so pool-check.json goes stale.
export const CLUB_MODEL_VERSION = 9; // 9 = flop/turn bluffs sized like value bets too, no size tell on any street (DECISIONS D27); 8 = real-pool retune: nit archetype, new seat mix, open sizes 2/3/5/8-10 BB (CLUB_OPEN_SIZES); 7 = river bluffs sized like value bets, no size tell (HEAL/A-RIVER); 2 = postflop call bar potOdds + fcut/fcutL; 3 = river raise bar rraise; 4 = river call bar fcutR; 5 = multiway callEq (mwk) + river bluffR (HEAL B-096); 6 = river bluff-raise 0.25 x bluffR (raiseBluffOf)
// Real-pool retune (2026-12-11): seat mix fitted to the profile-card buckets (research/clubwpt-profiles.csv, MEASURED, 51 players):
// nit 8 | 21-30 VPIP 23 (reg) | 31-40 39 (casual + fish) | 41+ passive 8 (bigfish) | 41+ raiser 22 (maniac). Maniac set to .18 / fish .23
// (LR -4, middle +4, inside +-5): at .22 maniacs the prior broke direction claim C5 (multiway c-bet less, river-claims-test). Check: node tools/real-pool-check.js
export const CLUB_WEIGHTS = { reg: 0.25, casual: 0.18, fish: 0.23, bigfish: 0.08, maniac: 0.18, nit: 0.08 };
// ClubWPT open sizes (Levi's read 2026-12-11, NOT measured: research/levi-reads-2026-12-11.md): 2, 3 and 5 BB about equally often,
// 8-10 BB fairly common. No hand-strength tell in the size, so poolbr/pool-lock need no size model (only toCall moves the call bar).
export const CLUB_OPEN_SIZES = [[2, 0.29], [3, 0.29], [5, 0.29], [8, 0.065], [10, 0.065]];
const clubOpenBB = (rng) => { let r = rng(); for (const [x, w] of CLUB_OPEN_SIZES) { r -= w; if (r < 0) return x; } return 3; };
export const CLUB_KEYS = Object.keys(CLUB_PERSONAS);
export function drawClub(rng) {
  let r = rng();
  for (const k of CLUB_KEYS) { r -= CLUB_WEIGHTS[k]; if (r < 0) return k; }
  return CLUB_KEYS[CLUB_KEYS.length - 1];
}

// Lifetime profile numbers (Levi 2026-12-15): what a ClubWPT profile card shows, not hands at this table. Centre = the archetype's
// measured VPIP/PFR from the bots' own play (node tools/real-pool-check.js, 2026-12-15); each player varies around it like real cards do.
export const CLUB_LIFE = { bigfish: [59, 5], nit: [13, 6], fish: [36, 13], casual: [33, 8], reg: [26, 16], maniac: [50, 21],
  station: [45, 6], rock: [15, 11], regular: [23, 18], fish6: [38, 10] }; // 6-max personas: typical card shapes, not measured
export function lifeStats(persona, rng = Math.random) {
  const [v0, r0] = CLUB_LIFE[persona] || [30, 12];
  const j = (w) => (rng() + rng() - 1) * w;
  const vpip = Math.max(8, Math.min(80, Math.round(v0 + j(6))));
  const pfr = Math.max(1, Math.min(vpip - 1, Math.round(r0 + j(4))));
  return { vpip, pfr };
}
const NAMES = ['riverrat', 'kev_22', 'jess.b', 'nitbot', 'lucky7', 'mo_money', 'ace_hi', 'big_sal',
  'chipz', 'turbo_tom', 'lindz', 'dee.dee', 'Porkchop', 'mr_fold', 'cardsharkk', 'tilted_tina',
  'gutshot_g', 'sammie', 'potlord', 'jjforlife', 'r0ckstar', 'busterb', 'tabby_cat', 'nuts_or_bust',
  'grandpa_joe', 'sunnyside', 'kingkongg', 'velvet', 'el_gato', 'hotdog_hal'];
export function makeBot(taken = new Set(), rng = Math.random, opts = null) {
  const pick = (arr) => {
    const free = arr.filter(x => !taken.has(x));
    const v = free[Math.floor(rng() * free.length)] ?? arr[0];
    taken.add(v);
    return v;
  };
  if (opts && opts.pool === 'clubwpt') { const persona = drawClub(rng); return { name: pick(NAMES), persona, pool: 'clubwpt', isBot: true, life: lifeStats(persona) }; } // own Math.random: seeded tools keep their bot stream
  const persona = PERSONA_KEYS[Math.floor(rng() * PERSONA_KEYS.length)];
  return {
    name: pick(NAMES),
    persona,
    isBot: true,
    life: lifeStats(persona === 'fish' ? 'fish6' : persona),
  };
}

// ClubWPT-only (B-096, HEAL/W1-POOL): the call test sees equity vs random hands per opponent, softened. Equity vs k random hands
// is about (equity vs one)^k, so the raw number punished every multiway call (a station folded 50-75% to a flop bet 3-way while
// folding 12% heads-up). callEq = e^(1/(1 + mwk*(opps-1))): mwk 1 = judge the hand as if heads-up, 0 = the raw multiway number.
// The value and raise bars already scale with the number of opponents (valueT/raiseT below); only the call bar did not.
// poolbr.modelDist applies the same transform to its call threshold (exact: x^w is monotone).
export const callExp = (P, opps) => (P.mwk != null && opps > 1 ? 1 / (1 + P.mwk * (opps - 1)) : 1);
export const callEq = (e, P, opps) => { const w = callExp(P, opps); return w === 1 ? e : Math.pow(Math.max(0, e), w); };
// ClubWPT-only (B-096): bluffR = how often a checked-to player bets (or raises) without a hand on the RIVER; P.bluff covers flop
// and turn. Passive players stab a flop or turn now and then but rarely bluff the river (CLUBWPT.md B6, ASSUMPTION).
export const bluffOf = (P, street) => (street === 'river' && P.bluffR != null ? P.bluffR : P.bluff);
// Bluff-raise rate when facing a bet: 0.4 x the stab rate, 0.25 x on the river (micro-stakes river raises are value-heavy;
// ASSUMPTION, keeps a river raise a strong-hand signal now that river calls are tighter, run8-br-test posterior check).
// A-RIVER: bluffRR (when set) is the river bluff-raise rate itself, so raising a maniac's river BET bluffs (bluffR) does not also make
// his river raises bluffier: river raises stay a strong-hand signal (pool-targets.json river.raiseStrong; run8-br-test posterior check).
export const raiseBluffOf = (P, street) => (street === 'river' && P.bluffRR != null ? P.bluffRR : bluffOf(P, street) * (street === 'river' && P.bluffR != null ? 0.25 : 0.4));
// ClubWPT-only (HEAL/A-RIVER): which bets carry no size tell. The old bots bet every bluff at exactly half the pot, so the model read
// any bigger river bet as pure value (a maniac's 2/3-pot barrel could never be a bluff). Recreational bluffs come at every size
// (pool-targets.json source R7: fish overbet leads still hold 28-37% weak hands), so on the streets listed here a bluff is drawn
// from the value-bet sizes (45-85% of the pot). poolbr.modelDist reads the same predicate.
// D27 (model v9, 2026-12-18): the flop and turn too. Their bluffs were exactly half the pot while value bets drew 45-85%, so the
// model read a size tell no real player gives (any flop/turn bet off 0.5 pot was pure value).
export const BLUFF_LIKE_VALUE_STREETS = ['flop', 'turn', 'river'];
export const bluffSizedLikeValue = (P, street) => P.bluffR != null && BLUFF_LIKE_VALUE_STREETS.includes(street);
const roundTo = (x, unit) => Math.max(unit, Math.round(x / unit) * unit);

export function decide(game, seat, rng = Math.random) {
  const p = game.players[seat];
  // 'fish' and 'maniac' exist in both tables: ClubWPT tables (rake on, or bot marked pool) use the club params.
  const club = game.rake || p.pool === 'clubwpt';
  const P = (club && CLUB_PERSONAS[p.persona]) || PERSONAS[p.persona] || CLUB_PERSONAS[p.persona] || PERSONAS.regular;
  const L = game.legal();
  const bb = game.bb;
  const pot = game.totalPot;
  const raise = (to) => ({ type: 'raise', to: roundTo(Math.min(to, L.maxTo), game.sb) });
  const call = () => ({ type: L.canCheck ? 'check' : 'call' });
  const fold = () => ({ type: L.canCheck ? 'check' : 'fold' });
  const r = rng();

  if (game.street === 'preflop') {
    let s = chen(p.cards) + (rng() - 0.5) * P.noise * 20;
    const n = game.players.length;
    const fromBtn = (seat - game.button + n) % n;
    if (fromBtn === 0 || fromBtn === n - 1) s += 1; // button / cutoff play wider
    const toCallBB = L.toCall / bb;
    const unopened = game.currentBet <= bb;
    if (unopened) {
      const limpers = game.players.filter(q => !q.folded && q.bet === bb).length - 1;
      // iso (ClubWPT only): after a limp the raise bar drops by P.iso, so players limp first in and raise behind limpers
      // (Levi's read 2026-12-11, NOT measured: "most players limp until someone opens"). Mirrored in pool-lock.js poolRow and poolbr.preflopProb.
      const rT = club && P.iso && limpers > 0 ? P.raise - P.iso : P.raise;
      if (s >= rT && L.canRaise) return raise(club ? clubOpenBB(rng) * bb : (2.5 + rng() + Math.max(0, limpers)) * bb);
      if (s >= P.play) return call();
      return fold();
    }
    if (s >= P.threeBet && L.canRaise && game.raiseCount < 4) return raise(game.currentBet * (2.8 + rng() * 0.7));
    const need = P.play + Math.log2(1 + toCallBB) * 1.6 / (P.pstick ?? P.stick); // pstick (ClubWPT only): preflop call stickiness, apart from the postflop stick
    if (s >= need) return call();
    if (L.toCall <= bb * 0.5) return call();
    return fold();
  }

  const opps = game.players.filter((q, i) => i !== seat && game.inHand(q)).length;
  const e = equity(p.cards, game.board, Math.max(1, opps), 160, rng) + (rng() - 0.5) * P.noise;
  const base = 1 / (opps + 1);
  const valueT = base + 0.25 * (1 - base);
  const raiseT = Math.max(base + 0.5 * (1 - base), game.street === 'river' && P.rraise != null ? P.rraise : 0); // ClubWPT-only: passive river raises are value-heavy (rraise absent in PERSONAS)

  if (L.canCheck) {
    if (e > valueT && r < 0.45 + P.aggr * 0.5 && L.canRaise) return raise(pot * (0.45 + rng() * 0.4));
    if (r < bluffOf(P, game.street) && L.canRaise) return raise(pot * (club && bluffSizedLikeValue(P, game.street) ? 0.45 + rng() * 0.4 : 0.5)); // A-RIVER: no size tell (bluffSizedLikeValue)
    return call();
  }
  const potOdds = L.toCall / (pot + L.toCall);
  if (e > raiseT && rng() < P.aggr && L.canRaise && game.raiseCount < 4) {
    return raise(game.currentBet * 2.5 + pot * 0.3);
  }
  const fc = game.street === 'river' && P.fcutR != null ? P.fcutR : (game.street !== 'flop' && P.fcutL != null) ? P.fcutL : (P.fcut || 0); // ClubWPT-only postflop fold bars (absent in PERSONAS): fcut flop, fcutL turn/river
  if (callEq(e, P, opps) * P.stick > potOdds + fc) return call();
  if (rng() < raiseBluffOf(P, game.street) && L.canRaise && game.raiseCount < 3) return raise(game.currentBet * 2.5);
  return fold();
}
