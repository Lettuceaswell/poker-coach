# Gauge v19-realhands: is the coach right about the hands Levi actually played?

Frozen 2026-12-22, before any re-pricing was run. ROADMAP phase A (Truth). Input: his synced record
(`~/.local/share/poker-sync`, read only, never copied into the repo: the repo is public).

**What the hands are:** practice hands at the app's ClubWPT-style table. The opponents are the app's bots, which are also the model
the coach prices against. So the audit asks two things: is the answer right *against these bots*, and does it survive if real
players differ from them?

## R. Rebuild gate (a decision that fails is dropped and counted, never guessed)
- R1: rebuilt pot, price and live seats match the stored record to 0.6 BB (amounts are stored rounded to half a BB).
- R2: the option menu matches the stored one (same kinds).
- R3: over all rebuilt decisions, the median difference between the re-priced and stored value of the pick is at most 5% of the pot.

## Verdict per decision the app called a mistake (5 seeds pooled, `tools/multiseed-price.js`)
Loss = value of the pick minus value of his play, on the live pool. "Fine bar" = `fineBar(pot)` in js/grade.js.
Other pools: `tight` (fold more), `loose` (call more), `reg` (all regulars), `honest` (all bluff rates halved).
- **HOLDS**: loss above the Fine bar, pooled 95% intervals apart, and his play still loses more than `flipBar(pot)` in all four other pools.
- **DEPENDS**: real against these bots, but in at least one other pool his play is within `flipBar(pot)` of the best (names the pool).
- **NOT PROVEN**: at or under the Fine bar, or the intervals overlap.
Also counted: decisions the app passed (best or fine) that come out as HOLDS mistakes (missed mistakes).

## What the result decides (fixed in advance)
- If under 80% of his mistake BB is HOLDS, the grade itself gets a fix (DEPENDS and NOT PROVEN must not be charged like HOLDS).
- A leak name is wrong for a decision when his action isn't the one the name describes. If over 20% of a leak's decisions are, it is split.
- Today aims at the leak with the most HOLDS BB.

## Addendum 2026-12-22: the live-noise fix (frozen after the audit and noise.mjs, before the fix was run on anything)
What the audit found: the rebuild is exact (reads match to 0.00), R3 misses its bar (5.3% vs 5%) because the *stored* value is noisy:
the live answer is one random draw (40 pseudo hands, one turn-card pool), and its interval cannot see that. On his flop/turn
decisions 27.3% of red grades are wrong against the deep answer; the pick itself is off by more than the Fine bar 8.3% of the time.

Fix under test: the live answer splits its time over several independent draws and widens its interval by their spread.
Judged on HELD-OUT spots (hero spots from seeded bot games, `holdout.mjs`, never his hands), truth = 8 seeds pooled at 1.5 s each,
every option graded as if he had played it, baseline and fix in the same run:
- N1 wrongly red: at least halved against the one-draw answer, and at most 6%.
- N2 real mistakes missed: no more than 5 points worse than the one-draw answer.
- N3 pick off by more than the Fine bar: at least halved.
- N4 time per answer: at most 1.6x the one-draw answer on this PC.
