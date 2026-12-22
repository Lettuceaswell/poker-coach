// Flat binary of the 8-seat tree + a value table for tools/pfreal/solve.c.  node tools/pfreal/export.mjs <table.json|flat> <out.bin> [pool <balanced base.bin>]
import fs from 'fs'; import { buildTree, POSITIONS, postflopRank, STACK } from '../../js/preflop-tree.js'; import { PLAY } from './fit.mjs';
const pool = process.argv[4] === 'pool', N = 8, L = pool ? (await import('../../js/preflop-pool.js')).buildPoolTree(N) : null, tree = pool ? L.tree : buildTree(N), T = process.argv[2] === 'flat' ? null : JSON.parse(fs.readFileSync(process.argv[2])), nm = POSITIONS[N], tabs = [], tid = new Map();
const tab = (name, t) => { if (!tid.has(name)) { tid.set(name, tabs.length); tabs.push(t); } return tid.get(name); };
const out = []; let off = 0; const use = {};
const I = [], D = []; // per node: ints [kind(0 act,1 fold,2 hu show,3 multi), p, k, off, a0t,a0n,a1t,a1n,a2t,a2n, live0(oop), live1(ip), liveMask, table], floats put[8], pot, w
const raises = new Int32Array(tree.nodes.length); for (const nd of tree.nodes) if (!nd.term) for (const a of nd.acts) raises[a.next] = raises[nd.id] + (a.t === 'r' ? 1 : 0);
for (const nd of tree.nodes) { const r = new Array(14).fill(-1), d = new Array(10).fill(0);
  if (!nd.term) { r[0] = 0; r[1] = nd.p; r[2] = nd.acts.length; r[3] = off; off += 169 * nd.acts.length; nd.acts.forEach((a, i) => { r[4 + 2 * i] = 'fcr'.indexOf(a.t); r[5 + 2 * i] = a.next; }); }
  else { nd.put.forEach((x, i) => { d[i] = x; }); const pot = nd.put.reduce((a, b) => a + b, 0); r[12] = nd.live.reduce((m, p) => m | 1 << p, 0);
    if (nd.term === 'fold') { r[0] = 1; r[10] = nd.live[0]; d[8] = pot; }
    else { const net = pot - Math.min(.05 * pot, 6), o = nd.live.slice().sort((a, b) => postflopRank(N, a) - postflopRank(N, b)), stack = STACK - Math.max(...nd.put); d[8] = net; d[9] = Math.min(1, stack / net / 3); r[0] = nd.live.length === 2 ? 2 : 3; r[10] = o[0]; r[11] = o[1];
      if (r[0] === 2 && stack > 0 && T) { const k = `${nm[o[1]]}|${nm[o[0]]}|${raises[nd.id]}`, kind = raises[nd.id] + (o[0] >= 6 ? 'b' : 'p'), e = T.spots[k] ? k : T.agg[kind] ? kind : T.agg[raises[nd.id]] ? String(raises[nd.id]) : null; use[e === k ? 'own' : e ? 'agg' : 'flat'] = (use[e === k ? 'own' : e ? 'agg' : 'flat'] || 0) + 1; if (e) { const t = T.spots[e] || T.agg[e]; r[13] = tab(e, t); d[8] = pot * t.net; d[9] = 1; } } } }
  I.push(...r); D.push(...d); }
const hdr = Int32Array.from([tree.nodes.length, off, tabs.length, N]), R = Float32Array.from(tabs.flatMap(t => [...t.Ro, ...t.Ri]));
const parts = [hdr, Int32Array.from(I), Float32Array.from(D), Float32Array.from(PLAY), R];
if (pool) { // the locked pool policy (the app's bots, closed form), the open-limp act of every node, and the Balanced rows as the prior: same rules as tools/solve-pool.js
  const { ARCH, ARCH_W, PERSONA_HASH, nodeSituations, lockTables } = await import('../pool-lock.js'), { expandBase } = await import('../../js/preflop-limp.js'); const SIT = nodeSituations(L), LOCK = lockTables(SIT.keys), lim = new Int32Array(tree.nodes.length).fill(-1), OFF = new Int32Array(tree.nodes.length).fill(-1); let o = 0;
  for (const nd of tree.nodes) if (!nd.term) { OFF[nd.id] = o; o += 169 * nd.acts.length; nd.acts.forEach((a, i) => { if (a.t === 'c' && (a.limp || (nd.id < L.baseCount && nm[nd.p] === 'SB' && a.lk))) lim[nd.id] = i; }); }
  const EX = expandBase(L, new Uint8Array(fs.readFileSync(process.argv[5])), OFF, off), nk = LOCK[0].length, pad = Buffer.alloc((4 - EX.length % 4) % 4);
  parts.push(Int32Array.from([ARCH.length, nk, L.baseCount]), Float32Array.from(ARCH_W), Float32Array.from(LOCK.flatMap(A => { const f = []; for (let k = 0; k < nk; k++) for (let i = 0; i < 507; i++) f.push(A[k][i]); return f; })), Int32Array.from(SIT.key), lim, EX, pad); console.log('pool: archetypes', ARCH.length, 'situations', nk, 'persona', PERSONA_HASH); }
{ const fd = fs.openSync(process.argv[3], 'w'); for (const a of parts) fs.writeSync(fd, Buffer.from(a.buffer, a.byteOffset, a.byteLength)); fs.closeSync(fd); } console.log('nodes', tree.nodes.length, 'entries', off, 'tables', tabs.length, 'heads-up terminals', JSON.stringify(use));
