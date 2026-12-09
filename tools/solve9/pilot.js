// Pilot: exploitability (% pot) vs seconds, depth-limited vs full depth, on BTN-BB-SRP flops.
//   node tools/solve9/pilot.js --flops AsKd7c,8h7h6c,Ts9s2s --secs 120 [--full]
import { createSolver, estimateSolve, solverBackend } from '../../js/postflop/solver.js';
import { lineRanges, solverRanges, LIVE_FLOP_SIZES } from './lines8.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const RK = '23456789TJQKA', SU = 'shdc';
const card = s => RK.indexOf(s[0]) * 4 + SU.indexOf(s[1]);
const flops = arg('flops', 'AsKd7c').split(',');
const secs = +arg('secs', 60), full = process.argv.includes('--full');
const lr = lineRanges(arg('line', 'f,f,f,f,f,r,f,c').split(','));
console.log('backend', solverBackend(), 'pot', lr.pot, 'stack', lr.stack, lr.oop, lr.ip, full ? 'FULL DEPTH' : 'depth-limited');
for (const f of flops) {
  const board = [0, 2, 4].map(i => card(f.slice(i, i + 2)));
  const input = { board, pot: lr.pot, stack: lr.stack, ranges: solverRanges(lr, board), sizes: LIVE_FLOP_SIZES, depthLimited: !full, maxMemoryBytes: 6e9 };
  const est = estimateSolve(input);
  console.log(f, 'combos', est.combos, 'mem MB', ((est.memoryBytes + (est.exploitExtraBytes || 0)) / 1e6).toFixed(0), 'actNodes', est.actNodes);
  if (process.argv.includes('--estimate')) continue;
  const t0 = Date.now(); const s = createSolver(input);
  console.log('  build', ((Date.now() - t0) / 1000).toFixed(1), 's', 'rss MB', (process.memoryUsage().rss / 1e6).toFixed(0));
  const marks = [5, 10, 20, 30, 45, 60, 90, 120, 180, 240, 300, 450, 600].filter(x => x <= secs);
  const t1 = Date.now(); let it = 0;
  for (const m of marks) {
    while (Date.now() - t1 < m * 1000) { s.step(5); it += 5; }
    const te = Date.now(); const ex = s.exploitability();
    console.log(`  ${m}s iters ${it} exploit ${ex.toFixed(3)}% (BR took ${((Date.now() - te) / 1000).toFixed(1)}s) rss MB ${(process.memoryUsage().rss / 1e6).toFixed(0)}`);
  }
}
