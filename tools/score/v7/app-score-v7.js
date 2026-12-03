// Gauge v7 runner. node tools/score/v7/app-score-v7.js --root <dir> --json <out> [--only table|pool|coverage|exploit|learning|clarity]
//   [--vetoes --main-root <dir>] [--veto-only a,b] [--force-veto <name>] [--list-tests]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { startServer, launch, here as libHere } from './lib.js';
import { runExternalVetoes, parseLogTests, VETO_NAMES } from './vetoes.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 && !process.argv[i + 1]?.startsWith('--') ? process.argv[i + 1] : d; };
const flag = (k) => process.argv.includes(k);
const root = path.resolve(arg('--root', path.join(here, '../../..')));
if (flag('--list-tests')) { for (const t of parseLogTests(root)) console.log(t.browser ? 'B' : ' ', t.name); process.exit(0); }
const only = arg('--only', null), jsonOut = arg('--json', null);
const CATS = ['table', 'pool', 'coverage', 'exploit', 'learning', 'clarity'];
const MAX = { table: 20, pool: 15, coverage: 20, exploit: 20, learning: 15, clarity: 10 };
const sh = (c) => { try { return execSync(c, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return null; } };
const t0 = Date.now(), load0 = os.loadavg()[0];
const meta = { root, sha: sh('git rev-parse HEAD'), dirty: !!sh('git status --porcelain -- . ":!tools/score/v7" ":!.claude" ":!.codex" ":!.agents" ":!.mcp.json" ":!AGENTS.md"'), startedAt: new Date().toISOString(), load1Start: load0, taskset: sh(`taskset -cp ${process.pid}`), node: process.version };
const srv = await startServer(root); const browser = await launch();
// frozen v2 CHIPS function text (overlap/chip check), read from the frozen file verbatim
const lg = fs.readFileSync(path.join(libHere, '../v2/legibility.js'), 'utf8'); const a = lg.indexOf('const CHIPS = () => {'), b = lg.indexOf('\n};\n', a);
const env = { browser, origin: srv.origin, root, sink: [], notes: [], pageErrors: [], memo: {}, CHIPS: lg.slice(a + 'const CHIPS = '.length, b + 2) };
const checks = [];
for (const c of CATS) {
  if (only && only !== c) continue; const t = Date.now();
  let m = null, list = null;
  try { m = await import(`./cats/${c}.js`); } catch (e) { list = [{ id: `${c}.unavailable`, category: c, points: 0, max: MAX[c], reason: `category module cats/${c}.js absent or failed to load: ${String(e.message).slice(0, 100)}` }]; }
  if (m) try { const sim = ['pool', 'coverage', 'exploit'].includes(c); list = await Promise.race([sim ? m.run(root, { env }) : m.run(env), new Promise((_, r) => setTimeout(() => r(new Error('category timeout 900 s')), 900000))]); }
  catch (e) { list = (m.DEFS || [[c + '.error', MAX[c]]]).map(([id, max]) => ({ id, category: c, points: 0, max, reason: 'category crashed: ' + String(e.message).slice(0, 140) })); }
  for (const x of list) x.category = c; // sim modules (w-gauge-sim) run(root, opts) and label categories capitalised
  checks.push(...list); console.error(`[v7] ${c} done in ${((Date.now() - t) / 1000).toFixed(0)} s`);
}
const vetoes = [];
for (const e of env.sink) vetoes.push({ name: e.kind || 'network', detail: e.url || e.issue || JSON.stringify(e).slice(0, 160), label: e.label });
const byCat = (c) => checks.filter(x => x.category === c).reduce((s, x) => s + x.points, 0);
// pool-targets veto: exploit grading present (exploit category scored > 0) while the pool category is below 60% of its max
const poolMax = checks.filter(x => x.category === 'pool').reduce((s, x) => s + x.max, 0);
if (checks.some(x => x.category === 'exploit') && byCat('exploit') > 0 && checks.some(x => x.category === 'pool') && byCat('pool') < 0.6 * poolMax) vetoes.push({ name: 'pool-targets', detail: `pool realism ${byCat('pool').toFixed(2)}/${poolMax} < 60% while exploit grading scored ${byCat('exploit').toFixed(2)}` });
if (flag('--vetoes')) {
  const which = arg('--veto-only', null) ? new Set(arg('--veto-only').split(',')) : null;
  try { const r = await runExternalVetoes({ root, mainRoot: arg('--main-root', null) ? path.resolve(arg('--main-root')) : null, which }); for (const v of r.vetoes) vetoes.push(v); meta.external = r; } catch (e) { env.notes.push('external vetoes crashed: ' + e.message); vetoes.push({ name: 'tests', detail: 'external veto runner crashed: ' + e.message }); }
}
const forced = arg('--force-veto', null);
if (forced) { if (!VETO_NAMES.includes(forced)) env.notes.push(`--force-veto ${forced}: unknown name (known: ${VETO_NAMES.join(', ')})`); vetoes.push({ name: forced, detail: 'FORCED by --force-veto (cap demonstration)', forced: true }); }
await browser.close(); srv.close();
const cats = {}; for (const c of CATS) { const l = checks.filter(x => x.category === c); if (l.length) cats[c] = { points: Math.round(l.reduce((s, x) => s + x.points, 0) * 100) / 100, max: l.reduce((s, x) => s + x.max, 0) }; }
const assume = arg('--demo-raw', null); // cap demonstration only: pretend the raw total is this (recorded as demoRaw in the JSON)
const rawTotal = assume != null ? +assume : Math.round(checks.reduce((s, x) => s + x.points, 0) * 100) / 100, capped = vetoes.length > 0;
const total = capped ? Math.min(40, rawTotal) : rawTotal;
if (env.pageErrors.length) env.notes.push(`${env.pageErrors.length} page errors (note), e.g. ${env.pageErrors[0].slice(0, 120)}`);
const out = { gauge: 'v7', ...meta, load1End: os.loadavg()[0], wallSeconds: Math.round((Date.now() - t0) / 1000), only, ...(assume != null ? { demoRaw: +assume } : {}), rawTotal, total, capped, categories: cats, checks, vetoes, notes: env.notes };
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 1));
console.log(`gauge v7 total ${total}${only ? '' : '/100'}${capped ? ` (raw ${rawTotal}, CAPPED at 40 by ${vetoes.length} veto(es): ${[...new Set(vetoes.map(v => v.name))].join(', ')})` : ''} wall ${out.wallSeconds}s`);
for (const [c, v] of Object.entries(cats)) console.log(`  ${c.padEnd(9)} ${v.points}/${v.max}`);
for (const k of checks) console.log(`    ${k.id.padEnd(30)} ${String(k.points).padStart(5)}/${k.max}  ${String(k.reason).slice(0, 160)}`);
for (const v of vetoes.slice(0, 15)) console.log(`  VETO ${v.name}: ${String(v.detail).slice(0, 140)}`);
process.exit(0);
