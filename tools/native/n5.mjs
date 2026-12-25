// Gauge v21-native row N5: the JS solver's exploitability after N passes on a real spot (compare with bench.mjs --iters N --check N --target 0).
import { createSolver } from '../../js/postflop/solver.js';
import { spotInput } from './bench.mjs';
const [spec, line, flop, iters] = process.argv.slice(2);
const t0 = Date.now();
const s = createSolver({ ...spotInput(spec, line, flop), maxMemoryBytes: 30e9 });
s.step(+iters);
console.log(JSON.stringify({ spec, line, flop, it: +iters, secs: (Date.now() - t0) / 1000, exploit: s.exploitability().toPrecision(12) }));
