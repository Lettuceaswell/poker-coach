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
8. ~~Multiway value bets~~: shipped 2026-12-15 as CACHE v102 (gauge v10-mw, M1-M6 pass; see LOG). The gate shows a multiway bet with a very strong hand. Next on the same line, biggest first (counts per 877 decisions, `tools/heal/mw-gate-coverage.js`):
   - **Drills never say "bet" multiway:** 52 priced spots harvested 2026-12-16 and handed to `club-post-big-hand-check` (tools/score/v11-leaks/HANDOFF.md step A, big-check-harvest.json). Still open there: check answers (8% vs the 30% bar), heads-up spots, held-out check-up copies, then moving the id into the drill list.
   - ~~Multiway raises with very strong hands~~: shipped 2026-12-16, CACHE v104 (gauge v11-mwr; 12 of 877 decisions). Still withheld: multiway raises with top pair good kicker / an overpair (28), one pair, nothing.
   - **A bet into a calling station, 51 withheld:** 25 nothing, 19 a draw, 7 a pair. Sources lean toward checking a draw there (free card), so the gate looks right; the open question is why the engine wants these bets. Check the model's fold-to-bet for stations before any gauge.
   - **Top pair good kicker / overpair betting multiway, 16 withheld:** sources are mixed and solver advice leans check; no loose-field source found. Stays withheld. **River value raises with very strong hands, 12:** supported only by a low-authority site; find a better source, then freeze a gauge.

Carried into phase A because they're truth bugs:
- ~~`app.js` ClubWPT rake still says cap 8 BB~~: stale. The default stake's cap has been 6 BB since W1-WIRE (`RAKE_CAP_BB.low`); rake-night (2026-12-14) checked it. Still open: the `micro` (0.01/0.02) cap is 8 BB in app.js and CLUBWPT.md's table, but CLUBWPT.md A3 says 0.40 = 20 BB there. Settle with one source.
- ~~run8-drills strict re-price lines~~: fixed 2026-12-14 (multi-seed baked prices, `tools/multiseed-price.js`; see LOG).
- Over-fold: the multi-seed re-price turned drills 14 and 99 into over-fold spots, which have no drill content yet, so they were dropped. They are ready seeds for the over-fold drill set below.
- ~~Over-fold leak has no drill spots~~: 31 spots shipped 2026-12-14 (CACHE v64); over-fold is the 8th drill-backed leak.
- Thin value clears 0 on the river model (+261 ± 83, A-SHIP2 re-run): on the path. Call-down vs maniac still doesn't (−195 ± 640): off.
- Curriculum rule texts (Ladder methods, Concept cards) sit outside the Why's 15-word/jargon limits (W2-WIRE NOTES §4): a plain-words pass on rung.light-call, rung.hand-class, rung.outs.
- B-135: baked spots show "you need Y%" without the win %; needs a model run per spot.

## Next: Phase B, Measure (the high score exists)
1. ~~Counting defaults~~: shipped 2026-12-14 (CACHE v63): Home notice "N of your last M decisions didn't count" + one tap to "After I act" (old phones keep a saved coach 'always'; fresh installs were already "after").
2. ~~Feature Swipe + Wave 1-2~~: shipped 2026-12-14 (CACHE v67): Table Rating on Home, placement test, weekly check-up (held-out pool, 63 clear bet answers so no button wins), rating moments, spot rating on reveal, warm-up.
3. ~~Stage exams~~: shipped 2026-12-15 (CACHE v68), marks frozen in js/exams.js.
4. ~~Edge serving (#5), rating history (#10)~~: shipped 2026-12-15 (CACHE v69). Left: "Am I winning?" BB/100 estimate (#9): needs an honest model from decision cost to BB/100 hands, with a range.
5. Real-phone check: bench.html + 3 screenshots on the iPhone 17e (about 10 min of Levi's time; the only Levi step).

## Later (one line each; detail in the archive or COMPARISON.md)
- **C Climb, READING family A (spot-card reveals), frozen gauge READING-GAUGE.md:** 5.57 (v87) -> 6.71 (v97-v99, three flat rounds) vs the standard's 9.0. Plateau. Next, biggest first: (1) a rating move on every reveal (drills and warm-up don't rate today: decide whether they should, or show a session score that does move); (2) the atlas opens every fold on the Why shots, so the Why page always reads as a wall: decide whether the capture should show it as Levi sees it (folds shut) before the next round, a gauge change that needs his OK; (3) content flags: 'a weak pair' for a board-paired two pair, -41.9 BB for one half-pot call (check the cost), 'Great call' glow on an Assisted decision, no ODDS row on bet spots. Then families B, J, G, C, E, F, H, I. Older list: one leak price everywhere; one reveal template for ladder/lesson/quiz/concepts/6-max; Progress as pictures; replay as a table view; 6-max 'Look at' chips.
- **A Truth, a fuller leak list (gauge v11-leaks; shipped 2026-12-16, v106 shape block + v107 habits and two new leaks):** the biggest leak bucket went 49.7% -> 18.7% of the money, unnamed spots 19.6% -> 11.9%; planted faults named 12 of 15 (the 13th-15th were a mis-specified gauge player, see claims.md rulings). Drill spots for the two new leaks (big-hand-check 188, river-call 120; gauge v12-drills D1-D10, 2026-12-16) are built and the drills aim at them; they stay out of the stage count (exits on the old seven until the thresholds are re-frozen on nine, SPEC "v12-drills stage decision").  Round 1's rough ends are closed (leaks3/rough: the three unseen lines shot and two reworded, the too-few card names coach-on hands, showdown bars checked against the pool's winners and kept). Left: the why tag (drill vs table gap, after a loss, late, fast) and the diagnostic questions (`research/leak-library-2026-12-15.md` sections 3 and 5); river raises stay behind the trust gate; run the coverage tally on Levi's real hands once a backup exists. **Plan for all of it: `tools/score/v11-leaks/HANDOFF.md`.**
- **C Climb:** serve spots at his rating's edge (70–85% right) · Ladder = the stage path with test-outs; Concepts/drills/lessons hang off rungs · cut screens no stage uses · transfer check (drill → table leak cost).
- **D Depth:** ~~rake-aware postflop solver~~ (2026-12-14) · ~~flop library v2 live~~ (2026-12-14, CACHE v60) · more flops per line by solve nights (merge steps in tools/solve9/STATUS.md) · limp-line live ranges (pool file after a limp, so the turn re-solve matches) · Balanced size menu at ≤2.0 s (B-258) · 3-way flop solves · 50/200 BB depths · more preflop sizes · calibrated preflop (parked: needs a new realization table, don't rerun as-is).
- **E Ceiling, bots read the bettor (Poki weight tables):** on turn/river bets and raises, each type judges its hand against the hands that line holds (fish barely, regs a lot); means a new pool model + re-solve + re-price. Plan and done bars: `research/bot-plans-2026-12-15.md` §2.
- **E Ceiling:** Balanced check-up + rating · thinking players (Lab node lock from rungs, adaptive villains) · GTO bot table mode.
- **Product, only when a phase needs it:** sync merge/older copies · desktop polish · Look follow-ups · multi-core desktop solving.
