#!/usr/bin/env node
// Gauge v8 entry. node tools/score/v8/app-score-v8.js --root <dir> --json <out> [--only coverage|soundness|pool|learning|clarity] [--sub exactness|directions|paired|robustness]
//   [--vetoes --main-root <snap>] [--seeds-scale f]
// Categories live in cats/<name>.js and export async run(root, opts) -> {points, max, subs:{name:{points,max,raw,...}}, notes}. A missing module, a thrown error or a
// missing product hook scores 0 for that category with a note (never crashes). vetoes.js (w-gauge-ui) exports async run(root, {mainRoot, poolInBand, results}) -> {vetoes:[{id,hit,detail}]}.
import fs from 'node:fs'; import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const root = path.resolve(arg('root', '.')), jsonOut = arg('json', null), only = arg('only', null), sub = arg('sub', null);
const seedsScale = +arg('seeds-scale', 1), wantVetoes = process.argv.includes('--vetoes'), mainRoot = arg('main-root', null);
export const CATS = { coverage: 20, soundness: 30, pool: 10, learning: 25, clarity: 15 };
const t0 = Date.now(); const out = { gauge: 'v8', root, seedsScale, only: only || 'all', cats: {}, notes: [] };
for (const [name, max] of Object.entries(CATS)) {
  if (only && only !== name) continue;
  const f = path.join(HERE, 'cats', name + '.js'); const t1 = Date.now();
  if (!fs.existsSync(f)) { out.cats[name] = { points: 0, max, subs: {}, notes: [`cats/${name}.js missing`] }; continue; }
  try { const m = await import(pathToFileURL(f).href); out.cats[name] = await m.run(root, { sub: sub || undefined, seedsScale, mainRoot }); out.cats[name].max ??= max; }
  catch (e) { out.cats[name] = { points: 0, max, subs: {}, notes: ['category crashed: ' + String(e.message || e).split('\n')[0]] }; }
  out.cats[name].seconds = Math.round((Date.now() - t1) / 1000);
  console.error(`[v8] ${name}: ${out.cats[name].points}/${out.cats[name].max} (${out.cats[name].seconds}s)`);
}
if (wantVetoes) {
  try { const vf = path.join(HERE, 'vetoes.js'); if (!fs.existsSync(vf)) throw new Error('vetoes.js missing');
    const poolMod = await import(pathToFileURL(path.join(HERE, 'cats/pool.js')).href);
    out.vetoes = await (await import(pathToFileURL(vf).href)).run(root, { mainRoot, poolInBand: poolMod.poolInBand, results: out.cats });
  } catch (e) { out.vetoes = { error: String(e.message || e).split('\n')[0] }; }
}
out.uncappedTotal = +Object.values(out.cats).reduce((a, c) => a + (c.points || 0), 0).toFixed(2);
// R8-D8: when --vetoes ran and any veto hit, the total is capped at 40 (the veto module's own cap if it reports one)
const vetoHit = !!(out.vetoes?.hits?.length || out.vetoes?.vetoes?.some?.(v => v.hit));
out.cappedTotal = vetoHit ? Math.min(out.uncappedTotal, 40) : out.uncappedTotal;
out.total = out.cappedTotal;
out.max = Object.values(out.cats).reduce((a, c) => a + c.max, 0);
out.seconds = Math.round((Date.now() - t0) / 1000);
if (jsonOut && jsonOut !== true) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 1));
console.log(`v8 ${only || 'all'}: ${out.total}/${out.max} in ${out.seconds}s` + (vetoHit ? ` (veto cap: uncapped ${out.uncappedTotal})` : ''));
for (const [k, c] of Object.entries(out.cats)) { console.log(`  ${k.padEnd(10)} ${c.points}/${c.max}` + (c.notes?.length ? '  ' + c.notes.join('; ') : '')); for (const [s, v] of Object.entries(c.subs || {})) console.log(`    ${s.padEnd(12)} ${v.points}/${v.max}  ${v.raw ?? ''}`); }
process.exit(0);
