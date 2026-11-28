// Desktop bench: same spots as bench.html through the shipped worker handler in Node.
// Usage: taskset -c 6-7 node bench/run.js [--no-write]   Appends one JSON line to bench/history.jsonl.
import fs from 'node:fs';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { createWorkerHandler } from '../js/postflop/worker.js';
import { solverBackend } from '../js/postflop/solver.js';
import { SPOTS, inputOf } from './spots.js';
const sh = c => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return ''; } };
const median = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];

function solveOnce(spot) {
  return new Promise((res, rej) => {
    const t0 = performance.now();
    const h = createWorkerHandler(m => { if (m.error) rej(new Error(m.error)); else if (m.done) res({ ms: performance.now() - t0, iter: m.iter, exploit: m.exploit, reason: m.reason }); });
    h({ cmd: 'solve', id: 1, input: inputOf(spot), hands: [], path: [] });
  });
}
const out = { sha: sh('git rev-parse --short HEAD'), dirty: !!sh('git status --porcelain js/postflop'), date: new Date().toISOString(), node: process.version,
  cpu: os.cpus()[0].model, affinity: sh(`taskset -pc ${process.pid}`).split(': ').pop(), load: os.loadavg().map(x => +x.toFixed(2)), spots: {} };
for (const spot of SPOTS) {
  const runs = [];
  for (let r = 0; r < 4; r++) { const x = await solveOnce(spot); if (r) runs.push(x); }
  const last = runs[runs.length - 1];
  out.spots[spot.key] = { ms: Math.round(median(runs.map(x => x.ms))), all: runs.map(x => Math.round(x.ms)), iters: last.iter, exploit: last.exploit, path: solverBackend() };
  console.error(spot.key, JSON.stringify(out.spots[spot.key]));
}
out.loadEnd = os.loadavg().map(x => +x.toFixed(2));
console.log(JSON.stringify(out));
if (!process.argv.includes('--no-write')) fs.appendFileSync(new URL('./history.jsonl', import.meta.url), JSON.stringify(out) + '\n');
