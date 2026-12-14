// Maps a live hand onto the solved preflop tree and reads the strategy there.
import { buildTree, POSITIONS, STACK } from './preflop-tree.js';
import { rankOf, suitOf } from './cards.js';
import { buildLimpTree, packLimpTree, unpackNode, viewRows, LIMP_N } from './preflop-limp.js';

// 6-max open-limp extension (js/preflop-limp.js, data/preflop-6-limp.bin): base node ids are preserved, the 130k limp-subtree
// nodes get ids >= baseCount. treeFor(6) is ONE persistent object: its `nodes` is the base array until the extension is
// installed, then a lazy view of the extension tree (base acts first, so every base `ai` keeps its meaning). The
// 130k-node tree is built off the main thread (js/limp-worker.js) and the solved rows are fetched after the first 6-max
// strategy load; nothing waits for them. Strategy objects are converted in place at install (offsets/data/kx).
const trees = {};
let limp = null;          // once installed: { pk (packed tree), cache }
let limpLoaded = false;   // true once the solved extension strategy is decoded: only then do limper spots map exactly
let baseNodes6 = null;    // the base array of the 6-max tree
export function treeFor(n) {
  if (!trees[n]) { // n >= 7 normally arrives from the worker (loadBig); this synchronous build is the fallback for Node and tools
    trees[n] = buildTree(n);
    if (n === LIMP_N) {
      baseNodes6 = trees[n].nodes;
      // a saved review of an extension node, opened before the extension is built, gets an empty stub, not a crash
      trees[n].nodes = new Proxy(baseNodes6, { get: (t, k) => (typeof k === 'string' && +k >= t.length && /^\d+$/.test(k) ? { id: +k, p: -1, acts: [], stub: 1 } : t[k]) });
    }
  }
  return trees[n];
}
const extNode = (id) => {
  let nd = limp.cache.get(id);
  if (!nd) { nd = unpackNode(limp.pk, id); limp.cache.set(id, nd); }
  return nd;
};
const lazyNodes = (pk) => new Proxy(new Array(pk.offs.length), { get: (t, k) => (typeof k === 'string' && /^\d+$/.test(k) ? extNode(+k) : t[k]) });

// 169 hand classes: pairs, suited, offsuit. Index = hi*13+lo for suited (hi>lo),
// lo*13+hi for offsuit, r*13+r for pairs.
export function handClass(cards) {
  const a = rankOf(cards[0]), b = rankOf(cards[1]);
  const hi = Math.max(a, b), lo = Math.min(a, b);
  if (hi === lo) return hi * 13 + hi;
  return suitOf(cards[0]) === suitOf(cards[1]) ? hi * 13 + lo : lo * 13 + hi;
}
const R = '23456789TJQKA';
export function className(c) {
  const x = Math.floor(c / 13), y = c % 13;
  if (x === y) return R[x] + R[x];
  return x > y ? R[x] + R[y] + 's' : R[y] + R[x] + 'o';
}

// Walk the game's preflop history down the tree.
// Returns { node, tree, pos, quality: 'exact'|'approx'|'off', why }
export function mapSpot(game) {
  const n = game.players.filter(p => !p.out).length;
  const tree = treeFor(n);
  if (!tree) return { quality: 'off', why: 'table size' };
  if (n === LIMP_N) wantLimp();

  const labels = game.positions();
  const posOf = (seat) => POSITIONS[n].indexOf(labels[seat]);
  let node = tree.nodes[0];
  const path = []; // [{ id, ai, p }] for every action walked
  let quality = 'exact', why = '', limpers = 0;
  const soften = (w) => { if (quality === 'exact') { quality = 'approx'; why = w; } };

  // stacks far from 100 BB change the right answer
  // effective stack for the player to act: their stack vs the biggest other stack
  const me = game.players[game.toAct];
  const others = game.players.filter(p => !p.out && p !== me).map(p => p.stack + p.totalIn);
  const eff = Math.min(me.stack + me.totalIn, Math.max(...others)) / game.bb;
  if (eff < 70 || eff > 150) soften(`${Math.round(eff)} BB deep`);

  for (const h of game.history) {
    if (h.street !== 'preflop') break;
    if (node.term) return { quality: 'off', why: 'past the tree' + (why ? ' after ' + why : '') };
    const p = posOf(h.seat);
    if (node.p !== p) return { quality: 'off', why: 'order' };
    const want = h.type === 'fold' ? 'f' : h.type === 'raise' ? 'r' : 'c';
    let a = node.acts.find(x => x.t === want);
    if (!a) {
      if (h.seat === game.toAct) return { quality: 'off', why: want === 'c' ? 'after your limp' : 'after your line' };
      if (want === 'c' && node.acts.find(x => x.t === 'f')) {
        // a limp or extra cold call the tree doesn't have: treat it as a fold (dead money)
        a = node.acts.find(x => x.t === 'f');
        if (h.amount <= game.bb) limpers++;
        soften(h.amount <= game.bb ? 'limper' : 'extra caller');
      } else if (want === 'r') {
        // raise beyond the cap: treat as a call
        a = node.acts.find(x => x.t === 'c');
        soften('raise war');
        if (!a) return { quality: 'off', why: 'raise war' };
      } else if (want === 'f') {
        a = node.acts.find(x => x.t === 'c');
        if (!a) return { quality: 'off', why: 'fold' };
      } else {
        return { quality: 'off', why: 'action' };
      }
    } else if (want === 'r') {
      const to = h.amount / game.bb;
      const ratio = to / a.to;
      if (ratio < 0.6 || ratio > 1.6) soften(`${+to.toFixed(1)} BB raise`);
    }
    path.push({ id: node.id, ai: node.acts.indexOf(a), p: node.p });
    node = tree.nodes[a.next];
  }
  if (node.term) return { quality: 'off', why: 'past the tree' + (why ? ' after ' + why : '') };
  return { node, tree, pos: node.p, quality, why, limpers, path };
}

// Strategy table: { n, offsets: Int32Array per node into data, data: Uint8Array (0..255) }
// HEAL A-SHIP2 (B-085): the vs-this-table file keeps each row in the POOL tree's column order (f, c, r at a first-in node: the
// open-limp column sits between fold and raise). A base node's acts (f, r) are not the first columns there, so reading the row by
// base position read the limp column as the raise (hidden until 2026-12-11 by the first-in guard). withPoolCols() gives a pool
// strategy a column map (poolActs(id) = that node's acts in file order); strategyAt and explain.js read through it. Shares are
// of the FULL row, so a pool limp the base node can't show is not folded into another act.
export function withPoolCols(strat, poolActs) {
  const cache = new Map();
  strat.colOf = (id, a) => {
    let acts = cache.get(id); if (!acts) { acts = poolActs(id) || []; cache.set(id, acts); }
    return acts.findIndex(x => x.t === a.t && (a.t !== 'r' || x.to === a.to));
  };
  return strat;
}
export function strategyAt(strat, node, cls) {
  const off = strat.offsets[node.id];
  if (!(off >= 0)) return null;
  if (strat.colOf) {
    const K = strat.kx ? strat.kx[node.id] : node.acts.length;
    let sum = 0; for (let i = 0; i < K; i++) sum += strat.data[off + cls * K + i];
    return node.acts.map(a => { const j = strat.colOf(node.id, a); return j < 0 ? 0 : sum ? strat.data[off + cls * K + j] / sum : 1 / K; });
  }
  // kx: act count per node in the extension layout. A node object from before the extension arrived has fewer acts: its
  // acts are the first columns of the extension row (base-first order), so read just those.
  const K = strat.kx ? strat.kx[node.id] : node.acts.length;
  const k = Math.min(K, node.acts.length);
  const row = [];
  let sum = 0;
  for (let i = 0; i < k; i++) { const v = strat.data[off + cls * K + i]; row.push(v); sum += v; }
  return row.map(v => (sum ? v / sum : 1 / k));
}

export async function loadStrategy(n, base = 'data') {
  const res = await fetch(`${base}/preflop-${n}.bin`);
  if (!res.ok) throw new Error('no strategy');
  return decodeStrategy(n, new Uint8Array(await res.arrayBuffer()));
}

// Binary: for every decision node in tree order, 169*acts bytes.
export function decodeStrategy(n, bytes) {
  const tree = treeFor(n);
  if (n === LIMP_N) return decodeLimp(bytes);
  const offsets = new Int32Array(tree.nodes.length).fill(-1);
  let off = 0;
  for (const node of tree.nodes) {
    if (node.term) continue;
    offsets[node.id] = off;
    off += 169 * node.acts.length;
  }
  if (off !== bytes.length) throw new Error(`strategy size ${bytes.length} != ${off}`);
  return { n, offsets, data: bytes };
}

// How likely each hand class is to be here for player p, given that player's own
// earlier actions on the path (1 = always, 0 = never). Hands near 0 have no real data.
export function reachAt(strat, n, path, p) {
  const tree = treeFor(n);
  const r = new Float32Array(169).fill(1);
  for (const step of path) {
    if (step.p !== p) continue;
    const node = tree.nodes[step.id];
    for (let c = 0; c < 169; c++) {
      const probs = node ? strategyAt(strat, node, c) : null;
      r[c] *= probs ? probs[step.ai] : 0;
    }
  }
  return r;
}

// 6-max: bytes are the base-layout preflop-6.bin, or a full extension-layout file (data/preflop-6-limp.bin), which is
// installed synchronously (tests, Node tools). Either way strategyAt/mapSpot/treeFor stay consistent.
function baseLayout() {
  treeFor(LIMP_N);
  const offsets = new Int32Array(baseNodes6.length).fill(-1);
  let off = 0;
  for (const node of baseNodes6) { if (node.term) continue; offsets[node.id] = off; off += 169 * node.acts.length; }
  return { offsets, size: off };
}
function decodeLimp(bytes) {
  const base = baseLayout();
  if (bytes.length === base.size) {
    if (limp) return { n: LIMP_N, offsets: limp.pk.offs, data: limp.data, kx: limp.pk.kx }; // already extended: same rows
    const strat = { n: LIMP_N, offsets: base.offsets, data: bytes };
    if (typeof document !== 'undefined' && typeof fetch === 'function') pendingLimp = strat; // loaded lazily: see wantLimp()
    return strat;
  }
  const pk = packLimpTree(buildLimpTree(LIMP_N));
  if (bytes.length !== pk.size) throw new Error(`strategy size ${bytes.length} != ${base.size} (base) or ${pk.size} (limp extension)`);
  const data = viewRows(pk, bytes.slice());
  const strat = { n: LIMP_N, offsets: pk.offs, data, kx: pk.kx };
  installLimp(strat, pk, data);
  return strat;
}
// Convert `strat` to the extension layout in place and switch treeFor(6) to the extension tree, in one synchronous step.
function installLimp(strat, pk, data) {
  strat.offsets = pk.offs; strat.data = data; strat.kx = pk.kx;
  limp = { pk, data, cache: new Map() };
  trees[LIMP_N].nodes = lazyNodes(pk);
  limpLoaded = true;
  if (typeof window !== 'undefined') window.__limpExtLoaded = true;
}
// browser: fetch + gunzip the solved extension (same origin, precached by sw.js; the stream decodes off-thread) while a
// Worker builds the tree; nothing blocks the action buttons.
// Lazy: nothing is fetched or built at page load. The first time a 6-max hand is mapped (a hand was dealt, a limper can
// follow) the load starts on a fresh task; menu/review/report page loads never pay for it.
let limpStarted = false, pendingLimp = null;
function wantLimp() {
  if (limpStarted || limpLoaded || !pendingLimp) return;
  limpStarted = true;
  const strat = pendingLimp;
  setTimeout(() => { loadLimpExt(strat).catch(() => { /* no extension: limper spots stay approximate */ }); }, 0);
}
async function loadLimpExt(strat) {
  if (typeof Worker === 'undefined' || typeof DecompressionStream === 'undefined') return;
  const worker = new Worker(new URL('./limp-worker.js', import.meta.url), { type: 'module' });
  try {
    const built = new Promise((res, rej) => { worker.onmessage = (e) => (e.data.ok ? res(e.data.pk) : rej(new Error(e.data.err))); worker.onerror = (e) => rej(new Error(e.message || 'worker')); });
    worker.postMessage({ n: LIMP_N });
    const fetched = (async () => {
      const r = await fetch('data/preflop-6-limp.bin.gz');
      if (!r.ok) throw new Error('limp ' + r.status);
      return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    })();
    const [pk, ext] = await Promise.all([built, fetched]);
    if (ext.length !== pk.size) return;
    installLimp(strat, pk, viewRows(pk, ext));
  } finally { worker.terminate(); }
}
export const limpExtLoaded = () => limpLoaded;

// ---- 7/8-seat tables (ClubWPT): the tree is built in a Worker (js/limp-worker.js, plain mode), the solved file is fetched
// and gunzipped meanwhile, and both are installed in one synchronous step. 'pool' = the vs-table file data/preflop-N-pool.*
// (tree from js/preflop-pool.js buildPoolTree, created by the pool solve); absent files are skipped silently.
const visBy = {}, poolBy = {};
export const nodeVis = (n, id) => (visBy[n] ? visBy[n][id] : undefined);
export const registerVis = (n, vis) => { visBy[n] = vis; };
export const hasTableAnswer = (n) => !!poolBy[n];
export const poolStrategy = (n) => poolBy[n] || null;
export const registerPool = (n, strat, vis, pk = null) => { poolBy[n] = { strat, vis, pk }; };
const packedTree = (n, pk) => {
  const nodes = new Proxy(new Array(pk.offs.length), { get: (t, k) => (typeof k === 'string' && /^\d+$/.test(k) ? (t[k] || (t[k] = unpackNode(pk, +k))) : t[k]) });
  return { n, names: POSITIONS[n], nodes };
};
// Load progress for the 7/8-seat files, shown on the coach line ("2.1 of 4.6 MB", "building"), so a stuck load is visible.
export const loadStage = {};
let stageListener = null;
export const onLoadStage = (f) => { stageListener = f; };
const stage = (n, txt) => { loadStage[n] = txt; try { stageListener && stageListener(n, txt); } catch (e) {} };
const prog = { got: 0, total: 0 };
const gunzip = async (url, n) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' ' + r.status);
  let body = r.body;
  const size = +r.headers.get('content-length') || 0;
  if (n && size && typeof TransformStream !== 'undefined') {
    prog.total += size;
    body = body.pipeThrough(new TransformStream({ transform(ch, c) { prog.got += ch.byteLength; stage(n, `${(prog.got / 1e6).toFixed(1)} of ${(prog.total / 1e6).toFixed(1)} MB`); c.enqueue(ch); } }));
  }
  return new Uint8Array(await new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
};
// The plain 7/8-seat tree can also be built here on the main thread (a short pause) when the Worker fails or never answers
// (seen on an iPhone: "Loading the 8-player answers" forever). The vs-table tree is too big for that and is skipped instead.
const buildOnMain = async (n) => {
  const [{ packLimpTree }, { buildTree }] = await Promise.all([import('./preflop-limp.js'), import('./preflop-tree.js')]);
  const tree = buildTree(n);
  return packLimpTree({ tree, baseCount: tree.nodes.length });
};
const WORKER_WAIT = 12000;
const buildInWorker = (n, pool) => new Promise((res, rej) => {
  let done = false, w = null, timer = 0;
  const fallback = async (why) => {
    if (done) return; done = true; clearTimeout(timer); try { w && w.terminate(); } catch (e) {}
    if (pool) { rej(new Error('vs-table tree: ' + why)); return; }
    stage(n, 'building'); await new Promise(r => setTimeout(r, 30)); // let the coach line paint first
    try { res(await buildOnMain(n)); } catch (e) { rej(e); }
  };
  timer = setTimeout(() => fallback('no answer from the worker'), WORKER_WAIT);
  try { w = new Worker(new URL('./limp-worker.js', import.meta.url), { type: 'module' }); } catch (e) { fallback('no worker'); return; }
  w.onmessage = (e) => { if (done) return; if (!e.data.ok) { fallback(e.data.err); return; } done = true; clearTimeout(timer); w.terminate(); res(e.data.pk); };
  w.onerror = (e) => { fallback((e && e.message) || 'worker error'); };
  w.postMessage({ n, plain: true, pool: !!pool });
});
// Resolves { strat, vis } for n >= 7 (strat uses the packed layout), installing treeFor(n) as a lazy view. Rejects if the files or Worker are missing.
export async function loadBig(n, base = 'data') {
  if (typeof DecompressionStream === 'undefined') throw new Error('this browser cannot unzip the answer files');
  prog.got = 0; prog.total = 0; stage(n, '');
  const [pk, bin, vis] = await Promise.all([buildInWorker(n, false), gunzip(`${base}/preflop-${n}.bin.gz`, n), gunzip(`${base}/preflop-${n}.vis.gz`, n)]);
  stage(n, 'ready');
  if (bin.length !== pk.size) throw new Error(`strategy size ${bin.length} != ${pk.size}`);
  if (!trees[n]) trees[n] = packedTree(n, pk);
  registerVis(n, vis);
  const strat = { n, offsets: pk.offs, data: bin, kx: pk.kx };
  return { strat, vis };
}
// The limp-aware vs-table tree (lazy view over the packed tree) once the pool file is in; null before. Used by the flop
// library to name limp lines (js/flop-lib.js lineActs).
export function poolTree(n) {
  const P = poolBy[n];
  if (!P || !P.pk) return null;
  return P.tree || (P.tree = packedTree(n, P.pk));
}
// Optional vs-table file: resolves null when it is not there (no file, no module). Never throws.
export async function loadPoolBig(n, base = 'data') {
  try {
    const r = await fetch(`${base}/preflop-${n}-pool.bin.gz`);
    if (!r.ok) return null;
    const [pk, bin, vis] = await Promise.all([buildInWorker(n, true), gunzip(`${base}/preflop-${n}-pool.bin.gz`), gunzip(`${base}/preflop-${n}-pool.vis.gz`)]);
    if (bin.length !== pk.size) return null;
    const ps = { strat: withPoolCols({ n, offsets: pk.offs, data: bin, kx: pk.kx }, (id) => unpackNode(pk, id).acts), vis, pk };
    registerPool(n, ps.strat, vis, pk);
    return ps;
  } catch (e) { return null; }
}
