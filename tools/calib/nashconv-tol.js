// Fix the NashConv gate tolerance from the seed-to-seed spread of >=3 table-free HU baseline solves.
//   node tools/calib/nashconv-tol.js [--minutes 2] [--seeds 101,202,303] [--out data/calib/nashconv-tol.json]
// Run it BEFORE looking at any candidate. apply.js refuses to gate without this file and with different minutes.
// tolRel = (max - min) / mean of the final NashConv values; the gate is cand <= base * (1 + tolRel).
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : d; };
const minutes = +opt('minutes', 2), seeds = opt('seeds', '101,202,303').split(',').map(Number);
const out = path.resolve(root, opt('out', 'data/calib/nashconv-tol.json'));
if (seeds.length < 3) throw new Error('need >= 3 seeds');
export function huNashConv(minutes, seed, table) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nc-'));
  const env = { ...process.env, SOLVE_OUT: dir, ...(table ? { SOLVE_TABLE: table } : {}) };
  const r = spawnSync('node', ['tools/solve.js', '2', String(minutes), String(seed)], { cwd: root, env, encoding: 'utf8', maxBuffer: 1 << 26 });
  const lines = r.stdout.split('\n').filter(l => /nashconv/.test(l));
  const l = lines.pop();
  fs.rmSync(dir, { recursive: true, force: true });
  if (!l) throw new Error('no nashconv line: ' + r.stdout.slice(-300) + r.stderr.slice(-300));
  return { nashconvMbb: +l.match(/nashconv (-?[\d.]+) mbb/)[1], oldMbb: +l.match(/exploitability (-?[\d.]+) mbb/)[1], iterations: +l.match(/ it (\d+)/)[1] };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const runs = seeds.map(s => ({ seed: s, ...huNashConv(minutes, s, null) }));
  const v = runs.map(r => r.nashconvMbb), mean = v.reduce((a, b) => a + b, 0) / v.length;
  const rec = { minutes, runs, mean: +mean.toFixed(3), tolRel: +((Math.max(...v) - Math.min(...v)) / mean).toFixed(4), at: new Date().toISOString() };
  fs.writeFileSync(out, JSON.stringify(rec, null, 1) + '\n');
  console.log(JSON.stringify(rec));
}
