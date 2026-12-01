// Gauge v6 runner. node tools/score/v6/app-score-v6.js [--root dir] [--json out] [--only category] [--tour] [--vetoes]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { startServer, launch, loadMods, here } from './lib.js';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 && !process.argv[i + 1]?.startsWith('--') ? process.argv[i + 1] : d; };
const flag = (k) => process.argv.includes(k);
const root = path.resolve(arg('--root', path.join(here, '../../..')));
const only = arg('--only', null), jsonOut = arg('--json', null);
const CATS = ['serve', 'return', 'proof', 'ladder', 'friction', 'datasafety'];
const MAX = { serve: 25, return: 15, proof: 25, ladder: 15, friction: 10, datasafety: 10 };
const sh = (c) => { try { return execSync(c, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return null; } };
const t0 = Date.now(), load0 = os.loadavg()[0];
const meta = { root, sha: sh('git rev-parse HEAD'), dirty: sh('git status --porcelain -- . ":!tools/score/v6"') ? true : (sh('git status --porcelain') ? true : false), startedAt: new Date().toISOString(), load1Start: load0, taskset: sh('taskset -p $$ 2>/dev/null') || (sh(`taskset -cp ${process.pid}`) ), node: process.version };
const srv = await startServer(root);
const browser = await launch();
const env = { browser, origin: srv.origin, root, mods: await loadMods(), sink: [], notes: [], pageErrors: [], learners: {}, memo: {}, vetoes: [] };
const checks = [];
for (const c of CATS) {
  if (only && only !== c) continue;
  const t = Date.now();
  try { const m = await import(`./cats/${c}.js`); const list = await Promise.race([m.run(env), new Promise((_, r) => setTimeout(() => r(new Error('category timeout 240 s')), 240000))]); checks.push(...list); }
  catch (e) { const m = await import(`./cats/${c}.js`).catch(() => null); for (const [id, max] of (m?.DEFS || [[c + '.error', MAX[c]]])) checks.push({ id, category: c, points: 0, max, reason: 'category crashed: ' + String(e.message).slice(0, 140) }); }
  console.error(`[v6] ${c} done in ${((Date.now() - t) / 1000).toFixed(0)} s`);
}
if (env.memo.improve?.page) await env.memo.improve.page.__ctx.close().catch(() => {});
for (const e of env.sink) env.vetoes.push({ kind: e.kind || 'network', detail: e.url || e.issue || JSON.stringify(e).slice(0, 160), label: e.label });
if (env.pageErrors.length) env.notes.push(`${env.pageErrors.length} page errors (note, not a veto), e.g. ${env.pageErrors[0].slice(0, 120)}; by screen ${JSON.stringify(env.pageErrBy || {})}`);
if (env.preClip?.length) env.notes.push(`${env.preClip.length} clipping issues on pre-existing screens (note, not a veto): ` + [...new Set(env.preClip.map(x => x.label + ' ' + x.el + ' ' + x.why))].slice(0, 12).join('; '));
if (env.answerRows) env.notes.push(`drill answer row scored at 430x800 on ${env.answerRows.length} items: ${env.answerRows.join(', ')}`);
if (flag('--vetoes') && env.mods.vetoes?.runExternalVetoes) { try { const r = await env.mods.vetoes.runExternalVetoes({ root, mainRoot: arg('--main-root', null) }); for (const v of r?.vetoes || []) env.vetoes.push(v); meta.externalVetoes = r; } catch (e) { env.notes.push('external vetoes: ' + e.message); } }
if (flag('--tour') && env.mods.tour?.runTour) { try { await env.mods.tour.runTour({ env, root, origin: srv.origin, browser }); } catch (e) { env.notes.push('tour: ' + e.message); } }
await browser.close(); srv.close();
const cats = {}; for (const c of CATS) { const l = checks.filter(x => x.category === c); if (l.length) cats[c] = { points: Math.round(l.reduce((s, x) => s + x.points, 0) * 100) / 100, max: l.reduce((s, x) => s + x.max, 0) }; }
const raw = Math.round(checks.reduce((s, x) => s + x.points, 0) * 100) / 100;
const total = env.vetoes.length ? Math.min(40, raw) : raw;
const out = { gauge: 'v6', ...meta, load1End: os.loadavg()[0], wallSeconds: Math.round((Date.now() - t0) / 1000), only, total, rawTotal: raw, capped: env.vetoes.length > 0, categories: cats, checks, vetoes: env.vetoes, learners: env.learners, notes: env.notes, pageErrorsByScreen: env.pageErrBy || {}, preexistingClipping: env.preClip || [], answerRowItems: env.answerRows || [], desktopScreens: [...(env.deskSeen || [])] };
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 1));
console.log(`gauge v6 total ${total}/${only ? cats[only]?.max ?? '?' : 100}${out.capped ? ` (raw ${raw}, CAPPED 40 by ${env.vetoes.length} veto(es))` : ''} wall ${out.wallSeconds}s`);
for (const [c, v] of Object.entries(cats)) console.log(`  ${c.padEnd(11)} ${v.points}/${v.max}`);
for (const k of checks) console.log(`    ${k.id.padEnd(34)} ${String(k.points).padStart(5)}/${k.max}  ${k.reason.slice(0, 150)}`);
for (const v of env.vetoes.slice(0, 12)) console.log(`  VETO ${v.kind}: ${String(v.detail).slice(0, 120)}`);
process.exit(0);
