# Round 02 plan (written at the Round 01 retro, 2026-12-07)

Run it **after** the fix session. Round 02 tests what changed and reaches what Round 01 couldn't. Follow `methods.md` → "Setup checklist" first (server, rebuild profiles, regenerate known-issues, copy BRIEF-TEMPLATE.md).

## Standing orders (from rounds/round-01/retro.md)
1. Rebuild both profiles after the fixes land. Round 01's profile was ungraded and hid the end of the critical path.
2. Aim the strongest testers at the end of the critical path: leak-closed, before → now, Trend, orbit review, Ladder 3-6, drills → table, cross-day.
3. At most 12 browsers at once. Timing claims come only from the idle-timing run.
4. Every fixed backlog item gets re-tested (`known-issues.md` lists them). Regressions score as major.
5. Target the same volume as Round 01 (15–25 findings per run) with fewer drops: Round 01 dropped 24 of 501 to setup artifacts, known items and misread boards.

## Wave A (12 runs, dispatch together after the idle-timing run)
| Run | Persona | Zone | Profile | Mission | Model |
|---|---|---|---|---|---|
| T00-T | Timing probe (not a persona) | B | fresh-club | ALONE on the machine, before Wave A: 30 postflop decisions with `act()`, log answer-ready ms by street × players (HU/3/4+). Writes findings only for decisions that never got an answer | sonnet |
| T09-E2 | Vic | E | veteran-closing | End of the critical path: does the leak close, is the gold moment earned, is before → now honest, does Trend show it | opus |
| T10-W | Nate | B+E | veteran | A 3-day ClubWPT week with `travel(1)`: hands each day, due reviews, leak price over days, does coaching change his lines | opus |
| T13-R | Lena (new) | A+D+E | veteran | Four visits over 16 simulated days (`travel` +1, +3, +7, +5): Today, a few hands, every progress signal each visit | opus |
| T05-D | Theo | F | veteran | Backup, restore and sync paths with 6-max AND ClubWPT data, junk and partial files; re-test B-001/B-002 | sonnet |
| T06-B2 | Rook | B | fresh-club | Abuse the table after the fixes: double taps (re-test B-008), reload, Back, game switch mid-hand | sonnet |
| T06-D | Rook | D/A | veteran | Abuse Today, Warm-up, Drills and Ladder: double taps on answers and Next, Back mid-item, reload mid-session | sonnet |
| T04-B2 | Jen | B | veteran | Re-check every grade after the close fix (B-003/B-004/B-006): chip, BB and pick agree. Read the made hand first | sonnet |
| T11-D2 | Okafor | D | veteran | Training on a real postflop leak: drills aimed at it, cross-day spacing with `travel`, always-X baseline, hint fading | opus |
| T08-B | Ana | B | fresh-club | Accessibility at the TABLE (never covered): 360x740, chips and cards legible, targets, raise sheet one-handed | sonnet |
| T12-E2 | Kim | E/A | veteran-closing | Reward moments: leak-closed, before → now, session ends. Earned or empty? Does launch change after a session? | opus |
| T07-C2 | Sam | C | veteran | Review on a graded history (Round 01's was ungraded): Hand review, Report, Analysis vs GTO Wizard | sonnet |

## Wave B (12 runs, after Wave A returns)
| Run | Persona | Zone | Profile | Mission | Model |
|---|---|---|---|---|---|
| T01-A2 | Dale | A+B | fresh | The first 10 minutes on a true first launch with the new defaults | sonnet |
| T02-L | Priya | D | fresh-club | Ladder rungs 1-3 and checkpoints after the B-030 fix; always-Fold baseline on each | sonnet |
| T03-W | Marcus | A | veteran | Stopwatch: launch → warm-up → 10 hands; taps and seconds; does home name ONE thing? | sonnet |
| T04-L | Jen | D | veteran-closing | Ladder rungs 3-6 (never reached) and their checkpoints; wrong-poker check with the made hand written out | sonnet |
| T09-O | Vic | C | veteran | Orbit review and Hands/History on graded hands: is the worst hand flagged, priced, taught? | opus |
| T11-E2 | Okafor | E | veteran-closing | Measurement validity on a real sample: n shown, minimum samples, before vs now windows, drills vs live kept apart | opus |
| T07-F3 | Sam | F | veteran | Library/Lab/Export at 8 handed after fixes; numbers vs a real solver on known spots | sonnet |
| T05-S | Theo | F | veteran | Every setting × every Look on every screen; persistence across reload and `travel` | sonnet |
| T08-D2 | Ana | D | veteran | Training one-handed at 360x740 after the drill-layout fixes | sonnet |
| T10-P | Nate | B | veteran | Postflop session: 30+ postflop decisions vs stations and maniacs; "vs this table" picks realistic? | opus |
| T12-A2 | Kim | A | veteran | Launch page after the fixes: one door, the right next action, state after Today | opus |
| T00-R | Regression sweep (not a persona) | all | veteran | Walk every item marked fixed in known-issues.md and confirm it's fixed. One finding per regression | sonnet |
