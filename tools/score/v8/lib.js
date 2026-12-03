// Gauge v8 shared helpers (node only). Frozen with the ruler.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const importRoot = (root, rel) => import(pathToFileURL(path.join(root, rel)).href);
export const exists = (root, rel) => fs.existsSync(path.join(root, rel));
export const here = (rel) => path.join(HERE, rel);
export const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
export const sd = (xs) => { const m = mean(xs); return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, xs.length - 1)); };
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const round = (x, d = 3) => (x == null || !isFinite(x) ? x : +x.toFixed(d));
export const log = (...a) => process.stderr.write(a.join(' ') + '\n');
export const CORES = Math.max(1, +(process.env.V8_WORKERS || 0) || Math.min(8, os.availableParallelism ? os.availableParallelism() : 8));

// Run jobs on a pool of worker_threads running `file`. Each worker gets workerData and replies {id,result}|{id,error} to {id,job}.
// Returns {run(job)->Promise, close()}. A job that exceeds timeoutMs rejects (the worker is replaced).
export function workerPool(file, workerData, n = CORES, timeoutMs = 120000) {
  const idle = [], queue = []; let nextId = 1, closed = false; const all = new Set();
  const spawn = () => {
    const w = new Worker(file, { workerData, execArgv: [] }); all.add(w); w.cur = null;
    w.on('message', (m) => { const c = w.cur; if (!c) return; clearTimeout(c.t); w.cur = null; m.error ? c.rej(new Error(m.error)) : c.res(m.result); free(w); });
    w.on('error', (e) => { const c = w.cur; w.cur = null; if (c) { clearTimeout(c.t); c.rej(e); } all.delete(w); if (!closed) free(spawn()); });
    return w;
  };
  const free = (w) => { const q = queue.shift(); if (q) start(w, q); else idle.push(w); };
  const start = (w, q) => { const id = nextId++; w.cur = { res: q.res, rej: q.rej, t: setTimeout(() => { w.cur = null; q.rej(new Error('job timeout')); all.delete(w); w.terminate(); if (!closed) free(spawn()); }, timeoutMs) }; w.postMessage({ id, job: q.job }); };
  for (let i = 0; i < n; i++) idle.push(spawn());
  return {
    run: (job) => new Promise((res, rej) => { const q = { job, res, rej }; const w = idle.pop(); w ? start(w, q) : queue.push(q); }),
    close: () => { closed = true; for (const w of all) w.terminate(); },
  };
}
