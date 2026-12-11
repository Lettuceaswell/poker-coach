# HEAL handoff (paused twice on 2026-12-09 by Levi's request; this is the second pause)

Read `heal/PLAN.md` (the plan, root causes, all 59 decisions), `heal/BUILDER.md` (rules every builder lane follows), then this file.
Role: the session that resumes is the **overseer**. It briefs builder agents, judges their work (re-runs gates, reproduces tester repros, looks at phone screenshots), sends lanes back until they measure up, merges, and ships. It does not write app code itself (Levi, 2026-12-08/09).

## Where things stand
| Stage | Branch / sha | State |
|---|---|---|
| Wave 1: Truth (HAND, POOL, LEDGER, GRADE, WIRE, LADDER, SHOTS) | main `755e2c1`, CACHE v55 | **LIVE**. ~46 backlog items fixed, 13 partial |
| W2-SESSIONS: daily sets | `heal/W2-SESSIONS` `9679e78` | Accepted, merged into W2-WIRE |
| W2-CLIMB: stages, home, glossary | `heal/W2-CLIMB` `5505447` | Accepted, merged into W2-WIRE |
| W2-CURRICULUM: ladder, contrast pairs, concepts, data | `heal/W2-CURRICULUM` `340fa79` | Accepted, merged into W2-WIRE |
| W2-WIRE: integration | `heal/W2-WIRE` `0994191` (pushed) | **Phase A accepted** (overseer re-ran stage-test 123/123, looked at home shots). All three lanes merged; SESSIONS' stage stand-in and CURRICULUM's stage shims now read `js/stage.js` (`getStage()`; there is no `stageOf()`); home status line restored inside CLIMB's hero with `[data-club-quick]`. All tools/heal tests and LOG tests pass except the 2 known run8-drills strict re-price lines. **Phase B not started** (waits on DECIDER). |
| W2-DECIDER: decider, reasons, rules registry, Why sheet | `heal/W2-DECIDER` `8fc7a1e` (pushed, WIP) | Finished at a450d81 (table-shots 0 breaks in all 15 look×mode runs; 3 false Why lines fixed at the source; 23 fixed / 4 partial). **Sent back** for false "unless … (then X)" boundaries (e.g. "fold queen high 4-way unless they're thinking regulars (then raise)", "check a set vs a regular"). Sendback is WIP at 8fc7a1e: `teachableFlip` filter in decider.js + `unless` fallback in data/rules.json, reason-test 61964/61964 (608 fail on a450d81). See its NOTES.md §7 |
| Wave 3: TABLE, SAFE, DEPTH | none | Not started (PLAN §4) |
| Final verify pass + Round 04 setup | none | Not started (PLAN §5) |

Worktrees: `~/Projects/poker-coach/lanes/heal/<lane>` (each has node_modules symlinked, data/*.bin copied, data/eq169.bin symlinked to the main checkout's copy). Every lane's `heal/<lane>/NOTES.md` lists cross-lane hand-offs (exact file:line).

## Next steps, in order
1. **Finish the W2-DECIDER sendback** (NOTES.md §7). Left to do:
   - Phone shots of a very strong hand betting, and of a 3+-way no-pair hand facing a bet. Look at each one: the "unless" line must be true and sane for a stage-1 player.
   - Rerun table-shots (0 breaks), run7-answers, run8-*, and every tools/heal test.
   - NOTES §7 says coach "903→900". The real result was 900/0: correct the note.
   - Overseer call before accepting: the read-type filter may be too strict (it drops most "unless he is a maniac" lines when the read is an unsure passive type). Check a sample of the dropped lines. The ones that are true and useful should come back.
   - Judge with reason-test, rules-consistency, and the shots.
2. **W2-WIRE Phase B** (resume the builder in `~/Projects/poker-coach/lanes/heal/W2-WIRE`). Also fix:
   - the "Quick 2 minutes" button text, which looks greyed out / disabled on the stage-1 home;
   - the duplicate "No leak yet" on the stage-1 home (hero card and "What to fix first").
   - The worktree needs `tester-swarm/kit/profiles/*.json` (gitignored). Already copied there; copy them from W2-CLIMB for any new worktree.
   Phase B scope (from the first handoff; the merge of the first three is done):
   - Merge W2-DECIDER into W2-WIRE.
   - Docs conflicts are append-style; keep all lanes.
   - Replace the stubs still left:
     - DECIDER's `getStage()` stub → `js/stage.js`;
     - CURRICULUM's local rules shim → DECIDER's `data/rules.json` + reason.js;
     - SESSIONS' reveal reason slot (`firstSentence(reason)`) → reason.js.
   - The stage stubs were already swapped in Phase A.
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

## Known open points (also in TODO.md "Now"; HEAL is phase A of ROADMAP.md)
- Partial items with owners are listed in each lane's NOTES and in `tester-swarm/backlog.md` (Status "partial HEAL/<lane>: …").
- Wave 1 accepted with: B-199 guard (couldn't reproduce the flush fold; off-range hero now gets a best reply), B-093 preflop "no BB price" until an overnight preflop-values solve, close-rule targets on the statistical limit (85% → 79.5% close within 60; 70% → ~5%).
- Off the Ladder path: mw-cbet (trust gate withholds every 3+-way bet) and call-maniac (sim −524 ±586). Pot-control on the path, marked "Unproven".
- The pool solves still assume the old 8 BB rake cap. The app now uses a stake-keyed cap (default 6 BB). Re-run pool solves when convenient.
- B-085: the out-of-line guard covers the preflop vs-table path. A pool preflop re-solve is the real fix.
- run8-drills-test has 2 strict re-price failures that predate HEAL.
