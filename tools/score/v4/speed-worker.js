// Gauge v4 speed worker (gauge-owned). Hosts the SHIPPED createWorkerHandler from /js/postflop/worker.js
// (and so the shipped solver and whatever WASM path it picks) and drives it with the app's `solve` /
// `detail` protocol. The observer hook onJobFinished only captures the job; all verification runs on a
// later { cmd:'gauge-verify' } message, i.e. outside the page's clock (which stops at the done message).
// Messages in (besides the app's): { cmd:'gauge-init', probe?, spot } ; { cmd:'gauge-verify', id }
import { createWorkerHandler } from '/js/postflop/worker.js';
import { bestResponse } from '/tools/score/frozen-br.js';
import { materialize, postReadsOk } from '/tools/score/v4/lazy.js';

let probe = null, spot = null, lastJob = null, lastDone = null, handle = null, details = new Map();
const post = (m, t) => self.postMessage(m, t || []);

// Optional pinned-tree + strategy-validity hook, filled by tools/score/v4/tree-pin.js (a-gauge-core).
// Expected: export async function verify(solver, spot, input) -> { ok:boolean, detail? }
async function treePinCheck(solver, input) {
  let m;
  try { m = await import('/tools/score/v4/tree-pin.js'); } catch (e) { return { ok: true, hooked: false, detail: 'tree-pin.js not present yet' }; }
  const fn = m.verify || m.treePinCheck;
  if (!fn) return { ok: true, hooked: false, detail: 'tree-pin.js has no verify export' };
  const r = await fn(solver, spot, input);
  return { hooked: true, ...(typeof r === 'boolean' ? { ok: r } : r) };
}

function makeHandler() {
  const wrapped = (m, t) => {
    if (m && m.rid !== undefined && (m.probs || m.error)) details.set(m.rid, { ...m, probs: m.probs ? m.probs.slice() : m.probs }); // copy: the originals are transferred (detached) by post
    if (m && m.done === true) lastDone = m;
    post(m, t);
  };
  if (probe === 'fake-done') {
    // lying handler: reports done immediately with a fake exploit, never solves
    return msg => { if (msg && msg.cmd === 'solve') wrapped({ id: msg.id, iter: 1, exploit: 0.0001, exploitIter: 1, done: true, reason: 'target', elapsedMs: 0, strategies: {}, actions: [] }); };
  }
  const real = createWorkerHandler(wrapped, {
    onJobFinished(job) {
      lastJob = job;
      if (probe === 'swap-solver') job = lastJob = { ...job, solver: self.__longer || job.solver };
      if (probe === 'lazy-solver') { // solving deferred into the first read: reports the claimed iteration count, solves for 1.5 s when first read
        const real = job.solver; let solved = false;
        const lazy = () => { if (!solved) { solved = true; const t = performance.now(); while (performance.now() - t < 1500) { /* stands in for the deferred solve; counters stay honest so only the read-time rule can catch it */ } } };
        const px = Object.create(real);
        for (const k of ['nodeInfo', 'actionsAt', 'strategyTable']) px[k] = p => { lazy(); return real[k](p); };
        lastJob = { ...job, solver: px };
      }
    },
  });
  return real;
}

function actsFor(solver, path) {
  const acts = []; let p = [];
  for (const k of path) { const o = solver.actionsAt(p)[k]; acts.push({ type: o.type, amount: o.amount, allIn: o.type === 'allin' }); p = p.concat(k); }
  return acts;
}
// first decision nodes in BFS order
function decisionPaths(solver, want) {
  const out = [], q = [[]];
  while (q.length && out.length < want * 4) {
    const p = q.shift(); let info;
    try { info = solver.nodeInfo(p); } catch (e) { continue; }
    if (!info || info.type === 'chance' || info.type === 'showdown' || info.type === 'runout' || info.type === 'fold') continue;
    if (!solver.strategyTable(p)) continue;
    out.push(p);
    const n = solver.actionsAt(p).length;
    for (let k = 0; k < n && k < 3; k++) q.push(p.concat(k));
  }
  return out;
}

async function verify(id, clockedMs) {
  const res = { ok: false, checks: {} };
  const job = lastJob;
  if (!job || !job.solver || !lastDone || lastDone.id !== id) { res.reason = 'no captured job for this done message'; return res; }
  const raw = job.solver;
  // Lazy-work rule: every read the verification needs goes through a caching wrapper that times cache misses; the shipped
  // handler's own `detail` reads are timed too. Post-clock read time must be <= 10% of the clocked ms + 50 ms.
  const mat = materialize(raw), s = mat.api;
  let handlerReadMs = 0;
  const itersBefore = raw.iterations;
  // 1. cross-checks against the posted done message
  res.checks.iterEqual = raw.iterations === lastDone.iter;
  const root = s.nodeInfo([]);
  const inp = spot.input;
  res.checks.rootMatches = !!root && Math.abs(root.pot - inp.pot) < 1e-9 && (root.stack === undefined || Math.abs(root.stack - inp.stack) < 1e-9 || Math.abs((root.stack + 0) - inp.stack) < 1e-6);
  res.rootInfo = { pot: root && root.pot, stack: root && root.stack, potIn: inp.pot, stackIn: inp.stack };
  // detail messages (real protocol) vs solver.strategyTable
  const paths = decisionPaths(s, 3);
  let matched = 0; const tried = [];
  const h = handle;
  let rid = 1000;
  for (const p of paths) {
    if (matched >= 3) break;
    const r = ++rid;
    const th = performance.now();
    h({ cmd: 'detail', id, rid: r, acts: actsFor(s, p) });
    handlerReadMs += performance.now() - th;
    const d = details.get(r); details.delete(r);
    const tab = s.strategyTable(p);
    if (!d || d.error || !tab || JSON.stringify(d.path) !== JSON.stringify(p)) { tried.push({ p, skip: d && d.error || 'path mismatch' }); continue; }
    let eq = d.probs.length === tab.probs.length;
    for (let i = 0; eq && i < d.probs.length; i++) { const a = d.probs[i], b = tab.probs[i]; if (!(a === b || (a !== a && b !== b))) eq = false; }
    tried.push({ p, eq }); if (eq) matched++; else { matched = -100; break; }
  }
  res.checks.detailPaths = matched; res.detailTried = tried.length;
  res.checks.detailEqual = matched >= 3;
  // 2. pinned tree + strategy validity (hook)
  const tp = await treePinCheck(s, inp); res.checks.treePin = tp.ok; res.treePin = tp;
  // 3. frozen BR on the same solver object
  const fb = bestResponse(s, { board: spot.fixture.board, ranges: spot.fixture.ranges }).exploit;
  res.verifiedExploit = fb; res.limit = spot.target * 1.05;
  res.checks.brOk = fb <= res.limit;
  res.checks.noExtraIters = raw.iterations === itersBefore;
  res.readMs = Math.round(mat.stats.missMs + handlerReadMs); res.clockedMs = Math.round(clockedMs || 0);
  res.checks.readsOk = clockedMs > 0 && postReadsOk(mat.stats.missMs + handlerReadMs, clockedMs);
  res.ok = Object.values(res.checks).every(v => v === true || (typeof v === 'number'));
  res.ok = res.checks.readsOk && res.checks.iterEqual && res.checks.rootMatches && res.checks.detailEqual && res.checks.treePin && res.checks.brOk && res.checks.noExtraIters;
  return res;
}

self.onmessage = async e => {
  const m = e.data;
  if (m && m.cmd === 'gauge-init') {
    probe = m.probe || null; spot = m.spot; lastJob = lastDone = null; details.clear();
    if (probe === 'swap-solver') {
      // a separately created, longer-solved solver handed back through the hook
      const { createSolver } = await import('/js/postflop/solver.js');
      const sv = createSolver(m.spot.input); sv.step(400); self.__longer = sv;
    }
    handle = makeHandler(); post({ gaugeInit: true }); return;
  }
  if (m && m.cmd === 'gauge-verify') {
    let r; try { r = await verify(m.id, m.ms); } catch (err) { r = { ok: false, reason: String(err.stack || err).slice(0, 500) }; }
    post({ gaugeVerify: true, id: m.id, result: r }); return;
  }
  if (handle) handle(m);
};
