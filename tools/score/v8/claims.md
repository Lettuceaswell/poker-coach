# Gauge v8: 8 direction claims (frozen with the ruler)

Written and committed before the engine (`js/postflop/poolbr.js`) existed in git (R8-D2). Machine twin: `claims.js` (the measurement code).
Each claim is scored 1 point (soundness "directions", 8 points). A claim measures the engine's `brAnswer` over 12 seeded constructed spots per
arm (boards and hands in `claims.js` `BOARDS`, seeds 8810000+i, `reads` sets the archetype with conf 0.95, rake 5% cap 8 BB, chips with bb=10,
effective stacks 76 BB behind) and passes only if the numeric rule holds. Directions are judged on the engine's option values in BB
(`gain` = best bet minus check; `call EV` = call minus fold) and on the picks. A claim whose measurement cannot run (engine missing) scores 0.

| id | claim | sources | pass rule |
|---|---|---|---|
| C1 | vs a station, bet thinner for value | CLUBWPT B4 (deepfold thin value 1.4 vs 0.4 BB); GTO Wizard blog "exploiting profiles episode I" | med hand, river, checked to hero: gain vs fish > vs reg by >= 0.30 BB in >= 9/12; bet picked vs fish in >= 3 more spots than vs reg |
| C2 | vs a station, bluff less | CLUBWPT B4; GTO Wizard blog; RNR (Johanson et al. NeurIPS 2007) | air, river: gain vs fish < vs reg by >= 0.30 BB in >= 9/12; bet picked vs fish in <= 2/12 |
| C3 | vs a passive player's river raise, fold more medium hands | CLUBWPT B6 (folk wisdom, unquantified), D5 | med hand, hero bets 12 BB into 24, raised to 36: call EV vs casual < vs maniac by >= 0.50 BB in >= 10/12; fold picked vs casual in >= 4 more than vs maniac |
| C4 | vs a maniac, call down wider | CLUBWPT B4; GTO Wizard "exploiting profiles" | second pair vs 16 BB bet into 24: call EV vs maniac > vs reg by >= 0.50 BB in >= 9/12; call picked vs maniac in >= 3 more |
| C5 | multiway, c-bet less than heads-up | CLUBWPT D5; GTO Wizard multiway articles (URL UNVERIFIED) | flop, air, hero PFR: gain 3-way < HU by >= 0.20 BB in >= 9/12; bet picked HU in >= 3 more than 3-way |
| C6 | vs a station, value-bet bigger | GTO Wizard "exploiting profiles episode I"; CLUBWPT B4 | set, river: mean best bet size vs fish >= 1.05 x vs reg; larger vs fish in >= 5/12, smaller in <= 2/12 |
| C7 | fold more to a passive player's turn + river barrel | CLUBWPT B6, D5 | second pair vs turn bet + river bet 20 BB into 44: call EV vs casual < vs maniac by >= 0.50 BB in >= 10/12; fold picked vs casual in >= 3 more |
| C8 | multiway, check one-pair hands more | CLUBWPT D5; GTO Wizard multiway solves (UNVERIFIED URL) | turn, med hand, pot 14: gain 3-way < HU by >= 0.20 BB in >= 9/12; bet picked HU in >= 3 more |

Spot encoding: `pot` is the total pot at the decision including bets already in; `toCall`, `currentBet`, `raiseCount`, `history` as in HOOKS `spotFromGame`.
Thresholds were fixed before any engine answer existed; they are never edited after the freeze.
