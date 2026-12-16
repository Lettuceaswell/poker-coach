# Gauge v11-leaks, lane TYPES: notes (branch leaks2/types, CACHE v107)

## Claims (frozen in claims.md; numbers measured on this branch)
| Claim | Result | Measured |
|---|---|---|
| L1 coverage | pass | biggest bucket 18.7% by pot (call-maniac; limit 30%, was 49.7%); no id and no habit 11.9% (limit 12%, was 19.6%). Remainder: very strong hand facing a river bet 7.1%, nothing facing a river bet 3.3% |
| L2 naming | **fail as written: 12 of 15** (need 13) | a 3/3, b 3/3, c 3/3, d 0/3, e 3/3. See "(d) cannot pass honestly" |
| L3 clean player | pass | 3 seeds x 300 graded: 0 open leaks, 0 open habits, no habit sentence; window run: both new ids 'fine' |
| L4 one button | pass | 10,000 seeded runs per button and id: 0 closes; real recorder checks; habits never close for a one-button player |
| L5 record safety | pass | migrate-test 59/59: every existing id byte-identical; other + new ids sum to old other; gone-hand chances stay; backup round trip; runs once |
| L6 stage and exams | pass | exams.js untouched; FAMILIES and "fixed N of 7" unchanged on the fixture |
| L7 words | pass | words-test 279/279 |
| B1 | see test list below | |
| B2 | pass | migrate-test and run8-grade-test: only vs-this-table, graded decisions are booked; assisted, auto, withheld never count |

## (d) cannot pass honestly
Player (d) calls every big turn bet with top pair. At this table the answer engine says that call is right almost every time:
in 3 runs x 300 graded decisions he made 0 light-call mistakes with top pair against a big bet (8 to 19 such chances per run).
There is no lost BB to rank, so no leak is named. Passing would need a sentence that tells him to fold a call the app grades as
right. The test keeps (d) as specified and reports it. The claim is mis-specified for this pool; the overseer rules.

## What was built
- `habitOf(rec)` + `HABIT_WORDS` (situation only). Flop/turn facing a bet: very strong hand, draw with no pair, nothing, top pair
  or better vs a big bet, facing a raise after he bet (new field `raised`), players still to act behind (new field `behind`),
  weak or medium pair. Top pair vs a small bet has no habit. Calling-station value bets split flop / later streets.
- Two new record ids from "other spots": `club-post-big-hand-check`, `club-post-river-call`. Full machinery; they rank for top
  leak; no drill spots, so the drill target falls through to a drill-backed leak and the button says so.
- Per-habit tallies in `pc-club-post-v1` (`ids[id].habits[h]` = n, m, loss, acts, actLoss, last, seq).
- **Habits are judged on their own right/wrong sequence** by the same judge (first window, fine, close, reopen, one-button gate).
  State is kept under `habits` in `pc-club-post-state-v1`.
- Migration RULES 2 -> 3 (`migrate3`): no rebuild. Only stored decisions filed under "other" that now type as a new id move.

## Files touched outside club-post-leaks.js / club-post.js / tests
- `js/app.js`: `enrichCtx()` adds `raised` and `behind`; `drillAim` button text when the top leak has no drills; `paintClubHome`
  pending close moment passes `fixed` only for the 7 stage leaks. Three small hunks.
- `js/stage.js`: imports `LEAK_IDS` instead of `RECORD_IDS` so the stage count stays 7.
- `js/club-home.js`: goal names for the two new ids and for habits.
- `sw.js`: CACHE v107.
- `tools/run8-grade-test.js`, `tools/heal/ledger-test.js`: assertions updated (below). No css touched.

## Decisions I made myself (rule on these)
1. **"Big bet" for habits = half pot or more = price 0.25** (`HABIT_BIG_NEED`). The existing `BIG_NEED = 1/3` is a pot-size bet and
   the bots bet 45-85% of pot, so it almost never fires. `BIG_NEED` itself is unchanged.
2. **Naming rule on the parent's sentence:** a habit is named when it holds more than half of that leak's lost BB with 3+ mistakes.
3. **Habit judging floor:** a habit is judged from 10 chances and 3 mistakes; under 40 chances it is open only when under 80% right.
4. **Lead habit:** the costliest open habit leads its parent's row (own count, own BB, own sentence) only when the parent itself
   reads fine. **A parent that is open on its own keeps the whole leak's count and cost** and its sentence names the habit by
   rule 2. This is narrower than the send-back asked ("rank an open habit by its own BB"): doing that for open parents dropped
   the rest of the leak's lost BB off the list (veteran profile: light-call 127.6 BB/100 became "calls with nothing" 77.1, the
   top leak flipped to over-fold and stage-test B-240 failed). A parent closes only when no judged habit under it is open.
   **A parent that read 'fine' can now show an open habit.** This is what fixed player (a): light-call read 'fine' while draws
   were wrong 16-21 times in 19-23. A parent already closed is left alone (L5).
5. **Player (e) gets the parent's sentence, not a habit's:** his biggest habit (folding very strong hands) held 37-49% of the
   loss, under the half rule, and the fault is the whole type.
6. **big-hand-check reads 'fine' without beating one button** once the first window is 80%+ right with 40+ chances. Betting is
   right 99% of the time there, so the usual "+10 points over one button" bar can never be met. Closing still needs the gate.
   Side effects: an always-bet player reads "not a leak" there (never "fixed"); a learner whose first window was bad cannot
   close it at this table (onebutton-test prints 21% close at a 90% bet mix).
7. `ledger-test` line 106 and `run8-grade-test` B-099c were changed to match the new filing (a habit-led row carries the habit's
   count; river one pair now books river-call).
8. Naming test runs the engine at 200 fixed samples per answer (the app uses a time budget). 300 took 27 minutes.

## Known oddities, not changed
- The family window can close light-call while many mistakes remain (seen while planting a screenshot profile). Existing judge.
- `tools/heal/pool-gate-test.js` has one timing check ("none over 6 s cold") that fails under load, the same on clean origin/main; it passes on a quiet machine (final run).

## Naming run (final code, 17 runs, CPUQuota=800%: 21 min 59 s wall, 2 h 46 min CPU)
| Player | Runs naming the fault | Top leak row (mistakes of chances, BB per 100 hands) |
|---|---|---|
| (a) calls every flop/turn bet with a bare draw | 3/3 | light-call / draw habit: 17 of 18, 20 of 22, 21 of 23; 27-33 BB |
| (b) checks every very strong hand | 3/3 | big-hand-check: 9 of 14, 6 of 7, 17 of 20; 16-30 BB |
| (c) calls every heads-up river bet with one pair | 3/3 | river-call: 2 of 5, 3 of 6, 1 of 1; 5-14 BB (thin: the spot is rare, about 1 graded decision in 50) |
| (d) calls every big turn bet with top pair | 0/3 | no top leak in any run (0 light-call mistakes with top pair) |
| (e) folds every flop/turn bet | 3/3 | over-fold, the type's own sentence: 100 of 113, 91 of 108, 90 of 101; 237-358 BB |
| clean | pass | 300 graded: 0 open leaks, 0 open habits. With `--clean-seeds 3` (two earlier runs, 27 min): all 3 seeds the same |

The 19-run version (3 clean seeds) costs 3 h 17 min CPU = 27 min wall on 8 cores, whatever `--samples` is, so the default is one
clean seed. Results file `naming-results.json` is generated and not tracked.

## Tests (2026-12-16, this branch; "same on main" = same result on a clean `git archive origin/main` copy, same machine)
- Pass: coverage.mjs, migrate-test 59/59, words-test 281/281, onebutton-test 18/18 (10,000 runs), shape-test, run8-grade-test,
  run7-mode, run6-backup, run6-leakclosed, run8-proof, run8-drills, run8-ladder, rating-ui, edge, exams, warmup, r1-*, and every
  `tools/heal/*-test.js` except the one below.
- naming-test: exit 1 by design of the claim (12 of 15; L3 passes).
- Not runnable in a worktree: `heal/poolsolve-firstin-test` (needs untracked `data/preflop-8*.bin`), `run7-default-test`
  (needs a `/tmp/r7-main` snapshot). `heal/stage-test` needs the untracked tester profiles; with them linked in: 127/127.
- Fail the same on main (not from this lane): concepts-test (1), run6-chances (3), run6-drill-target (2), run6-drill-layout (6),
  run6-today (8 here, 10 on main), run7-load (1), run7-table (1), run8-br (1), pt-hud (8), limp-compat, limp-hands.
  run8-table-test: 16 fails here and the same 16 on main on a quiet machine (15 x "panel text >= 13 px" on the Why card labels,
  1 x multiway not reached at 390x844); 28-30 minutes a run.
- pt-assist-test crashed once under load (browser closed), passes alone (19 PASS).
- A real regression this suite caught and I fixed: stage-test B-240 (see decision 4).
