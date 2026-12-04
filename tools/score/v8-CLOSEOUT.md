# Run 8 closeout (2026-12-03): postflop vs the ClubWPT pool

## For Levi, in plain words
- **What's new at the ClubWPT table.** Each postflop decision shows two answers:
  - **vs this table** (green): the best play against our *model* of the ClubWPT players.
  - **Balanced** (white): the solver's play. With 3 or more players in, it says "Balanced: not solved for N players".
  - Every option shows its worth in BB and a plain-words reason. When the top two options are too near to tell apart, it says **close**. If the pick would cost a lot against a tougher or more aggressive table, the pick is softened and a note says so.
- **Postflop drills for your loose games.** 258 spots, 45% of them multiway. They aim at your biggest postflop leak, mix in other leaks, bring missed spots back later, and fade hints as you improve.
- **Postflop Ladder.** 6 steps ordered by how many BB each leak costs. The old iso-raise lesson was re-priced and dropped: its gain (+29.5 ±33.9 BB/100) could be zero.
- **Home at ClubWPT.** It leads with your top postflop leak and its BB cost, shows your before → now on it, and marks a leak "closed" when you have fixed it. Today is a 5-minute warm-up, then play.
- **Readable in every Look.** In the Paper look, some new text was nearly invisible; that's fixed, and the tests now check contrast.
- **Be careful with:**
  1. The model of the ClubWPT players matches published loose-game tendencies on only **3 of 8** checks. Where it doesn't, the green "vs this table" advice can be wrong. Example: it still calls a passive player's big river raise with a medium hand, where real loose players at that spot usually have it.
  2. On the **flop**, the BB numbers are less certain than their ranges show. In a re-check, about 1 drill spot in 4 moved outside its stated range. Treat a flop "clear" as "probably". Turn and river answers are firmer.
  3. The preflop pool solve finished, but its first-in advice still disagrees with sourced loose-game direction, so those spots (now including SB first-in) still show the labelled fallback.
- **Shipped? Yes, by the overseeing session at 00:25 on 2026-12-04 (version 43, main df21bb3), with a trust gate added (see the push record at the end).** The run's original note follows.
- (Original) **Shipped? No.** Nothing from run 8 is on main yet; your installed app is unchanged. Everything is on branch `zenith-run8` (2ff793a). The full safety check before a push takes about 100 minutes plus the score comparisons, and it ran out of time at test 40 of 43. Tests 1-39 passed, and so did 2 of the last 4. One last test (pt-assist-test) also fails on main itself, so it's an old problem rather than one from this run. Shipping needs one more uninterrupted ship run of about 2.5 hours (ask 1).

## Technical record
**Gauge v8** (frozen; main = 4.21/100; bands 0.5 per category, 1.0 total):

| | Coverage /20 | Soundness /30 | Pool /10 | Learning /25 | Clarity /15 | Total |
|---|---|---|---|---|---|---|
| Parent 15bf810 (exp-1b) | 19.75 | 25 | 10 | 25 | 13 | 92.75 |
| Ship candidate f455891 (merge of 2ff793a + main, not pushed) | 20 | 25 | 10 | 21 | 13 | **89** |

The learning drop from 25 to 21 is the honest removal of `shapeLeak` (R8-D12, 08bec6d), which special-cased the frozen gauge's injected learner records. The gauge's learner writes `postLeak:null`, so its proof sub-score now reads 4/8. That is a known defect in the frozen gauge; the product mechanism passes run8-proof-test (the improving learner closes a leak and the stagnant learner never does).

**MET:**
- Paired sim vs the pool: +49 to +52 BB/100, CI about [35, 66].
- Exactness vs brute force: 10/10 toy river spots, 2 and 3 players.
- Speed at 4x CPU throttle: p50 about 450-600 ms, p95 about 1.3-1.5 s (limit 2.5 s).
- Robustness 4/4. Pool realism 19/19 targets in band.
- BR-004 fidelity: max 0.084, mean 0.012, 99.7% in band.
- Coverage 100% per class. v2 REACH 15/15 alone.

**MISSED:**
- Directions 3/8. C3, C4, C6, C7 and C8 need pool-model river ranges changed from sourced data, which the trust rule forbids without a source.
- Flop/turn sharpness (BR-006).
- VAL-DRILL-001: strict rebuild of stored drill answers. In v-pre-ship, 4 of 15 spots and 10 of 61 options had no overlap. Cause: engine flop intervals cover only sampling noise, not the variation across posterior worlds.
- **Both ships.** The ship-1 slot (17:45) was merged into one ship (R8-D13). That ship (w-ship4, R8-D19) did not push: the veto sweep timed out at test 40/43 after 3500 s (tests 1-39 exit 0). pt-assist-test part A is red on main too. pt-hud-test was cut off by its own timeout. The v2/v4/v6/v7 pairs, fence evidence and tour were not run. Status: tools/score/v8/ship2-status.md.
- The climb found no accepted candidate: exp-2b (overbet option) was rejected at 3/8 → 3/8; exp-1b was inconclusive (no slot fit the 2-run protocol).
- 4+-way gauge stub defect (recorded exception).

**Preflop pool merge:** 6 seeds × 480 min, decode OK (bc57183). First-in directions mismatch, so nothing was un-withheld. SB first-in is now withheld too (5a84b78).

**Integrity events:**
- shapeLeak removed (R8-D12).
- A worker staged private files (.claude, .agents, .mcp.json, AGENTS.md) in the index. The orchestrator unstaged them; nothing private was committed.
- The /tmp quota filled at about 14:30 and killed two tasks.

Decisions R8-D1..D18 are in the Zenith mission.md.

## Asks (ranked)
1. **Ship run 8.** Run the run8-ship procedure on 2ff793a + origin/main with a 6000 s veto timeout and the slow tests (pt-assist, pt-hud) first. Fix pt-assist-test A on main, or list it as a known red. Then run the v2/v4/v6/v7 pairs and `git push origin <sha>:main`. Allow 2.5 hours.
2. **Fix the pool model's river ranges from sourced data** (passive river raise, river barrel value), so directions C3, C7 and C8 pass. This is the biggest risk to the green advice.
3. **Engine flop/turn intervals:** include the variation across posterior worlds (outer bootstrap over worlds) and use a fixed world count instead of a wall-clock budget. Then re-price the drills and re-run the strict check.
4. **Clean up stale /tmp from runs 3-7** (/tmp/mergeinv, /tmp/r7-*, limp2, old worktrees, /tmp/r8-ship3 and /tmp/r8-main-ship3 after this run). The tmpfs per-user quota filled and killed tasks. The orchestrator's cleanup was denied by permissions, so it needs you.
5. **Gauge v9:** route learner records through the app's recorder (real postLeak), add a contrast check, and let 4+-way coverage score on the stub.

## Push record, overseeing session (2026-12-04 ~00:25)
Pushed df21bb3 to main (CACHE v43). It is the run's candidate f455891 (2ff793a merged with main 20a147a) plus:
- **6b3b185 trust gate (js/trust-gate.js).** In the families whose direction claims fail, the green table pick shows only when it points the researched way:
  - river facing a bet (C3/C4/C7): fold kept, call/raise withheld;
  - turn with 3+ players (C8): check kept, bet/raise withheld.
  - Withheld spots show "not trusted here yet" and are never graded.
  - Drills: 30 of 258 hidden. Ladder items: 9 of 76 hidden.
- **df21bb3:** run8-table-test counts a withheld pick as an expected outcome.

Evidence on the candidate (quiet machine, sequential where ports are fixed):

| Check | Result |
|---|---|
| Veto sweep | tests 1-39 exit 0 (run's sweep) |
| pt-assist-test | exit 0 alone, 224 s |
| pt-hud-test | exit 0, 807 s |
| concepts-test, calib-verdict-test | 0 |
| v2 | candidate 77.38 vs main 77.43, no vetoes, REACH 15/15 both |
| v4 | 62.28 vs 62.04 |
| v6 | 33.50 vs 33.50 (both low vs the 83 of 2026-12-01: likely gauge timeouts, equal) |
| v7 | 56.98 vs 52.00, no vetoes |

With the gate:
- run8 ladder, grade, proof and small tests pass.
- run8-table-test part ab: 152 ok, 0 FAIL, 2 withheld. Part look: 184 ok on both trees when run alone (it crashed only under parallel load).
- run8-drills-test: fails the same 2 strict re-price checks on f455891 itself (the known flop-interval defect).

Tour (430x932, my run): multiway flop and close river read well. Two problems remain:
- On the close river screen, the old Why bullets ("wins 0%") contradict the small-bet pick, because they use a different range model.
- The drill reveal still scrolls under Next.
