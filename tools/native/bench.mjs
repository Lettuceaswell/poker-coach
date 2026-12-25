// Gauge v21-native speed rows: one real ClubWPT spot, exported and solved by the native core.
//   node tools/native/bench.mjs <spec> <line> <flop> [--threads 14] [--target 0.5] [--secs 3600] [--check 10] [--iters 2000] [--keep]
// spec: a name from research/optimal/experiments/resolve-cost/probe.mjs SPECS (lite, liteIPmenu, liteBothMenu, ...).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseCard } from '../../js/flop-lib.js';
import { lineRanges, solverRanges } from '../solve9/lines8.js';
import { RAKE } from '../solve9/run.js';
import { SPECS } from '../../research/optimal/experiments/resolve-cost/probe.mjs';
import { exportTree } from './tree.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const LINES = { 'BTN-BB-SRP': 'f,f,f,f,f,r,f,c', 'SB-BB-LMP': 'f,f,f,f,f,f,c,c', 'CO-BB-SRP': 'f,f,f,f,r,f,f,c' };
export function spotInput(spec, line, flop) {
  const lr = lineRanges((LINES[line] || line).split(','));
  const board = [0, 2, 4].map(i => parseCard(flop.slice(i, i + 2)));
  return { board, pot: lr.pot, stack: lr.stack, ranges: solverRanges(lr, board), rake: RAKE, ...SPECS[spec] };
}
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
if (process.argv[1] && process.argv[1].endsWith('bench.mjs')) {
  const [spec, line, flop] = process.argv.slice(2);
  const iters = +arg('iters', 2000);
  const dir = arg('dir', os.tmpdir());
  const tree = path.join(dir, `native-${process.pid}.bin`);
  const t0 = Date.now();
  const { stats } = await exportTree(spotInput(spec, line, flop), tree, { maxIters: iters });
  const exportSecs = (Date.now() - t0) / 1000;
  console.error(JSON.stringify({ spec, line, flop, exportSecs, ...stats, load: os.loadavg()[0].toFixed(1) }));
  const r = spawnSync(path.join(HERE, '.gen/solve'), [tree, '--threads', arg('threads', '14'), '--iters', String(iters), '--check', arg('check', '10'), '--target', arg('target', '0.5'), '--secs', arg('secs', '3600')], { stdio: ['ignore', 'pipe', 'inherit'] });
  if (!process.argv.includes('--keep')) fs.rmSync(tree, { force: true });
  console.log(JSON.stringify({ spec, line, flop, exportSecs, exportRssGB: +(process.memoryUsage().rss / 1e9).toFixed(2), loadAfter: +os.loadavg()[0].toFixed(1), ...JSON.parse(r.stdout.toString()) }));
}
