// Pilot night for the v3 flop recipe (research/optimal/LIBRARY-V3.md) on the native core: one solve at a time on
// every core, most valuable (line share x flop weight) first. Writes <out>/<line>/<flop>.json, write-once, in the
// v2 file shape with a full stamp (recipe, input shas, commit, core sha), so a later accept step can take the
// files if the frozen v3 spec equals this recipe. Nothing here is read by the app.
//   node tools/native/night.mjs [--deadline 06:30] [--threads 14] [--target 0.5] [--secs 1500] [--limit N]
//   --target is the larger player's gain in % of pot (DECISIONS D3 + D4), the number the accept bar reads.
//   A flop that does not fit in memory is not dropped: the next one that fits goes first; if none near the top fits, the night waits.
//                               [--out data/club-flop-lib-v3-pilot] [--plan tools/solve9/plan.json] [--lines A,B]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { estimateSolve } from '../../js/postflop/solver.js';
import { canonicalFlop, parseCard } from '../../js/flop-lib.js';
import { lineRanges, solverRanges, LIVE_FLOP_SIZES } from '../solve9/lines8.js';
import { RAKE, PINNED, inputShas, quantRow } from '../solve9/run.js';
import { solveNative } from './solve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const NATIVE = ['tools/native/solve.c', 'tools/native/tree.mjs', 'tools/native/solve.mjs', 'tools/native/night.mjs', 'tools/native/build.sh'];
const MENU = [0.33, 0.66, 1.25];
const LITE_RIVER = { bet: [0.66], raise: [], allin: false, maxBets: 1 };
export const RECIPE = 'v3-draft-2026-12-19';
/** The v3 draft recipe for a line: lite river (D7, D34); 33/66/125 flop menu for IP, and for OOP in limped pots (D8). */
export function v3Spec(line) {
  const limped = /-LMP$/.test(line);
  return { depthLimited: false, sizes: { ...LIVE_FLOP_SIZES, betBy: [limped ? MENU : [0.66], MENU], betByBoards: [3], byBoard: { 5: LITE_RIVER } } };
}
export function v3Input(line, acts, flop) {
  const lr = lineRanges(acts.split(','));
  const board = [0, 2, 4].map(i => parseCard(flop.slice(i, i + 2)));
  return { lr, input: { board, pot: lr.pot, stack: lr.stack, ranges: solverRanges(lr, board), rake: RAKE, ...v3Spec(line) } };
}
// Stored decisions, as tools/solve9/run.js storeNodes: the root, its children, and the check-child's children.
export function storeNodes(s) {
  const out = [], want = [[]];
  const root = s.actionsAt([]);
  root.forEach((a, i) => want.push([i]));
  const ci = root.findIndex(a => a.type === 'check');
  if (ci >= 0) s.actionsAt([ci]).forEach((a, i) => want.push([ci, i]));
  for (const p of want) {
    const acts = s.actionsAt(p); if (!acts || acts.length < 1) continue;
    const t = s.strategyTable(p); if (!t) continue;
    const k = t.k, combos = [], q = [];
    for (let i = 0; i < 1326; i++) {
      const row = Array.from(t.probs.subarray(i * k, i * k + k));
      if (row.some(Number.isNaN)) continue;
      combos.push(i); q.push(...quantRow(row));
    }
    out.push({ path: p, player: t.player, actions: acts.map(a => ({ type: a.type, amount: +a.amount.toFixed(4) })),
      combos: Buffer.from(Uint16Array.from(combos).buffer).toString('base64'), q: Buffer.from(Uint8Array.from(q)).toString('base64') });
  }
  return out;
}
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
const memAvailGB = () => +/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))[1] / 1048576;

async function main() {
  const planFile = path.resolve(ROOT, arg('plan', 'tools/solve9/plan.json'));
  const OUT = path.resolve(ROOT, arg('out', 'data/club-flop-lib-v3-pilot'));
  const threads = +arg('threads', 14), target = +arg('target', 0.5), secs = +arg('secs', 1500), limit = +arg('limit', 1e9);
  const only = arg('lines', null) ? arg('lines', '').split(',') : null;
  const [hh, mm] = arg('deadline', '06:30').split(':').map(Number);
  const dl = new Date(); dl.setHours(hh, mm, 0, 0); if (dl.getTime() < Date.now()) dl.setDate(dl.getDate() + 1);
  const dirty = git('status', '--porcelain', '--', ...PINNED, ...NATIVE);
  if (dirty) { console.error('refusing to run: pinned or native files differ from HEAD:\n' + dirty); process.exit(2); }
  execFileSync(path.join(ROOT, 'tools/native/build.sh'), { stdio: 'inherit' });
  const commit = git('rev-parse', 'HEAD'), shas = inputShas(), coreSha = sha('tools/native/solve.c'), treeSha = sha('tools/native/tree.mjs');
  const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
  const share = Object.fromEntries(plan.lines.map(l => [l.line, l.share]));
  const jobs = plan.jobs.filter(j => !only || only.includes(j.line)).map(j => ({ ...j, value: (share[j.line] || 0) * j.w }))
    .sort((a, b) => b.value - a.value || (a.line + a.flop < b.line + b.flop ? -1 : 1));
  fs.mkdirSync(OUT, { recursive: true });
  const log = m => { const line = `${new Date().toISOString()} ${m}`; console.log(line); fs.appendFileSync(path.join(OUT, 'night.log'), line + '\n'); };
  log(`start commit ${commit.slice(0, 8)} recipe ${RECIPE} core ${coreSha.slice(0, 8)} threads ${threads} target ${target} secs ${secs} deadline ${dl.toString()}`);
  let done = 0, waited = 0;
  const HEADROOM_GB = 4, WINDOW = 200, WAIT_MS = 60e3; /* leave room for the rest of the machine; look this far down the value order before waiting */
  const queue = jobs.filter(j => !fs.existsSync(path.join(OUT, j.line, j.flop + '.json')));
  const next = () => {
    const free = memAvailGB();
    for (let i = 0; i < Math.min(WINDOW, queue.length);) {
      const job = queue[i];
      try {
        if (canonicalFlop([0, 2, 4].map(i => parseCard(job.flop.slice(i, i + 2)))).key !== job.flop) throw new Error('bad plan flop');
        job.needGB ??= estimateSolve(v3Input(job.line, job.acts, job.flop).input).storedFloats * 4 / 1e9;
      } catch (e) { log(`fail ${job.line} ${job.flop}: ${e.message}`); queue.splice(i, 1); continue; }
      if (job.needGB + HEADROOM_GB <= free) return queue.splice(i, 1)[0];
      i++;
    }
    return null;
  };
  while (queue.length && done < limit) {
    if (Date.now() > dl.getTime() - 60e3) { log('deadline reached'); break; }
    const job = next();
    if (!job) {
      if (waited++ % 30 === 0) log(`waiting: ${memAvailGB().toFixed(1)} GB free, none of the next ${Math.min(WINDOW, queue.length)} flops fits`);
      await new Promise(r => setTimeout(r, WAIT_MS)); continue;
    }
    const dir = path.join(OUT, job.line), file = path.join(dir, job.flop + '.json');
    let r, lr, spec;
    try {
      const v = v3Input(job.line, job.acts, job.flop); lr = v.lr; spec = v3Spec(job.line);
      const left = Math.max(30, Math.min(secs, (dl.getTime() - Date.now()) / 1000 - 30));
      r = await solveNative(v.input, { dir: OUT, threads, target: -1, gainTarget: target, secs: left, check: 10, maxIters: 3000 });
    } catch (e) { log(`fail ${job.line} ${job.flop}: ${e.message}`); continue; }
    /* files are write-once and accept refuses one over the bar, so saving a miss would block the flop for good */
    if (r.maxGain > target) { log(`missed ${job.line} ${job.flop}: larger gain ${r.maxGain.toFixed(3)}% after ${r.secs.toFixed(0)}s, not saved`); continue; }
    const stamp = {
      recipe: RECIPE, commit, inputs: shas, core: 'native', coreSha, treeSha, line: job.line, acts: job.acts, flop: job.flop, pot: lr.pot, stack: lr.stack,
      rake: { ...RAKE }, sizes: spec.sizes, depthLimited: false, seed: 'deterministic (no RNG, no sampling)',
      seconds: +(r.secs + r.exportSecs).toFixed(1), iterations: r.iterations, exploitPct: +r.exploit.toFixed(4), nashConvPct: +r.nashConv.toFixed(4), maxGainPct: +r.maxGain.toFixed(4),
      checks: r.checks, threads: r.threads, arenaGB: r.arenaGB, host: os.hostname(), finished: new Date().toISOString(), targetHit: r.maxGain <= target,
    };
    const body = { v: 1, stamp, line: job.line, acts: job.acts, flop: job.flop, pot: lr.pot, stack: lr.stack, oop: lr.oop, ip: lr.ip, nodes: storeNodes(r) };
    fs.mkdirSync(dir, { recursive: true });
    const tmp = file + `.tmp${process.pid}`;
    fs.writeFileSync(tmp, JSON.stringify(body));
    try { fs.linkSync(tmp, file); } catch { log(`exists, not overwritten: ${file}`); }
    fs.unlinkSync(tmp);
    done++;
    log(`${job.line} ${job.flop} ${stamp.seconds}s it ${r.iterations} larger gain ${r.maxGain.toFixed(3)}% ${r.arenaGB.toFixed(1)} GB (${done} done)`);
  }
  log(`exit, ${done} solved, ${waited} min spent waiting for memory`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
