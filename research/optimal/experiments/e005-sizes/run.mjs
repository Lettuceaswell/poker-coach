// E005: what one flop bet size costs (DECISIONS D8). See LEDGER.md E005 for the frozen bar.
//
// Same 12 spots, ranges and full-game settings as E004 (../e004-missing-river/spots.mjs; unraked, river betting open,
// raise 3x + all-in, 3 bets a street). E004's `full` rows (both players: one 66% bet size on every street) are the baseline.
//   freeF : the same full game, but player F's FLOP bet menu is 33/66/125% of the pot (sizes.betBy + betByBoards [3]);
//           the other player keeps 66% and answers every size; both solved by CFR to 0.03% of pot. Turn and river: 66% for both.
// F's gain = F's game value with the menu minus F's game value without it (a superset of strategies, so >= 0 up to solve error),
// with a rigorous interval from each solve's best-response values (see analyse()).
//
//   node run.mjs sched <workdir> [maxWorkers=8] [memBudgetGB=5]   (resumable: skips jobs already in results.jsonl)
//   node run.mjs job <workdir> <kind> <line> <flop>
//   node run.mjs analyse [results.jsonl]
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { createSolver, estimateSolve } from '../../../../js/postflop/solver.js';
import { spot, ALL } from '../e004-missing-river/spots.mjs';
const BASE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../e004-missing-river/results.jsonl');
export const MENU = [0.33, 0.66, 1.25];

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RESULTS = process.env.E005_RESULTS || path.join(HERE, 'results.jsonl');
const SMOKE = !!process.env.E005_SMOKE; /* tiny caps, for a pipeline check only */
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
  const s = spot(line, flop), F = +kind.slice(-1);
  const betBy = [0, 1].map(p => (p === F ? MENU : s.sizes.bet));
  const S = createSolver({ ...spec(s), sizes: { ...s.sizes, betBy, betByBoards: [3] }, depthLimited: false });
  const r = solveLoop(S, FULL_TARGET, FULL_CAP, FULL_HOURS, 50);
  const ev = S.evs(), br = S.bestResponseValues();
  return { kind, line, flop, F, betBy, combos: S.combos, iso: S.isomorphism, pot: s.pot, stack: s.stack, memMB: Math.round(S.memoryBytes / 1e6),
    iterations: S.iterations, exploitPct: r.ex, seconds: r.seconds, ev, br, rssMB: Math.round(process.memoryUsage().rss / 1e6), trace: r.trace };
}

function done() {
  if (!fs.existsSync(RESULTS)) return new Set();
  return new Set(fs.readFileSync(RESULTS, 'utf8').split('\n').filter(Boolean).map(l => { const r = JSON.parse(l); return `${r.kind}|${r.line}|${r.flop}`; }));
}

async function sched(work, maxW = 8, budgetGB = 3.8) {
  fs.mkdirSync(work, { recursive: true });
  const have = done();
  const est = {};
  for (const [l, f] of SPOTS) { const s = spot(l, f); est[`${l}|${f}`] = estimateSolve({ ...spec(s), sizes: { ...s.sizes, betBy: [MENU, s.sizes.bet], betByBoards: [3] }, depthLimited: false }).memoryBytes; }
  /* phase 1: dl, full, flop0, flop1 per spot; phase 2: lock0, lock1. RSS is about 2x the estimate + 0.2 GB. */
  const jobs = [];
  for (const kind of ['free0', 'free1']) for (const [l, f] of SPOTS) {
    if (have.has(`${kind}|${l}|${f}`)) continue;
    jobs.push({ kind, l, f, gb: (2 * est[`${l}|${f}`]) / 1e9 + 0.2, needsDl: false });
  }
  const dlDone = new Set([...have].filter(k => k.startsWith('dl|')).map(k => k.slice(3)));
  let running = [], usedGB = 0, lastStart = 0;
  /* the machine is shared (ComfyUI ~13 GB, a re-price job): start a job only if MemAvailable covers it, allowing up to
     1 GB of cold pages to go to swap (2 GB when nothing of ours runs, so the largest spot can always start alone),
     one start per 90 s so the last job's memory shows up first, and our own total within the budget */
  const availGB = () => +(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))[1]) / 1048576;
  const tick = setInterval(() => pump(), 60e3); /* not unref'd: a failed job with others still queued must not let the loop drain (2026-12-18 19:55 crash) */
  let pump;
  const log = m => console.log(`${new Date().toISOString()} ${m}`);
  log(`${jobs.length} jobs to run, budget ${budgetGB} GB, ${maxW} workers`);
  await new Promise(resolve => {
    pump = () => {
      if (!jobs.length && !running.length) { clearInterval(tick); return resolve(); }
      for (let i = 0; i < jobs.length && running.length < maxW; i++) {
        const j = jobs[i];
        if (j.needsDl && !dlDone.has(`${j.l}|${j.f}`)) continue;
        if (Date.now() - lastStart < 90e3) break;
        if (usedGB + j.gb > budgetGB && running.length) continue;
        if (availGB() - j.gb < (running.length ? -1 : -2)) continue;
        lastStart = Date.now();
        jobs.splice(i--, 1); usedGB += j.gb; running.push(j);
        log(`start ${j.kind} ${j.l} ${j.f} (~${j.gb.toFixed(1)} GB, ${usedGB.toFixed(1)} GB ours, ${availGB().toFixed(1)} GB available)`);
        const ch = spawn(process.execPath, ['--max-old-space-size=12288', fileURLToPath(import.meta.url), 'job', work, j.kind, j.l, j.f], { stdio: ['ignore', 'pipe', 'inherit'] });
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
  const read = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
  const rows = read(file), base = read(BASE).filter(r => r.kind === 'full');
  const per = [];
  for (const [l, f] of SPOTS) {
    const B = base.find(r => r.line === l && r.flop === f); if (!B) continue;
    for (const F of [0, 1]) {
      const R = rows.find(r => r.kind === 'free' + F && r.line === l && r.flop === f); if (!R) continue;
      const X = 1 - F, P = B.pot;
      /* zero-sum: F's value with the menu in [-BR_X(R), BR_F(R)], without it in [-BR_X(B), BR_F(B)] */
      const g = 100 * (R.ev[F] - B.ev[F]) / P, lo = 100 * (-R.br[X] - B.br[F]) / P, hi = 100 * (R.br[F] + B.br[X]) / P;
      per.push({ line: l, flop: f, gainer: F ? 'IP' : 'OOP', gainPct: +g.toFixed(4), lo: +lo.toFixed(4), hi: +hi.toFixed(4),
        baseExploit: B.exploitPct, freeExploit: R.exploitPct, iters: [B.iterations, R.iterations] });
    }
  }
  const s = {}, m = a => a.reduce((x, y) => x + y, 0) / a.length;
  for (const who of ['OOP', 'IP']) {
    const xs = per.filter(p => p.gainer === who); if (!xs.length) continue;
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
  const out = { spots: SPOTS.length, rows: per, summary: s };
  fs.writeFileSync(path.join(path.dirname(file), 'summary.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(s, null, 1));
  return out;
}

const [cmd, ...a] = process.argv.slice(2);
if (cmd === 'job') { const r = runJob(a[0], a[1], a[2], a[3]); console.log(JSON.stringify(r)); }
else if (cmd === 'sched') await sched(a[0], +(a[1] || 8), +(a[2] || 5));
else if (cmd === 'analyse') analyse(a[0]);
