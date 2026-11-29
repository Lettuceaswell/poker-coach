// Open-limp extension of the 6-max preflop tree.
// The base tree (js/preflop-tree.js, data/preflop-6.bin layout) only lets the SB complete. The extension lets a
// non-blind seat limp while fewer than LIMPS limpers are in. Node ids of every base node are PRESERVED (new nodes get
// ids >= the base node count), so base-layout data, vis files and saved reviews keep working; the extension file
// (data/preflop-6-limp.bin) is a full strategy over this tree: base rows copied, limp subtrees solved.
import { buildTree } from './preflop-tree.js';

export const LIMPS = 2;
export const LIMP_N = 6;

const sameAct = (a, b) => a.t === b.t && (a.t !== 'r' || a.to === b.to);

// Returns { tree, baseCount, baseOf } : tree.nodes[id] like buildTree's (acts also carry `limp` when the act enters
// a node the base tree does not have), baseOf[id] = base node id or -1.
export function buildLimpTree(n = LIMP_N, limps = LIMPS) {
  const base = buildTree(n);
  const ext = buildTree(n, { limps });
  const baseCount = base.nodes.length;
  const newId = new Int32Array(ext.nodes.length).fill(-1); // ext DFS id -> final id
  const baseOf = new Int32Array(ext.nodes.length).fill(-1);
  const stack = [[0, 0]];
  while (stack.length) {
    const [e, b] = stack.pop();
    newId[e] = b; baseOf[e] = b;
    const en = ext.nodes[e], bn = base.nodes[b];
    if (en.term) continue;
    for (const a of en.acts) {
      const ba = bn.acts.find(x => sameAct(x, a));
      if (ba) stack.push([a.next, ba.next]);
    }
  }
  let next = baseCount;
  for (let e = 0; e < ext.nodes.length; e++) if (newId[e] < 0) newId[e] = next++;
  const nodes = new Array(next);
  const baseIdOf = new Int32Array(next).fill(-1);
  for (let e = 0; e < ext.nodes.length; e++) {
    const en = ext.nodes[e], id = newId[e];
    baseIdOf[id] = baseOf[e];
    if (en.term) { nodes[id] = { ...en, id }; continue; }
    nodes[id] = {
      id, p: en.p,
      acts: en.acts.map(a => {
        const o = { t: a.t, next: newId[a.next] };
        if (a.to !== undefined) o.to = a.to;
        if (a.lk) o.lk = 1;
        if (baseOf[e] >= 0 && baseOf[a.next] < 0) o.limp = 1; // entering a limp subtree
        return o;
      }),
    };
  }
  return { tree: { n, names: ext.names, nodes, limps }, baseCount, baseOf: baseIdOf };
}

// Expand a base-layout strategy (preflop-6.bin) into the extension layout: base rows copied, new acts 0, limp
// subtree rows left 0 (the app swaps in the extension file when it arrives).
export function expandBase(L, baseBytes, offsetsExt, extSize) {
  const base = buildTree(L.tree.n);
  const out = new Uint8Array(extSize);
  let off = 0;
  const offB = new Int32Array(base.nodes.length).fill(-1);
  for (const nd of base.nodes) if (!nd.term) { offB[nd.id] = off; off += 169 * nd.acts.length; }
  if (off !== baseBytes.length) throw new Error(`strategy size ${baseBytes.length} != ${off}`);
  for (const nd of L.tree.nodes) {
    if (nd.term || nd.id >= L.baseCount) continue;
    const bn = base.nodes[nd.id], ko = nd.acts.length, kb = bn.acts.length;
    const map = nd.acts.map(a => bn.acts.findIndex(x => sameAct(x, a)));
    for (let c = 0; c < 169; c++) for (let i = 0; i < ko; i++) {
      if (map[i] >= 0) out[offsetsExt[nd.id] + c * ko + i] = baseBytes[offB[nd.id] + c * kb + map[i]];
    }
  }
  return out;
}

// ---- compact form: what the browser worker hands back to the main thread (typed arrays only, transferable) ----
// Node ids are exactly buildLimpTree's. At a base id the acts are shown BASE-FIRST: the base acts in base order, then the
// act that enters a limp subtree last. So a base `ai` (saved reviews, drills) is still the same action in the extension,
// and the first k columns of an extension row are the base row. actCol[k] = where that act's column sits in the file.
const TCODE = { f: 0, c: 1, r: 2 }, TNAME = ['f', 'c', 'r'];
export function packLimpTree(L) {
  const nodes = L.tree.nodes, N = nodes.length;
  let na = 0;
  for (const nd of nodes) if (!nd.term) na += nd.acts.length;
  const pk = {
    baseCount: L.baseCount, n: L.tree.n,
    p: new Int8Array(N), term: new Uint8Array(N), kx: new Uint8Array(N), actStart: new Int32Array(N + 1),
    actT: new Uint8Array(na), actTo: new Float32Array(na), actNext: new Int32Array(na), actFlag: new Uint8Array(na), actCol: new Uint8Array(na),
    offs: new Int32Array(N).fill(-1), size: 0,
  };
  let k = 0, off = 0;
  for (let i = 0; i < N; i++) {
    const nd = nodes[i];
    pk.actStart[i] = k;
    if (nd.term) { pk.term[i] = nd.term === 'fold' ? 1 : 2; pk.p[i] = -1; continue; }
    pk.p[i] = nd.p; pk.kx[i] = nd.acts.length; pk.offs[i] = off; off += 169 * nd.acts.length;
    const order = nd.acts.map((a, j) => j);
    if (i < L.baseCount) order.sort((x, y) => (nd.acts[x].limp ? 1 : 0) - (nd.acts[y].limp ? 1 : 0) || x - y);
    for (const j of order) {
      const a = nd.acts[j];
      pk.actT[k] = TCODE[a.t]; pk.actTo[k] = a.to === undefined ? 0 : a.to; pk.actNext[k] = a.next;
      pk.actFlag[k] = (a.limp ? 1 : 0) | (a.lk ? 2 : 0); pk.actCol[k] = j;
      k++;
    }
  }
  pk.actStart[N] = k; pk.size = off;
  return pk;
}
export const packBuffers = (pk) => [pk.p.buffer, pk.term.buffer, pk.kx.buffer, pk.actStart.buffer, pk.actT.buffer, pk.actTo.buffer, pk.actNext.buffer, pk.actFlag.buffer, pk.actCol.buffer, pk.offs.buffer];
export function unpackNode(pk, id) {
  if (pk.term[id]) return { id, term: pk.term[id] === 1 ? 'fold' : 'show' };
  const acts = [];
  for (let k = pk.actStart[id]; k < pk.actStart[id + 1]; k++) {
    const a = { t: TNAME[pk.actT[k]], next: pk.actNext[k] };
    if (a.t === 'r') a.to = pk.actTo[k];
    if (pk.actFlag[k] & 1) a.limp = 1;
    if (pk.actFlag[k] & 2) a.lk = 1;
    acts.push(a);
  }
  return { id, p: pk.p[id], acts };
}
// The file lists a base node's columns in tree order (f, c, r); present them base-first (in place; idempotent only once).
export function viewRows(pk, data) {
  const tmp = new Uint8Array(8);
  for (let id = 0; id < pk.baseCount; id++) {
    const K = pk.kx[id], s = pk.actStart[id];
    if (!K) continue;
    let same = true;
    for (let j = 0; j < K; j++) if (pk.actCol[s + j] !== j) { same = false; break; }
    if (same) continue;
    for (let c = 0; c < 169; c++) {
      const o = pk.offs[id] + c * K;
      for (let j = 0; j < K; j++) tmp[j] = data[o + pk.actCol[s + j]];
      for (let j = 0; j < K; j++) data[o + j] = tmp[j];
    }
  }
  return data;
}
