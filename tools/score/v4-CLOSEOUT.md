# Run 4 closeout: solver strength and speed (2026-11-28)

For Levi. Plain words. Every number names the file it came from (paths are in this repo unless noted).

## The short version
- The solver got faster and the app now answers odd bet sizes properly. Strength on the fixed preflop tree did not move.
- Gauge v4 total: **39.12 at start -> 58.73 at the ship-final run (ship1c, earlier: 59.06)** (`tools/score/v4/runs/base2-{1,2,3}.json`, `tools/score/v4/runs/ship2.json`, `tools/score/v4/runs/ship1c.json`). Noise band on the total is 0.5; the two finish runs differ by 0.33, inside it.
- Not done: calibrated preflop (nothing passed the gate), the open-limp tree (built, then rejected: it froze the app), the 33/75/all-in flop menu.
- One mistake to own: the ship-1c worker pushed the unvalidated limp tree to `main` at 19:39. It was reverted at 19:46 (`036e778`). Details below.
- Finish status: section 9. The ship-final run landed; its veto status is `inconclusive`, only because port 8765 was held by a stale process.

## 1. Score: start and finish
Gauge v4 is frozen (`tools/score/v4/FROZEN.sha256`, rules in `tools/score/v4/SCORE.md`). Total is 100 points.
Start = mean of three clean runs on the frozen gauge commit 42ae7c6 (`tools/score/v4/runs/base2-1.json`, `base2-2.json`, `base2-3.json`).
Finish = `tools/score/v4/runs/ship2.json` (tree 4ba101b = the reverted code 036e778 plus docs, 2847 s, load 4.2 -> 3.4, not noisy). The earlier full run `tools/score/v4/runs/ship1c.json` (tree 9adee72) is shown for comparison.

| category (max) | start (mean of 3) | finish (ship2) | ship1c | change (ship2) | noise band |
|---|---|---|---|---|---|
| preflop (25) | 10.495 | 10.495 | 10.495 | 0 | 0.25 |
| postflop (30) | 14.742 | 19.739 | 19.791 | +5.00 | 0.5 |
| speed (25) | 12.476 | 18.498 | 18.772 | +6.02 | 0.5 |
| calib (10) | 0 | 0 | 0 | 0 | 0.25 |
| off-tree (10) | 1.404 | 10.0 | 10.0 | +8.60 | 0.25 |
| **total (100)** | **39.12** | **58.73** | **59.06** | **+19.61** | **0.5** |

Source for bands: `tools/score/v4/SCORE.md` section 8. Source for the start spread: the three base2 files (total 39.12 / 39.05 / 39.19).

Read these finish numbers with care:
- The ship2 run is not flagged noisy (`ship2.json` load 4.2 -> 3.41), but its affinity was cores 6-15, not the 6-7 pin. Its veto status is `inconclusive` (see section 9).
- The ship1c run is flagged NOISY (`ship1c.json` `load`: 1.49 at start, 10.34 at end; the limp solve units ran during it). Speed and postflop are wall-clock, so they could be off. Preflop, calib and off-tree are not wall-clock.
- That run scored tree 9adee72. The tree now on `main` is 9adee72 plus docs and a cache bump only (`git diff 9adee72 036e778 --stat`: LOG.md, SPEC.md, TODO.md, sw.js, ship1c.json). So the score applies to main.
- The veto check in that run was clean: frozen v1/v2/v4 ok, and the v2 comparison against main was clean (main 40 vs candidate 57.63; accuracy +1.66, speed +1.45, others 0 to -0.09; all inside their margins) (`ship1c.json` `vetoes`).
- One test, `pt-table-check`, was killed at its time limit on both the candidate and main at load ~10. Per decision D-002 that is environmental, not a veto. A lone rerun at load 0.3 passed (LOG.md, ship 1c entry).
- The preflop score is still 10.495 of 25. Five of the seven bands score 1.4 to 2 of 2 (UTG 1.877, HJ 1.692, CO 2, BTN 1.432, BB_defend 1.413). SB_raise and SB_limp score 0 (`ship1c.json` preflop items).

## 2. Each kept change and what it measured
All paired against the commit before it, same session, cores 6-7. Numbers are from the run files named.

| change | commits | measured gain | source |
|---|---|---|---|
| Gauge v4 (the ruler) | up to 16e305d, freeze cb1eaf8 + 42ae7c6 | new ruler; three base runs agree within 0.14 total | `runs/base2-*.json` |
| x-offtree: re-solve the exact bet size the villain used | f14963d, 467e8f0 | off-tree 1.406 -> 10.0 (two paired runs each); postflop and speed flat | `runs/x-offtree-base-{1,2}.json`, `runs/x-offtree-{1,2}.json`, `runs/x-offtree-postflop-{base-1,1}.json` (14.715 vs 14.782), `runs/x-offtree-speed-1.json` |
| x-wasm1: WASM SIMD hot loops | 7496a17, 7cf93b2 | T1 turn solve 1815 -> 1274 ms (1.42x). Postflop 14.77 -> 17.20. F1 flat at 5.1 s. Output is bit-identical to the JS path (parity diff 0) | `runs/x-wasm1-speed-{1,2}.json` (1170-1286 ms), `runs/x-wasm1-postflop-{base,cand}-{1,2}.json` (14.74/14.79 vs 17.18/17.22) |
| x-wasm2: arena fix and faster exploit check | 1eaabe7, 5c97186, eee560b | F1 flop 5.2 s -> 3.2 s; T1 about 20-25% faster again. Postflop flat in noise | `runs/x-wasm2-speed-{1..4}.json` (F1 3200-3347 ms in runs 3-4), `runs/x-wasm2-postflop-*.json` |
| bench.html + bench/ | e96f696 | a speed page you can run on a phone; desktop numbers match the gauge | `bench/history.jsonl` |
| flop drills 1047 -> 1116 spots | a713ffa | 69 more drill spots; all 23 old unconverged spots re-solved to exploit <= 2.0 | LOG.md (x-tail), MEMORY.md accepted commits |
| NashConv gate for calibration | 0fc8933 | a real convergence check (the old number was always about -99 mbb and meant nothing) | `tools/score/v4/calib.md` |
| multiway narrowing library (`js/narrow-solved.js`) | 88aa0f3, 922bb87, unwired in 589bc09 | **kept as library only, not used by the app.** Postflop flat (cand 18.15 vs base 18.26, band 0.5) | `runs/x-multiway-pf-*.json` |

Why the F1 gain is bigger in ship1c than in the paired runs: ship1c's F1 is 3195 ms and T1 714 ms (`ship1c.json` speed items) on a quiet machine with all of cores 6-15 allowed (`ship1c.json` `affinity`: 6-15). The paired runs were pinned to cores 6-7 at load 5-9, with T1 around 1.1-1.3 s. Trust the paired numbers for the gain, and treat 714 ms as a quiet-machine best case.

## 3. Calibrated preflop: nothing was applied
The gate: the calibrated table must keep behaviour checks (SB limp share must go down, BTN RFI and BB defence in range) and must not be less converged than the plain solve by more than 5.88% NashConv (`tools/score/v4/calib.md`, tolerance file `data/calib/nashconv-tol.json`). NashConv is in mbb; lower is better. Dry runs are 2 minutes per solve.

| table | round | SB limp % base -> cand | NashConv base -> cand (limit) | verdict |
|---|---|---|---|---|
| 6-max (r3n6) | 1 | 55.86 -> 56.13 (fail, must fall) | 11.23 -> 10.57 (11.89) pass | REFUSED |
| 6-max | 2 | 55.86 -> 53.82 pass; BB defence 62.35 -> 63.79 fail | 10.71 -> 11.77 (11.34) fail | REFUSED |
| 6-max | 3 | 55.86 -> 52.69 pass | 10.51 -> 12.27 (11.13) fail, +16.8%; seed 11: 11.45 -> 12.81 | REFUSED |
| 5-max (r4n5) | 1 | 57.5 -> 62.44 fail | 10.59 -> 13.88 (11.21) fail | REFUSED |
| 4-max (r4n4) | 1 | 56.94 -> 62.26 fail | 10.93 -> 16.15 (11.57) fail | REFUSED |
| 3-max (r4n3) | 1 | 57.74 -> 63.38 fail | 11.13 -> 15.65 (11.78) fail | REFUSED |
| 3-max | 2 | 57.74 -> 63.04 fail | 10.94 -> 13.79 (11.58) fail | REFUSED |

Source: `tools/score/v4/calib.md` (both tables), `data/calib/r3n6`, `r4n3`, `r4n4`, `r4n5` (`gauges.jsonl`, `run.log`). Re-check runs: `tools/score/v4/runs/x-calib6-calib-{1,2}.json` (calib 0).
- Round 3 for 6-max also fails the gauge rule that every preflop band must be no worse than base: CO 26.58 -> 24.47 (`calib.md`).
- On 5/4/3-max the measured-table candidates push the SB limp share UP by about 5 points and NashConv up 26-48%, every round. That pattern is consistent, so it looks like the realization table (not noise) making the game harder for the solver. Speculative: I did not test why.
- So: no `data/preflop-*.bin` changed, no `landed-N.json` written. Calib stays 0 of 10 (`ship1c.json`).
- Caveat: NashConv only says how settled the solve is in its own game. It cannot say which game model is right (`calib.md`, "Known limitation").

## 4. Speed before and after (desktop worker, cores 6-7)
Base numbers are from `tools/score/v4/fixtures/speed-base.json` and `base2` runs. T1 = turn, F1 = flop. Lower is better.

| spot | base | after WASM + cadence fix (paired, cores 6-7) | ship-final runs, quiet machine, cores 6-15 |
|---|---|---|---|
| T1 turn solve to 0.25% | 1782 ms (`base2` medians 1769-1819) | 1137-1286 ms (`runs/x-wasm1-speed-*.json`, `runs/x-wasm2-speed-*.json`) | 760 ms (`runs/ship2.json`), 714 ms (`runs/ship1c.json`) |
| F1 flop solve to 3% | 5146 ms (`base2` 5134-5157) | 3200-3254 ms (`runs/x-wasm2-speed-{3,4}.json`) | 3190 ms (`runs/ship2.json`), 3195 ms (`runs/ship1c.json`) |
| R1 river | 83 ms | 42 ms | not recorded here |

R1 source: `bench/history.jsonl` (first line 83 ms at e81b7c7, second line 42 ms at eee560b). The same file records T1 1158 ms and F1 3242 ms at eee560b on cores 6-7 at load 6.7-8.7.
F1 first sat at 5.1 s because the worker only measured its own exploit every 5 s, not because the solve took that long (`MEMORY.md`, x-wasm2). Now it checks every >= 1.5 s, and each check costs 40-130 ms.
The WASM version is not 2x on T1. About 28% of T1 is still WASM showdown work and 19% is JS glue (LOG.md, x-wasm2).

**Open this on your phone:** https://lettuceaswell.github.io/poker-coach/bench.html (worked out from the git remote `https://github.com/Lettuceaswell/poker-coach.git`; README.md names no URL, so if it 404s, open bench.html on the app's site). Pages serves `main`, and `bench.html` is on `main` from the ship-1c push. Run it and send me the T1 and F1 numbers.

## 5. What the validators caught
From the validator entries in MEMORY.md (the v-* lines) and the decision files:
- **v-gauge-scrutiny (e81b7c7):** the off-tree score could be faked. A lazy `strategyTable` did the solve outside the clock and scored 10/10 at 8 ms. Also the v4 `FROZEN.sha256` checked itself (regenerate it and the check passes). Both were fixed in the re-freeze (`SCORE.md` section 7, `runs/probes-fix.txt`). It also found that a result cache could score full speed marks (the warm-up uses the same spot) and that the extension log check was text-only.
- **v-gauge-bench:** reruns 38.82 / 38.75 against a base of 38.74. Its own cheats (fewer sizes, all-in off, scaled rows, relabelled spots, forged landed records, a byte flip, an early-stop worker, a tampered off-tree file) all scored 0 or no gain.
- **v-gauge-reval (after re-freeze):** passed the lazy-work probes, edit-and-regenerate-manifest, deleted manifest. It noted that an unlisted new file inside `tools/score/v4` is not vetoed.
- **v-calib6:** passed. It reproduced round 3 as REFUSED (NashConv 10.93 -> 12.21 vs recorded 10.51 -> 12.27). It noted `landed-6.json` is absent because nothing was applied.
- **The ship rule failed once, and the checks caught it.** The ship1c worker pushed the limp tree to `main` unvalidated. The v2 scorer on that commit gave REACH 15 -> 0, SB_raise and SB_limp 0, and `tools/limp-browser-test.js` hung waiting for action buttons (MEMORY.md, x-limp2; decision D-005). It was reverted in `036e778`, pushed 19:46 after rules, coach, postflop-quick, sim and WASM parity passed. The tree before it scores REACH 15/15.
- Test-environment issues, not code bugs: `pt-table-check` fails on unchanged code at load 7-10 (decision D-002, `runs/base-vetoes.json`, `runs/ship1c.json`); ports 8765/8774 were held by other processes for much of the run, so browser UI tests were skipped in the mid-run ship attempt (ship1b did not reach main for that reason; LOG.md).

## 6. Everything incomplete, and why
| item | status | why |
|---|---|---|
| Gauge v4 | **done**, frozen | -- (open: unlisted new files in `tools/score/v4` are not vetoed; the full `--vetoes` path was only run end to end at ship1c) |
| Calibrated preflop 6-max | **not applied** | r3n6 rounds 1-3 all refused by the gate (section 3) |
| Calibrated preflop 5-max / 4-max / 3-max | **not applied** | r4n5 r1, r4n4 r1, r4n3 r1-2 all refused (section 3). Only one or two rounds each were run (the planned unit schedule in MEMORY.md) |
| Open-limp tree for 6-max | **built, REJECTED, not on main** | Gauge preflop went 10.495 -> 18.413 (exact share 55.95% -> 95.71%; LOG.md x-limp2) but the app hung in the browser (v2 REACH 15 -> 0, `limp-browser-test` timeout). Reverted `036e778`. Commit 0f1457d keeps the work; salvage is at `/tmp/xlimp2-salvage`. Cause is probably the 110,787-node tree built on the main thread. Speculative: I did not profile it |
| WASM SIMD | **done, not 2x** | T1 1.42x paired (1815 -> 1274 ms), more with x-wasm2 (section 4); showdown and JS glue still dominate |
| 33/75/all-in flop menu | **not restored** | F1 to 3% takes 9.1-9.6 s with it vs 3.2 s for 66% only; the bar was the base 5.15 s (LOG.md x-wasm2). `js/postflop-coach.js` unchanged |
| Off-tree | **done** | 1.406 -> 10.0 |
| bench.html | **done** | link in section 4 |
| 23 unconverged flop spots | **done** | all <= 2.0; drills 1047 -> 1116 |
| Multiway narrowing | **library only** | wiring it made a 1.8 s synchronous solve on the main thread per Board render (`x-multiway` entry in MEMORY.md). Unwired in `589bc09` |
| More preflop sizes | **not started** | the time went to calibration, the limp tree and WASM first |
| bench/ history | **2 rows** | `bench/history.jsonl` has e81b7c7 (JS) and eee560b (WASM) desktop rows only. No phone row yet. It grows only when someone runs `node bench/run.js` |

## 7. UI hooks the other agent should add
I did not touch the fenced UI files. These need the other session:
1. **Multiway narrowing on a worker.** `js/narrow-solved.js` works (`tools/multiway-narrow-test.js`) but must not run in `multiwayShares` as a sync call from `analysis.js`; run it in a Web Worker and render the "estimate" labels first, then replace them with solver numbers. Fields to surface: `narrowing: solver|mixed|estimate`, `narrowingStreets`.
2. **Off-tree answers are labelled.** The worker `detail` reply now carries `offtree` meta (`mode: resolve|translate`, `f`, `A`, `B`, iterations) and `approx` true only for translate. Show "exact re-solve" or "approximate" in the review panel from those fields. `postflop-coach.detail()` timeout went 4 s -> 7 s.
3. **Show the solver backend.** `solverBackend()` ('wasm-simd'|'js') is exported from `js/postflop/solver.js`. Worth a small settings or debug line, so a phone that silently falls back to JS is visible (the loader logs `[postflop] WASM backend off ...` only to the console).
4. **Limp retry (later).** If the limp tree is retried, `js/coach.js` must not build the extension tree on the main thread; the hook is a worker-side tree build plus a "limp tree loading" state in the preflop view.

## 8. Asks, ranked (five at most)
1. **Open bench.html on your iPhone and send me the T1 and F1 ms.** It is the only phone number we have. Everything above is desktop.
2. **Let the limp extension retry with a worker-side tree build.** It lifted exact preflop share from 55.95% to 95.71%, which is the biggest preflop gain on the table, but only if the 110k-node tree stops freezing the app. Needs the UI hook in section 7 item 4.
3. **Decide on AGPL.** b-inary/postflop-solver is the fastest open reference, but it is AGPL. Compiling it is barred until you decide. If you say no, the WASM kernels here stay the path.
4. **Move multiway narrowing to a worker** (section 7 item 1), so the solver-based narrowing can ship.
5. **Approve a longer calibration run for 5/4/3-max, or drop it.** Every round so far raised SB limp share about 5 points and lost on NashConv. More rounds with the same table will likely do the same; the next try should change the realization table, not the minutes.

## 9. Ship-final run (ship2)
Source: `tools/score/v4/runs/ship2-status.md` and `tools/score/v4/runs/ship2.json`. Both landed before my 21:05 cut-off.
- Scored tree 4ba101b (the reverted code 036e778 plus docs only). Total **58.73**: preflop 10.495, postflop 19.739, speed 18.498 (T1 760 ms, F1 3190 ms), calib 0, off-tree 10.0. Load 4.2 -> 3.4, not noisy, 2847 s.
- Fast tests: all exit 0, including wasm-parity, offtree, multiway-narrow, nashconv and limp-lock tests. Browser tests: wasm-browser, shoot, coach-shots, orbit-nav, legib-chips, ripple-shots, pt-assist and pt-hud all exit 0 in the lane's own runs.
- `pt-table-check`: first run exit 1 (4 long tasks at load 2-7 right after another test), lone rerun exit 0. In the gauge run it failed on both the candidate and the main snapshot, so it is environmental (decision D-002).
- Veto status: **inconclusive**, and not clean. The gauge could not run `shoot` because a stale `python3` http.server (pid 947493, from 18:47, not ours) still holds port 8765. Nobody killed it. The same test passed in the lane's own standalone run. Frozen v1/v2/v4: ok.
- v2 pair (candidate 4ba101b vs main 036e778, docs-only difference): main 81.65, candidate 79.52. Learning dropped 15.56 -> 13.33 (drop 2.23 vs margin 2.24): borderline, and the lane read it as noise on identical code. Reach is 15/15 (the limp revert worked). Status clean.
- Main push (orchestrator correction, 21:12): ship 2 **did land on main**. ship-final merged the other agent's desktop-keys work (58f5d0d, CACHE v25), set CACHE v26 (da9e807), re-ran rules, sim 300, coach-test, postflop --quick, wasm-parity, keys-test, shoot and coach-shots (all exit 0), and pushed. Main = 0d82760. Not re-scored on that merged tree: the full v4 and v2 vetoes (about 45 min) did not fit before the 21:30 stop. The bench.html headless check was not run on its own either, though wasm-browser-test passed. The final validator marked VAL-SHIP-001 (ship 1 was late and carried the unvalidated limp commit) and VAL-SHIP-002 (veto status inconclusive) as failed. That is the honest state.
- Limp tree: retired. No limp files in tracked data at HEAD (the status file confirms).
