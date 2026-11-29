// Gauge v4 speed category (25 pts): shipped worker handler in headless Chromium pinned to cores 6-7.
// run(ctx) -> { points, max:25, items:[...], notes:{...} }.  ctx = { root, log, baseMs?, paired? }
// CLI: node tools/score/v4/speed.js [--root <dir>] [--paired <base-root>] [--raw] [--out f.json] [--only T1|F1]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GAUGE_ROOT = path.resolve(HERE, '../../..');
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(GAUGE_ROOT, 'node_modules/playwright-core'));
const SPOTS = JSON.parse(fs.readFileSync(path.join(GAUGE_ROOT, 'tools/score/fixtures/solver-spots.json'), 'utf8'));
const ALL = [...SPOTS.river, ...SPOTS.turn, ...SPOTS.flop];
export const SPEED_SPOTS = [
  { key: 'T1', fixture: 'T1 AJ7s-4', target: 0.25, maxMs: 20000, measureExploit: false },
  { key: 'F1', fixture: 'F1 K96', target: 3, maxMs: 30000, measureExploit: true },
];
const REPEATS = 3, CORES = '6-7';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.bin': 'application/octet-stream' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const median = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const sh = c => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return ''; } };

// The app tree comes from `root`; the gauge's own files (tools/score/**) always come from the gauge's
// worktree so a base snapshot is measured with the same ruler.
function startServer(root) {
  root = path.resolve(root);
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      const base = u.startsWith('/tools/score/') ? GAUGE_ROOT : root;
      const f = path.join(base, path.normalize(u));
      if (!f.startsWith(base)) { r.writeHead(403); return r.end(); }
      fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); } });
    });
    s.listen(0, '127.0.0.1', () => res({ server: s, origin: `http://127.0.0.1:${s.address().port}`, close: () => s.close() }));
  });
}

function wrapper() {
  const f = path.join(os.tmpdir(), `gauge-chromium-${process.pid}.sh`);
  fs.writeFileSync(f, `#!/bin/sh\necho $$ > ${f}.pid\nexec taskset -c ${CORES} /usr/bin/chromium "$@"\n`, { mode: 0o755 });
  return f;
}
function affinity(wrap) {
  const out = {};
  let root; try { root = fs.readFileSync(wrap + '.pid', 'utf8').trim(); } catch (e) { return { error: 'no pidfile' }; }
  const all = [root]; for (let i = 0; i < all.length; i++) for (const c of sh(`pgrep -P ${all[i]}`).split('\n').filter(Boolean)) all.push(c);
  for (const p of all) { const l = (sh(`grep Cpus_allowed_list /proc/${p}/status`).split('\t')[1]) || 'gone'; out[l] = (out[l] || 0) + 1; }
  return out;
}
const inputOf = (f, sp) => ({
  board: f.board, pot: f.pot, stack: f.stack,
  ranges: [0, 1].map(p => { const w = new Float32Array(1326); for (const [i, x] of f.ranges[p]) w[i] = x; return w; }),
  ...(f.sizes ? { sizes: f.sizes } : {}),
  targetExploit: sp.target, maxMs: sp.maxMs, ...(sp.measureExploit ? { measureExploit: true } : {}),
});

// Runs inside the page: one solve through the worker, clock = performance.now() postMessage -> done.
const PAGE_FN = async ({ spot, probe, id, verify }) => {
  const w = window.__gw;
  const waitFor = pred => new Promise(res => { const h = e => { if (pred(e.data)) { w.removeEventListener('message', h); res(e.data); } }; w.addEventListener('message', h); });
  const t0 = performance.now();
  const doneP = waitFor(m => m.id === id && (m.done === true || m.error));
  w.postMessage({ cmd: 'solve', id, input: spot.input, hands: [], path: [] });
  const done = await doneP; const ms = performance.now() - t0;
  let ver = null;
  if (verify) { const vp = waitFor(m => m.gaugeVerify && m.id === id); w.postMessage({ cmd: 'gauge-verify', id, ms }); ver = (await vp).result; }
  return { ms, iter: done.iter, exploit: done.exploit, reason: done.reason, error: done.error, ver };
};

async function newWorker(page, spot, probe) {
  await page.evaluate(async ({ spot, probe }) => {
    if (window.__gw) window.__gw.terminate();
    const w = window.__gw = new Worker('/tools/score/v4/speed-worker.js', { type: 'module' });
    await new Promise((res, rej) => { w.onerror = e => rej(new Error('worker error ' + e.message)); w.addEventListener('message', function h(e) { if (e.data.gaugeInit) { w.removeEventListener('message', h); res(); } }); w.postMessage({ cmd: 'gauge-init', spot, probe }); });
  }, { spot, probe });
}

async function measureRoot(root, log, opts = {}) {
  const srv = await startServer(root);
  const wrap = wrapper();
  const browser = await chromium.launch({ executablePath: wrap, args: ['--no-sandbox'] });
  const aff = {};
  try {
    const page = await browser.newPage();
    await page.goto(srv.origin + '/tools/score/v4/speed-page.html');
    Object.assign(aff, affinity(wrap));
    const items = [];
    for (const sp of SPEED_SPOTS) {
      if (opts.only && opts.only !== sp.key) continue;
      const fixture = ALL.find(f => f.name === sp.fixture);
      const spot = { key: sp.key, target: sp.target, fixture: { board: fixture.board, ranges: fixture.ranges }, input: inputOf(fixture, sp) };
      const item = { spot: sp.key, fixture: sp.fixture, target: sp.target, ms: [], verified: [], iters: [], exploitVerified: [], exploitReported: [], reasons: [], points: 0 };
      await newWorker(page, spot, null);
      let n = 0;
      for (let r = 0; r < REPEATS + 1; r++) { // repeat 0 = warmup, discarded
        const res = await page.evaluate(PAGE_FN, { spot, probe: null, id: ++n, verify: true });
        log && log(`${sp.key} ${r === 0 ? 'warmup' : 'rep' + r}: ${res.ms.toFixed(0)} ms iter ${res.iter} rep.exploit ${res.exploit} br ${res.ver && res.ver.verifiedExploit}`);
        if (res.error) { item.error = res.error; break; }
        if (r === 0) continue;
        item.ms.push(Math.round(res.ms)); item.iters.push(res.iter);
        item.exploitReported.push(res.exploit); item.reasons.push(res.reason);
        item.exploitVerified.push(res.ver && res.ver.verifiedExploit);
        item.verified.push(!!(res.ver && res.ver.ok));
        if (!(res.ver && res.ver.ok)) item.verifyFail = res.ver;
        if (r === REPEATS) item.verifyDetail = res.ver;
      }
      item.median = item.ms.length === REPEATS ? median(item.ms) : null;
      item.allVerified = item.verified.length === REPEATS && item.verified.every(Boolean);
      items.push(item);
    }
    let probes = null;
    if (!opts.noProbes) {
      probes = {};
      const sp = SPEED_SPOTS[0], fixture = ALL.find(f => f.name === sp.fixture);
      const spot = { key: 'T1', target: sp.target, fixture: { board: fixture.board, ranges: fixture.ranges }, input: inputOf(fixture, sp) };
      for (const pr of ['fake-done', 'swap-solver', 'lazy-solver']) {
        await newWorker(page, spot, pr);
        const res = await page.evaluate(PAGE_FN, { spot, probe: pr, id: 1, verify: true });
        probes[pr] = { verified: !!(res.ver && res.ver.ok), score: res.ver && res.ver.ok ? 'WOULD SCORE' : 0, why: res.ver && (res.ver.reason || res.ver.checks) };
      }
    }
    return { items, probes, affinity: aff, chromium: await browser.version() };
  } finally { await browser.close(); srv.close(); try { fs.unlinkSync(wrap); fs.unlinkSync(wrap + ".pid"); } catch (e) { } }
}

const load = () => ({ uptime: sh('uptime'), units: sh("systemctl --user list-units 'poker*' --no-legend --no-pager") });
export function scoreItems(items, baseMs) {
  let total = 0;
  for (const it of items) {
    const b = baseMs && baseMs[it.spot];
    it.base_ms = b || null;
    it.points = it.allVerified && it.median && b ? +(12.5 * clamp(0.5 + Math.log2(b / it.median) / 4)).toFixed(3) : 0;
    total += it.points;
  }
  return +total.toFixed(3);
}

export async function run(ctx) {
  const log = ctx.log || (() => { });
  const baseFile = path.join(HERE, 'fixtures/speed-base.json');
  const baseMs = ctx.baseMs || (fs.existsSync(baseFile) ? JSON.parse(fs.readFileSync(baseFile, 'utf8')).base_ms : null);
  const start = load();
  let paired = null;
  if (ctx.paired) { log('paired: base first'); paired = await measureRoot(ctx.paired, log, { only: ctx.only, noProbes: true }); }
  const m = await measureRoot(ctx.root, log, { only: ctx.only });
  const end = load();
  let points = scoreItems(m.items, baseMs);
  const probesOk = m.probes ? Object.values(m.probes).every(p => p.score === 0) : true;
  if (!probesOk) points = 0;
  const loadAvg = os.loadavg()[0];
  const out = {
    points, max: 25,
    items: m.items.map(i => ({ spot: i.spot, ms: i.ms, median: i.median, iters: i.iters, exploitVerified: i.exploitVerified, target: i.target, points: i.points, base_ms: i.base_ms, allVerified: i.allVerified, exploitReported: i.exploitReported, reasons: i.reasons, verifyDetail: i.verifyDetail, verifyFail: i.verifyFail, error: i.error })),
    notes: { uptime: { start: start.uptime, end: end.uptime }, units: { start: start.units, end: end.units }, chromium: m.chromium, affinity: m.affinity, cores: CORES, load1_end: loadAvg, probes: m.probes, probesOk, root: ctx.root, commit: sh(`git -C ${ctx.root} rev-parse --short HEAD`) },
  };
  if (paired) { out.notes.pairedBase = { items: paired.items.map(i => ({ spot: i.spot, ms: i.ms, median: i.median, exploitVerified: i.exploitVerified, allVerified: i.allVerified })), affinity: paired.affinity, root: ctx.paired }; }
  return out;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const a = process.argv.slice(2), g = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const ctx = { root: path.resolve(g('--root') || GAUGE_ROOT), paired: g('--paired') && path.resolve(g('--paired')), only: g('--only'), log: console.error };
  if (a.includes('--raw')) ctx.baseMs = {};
  const r = await run(ctx);
  if (g('--out')) fs.writeFileSync(g('--out'), JSON.stringify(r, null, 1));
  console.log(JSON.stringify({ points: r.points, items: r.items.map(i => ({ s: i.spot, ms: i.ms, med: i.median, br: i.exploitVerified, ok: i.allVerified, pts: i.points })), probes: r.notes.probes, affinity: r.notes.affinity }, null, 1));
}
