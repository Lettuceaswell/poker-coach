// Measure what each hand really wins after the flop, per heads-up preflop line. Appends one JSON line per (spot, flop): resumable.
//   node tools/pfreal/measure.mjs --bin data/preflop-8.bin --out DIR --spots 24 --flops 60 --ms 40000 --target 0.8 --workers 14 [--keys a,b] [--full]
import fs from 'fs'; import { Worker } from 'worker_threads'; import { loadBin, endings } from './lines.mjs'; import { sampleFlops } from '../calib/lib.js';
const opt = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const out = opt('out'), nF = +opt('flops', 60), W = +opt('workers', 14); fs.mkdirSync(out, { recursive: true });
const E = endings(loadBin(8, opt('bin', 'data/preflop-8.bin'))).list.filter(e => e.stack > 0), keys = opt('keys', '');
const spots = keys ? E.filter(e => keys.split(',').includes(e.key)) : E.filter((e, i) => i < +opt('spots', 24) || opt('add', '').split(',').includes(e.key));
fs.writeFileSync(`${out}/spots.json`, JSON.stringify(spots.map(e => ({ ...e, ranges: { oop: Array.from(e.ranges.oop), ip: Array.from(e.ranges.ip) } }))));
const f = `${out}/flops.jsonl`, done = new Set(fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => { const d = JSON.parse(l); return d.key + ':' + d.board; }) : []);
// fixed shuffle, so a run stopped early still holds an even mix of flops
const flops = sampleFlops(nF, +opt('offset', .5)); { let s = 9; for (let i = flops.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; const j = s % (i + 1); [flops[i], flops[j]] = [flops[j], flops[i]]; } }
const tasks = []; flops.forEach((b, fi) => spots.forEach(e => { if (!done.has(e.key + ':' + b)) tasks.push({ id: tasks.length, key: e.key, board: b, pot: e.pot, stack: e.stack, oop: Array.from(e.ranges.oop), ip: Array.from(e.ranges.ip), ms: +opt('ms', 40000), target: +opt('target', 0.8), floor: +opt('floor', 0.002), floorAll: !process.argv.includes('--nofloor') && (e.oop === 'SB' && e.ip === 'BB' || e.key === 'BTN|BB|1'), full: process.argv.includes('--full'), nofloor: process.argv.includes('--nofloor'), maxBets: +opt('maxbets', 0) }); }));
console.log(new Date().toISOString(), 'tasks', tasks.length, 'done before', done.size); let nx = 0, k = 0; const t0 = Date.now();
await Promise.all(Array.from({ length: Math.min(W, tasks.length) }, () => new Promise(res => { const w = new Worker(new URL('./worker.mjs', import.meta.url)); const feed = () => { if (nx >= tasks.length) { w.terminate(); res(); } else w.postMessage(tasks[nx++]); };
  w.on('message', r => { k++; if (r.error) console.log('ERR', r.key, r.error.slice(0, 300)); else fs.appendFileSync(f, JSON.stringify(r) + '\n'); if (k % 50 === 0 || k === tasks.length || tasks.length < 30) console.log(`${k}/${tasks.length} ${((Date.now() - t0) / 60000).toFixed(1)}m last ${r.key} it ${r.iters} ex ${r.ex?.toFixed(2)} ${r.ms}ms`); feed(); }); feed(); })));
console.log('done', ((Date.now() - t0) / 60000).toFixed(1), 'min');
