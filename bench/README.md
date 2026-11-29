# bench

Speed check for the postflop solver on fixed spots: T1 (turn AJ7s-4), F1 (flop K96, depth-limited, exploit measured), R1 (river K96-3-2). Spots are generated from `tools/score/fixtures/solver-spots.json` by `node bench/make-spots.js` into `bench/spots.js`.

- `bench.html` (repo root, not linked from the app): runs the spots in a module Worker of `js/postflop/worker.js`. One warmup, then the median of 3. Shows ms, iterations, reported exploitability, js/wasm path, device info, and a Copy results button. Phone URL: https://lettuceaswell.github.io/poker-coach/bench.html (after ship). Offline only if cached: sw.js runtime caching is network-first, so one online visit caches it; sw.js was not edited, and bench/spots.js is cached the same way.
- `bench/run.js`: desktop numbers through the same worker handler in Node. `taskset -c 6-7 node bench/run.js` appends a line to `bench/history.jsonl` (git sha, date, ms, iters, exploit, load). Announce a timing window in MEMORY.md first and keep cores 14-15 quiet.
- The F1 exploit is measured by the worker only every 5 s or more, so F1 ms is quantized near 5.1 s.
- WASM flag: bench.html reads `WASM_ACTIVE`/`wasmActive`/`USING_WASM` from js/postflop/solver.js if exported; otherwise "js".
