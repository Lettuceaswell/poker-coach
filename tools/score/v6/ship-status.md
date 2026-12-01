# Combined ship (ship 1 + ship 2) veto status

**Candidate S = `1c485ad4b3c5bef7ffed88f823834fb42b42d813`** (branch `ship`, worktree /tmp/run6-ship). Cut from zenith-run6 head adf9ddb (Today, ladder, leak closed, leak fixes, backup, drill layout/targets + the w-ship1b fixes) merged with origin/main f0baca6 (Concepts, CACHE v34); sw.js CACHE `v34` -> `v35`, `js/concepts.js` added to FILES (69 entries, all exist; `js/narrow-solved.js` and `js/postflop/*` are not precached on main either). Main snapshot for the v2 pair and the D-002 back-to-back runs = /tmp/run6-main2 at f0baca6.
Fix commits on top of the head (in the live tree and in S): a first-time-player scaffold (`isFirstTimer`), closed `.sheet` visibility:hidden, preflop leak BB price (`history.preflopPrice`), docked-desktop +BB white, backup (restore without confirm only when the device holds no play data; backup file leaves out `pc-backup-v1`).

## Verdict: NOT CLEARED. One veto fires: v2 coaching 11.07 -> 10.07 (-1.00, band 0.5)
Everything else passes or equals main (see below). The remaining coaching drop is the `reward` sub-score (2 -> 1 of 3): the frozen v2 reward check wants a visible reward on correct-hard drill answers at >= 70%, while VAL-PT-007 (reward only from improvement that clears the Wilson noise gate, js/noise.js) deliberately withholds it. The two requirements conflict; the drill-method part of the coaching drop (ship 1: -7.59) is fixed by the first-time-player scaffold (types.drill-preflop 2.25, drill-postflop 2.25, fade 3 now equal main). Decision needed: accept the reward trade-off (shipping needs the band waived) or relax the noise gate.

## v2 pair (run alone, flock, taskset 8-13, main first)
| | main f0baca6 | S | delta | band |
|---|---|---|---|---|
| total | 81.92 | 81.00 | -0.92 | |
| accuracy | 12.95 | 12.93 | -0.02 | |
| speed | 8.87 | 8.88 | +0.01 | |
| learning | 14.45 | 14.45 | 0 | 2.24 |
| legibility | 19.58 | 19.67 | +0.09 | |
| **coaching** | 11.07 | **10.07** | **-1.00** | 0.5 (VETO) |
| reach | 15/15 | 15/15 | | 15 |
main 4m40s exit 0, S 4m29s exit 0, load1 ~3 (other lanes idle). JSONs `ship-v2-main.json`, `ship-v2-cand.json`, logs `ship-logs/v2-*.log`.

## v6 gauge on S (`taskset -c 2-5 node tools/score/v6/app-score-v6.js --root /tmp/run6-ship --json tools/score/v6/runs/ship-v6.json --tour`, exit 0, 288 s, no veto)
| category | base 28.92 total | S | note |
|---|---|---|---|
| serve (25) | 9.92 | **21.55** | leak-share 7.27/8 (86% of 44 items on the top leak, cap 85%; an earlier identical run gave 84% = 8/8, Math.random in the quota), session-length 2.28/5 (14.9 min, Today), placement 6/6, post-items 6/6 |
| return (15) | 8 | 15 | |
| proof (25) | 5 | 13 | leak-closed 0/7 and reopens 0/5: the gauge's L-improve never reaches a closed leak state |
| ladder (15) | 0 | 15 | |
| friction (10) | 3 | 10 | |
| datasafety (10) | 3 | 8.5 | backup-restore 5/5 (byte-identical), L-old 3.5/5 (hands/leaks CHANGED by the evv:2 migration, as base) |
| total | 28.92 | **83.05** | band 1.0 |
Vetoes (clipping, green, network, stagnant reward): none. Tour regenerated (tools/score/v6/tour, INDEX.md).

## v4 (`taskset -c 6-7 node tools/score/v4/solver-score.js --json .../ship-v4.json`, exit 0, 72 s, load 3.8-4.9 from the parallel lanes)
total 69.07 vs base 58.57 (band 0.5): not below base (ship 1 run, unloaded: 71.14).

## LOG.md tests (driver /tmp/ship-vet.mjs -> runExternalVetoes with v2/v4 off; wall 3095 s; json `ship-ext-tests.json`)
15 FAST tests all exit 0 (rules 10.7 s, sim 300, coach-test, postflop-test --quick, mapcheck, postflop-regress, threeway, calib-verdict, wasm-parity, nashconv, offtree, multiway-narrow, limp-lock, coach-test-limp, limp-compat). Browser (flock, cores 8-9,14-15): coach-shots 0, orbit-nav 0, legib-chips 0, ripple-shots 0, wasm-browser 0, limp-browser 0, limp-hands 0, keys-test 0. `shoot` exit 1 in the batch (flake rerun also 1: a python http.server on 8765 from an earlier shoot of this lane stayed up); killed it, `flock taskset -c 8-13 node tools/shoot.js` alone: **exit 0** (14 s). `pt-table-check` exit 1 and `pt-assist-test` exit 1 in the batch, both also failed on main back to back (D-002: environmental, not vetoes; the v6 gauge was running on cores 2-5 in parallel). `desk-overlap` killed at 689 s in the batch (waited on the lock); alone result below.
Own tests at S: run6-backup-test ALL PASS (final code), run6-leakclosed 0 (56 s), run6-ladder 0 (19 s), run6-today 0 (96 s), run6-drill-layout OK, run6-drill-target ALL PASS (earlier in the live tree).

## FROZEN
v1 `sha256sum -c tools/score/FROZEN.sha256` ok; v2 (cd tools/score/v2) ok; v4 (cd tools/score/v4) ok; v6 (cd tools/score/v6) ok (FREEZE_COMMIT file changed only).

## Offline (`node tools/score/v6/runs/ship-offline.mjs /tmp/run6-ship`, exit 0, 10 s; log ship-offline.log)
SW installed cache poker-coach-v35 with 69 entries; network cut; home, Drills, Your data (backup + restore visible), Today ([data-today] plan visible), ladder (rung screen) all open; page errors 0; OFFLINE OK.

## Run alone (flock, taskset -c 8-13)
- `node tools/pt-hud-test.js`: exit 0, 803 s, ALL PASS.
- `node tools/desk-overlap.js`: running at the time of this commit; result appended in the follow-up docs commit.

## Where this leaves the ship
Only the v2 coaching reward sub-score (-1.00, VAL-PT-007 vs the frozen v2 reward check) fails its band; v6 83.05 vs base 28.92 (no veto), v4 69.07 vs 58.57, tests green or environmental on main, FROZEN and offline ok. Do not push S as is unless the coaching veto is waived by the owner of the decision.
