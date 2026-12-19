# Cost of a library re-solve with river betting (2026-12-19)

`probe.mjs est` estimates memory per spec on real ClubWPT line ranges (rake on); `probe.mjs time <spec> <acts> <flop> <secs>` runs one timed solve.

| Spot (real ranges) | v2 (no river bets) | full (river 66% + raise + all-in) | lite (river one 66% bet) | lite + IP flop 33/66/125 |
|---|---|---|---|---|
| BTN-BB-SRP As7d2c | 0.10 GB | 6.96 GB | 2.83 GB | 5.05 GB |
| BTN-BB-SRP Kh9h4c | 0.09 | 5.03 | 2.04 | 3.65 |
| SB-BB-LMP As7d2c | 0.17 | 19.85 | 6.30 | 10.87 |
| CO-BB-SRP 7s6s3h | 0.06 | 2.56 | 1.05 | 1.87 |

Estimates; measured RSS is about 2x. `full` on CO-BB-SRP 7s6s3h fails to build: `RangeError: Start offset -2147480928` (Int32 offsets past 2 GB).
Timed (CO-BB-SRP 7s6s3h, one process, shared machine): v2 reaches 0.05% in about 4 min; lite reaches 0.58% after 215 s and 0.32% after 289 s (160 passes), under D4's 0.5% bar in about 4 min.
