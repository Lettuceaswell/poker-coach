// Flat-tree export for the native solver core (tools/native/solve.c). Gauge: tools/score/v21-native.
// The JS solver stays the one source of truth for the game tree (sizes, rake, card removal, suit orbits): this
// file builds the tree with js/postflop/solver.js's own setup() and writes it as flat arrays the C core iterates.
// solver.js is not edited: its private functions are reached through a generated copy with one export line added.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const GEN = path.join(HERE, '.gen');
export const ACT = 0, FOLD = 1, SHOW = 2, CHANCE = 3, EQ = 4, MV = 5;

let INT = null;
/** The solver's internals ({ setup, allocate, makeApi, getMatrix, chanceStructure, PERM_INV, ... }). */
export async function internals() {
  if (INT) return INT;
  const srcFile = path.join(ROOT, 'js/postflop/solver.js');
  let src = fs.readFileSync(srcFile, 'utf8');
  const swap = (from, to) => {
    if (src.split(from).length !== 2) throw new Error('tree.mjs: expected exactly one match of ' + from);
    src = src.replace(from, to);
  };
  const dir = pathToFileURL(path.join(ROOT, 'js/postflop')).href;
  swap(`from './eval7.js'`, `from '${dir}/eval7.js'`);
  swap(`import { createArena } from './wasm-loader.js'`, `import { createArena } from '${dir}/wasm-loader.js'`);
  swap(`export { solverBackend } from './wasm-loader.js'`, `export { solverBackend } from '${dir}/wasm-loader.js'`);
  src += '\nexport const __int = { setup, allocate, makeApi, getMatrix, chanceStructure, PERM_INV, ALPHA, BETA, GAMMA, BETA_DL_FLOP };\n';
  fs.mkdirSync(GEN, { recursive: true });
  const out = path.join(GEN, `solver-int-${process.pid}.mjs`);
  fs.writeFileSync(out, src);
  try { INT = (await import(pathToFileURL(out).href)).__int; } finally { fs.rmSync(out, { force: true }); }
  return INT;
}

/** Nodes in the order both sides use: depth-first, a node before its children. */
export function preorder(root) {
  const out = [];
  const walk = (n) => { out.push(n); if (n.kids) for (const k of n.kids) walk(k); };
  walk(root);
  return out;
}

class Writer {
  constructor(file) { this.fd = fs.openSync(file, 'w'); this.bytes = 0; }
  raw(buf) { fs.writeSync(this.fd, buf); this.bytes += buf.length; const pad = (8 - (buf.length & 7)) & 7; if (pad) { fs.writeSync(this.fd, Buffer.alloc(pad)); this.bytes += pad; } }
  ta(a) { this.raw(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); }
  i32(a) { this.ta(a instanceof Int32Array ? a : Int32Array.from(a)); }
  f64(a) { this.ta(a instanceof Float64Array ? a : Float64Array.from(a)); }
  close() { fs.closeSync(this.fd); }
}

/**
 * Build the tree for `input` (a createSolver input) and write it to `file`.
 * Returns { ctx, nodes, stats }. Refuses anything the native core does not run the same way.
 */
export async function exportTree(input, file, { maxIters = 4000 } = {}) {
  const I = await internals();
  const ctx = I.setup({ ...input, maxMemoryBytes: Infinity }, false);
  if (ctx.mv) throw new Error('native: mvLeaf is not supported');
  if (ctx.leafK > 0) throw new Error('native: sampled leaves are not supported (pass leafSamples: 0 or depthLimited: false)');
  if (ctx.sampleK > 0) throw new Error('native: sampleChance is not supported');
  const nodes = preorder(ctx.root);
  for (const n of nodes) if (n.lock || n.lockS) throw new Error('native: node locks are not supported');
  if (ctx.input.lockStrategy) throw new Error('native: lockStrategy is not supported');
  const [n0, n1] = ctx.n;
  const id = new Map(); nodes.forEach((n, i) => id.set(n, i));

  // Tables the terminals point at.
  const sdId = new Map(), sds = [];
  const matId = new Map(), mats = [];
  const chId = new Map(), chs = [];
  const mat = (board) => { const k = board.join(','); if (!matId.has(k)) { matId.set(k, mats.length); mats.push(I.getMatrix(ctx, board)); } return matId.get(k); };
  const chance = (board, withMats) => {
    const k = board.join(',') + (withMats ? '|m' : '');
    if (!chId.has(k)) { const cs = I.chanceStructure(ctx, board); chId.set(k, chs.length); chs.push({ cs, matIds: cs.reps.map(r => (withMats ? mat([...board, r]) : -1)) }); }
    return chId.get(k);
  };
  const N = nodes.length;
  const type = new Uint8Array(N), player = new Int8Array(N), flags = new Uint8Array(N);
  const nKids = new Int32Array(N), kidOff = new Int32Array(N), ref = new Int32Array(N).fill(-1);
  const amt = new Float64Array(N), rk = new Float64Array(N);
  let kTot = 0, storedFloats = 0;
  nodes.forEach((n, i) => {
    type[i] = n.t; kidOff[i] = kTot;
    if (n.kids) { nKids[i] = n.kids.length; kTot += n.kids.length; }
    if (n.t === ACT) { player[i] = n.player; storedFloats += 2 * n.actions.length * ctx.n[n.player]; if (n.board.length === ctx.rootStreet) flags[i] |= 4; }
    else if (n.t === FOLD) { player[i] = n.folder; amt[i] = n.amt; rk[i] = n.rk || 0; }
    else if (n.t === SHOW) {
      if (!sdId.has(n.sd)) { sdId.set(n.sd, sds.length); sds.push(n.sd); }
      ref[i] = sdId.get(n.sd); amt[i] = n.amt; rk[i] = n.rkHalf || 0;
    } else if (n.t === EQ) {
      amt[i] = n.amt; rk[i] = n.rkHalf || 0;
      if (n.flopRunout) { flags[i] |= 2; ref[i] = chance(n.board, true); } else ref[i] = mat(n.board);
    } else if (n.t === CHANCE) { amt[i] = n.weight; ref[i] = chance(n.board, false); if (n.sampled) flags[i] |= 1; }
    else throw new Error('native: unknown node type ' + n.t);
  });
  const kids = new Int32Array(kTot);
  nodes.forEach((n, i) => { if (n.kids) n.kids.forEach((k, j) => { kids[kidOff[i] + j] = id.get(k); }); });

  // DCFR constants per pass, computed here so both sides use the same doubles (Math.pow is not libm's pow to the bit).
  const beta = ctx.depthLimited ? I.BETA_DL_FLOP : I.BETA;
  const k1 = new Float64Array(maxIters), k2 = new Float64Array(maxIters), wT = new Float64Array(maxIters), logA = new Float64Array(maxIters);
  for (let t = 0; t < maxIters; t++) {
    const ta = Math.pow(t, I.ALPHA);
    const alphaT = ta / (ta + 1), betaT = Math.pow(t, beta) / (Math.pow(t, beta) + 1);
    k1[t] = (alphaT + betaT) / 2; k2[t] = (alphaT - betaT) / 2; wT[t] = Math.pow(t + 1, I.GAMMA);
    logA[t] = t === 0 ? 0 : logA[t - 1] + Math.log(alphaT);
  }

  const W = new Writer(file);
  const present = ctx.permMaps.map(m => (m ? 1 : 0));
  W.i32([0x31544650, 1, n0, n1, ctx.maxA, ctx.maxDepth, N, kTot, sds.length, mats.length, chs.length, ctx.rake ? 1 : 0, maxIters, ctx.rootStreet, ctx.depthLimited ? 1 : 0, 0]);
  W.f64([ctx.rootPot]);
  for (const L of ctx.lists) { W.f64(L.w); W.i32(L.c1); W.i32(L.c2); W.i32(L.same); W.i32(L.cardOff); W.i32(L.cardFlat); }
  W.i32(I.PERM_INV); W.i32(present);
  ctx.permMaps.forEach(m => { if (m) { W.i32(m[0]); W.i32(m[1]); } });
  for (const { cs, matIds } of chs) {
    const off = [0]; for (const o of cs.orbits) off.push(off.at(-1) + o.length);
    const flat = new Int32Array(off.at(-1)); cs.orbits.forEach((o, i) => flat.set(o, off[i]));
    W.i32([cs.reps.length, 0]); W.i32(cs.reps); W.i32(off); W.i32(flat); W.i32(matIds);
  }
  for (const sd of sds) for (let p = 0; p < 2; p++) {
    const q = sd.query[p];
    W.i32([q.m, q.mo, q.flat.length, q.pcOff[52]]);
    W.i32(q.oIdx); W.i32(q.flat); W.i32(q.fOff); W.i32(q.pcOff); W.i32(q.pIdx); W.i32(q.x); W.i32(q.y);
    W.i32(q.lt); W.i32(q.le); W.i32(q.ltX); W.i32(q.leX); W.i32(q.ltY); W.i32(q.leY);
    W.i32(q.same || new Int32Array(q.m));
  }
  for (const m of mats) { W.f64([m.scale]); W.ta(m.M); W.ta(m.MT); }
  W.ta(type); W.ta(player); W.ta(flags); W.i32(nKids); W.i32(kidOff); W.i32(ref); W.f64(amt); W.f64(rk); W.i32(kids);
  W.f64(k1); W.f64(k2); W.f64(wT); W.f64(logA);
  W.close();
  return { ctx, nodes, stats: { nodes: N, storedFloats, arenaGB: storedFloats * 4 / 1e9, fileMB: W.bytes / 1e6, sds: sds.length, mats: mats.length, combos: [n0, n1] } };
}
