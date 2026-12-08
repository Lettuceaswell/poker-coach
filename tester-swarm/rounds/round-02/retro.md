# Round 02 — Retro

24 runs (22 persona runs + T00-T idle timing + T00-R regression sweep), live, 390x844 with iPhone insets (360x740 for Ana). 257 raw findings → 128 group clusters → **99 new backlog items B-096…B-194** (66 AUTO · 27 DECISION · 6 PARK), 6 old rows reopened (2 regressed: B-007, B-014; 4 partial: B-004, B-030, B-035, B-061), 8 dropped (3 false positives, 5 repeats). Per-run scores: `scores.md`. Dedupe map: `triage.md`. Lead checks: `triage-parts/LEAD-NOTES.md`, `LEAD-VERIFY.md`.

## Verdict
The core loop completes for every rung. No blockers. But **the end of the critical path is untrustworthy**: the app's "vs this table" answers are built on bots that fold the turn 74-80% as calling stations (B-096), the top leak can be closed by folding everything (B-097), most leaks can never close (B-100), and Progress shows the latest day as if it were all-time (B-102). The measurement looks finished and lies in four places.

## Regression sweep
Sweep raw result over the 74 fixed items (T00-R + other runs): 61 pass, 3 fail (B-014, B-035, B-040), 10 not checked (B-019, B-024, B-045, B-048, B-057, B-061, B-066, B-068, B-071, B-072 — no spot came up or budget).
After triage: regressed B-007 (tie case; overrides the sweep's pass) and B-014 (stale drill data); partial B-004, B-030, B-035 (incomplete fix, not a regression), B-061; B-040 stays fixed (its fix covered the Quiz; the new surfaces are B-108).

## Tester scores (per persona; detail in scores.md)
| ID | Unique | Top sev | False pos | In char | Verdict |
|---|---|---|---|---|---|
| T09 Vic (field veteran) | 5 | major | 0 | yes | promote: fed 6 new pins + the B-007 regression |
| T10 Nate (ClubWPT grinder) | 5 | major | 0 | yes | promote: bot sim found B-096 |
| T11 Okafor (learning scientist) | 5 | major | 0 | yes | promote: light-call drills all Fold, close-rule power |
| T12 Kim (reward designer) | 3 | major | 0 | yes | promote: B-007 regression, farmable reward |
| T04 Jen (competent) | 3 | major | 0 | yes | promote: B-101 alone; zero wrong-poker claims (R1 had 3) |
| T05 Theo (power user) | 10 | major | 0 | yes | keep; drop the settings sweep |
| T07 Sam (skeptic) | 10 | major | 0 | yes | reshape: review only, skip Library/Lab |
| T08 Ana (accessibility) | 7 | major | 0 | yes | keep |
| T06 Rook (destructive) | 4 | major | 0 | yes | keep |
| T13 Lena (returning player) | 4 | major | 0 | yes | keep |
| T02 Priya (novice) | 2 | major | 0 | yes | keep |
| T01 Dale (imbecile) | 2 | major | 2 | yes | keep (one run) |
| T03 Marcus (casual) | 1 | major | 1 | yes | reshape again; park after R3 if no unique item |

## Coverage
Reached for the first time: leak-closed moment, before → now on a real sample, Trend, cross-day over 16 days, Ladder rungs 3-6, table accessibility, two-tab restore, bot behaviour by simulation.
Still unreached: drill → table transfer (needs a longitudinal design), real iPhone (keyboard, OS text size, VoiceOver), offline with the service worker, real sync, ClubWPT orbit review (off in code, B-128).

## What went wrong in the harness
- **Closing profile couldn't close.** Phase 2 of build-profile calls 15% of flop/turn bets at random, so its latest 20 sat at 16/20 and the rule needs ~20/20. Fixed mid-round with `kit/extend-closed.mjs` (H-012), ~20 hands. The closed profile was built by blanket folding, which turned into the round's best probe.
- **Brief error.** I wrote "orbit review fires at the table" without checking; T09-O found it's off at ClubWPT (js/history.js:119). Corrected mid-round. Rule added to methods: check every brief fact in code.
- **Lead count slip.** I said 25 runs and 7 estimates; it was 24 and 8. The merge caught both.
- Dispatch by slots instead of two fixed waves worked: never more than 12 browsers, and the closed-profile runs went out as soon as the profile existed.

## Roster changes
- Promoted: T09, T10, T11, T12, T04 (Round 03 missions aimed at re-testing the pins they found).
- Reshaped: T07 (review only), T05 (drop the settings × looks sweep), T03 (2-minute burst; park after R3 if no unique item).
- Added: **T14 · Ray · HUD-stat grinder** (pool data). Owns the realism of the bots and the pool model; the B-096 decision needs per-archetype targets.
- Retired: none (no tester had two rounds of only repeats/false positives).

## Method changes
- Promoted: bot simulation (T10-P), carry state across openApp (T13-R).
- Added: blanket-strategy profile, write as you go, dispatch by slots, check brief facts in code.
- Always-X baseline paid again (rung 3 always-Check 8/8, warm-up always-fold 58-72%).

## Next round should…
1. Run `fix` mode on the pins first: B-007, B-014 (regressed, S), then B-096…B-103. Present the 27 DECISIONs to Levi in one batch before fixing; B-096/B-097/B-100 need his call.
2. After the fixes: rebuild profiles (`build-profile.mjs --minutes 120`), then `extend-closed.mjs`, AND build an over-fold profile (fold every flop/turn bet from the start) to prove a blanket folder can no longer close or look clean. Regenerate `known-issues.md` (`kit/known-issues.mjs`; now 126 open).
3. Aim Round 03 at the end of the path again with T09, T11, T12, T13 and the new T14 (bot stats vs targets after the B-096 retune). Keep T00-T (idle) and T00-R (sweep, include the 10 not-checked items).
4. Keep dispatch by slots (≤12 browsers) and write-as-you-go; verify every brief fact in code before dispatch.
5. Try a drill → table transfer design: same profile, 3 days of drills only vs 3 days of play only, compare light-call/over-fold rates at the table.
