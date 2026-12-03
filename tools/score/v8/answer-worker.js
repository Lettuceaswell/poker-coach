// worker_threads: answers engine jobs through the HOOKS API only. job = {spot, opts, toy?:{policySpec, ranges}} -> brAnswer result (+ms)
import { parentPort, workerData } from 'node:worker_threads';
import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { makePolicy } from './toy.js';
let mod = null, err = null;
try { mod = await import(pathToFileURL(path.join(workerData.root, 'js/postflop/poolbr.js')).href); } catch (e) { err = 'cannot load js/postflop/poolbr.js: ' + String(e.message).split('\n')[0]; }
parentPort.on('message', ({ id, job }) => {
  try {
    if (err) throw new Error(err);
    if (typeof mod.brAnswer !== 'function') throw new Error('poolbr.js has no brAnswer');
    const opts = { pool: 'clubwpt', ...job.opts };
    if (job.toy) { opts.villainRanges = job.toy.ranges; opts.policy = makePolicy(job.toy.policySpec); }
    const t0 = Date.now(); const r = mod.brAnswer(job.spot, opts);
    parentPort.postMessage({ id, result: { ...r, ms: r.ms ?? Date.now() - t0 } });
  } catch (e) { parentPort.postMessage({ id, error: String(e.message || e) }); }
});
