# solve9: ClubWPT 8-max flop library

## Adding a solve night to the library (any night under spec c314e0b2)
1. Point `tools/solve9/plan.json` at the lines/flops you want (`tools/solve9/plan.js`); runners skip files already on disk (write-once).
2. `tools/solve9/launch.sh <core>...` (deadline 06:00).
3. Morning: `node tools/solve9/accept.js` (rescans all of `data/club-flop-lib/c314e0b2/`, rewrites `manifest.json` with old + new accepted files), `node tools/solve9/lib-test.js`, `node tools/solve9/status.js`, bump `CACHE` in sw.js, commit, push.
If SOLVE-SPEC.md or any `FROZEN` file in accept.js changes, the spec sha changes and every file must be re-solved into a new `<spec8>/` directory; keep the old manifest until the new one is worth shipping.

## rake-night v2 (2026-12-14, spec c314e0b2, raked 5% cap 6 BB)
- 4,245 (line, flop) files solved 23:52-06:00 on cores 2-15 (14 units `poker-rake-r<core>`, Nice 19, MemoryMax 800M), 36 solver failures (all BTN-SB-ISO-BTNl.SBr.BTNc: BTN's limp-call range is empty on those boards). Accepted 3,915, rejected 330 (264 over the 1.0% bar: SB-BB-LMP 196, BTN-BB-LMP 43, CO-BB-LMP 18 — 2-2.5 BB pots with wide ranges; ~60 nut-fold sanity rejects at low-reach nodes).
- Quality of accepted files: NashConv/2 p50 0.28%, p90 0.43%, max 0.99% of the flop pot; mean 72 s per flop.
- 60 lines (30 v1 + 30 by frequency from line-freq-v2.json, 23 of them limp lines). Expected exact-hit share of hero heads-up ClubWPT flops (current bots, limp-aware lines): v2 3.54% (limp lines 0.44%) vs v1 2.40% on the same frequencies.
- **Shipped as the app's library 2026-12-14 (CACHE v60, Levi's call):** `manifest.json` now points at v2 and v2 is the baseline for `accept.js` / `lib-test.js`. The old count rule (v2 must match v1 on v1's lines) is retired. Note: v2 solved a different flop sample per line, so 2,129 of v1's 2,556 (line, flop) pairs are not in v2 (net only 7 fewer files on v1's lines). A miss falls back to the live phone solve, which is raked the same way (lib-test 5b checks an unsolved flop returns no library answer). v1's files stay on disk in `3053ff41/`, out of the manifest.
- Rake changed the answers only a little (tools/solve9/rake-compare.js, 432 same line + flop pairs): facing a 66% bet, folds +1.7-2.0 points; stabs after a check -1.5; leads -0.6.

## v1, night of 2026-12-09

## Final summary (05:10 CST)
- **Solved 2,690 (line, flop) files, accepted 2,556, rejected 134, 0 solver failures.** 14 runners, 00:42-04:40, all exited at the deadline on their own (9 files were cut short by the deadline; they passed or failed the bar like any other). Peak memory well under the cap (system "used" never above 19 GB with other agents; each runner ~350 MB).
- Quality of accepted files: exploitability p50 0.29%, p90 0.52%, p99 0.89%, max 0.999% of the flop pot (bar 1.0%); median 77 s per flop; 912 files hit the 100 s cap before 0.3%.
- Rejections: 111 over the 1.0% bar (46 of them SB-BB-LMP: wide ranges, pot 2 BB, 100 s is not enough), 24 sanity (nut hand folding facing a bet at a node reached >= 2%: unconverged low-reach nodes, 16 vs a root jam, 8 vs a jam after checking). Rejected files stay on disk (untracked), out of the manifest; reasons in `tools/solve9/rejects.json`.
- Coverage: 30 lines (table below), 31-182 flops each. **Expected exact-hit share: about 3.1% of the hero's heads-up ClubWPT flops** (line share x raw flops covered; estimate from the line-frequency sim, not measured in the app). The ceiling is low because 31.6% of hero heads-up flops are off the Balanced tree (pool limps) and the on-tree mass is spread over many lines (top line 3.2%). Further limits on real hits, not measured: stacks carry over above 100 BB (top-up only refills short stacks), so a spot where both players are above ~104 BB misses (pot/stack tolerance 4%); a flop bet must be within 6% of the tree's 66% size; nodes reached < 2% are not answered.
- Size: 36 MB on disk for all 2,690; the 2,556 accepted files + manifest committed (~34 MB, ~13.5 KB per file, JSON; manifest 0.8 MB). Well under the 150 MB line; a full library (30 lines x 1755 flops) would be ~710 MB and needs a split (per-line packs or gzip-on-disk + DecompressionStream), see TODO.
- App: `js/flop-lib.js` (new) + `js/app.js` (not a HEAL-owned file, so no separate call-site commit was needed): at a ClubWPT table, heads-up on the flop, an exact match sets the Balanced answer from the library (`provenance: "solved"`, iterations, exploitability; meter reads "Solved · within x% of pot · pre-solved overnight · river estimated"). The live solve still runs (its ranges feed the turn solve) but no longer replaces a library answer on the flop. Any miss: nothing changes. Not exercised end to end in the real app UI with a library hit (random flops rarely hit); the browser path is tested with engine games in Chromium.
- sw.js (not edited): the existing network-first handler runtime-caches every same-origin GET, so library files work offline after first fetch. At ship, add `js/flop-lib.js` to FILES (app.js imports it at boot). Precaching the manifest is optional.

### Tests (exit codes)
| Test | Result |
|---|---|
| `node tools/solve9/lib-test.js` (final manifest) | exit 0, 8482 passed, 0 failed (includes: library ranges == live phone ranges on all 30 lines, via the real `preflopRanges`) |
| `node tools/solve9/lib-browser-test.js` | exit 0, 6 passed (Chromium; own server on port 0, closed) |
| `node tools/postflop-test.js --quick` | exit 0 |
| `node tools/wasm-parity-test.js --quick` | exit 0 |
| `node tools/rules-test.js` | exit 0 (109 passed) |
| `node tools/coach-test.js` | exit 0 (1044 passed) |
| `node tools/run7-load-test.js --part load` | exit 0 (ALL PASSED) |
| `node tools/run8-table-test.js --part ab` | exit 0, ALL OK (after the solve, cores free). A first try at 01:00 on cores 0-1 under the 14 runners + HEAL's table-shots gave 5 "no ready answer within 6 s" on 3-way/4+-way spots (CPU-starved, multiway paths my change does not touch); stopped, re-run clean. |
| `node tools/table-shots.js` | not run: no table layout or sizing change (only the meter text gains "pre-solved overnight" on a hit) |
The postflop/wasm/rules/coach/load tests ran at 00:50 on commit c2188e44 (app.js + flop-lib already in); no app/solver code changed after that.

### Unsure / for the overseer
- **Tree:** the brief said flop bets 33%/75%; the live code solves 66% only. I followed the code (the brief also said "exactly the live phone tree"). If the phone tree changes, `accept.js` rejects every file (it re-parses `postflop-coach.js` at HEAD) and the library must be re-solved.
- **Rake** is not in the postflop solve (none of the phone's solves have it). The stamp says so in words.
- **HEAL rebase:** `accept.js` re-checks against HEAD: SOLVE-SPEC.md, solver.js, eval7.js, wasm-loader.js, kernels.wasm, preflop-tree.js, preflop-8.bin.gz, lines8.js, run.js must be unchanged since the stamped commit, and the live flop sizes literal in postflop-coach.js must still match. If HEAL changes any of those, re-run `node tools/solve9/accept.js` after the rebase: it empties the manifest rather than ship a stale answer. Changes to js/ranges.js preflopRanges semantics would not be caught by accept, only by `lib-test.js` (ranges equality check), so run lib-test after the rebase.
- The SOLVE-SPEC.md I committed fills the OPEN stake/cap lines; it is still headed DRAFT and `solves/SPEC.sha256` is not written (editing SOLVE-SPEC.md now would change the spec hash and reject the whole library).
- The exploitability numbers are in the depth-limited game (no river betting), the same game the phone solves; they are not a full-game number.
- Accept's quality number is the runner's own exact best-response at the end of the solve (stamped); accept does not re-solve. Its independent parts are the stamp/commit/input checks, the range rebuild, row sums and the nut-fold sanity.
- A preflop-8 oddity showed up: BTN flatting UTG1 has almost no 99-TT or suited connectors, so UTG1 leads all-in 28% on T92 (a right answer to a strange range). Logged in TODO.
- app.js's ClubWPT game rakes 5% cap 8 BB; the spec says cap 6 BB at 0.05/0.10 (not touched: game engine config).


## Setup
- Spec: `SOLVE-SPEC.md` committed in 7174765 (sha256 `3053ff41…`; library directory `data/club-flop-lib/3053ff41/`). Values: 8 seats, 100 BB, 0.05/0.10, rake 5% cap 6 BB, postflop tree = the live phone flop tree.
- **Tree note:** the brief said flop bets 33%/75%; `js/postflop-coach.js` (the live phone solve) uses `{ bet: [0.66], raise: [3], allin: true, maxBets: 3, allinThreshold: 0.67 }` for the flop and turn, and the flop solve is depth-limited (flop + turn betting, the turn closes to equity over every river). The library follows the code, so a library answer is the same game the phone solves. `accept.js` re-parses that literal from `postflop-coach.js` at HEAD and rejects files whose tree differs.
- **Rake note (not modelled postflop):** `js/postflop/solver.js` is chip-EV and zero-sum with no rake term, the same as every live phone solve. 5% cap 6 BB is in the spec for the preflop layer and the pool engine; making the postflop solver rake-aware needs JS + WASM kernel changes and parity tests, which did not fit tonight. Each stamp says so.
- Ranges: shipped Balanced `data/preflop-8.bin.gz` along the exact line, built as `js/ranges.js` preflopRanges does (row-normalised action share, weights < 0.02 dropped), so library ranges == live ranges for an on-tree line.
- Runs: commits f70671d8 (runners r2, r6, r8-r15, started 00:42) and c2188e44 (r3-r5 at 00:45, r7 at 00:49; docs/app/accept changes only, solve files identical). 14 units `poker-solve9-r<core>`, `taskset -c <core>` on cores 2-15, Nice 19, MemoryMax 800M each (11.2 GB cap total; actual ~350 MB each), RuntimeMaxSec to 04:45, runner deadline 04:40. Per flop: stop at exploitability <= 0.3% of pot (checked every 10 s) or 100 s. Accept bar 1.0%.

## Pilot (BTN-BB-SRP, pot 5.5, stack 97.5; one core each, WASM SIMD)
Exploitability = exact best response in the solved game, % of the flop pot. Times include the best-response checks.

| Seconds | AsKd7c DL | 8h7h6c DL | Ts9s2s DL | Ts9s2s FULL depth |
|---|---|---|---|---|
| 10 | 4.66% | 7.40% | 2.63% | 199.9% (5 iters) |
| 20 | 1.67% | 2.81% | 0.98% | 199.9% |
| 30 | 0.87% | 1.55% | 0.54% | 199.9% |
| 45 | 0.53% | 0.85% | 0.34% | 199.9% |
| 60 | 0.39% | 0.60% | 0.23% | 68.4% (10 iters) |
| 90 | 0.27% | 0.31% | 0.15% | 45.3% |
| 120 | 0.21% | 0.19% | 0.11% | 24.8% |
| 180 | 0.11% | 0.11% | 0.07% | 15.4% |
| 300 | 0.077% | 0.077% | 0.056% | 9.0% (60 iters) |
| Memory | 128 MB est, 350 MB RSS | 114 MB est, 340 MB RSS | 81 MB est, 316 MB RSS | 2.4 GB est, 2.5 GB RSS |

Full-depth memory estimates with this tree: AsKd7c 6.6 GB, 8h7h6c 5.2 GB, Ts9s2s 2.4 GB. Full depth converges ~100x slower per second and only 1-2 would fit in the memory budget, so the night is depth-limited (which is also the live tree). The full-depth and depth-limited numbers are exploitability in two different games (depth-limited = no river betting), so they are not directly comparable as quality; what it shows is that full depth cannot get near 1% in a night's per-flop budget.
Choice: 0.3% target / 100 s cap (the phone's own flop target is 0.3%); the bar is 1.0%.

## Lines (tools/solve9/line-freq.json)
80,000 hands, seed 7, hero on Balanced 8-max preflop, 7 ClubWPT pool bots (js/bots.js, table redrawn every 250 hands), rake 5% cap 8 BB (the gauge's pool config). 3,070 heads-up flops for the hero; **31.6% are off the Balanced tree** (pool open-limps: UTG/UTG1/MP/BTN/CO/HJ limps), so no library can answer them. The 30 most frequent on-tree lines cover 44.5% of hero heads-up flops; the top line is only 3.2% (UTG-BB-SRP), so the mass is spread thin. Limped/iso lines: only SB-BB-LMP exists on the 8-max Balanced tree (1.3%), included. No 4-bet pot made the top 30.
Plan: 30 lines x 1755 canonical flops, weighted-random order (weight = line share x raw flops per class), first 8,000 jobs kept in `plan.json`.

## Progress
<!-- PROGRESS -->
Updated Mon Dec 14 2026 06:01:13 (auto, tools/solve9/status.js)
- Solved files: 4245 (36 solver failures), accepted 3915, rejected 330
- Mean seconds/flop 72, mean exploitability 0.384% of pot, max 3.456%
- Rate last 30 min: 11.2 flops/min; at that rate ~0 more by 6:00 (total ~4245)
- Expected exact-hit share of hero heads-up ClubWPT flops covered so far: 3.54% (line share x raw-flop weight; misses fall back to the live solve)

| Line | Share of hero HU flops | Accepted | Rejected |
|---|---|---|---|
| BTN-BB-SRP | 3.5% | 235 | 1 |
| SB-BB-LMP | 3.4% | 54 | 196 |
| CO-BB-SRP | 3.0% | 184 | 0 |
| BTN-SB-SRP | 2.3% | 159 | 0 |
| CO-BTN-SRP | 1.9% | 154 | 2 |
| HJ-BB-SRP | 1.6% | 114 | 0 |
| UTG1-BTN-SRP | 1.5% | 120 | 1 |
| MP-BTN-SRP | 1.5% | 128 | 5 |
| HJ-BTN-SRP | 1.4% | 94 | 12 |
| CO-BTN-ISO-COl.BTNr.COc | 1.4% | 115 | 0 |
| MP-BB-SRP | 1.4% | 120 | 0 |
| SB-BB-SRP | 1.4% | 117 | 1 |
| UTG1-BB-SRP | 1.3% | 90 | 0 |
| BTN-BB-LMP | 1.2% | 69 | 43 |
| UTG-BB-SRP | 1.2% | 91 | 0 |
| HJ-CO-SRP | 1.2% | 91 | 8 |
| UTG-BTN-SRP | 1.2% | 89 | 2 |
| HJ-SB-SRP | 1.1% | 76 | 1 |
| CO-SB-SRP | 1.1% | 76 | 3 |
| UTG-CO-SRP | 1.1% | 86 | 1 |
| MP-CO-SRP | 1.0% | 80 | 1 |
| MP-SB-SRP | 0.9% | 71 | 0 |
| UTG1-CO-SRP | 0.9% | 73 | 1 |
| CO-BTN-BB-ISO-COl.BTNr.BBc | 0.9% | 75 | 0 |
| CO-BTN-3BP | 0.9% | 69 | 0 |
| MP-HJ-SRP | 0.9% | 51 | 6 |
| UTG-UTG1-SRP | 0.8% | 68 | 1 |
| UTG-MP-SRP | 0.8% | 65 | 0 |
| UTG-SB-SRP | 0.8% | 56 | 2 |
| HJ-CO-ISO-HJl.COr.HJc | 0.7% | 60 | 0 |
| MP-CO-ISO-MPl.COr.MPc | 0.7% | 45 | 0 |
| HJ-BTN-ISO-HJl.BTNr.HJc | 0.7% | 35 | 0 |
| MP-CO-BB-ISO-MPl.COr.BBc | 0.6% | 40 | 0 |
| SB-BB-SRP-SBc.BBr.SBc | 0.6% | 55 | 1 |
| UTG-HJ-SRP | 0.6% | 35 | 0 |
| MP-BTN-ISO-MPl.BTNr.MPc | 0.6% | 44 | 1 |
| CO-BB-LMP | 0.6% | 27 | 19 |
| UTG1-MP-SRP | 0.5% | 45 | 1 |
| UTG1-SB-SRP | 0.5% | 46 | 2 |
| UTG1-HJ-SRP | 0.5% | 41 | 0 |
| UTG1-HJ-ISO-UTG1l.HJr.UTG1c | 0.5% | 26 | 3 |
| CO-BTN-SB-ISO-COl.BTNr.SBc | 0.5% | 26 | 0 |
| BTN-SB-ISO-BTNl.SBr.BTNc | 0.4% | 0 | 0 |
| UTG1-MP-ISO-UTG1l.MPr.UTG1c | 0.4% | 27 | 6 |
| HJ-BTN-3BP | 0.4% | 33 | 0 |
| UTG1-BTN-ISO-UTG1l.BTNr.UTG1c | 0.4% | 40 | 0 |
| MP-HJ-ISO-MPl.HJr.MPc | 0.4% | 38 | 4 |
| UTG1-MP-BTN-ISO3B-UTG1l.MPr.BTNr.UTG1c | 0.4% | 23 | 3 |
| HJ-BTN-BB-ISO-HJl.BTNr.BBc | 0.4% | 33 | 0 |
| HJ-CO-BB-ISO-HJl.COr.BBc | 0.4% | 35 | 0 |
| UTG-UTG1-BTN-ISO3B-UTGl.UTG1r.BTNr.UTG1c | 0.4% | 23 | 0 |
| UTG-HJ-3BP | 0.4% | 30 | 0 |
| HJ-CO-3BP | 0.4% | 40 | 0 |
| MP-CO-BTN-ISO3B-MPl.COr.BTNr.COc | 0.4% | 31 | 0 |
| HJ-CO-BTN-ISO3B-HJl.COr.BTNr.COc | 0.4% | 31 | 0 |
| HJ-CO-BTN-ISO3B-HJl.COr.BTNr.HJc | 0.4% | 29 | 3 |
| UTG-UTG1-CO-ISO3B-UTGl.UTG1r.COr.UTG1c | 0.4% | 38 | 0 |
| UTG-BTN-3BP | 0.4% | 29 | 0 |
| UTG-MP-3BP | 0.3% | 12 | 0 |
| UTG-UTG1-3BP | 0.2% | 28 | 0 |
<!-- /PROGRESS -->
