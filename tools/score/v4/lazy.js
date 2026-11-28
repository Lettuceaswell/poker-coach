// Gauge v4 lazy-work helpers (browser-safe: imported by the speed worker too).
const now = () => performance.now();
// Lazy-work rule (VAL-G4-004/006/008): wrap a solver-shaped api so every nodeInfo/actionsAt/strategyTable read is cached by path.
// Reads that miss the cache are timed (stats.missMs), so work deferred into a read is either done inside the timed window
// (when the scorer reads the whole pinned tree there) or shows up as post-clock read time (stats.missMs after the window).
export function materialize(api) {
  const stats = { missMs: 0, misses: 0 };
  const caches = { nodeInfo: new Map(), actionsAt: new Map(), strategyTable: new Map() };
  const w = Object.create(api);
  for (const k of Object.keys(caches)) {
    w[k] = p => {
      const key = Array.isArray(p) ? p.join(',') : String(p), c = caches[k];
      if (c.has(key)) return c.get(key);
      const t = now();
      let v, err;
      try { v = api[k](p); } catch (e) { err = e; }
      stats.missMs += now() - t; stats.misses++;
      if (err) throw err;
      c.set(key, v); return v;
    };
  }
  return { api: w, stats };
}
// post-clock reads allowed: 10% of the clocked ms + 50 ms
export const postReadsOk = (postMs, clockedMs) => postMs <= 0.1 * clockedMs + 50;
