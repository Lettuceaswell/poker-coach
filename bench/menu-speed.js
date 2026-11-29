// Menu-speed harness (exp-speed-1): shipped js/postflop/worker.js in headless Chromium on cores 6-7, flock'd.
// Usage: flock /tmp/poker-timing.lock node bench/menu-speed.js --spot F1|T1 --sizes 66|menu|'<json>' [--root dir] [--target pct] [--out f.json]
// 1 warm-up + 3 repeats; per repeat: ms (postMessage->done), iterations, worker exploit, frozen-br exploit on the same tree.
// Run it under flock yourself: `flock /tmp/poker-timing.lock node bench/menu-speed.js ...` (chromium is pinned by taskset -c 6-7).
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http';
import { execSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const a = process.argv.slice(2), g = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const ROOT = path.resolve(g('--root', path.join(HERE, '..')));
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(ROOT, 'node_modules/playwright-core'));
const SPOTS = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/score/fixtures/solver-spots.json'), 'utf8'));
const ALL = [...SPOTS.river, ...SPOTS.turn, ...SPOTS.flop];
const NAMES = { F1: 'F1 K96', T1: 'T1 AJ7s-4' }, TARGET = { F1: 3, T1: 0.25 };
const MENU = { bet: [0.33, 0.75], raise: [3], allin: true, maxBets: 3, allinThreshold: 0.67 };
const spotKey = g('--spot', 'F1'), sz = g('--sizes', '66');
const sizes = sz === '66' ? { bet: [0.66], raise: [3] } : sz === 'menu' ? MENU : JSON.parse(sz);
const target = +g('--target', TARGET[spotKey]), REPEATS = 3;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.bin': 'application/octet-stream' };
const sh = c => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return ''; } };
const median = x => x.slice().sort((p, q) => p - q)[Math.floor(x.length / 2)];
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0])));
  if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); } });
});
await new Promise(res => srv.listen(0, '127.0.0.1', res));
const wrap = path.join(os.tmpdir(), `menu-chromium-${process.pid}.sh`);
fs.writeFileSync(wrap, `#!/bin/sh\nexec taskset -c 6-7 /usr/bin/chromium "$@"\n`, { mode: 0o755 });
const f = ALL.find(x => x.name === NAMES[spotKey]);
const input = { board: f.board, pot: f.pot, stack: f.stack, sizes,
  ranges: [0, 1].map(p => { const w = new Float32Array(1326); for (const [i, x] of f.ranges[p]) w[i] = x; return w; }),
  targetExploit: target, maxMs: 30000, measureExploit: true };
const spot = { fixture: { board: f.board, ranges: f.ranges }, input };
const uptime0 = sh('uptime');
const browser = await chromium.launch({ executablePath: wrap, args: ['--no-sandbox'] });
const out = { spot: spotKey, sizes, target, root: ROOT, commit: sh(`git -C ${ROOT} rev-parse --short HEAD`), reps: [] };
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${srv.address().port}/bench/menu-speed-page.html`);
  await page.evaluate(async spot => {
    const w = window.__w = new Worker('/bench/menu-speed-worker.js', { type: 'module' });
    await new Promise((res, rej) => { w.onerror = e => rej(new Error('worker ' + e.message)); w.addEventListener('message', function h(e) { if (e.data.inited) { w.removeEventListener('message', h); res(); } }); w.postMessage({ cmd: 'init', spot }); });
  }, spot);
  for (let r = 0; r <= REPEATS; r++) {
    const res = await page.evaluate(async ({ input, id }) => {
      const w = window.__w, wait = p => new Promise(res => { const h = e => { if (p(e.data)) { w.removeEventListener('message', h); res(e.data); } }; w.addEventListener('message', h); });
      const t0 = performance.now(), dp = wait(m => m.id === id && (m.done === true || m.error));
      w.postMessage({ cmd: 'solve', id, input, hands: [], path: [] });
      const d = await dp, ms = performance.now() - t0;
      const vp = wait(m => m.verified && m.id === id); w.postMessage({ cmd: 'verify', id });
      return { ms, iter: d.iter, exploit: d.exploit, reason: d.reason, error: d.error, ver: (await vp).r };
    }, { input, id: r + 1 });
    console.error(`${spotKey} ${r ? 'rep' + r : 'warmup'}: ${res.ms.toFixed(0)} ms iter ${res.iter} worker ${res.exploit} frozen-br ${res.ver.frozenBr} ${res.reason}`);
    if (res.error) throw new Error(res.error);
    if (r) out.reps.push({ ms: Math.round(res.ms), iter: res.iter, workerExploit: res.exploit, frozenBr: res.ver.frozenBr, reason: res.reason, iterEqual: res.ver.iterEqual });
  }
} finally { await browser.close(); srv.close(); try { fs.unlinkSync(wrap); } catch (e) { } }
out.medianMs = median(out.reps.map(x => x.ms)); out.maxFrozenBr = Math.max(...out.reps.map(x => x.frozenBr));
out.uptime = { start: uptime0, end: sh('uptime') };
if (g('--out')) fs.writeFileSync(g('--out'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out));
