# Gauge v30-fastdeal: the live answer deals far more hands in less time, and says the same thing hand for hand

Frozen 2026-12-27, before the engine was changed. ROADMAP phase A (Truth). Number it moves: how far a live flop or turn answer is from the truth
(typical miss 3.0 BB on the flop after v26), and how long he waits for it.

**Found** by profiling ten fresh flop spots (6 draws x 64 hands): about 65% of the time is binary searches for win chances against random hands
(`lowerBound`, `oneParts`, `eExact2`), and the read on every opponent is rebuilt from nothing for each of the six draws, though it does not depend on
the draw. The 64-hand minimum per draw, not the time budget, sets how many hands he gets today.

**Change** (`js/postflop/poolbr.js`): (1) win chances by table lookup, the same whole numbers as before; (2) one read shared by the six draws;
(3) the time saved is spent on more hands. No rule, model or price changes, so no stored answer is re-priced.

**Bars.** Both engines on the same spots, seeded bot games, never his hands. Dev spots: seed base 31,000,000. Judged on seed bases 32,000,000 (flop)
and 33,000,000 (turn, river).
- F1 same answers: at a fixed seed and hand count, every option value and interval identical to the last bit: 40 flop, 20 turn, 20 river spots.
- F2 work: total CPU for the 40 flop spots of F1 at most 1/3 of today's.
- F3 live error, 80 flop spots at live settings (6 draws, the app's time budget, cold caches): mean squared error at most 0.6 of today's.
  Truth = 8 other seeds x 900 hands, the mean of nothing either engine was judged on.
- F4 wrongly red: no higher a share of red grades than today; real mistakes missed: no higher than today + 1 point.
- F5 wait: median live time at most 0.75 of today's, and the slowest tenth no slower than today's.
- F6 turn, 40 spots at live settings: mean squared error no higher than today's, median time no longer than today's.
- F7 memory: peak heap over 20 flop answers in one process at most 1.25 of today's (the iPhone kills heavy pages).

Ships only if all hold. Bars are never edited after this commit.

## Second try (written 2026-12-27 before it was run)
First judged run: F1, F2, F4, F5, F6, F7 hold; **F3 misses: 3.52 against 5.22 = 0.67 of today's, bar 0.60** (`result-*.json`). What is left sits in pots with four and
five players. One change: a hard spot may deal for 3.5 s, was 2.5 (`LIVE_MS`); easy spots still stop when precise enough. The same bars, on new spots because the
first 80 have been seen: seed bases 36,000,000 (flop) and 37,000,000 (turn). F1, F2 and F7 do not depend on the time cap (F1, F2 run at a fixed hand count).

**Second try: all bars hold, ships.** Flop (80 new spots): squared error 12.1 -> 5.03 (0.42 of the old, bar 0.60); red but fine 2.6% -> 2.5%; real mistakes missed 14.8% -> 7.9%;
median wait 8.6 -> 3.6 s, slowest tenth 12.0 -> 4.2 s. Turn (40): 6.32 -> 1.41, 6.1 -> 2.2 s. Memory 334 -> 267 MB. Hands dealt 503 -> 6,583 (flop). Waits are on a PC
running other heavy jobs, so read them against each other, not as phone times. The runner first died of its own memory cap (each spot loads engine copies node never frees)
with no score printed; workers now leave after six spots, and a run with a missing spot is refused.
