// E019 cost probe: memory and speed of the multi-valued leaf vs today's depth-limited flop (v2), real ClubWPT line
// ranges, rake OFF (mvLeaf does not take rake yet). Decides nothing.
//   node cost.mjs est
//   node cost.mjs time <v2|mv> <acts> <flop> <secs>
import { createSolver, estimateSolve } from '../../../../js/postflop/solver.js';
import { parseCard } from '../../../../js/flop-lib.js';
import { lineRanges, solverRanges, LIVE_FLOP_SIZES } from '../../../../tools/solve9/lines8.js';
const LINES = { 'BTN-BB-SRP': 'f,f,f,f,f,r,f,c', 'SB-BB-LMP': 'f,f,f,f,f,f,c,c', 'CO-BB-SRP': 'f,f,f,f,r,f,f,c' };
const FLOPS = ['As7d2c', 'Kh9h4c', '7s6s3h'];
function input(spec, acts, flop) {
  const lr = lineRanges(acts.split(','));
  const board = [0, 2, 4].map(i => parseCard(flop.slice(i, i + 2)));
  return { board, pot: lr.pot, stack: lr.stack, ranges: solverRanges(lr, board), sizes: LIVE_FLOP_SIZES, maxMemoryBytes: 30e9, mvLeaf: spec === 'mv' };
}
const [cmd, ...a] = process.argv.slice(2);
if (cmd === 'est') {
  for (const [ln, acts] of Object.entries(LINES)) for (const f of FLOPS) {
    const e = ['v2', 'mv'].map(sp => estimateSolve(input(sp, acts, f)));
    console.log(JSON.stringify({ line: ln, flop: f, combos: e[0].combos, v2GB: +(e[0].memoryBytes / 1e9).toFixed(3), v2exploitExtraGB: +(e[0].exploitExtraBytes / 1e9).toFixed(3), mvGB: +(e[1].memoryBytes / 1e9).toFixed(3) }));
  }
} else if (cmd === 'time') {
  const [sp, acts, flop, secs] = a;
  const s = createSolver(input(sp, acts, flop));
  const t0 = Date.now(), trace = []; let it = 0, last = t0;
  while (Date.now() - t0 < +secs * 1000) {
    s.step(5); it += 5;
    if (Date.now() - last > 30e3) { last = Date.now(); trace.push([Math.round((last - t0) / 1000), it, +s.exploitability().toFixed(3)]); console.error(JSON.stringify(trace.at(-1))); }
  }
  const t1 = Date.now(); const ex = s.exploitability(); const exSecs = (Date.now() - t1) / 1000;
  console.log(JSON.stringify({ spec: sp, acts, flop, secs: (Date.now() - t0) / 1000, it, msPerPass: +((t1 - t0) / it).toFixed(1), exploit: +ex.toFixed(4), exploitSecs: exSecs, rssGB: +(process.memoryUsage().rss / 1e9).toFixed(2), trace }));
}
