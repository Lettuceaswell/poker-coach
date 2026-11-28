// WASM-backend browser check (VAL-WASM-001): node tools/wasm-browser-test.js
// Runs the solves of postflop-browser.js three ways and asserts the worker's
// backend (from its console) and the done/exploit protocol each time:
//  default    -> worker logs 'WASM backend: wasm-simd'
//  forced-off -> served wasm-loader.js has FORCE_OFF=true -> pure JS
//  blocked    -> the .wasm request is aborted -> worker logs the fallback, JS
// (original header) Browser check of js/postflop/worker.js as a module Web Worker (headless
// Chromium via playwright-core): node tools/postflop-browser.js
// Serves the repo from a throwaway local HTTP server, plus one virtual test
// page (no file is written), runs river / turn / depth-limited flop solves
// through the worker and prints what the page saw.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.wasm': 'application/wasm', '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };

const PAGE = `<!doctype html><meta charset="utf-8"><script type="module">
import { chen } from './js/cards.js';
import { comboCards, comboIndex, NUM_COMBOS } from './js/postflop/solver.js';
const C = s => s.match(/../g).map(t => '23456789TJQKA'.indexOf(t[0]) * 4 + 'shdc'.indexOf(t[1]));
function topRange(frac) {
  const sc = [];
  for (let i = 0; i < NUM_COMBOS; i++) { const [a, b] = comboCards(i); sc.push([chen([a, b]) + ((a >> 2) + (b >> 2)) / 100, i]); }
  sc.sort((x, y) => y[0] - x[0]);
  const cut = sc[Math.round(frac * NUM_COMBOS)][0];
  const w = new Float32Array(NUM_COMBOS);
  for (const [s, i] of sc) if (s >= cut) w[i] = 1;
  return w;
}
const worker = new Worker(new URL('./js/postflop/worker.js', import.meta.url), { type: 'module' });
worker.onerror = e => console.log('worker onerror', e.message, e.filename, e.lineno);
function solve(id, input, hands) {
  return new Promise(res => {
    const updates = [];
    worker.onmessage = e => {
      const m = e.data;
      if (m.id !== id) return;
      if (m.error) return res({ id, error: m.error });
      updates.push({ t: m.elapsedMs, iter: m.iter, exploit: m.exploit });
      if (m.done) res({ id, iter: m.iter, ms: m.elapsedMs, exploit: m.exploit, reason: m.reason, memoryMB: (m.memoryBytes / 1e6).toFixed(1), updates: updates.length, first: updates[0], strat: m.strategies[hands[0]] });
    };
    worker.postMessage({ cmd: 'solve', id, input, hands, path: [] });
  });
}
const ranges = [topRange(0.4), topRange(0.38)];
const hands = [comboIndex(...C('AhKh'))];
window.results = (async () => [
  await solve('river', { board: C('Ks9h6d3c2s'), pot: 10, stack: 90, ranges, targetExploit: 0.5, maxMs: 5000 }, hands),
  await solve('turn', { board: C('Ks9h6d3c'), pot: 10, stack: 90, ranges, targetExploit: 1, maxMs: 15000 }, hands),
  await solve('flop-dl', { board: C('Ks9h6d'), pot: 10, stack: 90, ranges, maxMs: 4000 }, hands),
])();
</script>`;


const MODE = { default: 0, 'forced-off': 1, blocked: 2 };
let bad = 0;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
for (const mode of Object.keys(MODE).filter(m => !process.env.MODES || process.env.MODES.split(',').includes(m))) {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    if (url === '/__postflop_test.html') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(PAGE); }
    const file = path.join(root, url);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    if (mode === 'blocked' && url.endsWith('.wasm')) { req.socket.destroy(); return; } // fetch rejects
    let body = fs.readFileSync(file);
    if (mode === 'forced-off' && url.endsWith('/wasm-loader.js')) body = Buffer.from(String(body).replace('const FORCE_OFF = false', 'const FORCE_OFF = true'));
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const logs = [];
  const page = await browser.newPage();
  page.on('pageerror', e => logs.push('page error: ' + e.message));
  page.on('console', m => logs.push('[page] ' + m.text()));
  page.on('worker', w => { w.on('console', m => logs.push('[worker] ' + m.text())); });
  await page.goto(`http://127.0.0.1:${port}/__postflop_test.html`);
  setTimeout(() => { console.log('TIMEOUT logs:', logs); process.exit(2); }, 100000).unref();
  const results = await page.evaluate(() => window.results);
  console.log(`\n== mode: ${mode}`);
  for (const l of logs) console.log('  ' + l);
  for (const r of results) console.log('  ' + JSON.stringify(r));
  const wlog = logs.filter(l => l.startsWith('[worker]')).join('\n');
  const wantWasm = mode === 'default';
  const okBackend = wantWasm ? /WASM backend: wasm-simd/.test(wlog) : /WASM backend off, using pure-JS solver/.test(wlog);
  const okSolve = results.length === 3 && results.every(r => !r.error && r.reason && r.iter > 0 && r.strat && r.strat.probs && (r.exploit != null || r.id === 'flop-dl'));
  const ok = okBackend && okSolve && !logs.some(l => l.startsWith('page error'));
  console.log(`  ${ok ? 'ok' : 'FAIL'}: backend log ${okBackend ? 'as expected' : 'WRONG'}, solves ${okSolve ? 'done with exploit protocol' : 'BAD'}`);
  if (!ok) bad++;
  await page.close(); server.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
