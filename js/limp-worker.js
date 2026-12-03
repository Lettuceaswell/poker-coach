// Builds trees off the main thread (module worker, started by js/coach.js).
//  { n }                      6-max open-limp extension tree (packed)
//  { n, plain: true }         the plain 7/8-seat tree, packed with the same layout (loadBig)
//  { n, plain: true, pool: true }  the vs-table tree from js/preflop-pool.js buildPoolTree(n) (rejects if the module is absent)
import { buildLimpTree, packLimpTree, packBuffers } from './preflop-limp.js';
import { buildTree } from './preflop-tree.js';
self.onmessage = async (e) => {
  try {
    const d = e.data || {};
    let pk;
    if (d.plain && d.pool) {
      const m = await import('./preflop-pool.js');
      const t = m.buildPoolTree(d.n);
      const tree = t.tree || t;
      pk = packLimpTree({ tree, baseCount: 0 }); // file columns stay in tree order
    } else if (d.plain) {
      const tree = buildTree(d.n);
      pk = packLimpTree({ tree, baseCount: tree.nodes.length });
    } else pk = packLimpTree(buildLimpTree(d.n || 6));
    self.postMessage({ ok: true, pk }, packBuffers(pk));
  } catch (err) { self.postMessage({ ok: false, err: String(err && err.message || err) }); }
};
