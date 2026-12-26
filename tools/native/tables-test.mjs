// The library-file tables a native solve returns equal the JS solver's after the same passes (same bytes in the file).
//   node tools/native/tables-test.mjs
import { createSolver } from '../../js/postflop/solver.js';
import { SPOTS } from './parity.mjs';
import { maxGainPct } from '../../js/postflop/gain.js';
import { solveNative } from './solve.mjs';
import { storeNodes } from './night.mjs';
let fails = 0;
for (const want of ['flop, full depth, lite river, rake', 'flop, short stack (flop all-in runouts), symmetric', 'flop, exact depth-limited leaves, IP menu']) {
  const { name, ...input } = SPOTS.find(s => s.name === want);
  const js = createSolver({ ...input, maxMemoryBytes: 8e9 }); js.step(30);
  const a = JSON.stringify(storeNodes(js)), exJs = js.exploitability(), ncJs = js.nashConv(), gJs = maxGainPct(js);
  const nat = await solveNative(input, { threads: 8, maxIters: 30, check: 0, target: -1 });
  const b = JSON.stringify(storeNodes(nat));
  const ok = a === b && nat.exploit === exJs && Math.abs(nat.nashConv - ncJs) < 1e-12 && Math.abs(nat.maxGain - gJs) < 1e-12 && nat.iterations === 30;
  if (!ok) fails++;
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${name}: ${JSON.parse(a).length} stored nodes, ${a.length} bytes ${a === b ? 'equal' : 'DIFFER'}; exploit ${nat.exploit === exJs ? 'equal' : nat.exploit + ' vs ' + exJs}; NashConv ${nat.nashConv.toFixed(6)} vs ${ncJs.toFixed(6)}`);
}
process.exit(fails ? 1 : 0);
