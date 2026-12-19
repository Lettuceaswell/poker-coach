// E019: does a multi-valued leaf fix the missing river? (D34's fallback; see LEDGER.md E019 for the frozen bar)
//
// E004 showed the depth-limited flop (turn close = showdown equity, no river betting) leaks 1.73% of pot.
// Candidate: the same depth-limited solve with input.mvLeaf (both players pick one of 4 river continuations per combo at
// every turn close; DESIGN.md). Same spots, thinned ranges and full game as E004; E004's `full` rows are the baseline.
//   mv    : depth-limited flop with mvLeaf, CFR to 0.05% of pot of its own game (cap 40,000 passes, 2 h); export every
//           flop decision node's strategy.
//   flopX : the full game (river betting) with player X's FLOP nodes locked to the mv strategy; everything else CFR.
// Gain of Y = Y's value in flopX minus Y's value in E004's full row, % of pot; interval from NashConv terms (as E004).
//   node run.mjs job <workdir> <kind> <line> <flop>   (one job; prints one JSON line; sched.sh runs each in systemd-run)
//   node run.mjs analyse
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createSolver } from '../../../../js/postflop/solver.js';
import { spot, ALL } from '../e004-missing-river/spots.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RESULTS = process.env.E019_RESULTS || path.join(HERE, 'results.jsonl');
const BASE = path.join(HERE, '../e004-missing-river/results.jsonl');
const SMOKE = !!process.env.E019_SMOKE;
const MV_TARGET = 0.05, MV_CAP = SMOKE ? 200 : 40000, MV_HOURS = 2;
const FULL_TARGET = 0.03, FULL_CAP = SMOKE ? 100 : 2500, FULL_HOURS = 3;
/* the four smallest E004 spots by full-tree memory (E004 RSS 0.6-1.3 GB) */
export const SPOTS = process.env.E019_ALL ? ALL.filter(([, f]) => !['9h8c6d', 'KdQcJh'].includes(f)) /* E019b: E004's 12 spots */ : [['SRP', 'Qs8s3s'], ['LMP', 'Qs8s3s'], ['SRP', 'Kh9h4c'], ['SRP', '7s6s3h']];
const spec = s => ({ board: s.board, pot: s.pot, stack: s.stack, ranges: s.ranges, sizes: s.sizes, maxMemoryBytes: 8e9 });
const pct = (s, bb) => 100 * bb / s.pot;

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
  if (kind === 'mv') {
    const S = createSolver({ ...spec(s), mvLeaf: true });
    const r = solveLoop(S, MV_TARGET, MV_CAP, MV_HOURS, 500);
    const ev = S.evs(), br = S.bestResponseValues();
    const nodes = flopPaths(S), keys = [], chunks = []; let off = 0;
    for (const n of nodes) { const t = S.strategyTable(n.path); keys.push({ key: n.path.join('.'), player: n.player, k: t.k, off }); chunks.push(t.probs); off += t.probs.length; }
    const buf = new Float32Array(off); let o = 0; for (const c of chunks) { buf.set(c, o); o += c.length; }
    fs.writeFileSync(path.join(work, `${id}.mv.bin`), Buffer.from(buf.buffer));
    fs.writeFileSync(path.join(work, `${id}.mv.json`), JSON.stringify(keys));
    return { kind, line, flop, combos: S.combos, iso: S.isomorphism, pot: s.pot, stack: s.stack, memMB: Math.round(S.memoryBytes / 1e6),
      iterations: S.iterations, exploitPct: r.ex, seconds: r.seconds, ev, br, gainPct: [pct(s, br[0] - ev[0]), pct(s, br[1] - ev[1])],
      lockNodes: keys.length, rssMB: Math.round(process.memoryUsage().rss / 1e6), trace: r.trace };
  }
  const X = +kind.slice(-1);
  const keys = JSON.parse(fs.readFileSync(path.join(work, `${id}.mv.json`)));
  const b = fs.readFileSync(path.join(work, `${id}.mv.bin`)), buf = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
  const lockStrategy = {};
  for (const k of keys) if (k.player === X) lockStrategy[k.key] = buf.subarray(k.off, k.off + 1326 * k.k);
  const S = createSolver({ ...spec(s), depthLimited: false, lockStrategy });
  const r = solveLoop(S, FULL_TARGET, FULL_CAP, FULL_HOURS, 50);
  const ev = S.evs(), br = S.bestResponseValues();
  return { kind, line, flop, X, combos: S.combos, iso: S.isomorphism, pot: s.pot, stack: s.stack, memMB: Math.round(S.memoryBytes / 1e6),
    lockedNodes: Object.keys(lockStrategy).length, iterations: S.iterations, exploitPct: r.ex, seconds: r.seconds, ev, br,
    rssMB: Math.round(process.memoryUsage().rss / 1e6), trace: r.trace };
}

export function analyse(file = RESULTS) {
  const rows = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
  const base = fs.readFileSync(BASE, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
  const e004 = JSON.parse(fs.readFileSync(path.join(HERE, '../e004-missing-river/summary.json'), 'utf8')).rows.filter(r => r.fam === 'flop');
  const get = (rs, kind, l, f) => rs.find(r => r.kind === kind && r.line === l && r.flop === f);
  const per = [];
  for (const [l, f] of SPOTS) {
    const F = get(base, 'full', l, f); if (!F) continue;
    for (const X of [0, 1]) {
      const R = get(rows, 'flop' + X, l, f); if (!R) continue;
      const Y = 1 - X, P = F.pot;
      const g = 100 * (R.ev[Y] - F.ev[Y]) / P;
      const lo = 100 * (-R.br[X] - F.br[Y]) / P, hi = 100 * (R.br[Y] + F.br[X]) / P;
      const d = e004.find(r => r.line === l && r.flop === f && r.locked === (X ? 'IP' : 'OOP'));
      per.push({ line: l, flop: f, locked: X ? 'IP' : 'OOP', gainer: Y ? 'IP' : 'OOP', gainPct: +g.toFixed(4), lo: +lo.toFixed(4), hi: +hi.toFixed(4),
        dlGainPct: d ? d.gainPct : null, lockExploit: R.exploitPct, iters: R.iterations });
    }
  }
  const m = a => a.reduce((x, y) => x + y, 0) / a.length;
  const s = {};
  for (const who of ['OOP', 'IP']) {
    const xs = per.filter(p => p.gainer === who); if (!xs.length) continue;
    s[who] = { n: xs.length, meanGainPct: +m(xs.map(x => x.gainPct)).toFixed(4), meanLo: +m(xs.map(x => x.lo)).toFixed(4), meanHi: +m(xs.map(x => x.hi)).toFixed(4),
      dlMeanGainPct: +m(xs.map(x => x.dlGainPct)).toFixed(4), worst: xs.slice().sort((a, b) => b.gainPct - a.gainPct)[0] };
  }
  const larger = ['OOP', 'IP'].filter(w => s[w]).sort((a, b) => s[b].meanGainPct - s[a].meanGainPct)[0];
  if (larger) {
    const L = s[larger], halfW = (L.meanHi - L.meanLo) / 2;
    s.decision = { player: larger, meanGainPct: L.meanGainPct, interval: [L.meanLo, L.meanHi], complete: s.OOP?.n === SPOTS.length && s.IP?.n === SPOTS.length,
      verdict: L.meanLo <= 0.5 && L.meanHi > 0.5 && halfW > 0.1 ? 'UNCLEAR (solve longer)' : L.meanGainPct <= 0.5 ? 'PASS' : 'FAIL' };
  }
  const out = { spots: SPOTS, rows: per, summary: s, mvRows: rows.filter(r => r.kind === 'mv').map(r => ({ line: r.line, flop: r.flop, iterations: r.iterations, exploitPct: r.exploitPct, seconds: r.seconds, memMB: r.memMB, rssMB: r.rssMB })) };
  fs.writeFileSync(path.join(HERE, 'summary.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(s, null, 1));
  return out;
}

const [cmd, ...a] = process.argv.slice(2);
if (cmd === 'job') { const r = runJob(a[0], a[1], a[2], a[3]); console.log(JSON.stringify(r)); }
else if (cmd === 'analyse') analyse(a[0]);
