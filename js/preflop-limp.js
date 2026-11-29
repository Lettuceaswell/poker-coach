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
