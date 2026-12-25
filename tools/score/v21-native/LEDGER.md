# Gauge v21-native ledger

Machine: Ryzen 7 5700G (8 cores, 16 threads), 32 GB. Shared all day with other jobs; the load average is beside each speed reading.

| When | Build | Row | Reading | Bar | Verdict |
|---|---|---|---|---|---|
| 2026-12-25 15:11 | first build | N1 | 9 of 12 spots at both thread counts **fail**: large differences. Cause: the JS solver also gives a catch-up discount to a subtree that zero reach skipped for some passes (`lastT`), not only to sampled ones. | every spot | miss |
| 2026-12-25 15:13 | + catch-up discount, with V8's own `exp` ported (fdlibm) | N1 | 12 of 12 spots, 1 and 8 threads: every regret and strategy-sum float byte-equal, exploitability and EVs equal to the last bit. (Two spots were cut to smaller ranges so the JS side of the suite runs in minutes; the kinds of spot are unchanged.) | every spot | **pass** |
| 2026-12-25 15:22 | same | N5 | CO-BB-SRP 7s6s3h lite, 40 passes: native 5.20440067088, JS 5.20440067088 (JS 157 s, native 19 s) | equal | **pass** |
| 2026-12-25 15:23 | same, 14 threads | N2 | BTN-BB-SRP As7d2c lite + IP menu: 0.486% at pass 140, **157 s** (152 s solve + 5 s tree export). JS 1,346 s, also 140 passes. Load 7-16. | 270 s; stretch 135 s | **pass** (8.6x), stretch missed |
| 2026-12-25 15:23 | same | N4 | Same solve: peak RSS 4.63 GB against 4.80 GB of regret and strategy arrays (0.96x) | 1.15x | **pass** |
| 2026-12-25 15:33 | same, 14 threads | N3 | SB-BB-LMP 7s6s3h lite + both menus: 0.498% at pass 280, **592 s (9.9 min)**, 9.1 GB. JS: 0.75% at 90 min. Load 13-16. | 25 min | **pass** (about 12x) |
| 2026-12-25 15:45 | same | N1 again + R | One clean run of the whole suite: 24 of 24 rows byte-equal. `git diff --stat HEAD -- js/postflop wasm` empty; `node tools/postflop-test.js --quick` exit 0. `tools/native/tables-test.mjs`: the stored library tables are the same bytes as the JS solver's on 3 spots. | every spot; holds | **pass** |

What the readings mean for a night (the number this gauge exists for): one single-raised flop every 2.6 min is about
180 a night (was about 65, three at a time), one limped flop every 10 min is about 45 a night (was about 4). Read under
load 13-16; a quiet night should do better. A pass moves about 12 GB through memory on the 4.8 GB spot, so the next
lever is bytes per pass, not threads (see `research/optimal/LIBRARY-V3.md`).
