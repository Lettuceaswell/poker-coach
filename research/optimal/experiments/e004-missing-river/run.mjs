// E004: what the missing river costs (DECISIONS D7). See LEDGER.md E004 for the frozen bar.
//
// Per spot (spots.mjs: 2 lines x 6 flops, ranges thinned to 60-100 combos a side, unraked):
//   dl    : solve the flop depth-limited, as the library does (live tree, sampled leaves), tight; save its strategy
//           at every flop and turn node of both players (every real turn card) as lock tables.
//   full  : the full game: same ranges, same bet menu on every street, river betting open (depthLimited: false).
//   flopX : the full game with player X's FLOP nodes locked to the dl strategy (input.lockStrategy); X's turn and
//           river nodes and all of the other player's nodes are solved by CFR inside the full tree. This is what the
//           app shows (flop answers come from a depth-limited solve; turn answers from a fresh turn solve with river
//           betting) and it decides D7 (phase 1).
//   lockX : (phase 2, NEXT-RUN's wording, reported) X's flop AND turn nodes locked; X's river solved by CFR.
// The other player's gain from the lock = its EV in lockX minus its EV in full (zero-sum, so equal to X's loss),
// with a rigorous interval from each solve's own best-response values (see analyse()).
//
//   node run.mjs sched <workdir> [maxWorkers=8] [memBudgetGB=3.8]   (resumable: skips jobs already in results.jsonl)
//   node run.mjs job <workdir> <kind> <line> <flop>                  (one job; prints one JSON line)
//   node run.mjs analyse [results.jsonl]
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { createSolver, estimateSolve } from '../../../../js/postflop/solver.js';
import { spot, ALL } from './spots.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RESULTS = process.env.E004_RESULTS || path.join(HERE, 'results.jsonl');
const SMOKE = !!process.env.E004_SMOKE; /* tiny caps, for a pipeline check only */
const DL_TARGET = 0.05, DL_CAP = SMOKE ? 500 : 40000;           /* depth-limited flop: % of pot (mean gain), iteration cap */
const FULL_TARGET = 0.03, FULL_CAP = SMOKE ? 100 : 2500, LOCK_CAP = SMOKE ? 100 : 600; /* lockX gains are far from the bar (smoke: 7-10% of pot) */        /* full-tree solves */
const FULL_HOURS = 3;                              /* wall cap per full-tree solve */
const SPOTS = SMOKE ? [['SRP', 'Qs8s3s']] : ALL.filter(([, f]) => !['9h8c6d', 'KdQcJh'].includes(f)); /* 12 spots: 6 textures x 2 lines */

const spec = s => ({ board: s.board, pot: s.pot, stack: s.stack, ranges: s.ranges, sizes: s.sizes, maxMemoryBytes: 8e9 });
const pct = (s, bb) => 100 * bb / s.pot;

/* every decision node of a solver's tree (real cards at chance nodes): { path, player, street } */
function decisionPaths(solver, nBoard) {
  const out = [];
  (function walk(p, street) {
    const info = solver.nodeInfo(p);
    if (info.type === 'chance') { for (const c of info.cards) walk([...p, c], street + 1); return; }
    if (info.type !== 'action') return;
    out.push({ path: p.slice(), player: info.player, street });
    const k = solver.actionsAt(p).length;
    for (let a = 0; a < k; a++) walk([...p, a], street);
  })([], nBoard);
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
  if (kind === 'dl') {
    const S = createSolver(spec(s));
    const r = solveLoop(S, DL_TARGET, DL_CAP, 2, 500);
    const ev = S.evs(), br = S.bestResponseValues();
    const nodes = decisionPaths(S, 3), keys = [], chunks = []; let off = 0;
    for (const n of nodes) { const t = S.strategyTable(n.path); keys.push({ key: n.path.join('.'), player: n.player, street: n.street, k: t.k, off }); chunks.push(t.probs); off += t.probs.length; }
    const buf = new Float32Array(off); let o = 0; for (const c of chunks) { buf.set(c, o); o += c.length; }
    fs.writeFileSync(path.join(work, `${id}.dl.bin`), Buffer.from(buf.buffer));
    fs.writeFileSync(path.join(work, `${id}.dl.json`), JSON.stringify(keys));
    return { kind, line, flop, combos: S.combos, iso: S.isomorphism, pot: s.pot, stack: s.stack, iterations: S.iterations, exploitPct: r.ex, seconds: r.seconds,
      ev, br, gainPct: [pct(s, br[0] - ev[0]), pct(s, br[1] - ev[1])], lockNodes: keys.length, trace: r.trace };
  }
  let lockStrategy, X = null;
  if (kind !== 'full') {
    X = +kind.slice(-1); const streets = kind.startsWith('lock') ? [3, 4] : [3];
    const keys = JSON.parse(fs.readFileSync(path.join(work, `${id}.dl.json`)));
    const b = fs.readFileSync(path.join(work, `${id}.dl.bin`)), buf = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
    lockStrategy = {};
    for (const k of keys) if (k.player === X && streets.includes(k.street)) lockStrategy[k.key] = buf.subarray(k.off, k.off + 1326 * k.k);
  }
  const S = createSolver({ ...spec(s), depthLimited: false, lockStrategy });
  const r = solveLoop(S, FULL_TARGET, kind.startsWith('lock') ? LOCK_CAP : FULL_CAP, FULL_HOURS, 50);
  const ev = S.evs(), br = S.bestResponseValues();
  return { kind, line, flop, X, combos: S.combos, iso: S.isomorphism, pot: s.pot, stack: s.stack, memMB: Math.round(S.memoryBytes / 1e6),
    lockedNodes: lockStrategy ? Object.keys(lockStrategy).length : 0, iterations: S.iterations, exploitPct: r.ex, seconds: r.seconds, ev, br,
    rssMB: Math.round(process.memoryUsage().rss / 1e6), trace: r.trace };
}

function done() {
  if (!fs.existsSync(RESULTS)) return new Set();
  return new Set(fs.readFileSync(RESULTS, 'utf8').split('\n').filter(Boolean).map(l => { const r = JSON.parse(l); return `${r.kind}|${r.line}|${r.flop}`; }));
}

async function sched(work, maxW = 8, budgetGB = 3.8) {
  fs.mkdirSync(work, { recursive: true });
  const have = done();
  const est = {};
  for (const [l, f] of SPOTS) { const s = spot(l, f); est[`${l}|${f}`] = estimateSolve({ ...spec(s), depthLimited: false }).memoryBytes; }
  /* phase 1: dl, full, flop0, flop1 per spot; phase 2: lock0, lock1. RSS is about 2x the estimate + 0.2 GB. */
  const jobs = [];
  for (const phase of [1, 2]) for (const [l, f] of SPOTS) for (const kind of phase === 1 ? ['dl', 'full', 'flop0', 'flop1'] : ['lock0', 'lock1']) {
    if (have.has(`${kind}|${l}|${f}`)) continue;
    jobs.push({ kind, l, f, gb: kind === 'dl' ? 0.4 : (2 * est[`${l}|${f}`]) / 1e9 + 0.2, needsDl: kind !== 'dl' && kind !== 'full' });
  }
  const dlDone = new Set([...have].filter(k => k.startsWith('dl|')).map(k => k.slice(3)));
  let running = [], usedGB = 0, lastStart = 0;
  /* the machine is shared (ComfyUI ~13 GB, a re-price job): start a job only if MemAvailable covers it, allowing up to
     1 GB of cold pages to go to swap (2 GB when nothing of ours runs, so the largest spot can always start alone),
     one start per 90 s so the last job's memory shows up first, and our own total within the budget */
  const availGB = () => +(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))[1]) / 1048576;
  setInterval(() => pump(), 60e3).unref();
  let pump;
  const log = m => console.log(`${new Date().toISOString()} ${m}`);
  log(`${jobs.length} jobs to run, budget ${budgetGB} GB, ${maxW} workers`);
  await new Promise(resolve => {
    pump = () => {
      if (!jobs.length && !running.length) return resolve();
      for (let i = 0; i < jobs.length && running.length < maxW; i++) {
        const j = jobs[i];
        if (j.needsDl && !dlDone.has(`${j.l}|${j.f}`)) continue;
        if (Date.now() - lastStart < 90e3) break;
        if (usedGB + j.gb > budgetGB && running.length) continue;
        if (availGB() - j.gb < (running.length ? -1 : -2)) continue;
        lastStart = Date.now();
        jobs.splice(i--, 1); usedGB += j.gb; running.push(j);
        log(`start ${j.kind} ${j.l} ${j.f} (~${j.gb.toFixed(1)} GB, ${usedGB.toFixed(1)} GB ours, ${availGB().toFixed(1)} GB available)`);
        const ch = spawn(process.execPath, [fileURLToPath(import.meta.url), 'job', work, j.kind, j.l, j.f], { stdio: ['ignore', 'pipe', 'inherit'] });
        let out = '';
        ch.stdout.on('data', d => { out += d; });
        ch.on('close', code => {
          running = running.filter(x => x !== j); usedGB -= j.gb;
          const line = out.trim().split('\n').pop();
          if (code === 0 && line) { fs.appendFileSync(RESULTS, line + '\n'); if (j.kind === 'dl') dlDone.add(`${j.l}|${j.f}`); log(`done ${j.kind} ${j.l} ${j.f}`); }
          else log(`FAILED ${j.kind} ${j.l} ${j.f} (exit ${code})`);
          pump();
        });
      }
    };
    pump();
  });
  log('all jobs finished');
  analyse(RESULTS);
}

export function analyse(file = RESULTS) {
  const rows = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
  const get = (kind, l, f) => rows.find(r => r.kind === kind && r.line === l && r.flop === f);
  const per = [];
  for (const [l, f] of SPOTS) {
    const F = get('full', l, f), D = get('dl', l, f); if (!F) continue;
    for (const fam of ['lock', 'flop']) for (const X of [0, 1]) {
      const R = get(fam + X, l, f); if (!R) continue;
      const Y = 1 - X, P = F.pot;
      /* zero-sum: w*_Y in [-BRr_X, BR_Y] (lock solve), v*_Y in [-BR_X, BR_Y] (full solve) */
      const g = 100 * (R.ev[Y] - F.ev[Y]) / P;
      const lo = 100 * (-R.br[X] - F.br[Y]) / P, hi = 100 * (R.br[Y] + F.br[X]) / P;
      per.push({ fam, line: l, flop: f, locked: X ? 'IP' : 'OOP', gainer: Y ? 'IP' : 'OOP', gainPct: +g.toFixed(4), lo: +lo.toFixed(4), hi: +hi.toFixed(4),
        dlGainPct: D ? +D.gainPct[Y].toFixed(4) : null, fullExploit: F.exploitPct, lockExploit: R.exploitPct, iters: [F.iterations, R.iterations] });
    }
  }
  const summary = {};
  for (const fam of ['flop', 'lock']) {
    const s = {};
    for (const who of ['OOP', 'IP']) {
      const xs = per.filter(p => p.fam === fam && p.gainer === who);
      if (!xs.length) continue;
      const m = a => a.reduce((x, y) => x + y, 0) / a.length;
      s[who] = { n: xs.length, meanGainPct: +m(xs.map(x => x.gainPct)).toFixed(4), meanLo: +m(xs.map(x => x.lo)).toFixed(4), meanHi: +m(xs.map(x => x.hi)).toFixed(4),
        bySRP: +m(xs.filter(x => x.line === 'SRP').map(x => x.gainPct)).toFixed(4), byLMP: +m(xs.filter(x => x.line === 'LMP').map(x => x.gainPct)).toFixed(4),
        worst: xs.slice().sort((a, b) => b.gainPct - a.gainPct)[0] };
    }
    const larger = ['OOP', 'IP'].filter(w => s[w]).sort((a, b) => s[b].meanGainPct - s[a].meanGainPct)[0];
    if (larger) {
      const L = s[larger], halfW = (L.meanHi - L.meanLo) / 2;
      s.decision = { player: larger, meanGainPct: L.meanGainPct, interval: [L.meanLo, L.meanHi], complete: s.OOP?.n === SPOTS.length && s.IP?.n === SPOTS.length,
        verdict: L.meanLo <= 0.5 && L.meanHi > 0.5 && halfW > 0.1 ? 'UNCLEAR (solve longer)' : L.meanGainPct <= 0.5 ? 'KEEP' : 'FIX' };
    }
    summary[fam] = s;
  }
  const out = { spots: SPOTS.length, rows: per, summary };
  fs.writeFileSync(path.join(path.dirname(file), 'summary.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(summary, null, 1));
  return out;
}

const [cmd, ...a] = process.argv.slice(2);
if (cmd === 'job') { const r = runJob(a[0], a[1], a[2], a[3]); console.log(JSON.stringify(r)); }
else if (cmd === 'sched') await sched(a[0], +(a[1] || 8), +(a[2] || 3.8));
else if (cmd === 'analyse') analyse(a[0]);
