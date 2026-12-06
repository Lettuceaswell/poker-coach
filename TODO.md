# TODO: toward a top-quality NLHE solver

> **2026-12-05 audit:** `AUDIT-2026-12-05.md` lists 25 shortfalls vs CLAUDE.md and the top 5 by ROI (river model, no unbelieved answers, pull losing lessons, held-out check of Levi, phone check). Read it before picking work.

Ranked by leverage. The goal: answers you can trust like GTO Wizard's, computed on Levi's own machines at no cost, and fast on his phone.

## Table v2 follow-ups (2026-12-06)
- Check on the real iPhone 17e: the keyboard opens on the up arrow, the sheet sits above it, typing 7.5 then Go raises. Only simulated so far.
- Short phones (375x667): left/right seat pairs overlap by a few px; fine on 390x844 and bigger.

## Sync follow-ups (2026-12-05)
- Merge instead of ask when both devices changed (union of hands by id, newest settings) once real conflicts show up in server history.
- "Older copies" list in Your data to restore any of the last 30 server copies.
- Optional: Tailscale Funnel so the phone syncs without the Tailscale VPN on (needs internet-grade auth review first).

## Ladder follow-ups (run 8, w-ladder)
- Thin value and call-down-vs-maniac lost in the paired sim while the BR engine picks bet / call for the hands shown. Find why (the sim spot filter uses equity vs a random hand; the BR uses the posterior): re-define the sim spots from the BR posterior and re-price, or reword the rungs.
- No-bluff-station is only 132 spots in 200k hands; make spots denser (start the sim from the river) to tighten the CI.
- Rungs have 12-16 hand-built items each; grow them from live club records once postflop drills carry real spots.

## Concepts follow-ups (ranked; detail in CONCEPTS.md)
- Tap a concept word on the coach's Why card, board read or grid to open its card.
- A personal "why" from his own leaks on the back of a card (MDF card: "you folded here Tuesday, 4.5 BB").
- Measure transfer: does the leak tied to an idea get cheaper after its meter turns Strong?
- Grow the judgment banks (range advantage, shapes, mixes) before adding ideas; then geometric sizing, thin value, protection, overbets.
- "When it lies" cards: the right choice is usually the longest one (a tell). Rewrite fakes to match its length, or trim the lies lines.
- Concept meters on Progress and the desktop overview; fit the schedule to his own hit rates after a few hundred reviews.

## Desktop follow-ups
- Multi-core live solving: split one DCFR solve across N workers (by hand chunks per iteration, SharedArrayBuffer needs COOP/COEP headers, which GitHub Pages cannot set, so use message passing) or run flop/turn variants in parallel. This is what would make the EliteBook/BigOma clearly stronger than the phone.
- A speed stat for drills (median seconds per answer, per spot type) next to accuracy.

## UI follow-ups (from the 2026-11-28 UI pass)
- Confirm on his iPhone 17e that the table now ends above the home bar. If his web view is shorter than the screen (the black strip in his 10:08 screenshot), a band may show at the bottom; a screenshot settles it.
- The pot-flying chip still shows the full pot (it can read 101.5) while the winner label shows the amount won (+2.5); make them agree.
- 6-max seat spots (`SPOTS[5]` in js/app.js) bunch SB/BB/UTG at the top; with names gone there is room to spread them.
- Keep the home DOM order (tools, lessons, then top/Play/leak) unless the frozen reach crawl changes; see LOG.

## Next step (highest leverage)

**1. Replace the preflop shortcut with real postflop values ("calibrated preflop").**

*Status 2026-11-27: pipeline built and validated; running overnight as `poker-calib` (6-max 4 rounds, then 5/4/3) and `poker-flopdrills`. Morning: follow `tools/score/v2/MORNING.md` (check, `apply.js` gate, re-score with gauge v2). Nothing is applied to `data/preflop-*.bin` until the gate passes.*

*Why first:* every preflop answer, every flop range, and every grade built on them inherits the realization guess, a flat 1.14 / 0.83 adjusted by hand shape. It is the known cause of the SB's 56% limping, the BTN at 46% (vs ~42%) and the BB defending 62%. Pio does it properly by attaching real postflop trees to preflop.

*Plan* (runs overnight on BigOma as `systemd-run` jobs, Node, multicore):
1. Take the most common preflop endings: single-raised pots by opener vs caller (each seat vs BB, BTN vs SB/BB, blind vs blind, limped SB), plus 3-bet pots in and out of position.
2. For each, take the two players' ranges from the current preflop solution and solve heads-up postflop over a weighted flop subset. Use ~30–50 strategically distinct flops (isomorphism-weighted; the standard subset approach) with full turn and river trees on the PC, where memory isn't a problem.
3. Read each hand class's EV share and turn it into a realization table: class × spot × in/out of position.
4. Re-run the preflop MCCFR with that table instead of the flat factors. Repeat 2–3 rounds until the ranges stop moving (fixed-point).
5. Gauges, frozen before climbing:
   - RFI and BB defense against the reference table in LOG.md;
   - SB limp share;
   - heads-up exploitability (it must not get worse);
   - the drift between rounds.

*Cost:* about a day of building, then 1–3 overnight runs. No phone changes: the app just loads new `preflop-*.bin`.

## Status 2026-11-28 (Zenith run 3, ship 1 = CACHE v20)
- Playtest notes (PLAYTEST.md): 1 built (run C identity check not fully proven), 2 built, 3 built, 4 built, 5 built, 6 built, 7 built (Analysis, 8 tabs), 8 built, 9 built, 10 built. Open: confirm 2/3/5 on the real iPhone (430x932, safe-area insets).
- Calibrated preflop: r3n6 rounds 1 and 2 REFUSED by apply.js (numbers in tools/score/v3-calib.md); round 3 MCCFR finishes ~05:11, gate it in the morning (`node tools/calib/apply.js --dir data/calib/r3n6 --round 3`). Flop re-solve night300 MERGED: 125 jobs, 102 solved with exploit <= 3, 23 still skipped (min exploit 3.02), 0 unfinished; 306 spots merged, 1047 spots total (891 flopdrills).
- Three-player river solver built (js/postflop/solver3.js), not yet in the app.

## Next steps after Zenith run 2
- Morning: check the units, apply if the gate passes, re-score (MORNING.md).
- Quiz prompt type (coaching quiz 0/2.25); calibration coaching is 1.35/2.25; reward 2/3.
- Learning gauge: deliberate practice and desirable difficulty sub-scores are 0.
- Library lacks postflop spots by board; node-lock is all-or-nothing; multiway is a labelled estimate; preflop is one stack depth (stacks are postflop only).

## Then

0. **Gauge follow-ups.** Dopamine and desirable-difficulty sub-scores are 0; deliberate practice regressed (leak-spot share in drills); cross-day spaced repetition not built; BB cost in preflop drills is a frequency estimate, not EV.

2. **Measure on a real iPhone.** (Needs Levi: play heads-up flop/turn spots and send the meter readings, or open a hidden `?bench` page I'd add.) This decides whether 4 is urgent.
3. **Limp-aware tree with locked normie ranges.** Add limp branches. Lock the limpers' ranges to the bots' actual limp strategies (node locking) so iso-raise ranges are solved, not approximated. Right now about 47% of 6-max spots are "≈ limper". Gauge: the `mapcheck` exact share rises from ~47–51% toward 90%+.
4. **Phone speed.**
   - Port the solver's hot loops to WebAssembly with SIMD, or compile b-inary/postflop-solver to WASM. Its license is AGPL; our repo is public, so that's compatible if we license to match.
   - Target: depth-limited flop within 1% of the pot in under 5 s, turn in under 2 s.
   - Then bring back the full flop/turn size menu (33/75/all-in).
5. **Pseudo-harmonic action translation and re-solving.** Map off-tree bot bets the standard way (Ganzfried–Sandholm), and re-solve from the actual bet size when it's far off-tree instead of snapping to the nearest size.
6. **Solver-based range narrowing for multiway pots.** Replace the heuristic `narrow()` (bet keeps strong plus some air) with ranges from solved or blueprint strategies.
7. **Three-way postflop.** Move multiway spots from "estimate" to a 3-player CFR solve, flagged with a "no guarantee" label (as GTO Wizard benchmarks it: lock one player, best-respond).
8. **More preflop sizes.** Multiple open and 3-bet sizes, plus 4-bet all-ins, once 1 is in place.
9. **Postflop drills.** *Partly done 2026-11-27: 108 river/turn spots shipped with approximate ranges; flop spots and solve-derived ranges remain.* A library of pre-solved spots (common flops for each preflop line) built on the PC, served like `preflop-*.bin`.
10. **Benchmarks and CI.** A fixed spot set with known published answers. Run it on every solver change and keep the history in `bench/`.
11. **A GTO bot table mode.** Opponents play the solver's strategy, so Levi can test himself against balanced play as well as normies.

## Small, open
- Bundle `data/eq169.bin` or document rebuilding it (`tools/solve.js` rebuilds it if missing, ~45 s).
- The hero's first-hand preflop decision isn't logged while the strategy file is still loading.
- `tools/coach-shots.js` can still flake on timing; harden its waits.

- (x-wasm2) Flop 33/75/all-in menu needs ~1.8x more speed (9.1-9.6 s vs 5.15 s budget): fuse nodeValue+regretUpdate+regretTotals into one WASM node kernel, SIMD-friendly showdown (28% of T1 now), move chance/matvec loops into WASM.

- (ship1b) Ship 1 not on main: re-run the full browser list + `solver-score.js --vetoes` + v2 pair on a quiet machine from ec8a527 (needs ~45 min and free ports 8765/8774; a stale python http.server on 8765 serves this worktree), then `git push origin ec8a527:main`.

- (x-limp2) Limp extension follow-ups: (1) a `.vis` for the extension (visits per new node) so the app can mark thin limp spots as estimates; (2) a third open-limper (LIMPS=3 is 241k nodes, 41 MB raw) or collapse symmetric limp histories; (3) villain-range view for a limper from the locked limp rule (js/ranges.js still uses the rough chen cutoff); (4) re-solve the extension after any calibrated preflop-6 apply (it freezes the base bin); (5) limp spots for 3/4/5-max.

## Zenith run 4 (solver), 2026-11-28: ship 1c
- Shipped to main at 9adee72+docs: gauge v4, WASM SIMD kernels, off-tree re-solve, bench.html, NashConv calib gate (nothing applied: r3n6, 5/4/3 all refused), flop drills 1116 spots.
- Next: x-limp (SB limp extension) and the SB limp share the calib candidates keep inflating; merge back/ship 2.
## Zenith run 4 (solver), 2026-11-28: closeout, ranked next steps
1. Levi: open bench.html on the iPhone, send T1/F1 ms (append to bench/history.jsonl).
2. Retry the open-limp extension (commit 0f1457d, /tmp/xlimp2-salvage) with a worker-side tree build; it hung the app (v2 REACH 15 -> 0).
3. Decide AGPL (b-inary/postflop-solver); until then WASM kernels stay the path.
4. Other session: run js/narrow-solved.js in a worker, then wire multiway narrowing.
5. Calibration: change the realization table (SB limp share rises ~5 pts every round); more minutes alone will not pass the NashConv gate. Also open: more preflop sizes, 33/75/all-in flop menu (9.1-9.6 s vs 5.15 s).
See tools/score/v4-CLOSEOUT.md.

## Zenith run 5, 2026-11-29
- Turn 33/75/all-in menu: T1 menu 2145 ms vs 1782 ms bar. Needs the flop beta/cadence ideas applied to the turn (beta hurt T1 in run 5) or a cheaper turn tree.
- Flop menu 33/75/all-in: validated but not shipped (pt-hud note 6 landing count 19 < 20); next: make the landing count robust or speed the menu flop further, then re-ship.

## Desktop layout follow-ups (2026-11-29)
- Hero row at 1920x1080 is plain, empty space between oval and size chips. Upper side seat labels sit ~7 px from the board at 1366x680.
- "Assisted" tag touches the dot in the docked Hands panel; wide postflop drill grids not checked on desktop.
- Possible: C's gold winner banner and seat ring (branch desk-c, js/desk-table.js) if B's result state feels flat.

## Ship notes (run 6)
- UTG 6-max JTs answer-trust note: the preflop answer for JTs from UTG in 6-max (open vs fold edge) should be checked against the solver chart before he trusts it; not verified in this run.
- v6 serve.session-length (14.9 min vs 8-12) and the leak-share edge (84% vs 85% cap) are Today/drill-plan tuning; the gauge's seeded drill count drives them.

## After run 6 (2026-12-01 morning, shipped as CACHE v35)
- Today's first session is long: default drill pace 9 s makes ~44 drills (~15 min) until his pace is measured. Changing DEF_SEC_DRILL to 15 in js/today.js made gauge v6 serve/return/proof time out (240 s category timeout, reproducible; base scores 83.05). Find why before changing it (the v6 learners likely assume an item count).
- Gauge v6 improving learner never reaches "leak closed" (proof 13/25); unit sim closes in 308/500 runs. Check the learner's live-chance volume vs N=20 windows.
- Ladder "River: facing a bet" claims a typical mistake costs 37.8 BB (assumed occurrence × EV gap); verify before trusting the order.
- Why you're losing: "Where it happened" rows show "+0.0" in green; zero should not be green.
- v1 tools/score/FROZEN.sha256 lists missing files.

## After run 7 (2026-12-03, live as v37)
1. Rebuild the vs-this-table pool solve longer, on the final balanced 8-max base. Then re-check the five sourced directions (tools/pool-spots.js) and un-withhold first-in spots only where they pass.
2. Add the postflop vs-table answer (node-lock to the pool profile).
3. Prove the edge: the paired sim CI must clear 0 before the app calls the table answer "better".
4. Fix the 7/8-seat long tasks (up to 97 ms) and the status line crowding POT at 430x932.
5. Coach line when there's no table answer: it says it twice ("vs this table: none yet, showing Balanced" plus "Balanced — no table answer here yet"). Use one line.
6. Price the lessons with more hands. "Raise bigger against limpers" reads -0.42 BB/spot: re-check it before teaching it.
7. Look follow-ups (SPEC "Look contest"): gold on neutral Progress/Leaks stats, the leftover chip on the winner's cards, and the reveal text under Next.

## ClubWPT drills follow-ups (w-drills)
- Heads-up drill reveals have no stored Balanced number: solve the 100-odd heads-up spots with the Balanced solver overnight and store the mix next to the table answer.
- Harvest more fold-river and call-maniac multiway spots (5 and 4 now) so the top leak's multiway share does not repeat spots; a natural source needs a bot that bets big rivers into stations.
- Move the planner's top/multiway quotas to the live card too: the Today card could name the leak's BB cost once the home card (#clubHome) lands.

## After run 8 (2026-12-04, live as v43)
1. Fix the pool model's river behaviour from sources, so the 5 failing direction claims (C3, C4, C6, C7, C8) can pass and the trust gate can open up:
   - passive river raises value-heavy;
   - maniacs barrel bluffs;
   - stations value-bet into.
2. Old Why bullets vs the new engine: on ClubWPT postflop the "wins X%" bullets use the old range estimate and can contradict the table pick. Drive them from the engine's posterior.
3. Flop intervals cover only sampling noise; about 1 drill spot in 4 moves outside its range on re-price (run8-drills-test strict checks fail). Widen them to cover posterior variation.
4. Drill reveal still scrolls under the pinned Next button.
5. Gauge v6 reads 33.5 on main and candidate (83 on 2026-12-01): find the timeout or seed issue.
6. The v8 veto sweep needs more than 3500 s: give the ship lane a 2.5 h slot, or split the sweep.
