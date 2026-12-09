# HEAL W1-LADDER: the ClubWPT Ladder after Wave 1 (urgent patch)

Branch `heal/W1-LADDER` (base ac6ead3). Code + data commit e59f2fa; docs after it.

## 1. Items

| B-id | status | what I did | proof |
|---|---|---|---|
| run8-ladder 13 FAIL | fixed | see rows below; test now runs over on-path rungs, passes drills to the checkpoint, checks the off-path cards | `node tools/run8-ladder-test.js`: ALL PASS (run twice) |
| B-229 (Ladder half) | partial | `pools()` splits each rung's built items + harvested library spots + borrowed same-shape contrast: about half of each answer group to the checkpoint (max 7 rule / 6 contrast), held out of the drills. Every on-path rung: checkpoint pool 12-13, best constant 5 of 8 (bar 6), drill sets >= 38% non-dominant. Leak-set definitions stay W2-CURRICULUM | tools/heal/ladder-constant-test.js |
| B-111 | fixed | drill sets compose with bar 6 (was 8): no constant at 6 of 8 in drills either | ladder-constant-test (drill best constant <= 5/8) |
| pot-control thin | fixed | 24 new items pc13-pc36 on the merged engine (`build-club-post-items.js --add`, all run, none hand-picked): 10 clear calls, 12 clear folds kept; raises are withheld multiway | checkpoint pool 4 -> 13, drills bet/call/raise 0% -> 38% |
| no-bluff-station / thin-value constant 7/8 | fixed | their checkpoints now draw the library's clear Check spots (25 + 13) and Bet spots; always-bet 7/8 -> 5/8 at most | ladder-constant-test |
| B-116 / B-243 (off-path) | partial | `OFF_PATH` in js/club-post-ladder.js: not a row of `state()`, not graded, not in "every rung"; plain card "Off the path for now. Coming back after more spots are priced." Used for **mw-cbet** | ladder-constant-test (off-path rung still fails the rules, so the list is not stale); shots/ladder-list-offpath.png |
| browser timeout | fixed | real bug: `startCheckpoint` with < 8 items silently re-showed the rung (mw-cbet had 7), so `[data-club-mode="cp"]` never came. Now it says "This checkpoint is not ready: too few priced spots..." and mw-cbet is off the path | run8-ladder browser part |
| withheld never graded | holds | pools filter `ladderKeep` / `keepSpot` on built, library and borrowed items; the test checks raw and served data | ladder-constant-test "no withheld pick served" |

**mw-cbet off the path, why**: the trust gate withholds every bet with three or more players (`untrustedPick`), so the rung's contrast answer ("bet strong hands") can never be graded. Its whole honest pool is Check (7 built + 23 library, 1 heads-up library bet); always-check would pass any checkpoint. It comes back when multiway bets are priced in a way the gate trusts: delete its line in `OFF_PATH`; ladder-constant-test will then demand it passes.

## 2. Files touched outside the lane's list
- js/club-post-ui.js (ladder screens: off-path cards, checkpoint not-ready line, passes drills to `checkpointItems`).
- js/app.js `clubLadderTile`: placeholder "Six rungs for loose games" -> "Rungs for loose games" (one string).
- tools/run8-ladder-test.js: on-path loops (`P.PATH_IDS`), `drl` passed to checkpoint calls, seeded "N-1 passed" generalised, new off-path card assertion.
- SPEC.md, LOG.md, tester-swarm/backlog.md (B-111, B-116, B-229, B-243).

## 3. Tests (final code)
- tools/run8-ladder-test.js: ALL PASS (was FAIL 13).
- tools/heal/ladder-constant-test.js: PASS 64/64 (5 rungs on the path, off: mw-cbet). On ac6ead3 code+data: FAIL 47/73.
- tools/heal: constant-policy all passed; data-invariant PASS 956 checks; grade 80/80; hand 286/286; ledger all passed; pool-gate PASS; pool-target 138/138.
- tools/rules-test.js 109/0; tools/coach-test.js 981/0.
- tools/run8-drills-test.js: FAILED 2 = the two known strict re-price checks (spot 152 deviates 17.6 BB; fresh-seed non-overlap); 72 PASS.
- tools/coach-test-limp.js: cannot run in this worktree (data/preflop-6-limp.bin is gitignored, absent); untouched by this lane.
- table-shots: not completed: it ran past my 15-minute timeout and was killed (no break reported before that). This lane does not touch the table or sizing (only the Ladder list and checkpoint screens), so I did not re-run it in a unit.
- Phone shots 390x844 DSF 1 in heal/W1-LADDER/shots/: ladder-list.png, ladder-list-offpath.png, checkpoint-item.png, checkpoint-result.png (6 of 8, passed), home.png. Looked at: no overlap; the off-path card reads as a plain card with a dash, not a numbered step.

## 4. For the overseer
- **Sim value not applied as an off-path rule.** PLAN B-243/B-116 also says a rung whose sim value does not clear 0 leaves the path. After the W1-WIRE re-price two rungs don't: call-maniac -524 ±586 BB/100 spots and pot-control +15 ±249. I left them on (brief scoped off-path to "too few honest items"); the mechanism is one line each in `OFF_PATH` if you want them off now. Their list rows already say "not clearly different from zero yet".
- The library spots now feed checkpoints too: about half of each rung's clear library spots are checkpoint-only in the Ladder (Drills/Today elsewhere still serve them; "held out" is per rung's Ladder drills).
- Constant best is exactly 5 of 8 (bar - 1) on every rung: B-125 (tighten to bar - 2) is not addressed here.
- Pot-control's contrast answer is mostly Check (library unbet spots) plus call/fold; multiway raises stay withheld.
- `build-club-post-items.js --add` re-runs the equity items (exact counts, unchanged bytes) and only runs new ids; the full rebuild path is unchanged.

## 5. Overseer follow-up (2026-12-09)
- **call-maniac off the path** (B-243/B-116 a): `OFF_PATH` + `OFF_WHY: 'value'`; card "Off the path for now. Coming back after more spots are priced. Our simulation cannot yet show that calling down maniacs wins..." ladder-constant-test asserts its sim range does not clear 0 (the 'items' rungs must still fail the item rules).
- **pot-control** stays on the path; list row and rung screen say "Unproven: our simulation can't yet show it wins." (`P.unproven`: bb - ci <= 0). Shot: shots/ladder-list-offpath.png.
- **B-125 a**: `CONST_BAR = CP_PASS - 1`; compose swaps until every constant scores <= 4 of 8, re-checks after the bet/call/raise swaps; checkpoint pools take only items with one Right family; in drills two-Right items give way first. Every on-path rung: checkpoint best constant 4/8, drills <= 4/8, drills >= 50% non-dominant (pot-control 63%).
- Tests: ladder-constant-test PASS 59/59 (4 rungs on the path: fold-river, no-bluff-station, thin-value, pot-control; off: mw-cbet, call-maniac); run8-ladder-test ALL PASS; data-invariant PASS 956; rules-test 109/0.
