// Gauge v21-native row N1: the native core's regrets and strategy sums are byte-equal to the JS solver's.
//   node tools/native/parity.mjs [--iters 30] [--threads 1,8] [--only name]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chen } from '../../js/cards.js';
import { comboCards, NUM_COMBOS } from '../../js/postflop/solver.js';
import { internals, exportTree, preorder, ACT } from './tree.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BIN = path.join(HERE, '.gen/solve');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const ITERS = +arg('iters', 30), THREADS = String(arg('threads', '1,8')).split(',').map(Number), ONLY = arg('only', null);
const C = s => s.match(/../g).map(t => '23456789TJQKA'.indexOf(t[0]) * 4 + 'shdc'.indexOf(t[1]));
let seed = 987654321;
const rng = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
function topRange(frac) { // suit-symmetric: whole Chen classes
  const sc = [];
  for (let i = 0; i < NUM_COMBOS; i++) { const [a, b] = comboCards(i); sc.push([chen([a, b]) + ((a >> 2) + (b >> 2)) / 100, i]); }
  sc.sort((x, y) => y[0] - x[0]);
  const cut = sc[Math.min(Math.round(frac * NUM_COMBOS), NUM_COMBOS - 1)][0];
  const w = new Float32Array(NUM_COMBOS);
  for (const [s, i] of sc) if (s >= cut) w[i] = 1;
  return w;
}
function randomRange(density) {
  const w = new Float32Array(NUM_COMBOS);
  for (let i = 0; i < NUM_COMBOS; i++) if (rng() < density) w[i] = 0.2 + 0.8 * rng();
  return w;
}
const RAKE = { pct: 0.05, capBB: 6, chipBB: 0.1 };
const LITE = { 5: { bet: [0.66], raise: [], allin: false, maxBets: 1 } };
const BASE = { bet: [0.66], raise: [3], allin: true, maxBets: 3, allinThreshold: 0.67 };
const MENU = [0.33, 0.66, 1.25];
export const SPOTS = [
  { name: 'river, random ranges', board: C('Kh9h4c7s2d'), pot: 10, stack: 40, ranges: [randomRange(0.4), randomRange(0.4)] },
  { name: 'river, rake', board: C('AsKd7c7h3s'), pot: 6, stack: 97, ranges: [randomRange(0.3), randomRange(0.5)], rake: RAKE },
  { name: 'river, facing a bet', board: C('QsJh5d5c2h'), pot: 12, stack: 60, ranges: [randomRange(0.3), randomRange(0.3)], start: { bets: [8, 0], toAct: 1 }, rake: RAKE },
  { name: 'turn, random ranges', board: C('Kh9h4c7s'), pot: 8, stack: 30, ranges: [randomRange(0.15), randomRange(0.15)] },
  { name: 'turn, suit-symmetric, rake', board: C('Ah8h3d3c'), pot: 6.5, stack: 97, ranges: [topRange(0.12), topRange(0.2)], rake: RAKE },
  { name: 'turn, short stack (all-in runouts)', board: C('Td9d4s2c'), pot: 20, stack: 12, ranges: [topRange(0.15), randomRange(0.2)], rake: RAKE },
  { name: 'flop, exact depth-limited leaves, rake', board: C('As7d2c'), pot: 6.5, stack: 97, ranges: [topRange(0.15), topRange(0.25)], rake: RAKE, leafSamples: 0, sizes: BASE },
  { name: 'flop, exact depth-limited leaves, IP menu', board: C('7s6s3h'), pot: 5.5, stack: 97.5, ranges: [randomRange(0.1), randomRange(0.1)], leafSamples: 0, sizes: { ...BASE, betBy: [[0.66], MENU], betByBoards: [3] } },
  { name: 'flop, full depth, lite river, rake', board: C('Kh9h4c'), pot: 6.5, stack: 97, ranges: [topRange(0.05), topRange(0.08)], rake: RAKE, depthLimited: false, sizes: { ...BASE, byBoard: LITE } },
  { name: 'flop, full depth, lite river, both menus, limped pot', board: C('8s8d3c'), pot: 2, stack: 99, ranges: [topRange(0.025), topRange(0.03)], rake: RAKE, depthLimited: false, sizes: { ...BASE, betBy: [MENU, MENU], betByBoards: [3], byBoard: LITE } },
  { name: 'flop, short stack (flop all-in runouts), symmetric', board: C('Jc7c2c'), pot: 20, stack: 14, ranges: [topRange(0.05), topRange(0.06)], rake: RAKE, depthLimited: false, sizes: { ...BASE, byBoard: LITE } },
  { name: 'flop, full depth, random ranges, no rake', board: C('Qd8s4h'), pot: 6, stack: 40, ranges: [randomRange(0.04), randomRange(0.04)], depthLimited: false, sizes: { ...BASE, byBoard: LITE } },
];

const same = (a, b) => a === b || (Number.isNaN(a) && Number.isNaN(b));
async function main() {
  if (!fs.existsSync(BIN)) throw new Error('build first: tools/native/build.sh');
  const I = await internals();
  const tmp = fs.mkdtempSync(path.join('/var/tmp', 'native-parity-') /* on disk: /tmp is RAM here, and a full one cuts a dump short */);
  let fails = 0, rows = 0;
  for (const spot of SPOTS) {
    if (ONLY && !spot.name.includes(ONLY)) continue;
    const { name, ...input } = spot;
    input.maxMemoryBytes = 8e9;
    // JS reference
    const ctx = I.setup(input, false); I.allocate(ctx);
    const api = I.makeApi(ctx);
    api.step(ITERS);
    const ex = api.exploitability(), evs = api.evs();
    const acts = preorder(ctx.root).filter(n => n.t === ACT);
    let floats = 0; for (const n of acts) floats += n.reg.length + n.sum.length;
    const ref = new Float32Array(floats); let o = 0;
    for (const n of acts) { ref.set(n.reg, o); o += n.reg.length; ref.set(n.sum, o); o += n.sum.length; }
    const refB = Buffer.from(ref.buffer);
    // native
    const tree = path.join(tmp, 'tree.bin'), dump = path.join(tmp, 'dump.bin');
    const { stats } = await exportTree(input, tree, { maxIters: ITERS });
    for (const T of THREADS) {
      const out = JSON.parse(execFileSync(BIN, [tree, '--threads', String(T), '--iters', String(ITERS), '--check', '0', '--dump', dump], { stdio: ['ignore', 'pipe', 'ignore'] }).toString());
      const got = fs.readFileSync(dump);
      let diff = -1;
      if (got.length !== refB.length) diff = -2; else if (!got.equals(refB)) { for (let i = 0; i < got.length; i += 4) if (got.readUInt32LE(i) !== refB.readUInt32LE(i)) { diff = i / 4; break; } }
      const okF = diff === -1, okE = same(out.exploit, ex), okV = same(out.evs[0], evs[0]) && same(out.evs[1], evs[1]);
      const ok = okF && okE && okV; rows++; if (!ok) fails++;
      console.log(`${ok ? '  ok  ' : '  FAIL'} ${name} | ${T} thread${T > 1 ? 's' : ''} | ${floats} floats ${okF ? 'byte-equal' : diff === -2 ? `length ${got.length / 4} vs ${floats}` : `first diff at float ${diff} (${got.readFloatLE(diff * 4)} vs ${ref[diff]})`} | exploit ${okE ? 'equal' : out.exploit + ' vs ' + ex} (${ex.toFixed(3)}%) | evs ${okV ? 'equal' : out.evs + ' vs ' + evs} | nodes ${stats.nodes}`);
    }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(fails ? `\n${fails} of ${rows} rows FAIL` : `\nN1 holds: ${rows} of ${rows} rows byte-equal`);
  process.exit(fails ? 1 : 0);
}
if (process.argv[1] && process.argv[1].endsWith('parity.mjs')) main();
