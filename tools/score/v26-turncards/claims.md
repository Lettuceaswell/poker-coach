# Gauge v26-turncards: a flop answer must not depend on which ten turn cards the engine happened to draw

Frozen 2026-12-26 before the change was judged. ROADMAP phase A (Truth), DECISIONS D33. Number it moves: how far a live flop answer is from the truth.

**Found** in E017's noise check: each draw of a flop answer picked 10 turn cards and dealt only those. With pocket fives on T-8-2 the call was worth
-2.8 to +9.3 BB by seed alone (8 seeds, 600 hands each) and said about +-3: a five in the ten cards comes on 1 turn in 10, not 1 in 24. Dealing every
turn card cuts that spread (SD 5.3 -> 2.1); ten times the stand-in hands does not (4.9) (`research/optimal/experiments/e020-turn-cards/why.mjs`).

**Change:** each draw goes through the whole deck, one turn card per dealt hand, in a shuffled order.
Dev look (11 stored flop drills, live settings): error 3.98 -> 2.91 BB (root mean square), 6.8 -> 7.3 s on a busy machine.

**Bars**, on 120 fresh flop decisions from seeded bot games (never his hands, never the dev drills), live settings (6 draws, the app's time budget, cold
caches), both engines on the same spots; truth = the whole-deck engine, 8 other seeds x 900 hands:
- T1 error: mean squared error over every option but fold is at most 0.7 of today's.
- T2 wrongly red: no higher a share of red grades than today.
- T3 real mistakes missed: at most 3 points more than today.
- T4 the pick: what it gives up against the best play, on average, is no more than today.
- T5 time: median per answer at most 1.15 of today's.
- T6 turn and river answers byte for byte the same (30 spots).
- T7 no lean: over all options, new minus today is within 2 SE of zero on average.

Ships only if all seven hold. Bars are never edited after this commit.

## Result (appended 2026-12-26): all seven bars hold, ships
| | today | every turn card |
|---|---|---|
| T1 squared error (typical miss) | 18.2 (4.3 BB) | **9.2 (3.0 BB)**, 0.51 of today's |
| T2 wrongly red | 4.2% | **2.7%** |
| T3 real mistakes missed | 19.7% | **17.5%** |
| T4 the pick gives up | 0.18 BB | 0.15 BB |
| T5 median time, busy PC | 4.36 s | 4.33 s |

T6: 30 of 30 turn and river answers the same. T7: new minus today -0.41 +-0.78 BB. (4 of the 120 spots were also seen in a smoke run of the script.)
What is left is ordinary sampling: a live flop answer deals only about 400 hands, at some 3 ms each.
