// WASM SIMD backend for the postflop solver hot loops (wasm/kernels.ts).
// Original AssemblyScript kernels; no b-inary/postflop-solver code.
//
// Init is async in the browser (fetch + compile), so `wasmReady` resolves when
// the backend is decided; the worker handler (worker.js) holds every message
// until then, so no solve runs before it. In Node (file: URLs) it completes
// synchronously at import. (Top-level await would drop messages posted to a
// module worker before its onmessage is set.)
// Fallback to the pure-JS path (same results) when: SIMD is unsupported, the
// .wasm fetch/compile fails (route blocked, offline without cache), or
// POKER_WASM=0 / globalThis.__POKER_WASM_OFF is set.
const FORCE_OFF = false; // test hook: tools/wasm-browser-test.js flips this in the served copy

// Tiny module with one v128 instruction: valid only when SIMD is supported.
const SIMD_PROBE = Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11);

export const wasmState = { backend: 'js', module: null, reason: 'not initialised', settled: false };

/** 'wasm-simd' or 'js': which backend new solves use. */
export function solverBackend() { return wasmState.backend; }

async function init() {
  try {
    const env = typeof process !== 'undefined' && process.env ? process.env.POKER_WASM : undefined;
    if (FORCE_OFF || globalThis.__POKER_WASM_OFF || env === '0') { wasmState.reason = 'forced off'; return; }
    if (typeof WebAssembly !== 'object' || !WebAssembly.validate(SIMD_PROBE)) { wasmState.reason = 'no WASM SIMD'; return; }
    const url = new URL('../../wasm/kernels.wasm', import.meta.url);
    if (url.protocol === 'file:') {
      const fs = process.getBuiltinModule && process.getBuiltinModule('node:fs');
      wasmState.module = fs ? new WebAssembly.Module(fs.readFileSync(url)) : await WebAssembly.compile((await import('node:fs')).readFileSync(url));
    } else {
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      wasmState.module = await WebAssembly.compile(await res.arrayBuffer());
    }
    wasmState.backend = 'wasm-simd'; wasmState.reason = 'ok';
  } finally { wasmState.settled = true; } // sync paths (Node, forced off) settle before import returns
}
export const wasmReady = init().catch(e => {
  wasmState.backend = 'js'; wasmState.module = null; wasmState.reason = 'load failed: ' + (e && e.message || e);
}).then(() => {
  if (wasmState.backend === 'js') console.warn('[postflop] WASM backend off, using pure-JS solver:', wasmState.reason);
  else if (typeof process === 'undefined') console.log('[postflop] WASM backend: wasm-simd');
});

const BASE = 64; // keep address 0 free
/**
 * Arena over one fixed-size WebAssembly.Memory (never grown, so views stay
 * valid). Returns null if the backend is off or the memory cannot be made.
 * alloc functions return typed-array views, or null when the arena is full.
 */
export function createArena(bytes) {
  if (wasmState.backend !== 'wasm-simd') return null;
  try {
    const pages = Math.min(32767, Math.ceil((bytes + BASE + 65536) / 65536)); /* wasm32 pointers are signed i32: an arena past 2 GB overflows (-2147479888, 2026-12-19). Past the cap, take() returns null and the rest falls back to JS buffers. */
    const memory = new WebAssembly.Memory({ initial: pages });
    const inst = new WebAssembly.Instance(wasmState.module, { env: { memory } });
    const buf = memory.buffer, size = buf.byteLength;
    let top = BASE;
    const take = (n, sz, Ctor) => {
      const start = (top + 15) & ~15, end = start + n * sz;
      if (end > size) return null;
      top = end;
      return new Ctor(buf, start, n);
    };
    return {
      k: inst.exports, buf,
      f64: n => take(n, 8, Float64Array), f32: n => take(n, 4, Float32Array),
      i32: n => take(n, 4, Int32Array), u8: n => take(n, 1, Uint8Array),
      has: a => a.buffer === buf,
      used: () => top, size,
    };
  } catch (e) { return null; }
}
