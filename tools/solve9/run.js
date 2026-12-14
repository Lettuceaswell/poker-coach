// Overnight flop-library runner (one process per core; jobs are claimed with exclusive-create files, so any
// number of runners can share one plan). Writes data/club-flop-lib/<spec8>/<line>/<flop>.json, write-once.
//   node tools/solve9/run.js --plan tools/solve9/plan.json --runner 3 [--deadline 04:40] [--secs 90] [--target 0.3]
// Refuses to start when the solver/tree/spec/input files differ from HEAD (solves run from a committed state).
// Every file carries a stamp; tools/solve9/accept.js (a separate code path) decides what enters the manifest.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createSolver, solverBackend } from '../../js/postflop/solver.js';
import { canonicalFlop, parseCard } from '../../js/flop-lib.js';
import { lineRanges, solverRanges, LIVE_FLOP_SIZES, preflopSha } from './lines8.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
export const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');
// Files whose content decides a solve. Must be clean vs HEAD before a run; their sha256 goes in every stamp.
export const PINNED = ['SOLVE-SPEC.md', 'js/postflop/solver.js', 'js/postflop/eval7.js', 'js/postflop/wasm-loader.js', 'wasm/kernels.wasm',
  'js/postflop-coach.js', 'js/coach.js', 'js/preflop-tree.js', 'js/flop-lib.js', 'data/preflop-8.bin.gz', 'data/eq169.bin',
  'tools/solve9/run.js', 'tools/solve9/lines8.js',
  // limp lines (acts with 'l'): ranges from the pool preflop file on the limp-aware tree, limp rate from the pool lock
  'data/preflop-8-pool.bin.gz', 'js/preflop-pool.js', 'js/preflop-limp.js', 'tools/pool-lock.js', 'js/bots.js'];

// ClubWPT rake (SOLVE-SPEC.md section 1/3): 5% of the pot, cap 6 BB at 0.05/0.10, floored to whole chips (0.1 BB),
// paid by the winner; the uncalled part of a bet is not raked. Same object the live phone solve passes at the ClubWPT table.
export const RAKE = Object.freeze({ pct: 0.05, capBB: 6, chipBB: 0.1 });
export function inputShas() { const o = {}; for (const f of PINNED) o[f] = sha(f); return o; }

function git(...a) { return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim(); }

// Quantise a probability row to integers summing to exactly 255 (largest remainder).
export function quantRow(p) {
  const s = p.reduce((a, b) => a + b, 0) || 1, raw = p.map(x => (x / s) * 255), q = raw.map(Math.floor);
  let left = 255 - q.reduce((a, b) => a + b, 0);
  const order = raw.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]);
  for (let j = 0; left > 0; j++, left--) q[order[j % order.length][1]]++;
  return q;
}

// Stored decision nodes: the root, its children, and the check-child's children (every first flop decision of
// each player: OOP lead, IP vs check, IP vs bet/jam, OOP vs a stab/jam after checking).
function storeNodes(s) {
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

export function solveOne({ acts, flop, secs, target, deadlineMs, checkEvery = 10 }) {
  const lr = lineRanges(acts.split(','));
  const board = [0, 2, 4].map(i => parseCard(flop.slice(i, i + 2)));
  const ranges = solverRanges(lr, board);
  const s = createSolver({ board, pot: lr.pot, stack: lr.stack, ranges, sizes: LIVE_FLOP_SIZES, rake: RAKE, maxMemoryBytes: 650e6 });
  const t0 = Date.now(); let it = 0, ex = Infinity, lastCheck = t0, checks = [];
  const stopAt = Math.min(t0 + secs * 1000, deadlineMs);
  while (Date.now() < stopAt) {
    s.step(5); it += 5;
    if (Date.now() - lastCheck >= checkEvery * 1000) {
      ex = s.exploitability(); lastCheck = Date.now(); checks.push([+((lastCheck - t0) / 1000).toFixed(1), it, +ex.toFixed(4)]);
      if (ex <= target) break;
    }
  }
  ex = s.exploitability();
  const nashConv = s.nashConv();
  const took = (Date.now() - t0) / 1000;
  return { lr, nodes: storeNodes(s), iterations: s.step(0), exploit: ex, nashConv, secs: took, checks };
}

async function main() {
  const planFile = path.resolve(ROOT, arg('plan', 'tools/solve9/plan.json'));
  const runner = +arg('runner', 0), secs = +arg('secs', 90), target = +arg('target', 0.3);
  const [hh, mm] = arg('deadline', '04:40').split(':').map(Number);
  const dl = new Date(); dl.setHours(hh, mm, 0, 0); if (dl.getTime() < Date.now() - 6 * 3600e3) dl.setDate(dl.getDate() + 1);
  const deadlineMs = dl.getTime();
  // committed-state guard
  const dirty = git('status', '--porcelain', '--', ...PINNED, path.relative(ROOT, planFile));
  if (dirty) { console.error('refusing to run: pinned files differ from HEAD:\n' + dirty); process.exit(2); }
  const commit = git('rev-parse', 'HEAD');
  const shas = inputShas(), specSha = shas['SOLVE-SPEC.md'], spec8 = specSha.slice(0, 8);
  const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
  const OUT = path.join(ROOT, 'data/club-flop-lib', spec8);
  const CLAIMS = path.join(ROOT, 'tools/solve9/claims', spec8);
  fs.mkdirSync(CLAIMS, { recursive: true });
  const log = (m) => { const line = `${new Date().toISOString()} r${runner} ${m}`; console.log(line); fs.appendFileSync(path.join(ROOT, 'tools/solve9/run.log'), line + '\n'); };
  log(`start commit ${commit.slice(0, 8)} spec ${spec8} backend ${solverBackend()} secs ${secs} target ${target} deadline ${dl.toString()}`);
  let done = 0;
  for (const job of plan.jobs) {
    if (Date.now() > deadlineMs - 20e3) { log('deadline reached'); break; }
    const dir = path.join(OUT, job.line), file = path.join(dir, job.flop + '.json');
    if (fs.existsSync(file)) continue;
    try { fs.closeSync(fs.openSync(path.join(CLAIMS, `${job.line}~${job.flop}`), 'wx')); } catch { continue; } // someone else has it
    if (canonicalFlop([0, 2, 4].map(i => parseCard(job.flop.slice(i, i + 2)))).key !== job.flop) { log(`bad plan flop ${job.flop}`); continue; }
    let r;
    try { r = solveOne({ acts: job.acts, flop: job.flop, secs, target, deadlineMs }); }
    catch (e) { log(`fail ${job.line} ${job.flop}: ${e.message}`); continue; }
    const stamp = {
      specSha, commit, inputs: shas, line: job.line, acts: job.acts, flop: job.flop, pot: r.lr.pot, stack: r.lr.stack,
      rake: { ...RAKE, note: 'winner pays floor(min(5% pot, 6 BB)) to 0.1 BB; uncalled bet not raked; same as the live ClubWPT phone solve' }, sizes: LIVE_FLOP_SIZES,
      depthLimited: true, seed: 'deterministic (no RNG; fixed leaf-sample rotation)', seconds: +r.secs.toFixed(1),
      iterations: r.iterations, exploitPct: +r.exploit.toFixed(4), nashConvPct: +r.nashConv.toFixed(4), checks: r.checks, backend: solverBackend(),
      host: os.hostname(), runner, finished: new Date().toISOString(), deadlineHit: Date.now() >= deadlineMs,
    };
    const body = { v: 1, stamp, line: job.line, acts: job.acts, flop: job.flop, pot: r.lr.pot, stack: r.lr.stack, oop: r.lr.oop, ip: r.lr.ip, nodes: r.nodes };
    fs.mkdirSync(dir, { recursive: true });
    const tmp = file + `.tmp${process.pid}`;
    fs.writeFileSync(tmp, JSON.stringify(body));
    try { fs.linkSync(tmp, file); } catch (e) { log(`exists, not overwritten: ${file}`); } // link fails if file exists: write-once
    fs.unlinkSync(tmp);
    done++;
    log(`${job.line} ${job.flop} ${r.secs.toFixed(0)}s it ${r.iterations} exploit ${r.exploit.toFixed(3)}% (${done} this runner)`);
  }
  log(`exit, ${done} solved`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
