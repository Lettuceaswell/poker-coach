# HEAL W2-SESSIONS: the daily set, honest, short, rewarding

Branch heal/W2-SESSIONS, base ac6ead3. Gate: `node tools/heal/sessions-test.js` (21-day fake-clock sim through the real engine: full player, burst player, improving player, three constant-answer players). It cannot run on the base (planDay, answerSlot, dueCounts do not exist).

## 1. Items
| B-id | Status | What was done | Proof |
|---|---|---|---|
| B-130 a | fixed | Reviews first, cap 20 a day (shared by the day's sets), yesterday's misses then costliest; new spots in leftover slots, max 25% while over the cap; "38 reviews waiting, about 2 days to catch up" on home and end card | sessions-test (cap, order, drain 38 -> 2 full, 38 -> 4 burst) |
| B-219 | fixed | Cross-day reviews are siblings (same leak, facing/not, answer class); exact redeal only when no sibling exists; retire after right on two different days | sessions-test (exactBad 0, sibBad 0, retire), run8-drills browser |
| B-190 | fixed | "Fixed it (+X BB)" moment on the reveal (scrolled into view), end card "Fixed it: N returns" | sessions-test (fakeFix 0, constants 0), shot 04 |
| B-106 | fixed | "N of M" counts scored items, M frozen; returns labelled "Practice return, not scored" | sessions-test (total never grows), shot 04 |
| B-137 | fixed | Stop, back arrow and close show a partial-set summary; set saved after every answer, Start / Keep going resumes on the same item; one ladder record per set (partial included in "Last set") | sessions-test (resume), shots 05-07 |
| B-144 | fixed | New spots exclude scheduled and last-7-day spots; set shortens instead | sessions-test (newRepeats 0) |
| B-148 | fixed | Pace floor 15 s from items of 4 s+, set 8-20, minutes include expected returns | sessions-test, r1-sessions-test |
| B-159 | fixed | Drills/Quiz due lines repaint in closePanel | code (app.js hunk) |
| B-169 | fixed | One `dueCounts`; "N still due today, M more come back tomorrow" | sessions-test, r1-sessions-test |
| B-191 | fixed | "Quick 2 minutes" on the home line: next 4 items of today's set, then end card with Play | shot 01 |
| B-143 | fixed | Miss list rows open with board and hole cards | end card code |
| B-163 | fixed | Hint fade per leak on unaided answers; hint-open recorded, counted apart | sessions-test |
| B-112 | fixed | End card headline "N of M without a miss" (same rule Progress uses), preflop on its own line | shot 08 |
| B-082 | fixed | Easy preflop lesson (4+ answers, 90%+) is dropped from a set; priced lessons show BB in the reveal | code |
| B-086 | fixed | Optional "how sure?" chips, stage 3+ (stand-in: 150 drill answers; `ctx.stageOf()` is used when W2-CLIMB supplies it); calibration stored in `o.cal` | code |
| B-075 | partial | Zero-width range hidden (br-view); a quick visit auto-advances clean right answers (one tap). Other sets keep Next (two taps). Landscape action row not touched | code |
| B-113 | not done | Ladder end screens are js/club-post-ui.js (W1-LADDER's file) | — |
Also: every set end card shows the skill line (ledger.skillOf); "Better than last time" only on first-sight spots, both sets 6+, +15 points, and only while he beats the one-button play.
Counts: 17 rows; 15 fixed, 1 partial, 1 not done.

## 2. Files outside the lane (small hunks)
- js/app.js: panelBack and panelClose call `CLUBL.leave()`; closePanel repaints `dueSub`/`quizSub`. (2 one-line hunks plus 1.)
- js/br-view.js: optRow hides a zero-width range (1 line). W2-DECIDER may touch this file; trivial to merge.
- css/style.css: appended block (.ch-quick, .rv-fixed, .how-sure, .rv-cards).
- The Quick button is rendered inside the home status span in `homeStatusHTML` (club-lessons-ui) and wired by one delegated listener, so club-home.js / app.js home code (W2-CLIMB) is not touched. If W2-CLIMB rebuilds the home line it must keep `[data-club-quick]`.
- Tests changed for deliberate rules: tools/r1-sessions-test.js (minutes count returns; "without a miss" wording; due counts), tools/run8-drills-test.js (retire on second right on another day; reviews are siblings; per-leak fade; card minutes count returns).
- Not touched: today.js beyond a 12 s pace floor (6-max Today keeps its reviews rule; the ClubWPT surface is club-lessons-ui), postflop-drills.js, drills.js, drill-coach.js (6-max hint, B-163 there not done).

## 3. Tests
Pass (exit 0): sessions-test, r1-sessions, r1-review, r1-grading, run6-today, run6-drill-target, run6-reward, run6-reward-browser, run6-backup, run8-grade, run7-lessons, run8-drills --part plan and --part browser, all tools/heal tests. Fail, same on base ac6ead3: run8-ladder-test (ladder checkpoint data, 12 FAIL lines on base too). v6 gauge serve 25/25, return 15/15, proof 13/25 (13/25 on base); no timeout. table-shots not run (no table layout change). run8-drills-test: --part plan and --part browser pass; the data part (2 known strict re-price failures) is unchanged.

## 4. For the overseer
- Review ordering note: the planner's "no more than 4 of one leak in a row" rule applies to new slots only; reviews come first in priority order.
- Fixed-it rule compares answer class (action + pot-share size bucket), so a constant answerer cannot trigger it; legacy store items with no recorded miss answer count as fixed on any right answer.
- A set left through the browser's own back/close (not our arrow) is saved after each answer, so a reload resumes it, but no summary card is shown then.
- v6 gauge: serve/return/proof categories were run (see reply).
