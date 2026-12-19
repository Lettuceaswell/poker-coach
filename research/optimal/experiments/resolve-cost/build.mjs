import { createSolver } from '../../../../js/postflop/solver.js';
import { parseCard } from '../../../../js/flop-lib.js';
import { lineRanges, solverRanges } from '../../../../tools/solve9/lines8.js';
import { RAKE } from '../../../../tools/solve9/run.js';
import { SPECS } from './probe.mjs';
const [sp, acts, flop] = process.argv.slice(2);
const lr = lineRanges(acts.split(',')), board = [0, 2, 4].map(i => parseCard(flop.slice(i, i + 2)));
const t0 = Date.now();
try { const s = createSolver({ board, pot: lr.pot, stack: lr.stack, ranges: solverRanges(lr, board), rake: RAKE, maxMemoryBytes: 30e9, ...SPECS[sp] }); s.step(1);
  console.log(sp, flop, 'OK', ((Date.now() - t0) / 1000).toFixed(0) + 's', 'rss', (process.memoryUsage().rss / 1e9).toFixed(2)); }
catch (e) { console.log(sp, flop, 'FAIL', e.message.slice(0, 80)); }
