# TODO: Now / Next / Later

Read `ROADMAP.md` first: the high score (Table Rating), the five phases, and the rule for picking work. This file holds only the live steps. The old 330-line TODO (Zenith runs 2–8, swarm R1/R2 lists, old "next steps") is kept verbatim in `research/archive/TODO-2026-12-10.md`. Pull something back only by naming its phase and the number it moves.

## Now: Phase A, Truth (HEAL)
Detail in `heal/HANDOFF.md`. The overseer judges and builder agents build.
1. ~~W2-DECIDER sendback, W2-WIRE Phase B, ship Wave 2~~: shipped 2026-12-11 as CACHE v56 (see LOG).
2. ~~A-RIVER: merge, re-price the baked data, ship~~: integrated in heal/A-SHIP2 2026-12-11 (claims 6/8, heads-up river calls shown, items + drills re-priced on cc53ccf2, CACHE v57; see LOG). Left: C6 (no river overbet in the menu) and C8 (extra station caller).
3. ~~A-POOLSOLVE: apply the overnight re-solve, lift the first-in guard per seat~~: applied in heal/A-SHIP2 2026-12-11 (first-in gate 7/7, guard lifted UTG..CO). Left: pool-spots directions still 2/5 (iso, btn-open read "same", sb-complete reads raise-not-complete); BTN opens 99.9% and SB raises 100% first in: check against real hands.
4. **The river model from sources** (done in A-RIVER; C6 and C8 still fail: no river overbet in the menu; extra station caller).
5. BTN/SB first-in and BB vs limps: un-withhold only with a sourced check (blind defend vs steal at loose micro tables). The re-solve raises any two there.
6. ~~Real-pool retune~~: shipped 2026-12-12 as CACHE v58 (bots from 51+ real cards, nit type, open sizes 2/3/5/10, gauge v9-pool). Left: heads-up flops 41% vs Levi's "rare", first-in limp 47% vs "most"; pool-spots directions 1/5. Next pool gauge at 100 cards (now 72).
7. W3-SAFE and W3-TABLE, then the HEAL verify pass. (W3-DEPTH moves to phase D.)

Carried into phase A because they're truth bugs:
- `tools/heal/sessions-test.js` fails 1 check since at least f8a410b: the simulated improving player never gets "better than last time" (0 sets). Diagnosis 2026-12-14: the rule needs >= 6 first-sight spots in both of two back-to-back sets, +15 points, and beating the one-button play; in the 21-day sim most sets have only 0-7 first-sight spots (reviews fill the rest), and the improving player starts at 11/12, so the message almost never fires. Likely the same for Levi in the real app: a reward that never arrives. Fix the rule (e.g. compare against the last set with >= 6 first-sight spots, or a rolling window), not the test; check with a Feature Swipe if it changes what he sees.
- ~~`app.js` ClubWPT rake still says cap 8 BB~~: stale. The default stake's cap has been 6 BB since W1-WIRE (`RAKE_CAP_BB.low`); rake-night (2026-12-14) checked it. Still open: the `micro` (0.01/0.02) cap is 8 BB in app.js and CLUBWPT.md's table, but CLUBWPT.md A3 says 0.40 = 20 BB there. Settle with one source.
- run8-drills strict re-price lines still fail after the 2026-12-11 re-price (now spots 301 and 311, flop bets): widen flop intervals to cover range variation (about 1 spot in 4 moves outside its range).
- Over-fold leak has no drill spots (flop/turn bets where the table answer is call).
- Thin value clears 0 on the river model (+261 ± 83, A-SHIP2 re-run): on the path. Call-down vs maniac still doesn't (−195 ± 640): off.
- Curriculum rule texts (Ladder methods, Concept cards) sit outside the Why's 15-word/jargon limits (W2-WIRE NOTES §4): a plain-words pass on rung.light-call, rung.hand-class, rung.outs.
- B-135: baked spots show "you need Y%" without the win %; needs a model run per spot.

## Next: Phase B, Measure (the high score exists)
1. Counting defaults: "N decisions not counted: coach was on" notice + default fix (AUDIT #1).
2. Feature Swipe: weekly held-out check-up, Table/Balanced Rating (Glicko-2, rated spots), stage exams.
3. Climb gauge `tools/score/v9`: simulated learners (improving / stagnant / one-button / memoriser), stage thresholds frozen before building.
4. Build the check-up + ratings on the ledger; one number on home.
5. Real-phone check: bench.html + 3 screenshots on the iPhone 17e (about 10 min of Levi's time; the only Levi step).

## Later (one line each; detail in the archive or COMPARISON.md)
- **C Climb:** serve spots at his rating's edge (70–85% right) · Ladder = the stage path with test-outs; Concepts/drills/lessons hang off rungs · cut screens no stage uses · transfer check (drill → table leak cost).
- **D Depth:** ~~rake-aware postflop solver~~ (2026-12-14) · ~~flop library v2 live~~ (2026-12-14, CACHE v60) · more flops per line by solve nights (merge steps in tools/solve9/STATUS.md) · limp-line live ranges (pool file after a limp, so the turn re-solve matches) · Balanced size menu at ≤2.0 s (B-258) · 3-way flop solves · 50/200 BB depths · more preflop sizes · calibrated preflop (parked: needs a new realization table, don't rerun as-is).
- **E Ceiling:** Balanced check-up + rating · thinking players (Lab node lock from rungs, adaptive villains) · GTO bot table mode.
- **Product, only when a phase needs it:** sync merge/older copies · desktop polish · Look follow-ups · multi-core desktop solving.
