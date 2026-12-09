# HEAL W1-GRADE — one grade scale

Branch `heal/W1-GRADE`, base c92d0d0. Code commit 569d152, docs/shots in the commit after it.

## 1. Items

| B-id | Status | What I did | Proof |
|---|---|---|---|
| B-252 | fixed | `js/grade.js gradeLoss` = the one scale: Best · Fine · Mistake −N BB (· "Mistake: size") · Not graded + why. Chip, replay, Hands list, leak isMistake, Ladder judge, drills all go through it (adapters in br-view.js; replay re-reads stored records with `recordGrade`, so old words never show) | grade-test §1, §6; shots/after/* |
| B-004 | fixed | Fine bar = clamp(10% pot, 1, 1.5) BB; overlap no longer passes a big loss | grade-test §1 (AJ-style, 2.5 BB in 3.5 pot) |
| B-109 | fixed | tier follows BB and pot only, monotonic in BB for every pot; under 1 BB never red, never Fine above 1.5 BB | grade-test §1 monotonic loop |
| B-216 | partial | no "close"/"either is fine" in grade text or the Why note ("Check is within 1.5 BB of Bet 6, so it grades Fine"); spot tag reads "near tie". Home "LEAK CLOSED" wording is not in my files (W1-LEDGER / W2-CLIMB) | grade-test §6 |
| B-167 | fixed | loss < 0.05 BB = Best; a Mistake is always > the bar; Hands-list cost never "−0.0" | grade-test §1, §6 |
| B-118 | fixed | one rounding (r1) at the source; the chip label carries the BB, the second line no longer repeats it; replay prices every Mistake row ("MISTAKE: SIZE −5.6 BB") | shots/after/03,05-replay |
| B-117 | fixed | "worth a little more on our main read; the pick holds up better if the table plays differently" (no "risks more"); option rows: pick first, then by value | grade-test §6 |
| B-101 | fixed | `br-view chosenValue`: an off-menu size is priced linearly in raise-to between its two priced neighbours (check/call = bottom anchor), marked est and said on the chip; within ~20% of a priced size = that size. Min-bet, 25%, 150%, all-in, min-raise tested; min-bet with only Check/All-in on the menu no longer priced as the all-in | grade-test §2 |
| B-255 | partial | Balanced by EV loss when option values + exploit ≤ 1% exist (chip re-grades when values land); equal-value rare play = Fine; no "Rare"; `grade.balancedIsMistake` for the leak list. Wiring it into history.leakOf / preflop leak list is W1-LEDGER | grade-test §4 |
| B-199 | partial | `postflop-coach.heroReply`: when his hand is forced into the HU solve (off range), the coach withholds the raw mix and answers with the best reply for his exact hand from the solver's option values ("Balanced (best reply for your hand)"). Real-solver flush case in the gate test. Not reproduced: the forced 0.02 weight gives identical mixes to weight 1 in 18 configs, and the solver never folded the flush in ~400 random range/iteration configs; the guard covers the class anyway. 3-way river (worker3, no option values) not guarded | grade-test §3 |
| B-211 | fixed (mark) | `grade.balancedProvenance`: solved only at measured exploit ≤ 1% of pot (same bar as the BB price; run6: worst value miss 0.2 pot there), else "Balanced (early solve)"; Why panel shows rounds, % off and "later streets guessed"; the 6-max coach line shows "early solve". Faster convergence is W3-DEPTH | grade-test §5 |
| B-215 | fixed | chip line: "Bet 2/3 pot 84% of the time · Bet 1/3 pot 16%", "Fold every time", "Raise to 3x 58% of the time · Call 42%" (decided: sizes named + how often; not "(mostly)", which hides the second line Levi needs for mixes) | grade-test §5 |
| B-093 | partial | on the scale it reads "Mistake · no BB price" (bb null, never a fake number). The app ships no preflop option values, so a real price needs an overnight preflop-values solve (TODO.md:129). I did not call it Fine: that would be an invented verdict too | grade-test §4 |
| B-019 | recheck ok | ungraded call-down with Balanced Fold 100% and 5% equity is still flagged "likely mistake", no BB claimed, chip stays Not graded | grade-test §7 |

Counts: fixed 9 (B-252, 004, 109, 167, 118, 117, 101, 211, 215), partial 4 (B-216, 255, 199, 093), recheck 1 (B-019).

## 2. Files touched outside the lane
- `js/history.js` (W1-LEDGER): `priceOf`, `PRICE_EXPLOIT`, `ERR_PER_EXPLOIT`, `riskOf`, `priceBound` now come from grade.js (one source for the Balanced BB price). 4-line hunk.
- `sw.js`: `js/grade.js` added to FILES (no CACHE bump; the overseer bumps once).
- `tools/r1-grading-test.js`, `tools/run8-grade-test.js`: old-scale assertions rewritten to the decided scale (overlap no longer excuses; 1 BB floor; labels).
- `tools/score/v8/ui-lib.js`: `closeWord` looks for "near tie" (the spot tag's new word).
- `js/app.js`, only: `tag`, `grade`, `brDetail`, `brRecord`, `watchLate` (pot), `lateGrade`, `logHeroDecision` (B-255 re-grade when values land), the pf update handler (`reply` flag, values), `postflopSpot` (`potBB` field), `gradeChipsHTML`, the replay unreached-step chip, `handTag` (no −0.0). Import of grade.js.

### Call sites outside my files (keep working through the adapters; should switch to grade.js words)
- `js/club-post-leaks.js:108 isMistake` calls `tierOf(same, loss, overlap)` with no pot -> bar 1 BB. The chip uses the pot bar, so for pots 10-15 BB a 1-1.5 BB loss is Fine on the chip and a Mistake in the leak record. **W1-LEDGER: pass `b.pot ?? rec.pot` as the 4th arg** (brRecord now stores `br.pot`), or use `G.recordGrade(rec).table.tier === 'mistake'`.
- `js/club-post.js:67 decorate`, `js/club-post-ladder.js:80 judge`, `js/club-post-drills.js:237`, `js/club-lessons-ui.js:250,260,365`, `tools/build-club-post-items.js:77,117`: `gradeOptions(pk, ch)` works unchanged (tier 'good' = Fine, 'close' never produced). Optional 3rd arg `pot`.
- Text still written for the old tiers (dead branches now, harmless): `js/club-post-ui.js:94-96` ("Close, but ..."), `js/club-lessons-ui.js:262-264` ("The ranges overlap ...", "Within 1 BB of the green option"). W2 text lanes: read `g.word/g.label` and drop those lines.
- Frequency grades with "Rare" still in `js/drills.js:188`, `js/ladder-ui.js:205,240`, `js/postflop-drills.js:96` (6-max drills). Replace with `G.balancedGrade({mix, chosen})` (W2-SESSIONS/CURRICULUM).
- Leak list B-255: `js/history.js:203 leakOf` (`f < 0.15` files a leak) -> `G.balancedIsMistake(rec)` (W1-LEDGER).
- `js/all-hands.js gradeOf` reads stored `d.grade/d.gcls`: compatible (red = Mistake); `costOf` uses `history.priceOf` (now grade.js).

## 3. Tests run (all on the final tree)
- `node tools/heal/grade-test.js` -> PASS 80/80. Fails on c92d0d0 (no js/grade.js; old gradeBr snaps the min-bet, prints "Close"/"Wrong size").
- `node tools/r1-grading-test.js` -> 0 failed. `node tools/run8-grade-test.js` -> all ok.
- `node tools/run8-table-test.js --part c` -> ALL OK. `--part d` -> ALL OK.
- `node tools/offtree-test.js` -> all off-tree checks passed. `node tools/coach-test.js` -> 850 passed, 0 failed. `node tools/postflop-test.js --quick` -> All checks passed. `node tools/rules-test.js` -> 109 passed.
- `node tools/table-shots.js --out heal-w1grade` -> first run: 8 breaks (6x T11: the new Not-graded line "too early: the answer was not ready when you acted" ran under the actions; 2x T10 arcade-8p hero-hand text, not reproduced on rerun). Shortened the why to "too early" -> rerun: TOTAL broken rules 0, exit 0.
- No other `tools/heal/*` tests existed in this worktree.

## 4. For the overseer
- Fine is green (`g`): the scale has one red word, and Fine counts as right in session accuracy, warm-up and Ladder. If you want Fine amber, it is `CLS.fine` in grade.js, one line.
- The brief's "min(1 BB, 10% pot)" vs "under 1 BB never red": I took clamp(10% pot, 1, 1.5). Recorded in SPEC.
- B-199 is a guard; I could not make the solver fold the flush. If the Fold 100% returns, the next suspect is the range hand-off between streets (ranges cmd + the absolute 0.02 prune drops low-reach bluffs), not the hero weight.
- The B-255 chip re-grade fires only on 6-max HU postflop (the ClubWPT postflop chip grades the table answer; Balanced is info there).
- Screenshots (390x844): `heal/W1-GRADE/shots/before/` and `after/`: chip Not graded, Mistake, Fine, Mistake: size, and replays. Before: "WRONG SIZE ... yours costs 5.2 BB · overlaps the pick". After: "MISTAKE: SIZE −6.7 BB", "FINE ... yours is within 1.5 BB of it", "NOT GRADED ... not graded: too early" (the after shot predates shortening that line to fit T11), replay "MISTAKE −9.3 BB".
