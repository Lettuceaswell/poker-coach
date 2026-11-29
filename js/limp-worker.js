// Builds the open-limp extension tree off the main thread (module worker, started by js/coach.js).
import { buildLimpTree, packLimpTree, packBuffers } from './preflop-limp.js';
self.onmessage = (e) => {
  try {
    const pk = packLimpTree(buildLimpTree(e.data && e.data.n || 6));
    self.postMessage({ ok: true, pk }, packBuffers(pk));
  } catch (err) { self.postMessage({ ok: false, err: String(err && err.message || err) }); }
};
