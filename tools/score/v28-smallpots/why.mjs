/* why no new red marks: what sits between each candidate bar and today's (reads rows.json) */
import fs from 'fs'; const R = JSON.parse(fs.readFileSync(new URL('./rows.json', import.meta.url)));
const today = (p) => Math.min(1.5, Math.max(1, 0.1 * p));
for (const [s, f] of [[.05, .3], [.05, .5], [.1, .3], [.1, .5]]) { let n = 0, ov = 0, small = 0, half = 0, w = 0; for (const r of R) { const pk = r.opts.find(o => o.key === r.pick), best = Math.max(...Object.values(r.truth)), b = Math.min(1.5, Math.max(f, s * r.pot));
  for (const o of r.opts) { if (o === pk) continue; const l = Math.round(10 * (pk.bb - o.bb)) / 10; if (!(l > b && l <= today(r.pot))) continue; n++; w += (o.hi - o.lo) / 2; if (o.hi >= pk.lo) ov++; const t = best - r.truth[o.key]; if (t > b) small++; if (t < b / 2) half++; } }
  console.log(`${100 * s}% floor ${f}: ${n} options change from Fine, ${ov} overlap the pick (amber, not red), mean range +-${(w / n).toFixed(1)} BB; true loss over the bar ${(100 * small / n).toFixed(0)}%, under half ${(100 * half / n).toFixed(0)}%`); }
