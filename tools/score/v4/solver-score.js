#!/usr/bin/env node
// Gauge v4 (100): preflop 25 + postflop 30 + speed 25 + calib 10 + offtree 10. UI-independent: drives only solver
// modules, data files and the shipped postflop worker.
// Usage: node tools/score/v4/solver-score.js [--root <dir>] [--json <file>] [--only <cat>] [--vetoes] [--veto-checks frozen,tests,v2]
//        [--skip-browser] [--pt-hud] [--spot <R1|T1|F1..>] [--quiet]
// Run timed categories as: taskset -c 6-7 nice -n 0 node tools/score/v4/solver-score.js ... (see SCORE.md; the JSON records affinity).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const ROOT = path.resolve(opt('--root') || path.join(HERE, '..', '..', '..'));
const JSON_OUT = opt('--json'), ONLY = opt('--only'), WANT_VETOES = args.includes('--vetoes');
const QUIET = args.includes('--quiet');
export const MAX = { preflop: 25, postflop: 30, speed: 25, calib: 10, offtree: 10 };
export const NOISY_LOAD = 9; // flag a run noisy if the 1-min load average at start or end exceeds this
const CAT_NAMES = Object.keys(MAX);
if (ONLY && !MAX[ONLY]) { console.error(`--only must be one of ${CAT_NAMES.join(', ')}`); process.exit(2); }
const r2 = x => Math.round(x * 100) / 100;
const git = a => { try { return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; } };
const affinity = () => { try { return /Cpus_allowed_list:\s*(\S+)/.exec(fs.readFileSync('/proc/self/status', 'utf8'))[1]; } catch { return null; } };
const units = () => { const r = spawnSync('systemctl', ['--user', 'list-units', 'poker*', '--no-legend', '--plain'], { encoding: 'utf8' }); return (r.stdout || '').split('\n').map(s => s.trim()).filter(Boolean); };
const snap = () => ({ uptime: (spawnSync('uptime', { encoding: 'utf8' }).stdout || '').trim(), load1: os.loadavg()[0], units: units() });

const T0 = performance.now();
const start = snap();
const ctx = { root: ROOT, cores: affinity(), affinity: affinity(), log: m => { if (!QUIET) console.error(m); }, only: ONLY, onlySpot: opt('--spot') };
const categories = {}; const vetoes = [];

async function runCat(name) {
  const t = performance.now();
  const f = path.join(HERE, name + '.js');
  let res;
  if (!fs.existsSync(f)) res = { points: 0, max: MAX[name], items: [], notes: { missing: `${name}.js not present: category scores 0` } };
  else {
    try {
      const m = await import(pathToFileURL(f).href);
      res = await m.run(ctx);
    } catch (e) { res = { points: 0, max: MAX[name], items: [], notes: { error: String(e?.stack || e).slice(0, 500) } }; }
  }
  res.max = MAX[name];
  res.points = Math.min(res.max, Math.max(0, Math.round(res.points * 1000) / 1000));
  res.wall_s = r2((performance.now() - t) / 1000);
  for (const v of res.vetoes || []) vetoes.push(v);
  delete res.vetoes;
  categories[name] = res;
  ctx.log(`${name.padEnd(8)} ${res.points} / ${res.max}  (${res.wall_s}s)`);
}
for (const c of CAT_NAMES) if (!ONLY || ONLY === c) await runCat(c);

let vetoStatus = 'not-run', vetoDetail = null;
if (WANT_VETOES) {
  const { runVetoes } = await import('./vetoes.js');
  const checks = (opt('--veto-checks') || 'frozen,tests,v2').split(',');
  const r = await runVetoes(ctx, checks, { skipBrowser: args.includes('--skip-browser'), ptHud: args.includes('--pt-hud') });
  vetoes.push(...r.vetoes); vetoStatus = r.vetoStatus; vetoDetail = { checks: r.checks, inconclusive: r.inconclusive, ...r.detail };
}
const end = snap();
const total = r2(Object.values(categories).reduce((s, c) => s + c.points, 0));
const cappedTotal = vetoes.length ? Math.min(total, 40) : total;
const out = {
  gauge: 'v4', max: MAX, total, cappedTotal, vetoes, vetoStatus, vetoDetail,
  passedForKeep: WANT_VETOES && vetoStatus === 'clean' && !ONLY,
  categories, only: ONLY || null,
  git: { sha: git(['rev-parse', 'HEAD']), dirty: (git(['status', '--porcelain', '--untracked-files=no']) || '').length > 0 },
  load: { start, end, noisy: Math.max(start.load1, end.load1) > NOISY_LOAD, noisyThreshold: NOISY_LOAD },
  unitsActive: { start: start.units, end: end.units }, affinity: affinity(),
  wall_s: r2((performance.now() - T0) / 1000), node: process.version, root: ROOT,
};
console.log(`\nSOLVER SCORE v4  ${total} / 100${vetoes.length ? `   VETO: ${vetoes.map(v => v.id).join(', ')} (capped ${cappedTotal})` : ''}   vetoStatus ${vetoStatus}${out.load.noisy ? '   NOISY' : ''}`);
for (const [k, c] of Object.entries(categories)) {
  console.log(`\n${k.toUpperCase()}  ${c.points} / ${c.max}${c.notes?.missing ? '   (' + c.notes.missing + ')' : ''}`);
  for (const i of c.items || []) console.log(`  ${String(i.name ?? i.spot).padEnd(34)} ${String(i.points).padStart(7)} / ${String(i.max ?? '').padStart(5)}${i.exploit_pct_pot !== undefined ? '  exploit ' + i.exploit_pct_pot + '%  it ' + i.iterations : ''}${i.veto ? '  VETO ' + i.veto : ''}${i.share_pct !== undefined ? '  share ' + i.share_pct + '%' : ''}${i.median !== undefined ? '  median ' + i.median + ' ms' : ''}`);
}
console.log(`\nwall ${out.wall_s}s  sha ${out.git.sha} dirty ${out.git.dirty}  affinity ${out.affinity}  load ${start.load1.toFixed(2)} -> ${end.load1.toFixed(2)}`);
if (JSON_OUT) { fs.mkdirSync(path.dirname(path.resolve(JSON_OUT)), { recursive: true }); fs.writeFileSync(JSON_OUT, JSON.stringify(out, null, 2)); }
process.exit(0);
