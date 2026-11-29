// Harness worker for bench/menu-speed.js: hosts the SHIPPED createWorkerHandler, verifies with frozen-br after the clock stops.
import { createWorkerHandler } from '/js/postflop/worker.js';
import { bestResponse } from '/tools/score/frozen-br.js';
let spot = null, lastJob = null, lastDone = null, handle = null;
const post = (m, t) => self.postMessage(m, t || []);
self.onmessage = e => {
  const m = e.data;
  if (m.cmd === 'init') {
    spot = m.spot; lastJob = lastDone = null;
    handle = createWorkerHandler((x, t) => { if (x && x.done === true) lastDone = x; post(x, t); }, { onJobFinished(j) { lastJob = j; } });
    post({ inited: true }); return;
  }
  if (m.cmd === 'verify') {
    const r = { ok: false };
    try {
      r.iterEqual = lastJob.solver.iterations === lastDone.iter;
      r.frozenBr = bestResponse(lastJob.solver, { board: spot.fixture.board, ranges: spot.fixture.ranges }).exploit;
      r.ok = true;
    } catch (err) { r.err = String(err.stack || err).slice(0, 400); }
    post({ verified: true, id: m.id, r }); return;
  }
  handle(m);
};
