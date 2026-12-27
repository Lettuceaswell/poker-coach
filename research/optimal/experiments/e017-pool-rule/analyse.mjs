// node analyse.mjs [dir=out] -> the bars of ledger row E017
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const H = path.dirname(fileURLToPath(import.meta.url)), dir = path.join(H, process.argv[2] || 'out');
const R = fs.readdirSync(dir).filter(f => f.endsWith('.jsonl')).flatMap(f => fs.readFileSync(path.join(dir, f), 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse));
const by = {}; for (const r of R) (by[r.i] ||= {})[r.model] = r; const S = Object.values(by), fam = (k) => k.split(':')[0], bar = (p) => Math.max(0.5, 0.03 * p);
console.log(`${S.length} spots, ${R.filter(r => r.error).length} errors`); const out = {};
for (const m of ['base2', 'read', 'full']) { const rows = S.filter(s => s.base && s[m] && s[m].opts).map(s => { const o = s[m].opts, best = o.reduce((a, x) => (x.bb > a.bb ? x : a)), mine = o.find(x => x.key === s.base.pick), kin = Math.max(...o.filter(x => fam(x.key) === fam(s.base.pick)).map(x => x.bb));
    return { id: s.base.id, street: s.base.street, n: s.base.n, pick: s.base.pick, to: best.key, regret: best.bb - mine.bb, kind: fam(best.key) !== fam(s.base.pick), kindGain: best.bb - kin, bar: bar(s.base.potBB), sure: best.lo > mine.hi }; });
  if (!rows.length) continue; const n = rows.length, bad = rows.filter(r => r.regret > r.bar), mean = rows.reduce((a, r) => a + r.regret, 0) / n;
  out[m] = { n, keptPct: +(100 * (1 - bad.length / n)).toFixed(1), meanRegret: +mean.toFixed(3), kindChangedPct: +(100 * rows.filter(r => r.kind).length / n).toFixed(1), kindChangedOverBar: rows.filter(r => r.kind && r.kindGain > r.bar).length, fragile: bad.map(r => `${r.id} ${r.street}: ${r.pick} -> ${r.to}, ${r.regret.toFixed(2)} BB`) };
  for (const st of ['flop', 'turn', 'river']) { const q = rows.filter(r => r.street === st); if (q.length) out[m][st] = `${q.filter(r => r.regret <= r.bar).length} of ${q.length} kept, mean ${(q.reduce((a, r) => a + r.regret, 0) / q.length).toFixed(2)}`; } }
console.log(JSON.stringify(out, null, 1)); fs.writeFileSync(path.join(H, (process.argv[2] || 'out') === 'out' ? 'summary.json' : `summary-${process.argv[2]}.json`), JSON.stringify(out, null, 1));
