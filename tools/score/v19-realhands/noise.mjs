// Why does the stored grade differ from the deep one? Price each rebuilt spot 6 times exactly as the phone does (one seed, default
// budget), against the deep answer from audit.mjs.   node .../noise.mjs run <outDir>  |  report <outDir>
import fs from 'fs'; import { fork } from 'child_process';
import { loadHands, rebuild } from './rebuild.mjs';
import * as BR from '../../../js/postflop/poolbr.js';
const [, , cmd, dir] = process.argv, N = 6;
const jobs = () => loadHands().flatMap(h => rebuild(h).spots.filter(s => s.ok)).map((s, i) => ({ ...s, i })).filter(s => s.d.br);
if (cmd === 'worker') {
  const J = jobs();
  process.on('message', (k) => { if (k < 0) process.exit(0); const s = J[k], runs = [];
    for (let q = 0; q < N; q++) { const t = Date.now(), x = BR.brAnswer(s.spot, { pool: 'clubwpt', seed: 77 + 7919 * q }); runs.push({ ms: Date.now() - t, pick: x.pick, opts: x.options.map(o => ({ k: o.key, bb: +o.bb.toFixed(3), lo: +o.lo.toFixed(3), hi: +o.hi.toFixed(3) })) }); }
    process.send({ i: s.i, runs, post: BR.posteriorSummary(s.spot, { pool: 'clubwpt' }) }); });
  process.send({ ready: 1 });
} else if (cmd === 'run') {
  const n = jobs().length, f = dir + '/noise.jsonl'; fs.rmSync(f, { force: true }); let next = 0;
  for (let k = 0; k < 14; k++) { const w = fork(process.argv[1], ['worker']); w.on('message', (m) => { if (!m.ready) fs.appendFileSync(f, JSON.stringify(m) + '\n'); w.send(next < n ? next++ : -1); }); }
}
