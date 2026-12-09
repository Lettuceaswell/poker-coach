# HEAL W2-CLIMB: the app climbs with him; home answers his questions

Branch `heal/W2-CLIMB` (base ac6ead3). Code: efb0f36, dbac9b2. Docs + backlog are in the last commit.

## 1. Items

| B-id | status | what I did | proof |
|---|---|---|---|
| B-231 | fixed | `js/stage.js`: stages 0-5 from his play (thresholds in `T`), `getStage()`, `stageGates()`, a hidden override (5 taps on the stats line, or `__poker.stage.set(n)`). Home strip: stage, "Leaks fixed N of 7", goal, bar, next stage line. | stage-test; shots/after/stage*.png |
| B-241 | partial | Stage and N of 7 on home; the ClubWPT ladder tile reads "Rungs done: N of 6" and counts a closed leak. Placement data is W1-LADDER / CURRICULUM. | stage-test, stage3-synth.png |
| B-240 | partial | Practice line on the goal ("13 spots, about 5 min, then the table"; with data: "Practice: 6 of 8 right · only table hands fix it") and a "fixed it" line. The data comes from W2-SESSIONS (contract in §4). | stage-test (seeded practice) |
| B-136 | UI fixed | Closed list with held / slipping chips after the week check-up; the reopen card is as big as the close. | stage-test, stage1-veteran-closed.png |
| B-121 / B-122 | UI fixed | Leak-fixed card: past tense, "vs this table" tag, BB per 100 hands, first vs last windows, tally N of 7, next up, tappable to Progress. The eq line is off home (Leaks panel, under light-call). | after-close.png, run6-leakclosed, run8-grade |
| B-248 | fixed | Orbit review and Calibration default to Auto: off at stages 0-1, on from 2. The orbit review is a dismissible card on home, not a panel over Next. Old saved `true` becomes Auto once. | stage-test (gates + card) |
| B-105 / B-157 | fixed / partial | One name, "Today's practice", on the hero, the Daily tile and the warm-up tile. Once done, the hero is "Play at the ClubWPT table" with "Practice again". At stage 0, Play comes first. Names inside the lessons and drills screens are W2-SESSIONS. | stage-test hero checks |
| B-225 / B-115 | fixed | "Why you're losing" only while losing, else "What to fix first". At ClubWPT the postflop leak leads on the card and on the new Leaks panel (preflop moves to "also seen", 5+). Card hidden at stage 0. | stage2-synth.png, leaks-panel.png |
| B-083 | fixed | 3 first-run cards at stage 0 (what this is, how it grades, what to do first). | first-run-*.png |
| B-246 / B-230 | UI fixed | Play tile: "Losing about 4 buy-ins per 100 hands", BB per 100, "could be anywhere from X to Y", optional dollars (Settings > My big blind). Skill line "You: 4 of 12 · one button: 8 of 12". | stage-test, stage1-veteran.png |
| B-152 | fixed | Play tile recap from the ledger's per-game session window ("Last table: N hands · ±BB · M mistakes"). | stage-test |
| B-172 | partial | ClubWPT tile "Rungs done: N of 6 / Now: ...". The 6-max tile text lives in ladder-ui.js (CURRICULUM). | stage0-fresh-club.txt |
| B-220 | fixed | Leaks panel "Drill it" button (short), drill name on its own line. | leaks-panel.png |
| B-077 / B-236 / B-226 | partial | `js/glossary.js`: 25 terms, one meaning each, opponent types with how to spot / what to do / not sure. `defineTerms(html)`, `defineIn(el)`; dotted words on home and the Leaks panel open a sheet (deeper line from stage 3). Table half (whose turn, mark the bettor) is W3-TABLE; drill and answer copy is DECIDER / SESSIONS. | stage-test glossary checks, glossary-*.png |

Counts: 13 fixed (5 of them UI halves of W1-LEDGER fixes), 7 partial, 0 not done.

Stage gates I own: Balanced-mix and Orbit math off at 0-1, orbit card and calibration from 2, glossary depth from 3, thinking players (button to Lab) from 4. Gates other lanes read from `stageGates()`: `concepts` ('basics' | 'all'), `balancedMix`, `bothAnswers`, `bbPerOption`, `sizes`, `rangeViews`, `thinkingPlayers`.

## 2. Files outside the lane
- index.html: Today/Warm-up tile titles, Auto on the Orbit/Calibration segs, rows for My big blind, Aim higher and Stage (test), `#sixClimb`.
- js/app.js outside the home functions:
  - the import lines;
  - settings0 and the climbV migration;
  - the seg handler (aimHigher, stageOverride, stakeUsd);
  - applySettings (those rows);
  - the loop, two lines: `offerOrbit`;
  - openOrbitReview's calibration uses `calibOn`;
  - legacy `session.t0`;
  - openLeaks (titles, Drill it) and the new `openClubLeaks`;
  - clubLadderTile;
  - `installGlossary` and `__poker.stage`.
- Tests updated to the new home: tools/heal/constant-policy-test.js (bar via data-need/at/of), tools/run8-grade-test.js, tools/run8-proof-test.js (the skill line replaces before→now on home).

## 3. Tests
- tools/heal: stage-test (new, 115 checks), constant-policy, data-invariant, grade, hand, ledger, pool-gate and pool-target all pass, 0 FAIL.
- run8-grade, run8-proof, run6-leakclosed, run6-today, run6-leak, run6-reward and r1-sessions all pass.
- table-shots: see the result line at the end of this file.

## 4. For the overseer
- **Veteran is stage 1, not 2.** At 187 hands and −406 BB/100, the range is wholly below 0, so the brief's own rule says "Learning". Stage 2 is shown two ways: `synth-stage2` (the same history with nets flipped) and veteran with the override set to 2.
- **6-max tops out at stage 2.** Closes and the skill line are measured at ClubWPT, the real game. At 6-max, closed leaks count, but the skill families do not.
- **Contracts:**
  - W2-SESSIONS: optional `PD.practiceOf(leak)` → {n, ok, base:{policy,k,n}} and `PD.load().fixed = [{id, leak, day}]`. Home renders both when present.
  - W2-CURRICULUM: concepts reads `stageGates().concepts` (start at hand strength, position, the price); the 6-max ladder tile (B-172); placement (B-241).
  - W2-DECIDER: `getStage()` / `stageGates()` are real now; use `defineTerms(html)` on Why/answer text.
  - W3-TABLE: the ClubWPT orbit counter (the auto orbit review fires only at 6-max) and the table half of B-077 / B-236.
- **Judgement shots (390x844, shots/after/), 5 questions** (winning? / what wrong? / next time? / today? / better?):
  - stage0-fresh-6max / -club: n/a (no hands) / n/a / first-run card / "Play a few hands" + Play button / "Leaks fixed 0 of 7".
  - stage1-veteran: Play tile "Losing about 4 buy-ins" / "Why you're losing" card / its second sentence / hero "Today's practice" / goal bar "4 of 8 right lately" + skill line.
  - stage2-synth: "Winning about 3 buy-ins" / "What to fix first" / its sentence / hero / skill line + "Stage 3 next".
  - stage2-veteran-forced: same as stage 1, plus the orbit card.
  - stage3-synth: winning line / fix-first card / sentence / hero / "Leaks fixed 1 of 7" + held chip + "Stage 4 next".
  - after-close: Play tile / the next goal / fixed card "You now bet one pair..." / hero / "Leak fixed · 1 of 7", first vs last windows.
  - glossary-*: one word, plain line, how to spot, what to do, unsure default.
- **Risks:**
  - The strip is about 6 short lines above the hero. A stage-1 reader may see too many dotted words (left in TODO).
  - The unused `barHTML` stays in club-home.js (a test may import it).
  - Untracked heal/BUILDER.md and heal/PLAN.md are the overseer's, so I left them uncommitted.

## table-shots result
`node tools/table-shots.js --out w2climb`: TOTAL broken 4, all T11 in the `-8p-after` pass (classic, lounge, arcade, paper; tv 0): the status line "Balanced — no table answer here yet" runs under the size row. **Not from this lane.** Base ac6ead3 checked out in a temp worktree gives the identical break (classic + paper: 2 vs 2 on this branch, same frames, same text). No table code or CSS touched here. The text is `answers.js` NO_TABLE, which belongs to the table / DECIDER lane; W1-WIRE reported 0 before a later data change.

## Send-back 1 (overseer): one window under the goal
- `leakstate.judge()` now puts one button on the bar's own window (`now40.base`). `barText()` returns `win`, `one`, `line1` ("Right lately: 4 of 8 (tapping one button: 8)") and `line2` ("Fixed at about 31 of 35, and beating one button"). The long sentence uses the same window too. The close still judges the gate on its own window, which includes the family.
- Home goal: line 1, then a meter (right count vs the target, `data-meter`), then line 2. The separate skill line is gone.
- Tests updated to the bar's window:
  - stage-test: 119 pass;
  - run8-proof and run8-grade: pass;
  - ledger, constant-policy, run6-leak, run6-leakclosed, run6-today and run6-reward: pass.
- Re-shot `shots/after/stage1-veteran.png` and `after-close.png`.

## Send-back 2 (overseer): the family window is the bar and the close
- `leakstate.judge()` now uses one family window for three things: the close statistic (abs/gain paths), the fast route and the one-button gate.
  - The window is this half's latest chances after its first window, plus the other half's (light-call + over-fold). The halves share ABS_MAX (and FAST_N) evenly.
  - The path is chosen on the family's first windows.
  - A leak with no family, or whose other half has no chances yet, follows the old single-sequence rule, except that the gate window is now up to 100 instead of 20.
- The bar shows exactly those numbers:
  - veteran: "Right lately: 4 of 12 (tapping one button: 8)";
  - after-close: "43 of 66 (one button 50) · Fixed at about 55 of 66".
- stage-test now asserts that the bar's window equals the gate's window.
- constant-policy-test still holds: 0 closes for the 4 constant players over 60 days; the improving player closes.
- These all pass: stage-test (123), ledger, constant-policy, run8-proof, run8-grade, run6-leak/-leakclosed/-today/-reward, data-invariant, grade and r1-sessions.
