// Cost probe for the library re-solve spec (D7 river betting + D8 flop sizes): memory and per-iteration speed,
// real ClubWPT line ranges, rake on. Decides nothing; sizes the next solve night.
//   node probe.mjs est            (estimates only, every spec x line x flop)
//   node probe.mjs time <spec> <acts> <flop> <secs>   (one timed solve, prints exploitability trace)
import { createSolver, estimateSolve } from '../../../../js/postflop/solver.js';
import { parseCard } from '../../../../js/flop-lib.js';
import { lineRanges, solverRanges, LIVE_FLOP_SIZES } from '../../../../tools/solve9/lines8.js';
import { RAKE } from '../../../../tools/solve9/run.js';
const MENU = [0.33, 0.66, 1.25];
export const SPECS = {
  v2: { depthLimited: true, sizes: LIVE_FLOP_SIZES },
  full: { depthLimited: false, sizes: LIVE_FLOP_SIZES },
  fullIPmenu: { depthLimited: false, sizes: { ...LIVE_FLOP_SIZES, betBy: [[0.66], MENU], betByBoards: [3] } },
  fullBothMenu: { depthLimited: false, sizes: { ...LIVE_FLOP_SIZES, betBy: [MENU, MENU], betByBoards: [3] } },
  lite: { depthLimited: false, sizes: { ...LIVE_FLOP_SIZES, byBoard: { 5: { bet: [0.66], raise: [], allin: false, maxBets: 1 } } } },
  liteAllin: { depthLimited: false, sizes: { ...LIVE_FLOP_SIZES, byBoard: { 5: { bet: [0.66], raise: [], allin: true, maxBets: 1 } } } },
  liteRaise: { depthLimited: false, sizes: { ...LIVE_FLOP_SIZES, byBoard: { 5: { bet: [0.66], raise: [3], allin: false, maxBets: 2 } } } },
  liteIPmenu: { depthLimited: false, sizes: { ...LIVE_FLOP_SIZES, betBy: [[0.66], MENU], betByBoards: [3], byBoard: { 5: { bet: [0.66], raise: [], allin: false, maxBets: 1 } } } },
  liteBothMenu: { depthLimited: false, sizes: { ...LIVE_FLOP_SIZES, betBy: [MENU, MENU], betByBoards: [3], byBoard: { 5: { bet: [0.66], raise: [], allin: false, maxBets: 1 } } } },
  liteIPmenuS8: { depthLimited: false, sampleChance: 8, sizes: { ...LIVE_FLOP_SIZES, betBy: [[0.66], MENU], betByBoards: [3], byBoard: { 5: { bet: [0.66], raise: [], allin: false, maxBets: 1 } } } },
  dlIPmenu: { depthLimited: true, sizes: { ...LIVE_FLOP_SIZES, betBy: [[0.66], MENU], betByBoards: [3] } },
};
const LINES = { 'BTN-BB-SRP': 'f,f,f,f,f,r,f,c', 'SB-BB-LMP': 'f,f,f,f,f,f,c,c', 'CO-BB-SRP': 'f,f,f,f,r,f,f,c' };
const FLOPS = ['As7d2c', 'Kh9h4c', '7s6s3h'];
function input(spec, acts, flop) {
  const lr = lineRanges(acts.split(','));
  const board = [0, 2, 4].map(i => parseCard(flop.slice(i, i + 2)));
  return { board, pot: lr.pot, stack: lr.stack, ranges: solverRanges(lr, board), rake: RAKE, maxMemoryBytes: 30e9, ...SPECS[spec] };
}
const [cmd, ...a] = process.argv[1].endsWith("probe.mjs") ? process.argv.slice(2) : [];
if (cmd === 'est') {
  for (const [ln, acts] of Object.entries(LINES)) for (const f of FLOPS) for (const sp of Object.keys(SPECS)) {
    const e = estimateSolve(input(sp, acts, f));
    console.log(JSON.stringify({ line: ln, flop: f, spec: sp, GB: +(e.memoryBytes / 1e9).toFixed(2), combos: e.combos, nodes: e.nodes ?? e.decisionNodes }));
  }
} else if (cmd === 'time') {
  const [sp, acts, flop, secs] = a;
  const s = createSolver(input(sp, acts, flop));
  const t0 = Date.now(), trace = []; let it = 0, last = t0;
  while (Date.now() - t0 < +secs * 1000) {
    s.step(5); it += 5;
    if (Date.now() - last > 60e3) { last = Date.now(); trace.push([Math.round((last - t0) / 1000), it, +s.exploitability().toFixed(3)]); console.error(JSON.stringify(trace.at(-1))); if (trace.at(-1)[2] <= 0.5) break; } /* stops at the v3 accept bar (D4) */
  }
  console.log(JSON.stringify({ spec: sp, acts, flop, secs: (Date.now() - t0) / 1000, it, exploit: +s.exploitability().toFixed(4), rssGB: +(process.memoryUsage().rss / 1e9).toFixed(2), trace }));
}
