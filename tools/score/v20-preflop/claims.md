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
