// Gauge v16-winrate W1 (claims.md): the phone's linear estimate vs the direct Mimic sim, 12 seeded random miss-rate vectors.
// Inputs: data/winrate.json (mimic.js base) and tools/score/v16-winrate/check.json (mimic.js check). Compared on the paired
// difference vs the perfect copy (same seeds), the stricter test: predicted -sum p*c must sit inside the sim's 95% range.
// Usage: node tools/score/v16-winrate/check.mjs   (exit 1 if W1 fails)
import fs from 'fs';
const doc = JSON.parse(fs.readFileSync(new URL('../../../data/winrate.json', import.meta.url)));
const chk = JSON.parse(fs.readFileSync(new URL('./check.json', import.meta.url)));
let hit = 0; const rows = [];
for (const r of chk.rows.slice(1)) {
  const pred = -Object.entries(r.p).reduce((a, [id, p]) => a + p * (doc.cost[id] ? doc.cost[id].bb100 : 0), 0);
  const predSd = Math.sqrt(Object.entries(r.p).reduce((a, [id, p]) => a + (p * (doc.cost[id] ? doc.cost[id].ci95 : 0) / 1.96) ** 2, 0));
  const sim = r.diffVsPerfect, inside = Math.abs(pred - sim.bb100) <= Math.hypot(sim.ci95, 1.96 * predSd);
  if (inside) hit++;
  rows.push({ pred: +pred.toFixed(2), sim: sim.bb100, ci: sim.ci95, inside });
}
const pass = hit >= 11;
console.log(JSON.stringify(rows));
console.log(`W1: ${hit} of ${rows.length} inside (bar 11) -> ${pass ? 'PASS' : 'FAIL'}`);
process.exit(pass ? 0 : 1);
