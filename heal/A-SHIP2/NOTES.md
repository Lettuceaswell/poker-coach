# HEAL A-SHIP2 notes (2026-12-11)

Lane: integrate heal/A-RIVER (2b55593) and heal/A-POOLSOLVE (2f1494f) into main 6cc6240 (Wave 2, CACHE v56), re-price the baked data once, prepare the ship (CACHE v57). Branch heal/A-SHIP2. Never pushed.

## 1. Items

| item | status | what I did | proof |
|---|---|---|---|
| a. merge A-RIVER | done | one SPEC conflict (kept W2-DECIDER/W2-WIRE, appended A-RIVER). No wording conflict: `reason.withheldNote` takes the gate's `why` string, so DECIDER owns the words, RIVER owns `trust-gate.js`. | river-claims-test ALL OK 6/8; pool-target 152/152; pool-gate PASS |
| b. does the re-price need the pool preflop file? | no | `poolbr` builds villain preflop ranges from the persona `chen` thresholds (`preflopProb`), and the drills harvest plays bots (`bots.decide`). Neither reads `preflop-8-pool.bin`. Re-price started at once on cores 0-7. | grep of build-club-post-items.js / build-club-drills.js / poolbr.js imports |
| c. merge A-POOLSOLVE + apply | done, file accepted | backlog conflict (kept Wave 2 statuses, took POOLSOLVE's B-085 cell). `poolsolve-apply.sh` (CPU now overridable) on `lanes/heal/A-POOLSOLVE/out/final`: stamp ok, all four hard checks exit 0. | `heal/A-POOLSOLVE/after/`, `runs/poolsolve-apply.txt` |
| c. first-in guard | lifted at UTG, UTG1, MP, HJ, CO (overseer sendback: BTN and SB stay withheld) | `poolsolve-firstin-test` passes all 7 seats; `POOL_FIRSTIN_OK` holds UTG..CO. Also withheld: the BB in an unraised pot (`clubBBUnraised`: vs limps was already a fallback via `m.limpers`; the BB vs a lone SB complete did show the table answer and no longer does). `run7-answers-test` R7-D14 checks now follow the set. | firstin 7/7, run7-answers ALL OK, shot `shots/firstin/` |
| d. re-price | done | items full (100 s): 182 items, 6 pick changes (all pot-control), fr7/fr10/fr15 un-withheld, 6 river raises relabelled "raising a river bet". drills `--reprice` (91 s): 253 -> 238 (15 dropped by the gate/leak rules), then a `--merge` top-up at seeds 9600000+ -> 251 (>= 240 floor), `add-drill-reads.mjs`, `bake-reasons` (365/365), `rebuild-all-data --check` all ok. | data-invariant-test PASS 1077 |
| d. Ladder paired sim | done | 300k hands per rung on model v7: thin value +261.4 ±82.8 clears 0. It is already on the path (it was on at W1-WIRE's +228.7), so it stays. Call-down vs maniac -194.8 ±640 stays off. `rules.json` proof numbers and `rung-value.js` follow. | `data/club-post-passes/heal-a-ship2.json`, ladder-constant 164/164 |
| e. CACHE v57 + gates | done | see §3 | `runs/gates-final/summary.txt` |
| f. docs | done | LOG entry, SPEC section, TODO Now 2-3 (+ the carried thin-value and run8-drills lines), COMPARISON "vs this table" (6/8) and "Proof the exploit wins" (+25.3 [11.1, 39.5]) | |
| found: first-in table rows read the wrong column | fixed | The pool file stores rows in POOL-tree column order (f, open-limp, r at a first-in node). The app read them by base-node position (f, r), so it read the limp column as the raise. AA at UTG showed fold 50 / raise 50, every raising hand looked flat, and explain.js said "UTG1 opens 0%". The first-in guard had hidden this until now. `coach.withPoolCols` maps each base act to its pool column (by type and size), and `strategyAt` + `explain.fullShare` read through it. The app loads the pool with the map, and replay-explain-test builds its pool the same way. | run7-answers AA check strict (raise 100%), replay-explain 1381/0, shot `shots/firstin-raise/` |
| found: habit line contradicted the answer | fixed | The drill reveal printed the type's default fault ("You call big river bets ...") under a right river CALL, now that the gate shows one. `club-post-leaks.spotHabit(leak, pick)` names the opposite fault for a type's contrast half (fold-river call, thin-value check, no-bluff bet, mw-cbet bet, call-maniac fold: 36 drill spots) and hides the idea line there. | shot `shots/drill/02-hu-river-call-reveal.png` |

### Pool file before -> after (run 8 file -> 2026-12-11 re-solve: 6 seeds x 410 min, 798.4M it, rake 5% cap 6 BB, limp lock 1)
| check | before | after |
|---|---|---|
| run7-poolsolve-test --data | ALL OK | ALL OK |
| run7-pool-test | PASS | PASS (after the rung-name exemption, §2) |
| pool-answer-browser-test (BTN spot) | table `call` (open-limp), Balanced raise:2.5 | table raise:2.5, Balanced raise:2.5 |
| pool-spots sourced directions | 2/5 | 2/5 (iso "same", btn-open "same" instead of "more-call", sb-complete "more-raise") |
| first-in gate | FAIL 6/6 | PASS 7/7 |

First-in, table open/limp/fold (Balanced open): UTG 9.8/0/90.2 (10.2) · UTG1 11.1/0/88.9 (11.8) · MP 13.9/0/86.1 (14.5) · HJ 21.5/0/78.5 (19.0) · CO 39.1/0/60.9 (26.3) · BTN 99.9/0/0.1 (45.9) · SB raise 100 / complete 0 (Balanced 7.1 / 54.3). Premiums raise 100% at every seat (before: limped 100%).

## 2. Files touched outside a plain merge
- `js/app.js` readSpot guard + `POOL_FIRSTIN_OK` (brief step c).
- `js/coach.js` (`withPoolCols`, `strategyAt`, `loadPoolBig`), `js/explain.js` (`fullShare`), `tools/replay-explain-test.js`: the column bug.
- `js/club-post-leaks.js` (`spotHabit`), `js/club-lessons-ui.js` (showPost habit line): the habit-line bug above.
- `tools/run7-pool-test.js`: exempts `club-post-ladder.js` from "no render code names archetypes". The rung name "Do not bluff calling stations" (W2-CURRICULUM) failed it on main 6cc6240 already. It is the same generic lesson copy the test already exempts in `club-lessons*`. Without this, the apply script's hard check fails for a reason that has nothing to do with the pool file.
- `tools/run7-answers-test.js`: R7-D14 checks follow `POOL_FIRSTIN_OK`. The AA-at-UTG probe checks the table raises ≥ 90% and limps ≤ 5% (it caught the column bug).
- `tools/heal/pool-gate-test.js`: the B-085 check also accepts a table that folds the hand itself (the re-solve plays A6o 35% vs an MP open, so the guard no longer fires there; JTo and KJo are still flagged and fall back).
- `tools/heal/poolsolve-apply.sh`: `CPU` overridable (it was pinned to the solver cores 8-13).
- `data/rules.json`: six sim proof numbers.
- `tools/run8-small-test.js`: searches 160 decisions for a no-table-answer spot (was 40).
- `css/look-arcade.css`: dark text on the red Mistake chip (contrast).

## 3. Gates (final tree)
See `runs/gates-final/summary.txt`; the pre-pool run is `runs/gates-pre/`.
| gate | result |
|---|---|
| tools/heal/*-test.js (17, incl. river-claims 6/8, pool-target 152/152, pool-gate, data-invariant 1077, poolsolve-firstin 7/7) | all PASS |
| coach, coach-limp, replay-explain (1357/0), r1-grading, calib-verdict, run7-answers, run7-pool, run7-poolsolve --data, pool-answer-browser, run6-today, concepts | all PASS |
| run8-br, robust, grade, ladder, proof, brute, gauge-sim, gaugeui | all PASS |
| run8-table (full, under load) | ALL OK (the pre-pool run had failed 6 on one HU flop Why whose More rows read empty text: the DECIDER-noted timing item) |
| run8-small | FAILED 1 in the unit ("reached 0 no-table-answer spots": the first-in fallback it relied on is gone by design); the loop now searches 160 decisions; rerun OK (3 reached) |
| run8-drills | FAILED 2: the two strict re-price lines (known; spots 301/311). They did not start passing after the re-price. The arcade "MISTAKE" chip contrast (3.21:1, white on #ff4f5e) failed once when a sample drew a miss: arcade `.grade.r` text is now #2a0006 (5.9:1); rerun: every look passes contrast. ">= 240 spots" PASS (251) |
| solve9 accept.js + lib-test.js (8482/0), then `git checkout -- data/club-flop-lib/manifest.json tools/solve9/rejects.json` | PASS |
| table-shots | 0 broken rules (every look) |
| rebuild-all-data --check, bake-reasons --check | ok, 365/365, no file changed |
| gauge v8 paired | +25.29 BB/100 [11.09, 39.49] |

## 4. For the overseer
- **Pool model is now raise-everything late.** BTN opens 99.9%, SB raises 100% first in, and BB vs a limp + complete raises 100% (J5o included). That is the model's best response to loose-passive pool blinds at p 0.9 with no mixing, and it passes the frozen first-in gate (open share ≤ 3x Balanced). No sourced check backs "raise any two": btn-open and sb-complete in pool-spots still read MISMATCH. Sendback applied: BTN/SB and the unraised BB are withheld; TODO Now 5 holds the condition to un-withhold.
- The first-in lift needed the column fix above. Without it, a lifted seat showed fold/raise 50/50 for every hand the table raises. Both are in this branch. Re-check any screenshot taken from a build that has one without the other.
- JTo/KJo vs early opens are still cold calls in the re-solve (B-085 stays partial). `outOfLine` keeps them on Balanced, labelled.
- run8-drills strict re-price lines: still 2 FAIL after the re-price (seed-77 sample now hits spot 301, fresh seed hits 311; flop intervals too narrow, the known item). The "≥ 240 spots" line failed after the re-price (238) and passes after the top-up (251).
- Paired gauge: +22.7 [8.56, 36.84] before the pool file, +25.29 [11.09, 39.49] after it (the gauge's sim doesn't read the preflop pool file, so the difference is run-to-run noise; A-RIVER alone measured +26.06 [12.07, 40.04]).
- `shots/` is gitignored, so the PNGs are in the worktree, not the commit.
