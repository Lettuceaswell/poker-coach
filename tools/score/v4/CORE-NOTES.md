# Gauge v4 core: stated constants (a-gauge-core; the freeze task folds these into SCORE.md)
Stated BEFORE the base runs; never changed afterwards.
- Categories/max: preflop 25 (7 v1 bands 15 + seeded exact share 10), postflop 30, speed 25, calib 10, offtree 10.
- Postflop: 8 spots x 3.75 (R1-R3 river, T1-T2 turn, F1 + F2 QsTs4h + F3 8c5d2h flop depth-limited). Wall budgets incl. createSolver:
  river 250 ms, turn 1200 ms, flop 4000 ms. Points = 3.75 * clamp(1 - log10(e/full)/log10(zero/full)), e = frozen-br exploit % pot.
  River/turn full 0.003%, zero 3% (as v1). Flop full 0.1%, zero 100% (chosen so base F1 ~3% lands near mid-range; the
  contract's default 0.03..30 put base at 1.2-1.3/3.75, 0.1..100 gives ~1.9). Order of checks per spot: pinned-tree check, strategy validity, frozen-br.
- Pinned trees: river = solver DEFAULT_SIZES {bet .33/.75, raise 3, allin, maxBets 3, thr .67}, turn T1/T2 and flops = {bet .66, raise 3, allin, maxBets 3, thr .67}; river/turn full to showdown, flop depth-limited (turn close = runout leaf).
- Exact share: seeds 1101,2202,3303,4404,5505,6606,7707 x 1500 hands, hero 'regular', stacks reset to 100 BB; points 10*clamp((share-47)/43). Extension manifest: data/preflop-ext/manifest.json {entries:[{n,file,log}]}; log must contain the file's sha256, an `it <N>`/`iterations N` with N>=100 and a line starting `locks`. Extension files use the base bin layout (decoded with the candidate's decodeStrategy).
- Calib landed: T = 0.25 (candidate NashConv <= baseline x 1.25; record `tol` ignored). 6-max must also keep every v1 band >= the base-commit bin's (git abec6cb data/preflop-6.bin.gz) and band total >= 8.41. Finding: the r3n6 round-3 bin FAILS this (CO band 24.47 < 26.5, 1.49 vs 2.0 pts), so as is it would not count.
- Vetoes: LOG.md tests (fast parallel on 8-9,14-15; browser sequential under flock /tmp/poker-score.lock, wait up to 15 min for ports 8765/8774/8776, else inconclusive), frozen checks v1/v2/v4, v2 comparison vs fresh origin/main with the AGENTS.md MDEs. NOISY if 1-min load > 9 (calib units on 10-13 plus the other session sit at ~5-8 by design) at start or end.
- Run timed categories under `taskset -c 6-7`; the JSON records affinity, uptime/load, active poker* units.
