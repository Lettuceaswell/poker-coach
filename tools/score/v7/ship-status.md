# Run 7 ship1 status (ship1-r7)
- Veto phase started 05:23:10 (first cut S0 = bd2e5bc on H0 = 2796e4b). Re-cut at ~05:55 after the R7-fix commit 3dc177e: **H = 8a9dead952066114c2d1b43a254273c56c4261b1, S = 44cae966abb03d8963dc8503592ea0922e9e97bf** (S = merge of zenith-run7 into the prep merge; CACHE v37 = origin/main v36 + 1; origin/main = e376336).
- Prep conflicts: css/style.css (kept both), sw.js (FILES union). Data: raw gitignored data/*.bin/.vis symlinked from the live tree (needed by v4 and poolsolve --data).
- IMPORTANT: scorer runs v7 (first), v2, v4 (first), v6 ran on S0; v7-final, re-run tests, tour, v2-cand2, v4 pair 2 ran on S. S0 -> S differs only by a label change (7-seat fallback text), 2 test files and the merge; v6 cand ran partly on S0/S.
- Cores 2-7,14-15 only. Load 11-13 during the first lanes, 1-2 later. A foreign python http.server (pid 2179363) held port 8765 at the end, so v1 child/shoot results on that port are suspect.

## Every command (exit, wall)
- table : exit 0 , 5 s ,  start 05:23:50 , load 10.92 
- default : exit 0 , 2 s ,  start 05:23:55 , load 11.97 
- pool : exit 1 , 1 s ,  start 05:23:57 , load 11.97 
- mode : exit 0 , 0 s ,  start 05:23:58 , load 11.97 
- merge : exit 0 , 0 s ,  start 05:23:58 , load 11.97 
- lessons : exit 0 , 12 s ,  start 05:23:50 , load 12.21 
- poolsolve : exit 1 , 8 s ,  start 05:23:58 , load 11.95 
- shoot : exit 0 , 17 s ,  start 05:23:50 , load 11.95 
- postflop-quick : exit 0 , 29 s ,  start 05:23:50 , load 12.62 
- postflop-regress : exit 0 , 1 s ,  start 05:24:19 , load 12.62 
- threeway : exit 0 , 9 s ,  start 05:24:20 , load 13.06 
- calib-verdict : exit 0 , 0 s ,  start 05:24:29 , load 13.06 
- answers : exit 0 , 126 s ,  start 05:24:06 , load 21.03 
- coach-shots : exit 0 , 125 s ,  start 05:24:07 , load 21.03 
- orbit-nav : exit 0 , 20 s ,  start 05:26:12 , load 21.25 
- fixes : exit 0 , 116 s ,  start 05:26:12 , load 15.22 
- rules : exit 0 , 6 s ,  start 05:28:08 , load 14.64 
- sim : exit 0 , 4 s ,  start 05:28:14 , load 14.99 
- coach-test : exit 0 , 1 s ,  start 05:28:18 , load 14.99 
- poolbrowser : exit 0 , 3 s ,  start 05:28:19 , load 15.63 
- read : exit 0 , 266 s ,  start 05:24:02 , load 15.98 
- legib-chips : exit 0 , 338 s ,  start 05:24:29 , load 14.88 
- load : exit 1 , 148 s ,  start 05:28:28 , load 11.32 
- backup : exit 0 , 4 s ,  start 05:30:56 , load 11.13 
- chances : exit 0 , 5 s ,  start 05:31:00 , load 11.12 
- ripple-shots : exit 0 , 83 s ,  start 05:30:07 , load 7.72 
- today : exit 0 , 77 s ,  start 05:31:05 , load 10.38 
- leakclosed : exit 0 , 57 s ,  start 05:32:22 , load 10.75 
- ladder : exit 0 , 22 s ,  start 05:33:19 , load 10.46 
- v7 : exit 0 , 588 s ,  start 05:23:58 , load 9.94 
- v7-main : exit 0 , 64 s ,  start 05:33:46 , load 10.80 
- drill-layout : exit 0 , 102 s ,  start 05:33:41 , load 16.33 
- concepts : exit 0 , 7 s ,  start 05:35:23 , load 16.86 
- pt-table-check : exit 1 , 345 s ,  start 05:31:30 , load 9.32 
- v2-main : exit 0 , 293 s ,  start 05:34:50 , load 6.12 
- pt-hud : exit 0 , 854 s ,  start 05:26:32 , load 9.52 
- pt-assist : exit 0 , 241 s ,  start 05:37:15 , load 7.54 
- v2-cand : exit 0 , 322 s ,  start 05:39:43 , load 9.25 
- v4-main : exit 0 , 68 s ,  start 05:45:05 , load 5.95 
- v4-cand : exit 0 , 67 s ,  start 05:46:13 , load 5.89 
- re-pool : exit 0 , 0 s ,  start 05:54:57 , load 5.88 
- re-coach-test : exit 0 , 2 s ,  start 05:54:57 , load 5.88 
- re-load : exit 0 , 132 s ,  start 05:54:59 , load 6.64 
- re-answers : exit 0 , 118 s ,  start 05:57:11 , load 6.97 
- v6-main : exit 0 , 764 s ,  start 05:47:20 , load 5.50 
- tour : exit 0 , 35 s ,  start 06:08:46 , load 7.07 
- v6-cand : exit 0 , 766 s ,  start 06:00:04 , load 7.67 
- pt-table-check-final-cand : exit 1 , 299 s ,  start 06:08:46 , load 3.98 
- v7-final : exit 0 , 575 s ,  start 06:08:46 , load 0.50 
- ptt-main-b2b : exit 1 , 260 s ,  start 06:18:24 , load 1.97 
- ptt-cand-b2b : exit 0 , 256 s ,  start 06:22:44 , load 2.37 
- v4-main2 : exit 0 , 69 s ,  start 06:27:14 , load 4.10 
- v4-cand2 : exit 0 , 63 s ,  start 06:28:23 , load 2.76 
- v2-cand2 : exit 0 , 268 s ,  start 06:27:14 , load 3.71 
- Step 0 (live tree, before the veto phase): run7-answers-test --hands 30 exit 0 (117 s), coach-test 1063 passed exit 0, legib-chips exit 0 (244 s).
- Not run: app-score-v7 --vetoes (wedges, by instruction), tools/app-score.js directly (covered by the v2 v1 child).

## Numbers vs main (main = origin/main e376336 snapshot)
| gauge | main | candidate | note |
|---|---|---|---|
| v7 total | 7 | 52 (S0 and final S identical) | table 17.5, pool 13.5, coverage 0, exploit 8, learning 3, clarity 10; coverage 0 = classifySpot/classifyPost missing; learning.sixmax-unchanged reads DIFFER in poker-coach-history-v1/progress-v1 |
| v2 | 71.12 (acc 6.87, speed 8.32, learn 11.11, legib 19.75, coach 10.07, reach 15) | 40 capped (veto test-failure) twice; categories run 2: acc 12.78, speed 8.82, learn 11.11, legib 19.75, coach 10.07, reach 15/15 | REACH 15/15 both. Accuracy delta is the candidate's v1 child (veto-capped, unscaled). Learning run 1 13.33 (noisy). |
| v4 | 60.66 (pre 8.413, post 20.193, speed 22.052, calib 0, offtree 10) | 61.95 (8.413, 21.387, 22.15, 0, 10) | rerun after symlinking raw bins; first pair was invalid (layout-change ENOENT preflop-6.bin on both). No NOISY report. |
| v6 | 33.5 | 33.5 | identical categories (serve 0, return 0, proof 0, ladder 15, friction 10, datasafety 8.5); no veto |
Bands: v2 category MDEs accuracy 3.10, speed 4.56, learning 2.24, legibility .5, coaching .5, reach .5 (SCORE.md of v4). v4 total band 0.5; v6 total band 1.0.

## Veto table
| veto | state | evidence |
|---|---|---|
| FROZEN sha256 v1, v2, v4, v6, v7 | clear | v1 0 v2 0 v4 0 v6 0 v7 0  (0 = ok) |
| 6-max default identical (run7-default-test vs main) | clear | exit 0, empty diff, 4 seat counts x 200 hands; home buttons 26 main, 27 here (new modeClubWarmup after the others) |
| v2 REACH 15/15 | clear | 15 in both candidate runs |
| v2 categories within bands vs main | NOT clear | v2 total capped to 40 by v1 child veto test-failure (2 runs). Failing v1 test not identified (JSON does not record which; shoot.js run alone exit 0 but a foreign server held 8765). Cannot call it clear |
| v4 total no regress | clear | 61.95 vs 60.66 (+1.29) |
| v6 total no regress | clear | 33.5 vs 33.5 |
| v7 scorer veto | clear | no vetoes in JSON (--vetoes not run) |
| LOG.md tests exit 0 | see below | all exit 0 except the three below |
| pt-table-check | clear after same-load compare (R7-D12) | candidate exit 1 at load 12 (121 long tasks) and exit 1 again (4 long tasks) while v6+v7 ran alongside; alone and back to back at load 2: main exit 1 (1 long task), candidate exit 0 (0). Earlier load 4: main 0 / cand 0, both exit 0. Main fails where candidate passes, so it is load noise, not a regression. 7/8-seat note: the coordinator reports 18 long tasks up to 97 ms at 7/8 seats; I did not measure that path |
| run7-pool-test | fixed | failed on a lesson-copy grep at H0 (js/club-lessons-ui.js warm-up names archetypes); R7-fix narrows the grep (exit 0 re-run). The live DOM per-seat archetype scan is not in this test file; I did not verify it elsewhere |
| run7-load-test | fixed | failed "found a seeded thin spot" at H0 and at its parent (not caused by D14); R7-fix prints a skip note when none is found in 40 seeds. Re-run exit 0, 132 s. The thin-spot label assertions are therefore SKIPPED in the shipped data |
| run7-poolsolve-test --data | clear | first run exit 1 only because raw data/preflop-8-pool.bin is gitignored; with symlinks exit 0 (re-run alone) |
| offline reload / shoot | clear | shoot exit 0 (but see port 8765 note) |

Features reverted: none.

## Tour
tools/score/v7/tour (17 shots + INDEX.md, 430x932 @3x, safe-area insets 47/34, ephemeral port). Missing: none. Generated by tools/score/v7/tour-v7.js.

## Verdict
NOT every veto is clear: v2 v1-child veto (test-failure) unresolved on the candidate, and the thin-spot label check is skipped.
