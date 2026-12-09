# Round 03 — Retro

**Axis:** the vision gap (Levi, 2026-12-08), not "is it broken". Can a low-IQ player use this app to climb from losing → crushing a loose 8-handed table → one day beating pros? LOG ONLY: Levi said never fix; everything goes to the backlog for later planning.
**Setup:** 15 runs on a frozen snapshot of the live app (d4221bb, v52) in worktree ~/Projects/poker-swarm3, served on 127.0.0.1:8790 (KIT_ORIGIN). The main checkout had another session's uncommitted edits, and 8765 was its server.
- Wave 1: 11 live persona runs on a stage ladder 0–5, plus 2 read-through experts. Ortiz (concept depth) and Dmitri (solver provenance, added at Levi's request) ran mid-wave.
- Wave 2: 2 analysts mining the wave-1 think-aloud logs and screenshots: Bea (plain language) and Okafor (wrong takeaways).
- Lead verify: V1–V5, all confirmed (LEAD-VERIFY.md).
**Result:**
- 212 raw findings → 66 new items (B-195…B-260: 33 AUTO, 32 DECISION, 1 PARK). 24 existing rows were extended. 1 repeat was dropped, with 0 false positives.
- known-issues.md now lists 192 open.
- Planning document: `delta-map.md`. Report: `report.html`.

## Verdict
The core loop runs for every rung, but the app is a strong grader with a weak teacher. The reason line is picked from which answer won, not from what decided the spot. Each practice set has one right action, so "fold when they bet, bet when they check" passes without looking at the cards. The "am I improving" signals mostly track fold rate. Okafor counted the testers' takeaways: 0 of 24 rules they formed were fully true, and 19 came from the app's own text.

Against the vision:
- **Legibility:** about 40 undefined words stand between a stage-0/1 player and his answers.
- **Unanswered questions:** three get no answer anywhere: cost in money, which answer to follow, and win rate.
- **Simple stays true:** the fish rules are stated as laws.
- **Concept depth:** the floor is missing (which hands, position, outs, tilt), and there is no path past the fish.
- **Stages:** the app is identical on day 1, at hand 187 and after a leak closes.

## What worked
- **Teach-back + transfer** (new) made wrong takeaways visible. It was the round's best signal, and Okafor's catalogue is built on it.
- **Stage ladder roster:** every stage gave a distinct verdict. Stage 0–1 said "too much", stage 3–5 said "too little", and the middle is where the false rules form.
- **Wave-2 analysts on wave-1 logs:** the read-through experts (T16, T17, T18, T11) produced the root causes, and the live runs produced the moments. They have the highest unique counts: T18 10, T16 8.
- **Frozen snapshot on its own port:** no interference with the other session.
- **Pre-declaring the headline gaps** ("no epochs", "jargon") pushed testers to file specific moments instead of 20 copies of the headline.

## What went wrong
- Plan shown late: I dispatched wave 1 before showing Levi the plan. **Rule now: show the plan, wait for go** (memory: feedback-tester-swarm-plan-log-only).
- T15V (second Duane run on the veteran profile) added nothing unique. Shared yield only.
- Ana skipped the think-aloud log. T03 and T13 scripted their answers, so their transfer lines carry less weight.
- I said 16 runs; it was 15.

## Tester scores
See `scores.md`. Promote: T01, T02, T04, T09, T10, T11, T12, T16, T17, T18. Keep: T03 (2 unique, so not parked), T08, T13, T15. Reshape: T15V (fold into one T15 run).

## Roster changes
- Added: **T15 Duane** (the core user), **T16 Bea** (plain language), **T17 Ortiz** (concept depth), **T18 Dmitri** (ex-solver engineer and product lead; Levi's request).
- Sat out (missions depended on unfixed R2 items, not retired): T05, T06, T07, T14.
- Retired: none. Active roster is 18, above the 8–14 band. Run 12–14 per round by mission, and retire at the R4 retro if a tester's two latest rounds were repeats.

## Method changes (methods.md)
- Promoted:
  - teach-back + transfer;
  - question-first;
  - wave-2 log mining;
  - frozen snapshot + KIT_ORIGIN;
  - pre-declared headline gaps;
  - vision-dimension and stage fields on every finding.

## Next round should…
1. **Present the plan to Levi and wait for go before dispatch.** The swarm only logs, never fixes.
2. Re-run on whatever ships next. Snapshot the live commit into a worktree on its own port first.
3. If any stage/epoch or curriculum DECISION (B-231, B-232, B-247) gets built, aim the stage ladder at it again. Use the same personas so the before/after compares, and have Ortiz re-map the depth table.
4. Keep the teach-back + transfer format, and make the think-aloud log mandatory (Ana skipped it). Use real choices, not scripted answer policies, for transfer.
5. Untested this round: real-table transfer (drills → table play over days, with no scripted policy), stage 4 (no tester), the real iPhone (H-010), and T14's bot realism (B-096 still unfixed).
