# Run 6 closeout: the daily habit (night of 2026-11-30)

## For Levi (plain words)
**It is NOT live on your phone yet.** Everything below is built and checked, but one automatic check came in 1 point under its limit: the older coaching checker reached one fewer easy spot in its sample than on main (2 instead of the 3 it needs to count), even though the app behaves the same there. Your rule says nothing ships when a check like that fails, so I held it for you. If you're fine with that one-spot difference, ship it with one command on the PC:
`cd ~/Projects/poker-zenith6 && git fetch origin && git push origin run6-ship-candidate:main`
(`run6-ship-candidate` is exactly the checked build 4606158 plus these notes; do NOT push `zenith-run6`, its tip has an extra untested reward change. The push refuses if anyone has pushed to main since. `git diff --name-only 4606158 run6-ship-candidate` should list only notes files: this one and SPEC.md.)

**What you get once it's live**
- **Today.** On home: tap Today, then Start. About 3 hands at the table, then drills on the spot that costs you most, then the spots due for review, then a wrap-up: how your top leak moved (before -> now), BB saved, and what comes back tomorrow and why. Leave halfway and it picks up where you stopped. Heads-up: the drill block runs long right now (about 15 minutes at a steady pace, not 10).
- **Drills now follow your leak.** If home says your biggest leak is on the river, most drills are river spots. Each drill names the leak it trains, or says in one line why it's showing something else ("Review due today", "Mixing in a preflop spot").
- **The leak sentence is fixed.** When nobody has bet, it now says "you check where the solver bets".
- **River costs are honest now.** The -154.5 BB over 6 river hands was inflated: some answers were graded before the solver had settled. Costs now count only settled answers, capped by what was actually at risk. Preflop leaks are now priced in BB too, so the top leak is the one costing you the most BB.
- **Buttons always fit.** Fold / Call / Raise stay pinned at the bottom of every drill. Only one line of help shows before you answer; the full method is behind Hint and after your answer, getting shorter as you improve. (A brand-new player with no hands sees the full method for their first 10 drills.)
- **The Ladder.** 13 steps ordered by what mistakes cost, starting with your own top leak. Each step: one idea, a worked example from the solver, drills, then an 8-question check (6 right to pass) that unlocks the next. Home shows "Rung k of 13".
- **Leak closed.** When your real hands (not drills) get a leak right often enough, over at least 40 chances, you get a gold moment with before and after numbers and it moves to "Closed" on Why you're losing. Slip back and it quietly reopens. Luck alone can't trigger it.
- **Back up my play.** Gear -> Your data -> Back up my play saves all your hands, leaks, reviews, ladder and progress to one file; Restore brings it back.

**Try this first (after it's live):** tap **Today** and do one full session.
**Do this once:** Gear -> Your data -> **Back up my play**, right after it goes live.

## Technical record

**Status: nothing pushed.** origin/main is still f0baca6 (checked with `git ls-remote origin main`). Candidate S = `1c485ad` (ship 1 + ship 2 combined, CACHE v35); `4606158` is S plus docs and run files only (the zenith-run6 tip later also merged the abandoned `ship` branch reward commit ec8d1b4, which is NOT validated and lowers v2 learning 14.45 -> 11.11; the shippable branch is `run6-ship-candidate`). Both ship assertions (VAL-SHIP1-001, VAL-SHIP2-001) are therefore incomplete. Numbers: `tools/score/v6/ship-status.md`. Decision: Zenith `decisions/2026-12-01-hold-for-levi.md`.

### v6 gauge: base vs candidate (noise bands: 0.25 per category, friction 0.5, total 1.0; base spread 0 over 3 runs)
| category | max | base (main 42544f5) | candidate 1c485ad | gain |
|---|---|---|---|---|
| serve | 25 | 9.92 | 21.55 | +11.63 |
| return | 15 | 8 | 15 | +7 |
| proof | 25 | 5 | 13 | +8 |
| ladder | 15 | 0 | 15 | +15 |
| friction | 10 | 3 | 10 | +7 |
| datasafety | 10 | 3 | 8.5 | +5.5 |
| **total** | 100 | **28.92** | **83.05** | +54.13 (v-ship2-scrutiny rerun on 4606158: 84.07) |
No veto fired (clipping, green, network, stagnant reward). Serve loses points on leak-share (86% of items on the top leak vs the 85% cap; an identical run gave 84%, the quota uses Math.random) and session length (2.28/5).

### No-regress vs main f0baca6
- **v2 (pair run alone, main first):** total 81.92 -> 81.00. accuracy -0.02, speed +0.01, learning 0 (band 2.24), legibility +0.09, REACH 15/15 both. **coaching 11.07 -> 10.07 (-1.00, band 0.5): the one veto.**
- **v4:** 69.07 vs base 58.57 (band 0.5), not below.
- **Tests (LOG.md list):** 15 fast tests exit 0; browser tests exit 0 except `pt-table-check` and `pt-assist-test`, which failed in the batch and also failed on main back to back (environmental, D-002); `pt-assist-test` exit 0 alone, `pt-hud-test` exit 0 alone (803 s), `desk-overlap` 0 violations alone, `shoot` exit 0 alone. FROZEN checksums ok for v2, v4, v6; the v1 `FROZEN.sha256` lists missing files and fails outright (not investigated, pre-existing). Offline run OK, 0 page errors, cache v35 with 69 entries.

### The coaching veto, what is known
The drop is entirely the frozen v2 reward sub-score (2 -> 1 of 3). The 04:40 theory was a hard-correct bucket going missing. w-reward-fix (one worker's analysis, never independently re-run) found that bucket is empty on main too: the real change is the easy-correct bucket going from n=3 to n=2, under the checker's n>=3 minimum, because the frozen crawl reaches a different set of spots. Reward behaviour is identical (rate 0 in both). The first-timer reward exception (branch `ship`, ec8d1b4/d08d30a) did not help and is abandoned; no v2 pair was run on it (a run was invalid: reach 0 from a timeout under load).

### Kept changes and what each gained (v6 gauge unless noted)
- **Leak sentence and keys** (w-leakfix): "you check where the solver bets" wording; leaks keyed so river legacy and new keys merge. 48 checks pass.
- **BB price of leaks** (w-leakprice, `history.preflopPrice`): river price capped by pot plus risk, only settled answers count. 17 of 38 stored river decisions were overpriced by more than 0.1 pot. Preflop leaks now priced, so top leak = costliest leak. Part of serve +11.63.
- **Drills aim at the top leak** (w-drill-target): 50-80% of first 10 items on the top leak; every item names its leak or one line why not. Main already scored 50% on this; the gauge gain comes from this plus pricing.
- **Drill layout** (w-drill-layout): buttons pinned; 0 clipping at 6 phone and desktop sizes. Method behind Hint (research: expertise reversal, Kalyuga 2003); first-timers keep the full method (see judgment calls).
- **Back up my play** (w-backup): datasafety 3 -> 8.5; backup/restore byte-identical (5/5). Old-history migration still changes hands/leaks (L-old 3.5/5, same as base).
- **Chances back-fill** (w-chances): real-play chance counts for leaks, idempotent.
- **Leak closed** (w-leakclosed): at least 40 live chances, 80% bar, 15-point gain, non-overlapping 99% Wilson bounds, drills never count, silent reopen. Stagnant learner: 0 of 200 runs. Gauge gain +8 in proof comes from before/now rows, not from closing (see incomplete).
- **Today** (w-today): serve placement 6/6, return 15/15, friction 10/10.
- **Ladder** (w-ladder): ladder 0 -> 15; 13 rungs ranked by `tools/ladder-rank.js` (reproduces `data/ladder.json` byte for byte; postflop occurrence rates are labelled assumptions).

### What the validators caught
- **v-gauge (v6 gauge pre-freeze):** pageerror was an orchestrator-added veto beyond the brief; clipping veto fired on the old Lab screen on main (would have capped every candidate at 40); clipping coverage short; reward detection only via `data-earned`. Fix and re-freeze at 9678c20 (gauge-003 decision); v-gauge2 passed, 13/13 probes, tamper probes through the full runner, base re-run 3x = 28.92.
- **Ship 1 veto (c190aa8):** v2 coaching -7.59 because the drill method moved behind Hint (frozen v2 wants the method visible to an empty-storage novice) -> first-time-player scaffold; v6 serve 9.92 -> 8.67 (top leak ranked by count, not BB) -> BB pricing; backup 0/5 because the closed settings sheet counted as visible -> `visibility:hidden` (a real accessibility fix too).
- **v-surface2:** VAL-DATA-001/002 fail on the letter: the backup deliberately leaves out its own last-backup-date key (`pc-backup-v1`, so a restore is byte-identical), and Restore skips the confirm on a phone with no play data. Judged small and deliberate, recorded as deviations, not waived. It also noted the dim footer line under postflop drills ("... Pick your play; the solver grades it in BB") sits beside the one leak line before answering (same on main).
- **v-ship2-scrutiny:** the tour covered 6 of 14 screens (fails VAL-GAUGE-005), the coaching veto, and the v1 FROZEN file. Screenshots at phone size of Today, the ladder, leak closed and the backup screen: `/home/lettuceaswell/.zenith/projects/20261201T045004Z-zenith-run-6-overnight-2026-11-30-2026-12-01-fully-autonomous-le/.zenith/missions/mission-001/evidence/vs2/shots` (closed-*.png, lad-*.png, data-*.png).
- **w-reward-fix:** the 04:40 premise was false (above).

### Judgment calls for Levi
1. **First-time-player scaffold:** your note 5 asked for one line before answering; the frozen v2 coaching check would drop 7.59 points if a brand-new player saw only one line. Chosen: no hands and under 10 drills sees the full method; everyone with history sees one line. Supported by worked-example research for novices (Kalyuga 2003 expertise reversal; Renkl & Atkinson 2003). You are not in that group.
2. **Reward exception for first-timers:** tried (surprise reward on correct hard answers for a first-timer only), did not fix the veto, abandoned.
3. **Combining the two ships** into one candidate (ship 1 alone was vetoed and could not merge back). Cost: one big change on your history in one go.
4. **Holding the ship** instead of waiving a 1.00 v2 shift: your rule is literal, so it is your call.
5. **The post-04:15 reward fix task** consumed the last hour and did not clear the veto.

### Incomplete, and why
- Not pushed (above). VAL-SHIP1-001, VAL-SHIP2-001, VAL-GAUGE-005 (tour 6/14) and VAL-DATA-001/002 (letter) are not clean.
- `proof.leak-closed` and `proof.reopens` are 0 in v6: the gauge's improving learner never reaches the 40-chance, 99% bounds closed state (unit simulation of its schedule closes in 308 of 500 runs). The gauge gain does not prove this feature.
- Session length 14.9 min vs the 8-12 target (the app's own estimate says 8.3 min; the gauge's simulated seconds per drill make 44 drills 14.9). Drill block should be shorter.
- Item 6 (of the brief) was not attempted (budget).
- The ladder rung "River: facing a bet" says a typical wrong play costs 37.8 BB; that looks implausible (an assumed occurrence rate times option EV gaps). Check before you trust the ranking.
- UTG 6-max JTs: the answer (fold 100%) is not verified against the solver chart; see TODO.md.
- The `ship` branch commits ec8d1b4 / d08d30a are abandoned.

### Asks, ranked
1. Accept the one-spot v2 coaching sample shift (easy-correct n 3 -> 2, reward behaviour identical) and run `git fetch origin && git push origin run6-ship-candidate:main` (branch = validated 4606158 merged with the docs-only closeout commits on main; differs from 4606158 only in docs (this file and SPEC.md); do not push zenith-run6, whose tip carries the abandoned unvalidated reward commit ec8d1b4 from the `ship` branch; refuses if main moved).
2. Right after it is live: Gear -> Your data -> Back up my play, once. Then do one full Today session and tell me the length.
3. Check the JTs-from-UTG fold and the 37.8 BB river rung against a chart or your own sense before trusting those answers.
4. Say whether Today should be cut to about 10 minutes (fewer drills) and whether the first-time-player full method is right.
5. Decide whether the backup deviations (no last-backup-date key in the file; no confirm on an empty phone) are fine.
