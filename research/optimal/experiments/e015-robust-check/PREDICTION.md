# E015: does the engine's own robustness check find E013's fragile spots? (frozen before the run, 2026-12-17)

DECISIONS D1, second half: the engine's `robust` check gains the call-stickiness and fold-bar changes, so every future spot
is tested the way E013 tested the 114 Ladder spots, without a 38-model overnight run.

## The change under test
Two new alternative pools in `js/postflop/poolbr.js`, next to `reg` and `shifted` (which stay as they are: the softening rule
and gauge v8 read them):
- `tight`: every archetype's postflop `stick` x0.7 and fold bars `fcut`, `fcutL`, `fcutR` x1.3 ("they fold more than most")
- `loose`: `stick` x1.3 and fold bars x0.7 ("they call more than most")

E013's four biggest drivers are exactly these four one-at-a-time changes (stick x0.7: 28 flips, fold bar x1.3: 12,
stick x1.3: 11, fold bar x0.7: 6); 35 of its 40 fragile spots flip under at least one of them. Each pool here moves both
numbers at once, in the direction that means the same thing to him.

A spot is **table-dependent** (`robust.dep`) when, under `tight` or `loose`, the best play of another kind (fold / check-call /
bet-raise) beats the best play of the shown pick's kind by more than E013's bar, max(0.5 BB, 3% of the pot).

## Run
The 114 Ladder items (`tools/build-club-post-items.js` ITEMS), `brAnswer` with the build's options (seed 7, robust on).

## Bars (written before the run)
- **Recall:** the check flags at least **30 of the 35** E013 fragile spots that flip under one of the four.
- **False alarms:** it flags at most **12** spots outside E013's 40 (a combined pool is stronger than one change at a time,
  so some extra flags are expected; more than 12 means the pools are too strong).
- **Cost:** the robust pass (all four alt pools) adds at most **40%** to the median answer time against the reg+shifted pass
  (node, same seeds).

Pass all three: the check ships as the test for every new spot, and `mark-table-dep.mjs` falls back to it for any spot E013
didn't run. Fail recall or false alarms: change the pool strength once (x0.8 / x1.2), re-run, report both. Fail cost: the
check runs at build time only, never on the phone.
