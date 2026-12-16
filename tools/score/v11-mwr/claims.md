# Gauge v11-mwr: multiway value raises (frozen 2026-12-16, before any measurement)

ROADMAP phase A (Truth). Moves: the share of his postflop decisions with a trusted, graded answer. Multiway raises are the largest group
the gate still withholds (58 of 877 decisions, `tools/heal/mw-gate-coverage.js`, 2026-12-15).

**The claim.** On the flop or turn with three or more players, facing a bet, a very strong made hand (handclass.js `veryStrong` /
`monster` = 4-word class `monster`) never folds and mostly raises for value. Raises with one pair, a draw or nothing, and every river
raise, are not part of this claim and stay withheld.

**Sources.** tools/score/v10-mw/claims.md sources (value-bet strong hands multiway; stations pay off: CLUBWPT.md B4). A source that
speaks to raising (not slow-playing) big hands in loose multiway pots is still to be found; the gate opens only if one is recorded here
under "Sources added" with its URL. Adding a source does not change any threshold.

**Measurement.** `node tools/heal/mw-raise-claims-test.js`. The 12 frozen v8 boards, hero (seat 0) holds the `strong` hand (a set).
Hero checked, seat 1 bet, seat 2 called, action is back on hero. Reads conf 0.95, stacks 76 BB behind, rake as v8, seeds 8830000+i,
4000 worlds. `lift` = best raise option minus call, in BB.

| id | spot | pass rule |
|---|---|---|
| R1 | flop, pot 9 BB, seat 1 (fish) bets 6, seat 2 (casual) calls: pot 21, 6 to call | fold picked 0/12 AND raise picked >= 8/12 AND lift >= 0.5 BB in >= 8/12 |
| R2 | turn, pot 14 BB, seat 1 (fish) bets 9, seat 2 (casual) calls: pot 32, 9 to call | same as R1 |
| R3 | turn as R2 but seat 1 and seat 2 are regs (a tough field) | fold picked 0/12 AND raise picked >= 6/12 |
| R4 | the gate opens: of the raise picks in R1-R3, `untrustedPick` (with the hand class) shows >= 90% | |
| R5 | the gate stays shut: every raise pick with the `med` hand (one pair) or the `air` hand in the R1 and R2 spots is withheld; so is every multiway river raise, every multiway raise with no hand class, and every heads-up or multiway raise the old rules withheld for another reason (river raise, bluff into a station) | 100% |

The gate change ships only if R1-R5 all pass and a raising source is recorded. Thresholds are never edited after this commit.

## Sources added (2026-12-16; pages opened and quotes copied by a fetch agent, not re-read by the overseer; no threshold changed)
- PokerStrategy, weekly special on slow-playing: https://www.pokerstrategy.com/strategy/weekly-specials/1402/ : "If so, you're almost always better off raising than simply calling." (slow-play only when no protection is needed and calling earns more). Supports.
- PokerNews, "A Multi-Way Hand: Raise for Value or Call to Keep Players In?": https://www.pokernews.com/strategy/a-multi-way-hand-raise-for-value-or-call-to-keep-players-in-23744.htm : "In retrospect I should have raised to build a pot against a strong range" (bottom set, multiway). Supports.
- PokerListings, "Two views on flopping a set in a multi-way pot": https://pokerlistings.com/poker-strategies/pro-tips/two-views-on-flopping-a-set-in-a-multi-way-pot : two pros split: "in general you should 3-bet here" vs "against pros I would slow play". Mixed; the slow-play view is about pros, not loose tables.
- None of the three is specific to loose recreational fields; CLUBWPT.md B4 (stations pay off) carries that half.
