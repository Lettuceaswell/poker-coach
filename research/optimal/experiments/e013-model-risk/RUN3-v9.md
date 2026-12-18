# Model v9 re-price and E013 run 3 (2026-12-18, DECISIONS D27 + D14/D15)

**What changed.** Model v9 (D27): ClubWPT bots' flop and turn bluffs draw 45-85% of the pot like their value bets (they were
exactly half the pot, a size tell no real player gives). MODEL `clubwpt-e277e09d40fdd8a0` (v8 was `clubwpt-c18a43c2449e8b11`).
Every baked file was re-priced on v9 by `tools/reprice-all.sh` (unit `reprice-v9`, snapshot of commit e76f40ec, 2 h 01 min:
00:44:58 to 02:46:07), then E013 re-ran its 39 pool variants on the 114 Ladder spots. Raw diff: `reprice-v9-diff.json`.
Run 2 (v8) is kept as `results-v8.jsonl` / `summary-v8.json`; `results.jsonl` / `summary.json` are now v9.

## Graded answers that flipped (old pick vs the v9 pick, same spot ids)

| File | Table-model answers compared | Picks flipped | To another kind of play | Were "close" before | Dropped | Mean change of the old pick's value |
|---|---|---|---|---|---|---|
| Drills (`postflop-club-drills.json`) | 683 | **79** (11.6%) | 67 | 43 | 5 | 3.33 BB |
| Check-up (`checkup-spots.json`) | 376 | **56** (14.9%) | 46 | 44 | 6 | 3.85 BB |
| Ladder items (`club-post-items.json`) | 114 | **8** (7.0%) | 7 | 3 | 0 | 1.44 BB |

Flips by street (drills): flop 12, turn 33, river 34 (river answers read the flop/turn bet sizes through the posterior).
By leak (drills): river-call 21, call-maniac 19, over-fold 16, thin-value 11, big-hand-check 9, light-call 3.
In 32 of the 79 drill flips and 42 of the 56 check-up flips the old pick is still inside the new pick's 95% interval.
Drills and check-up are priced on a time budget, and the machine ran at load 8-14, so part of the close flips is noise.

Biggest moves of the old pick's value (drills): #313 call-maniac turn raise 94.9 -> 20.3 BB (now call); #308 call-maniac turn
call +44.0 -> -21.9 BB (now fold); #329 call +50.3 -> -7.7 (now fold); #322 call +51.5 -> -4.7 (now fold). Check-up #52
call-maniac river call +45.2 -> -8.1 (now fold). The call-maniac turn spots move most: a maniac's half-pot turn bet used to be
his bluff size, so the model called it; now his bluffs come at every size and a half-pot bet is weighted toward value.
Ladder: pc10 raise 154.1 -> 127.3 BB (pick unchanged); pc7 / pc8 call -> raise; fr5 fold -> call.

## Lesson values (BB per 100 spots, 95% range)

| Ladder rung (`club-post-lessons.json`, was priced on v7) | Before | v9 |
|---|---|---|
| fold-river | 2020.5 ± 195.4 | 2335.5 ± 211.3 |
| call-maniac | -194.8 ± 640 (unproven) | **754.3 ± 345.8 (now proven)** |
| no-bluff-station | 365.2 ± 233.9 | 523.8 ± 276.8 |
| pot-control | -3.1 ± 256.5 (unproven) | **286.8 ± 179.3 (now proven)** |
| thin-value | 261.4 ± 82.8 | 229.1 ± 87.7 |
| mw-cbet | 96.2 ± 58.9 | 171.0 ± 57.9 |

Preflop lessons (`club-lessons.json`, was pre-v7 at an 8 BB cap; now v9 at the 6 BB cap): fold-river 1663 -> 2376 (±545);
value-3bet 428 -> 631 (±512); multiway-cbet 118 -> 291 (±121); fewer-bluffs 607 -> 75 (±479, no longer clear of 0);
thin-value 325 -> **-133 (±321)**; iso-raise (dropped) -42 -> 63 (±130). These compare v7-or-older to v9, so they mix the v8
retune with D27.

## E013 under v9 (D1's fragile count)

| | Run 2 (v8) | Run 3 (v9) |
|---|---|---|
| Base pick == baked pick | 114 of 114 | 114 of 114 |
| Sturdy under every one-at-a-time change | 62.3% | 57.0% |
| **Fragile spots (D1 marks)** | **43** | **49** (10 new, 4 no longer) |
| Mean loss under the 24 joint models | 0.49 BB of 8.8 | 0.59 BB of 7.95 |
| Joint flip rate | 8.1% | 8.9% |
| Top driver | stick x0.7 (35 flips) | stick x0.7 (37 flips), fold bar x1.3 (14) |

New fragile: cm11, cm2, cm6, pc4, pct23, pct14, fr16, fr12, fr7, fr5. No longer: cm5, cm4, pc17, mc3.
`tools/mark-table-dep.mjs` re-marked the Ladder from this run: 49 spots carry `tableDep` + `watch`.

## Gates after the re-price
Pass: data-invariant-test (every baked file on MODEL), bake-reasons --check (797/797), run8-drills-test --part data
(strict re-price), run7-lessons-test, run8-ladder-test, ledger-test, teachback-test, lib-test (7797/0).
**Fail, needs a ruling:**
1. `tools/pool-check-r8.js` (the pool realism gate the app reads to turn ClubWPT postflop grading on): v9 is out of band on
   3 of 3 seed pairs (5100005/6: wtsd.nit seed 2 short of its 1000-flop sample, seat mix middle 45.6 vs 39.2 ± 6;
   5100007/8: wtsd.casual 27.89 vs band 28-38; 5100009/10: wtsd.nit 32.1 vs band 20-32, seat mix). v8 passes the same 3
   pairs. All misses sit on band edges. Committed as measured (`inBand: false`), so **at the ClubWPT table live postflop
   grading is off on v9** until the model is re-fitted (one factor, as A-RIVER did) or the gate is ruled on.
2. `tools/heal/curriculum-test.js` 318/319: fold-river contrast pairs fall to 25% of the checkpoint set (bar 40%): three
   fold-river items flipped, so fewer pairs keep opposite picks (contrast pairs 28, were 31).

## Run 3b: the re-fit (2026-12-18, afternoon) — supersedes the numbers above
- **Re-fit** (`js/bots.js`, one knob per stat on a band edge): nit fcutR .45→.55, casual fcutR .65→.60, bigfish fcut .60→.50, weights casual .20→.18 / reg .23→.25. MODEL `clubwpt-5759af6b8db0d7cb`. `pool-check-r8` in band on 6 of 6 seed pairs (5100005–14 and the gauge's 8900001/2); river claims 6/8, mw-raise and mw-value claims OK, `run8-br-test` fidelity 99.66%.
- **Re-price** (unit `reprice-v9b`, snapshot `~/.cache/pc-reprice-v9b`, started from the shipped v8 data): drills 91 of 679 picks flipped, check-up 57 of 375, Ladder 11 of 114. Ladder rungs (BB/100 spots, v8 → v9): fold-river 2021 → 2391, call-maniac −195 → +645, no-bluff-station 365 → 439, thin-value 261 → 258, pot-control −3 → +226 (now proven), mw-cbet 96 → 190.
- **Curriculum gap and fix:** E013 on v9 marked fr16's fold "depends on the table" (bluff x1.3), leaving 2 firm fold-river pairs (checkpoint contrast share 25%, bar 40%). Four pairs added in the shape of the firm ones (a fish's big river bet into a middle pocket pair on an ace/king-high board vs a set on the same board): fr17–fr20, folds clear by 23–30 BB, none fragile under any of the 38 models. curriculum-test 319/319.
- **E013 on v9, 118 spots:** never flip one-at-a-time 60.2% (bar 80%: miss, as on v8), joint mean regret 0.473 BB (bar 0.5: met), joint flip rate 8.5%, mean edge 8.64 BB; 47 spots marked. `stick` x0.7 still drives it.
