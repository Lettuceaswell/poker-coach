// Maps a live hand onto the solved preflop tree and reads the strategy there.
import { buildTree, POSITIONS, STACK } from './preflop-tree.js';
import { rankOf, suitOf } from './cards.js';
import { buildLimpTree, packLimpTree, unpackNode, collapseBase, LIMP_N } from './preflop-limp.js';

// treeFor(n) is ALWAYS the base tree, whose node ids and act order the strategy files, .vis files and saved reviews use.
// The 6-max open-limp extension (js/preflop-limp.js) is a separate structure used only by mapSpot / reachAt /
// strategyAt: base ids are preserved, extension nodes get ids >= baseCount, their strategy rows live in strat.ext.
const trees = {};
export function treeFor(n) {
  if (!trees[n]) trees[n] = buildTree(n);
  return trees[n];
}
// the extension, once built: { pk (packed tree), cache: Map id -> node }
let limp = null;
// true once the solved extension strategy is decoded: only then do limper spots map exactly
let limpLoaded = false;
const extNode = (id) => {
  let nd = limp.cache.get(id);
  if (!nd) { nd = unpackNode(limp.pk, id); limp.cache.set(id, nd); }
  return nd;
};
// node by id for paths / saved reviews: base ids from the base tree, extension ids from the extension
const nodeById = (n, id) => (limp && n === LIMP_N && id >= limp.pk.baseCount ? extNode(id) : treeFor(n).nodes[id]);
const sameAct = (a, b) => a.t === b.t && (a.t !== 'r' || a.to === b.to);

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
  const ext = limp && limpLoaded && n === LIMP_N; // walk the extension tree (base ids/acts + limp subtrees)
  const at = (id) => (ext ? extNode(id) : tree.nodes[id]);
  const labels = game.positions();
  const posOf = (seat) => POSITIONS[n].indexOf(labels[seat]);
  let node = at(0);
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
    // ids below baseCount keep the base node and base act index (what saved reviews and the base strategy use);
    // an act entering a limp subtree has no base index (-1)
    let ai = node.acts.indexOf(a);
    if (ext && node.id < limp.pk.baseCount) ai = tree.nodes[node.id].acts.findIndex(x => sameAct(x, a));
    path.push({ id: node.id, ai, p: node.p });
    node = at(a.next);
  }
  if (node.term) return { quality: 'off', why: 'past the tree' + (why ? ' after ' + why : '') };
  if (ext && node.id < limp.pk.baseCount) node = tree.nodes[node.id]; // base layout node for the base strategy rows
  return { node, tree, pos: node.p, quality, why, limpers, path };
}

// Strategy table: { n, offsets: Int32Array per node into data, data: Uint8Array (0..255) }
export function strategyAt(strat, node, cls) {
  let off = strat.offsets[node.id], data = strat.data;
  if (off === undefined && strat.ext && node.id >= strat.ext.base) { off = strat.ext.off[node.id - strat.ext.base]; data = strat.ext.data; }
  if (!(off >= 0)) return null;
  const k = node.acts.length;
  const row = [];
  let sum = 0;
  for (let i = 0; i < k; i++) { const v = data[off + cls * k + i]; row.push(v); sum += v; }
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
  const r = new Float32Array(169).fill(1);
  for (const step of path) {
    if (step.p !== p || step.ai < 0) continue; // ai -1: an open-limp the base strategy has no row for
    const node = nodeById(n, step.id);
    for (let c = 0; c < 169; c++) {
      const probs = node ? strategyAt(strat, node, c) : null;
      r[c] *= probs ? probs[step.ai] : 0;
    }
  }
  return r;
}

// 6-max: bytes are the base-layout preflop-6.bin, or a full extension-layout file (data/preflop-6-limp.bin), which is
// split here into base rows + the limp-subtree rows (strat.ext) and installed synchronously (tests, Node tools).
function decodeLimp(bytes) {
  const tree = treeFor(LIMP_N);
  const base = layoutOf(tree);
  if (bytes.length === base.size) {
    const strat = { n: LIMP_N, offsets: base.offsets, data: bytes };
    if (typeof document !== 'undefined' && typeof fetch === 'function') scheduleLimp(strat);
    return strat;
  }
  const L = buildLimpTree(LIMP_N), pk = packLimpTree(L);
  if (bytes.length !== pk.size) throw new Error(`strategy size ${bytes.length} != ${base.size} (base) or ${pk.size} (limp extension)`);
  const strat = { n: LIMP_N, offsets: base.offsets, data: collapseBase(L, bytes, pk.offs).bytes };
  installLimp(strat, pk, bytes);
  return strat;
}
function layoutOf(tree) {
  const offsets = new Int32Array(tree.nodes.length).fill(-1);
  let off = 0;
  for (const node of tree.nodes) {
    if (node.term) continue;
    offsets[node.id] = off;
    off += 169 * node.acts.length;
  }
  return { offsets, size: off };
}
// pk: packed extension tree, ext: the full extension-layout strategy bytes. Base rows of ext are NOT used (strat has them).
function installLimp(strat, pk, ext) {
  let lo = -1;
  for (let i = pk.baseCount; i < pk.offs.length; i++) if (pk.offs[i] >= 0) { lo = pk.offs[i]; break; }
  const off = new Int32Array(pk.offs.length - pk.baseCount);
  for (let i = pk.baseCount; i < pk.offs.length; i++) off[i - pk.baseCount] = pk.offs[i] >= 0 ? pk.offs[i] - lo : -1;
  strat.ext = { base: pk.baseCount, off, data: ext.subarray(lo) };
  limp = { pk, cache: new Map() };
  limpLoaded = true;
  if (typeof window !== 'undefined') window.__limpExtLoaded = true;
}
// browser: fetch + gunzip the solved extension (same origin, precached by sw.js) on the main thread's async side
// (the stream decodes off-thread) while a Worker builds the 130k-node tree; nothing blocks the action buttons.
let limpStarted = false;
function scheduleLimp(strat) {
  if (limpStarted || limpLoaded) return;
  limpStarted = true;
  setTimeout(() => { loadLimpExt(strat).catch(() => { /* no extension: limper spots stay approximate */ }); }, 200);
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
    installLimp(strat, pk, ext);
  } finally { worker.terminate(); }
}
export const limpExtLoaded = () => limpLoaded;
