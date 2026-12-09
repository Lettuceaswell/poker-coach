# HEAL handoff (paused 2026-12-09 by Levi's request)

Read `heal/PLAN.md` (the plan, root causes, all 59 decisions), `heal/BUILDER.md` (rules every builder lane follows), then this file.
Role: the session that resumes is the **overseer**. It briefs builder agents, judges their work (re-runs gates, reproduces tester repros, looks at phone screenshots), sends lanes back until they measure up, merges, and ships. It does not write app code itself (Levi, 2026-12-08/09).

## Where things stand
| Stage | Branch / sha | State |
|---|---|---|
| Wave 1: Truth (HAND, POOL, LEDGER, GRADE, WIRE, LADDER, SHOTS) | main `755e2c1`, CACHE v55 | **LIVE**. ~46 backlog items fixed, 13 partial |
| W2-SESSIONS: daily sets | `heal/W2-SESSIONS` `9679e78` | Accepted, not merged |
| W2-CLIMB: stages, home, glossary | `heal/W2-CLIMB` `5505447` | Accepted, not merged |
| W2-CURRICULUM: ladder, contrast pairs, concepts, data | `heal/W2-CURRICULUM` `340fa79` | Accepted, not merged |
| W2-DECIDER: decider, reasons, rules registry, Why sheet | `heal/W2-DECIDER` (see its NOTES.md) | **Stopped at b29ad2d (WIP)**: 23 of 27 fixed, 4 partial (B-222/242/250 finish in CURRICULUM files; B-135 baked spots have no win %). reason-test 51376/51376 and the other heal gates pass. Not judged yet: table-shots run B had 8 T10 breaks (long hand name "Full House, Queens" under the pot, classic-8p/arcade-8p); teach-back shot 11 not retaken. NOTES.md §6 has next steps |
| Wave 3: TABLE, SAFE, DEPTH | none | Not started (PLAN §4) |
| Final verify pass + Round 04 setup | none | Not started (PLAN §5) |

Worktrees: `~/Projects/poker-heal/<lane>` (each has node_modules symlinked, data/*.bin copied, data/eq169.bin symlinked to the main checkout's copy). Every lane's `heal/<lane>/NOTES.md` lists cross-lane hand-offs (exact file:line).

## Next steps, in order
1. **Finish W2-DECIDER.** Rerun `node tools/table-shots.js` on `heal/W2-DECIDER` and fix the T10 breaks if they repeat; rerun the why-shots and look at every one (shot 11 must name the high card; chip lines read "Fold: …" / "Next time fold: …"). Resume a builder with its NOTES.md §6 next steps and the original brief (PLAN §4 W2-DECIDER row; R3/R4). Judge it with `tools/heal/reason-test.js`, its 10 teach-back shots (every stage-1 takeaway must be true), and the banned-phrase list.
2. **W2-WIRE (integration builder).** Merge into one branch from main: W2-SESSIONS, W2-CLIMB, W2-CURRICULUM, W2-DECIDER.
   - Docs conflicts are append-style; keep all lanes.
   - Replace the stubs: DECIDER's `getStage()` stub → CLIMB's `js/stage.js`; CURRICULUM's local rules/stage shims → DECIDER's `data/rules.json` + reason.js; SESSIONS' "stage 3+" stand-in (150 answers) → `stageOf()`; SESSIONS' reveal reason slot (`firstSentence(reason)`) → reason.js.
   - Card ids for the Why → Concepts links: rangeadv, shape, combos.
   - Run `node tools/heal/rebuild-all-data.js` (then `--check`) so every baked reason is regenerated from the Decider.
   - Keep `[data-club-quick]` on the home status line.
   - Bump CACHE once, precache new files.
3. **Ship Wave 2.** Gates:
   - every `tools/heal/*-test.js`, plus the LOG.md tests for touched files;
   - `node tools/solve9/accept.js` and `node tools/solve9/lib-test.js`, then `git checkout -- data/club-flop-lib/manifest.json tools/solve9/rejects.json` afterwards (accept.js rewrites them);
   - `node tools/table-shots.js` at 0 breaks.

   Run long suites in a `systemd-run --user` unit. Under load, `run8-table-test` needs 40+ min. Before pushing, message the solve9 session (another session shares main), fast-forward from origin/main, then push.
4. **Wave 3** (PLAN §4): W3-TABLE, W3-SAFE, W3-DEPTH. W3-DEPTH must not change what `tools/solve9/accept.js` protects (solver.js, eval7, wasm, preflop-tree, preflop-8, SOLVE-SPEC.md, flop sizes in postflop-coach.js) or preflopRanges in ranges.js, or the flop library is rejected. B-258 (same size menu for Balanced) therefore needs a library re-solve plan with the solve9 owner first.
5. **Final verify pass** (PLAN §5): read-only checker agents re-run every R3 item's repro plus the R1/R2 regression list on the new build, logging only. Then rebuild swarm profiles (`tester-swarm/kit/build-profile.mjs --minutes 120`, `extend-closed.mjs`, plus an over-fold profile), regenerate `kit/known-issues.mjs`, and write the Round 04 launch line.

## Known open points (also in TODO.md "HEAL")
- Partial items with owners are listed in each lane's NOTES and in `tester-swarm/backlog.md` (Status "partial HEAL/<lane>: …").
- Wave 1 accepted with: B-199 guard (couldn't reproduce the flush fold; off-range hero now gets a best reply), B-093 preflop "no BB price" until an overnight preflop-values solve, close-rule targets on the statistical limit (85% → 79.5% close within 60; 70% → ~5%).
- Off the Ladder path: mw-cbet (trust gate withholds every 3+-way bet) and call-maniac (sim −524 ±586). Pot-control on the path, marked "Unproven".
- The pool solves still assume the old 8 BB rake cap. The app now uses a stake-keyed cap (default 6 BB). Re-run pool solves when convenient.
- B-085: the out-of-line guard covers the preflop vs-table path. A pool preflop re-solve is the real fix.
- run8-drills-test has 2 strict re-price failures that predate HEAL.
