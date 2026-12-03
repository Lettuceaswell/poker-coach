// Main-thread client for the pool best-response worker (js/postflop/poolbr-worker.js). One job at a time: a new
// request abandons the old one (the worker is replaced if it was still busy). Never blocks the UI.
//   client.start(spot, opts, {onProgress, onResult, onError}) -> id
//   client.cancel()
// Test hooks: client.force = 'error' | 'timeout' | null (also window.__poker.forceBrFail), client.timeoutMs.
export function createBrClient({ timeoutMs = 12000 } = {}) {
  let worker = null, seq = 0, cur = null;
  const api = { force: null, timeoutMs, busy: () => !!cur };
  const kill = () => { if (worker) { try { worker.terminate(); } catch (e) { /* gone */ } worker = null; } };
  function ensure() {
    if (worker) return worker;
    worker = new Worker(new URL('./postflop/poolbr-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (ev) => {
      const m = ev.data || {};
      if (!cur || m.id !== cur.id) return;
      if (m.progress != null) { cur.cb.onProgress && cur.cb.onProgress(m.progress); return; }
      const c = cur; cur = null; clearTimeout(c.timer);
      if (m.error) c.cb.onError && c.cb.onError(m.error); else c.cb.onResult && c.cb.onResult(m.result);
    };
    worker.onerror = (e) => {
      if (!cur) { kill(); return; }
      const c = cur; cur = null; clearTimeout(c.timer); kill();
      c.cb.onError && c.cb.onError(String((e && e.message) || 'worker error'));
    };
    return worker;
  }
  api.cancel = () => { if (cur) { clearTimeout(cur.timer); cur = null; kill(); } };
  api.start = (spot, opts, cb) => {
    api.cancel();
    const id = ++seq;
    const fail = (why) => { if (!cur || cur.id !== id) return; const c = cur; cur = null; clearTimeout(c.timer); kill(); c.cb.onError && c.cb.onError(why); };
    cur = { id, cb, timer: null };
    if (api.force === 'error') { cur.timer = setTimeout(() => fail('forced error'), 20); return id; }
    cur.timer = setTimeout(() => fail('timeout'), api.force === 'timeout' ? 60 : api.timeoutMs);
    if (api.force === 'timeout') return id; // never post: the timer fires
    try { ensure().postMessage({ id, spot, opts: opts || {} }); } catch (e) { fail(String((e && e.message) || e)); }
    return id;
  };
  return api;
}
