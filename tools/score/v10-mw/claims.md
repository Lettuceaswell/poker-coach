# Gauge v10-mw: multiway value bets (frozen 2026-12-15, before any measurement)

ROADMAP phase A (Truth). The number it moves: the share of his real postflop decisions that have a trusted, graded answer.

**Why.** At his table 55-75% of flops have three or more players (v9-pool). The trust gate withholds every bet or raise there, because
claim C8 (one pair, multiway) fails. So the app never says "bet" in a multiway pot: all 177 multiway drill spots answer check, fold or
call, and a multiway bet at the table is never graded. C8 is about one pair. Nothing sourced says to check a set into two callers.

**The claim.** With three or more players and no bet to face, a very strong made hand (two pair using both cards, a set, trips with a
good kicker, a straight or better: handclass.js `veryStrong` / `monster`, legacy class `monster`) bets for value. One pair and air stay
under C5 / C8, withheld.

**Sources** (found by web search 2026-12-15; read as search summaries, not in full):
- Upswing Poker via PokerNews, "4 Tips to Stop Spewing Chips in Multi-way Pots":
  https://www.pokernews.com/strategy/4-tips-to-stop-spewing-chips-in-multiway-pots-31131.htm (value-bet stronger hands multiway; bluff less)
- PokerNews on a GTO Wizard multiway review, "Struggling in Multiway Pots?":
  https://www.pokernews.com/strategy/struggling-in-multiway-pots-gto-wizard-shows-the-answer-51069.htm (multiway betting ranges are narrow and strong)
- CLUBWPT.md B4 (stations pay off value bets) and D5 (multiway lessons).
- No source says how big; sizes are not part of this claim.

**Measurement.** `node tools/heal/mw-value-claims-test.js`. The 12 frozen v8 boards (`tools/score/v8/claims.js` BOARDS), hero holds the
`strong` hand (a set), hero is seat 0 and it is checked to him, `reads` set the archetypes (conf 0.95), stacks 76 BB behind, rake as v8,
seeds 8820000+i. Flop/turn answers use a fixed 4000 worlds; river answers the 1500 ms budget (as river-claims-test).
`lift` = best bet option minus check, in BB.

| id | spot | pass rule |
|---|---|---|
| M1 | flop, 3 players (casual + fish), pot 9 BB | bet picked in >= 10/12 AND lift >= 0.5 BB in >= 10/12 |
| M2 | turn, 4 players (casual + fish + bigfish), pot 14 BB | bet picked in >= 10/12 AND lift >= 0.5 BB in >= 10/12 |
| M3 | river, 3 players (casual + fish), pot 24 BB | bet picked in >= 10/12 AND lift >= 0.5 BB in >= 10/12 |
| M4 | turn, 3 players (reg + reg), pot 14 BB: a tough field, so the answer is not only our loose model | bet picked in >= 9/12 |
| M5 | the gate opens: of the bet picks in M1-M4, `untrustedPick` (with the hand class) shows >= 90% | |
| M6 | the gate stays shut: every bet pick with air (flop, casual + fish, the C5 arm) or one pair (turn, casual + fish, the C8 arm) is withheld; so is every multiway raise and every multiway bet with no hand class | 100% |

The gate change ships only if M1-M6 all pass. Thresholds are never edited after this commit.
