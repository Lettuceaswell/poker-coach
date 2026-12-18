// E015: the engine's robust check (tight / loose pools) against E013's fragile spots. node run.mjs  -> results-x0.8.json
// (run 1 used DEP_F = 0.3 in poolbr.js: results-x0.7.json)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { brAnswer } from '../../../../js/postflop/poolbr.js';
import { ITEMS, buildSpot } from '../../../../tools/build-club-post-items.js';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const s = JSON.parse(fs.readFileSync(path.join(HERE, '../e013-model-risk/summary.json'), 'utf8'));
const FOUR = new Set(['stick x0.7', 'foldbar x1.3', 'stick x1.3', 'foldbar x0.7']);
const fragile = new Set(s.fragile_spots.map(f => f[0])), four = new Set(s.fragile_spots.filter(f => f[3].some(m => FOUR.has(m))).map(f => f[0]));
const rows = []; const t2 = [], t4 = [];
for (const it of ITEMS) {
  const spot = buildSpot(it);
  let t = Date.now(); const r = brAnswer(spot, { seed: 7, depCheck: true }); t4.push(Date.now() - t);
  t = Date.now(); brAnswer(spot, { seed: 7 }); t2.push(Date.now() - t);
  rows.push({ id: it.id, pick: r.pick, dep: r.robust.dep, e013: fragile.has(it.id), four: four.has(it.id) });
}
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };
const flagged = rows.filter(r => r.dep);
const out = {
  spots: rows.length, flagged: flagged.length,
  recall_four: `${flagged.filter(r => r.four).length} of ${four.size}`, recall_all40: `${flagged.filter(r => r.e013).length} of ${fragile.size}`,
  false_alarms: flagged.filter(r => !r.e013).length,
  median_ms_four_pools: med(t4), median_ms_two_pools: med(t2), cost_pct: Math.round(100 * (med(t4) / med(t2) - 1)),
  missed: rows.filter(r => r.four && !r.dep).map(r => r.id), extra: flagged.filter(r => !r.e013).map(r => [r.id, r.dep.read, r.dep.gainBB]),
  rows,
};
fs.writeFileSync(path.join(HERE, 'results-x0.8.json'), JSON.stringify(out, null, 1) + '\n');
const { rows: _, ...head } = out; console.log(JSON.stringify(head, null, 1));
