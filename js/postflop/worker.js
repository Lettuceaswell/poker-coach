// Web Worker wrapper around the postflop solver.
//
// Load as a module worker:
//   new Worker(new URL('./js/postflop/worker.js', import.meta.url), { type: 'module' })
//
// Messages in:
//   { cmd: 'solve', id, input, hands: [comboIdx...], path }   start a solve
//       (any solve already running is stopped first)
//   { cmd: 'watch', id, hands, path }   change what the updates report
//   { cmd: 'stop', id }                 stop; a final done:true update follows
//   { cmd: 'ranges', id, rid, acts }    -> { rid, ranges: [oop, ip] } (1326 each)
//   { cmd: 'detail', id, rid, acts, hero }   one decision node, live or finished
//       -> { rid, path, approx, player, actions, probs, range, oppRange, values }
//       probs: Float32Array(1326 * k), combo-major (probs[combo * k + a]),
//         average strategy, NaN for combos not in the acting player's range
//         (zero weight or blocked; same rule as strategies[].probs === null)
//       range / oppRange: Float32Array(1326) reach-weighted ranges of the
//         acting player and the other player at the node
//       values: solver.actionValues(path, hero) (EV in BB per action relative
//         to folding now; see solver.js), or null (no hero / not in range)
//       -> { rid, error } if the job is unknown or acts end off a decision
//       node. The typed-array buffers are transferred. Cost: one
//       average-strategy pass below the node for one player.
// Messages out (about every 200 ms, and once more with done: true):
//   { id, iter, exploit, exploitIter, done, reason, elapsedMs, depthLimited,
//     memoryBytes, path, actions, strategies: { comboIdx: { actions, probs } } }
//   { id, error }   if the input is rejected (bad board, over memory, ...)
//
// `exploit` is the last exact exploitability (% of the root pot) and
// `exploitIter` the iteration it was measured at; it is null until the first
// measurement. On river and turn solves a measurement costs about one
// iteration and runs on a cadence that keeps it near 20% of the time. On a
// depth-limited flop one measurement blocks for seconds (no updates, no stop
// meanwhile; the first call also builds the exact leaf matrices), so it is
// off unless input.measureExploit === true (then every >= 1.5 s, and >= 6x its own cost), and those
// solves run to maxMs with exploit: null.
// Stops at exploit <= input.targetExploit (default 0.3) or input.maxMs
// (default 15000). `probs` is null for a combo that is not in the acting
// player's range at that node (zero weight, or blocked by the board).
//
// The glue is thin so Node can drive the same code: createWorkerHandler(post)
// returns the onmessage function; tools/postflop-test.js uses it directly.

import { createSolver, DEFAULT_SIZES } from './solver.js';
import { maxGainPct } from './gain.js';
import { wasmReady, wasmState } from './wasm-loader.js';
import * as ot from './offtree.js'; // circular with offtree.js (it imports mapActs); both only call each other at run time

const REPORT_MS = 200;
const SLICE_MS = 40;

// Yield to the event loop between slices so 'stop' messages get through.
const yieldNow = typeof setImmediate === 'function'
  ? fn => setImmediate(fn)
  : typeof MessageChannel === 'function'
    ? (() => {
      const ch = new MessageChannel();
      const queue = [];
      ch.port1.onmessage = () => { const fn = queue.shift(); if (fn) fn(); };
      return fn => { queue.push(fn); ch.port2.postMessage(0); };
    })()
    : fn => setTimeout(fn, 0);

// Map real actions this street ({ type, amount } with amount = total put in this
// street, BB) to the solver's nearest actions. Bets/raises snap to the closest size
// by log ratio; 'approx' flags anything more than 35% off.
export function mapActs(solver, acts) {
  const path = [];
  let approx = false;
  for (const a of acts || []) {
    const opts = solver.actionsAt(path);
    if (!opts.length) break;
    let k = -1;
    if (a.type === 'fold') k = opts.findIndex(o => o.type === 'fold');
    else if (a.type === 'check' || a.type === 'call') k = opts.findIndex(o => o.type === 'check' || o.type === 'call');
    else {
      let best = Infinity;
      opts.forEach((o, i) => {
        if (!['bet', 'raise', 'allin'].includes(o.type)) return;
        const d = a.allIn && o.type === 'allin' ? -1 : Math.abs(Math.log(a.amount / o.amount));
        if (d < best) { best = d; k = i; }
      });
      if (k >= 0 && best > Math.log(1.35)) approx = true;
      if (k < 0) { k = opts.findIndex(o => o.type === 'call' || o.type === 'check'); approx = true; }
    }
    if (k < 0) { approx = true; break; }
    path.push(k);
  }
  return { path, approx };
}

export function createWorkerHandler(post, opts) {
  const onJobFinished = opts && typeof opts.onJobFinished === 'function' ? opts.onJobFinished : null; // observer hook (gauge v4); the app passes none
  const jobs = new Map();
  const finished = new Map(); // id -> job, kept for lookups after the solve stops

  function snapshot(job, done, reason) {
    const { solver } = job;
    const msg = {
      id: job.id, iter: solver.iterations, exploit: job.exploit, exploitIter: job.exploitIter,
      done, elapsedMs: Math.round(performance.now() - job.t0), depthLimited: solver.depthLimited,
      memoryBytes: solver.memoryBytes, path: job.path, actions: [], strategies: {},
    };
    if (reason) msg.reason = reason;
    msg.approx = !!job.approx;
    try {
      const actions = solver.actionsAt(job.path);
      msg.actions = actions;
      const info = solver.nodeInfo(job.path);
      msg.player = info && info.type !== 'chance' ? info.player : null;
      for (const h of job.hands) msg.strategies[h] = { actions, probs: solver.strategyAt(job.path, h) };
    } catch (e) {
      msg.pathError = String(e.message || e);
    }
    return msg;
  }

  function measure(job) {
    const a = performance.now();
    job.exploit = maxGainPct(job.solver); // DECISIONS D3: the larger player's gain, not the mean
    job.exploitIter = job.solver.iterations;
    job.exploitCost = performance.now() - a;
    job.lastExploitAt = performance.now();
  }

  function finish(job, reason) {
    if (job.finished) return;
    job.finished = true;
    jobs.delete(job.id);
    finished.set(job.id, job);
    while (finished.size > 3) finished.delete(finished.keys().next().value);
    const msg = snapshot(job, true, reason);
    if (onJobFinished) { try { onJobFinished(job, msg); } catch (e) { /* observer only */ } }
    post(msg);
  }

  function run(job) {
    if (job.stopped) return finish(job, 'stopped');
    const { solver, input } = job;
    const sliceEnd = performance.now() + SLICE_MS;
    do {
      const a = performance.now();
      solver.step(1);
      const dt = performance.now() - a;
      job.iterMs = job.iterMs ? 0.8 * job.iterMs + 0.2 * dt : dt;
    } while (performance.now() < sliceEnd);
    const now = performance.now();
    const elapsed = now - job.t0;
    // Exploitability cadence: guess the cost before the first measurement
    // (depth-limited flops also build their exact leaf matrices then).
    const cost = job.exploitCost ?? job.iterMs * (solver.depthLimited ? 5 : 1.2);
    // Depth-limited flop: a measurement is ~5-10 iterations on the WASM path (leaf matrices cached),
    // so measure every >= 0.5 s and keep it under ~15% of the time (gap >= 6x the measured cost; was 1.5 s, and every >= 5 s when it cost seconds).
    // The first guess is ~5 iterations so the first measure lands early; stop rule is unchanged (measured exploit <= target).
    const gap = solver.depthLimited ? Math.max(500, 6 * cost) : 4 * cost;
    if (job.measureOn && now - job.lastExploitAt >= gap && elapsed + cost < job.maxMs) measure(job);
    if (job.exploit != null && job.exploit <= job.target) return finish(job, 'target');
    if (elapsed >= job.maxMs) {
      // A final measurement if it is cheap relative to the budget.
      if (job.measureOn && cost < 0.25 * job.maxMs && job.exploitIter !== solver.iterations) measure(job);
      return finish(job, 'time');
    }
    if (now - job.lastPost >= REPORT_MS) { job.lastPost = now; post(snapshot(job, false)); }
    yieldNow(() => run(job));
  }

  return function onMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    // The WASM backend compiles asynchronously in the browser: hold messages (in order) until it is decided.
    if (!wasmState.settled) { wasmReady.then(() => onMessage(msg)); return; }
    if (msg.cmd === 'solve') {
      for (const j of jobs.values()) j.stopped = true;
      let solver;
      try {
        solver = createSolver(msg.input);
      } catch (e) {
        post({ id: msg.id, error: String(e.message || e) });
        return;
      }
      const input = msg.input || {};
      const t0 = performance.now();
      const mapped = msg.acts ? mapActs(solver, msg.acts) : { path: msg.path || [], approx: false };
      const job = {
        id: msg.id, solver, input, t0, lastPost: t0, lastExploitAt: t0,
        hands: msg.hands || [], path: mapped.path, approx: mapped.approx || !!input.carriedApprox,
        target: input.targetExploit ?? 0.3, maxMs: input.maxMs ?? 15000,
        exploit: null, exploitIter: null, exploitCost: null, iterMs: 0,
        stopped: false, finished: false,
        measureOn: !solver.depthLimited || input.measureExploit === true,
      };
      jobs.set(msg.id, job);
      yieldNow(() => run(job));
    } else if (msg.cmd === 'watch') {
      const job = jobs.get(msg.id) || finished.get(msg.id);
      if (job) {
        if (msg.hands) job.hands = msg.hands;
        if (msg.acts) { const m = mapActs(job.solver, msg.acts); job.path = m.path; job.approx = m.approx || !!(job.input && job.input.carriedApprox); }
        else if (msg.path) job.path = msg.path;
        if (job.finished) post(snapshot(job, true, 'lookup'));
      }
    } else if (msg.cmd === 'ranges') {
      // ranges at the end of a street, for the next street's solve
      const job = jobs.get(msg.id) || finished.get(msg.id);
      if (!job) { post({ rid: msg.rid, ranges: null }); return; }
      try {
        const { path, approx } = mapActs(job.solver, msg.acts);
        // D32: a line snapped to the tree (or carried from one) stays "approx" on the next street
        post({ rid: msg.rid, ranges: [job.solver.rangeAt(path, 0), job.solver.rangeAt(path, 1)], approx: !!approx || !!(job.input && job.input.carriedApprox) });
      } catch (e) { post({ rid: msg.rid, ranges: null, error: String(e.message || e) }); }
    } else if (msg.cmd === 'detail') {
      const job = jobs.get(msg.id) || finished.get(msg.id);
      if (!job) { post({ rid: msg.rid, error: `no job ${msg.id}` }); return; }
      if (msg.offtree !== false && isOffTreeLine(job, msg.acts)) { offtreeDetail(job, msg).then(done => { if (!done) onDetail(job, msg); }); return; }
      onDetail(job, msg);
    } else if (msg.cmd === 'stop') {
      const job = jobs.get(msg.id);
      if (job) job.stopped = true;
    }
  };

  // Off-tree bot bet (x-offtree, VAL-OFF-001): re-solve at the exact size (pseudo-harmonic translation when the budget cannot
  // pay for it) via offtree.js respond(); answers like 'detail'. Resolves false when the line is on-tree (caller answers as before).
  // synchronous gate (on-tree answers stay synchronous): the line ends in a bet/raise whose size is off the job's tree
  function isOffTreeLine(job, acts) {
    const last = acts && acts[acts.length - 1];
    if (!last || !(last.type === 'bet' || last.type === 'raise')) return false;
    try { return ot.isOffTree(job.solver, acts); } catch (e) { return false; }
  }

  async function offtreeDetail(job, msg) {
    try {
      const input = job.input || {};
      const street = input.board && input.board.length === 5 ? 'river' : input.board && input.board.length === 4 ? 'turn' : 'flop';
      const puts = [0, 0]; let p = 0, nBets = 0;
      for (const a of msg.acts) {
        if (a.type === 'bet' || a.type === 'raise') { puts[p] = a.amount; nBets++; } else if (a.type === 'call') puts[p] = puts[1 - p];
        p = 1 - p;
      }
      const last = msg.acts[msg.acts.length - 1];
      if (!(last.type === 'bet' || last.type === 'raise') || msg.acts.length < 1) return false;
      const spot = { street, board: input.board, pot: input.pot, stack: input.stack, ranges: input.ranges, line: msg.acts, sizes: { ...DEFAULT_SIZES, ...(input.sizes || {}) },
        subgame: { bets: puts, toAct: p, nBets } };
      if (!ot.isOffTree(job.solver, msg.acts)) return false;
      const key = JSON.stringify([msg.acts, msg.budgetMs ?? null, !!msg.forceFallback, msg.maxIters ?? null]);
      job.offtreeCache = job.offtreeCache || new Map();
      let res = job.offtreeCache.get(key);
      if (!res) {
        res = await ot.respond(spot, { budgetMs: msg.budgetMs ?? (street === 'river' ? ot.OFFTREE_BUDGET_MS.river : ot.OFFTREE_BUDGET_MS.other),
          forceFallback: !!msg.forceFallback, maxIters: msg.maxIters, rootSolver: job.solver, yieldFn: () => new Promise(r => yieldNow(r)) });
        job.offtreeCache = new Map([[key, res]]);
      }
      const tab = res.strategyTable([]);
      const s = res.meta.solver;
      const range = s ? s.rangeAt([], tab.player) : job.solver.rangeAt(mapActs(job.solver, msg.acts).path, tab.player);
      const oppRange = s ? s.rangeAt([], 1 - tab.player) : job.solver.rangeAt(mapActs(job.solver, msg.acts).path, 1 - tab.player);
      const values = s && msg.hero != null ? s.actionValues([], msg.hero) : null;
      const { solver: _drop, ...meta } = res.meta;
      post({ rid: msg.rid, path: [], approx: meta.mode === 'translate', offtree: meta, player: tab.player, actions: res.actionsAt([]),
        probs: tab.probs, range, oppRange, values });
      return true;
    } catch (e) { post({ rid: msg.rid, error: String(e.message || e) }); return true; }
  }

  function onDetail(job, msg) {
    {
      try {
        const s = job.solver;
        const { path, approx } = mapActs(s, msg.acts);
        const tab = s.strategyTable(path);
        if (!tab) { post({ rid: msg.rid, path, approx, error: 'not a decision node' }); return; }
        const range = s.rangeAt(path, tab.player), oppRange = s.rangeAt(path, 1 - tab.player);
        const values = msg.hero == null ? null : s.actionValues(path, msg.hero);
        post({
          rid: msg.rid, path, approx, player: tab.player, actions: s.actionsAt(path),
          probs: tab.probs, range, oppRange, values,
        }, [tab.probs.buffer, range.buffer, oppRange.buffer]);
      } catch (e) { post({ rid: msg.rid, error: String(e.message || e) }); }
    }
  }
}

// Browser worker glue (not taken in Node or on the main thread).
if (typeof WorkerGlobalScope !== 'undefined' && typeof self !== 'undefined' && self instanceof WorkerGlobalScope) {
  const handle = createWorkerHandler((m, transfer) => self.postMessage(m, transfer || []));
  self.onmessage = e => handle(e.data);
}
