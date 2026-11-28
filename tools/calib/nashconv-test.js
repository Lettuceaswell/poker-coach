// NashConv test: on a small heads-up solve NashConv >= 0 (within 1e-9) and does not increase over 3 checkpoints.
//   node tools/calib/nashconv-test.js     (~50 s, one core)
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nc-test-'));
const r = spawnSync('node', ['tools/solve.js', '2', '0.8', '5'], { cwd: root, env: { ...process.env, SOLVE_OUT: dir }, encoding: 'utf8', maxBuffer: 1 << 26 });
fs.rmSync(dir, { recursive: true, force: true });
const pts = r.stdout.split('\n').filter(l => /nashconv/.test(l)).map(l => ({ it: +l.match(/ it (\d+)/)[1], nc: +l.match(/nashconv (-?[\d.]+) mbb/)[1] / 1000, old: +l.match(/exploitability (-?[\d.]+) mbb/)[1] / 1000 }));
let bad = 0;
const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) bad++; };
check(r.status === 0, 'solve exit 0');
// the log is rounded to 0.01 mbb; use the first 3 distinct-iteration checkpoints
const cps = pts.filter((p, i) => i === 0 || p.it !== pts[i - 1].it).slice(0, 3);
check(cps.length >= 3, `>=3 checkpoints (${cps.length})`);
for (const p of cps) console.log(`  it ${p.it}  nashconv ${(p.nc * 1000).toFixed(2)} mbb  old gauge ${(p.old * 1000).toFixed(1)} mbb`);
check(pts.every(p => p.nc >= -1e-9), 'NashConv >= 0 at every checkpoint (within 1e-9)');
check(pts.some(p => p.old < 0), 'old halved-BR gauge is negative on the same solve (the bug this replaces)');
check(cps.every((p, i) => i === 0 || p.nc <= cps[i - 1].nc + 5e-6), 'NashConv does not increase over checkpoints (5e-3 mbb rounding slack)');
check(cps.length >= 3 && cps[2].nc < cps[0].nc, 'NashConv at checkpoint 3 < checkpoint 1');
process.exit(bad ? 1 : 0);
