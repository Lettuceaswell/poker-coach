// Test for the vs-this-table preflop file (VAL-ANS-001): tree ids, pool lock rows, decode, answer API.
//   node tools/run7-poolsolve-test.js [--data]     --data also checks data/preflop-8-pool.{bin,vis}(.gz) once merged
import fs from 'fs';
import zlib from 'zlib';
import { buildTree } from '../js/preflop-tree.js';
import { buildPoolTree } from '../js/preflop-pool.js';
import { buildLimpTree } from '../js/preflop-limp.js';
import { ARCH, ARCH_W, PERSONA_HASH, nodeSituations, lockTables } from './pool-lock.js';
import { CLUB_PERSONAS, CLUB_WEIGHTS } from '../js/bots.js';

let bad = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const t0 = Date.now();
const P = buildPoolTree(8), base = buildTree(8);
console.log(`pool tree: ${P.tree.nodes.length} nodes, base ${P.baseCount}, build ${Date.now() - t0} ms`);
ok(P.baseCount === base.nodes.length, 'baseCount equals buildTree(8) node count');
let idsOk = true;
for (let i = 0; i < base.nodes.length && idsOk; i++) {
  const a = base.nodes[i], b = P.tree.nodes[i];
  if (!!a.term !== !!b.term || a.p !== b.p) { idsOk = false; break; }
  if (!a.term) for (const x of a.acts) { const y = b.acts.find(z => z.t === x.t && z.to === x.to && z.next === x.next); if (!y) { idsOk = false; break; } }
}
ok(idsOk, 'every base node id keeps its player, act types, raise sizes and next ids in the pool tree');
ok(buildPoolTree(8).tree.nodes.length === buildLimpTree(8, 1).tree.nodes.length, 'buildPoolTree(8) = buildLimpTree(8, 1)');
ok(buildLimpTree().tree.n === 6 && buildLimpTree().tree.limps === 2, 'buildLimpTree defaults unchanged (6 seats, 2 limps)');

// lock rows
const S = nodeSituations(P), T = lockTables(S.keys);
let worst = 0, neg = 0;
for (const arch of T) for (const t of arch) for (let c = 0; c < 169; c++) {
  const s = t[c * 3] + t[c * 3 + 1] + t[c * 3 + 2];
  worst = Math.max(worst, Math.abs(s - 1));
  if (t[c * 3] < -1e-6 || t[c * 3 + 1] < -1e-6 || t[c * 3 + 2] < -1e-6) neg++;
}
ok(worst < 1e-5 && neg === 0, `lock rows sum to 1 (worst error ${worst.toExponential(1)}, negatives ${neg}) over ${S.keys.length} situations x ${ARCH.length + 1} types x 169 classes`);
ok(Math.abs(ARCH_W.reduce((a, b) => a + b, 0) - 1) < 1e-9 && ARCH.join() === Object.keys(CLUB_PERSONAS).join(), 'archetypes and weights come from js/bots.js');
console.log('persona-hash', PERSONA_HASH);
// closed form vs the real bot (js/bots.js decide) by Monte Carlo: CO first in, and CO facing a 2.5 BB open, every archetype
{
  const { decide } = await import('../js/bots.js');
  const { Game } = await import('../js/engine.js');
  let s = 5; const rng = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const g = new Game({ sb: 5, bb: 10, rng: Math.random, rake: { pct: 0.05, capBB: 8 } });
  for (let i = 0; i < 8; i++) g.addPlayer({ name: 'p' + i, stack: 1000, persona: 'reg', pool: 'clubwpt', isBot: true });
  const cardsOf = (cl) => { const x = Math.floor(cl / 13), y = cl % 13; return x === y ? [x * 4, x * 4 + 1] : x > y ? [x * 4, y * 4] : [y * 4, x * 4 + 1]; };
  const R = '23456789TJQKA', cls = (h) => { const a = R.indexOf(h[0]), b = R.indexOf(h[1]); return a === b ? a * 13 + a : h[2] === 's' ? Math.max(a, b) * 13 + Math.min(a, b) : Math.min(a, b) * 13 + Math.max(a, b); };
  let maxDev = 0, n = 0;
  for (const facing of [false, true]) for (const arch of ARCH) for (const hn of ['J8o', '85s', 'K5o', '44', 'A2o', 'Q9s', '72o']) {
    g.startHand();
    const lab = () => g.positions()[g.toAct];
    while (lab() !== 'UTG') g.act('fold');
    if (facing) { g.act('raise', 25); while (lab() !== 'CO') g.act('fold'); } else while (lab() !== 'CO') g.act('fold');
    const seat = g.toAct; g.players[seat].persona = arch; g.players[seat].cards = cardsOf(cls(hn));
    const cnt = [0, 0, 0], N = 6000;
    for (let i = 0; i < N; i++) { const d = decide(g, seat, rng); cnt[d.type === 'fold' ? 0 : d.type === 'raise' ? 2 : 1]++; }
    const k = S.keys.findIndex(q => q.unopened === !facing && q.bonus === 1 && q.has.every(Boolean) && (!facing || Math.abs(q.toCall - 2.5) < 1e-9));
    const row = T[ARCH.indexOf(arch)][k].slice(cls(hn) * 3, cls(hn) * 3 + 3);
    const dev = Math.max(...cnt.map((x, i) => Math.abs(x / N - row[i])));
    maxDev = Math.max(maxDev, dev); n++;
    if (dev > 0.02) console.log(`  dev ${hn} ${arch} ${facing ? 'facing' : 'first in'}: bot ${cnt.map(x => (100 * x / N).toFixed(1))} lock ${Array.from(row, x => (100 * x).toFixed(1))}`);
  }
  ok(maxDev < 0.03, `closed form matches the real bot within 3 points in ${n} cases (CO first in / facing a 2.5 BB open; max dev ${(100 * maxDev).toFixed(2)})`);
}

if (process.argv.includes('--data')) {
  const bin = zlib.gunzipSync(fs.readFileSync('data/preflop-8-pool.bin.gz')), vis = zlib.gunzipSync(fs.readFileSync('data/preflop-8-pool.vis.gz'));
  let size = 0; for (const nd of P.tree.nodes) if (!nd.term) size += 169 * nd.acts.length;
  ok(bin.length === size, `pool .bin.gz decodes to ${bin.length} bytes = tree size ${size}`);
  ok(vis.length === P.tree.nodes.length, `pool .vis.gz decodes to one byte per node (${vis.length})`);
  ok(Buffer.compare(bin, fs.readFileSync('data/preflop-8-pool.bin')) === 0, 'gz equals the raw bin');
  // spot check: every row of every 97th node sums to ~255
  let off = 0, bad2 = 0, checked = 0;
  for (const nd of P.tree.nodes) {
    if (nd.term) continue;
    const k = nd.acts.length;
    if (nd.id % 97 === 0) for (let c = 0; c < 169; c++) { let s = 0; for (let a = 0; a < k; a++) s += bin[off + c * k + a]; checked++; if (Math.abs(s - 255) > k) bad2++; }
    off += 169 * k;
  }
  ok(bad2 === 0, `sampled rows (${checked}) sum to 255 within the act count`);
}
console.log(bad ? `FAILED ${bad}` : 'ALL OK');
process.exit(bad ? 1 : 0);
