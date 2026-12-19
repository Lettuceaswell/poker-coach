#!/usr/bin/env node
// Tops up W0 (the steady-regular copy with no mistakes) in data/winrate.json with fresh hands on new seeds
// (after the base run's), and pools them. Same sim as mimic.js base; the gauge bar does not move.
//   node tools/winrate/topup-w0.mjs [--hands 400000] [--workers 12]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : d; };
const N = arg('--hands', 400000), W = arg('--workers', 12), CHUNK = 5000;
const file = path.join(ROOT, 'data/winrate.json'), doc = JSON.parse(fs.readFileSync(file, 'utf8'));
const n0 = doc.hands, from0 = n0 + (doc.topup ? doc.topup.hands : 0);
let next = 0, sum = 0, sq = 0, n = 0;
await new Promise((res) => { let live = W;
  for (let w = 0; w < W; w++) {
    const wk = new Worker(path.join(ROOT, 'tools/winrate/mimic.js'), { workerData: { tool: 'mimic' } });
    const feed = () => { if (next >= N) { wk.postMessage({ done: true }); if (--live === 0) res(); return; }
      const c = Math.min(CHUNK, N - next); wk.postMessage({ arms: [{ p: {} }], from: from0 + next, count: c }); next += c; };
    wk.on('message', (r) => { sum += r.sum[0]; sq += r.sq[0]; n += r.n; feed(); }); feed(); } });
// base run summary back to sums (bb100 = 100*mean, ci95 = 1.96*100*sd/sqrt(n))
const m0 = doc.w0.bb100 / 100, sd0 = doc.w0.ci95 / 196 * Math.sqrt(n0);
const S = m0 * n0 + sum, Q = (sd0 ** 2) * (n0 - 1) + m0 * m0 * n0 + sq, NT = n0 + n;
const mean = S / NT, sd = Math.sqrt((Q - NT * mean * mean) / (NT - 1));
const r2 = (x) => Math.round(x * 100) / 100;
doc.topup = { hands: (doc.topup ? doc.topup.hands : 0) + n, seeds: `SEED0+${from0}..+${from0 + n - 1}`, before: { ...doc.w0 } };
doc.w0 = { bb100: r2(mean * 100), ci95: r2(196 * sd / Math.sqrt(NT)), hands: NT };
fs.writeFileSync(file, JSON.stringify(doc, null, 1) + '\n');
console.log('topup', n, 'hands; w0', JSON.stringify(doc.w0), 'was', JSON.stringify(doc.topup.before));
