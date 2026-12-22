# Handoff: what is left of the fuller leak list (written 2026-12-16 for a fresh agent)

You are picking up a finished first round. Round 1 shipped as v106 (the "How you play overall" block) and v107 (habits under the
leak ids, two new leaks). This file is the plan for everything left. Levi delegated the feature verdicts for this whole line of
work (/your-call, 2026-12-15); the two new-feature items below (C, D) still get a SPEC.md entry saying so.

## Read first (in this order, about 20 minutes)
1. `CLAUDE.md` (the law: who the app is for, working rules, "How we climb a score").
2. `ROADMAP.md` sections 1-3, `TODO.md`.
3. `research/leak-library-2026-12-15.md`: section 1 (the problem, measured), section 3 (the why layer), section 5 (the pitch list).
4. `tools/score/v11-leaks/claims.md` (the frozen gauge and the rulings at the bottom), `TYPES-NOTES.md`, `SHAPE-NOTES.md`.
5. `heal/BUILDER.md` if you hand work to builder agents (worktrees under `lanes/`, never push from a lane, gate tests first).
6. Code: `js/club-post-leaks.js` (leakOfPost, habitOf, HABIT_WORDS), `js/club-post.js` (book, habit sequences, rankedLeaks,
   migrate RULES 3), `js/leakstate.js`, `js/shape.js`, `js/shape-ui.js`, `tools/build-club-drills.js`.

## Rules that bit us in round 1
- Another session ships to `main` too. Work in a worktree under `lanes/`; `git fetch` and rebase right before bumping `CACHE` in
  `sw.js`; stage named files only; push the exact sha you tested.
- Freeze a gauge before building each item (a new `tools/score/v12-*/claims.md`, committed and pushed first). Never edit a frozen
  claim: append a ruling. Check a planted "fault" really is a fault per the answer engine before freezing it (player d in v11
  was not).
- Long jobs go in `systemd-run --user -p CPUQuota=800%`; wait with `systemctl --user is-active`. The naming test costs about
  10 CPU-minutes a run.
- A fan-out of agents plus a long run hits the 5-hour usage limit. One builder at a time is enough here. Tell builders to commit
  after each step.
- A test failure is "already on main" only after you run it on a clean worktree of origin/main. Known failing on main at v107:
  concepts, run6-chances, run6-drill-target, run6-drill-layout, run6-today, run7-load, run7-table, run8-br, pt-hud, limp-compat,
  limp-hands, run8-table-test (only the first three were re-checked by the overseer).
- Screenshots stay untracked (`tools/score/v11-leaks/shots/` is gitignored). Look at them before accepting any screen change.
- Plain words for a beginner on everything Levi reads. Updates to Levi use table terms, no solver jargon.

## The work, in order

### A. Drill spots for the two new leaks (phase A; moves: the drills cover every leak he can have)
**DONE 2026-12-16 (gauge v12-drills, `tools/score/v12-drills/`; LOG "Drill spots for the two new leaks"). 188 big-hand-check and 120 river-call spots; stage exits stay on the old seven (SPEC "v12-drills stage decision"). Steps below kept for the record.**

Why first: today, when `club-post-big-hand-check` or `club-post-river-call` is his top leak, the Drills tile aims at an older leak,
and neither counts toward "fixed N of 7".
1. Extend `tools/build-club-drills.js` `maybeLeaks` with both ids (mirror the over-fold addition of 2026-12-14, LOG "Over-fold

> **2026-12-16 progress (multiway lane):** 52 priced spots for `club-post-big-hand-check` are in `tools/score/v11-leaks/big-check-harvest.json` (seeds 9960000+, multi-seed priced, reasons, win % and reads baked; all 52 book to big-hand-check under the current `leakOfPost`). All are 3+ players; 48 answer bet, 4 check (8%), so the 30% contrast bar is NOT met. Still to do: heads-up spots and check answers, then merge into the drill file and step 3. `build-club-drills.js` now passes `hclass` to the gate, so multiway value bets are no longer dropped at harvest. Note 5 below (betting right 99%) may make the 30% bar unreachable for this leak; if so, write that ruling down rather than forcing check spots.
   drills"), harvest and price with the multi-seed pricer (`tools/multiseed-price.js`), 30+ spots each, at least 30% of answers
   on each side (bet vs check; call vs fold) so no one button wins (SPEC B-036).
2. River-call spots: heads-up only (multiway river calls are withheld by `js/trust-gate.js`). The spot is rare in play; the
   harvester's `--force-river` flag exists for this.
3. Add hint cards and idea lines (club-post-drills HINTS), then move both ids into `LEAK_IDS`. This changes the stage count
   ("fixed N of 7" becomes N of 9) and `stage.js` FAMILIES: `js/exams.js` marks are frozen from gauge v9, so decide and write
   down whether stage exits need the new ids or keep the old seven (recommended: keep exits on the old seven until the climb
   gauge `tools/score/v9/climb.js` is re-run with nine and still passes; show the new two as leaks either way).
4. Done when: drillTop() returns the new id when it is the top leak; run8-drills-test, stage-test, ledger-test,
   migrate-test pass; a planted slowplayer's Today session holds more than half spots of that leak.

### B. Finish what round 1 left rough (phase A; small)
**DONE 2026-12-16 (branch leaks3/rough; LOG "Leaks round 1 left rough"; gauge v12-shape). B1 three lines shot, two reworded; B2 too-few card names coach-on hands; B3 bars measured 33 / 22 / 45 vs 32 / 22 / 46, kept (within 2 points); B4, B5 as decided; B6 skipped (bots.js unchanged since v95). Steps below kept for the record.**

1. Judge on screen the three "next time" lines never seen in a screenshot (folds too easily, size gives hand away, low
   aggression): `js/shape.js`, capture with `tools/score/v11-leaks/shape-shots.js` using a store that fires each.
2. The shape block reads only the newest 400 stored hands and skips any hand with an assisted decision. With the coach on
   "always" it stays on the too-few card. Decide: say so on the card ("the coach was showing on N hands, those don't count"),
   reusing the Home notice from v63.
3. The showdown thresholds (32% / 46% / 22%) come from 6-max and full-ring sources. Measure what the ClubWPT bot pool's own
   winners show (the paired-sim harness in tools/score/v7 or v9-pool) and set the flag bars from that, with the source noted.
4. Habit sentence rule: a habit is named only when it holds half or more of the parent's lost BB, so the fold-everything player
   gets the generic sentence. Leave unless Levi's real record shows it hiding something.
5. `club-post-big-hand-check` reads "not a leak" for an always-bet player (betting is right 99% there). Acceptable; recorded
   here so nobody re-finds it.
6. Re-run gauge player d if the pool's turn betting changes (TODO "bots read the bettor").

### C. The why tag (phase C; new feature; moves: what the app prescribes for a leak)
**DONE 2026-12-16 (branch leaks3/why; gauge v12-why, `tools/score/v12-why/`; LOG "The why tag on the top leak card"; SPEC "The why tag"). Not shipped: add `js/why.js` and `js/why-text.js` to `sw.js` FILES with the CACHE bump. Steps below kept for the record.**
Goal: for each open leak, say which kind it is, from research section 3a:
- **doesn't know it**: wrong in drills and at the table;
- **knows it, loses it at the table**: right in drills (80%+), wrong at the table;
- then, for the second kind, when: after a big loss, late in a session, on fast decisions.
Steps:
1. Check what a stored decision already holds before adding anything: decision time, session id or start, hand index in the
   session, stack swing before the hand. Add the missing fields going forward at the place hands are saved (smallest hunk);
   old hands count as unknown, never guessed.
2. Drill-versus-table gap per leak: `js/chances.js` already splits live and drill chances. A pure function, sample floors, a
   noise test (same rule as leak-closed: `js/noise.js` wilson), and his own baseline for the timing and after-loss splits
   (research: Smith 2009 uses the 12 hands after a big pot; Anderson 2016 says control for spot difficulty first, which the
   spot ratings in `js/rating.js` give you).
3. One line on the leak card: "You get this right in drills (9 of 10) and wrong at the table (4 of 10). It's a habit under
   pressure, not a gap." and a different next step for each kind (lesson vs table reps vs "stop after a big loss").
4. Gauge to freeze first: planted players (knows-nothing; knows-in-drills-only; tilts for 12 hands after losing 50 BB; fades
   after 90 minutes; clean) each tagged right in 4 of 5 seeds, the clean player never tagged, nothing shown under the floor.
5. Mark the tilt reads as speculative in SPEC.md where the evidence is thin (CLAUDE.md rule).

### D. Diagnostic questions (phase C; new feature; moves: fixing one cause behind several leaks)
**DONE 2026-12-16 (branch leaks3/diag; gauge v12-diag, `tools/score/v12-diag/`; LOG "Diagnostic questions behind the leaks"; SPEC "Diagnostic questions behind the leaks"; CONCEPTS.md "The hinge card"). Six gaps built; three left out for lack of an honest engine number (reasons in SPEC). Not shipped: add `js/diag.js` and `data/diag-bank.json` to `sw.js` FILES with the CACHE bump. Steps below kept for the record.**
Research section 3b lists ten underlying gaps (can't work out the price, miscounts outs, hand strength doesn't shrink
multiway, misreads what a big bet means, ...), each with a question that isolates it.
1. Write 3-5 questions per gap where every wrong option maps to one named misunderstanding (hinge questions: Wiliam, R20).
   Numbers come from the engine or the Concepts cards, never invented. Read `CONCEPTS.md` first: this likely lives as a new
   card type there, not a new room.
2. Serve a gap's questions when two or more of its surface leaks or habits are open. The result names the gap in one sentence
   and links to its Concept card.
3. Gauge: a simulated player holding one misunderstanding (answers by that wrong rule) is diagnosed with it and no other in
   4 of 5 runs; a random guesser gets no diagnosis.

### E. Blocked or waiting (don't start; listed so they aren't lost)
- **River raises** (very strong hands facing a river bet; calling a passive player's river raise): behind the trust gate until
  the river model passes its claims (TODO phase A items C6, C8; `research/bot-plans-2026-12-15.md` section 2). This is the
  11.9% of money still unnamed.
- **Levi's real hands.** (2026-12-22: his record now syncs to this PC; see tools/score/v19-realhands.) Before that his play was only on his phone. When a "Back up my play" export
  or a sync exists, run the coverage tally on it (adapt `tools/score/v11-leaks/coverage.mjs` to read stored decisions) and
  re-cut the habits where his money actually goes. This needs Levi; ask once, don't block on it.
- **More leak types from the library** (research section 2, priority A rows not yet built): flop call with no turn plan and
  bet-flop-give-up-turn (both need a hand-level line across streets), paying off raises (the `raised` field is recorded from
  v107 on, so data accrues), calling with players behind (`behind`, same). Revisit once there are a few hundred of his hands
  with the new fields.
- **Preflop** rows (limping named as limping, not raising limpers, big-blind junk calls multiway): he said postflop first;
  later.

## Clean-up
- Builder worktrees `lanes/leaks2/types` and `lanes/leaks2/shape` (branches `leaks2/types`, `leaks2/shape`) are merged; remove
  them with `git worktree remove` when you no longer need their untracked screenshots and `naming-results.json`.
- The failed unit `leaks2-types-naming` can be cleared with `systemctl --user reset-failed leaks2-types-naming`.

## When you finish an item
Update `LOG.md`, `SPEC.md`, `TODO.md` (the "A Truth, a fuller leak list" line) and this file's item; `COMPARISON.md` only if a
row moves. Tell Levi in table terms what changed for him and what the number did.
