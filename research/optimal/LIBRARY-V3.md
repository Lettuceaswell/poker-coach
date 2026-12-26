# Flop library v3: the next solve recipe (drafted 2026-12-19, not frozen)

Three PROOF verdicts decide it. This file is a draft; SOLVE-SPEC.md (pinned) changes only when a v3 solve night is set up.

| Row | Verdict | What it puts in the recipe |
|---|---|---|
| D7 + D34 (E004, E018) | FIX | River betting in, as the **lite river**: one 66% river bet, no raise, no all-in (`sizes.byBoard[5]`). Leaks 0.25% of pot in the full game, against 1.73% for v2's depth-limited flop. |
| D8 (E005) | FIX | Flop bet menu **33/66/125%** for the in-position player on every line, and for the out-of-position player on limped lines (`sizes.betBy`, `betByBoards: [3]`). One size cost IP 0.74% of pot, OOP 0.83% in limped pots. |
| D4 | FIX | Accept bar **0.5% of pot** (was 1.0%). |

Turn: 66% bet, 3x raise, all-in, 3 bets (as v2). Rake on (ClubWPT, as v2).

## Cost (real ClubWPT ranges, `experiments/resolve-cost/`)
| Line | v2 | lite | lite + IP menu | lite + both menus |
|---|---|---|---|---|
| BTN-BB-SRP As7d2c | 0.10 GB | 2.83 | 5.05 | 7.27 |
| SB-BB-LMP As7d2c | 0.17 | 6.30 | 10.87 | 15.45 |
| CO-BB-SRP 7s6s3h | 0.06 | 1.05 | 1.87 | 2.69 |

- Estimates; RSS measured about 1.05x for lite BTN-BB As7d2c (2.94 GB).
- Before 2026-12-19 any tree past 2 GB crashed (wasm32 arena offsets). Fixed on `proof/riverlite`: the arena is capped below 2 GB, shared scratch is taken first, and nodes past the cap run on JS buffers (slower).
- Time (one process each, shared machine, 2026-12-19):

| Spot (real ranges, rake) | Recipe | To 0.5% of pot | Passes | RSS |
|---|---|---|---|---|
| CO-BB-SRP 7s6s3h | lite | 0.32% at 289 s | 160 | about 2 GB |
| BTN-BB-SRP As7d2c | lite + IP menu | **0.49% at 1,346 s (22 min)** | 140 | 6.0 GB |
| SB-BB-LMP 7s6s3h | lite + both menus | **not reached: 0.75% at 90 min** (about 2 h projected) | 230 | 10.6 GB |
| BTN-BB-SRP As7d2c | lite + IP menu, turn cards sampled (`sampleChance: 8`) | 0.74% at 1,366 s, stopped: 7x faster passes, but it stalls near the end | 750 | about 6 GB |

## Flops per night, plainly
With about 20 GB free for 8 hours: three SRP-sized jobs at a time (6 GB, about 22 min each) make **about 65 flops a night**; a limped line runs one at a time (10.6 GB, about 2 h) for **about 4 a night**. 65 BTN-BB-SRP flops cover about 4% of that line's flops, which is **about 0.13% of his heads-up flops per night** (v2 covers 10.4%). **That is too few to matter.** v3 can't be a library yet; it is the right recipe at the wrong speed.

## The levers, cheapest first
1. **Turn-card sampling: tried, no help** (row above).
2. **Use the other cores on one solve: built 2026-12-25** (`tools/native/`, gauge `tools/score/v21-native`). The same passes as native code on every core, byte-equal to the JS solver: BTN-BB-SRP As7d2c lite + IP menu 157 s (was 1,346 s), SB-BB-LMP 7s6s3h lite + both menus 9.9 min (was about 2 h). See "After the native core" below. The plan as it was written: Memory, not CPU, caps how many solves run at once, so 13 of 16 cores sit idle. Splitting a solve's turn cards across worker threads sharing one memory (SharedArrayBuffer) is the structural fix: up to about 5x if it scales. A build, not a setting.
3. **Smaller menus where they earn least:** E005 found OOP gains about 0 with a menu in single-raised pots (already left out) and IP gains most in limped pots. A 2-size IP menu (33/125) is about 20% less memory; measure its cost in the E005 harness first.
4. **A long single night on the top 50 flops of BTN-BB-SRP** to check the pipeline end to end and stamp the first v3 files, while lever 2 is built.


## After the native core (2026-12-25)
- **Flops a night, measured under a loaded machine (load 13-16):** single-raised about **180** (one every 2.6 min; was 65), limped about **45** (one every 10 min; was 4). The top 500 (line, flop) jobs by line share x flop weight are about three nights.
- The JS solver still builds the tree (5 s) and is still the reference: every float the native core writes is byte-equal to it on the 12-spot suite (`node tools/native/parity.mjs`), and the library tables are the same bytes (`node tools/native/tables-test.mjs`).
- No 2 GB cap: the arrays are one 64-bit block (9.1 GB ran). Peak memory is the arrays themselves (0.96x).
- **Pilot nights:** `tools/native/night.mjs` solves the plan in value order with this draft recipe into `data/club-flop-lib-v3-pilot/` (untracked, not read by the app). Every file is stamped with the recipe, the input shas, the commit and the core's sha, so the accept step can take them if the frozen v3 spec equals this recipe.
- **Next lever is bytes per pass, not threads.** A pass moves about 12 GB through memory on the 4.8 GB spot (regrets twice in and once out, strategy sums once each way) and the machine has 8 real cores. Halving the stored floats (16-bit regrets and sums, as the commercial solvers store them) would about halve both time and memory, but it changes the numbers, so it needs its own exploitability check against today's files before it is used. Not started.

## What it means for a night
v2 solved about 12,000 flops a night on 14 cores at 0.1 GB each. v3 needs 2-15 GB a flop, so memory, not cores, sets the pace: with ~20 GB free, 3-6 jobs at a time. Expect hundreds of flops a night, not thousands. So v3 is solved **in line-share order** (`tools/solve9/plan.json` shares) and the v2 files stay as the fallback where v3 has no file yet, each answer saying which recipe it came from.

## Open before the first v3 night
1. ~~Time lite + menus on BTN-BB-SRP and SB-BB-LMP to 0.5% (sets flops per night).~~ Done 2026-12-25 on the native core (above).
2. Phone: the live flop solve keeps the depth-limited leaf (it can never hold a river). E019's multi-valued leaf passed on 4 small spots (0.46%); E019b runs all 12. If it passes, it is the phone's fix after a WASM port of its leaf loop.
3. Library files carry the bet menu, so the app's flop answers need to show three sizes (a UI change: the size row and grading by size).

## First pilot night (read 2026-12-26)
Two flops, because the runner skipped what did not fit in memory. Fixed: it waits. It also stopped on the mean gain, not the larger one the 0.5% bar reads (D3); fixed in the core. First solves on the fixed runner are in `night.log`; `tools/native/accept.mjs` says which files count. "About 180 a night" was measured on the mean gain and is not yet proven on the larger one.
