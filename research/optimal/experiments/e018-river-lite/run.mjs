// E018: does a lighter river fix the missing river? (decides D34; see LEDGER.md E018 for the frozen bar)
//
// E004 showed the library's depth-limited flop (no river betting) leaks 1.73% of pot, and a full tree with river betting
// does not fit at real ranges (resolve-cost/: 3-20 GB per flop, Int32 offsets overflow). Candidate spec "lite": the full
// tree, but the river menu is one 66% bet, no raises, no all-in (sizes.byBoard[5]). Same 12 spots, ranges and full game
// as E004 (../e004-missing-river/spots.mjs); E004's `full` rows are the baseline.
//   lite  : solve the lite tree (CFR to 0.05% of pot of its own game), export every flop decision node's strategy.
//   flopX : the full game with player X's FLOP nodes locked to the lite strategy; the other player best-responds.
// Gain of Y = Y's value in flopX minus Y's value in full, % of pot, interval from NashConv terms (as E004).
//   node run.mjs sched <workdir> [maxWorkers=8] [memBudgetGB=5]   (resumable)
//   node run.mjs job <workdir> <kind> <line> <flop>
//   node run.mjs analyse
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { createSolver, estimateSolve } from '../../../../js/postflop/solver.js';
import { spot, ALL } from '../e004-missing-river/spots.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RESULTS = process.env.E018_RESULTS || path.join(HERE, 'results.jsonl');
const BASE = path.join(HERE, '../e004-missing-river/results.jsonl');
const SMOKE = !!process.env.E018_SMOKE;
const LITE_TARGET = 0.05, LITE_CAP = SMOKE ? 100 : 4000;
const FULL_TARGET = 0.03, FULL_CAP = SMOKE ? 100 : 2500, FULL_HOURS = 3;
const SPOTS = SMOKE ? [['SRP', 'Qs8s3s']] : ALL.filter(([, f]) => !['9h8c6d', 'KdQcJh'].includes(f));
const liteSizes = sz => ({ ...sz, byBoard: { 5: { bet: sz.bet.slice(), raise: [], allin: false, maxBets: 1 } } });
const spec = s => ({ board: s.board, pot: s.pot, stack: s.stack, ranges: s.ranges, sizes: s.sizes, maxMemoryBytes: 8e9 });

function flopPaths(solver) {
  const out = [];
  (function walk(p) {
    const info = solver.nodeInfo(p);
    if (info.type !== 'action') return;
    out.push({ path: p.slice(), player: info.player });
    const k = solver.actionsAt(p).length;
    for (let a = 0; a < k; a++) walk([...p, a]);
  })([]);
  return out;
}
function solveLoop(S, target, cap, hours, every) {
  const t0 = Date.now(); let ex = Infinity; const trace = [];
  while (S.iterations < cap && Date.now() - t0 < hours * 3600e3) {
    S.step(every); ex = S.exploitability(); trace.push([S.iterations, +ex.toFixed(5), Math.round((Date.now() - t0) / 1000)]);
    if (ex <= target) break;
  }
  return { ex, trace, seconds: (Date.now() - t0) / 1000 };
}
function runJob(work, kind, line, flop) {
  const s = spot(line, flop), id = `${line}-${flop}`;
  if (kind === 'lite') {
    const S = createSolver({ ...spec(s), sizes: liteSizes(s.sizes), depthLimited: false });
    const r = solveLoop(S, LITE_TARGET, LITE_CAP, FULL_HOURS, 50);
    const nodes = flopPaths(S), keys = [], chunks = []; let off = 0;
    for (const n of nodes) { const t = S.strategyTable(n.path); keys.push({ key: n.path.join('.'), player: n.player, k: t.k, off }); chunks.push(t.probs); off += t.probs.length; }
    const buf = new Float32Array(off); let o = 0; for (const c of chunks) { buf.set(c, o); o += c.length; }
    fs.writeFileSync(path.join(work, `${id}.lite.bin`), Buffer.from(buf.buffer));
    fs.writeFileSync(path.join(work, `${id}.lite.json`), JSON.stringify(keys));
    return { kind, line, flop, combos: S.combos, pot: s.pot, memMB: Math.round(S.memoryBytes / 1e6), iterations: S.iterations, exploitPct: r.ex, seconds: r.seconds, lockNodes: keys.length, trace: r.trace };
  }
  const X = +kind.slice(-1);
  const keys = JSON.parse(fs.readFileSync(path.join(work, `${id}.lite.json`)));
  const b = fs.readFileSync(path.join(work, `${id}.lite.bin`)), buf = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
  const lockStrategy = {};
  for (const k of keys) if (k.player === X) lockStrategy[k.key] = buf.subarray(k.off, k.off + 1326 * k.k);
  const S = createSolver({ ...spec(s), depthLimited: false, lockStrategy });
  const r = solveLoop(S, FULL_TARGET, FULL_CAP, FULL_HOURS, 50);
  const ev = S.evs(), br = S.bestResponseValues();
  return { kind, line, flop, X, combos: S.combos, pot: s.pot, memMB: Math.round(S.memoryBytes / 1e6), lockedNodes: Object.keys(lockStrategy).length,
    iterations: S.iterations, exploitPct: r.ex, seconds: r.seconds, ev, br, rssMB: Math.round(process.memoryUsage().rss / 1e6), trace: r.trace };
}
const read = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
function done() { return new Set(read(RESULTS).map(r => `${r.kind}|${r.line}|${r.flop}`)); }

async function sched(work, maxW = 8, budgetGB = 5) {
  fs.mkdirSync(work, { recursive: true });
  const have = done(), est = {};
  for (const [l, f] of SPOTS) est[`${l}|${f}`] = estimateSolve({ ...spec(spot(l, f)), depthLimited: false }).memoryBytes;
  const jobs = [];
  for (const phase of [1, 2]) for (const [l, f] of SPOTS) for (const kind of phase === 1 ? ['lite'] : ['flop0', 'flop1']) {
    if (have.has(`${kind}|${l}|${f}`)) continue;
    jobs.push({ kind, l, f, gb: (kind === 'lite' ? 0.5 : 2) * est[`${l}|${f}`] / 1e9 + 0.2, needsLite: kind !== 'lite' });
  }
  const liteDone = new Set([...have].filter(k => k.startsWith('lite|')).map(k => k.slice(5)));
  let running = [], usedGB = 0, lastStart = 0, pump;
  const availGB = () => +(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))[1]) / 1048576;
  const tick = setInterval(() => pump(), 60e3);
  const log = m => console.log(`${new Date().toISOString()} ${m}`);
  log(`${jobs.length} jobs to run, budget ${budgetGB} GB, ${maxW} workers`);
  await new Promise(resolve => {
    pump = () => {
      if (!jobs.length && !running.length) { clearInterval(tick); return resolve(); }
      for (let i = 0; i < jobs.length && running.length < maxW; i++) {
        const j = jobs[i];
        if (j.needsLite && !liteDone.has(`${j.l}|${j.f}`)) continue;
        if (Date.now() - lastStart < 90e3) break;
        if (usedGB + j.gb > budgetGB && running.length) continue;
        if (availGB() - j.gb < (running.length ? -1 : -2)) continue;
        lastStart = Date.now(); jobs.splice(i--, 1); usedGB += j.gb; running.push(j);
        log(`start ${j.kind} ${j.l} ${j.f} (~${j.gb.toFixed(1)} GB, ${usedGB.toFixed(1)} GB ours, ${availGB().toFixed(1)} GB available)`);
        const ch = spawn(process.execPath, ['--max-old-space-size=12288', fileURLToPath(import.meta.url), 'job', work, j.kind, j.l, j.f], { stdio: ['ignore', 'pipe', 'inherit'] });
        let out = '';
        ch.stdout.on('data', d => { out += d; });
        ch.on('close', code => {
          running = running.filter(x => x !== j); usedGB -= j.gb;
          const line = out.trim().split('\n').pop();
          if (code === 0 && line) { fs.appendFileSync(RESULTS, line + '\n'); if (j.kind === 'lite') liteDone.add(`${j.l}|${j.f}`); log(`done ${j.kind} ${j.l} ${j.f}`); }
          else log(`FAILED ${j.kind} ${j.l} ${j.f} (exit ${code})`);
          pump();
        });
      }
    };
    pump();
  });
  log('all jobs finished');
  analyse();
}

export function analyse() {
  const rows = read(RESULTS), base = read(BASE);
  const get = (src, kind, l, f) => src.find(r => r.kind === kind && r.line === l && r.flop === f);
  const per = [];
  for (const [l, f] of SPOTS) {
    const F = get(base, 'full', l, f); if (!F) continue;
    for (const X of [0, 1]) {
      const R = get(rows, 'flop' + X, l, f); if (!R) continue;
      const Y = 1 - X, P = F.pot, D = get(base, 'flop' + X, l, f);
      const g = 100 * (R.ev[Y] - F.ev[Y]) / P, lo = 100 * (-R.br[X] - F.br[Y]) / P, hi = 100 * (R.br[Y] + F.br[X]) / P;
      per.push({ line: l, flop: f, locked: X ? 'IP' : 'OOP', gainer: Y ? 'IP' : 'OOP', gainPct: +g.toFixed(4), lo: +lo.toFixed(4), hi: +hi.toFixed(4),
        dlGainPct: D ? +(100 * (D.ev[Y] - F.ev[Y]) / P).toFixed(4) : null, lockExploit: R.exploitPct });
    }
  }
  const s = {}, m = a => a.reduce((x, y) => x + y, 0) / a.length;
  for (const who of ['OOP', 'IP']) {
    const xs = per.filter(p => p.gainer === who); if (!xs.length) continue;
    s[who] = { n: xs.length, meanGainPct: +m(xs.map(x => x.gainPct)).toFixed(4), meanLo: +m(xs.map(x => x.lo)).toFixed(4), meanHi: +m(xs.map(x => x.hi)).toFixed(4),
      dlMeanGainPct: +m(xs.filter(x => x.dlGainPct != null).map(x => x.dlGainPct)).toFixed(4), worst: xs.slice().sort((a, b) => b.gainPct - a.gainPct)[0] };
  }
  const larger = ['OOP', 'IP'].filter(w => s[w]).sort((a, b) => s[b].meanGainPct - s[a].meanGainPct)[0];
  if (larger) {
    const L = s[larger], halfW = (L.meanHi - L.meanLo) / 2;
    s.decision = { player: larger, meanGainPct: L.meanGainPct, interval: [L.meanLo, L.meanHi], complete: s.OOP?.n === SPOTS.length && s.IP?.n === SPOTS.length,
      verdict: L.meanLo <= 0.5 && L.meanHi > 0.5 && halfW > 0.1 ? 'UNCLEAR (solve longer)' : L.meanGainPct <= 0.5 ? 'PASS (lite river is the library spec)' : 'FAIL (lite river is not enough)' };
  }
  fs.writeFileSync(path.join(HERE, 'summary.json'), JSON.stringify({ spots: SPOTS.length, rows: per, summary: s }, null, 1));
  console.log(JSON.stringify(s, null, 1));
}

const [cmd, ...a] = process.argv.slice(2);
if (cmd === 'job') { const r = runJob(a[0], a[1], a[2], a[3]); console.log(JSON.stringify(r)); }
else if (cmd === 'sched') await sched(a[0], +(a[1] || 8), +(a[2] || 5));
else if (cmd === 'analyse') analyse();
