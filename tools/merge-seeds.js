// Merge solve.js seeds, visit-weighted (decision R7-D2).
//   node tools/merge-seeds.js --players N [--limps K] --out <prefix> <seedPrefix> [<seedPrefix> ...]
// Each seed is <prefix>.bin (uint8 rows, 169*acts bytes per non-terminal node, buildTree(N) order)
// and <prefix>.vis (1 byte/node = round(log2(visits+1)*4)).
// Per node: weight_s = 2^(vis_s/4) - 1; merged row = weighted average of the seeds' probabilities
// (byte/255), re-quantized like solve.js (round(p*255); exact ties go to even so averaging adds no upward bias), so rows sum to ~255 like a
// solve.js row and merging a seed with itself returns it byte-identical.
// Merged vis = round(log2(sum weights + 1)*4), capped 255. Nodes with vis < THIN are estimates.
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { buildTree } from '../js/preflop-tree.js';

export const THIN = 64;

// Math.round sends every exact .5 tie up, which biases averaged rows high; ties go to the even byte instead.
function roundHalfEven(x) {
  const f = Math.floor(x), d = x - f;
  if (Math.abs(d - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
  return Math.round(x);
}

export function layout(n, opts = {}) {
  const tree = buildTree(n, opts);
  const off = new Int32Array(tree.nodes.length).fill(-1);
  let size = 0;
  for (const nd of tree.nodes) if (!nd.term) { off[nd.id] = size; size += 169 * nd.acts.length; }
  return { tree, off, size, count: tree.nodes.length };
}

// seeds: [{bin: Uint8Array, vis: Uint8Array}] -> {bin, vis, thin}
export function mergeSeeds(lay, seeds) {
  const { tree, off, size, count } = lay;
  for (const [i, s] of seeds.entries()) {
    if (s.bin.length !== size) throw new Error(`seed ${i}: .bin length ${s.bin.length} != tree size ${size}`);
    if (s.vis.length !== count) throw new Error(`seed ${i}: .vis length ${s.vis.length} != node count ${count}`);
  }
  const bin = new Uint8Array(size), vis = new Uint8Array(count);
  let thin = 0;
  const w = new Float64Array(seeds.length);
  for (const nd of tree.nodes) {
    if (nd.term) continue;
    const k = nd.acts.length;
    let tw = 0;
    seeds.forEach((s, i) => { w[i] = Math.pow(2, s.vis[nd.id] / 4) - 1; tw += w[i]; });
    const flat = tw <= 0; // no seed visited this node: plain average
    const div = flat ? seeds.length : tw;
    for (let c = 0; c < 169; c++) {
      const base = off[nd.id] + c * k;
      for (let a = 0; a < k; a++) {
        let v = 0;
        seeds.forEach((s, i) => { v += (flat ? 1 : w[i]) * (s.bin[base + a] / 255); });
        bin[base + a] = roundHalfEven(v / div * 255);
      }
    }
    vis[nd.id] = Math.min(255, Math.round(Math.log2(tw + 1) * 4));
    if (vis[nd.id] < THIN) thin++;
  }
  return { bin, vis, thin };
}

// RFI % per position and BB defence % vs a BTN open, combo-weighted, read from rows with the tree.
export function stats(lay, bin, n) {
  const { tree, off } = lay;
  const names = tree.names;
  const combos = c => { const x = Math.floor(c / 13), y = c % 13; return x === y ? 6 : x > y ? 4 : 12; };
  const pct = (id, pred) => {
    const nd = tree.nodes[id], k = nd.acts.length;
    let num = 0, den = 0;
    for (let c = 0; c < 169; c++) {
      let p = 0;
      nd.acts.forEach((a, ai) => { if (pred(a)) p += bin[off[id] + c * k + ai] / 255; });
      num += p * combos(c); den += combos(c);
    }
    return 100 * num / den;
  };
  // walk: seats before `seat` fold; returns node id where `seat` acts
  const walkTo = (path) => {
    let id = 0;
    for (const t of path) {
      const nd = tree.nodes[id];
      const a = nd.acts.find(x => x.t === t);
      if (!a) return -1;
      id = a.next;
    }
    return id;
  };
  const out = {};
  for (const pos of names) {
    const i = names.indexOf(pos);
    if (pos === 'BB') continue;
    if (pos === 'SB') { const id = walkTo(Array(i).fill('f')); out['RFI ' + pos] = pct(id, a => a.t === 'r'); continue; }
    const id = walkTo(Array(i).fill('f'));
    out['RFI ' + pos] = pct(id, a => a.t === 'r');
  }
  const b = names.indexOf('BTN'), sb = names.indexOf('SB');
  if (b >= 0 && sb >= 0) {
    const path = Array(b).fill('f').concat(['r'], ['f']); // BTN opens, SB folds
    const id = walkTo(path);
    if (id >= 0) out['BB defend vs BTN'] = pct(id, a => a.t !== 'f');
  }
  return out;
}

const sha = b => crypto.createHash('sha256').update(b).digest('hex');

function main() {
  const argv = process.argv.slice(2);
  let n = 0, outp = null, limps = 0; const prefixes = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--players') n = +argv[++i];
    else if (argv[i] === '--out') outp = argv[++i];
    else if (argv[i] === '--limps') limps = +argv[++i];
    else prefixes.push(argv[i]);
  }
  if (!n || !outp || !prefixes.length) {
    console.error('usage: node tools/merge-seeds.js --players N [--limps K] --out <prefix> <seedPrefix> [...]');
    process.exit(2);
  }
  let lay;
  try { lay = layout(n, limps ? { limps } : {}); } catch (e) { console.error(`cannot build ${n}-player tree: ${e.message} (POSITIONS lacks ${n}?)`); process.exit(2); }
  try {
    const seeds = prefixes.map(p => ({ bin: new Uint8Array(fs.readFileSync(p + '.bin')), vis: new Uint8Array(fs.readFileSync(p + '.vis')) }));
    const m = mergeSeeds(lay, seeds);
    fs.writeFileSync(outp + '.bin', m.bin);
    fs.writeFileSync(outp + '.vis', m.vis);
    console.log(`merged ${seeds.length} seeds, ${n} players: ${lay.count} nodes, ${lay.size} entries`);
    console.log(`thin nodes (vis < ${THIN}): ${m.thin} of ${lay.count - lay.tree.nodes.filter(x => x.term).length} non-terminal`);
    console.log(`sha256 ${outp}.bin ${sha(m.bin)}`);
    console.log(`sha256 ${outp}.vis ${sha(m.vis)}`);
  } catch (e) { console.error('merge failed: ' + e.message); process.exit(1); }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
