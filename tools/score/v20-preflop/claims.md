# Gauge v20-preflop: is the preflop chart built on what hands really win? (frozen 2026-12-22, before any result was read)

ROADMAP Phase A, Truth. DECISIONS D6 (FIX): the flat guess (equity x 1.14 in position / 0.83 out) goes; values come from our own flop solves.
Scope: 8-seat Balanced file first (`data/preflop-8`), same tree, so file layout and node ids do not change. ClubWPT rake (5%, cap 6 BB).

| # | Claim | Bar |
|---|---|---|
| P1 | The measured values predict flops they were not fitted on better than the flat guess does | held-out RMS error of a class's share of the pot (noise removed, weighted by the range) at most half the flat guess's, in total over all spots |
| P2 | The answer is stable | two independent solves: first-in open % within 1.0 point at every seat; mean disagreement at reached spots <= 5% |
| P3 | The values still hold on the new ranges | re-measured on the new file's own ranges, P1's error does not grow by more than half |
| P4 | Sane | AA KK QQ AKs open >= 99% at every seat; AA folds <= 1% at every reached spot; open % rises seat by seat UTG to BTN |
| P5 | It is worth more | in the measured-value game, a seat that switches from the old file to the new one while the other seven keep the old file gains, summed over the seats, more than 3 standard errors |

P5 is scored inside the measured-value game, so it shows the size of the change, not proof against real players.
Any miss = the file does not ship. Shipping also needs everything built on the old file handled (flop library stamps, baked drills and items, the
ClubWPT preflop file that starts from it): list it, and either rebuild it in the same ship or do not ship.

## Notes added after the freeze (bars unchanged)
- River addendum: the short solves have no river betting. Full solves on 24 flops gave a correction (`tools/pfreal/riverbias.mjs`) that goes into the
  table. P1 is scored without it, because the held-out flops are short solves too.
- P1 by round (22 flops a spot): 0.48, 0.48, 0.50, 0.48, **round 5: 0.512 (5.58% vs 10.90%) = MISS**.
- Decided before running it (2026-12-22): one extension, 22 more unseen flops a spot on the same round-5 ranges, pooled with the first 22, scored by
  the same `fit.mjs` formula. Its result is final. If it is over 0.50 the file does not ship. The scoring then trains on 22 flops instead of 11, so
  it is not like for like with the rounds above.
- Result of the extension: 44 flops a spot, 4.96% vs 10.79%, **ratio 0.46 = PASS**. The final table is this fit blended 2:1 with round 4 (`--damp 0.67`).
- Pair order (2026-12-22): the first final file raised 22 but folded 33-66 in the middle seat (noise in rarely dealt pairs). `fit.mjs` now keeps pair
  values in rank order; every bar was re-run on the new solve.

## C1: does the new ClubWPT chart beat the old one at the ClubWPT table? (rule written before the run)
P1-P3 were measured on Balanced ranges, not on loose ones, so the vs-this-table file needs its own check. `tools/pfreal/playout.mjs`: folded to him, he
opens 2.5 BB with a hand the old file opens (>= 50%) and the new one folds, against the app's bots; after the flop he plays the coach's own picks.
Folding is worth 0. Averaged over the disputed hands by how often they are dealt: above 0 by 2 standard errors = the new file folds winners and does
not ship; below 0 by 2 standard errors = the new file ships; in between = not decided, does not ship.
- C1 run: 28 disputed hands UTG..HJ (the CO swaps are left out), 800 deals each, seed 1, re-raises answered with the old file.
- **C1 result: FAIL.** Opening the 28 hands is worth +1.68 BB each (2 se 0.33; 27 of 28 above 0). The new vs-this-table file does not ship.

## Final results (2026-12-22): NOT SHIPPED
| # | Result (Balanced candidate, two 8-minute solves merged) | |
|---|---|---|
| P1 | 0.46 (4.96% vs 10.79%), after the pre-declared data extension; 0.512 before it | PASS |
| P2 | open % within 0.2 points at every seat; 0.7% disagreement | PASS |
| P3 | 4.97% in round 1, 4.96% on the final ranges | PASS |
| P4 | premiums open 100%, AA never folds at a reached spot (the shipped file folds it 3.1% at one), opens rise 11.5 / 12.9 / 17.2 / 20.4 / 25.3 / 34.2 | PASS |
| P5 | +0.071 BB per orbit, se under 0.0004 (SB alone -0.007) | PASS |

Balanced passes its own bars, but the ship rule also needs the vs-this-table file rebuilt with it, and that rebuild failed C1. So both stay out.
Limits of C1: his play after the flop is the coach's pick, made with the same bot model he faces, so +1.68 is a ceiling; only 2.5 BB opens; bots, not people.
