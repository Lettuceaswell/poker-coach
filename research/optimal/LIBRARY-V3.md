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
- Time: lite CO-BB-SRP 7s6s3h reaches 0.32% in 289 s on one core. The big lines are not timed yet (next step).

## What it means for a night
v2 solved about 12,000 flops a night on 14 cores at 0.1 GB each. v3 needs 2-15 GB a flop, so memory, not cores, sets the pace: with ~20 GB free, 3-6 jobs at a time. Expect hundreds of flops a night, not thousands. So v3 is solved **in line-share order** (`tools/solve9/plan.json` shares) and the v2 files stay as the fallback where v3 has no file yet, each answer saying which recipe it came from.

## Open before the first v3 night
1. Time lite + menus on BTN-BB-SRP and SB-BB-LMP to 0.5% (sets flops per night).
2. Phone: the live flop solve keeps the depth-limited leaf (it can never hold a river). E019's multi-valued leaf passed on 4 small spots (0.46%); E019b runs all 12. If it passes, it is the phone's fix after a WASM port of its leaf loop.
3. Library files carry the bet menu, so the app's flop answers need to show three sizes (a UI change: the size row and grading by size).
