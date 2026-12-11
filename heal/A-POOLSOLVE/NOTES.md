# HEAL A-POOLSOLVE: vs-this-table 8-max preflop re-solve (ROADMAP phase A step 3, B-085)

Branch heal/A-POOLSOLVE from main c72af12. Output goes to `out/` in this worktree (gitignored lanes/), never over data/ until the morning step.

## The three faults and what changed (tools/solve-pool.js only)
1. **Rake.** Was a hard-coded 5% cap 8 BB. Now `POOL_RAKE_CAP` (default **6**, SOLVE-SPEC §1 at 0.05/0.10), printed in every seed log
   (`rake 0.05 cap 6 limplock 1`) and stamped. `merge` now writes `preflop-8-pool.stamp.json` next to the bin (SOLVE-SPEC §4 fields:
   spec sha256, git commit + dirty flag, eq169/base/persona/solve-file shas, rake {pct, capBB, stake}, limp lock, p, prior, seeds,
   minutes, iterations, reach, host). `POOL_OUT` (default data) picks the output directory.
2. **Limp-trap.** Cause: in run 7/8 the traverser could open-limp freely, and the pool tree (`buildLimpTree(8, 1)`, one limper) plus the
   locked pool policy make limping a premium far too good *inside the model*:
   - behind one limper no non-blind seat may limp, so every pool over-limp maps to a fold (pool-lock: "no call act -> fold"); the limper
     is artificially isolated;
   - the pool iso-raises a limp with its whole open range (bots: "limps do not count"), all 7 seats get that chance, then calls the
     limp-reraise on `play + log2(1+toCall)*1.6/stick`; so limp-reraising AA..TT farms loose iso-raises;
   - an open raise, by contrast, gets at most 1 cold caller (MAX_COLD_CALLS 1), so the multiway value of raising premiums vs loose
     callers is cut off.
   Result: UTG..BTN premiums limped 100%, UTG..HJ opened 0.0% (before table below).
   Fix (solve setup, no tree change, no new solver): **limp lock** (`POOL_LIMPLOCK`, default 1), the 6-max limp solve's rule
   (tools/solve-limp.js) carried into the pool solve. An open-limp act (non-blind seat entering the limp extension) is played by
   *every* seat at the bots' closed-form mixed-pool limp rate (pool-lock.js), never a free choice. At its own open-limp node the
   traverser, with that class's limp probability, plays the pool limper (traverses the limp branch only, no regret update there:
   this keeps teaching the limper's later nodes on the bots' limp range); otherwise it chooses among fold/raise only. Free
   (unlocked) seats do the same. So hero first-in rows are fold/raise (limp column 0), like Balanced; the limp subtrees are
   reached only through pool limpers on the bots' measured limp range, which is what the iso/BB-vs-limp answers need.
   The SB **first-in** complete is locked the same way (the dev solve showed SB completing QQ+ 92-100%: the same trap, the BB pool
   iso-raises a completion with its open range); the SB complete behind a limper stays free.
3. **Run length.** 6 seeds on cores 8-13 (taskset, one core each), MemoryMax 2.5 GB each, minutes sized to finish + merge before 06:30.

## Before numbers (current data/preflop-8-pool.bin, run 8, sha a472350d...)
Raw outputs in `heal/A-POOLSOLVE/before/`.
| Check | Result |
|---|---|
| run7-poolsolve-test --data | ALL OK (exit 0) |
| run7-pool-test | PASS (exit 0) |
| pool-answer-browser-test | ALL OK; BTN spot table pick `call` (an open-limp), Balanced `raise:2.5` |
| pool-spots (5 sourced directions) | **2/5 MATCH**: iso MISMATCH (same), btn-open MISMATCH (more-call: limps), 3bet MATCH, bb-vs-limp MATCH, sb-complete MISMATCH (more-raise, expected less-call) |
| poolsolve-firstin-test (new gate) | **FAIL 6/6** first-in seats UTG..BTN |

First-in before (table open/limp/fold vs Balanced open; premiums = AA KK QQ JJ TT AKs AKo AQs):
| seat | table open/limp/fold | Balanced open | premiums raise/limp |
|---|---|---|---|
| UTG | 0.0/16.6/83.4 | 10.2 | 0.0/100.0 |
| UTG1 | 0.0/18.3/81.7 | 11.8 | 0.0/100.0 |
| MP | 0.0/21.0/79.0 | 14.5 | 0.0/100.0 |
| HJ | 0.0/25.4/74.6 | 19.0 | 0.0/100.0 |
| CO | 7.7/31.4/60.9 | 26.3 | 0.0/100.0 |
| BTN | 68.4/31.6/0.1 | 45.9 | 0.0/100.0 |
| SB (reported) | raise 94.7 / complete 5.3 | 7.1 raise / 54.3 complete | 0.6/99.4 complete |

## What decides un-withholding first-in answers
`tools/heal/poolsolve-firstin-test.js` (exit 0/1): per first-in node UTG..BTN, premiums limp <= 5% (no class > 10%), premiums raise
>= 90%, open share within 0.5x..3x Balanced, open-limps <= 10%. Plus pool-spots btn-open (BTN) and sb-complete (SB). The guard
(js/app.js clubFirstIn, R7-D14) is not edited by this lane tonight; the apply script reports whether it can be lifted.

## Dev solve evidence
14-min dev solves, same rake (cap 6), p 0.9, cores 8-10: `out/dev` (limp lock on, seeds 1+2, 4.9M it each) vs `out/dev-control`
(limp lock off = run 7/8 behaviour, seed 3, 4.1M it). Outputs in `heal/A-POOLSOLVE/dev/`.
| first-in | lock ON: table open/limp, premiums raise/limp | lock OFF (control): open/limp, premiums raise/limp |
|---|---|---|
| UTG | 7.5/0.0, prem 100/0 | 0.0/12.2, prem 0/100 |
| UTG1 | 9.3/0.0, prem 100/0 | 0.0/13.6, prem 0/100 |
| MP | 11.6/0.0, prem 100/0 | 0.1/15.7, prem 0/100 |
| HJ | 17.1/0.0, prem 100/0 | 1.6/17.8, prem 0/100 |
| CO | 32.1/0.0, prem 100/0 | 11.8/22.3, prem 0/100 |
| BTN | 88.6/0.0, prem 99.9/0 | 69.8/23.1, prem 0.1/99.9 |
| SB | raise 88.8 / complete 7.9, prem complete 91.8 (lock then did not cover SB) | prem complete 79.2 |
poolsolve-firstin-test: lock ON passes UTG..BTN 6/6 (SB failed -> SB complete added to the lock, commit 5b7a529); control fails 7/7.
SB with the SB lock (production checkpoint at 5 min, seeds 201/202): SB first in raise 80-82% / complete 0.3%; SB premiums complete 0.4%
(raise 88-97%, fold 2-12% at 5 min: early noise, watch it in the morning firstin table).
pool-spots on the dev file: 3bet MATCH; iso same; btn-open same (the 4 hands are ~96% raised in Balanced already); bb-vs-limp table
96/4/0 vs Balanced 3/97/0 reads "less-call" (dirOf tie: raise +93 vs call -93, call wins by rounding; it IS "raise instead of call");
sb-complete "more-raise" (the same tie kind: raise instead of complete). The spot file's rule was fixed before reading, so I left it.

## Overnight run
Launched 2026-12-10 23:10 by `tools/heal/poolsolve-launch.sh 410` (commit 5b7a529, solve files clean):
- units `heal-poolsolve-s201` .. `heal-poolsolve-s206` (taskset cores 8..13, one each, MemoryMax 2.5 GB, POOL_P 0.9, POOL_RAKE_CAP 6,
  POOL_LIMPLOCK 1, 410 min each -> done ~06:00); `heal-poolsolve-finish` waits for them, then merges (POOL_OUT=out/final) -> ~06:10.
- logs: `out/run/seed20N.log` (checkpoint every 5 min with UTG/SB first-in + premium mixes), `out/final/merge.txt`, output
  `out/final/preflop-8-pool.{bin,vis,log,stamp.json}`.
- speed: ~210k it/min/seed with the other lanes' sweeps on 0-7 (dev alone: ~350k), so ~85M it/seed, ~0.5G total (run 8: 0.77G in 480 min).
- An earlier launch at 22:58 (no SB lock) was stopped after 9 min; its checkpoints sit in `out/run-aborted-v1/` (unused).
- Morning: `tools/heal/poolsolve-apply.sh` (add `--commit` to commit data/ + after/ when the hard checks pass). Dry-run on the dev
  output in a temp worktree: copy/gz/stamp check/run7 tests/spots/firstin all ran; the browser test there failed only because the
  temp worktree had no node_modules (it passes in this worktree, see before/).

## Notes for the overseer
- No 7-max pool file exists (data/ has only preflop-8-pool.*; the app's loadPoolBig(7) resolves null), so there is no 7-max sibling to re-solve.
- Persona hash printed by the solve is now b5c99d099d0324af (was 56d2a2e0a1e0d8a6 in run 8): HEAL W1-POOL retuned the *postflop* CLUB_PERSONAS
  fields; the preflop fields the lock reads (play, raise, threeBet, stick, noise) are unchanged.
- Known model limits kept (not this lane): one limper max in the tree (over-limps fold), 1 cold caller per raise level, flat realization.
  SOLVE-SPEC v1 proposes 2 limpers / 2 cold callers; that is a tree (and app decode) change.
- pool-spots sb-complete's rule picks the largest change; a table SB that raises instead of completing reads "more-raise", not "less-call",
  even though both mean "complete less".
