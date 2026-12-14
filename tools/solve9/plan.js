// Build tools/solve9/plan.json: the job order for the night.
//   node tools/solve9/plan.js --freq tools/solve9/line-freq.json --lines 30 [--seed 9]
//   rake-night (2026-12-14): --freq tools/solve9/line-freq-v2.json --base <old plan.json> --lines 60 --keep 14000
//   keeps every line of the old plan, then adds the most frequent other lines (limp lines included) up to 60;
//   every line's share comes from the --freq file.
// Lines: the most frequent on-tree heads-up flop lines for the hero at a ClubWPT table (tools/solve9/line-freq.js).
// Flops: all 1755 canonical flops (js/flop-lib.js canonicalFlop), weight = raw flops each stands for.
// Order: a weighted random order over (line, flop) with weight = line share x flop weight (Efraimidis-Spirakis
// keys u^(1/w)), so any prefix of the plan is a representative sample that favours what occurs most.
import fs from 'node:fs';
import { canonicalFlop, cardStr } from '../../js/flop-lib.js';
import { lineRanges, lineName } from './lines8.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const freq = JSON.parse(fs.readFileSync(arg('freq', 'tools/solve9/line-freq.json'), 'utf8'));
const NL = +arg('lines', 30);
let seed = +arg('seed', 9) >>> 0;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) + 0.5) / 4294967296;

export function canonicalFlops() {
  const m = new Map();
  for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) for (let c = b + 1; c < 52; c++) {
    const k = canonicalFlop([a, b, c]).key; m.set(k, (m.get(k) || 0) + 1);
  }
  return m;
}
const flops = canonicalFlops();
const rowsOn = freq.rows.filter(r => r.acts !== 'off-tree');
const baseActs = arg('base', null) ? JSON.parse(fs.readFileSync(arg('base'), 'utf8')).lines.map(l => l.acts) : [];
for (const a of baseActs) if (!rowsOn.some(r => r.acts === a)) throw new Error('base line missing from --freq: ' + a);
const picked = [...rowsOn.filter(r => baseActs.includes(r.acts)), ...rowsOn.filter(r => !baseActs.includes(r.acts))].slice(0, Math.max(NL, baseActs.length));
const lines = picked.map(r => {
  const lr = lineRanges(r.acts.split(','));
  return { line: lineName(r.acts.split(',')), acts: r.acts, share: r.share, n: r.n, pot: lr.pot, stack: lr.stack, oop: lr.oop, ip: lr.ip };
});
if (new Set(lines.map(l => l.line)).size !== lines.length) throw new Error('line names collide');
const jobs = [];
for (const L of lines) for (const [flop, w] of flops) jobs.push({ line: L.line, acts: L.acts, flop, w, key: Math.log(rnd()) / (L.share * w) });
jobs.sort((x, y) => y.key - x.key);
const out = { v: 1, made: new Date().toISOString(), freqHands: freq.hands, freqSeed: freq.seed, heroFlops: freq.heroFlops, offTreeShare: +(freq.offTree / freq.heroFlops).toFixed(4),
  canonicalFlops: flops.size, lines, totalJobs: jobs.length, jobs: jobs.slice(0, +arg("keep", 8000)).map(({ line, acts, flop, w }) => ({ line, acts, flop, w })) };
fs.writeFileSync(arg('out', 'tools/solve9/plan.json'), JSON.stringify(out));
console.log(`${lines.length} lines (share ${(100 * lines.reduce((s, l) => s + l.share, 0)).toFixed(1)}% of hero heads-up flops), ${flops.size} flops, ${jobs.length} jobs`);
const first = jobs.slice(0, 2400), per = {};
for (const j of first) per[j.line] = (per[j.line] || 0) + 1;
console.log('first 2400 jobs per line:', JSON.stringify(per));
