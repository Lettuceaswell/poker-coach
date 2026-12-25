# Gauge v21-native: one flop solve on every core (frozen 2026-12-25, before any build)

ROADMAP phase D (and A: D4, D7, D8, D34 wait on it). Number it moves: flops a night on the v3 recipe
(`research/optimal/LIBRARY-V3.md`: about 65 a night single-raised, about 4 limped: "too few to matter").

The bet: `tools/native/` runs the same Discounted CFR as `js/postflop/solver.js` as native code on all cores.
JS still builds the tree (one source of truth for sizes, rake, card removal); the native core only iterates.
The JS solver is not changed, so every PROOF result stays as it is.

| Row | Claim | Bar |
|---|---|---|
| N1 | Same numbers. On the frozen suite (`parity.mjs`, at least 10 spots: river, turn, full-depth flop, rake on and off, per-player menus, lite river, suit-symmetric ranges, a limped start, exact depth-limited leaves) after 30 passes every regret and strategy-sum float is byte-equal to the JS solver's, and exploitability and both EVs are equal to the last bit. With 1 thread and with 8. | every spot, both thread counts |
| N2 | Speed, single-raised. BTN-BB-SRP As7d2c, lite river + IP 33/66/125 menu, real ranges, rake: wall time to 0.5% of pot. JS baseline 1,346 s (2026-12-19). | 270 s or less (5x). Stretch 135 s (10x) |
| N3 | Speed, limped. SB-BB-LMP 7s6s3h, lite river + both menus: wall time to 0.5%. JS: 0.75% at 90 min, about 2 h projected. | 25 min or less |
| N4 | Memory. Peak RSS on the N2 spot against the bytes of its regret and strategy arrays. | 1.15x or less |
| N5 | Same path at real size. CO-BB-SRP 7s6s3h lite: exploitability after 40 passes, native against JS, all printed digits (%.12g). | equal |
| R | Ratchet. `git diff --stat HEAD -- js/postflop wasm` is empty; `node tools/postflop-test.js` passes. | holds |

Rules
- Speed rows are read with the load average written beside them (the machine is shared). A row read under load
  over 10 that misses its bar is re-read once on a quieter machine before it is called a miss.
- One change per swing; every reading goes in `LEDGER.md` here.
- N1 is the gate: no speed reading counts on a build that fails N1.
