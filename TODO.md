# TODO: Now / Next / Later

Read `ROADMAP.md` first: the high score (Table Rating), the five phases, and the rule for picking work. This file holds only the live steps. The old 330-line TODO (Zenith runs 2–8, swarm R1/R2 lists, old "next steps") is kept verbatim in `research/archive/TODO-2026-12-10.md`. Pull something back only by naming its phase and the number it moves.

## Now: Phase A, Truth (HEAL)
Detail in `heal/HANDOFF.md`. The overseer judges and builder agents build.
1. Finish the W2-DECIDER sendback (false "unless … (then X)" lines; phone shots; reruns; check whether the read filter is too strict).
2. W2-WIRE Phase B: merge DECIDER, swap the last stubs, run `tools/heal/rebuild-all-data.js`, fix the greyed Quick button and the doubled "No leak yet".
3. Ship Wave 2 (tools/heal gates, solve9 accept + lib-test, LOG tests, table-shots at 0 breaks; message the solve9 session first).
4. **The river model from sources.** Passive players' river raises are mostly value, maniacs barrel bluffs, stations call value bets. Re-check claims C1–C8 (3 of 8 pass) and open the trust gate where they pass.
5. W3-SAFE and W3-TABLE, then the HEAL verify pass. (W3-DEPTH moves to phase D.)

Carried into phase A because they're truth bugs:
- Pool preflop re-solve: stake-keyed rake cap (6 BB), limp-aware, longer run. This fixes B-085 and the withheld first-in answers.
- `app.js` ClubWPT rake still says cap 8 BB; the spec says 6 BB at 0.05/0.10.
- run8-drills spots 125/202: re-price or drop. Widen flop intervals to cover range variation (about 1 spot in 4 moves outside its range).
- Over-fold leak has no drill spots (flop/turn bets where the table answer is call).
- Thin value and call-down-vs-maniac: find why the sim and the engine disagree before either comes back on the path.

## Next: Phase B, Measure (the high score exists)
1. Counting defaults: "N decisions not counted: coach was on" notice + default fix (AUDIT #1).
2. Feature Swipe: weekly held-out check-up, Table/Balanced Rating (Glicko-2, rated spots), stage exams.
3. Climb gauge `tools/score/v9`: simulated learners (improving / stagnant / one-button / memoriser), stage thresholds frozen before building.
4. Build the check-up + ratings on the ledger; one number on home.
5. Real-phone check: bench.html + 3 screenshots on the iPhone 17e (about 10 min of Levi's time; the only Levi step).

## Later (one line each; detail in the archive or COMPARISON.md)
- **C Climb:** serve spots at his rating's edge (70–85% right) · Ladder = the stage path with test-outs; Concepts/drills/lessons hang off rungs · cut screens no stage uses · transfer check (drill → table leak cost).
- **D Depth:** rake-aware postflop solver + library re-solve · more ClubWPT flops per line + limp lines · Balanced size menu at ≤2.0 s (B-258) · 3-way flop solves · 50/200 BB depths · more preflop sizes · calibrated preflop (parked: needs a new realization table, don't rerun as-is).
- **E Ceiling:** Balanced check-up + rating · thinking players (Lab node lock from rungs, adaptive villains) · GTO bot table mode.
- **Product, only when a phase needs it:** sync merge/older copies · desktop polish · Look follow-ups · multi-core desktop solving.
