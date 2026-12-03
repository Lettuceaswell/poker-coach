// Gzips solver output for the app: data/preflop-<n>.{bin,vis} -> .gz
import fs from 'fs'; import zlib from 'zlib';
// usage: node tools/pack.js [3,4,5,6] | 7,8 | 8-pool  (default 3,4,5,6; '<n>-pool' packs data/preflop-<n>-pool.*)
const PLAYERS = (process.argv[2] ? process.argv[2].split(',') : [3, 4, 5, 6]).map(x => (/^\d+$/.test(x) ? +x : x));
for (const n of PLAYERS) for (const ext of ['bin', 'vis']) {
  const f = `data/preflop-${n}.${ext}`;
  if (!fs.existsSync(f)) { console.log('missing', f); continue; }
  const gz = zlib.gzipSync(fs.readFileSync(f), { level: 9 });
  fs.writeFileSync(f + '.gz', gz);
  console.log(f, fs.statSync(f).size, '->', gz.length);
}
// 6-max open-limp extension (tools/solve-limp.js merge): only in the default run
for (const f of process.argv[2] ? [] : ['data/preflop-6-limp.bin']) {
  if (!fs.existsSync(f)) continue;
  const gz = zlib.gzipSync(fs.readFileSync(f), { level: 9 });
  fs.writeFileSync(f + '.gz', gz);
  console.log(f, fs.statSync(f).size, '->', gz.length);
}
