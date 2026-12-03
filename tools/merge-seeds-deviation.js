// node tools/merge-seeds-deviation.js --players 6 <ref prefix or .bin> <label=prefix> ...
// RFI% per position and BB defence% vs BTN for each file, and mean abs diff vs the reference.
import fs from 'fs';
import { layout, stats } from './merge-seeds.js';
const a = process.argv.slice(2); const n = +a[a.indexOf('--players') + 1];
const rest = a.filter((x, i) => x !== '--players' && a[i - 1] !== '--players');
const lay = layout(n);
const rd = p => new Uint8Array(fs.readFileSync(p.endsWith('.bin') ? p : p + '.bin'));
const ref = stats(lay, rd(rest[0]), n); const keys = Object.keys(ref);
console.log('| file | ' + keys.join(' | ') + ' | mean abs dev |'); console.log('|' + '---|'.repeat(keys.length + 2));
console.log('| reference | ' + keys.map(k => ref[k].toFixed(1)).join(' | ') + ' | - |');
for (const x of rest.slice(1)) {
  const [l, p] = x.split('='); const s = stats(lay, rd(p), n);
  const dev = keys.reduce((t, k) => t + Math.abs(s[k] - ref[k]), 0) / keys.length;
  console.log(`| ${l} | ` + keys.map(k => s[k].toFixed(1)).join(' | ') + ` | ${dev.toFixed(3)} |`);
}
