# solve9: ClubWPT 8-max flop library, night of 2026-12-09

## Final summary
(filled in at the end of the night)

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
Updated Wed Dec 09 2026 04:40:10 (auto, tools/solve9/status.js)
- Solved files: 2690 (0 solver failures), accepted 2556, rejected 134
- Mean seconds/flop 74, mean exploitability 0.402% of pot, max 13.295%
- Rate last 30 min: 12.1 flops/min; at that rate ~0 more by 04:40 (total ~2690)
- Expected exact-hit share of hero heads-up ClubWPT flops covered so far: 3.12% (line share x raw-flop weight; misses fall back to the live solve)

| Line | Share of hero HU flops | Accepted | Rejected |
|---|---|---|---|
| UTG-BB-SRP | 3.2% | 182 | 4 |
| CO-BB-SRP | 2.7% | 155 | 5 |
| UTG1-BB-SRP | 2.6% | 129 | 2 |
| UTG-CO-SRP | 2.5% | 141 | 1 |
| BTN-BB-SRP | 2.5% | 157 | 11 |
| UTG-BTN-SRP | 2.5% | 148 | 5 |
| UTG1-BTN-SRP | 2.1% | 133 | 6 |
| HJ-BB-SRP | 1.9% | 139 | 4 |
| MP-BTN-SRP | 1.6% | 88 | 5 |
| MP-BB-SRP | 1.5% | 100 | 2 |
| MP-CO-SRP | 1.4% | 74 | 0 |
| UTG-SB-SRP | 1.4% | 80 | 3 |
| SB-BB-LMP | 1.3% | 31 | 46 |
| HJ-BTN-SRP | 1.2% | 56 | 8 |
| UTG1-CO-SRP | 1.2% | 64 | 6 |
| CO-SB-SRP | 1.2% | 69 | 3 |
| BTN-SB-SRP | 1.2% | 69 | 0 |
| MP-SB-SRP | 1.2% | 69 | 2 |
| UTG1-HJ-SRP | 1.1% | 71 | 3 |
| UTG-HJ-SRP | 1.0% | 65 | 3 |
| CO-BTN-SRP | 1.0% | 62 | 5 |
| UTG-MP-SRP | 1.0% | 57 | 2 |
| UTG1-MP-SRP | 0.9% | 46 | 1 |
| UTG-HJ-3BP | 0.9% | 62 | 0 |
| UTG-UTG1-SRP | 0.9% | 59 | 1 |
| HJ-SB-SRP | 0.9% | 49 | 5 |
| UTG-BTN-3BP | 0.9% | 51 | 0 |
| UTG-UTG1-3BP | 0.9% | 57 | 0 |
| UTG1-SB-SRP | 0.9% | 33 | 1 |
| UTG-MP-3BP | 0.8% | 60 | 0 |
<!-- /PROGRESS -->
