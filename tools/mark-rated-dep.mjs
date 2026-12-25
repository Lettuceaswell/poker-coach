// DECISIONS D21 (PROOF): the "depends on the table" check (E015 engine check, poolbr depCheck: tight / loose pools at x0.8 / x1.2)
// over the two RATED sets, data/postflop-club-drills.json and data/checkup-spots.json. A spot whose best play of another kind beats
// the pick's kind by more than max(0.5 BB, 3% pot) when players call or fold more than most gets D1's mark:
//   tableDep: { if, alt, from, firm, bb, src: 'engine' }   (same shape as the Ladder's E013 marks, tools/mark-table-dep.mjs)
//   watch:    "If players here call more than most, calling pays more than raising."
// Marked spots leave the rated sets: the Table Rating skips them and the weekly check-up never draws them (js/club-post-drills.js).
//   node tools/mark-rated-dep.mjs [--jobs 12] [--check]
// Long: about 1 s a spot; run it in a systemd-run --user unit (CLAUDE.md). Results cache in research/optimal/experiments/e018-rated-dep/.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
import { inputHash, RATED_FILES as FILES, RATED_DEP_DIR } from './lib/rated-dep.js';
import { watchLine } from './mark-table-dep.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, RATED_DEP_DIR);
const fam = (k) => String(k).split(':')[0];
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };

if (process.argv[2] === '--worker') {
  const [, , , file, a, b, out] = process.argv;
  const { brAnswer } = await import('../js/postflop/poolbr.js');
  const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', file))).spots;
  const rows = [];
  for (let i = +a; i < Math.min(+b, S.length); i++) {
    const s = S[i];
    const r = brAnswer(s._spot, { seed: s.seed ?? 7, samples: 600, depCheck: true, sensitivity: false, flips: false });
    rows.push({ i, id: s.id, pick: r.pick, dep: (r.robust && r.robust.dep) || null });
  }
  fs.writeFileSync(out, JSON.stringify(rows));
  process.exit(0);
}

const jobs = +arg('--jobs', 12), check = process.argv.includes('--check');
fs.mkdirSync(OUT, { recursive: true });
const summary = {};
for (const file of FILES) {
  const fp = path.join(ROOT, 'data', file), data = JSON.parse(fs.readFileSync(fp)), S = data.spots;
  const cache = path.join(OUT, file.replace('.json', '.results.json'));
  let rows;
  if (fs.existsSync(cache) && JSON.parse(fs.readFileSync(cache)).input === inputHash(S)) rows = JSON.parse(fs.readFileSync(cache)).rows;
  else {
    const per = Math.ceil(S.length / jobs), parts = [];
    await Promise.all(Array.from({ length: jobs }, (_, k) => new Promise((res, rej) => {
      const out = path.join(OUT, `${file}.part${k}.json`); parts.push(out);
      const p = spawn(process.execPath, [fileURLToPath(import.meta.url), '--worker', file, String(k * per), String((k + 1) * per), out], { stdio: 'inherit' });
      p.on('exit', (c) => (c ? rej(new Error(`worker ${k} exit ${c}`)) : res()));
    })));
    rows = parts.flatMap(p => { const r = JSON.parse(fs.readFileSync(p)); fs.unlinkSync(p); return r; }).sort((x, y) => x.i - y.i);
    fs.writeFileSync(cache, JSON.stringify({ n: S.length, input: inputHash(S), built: new Date().toISOString(), rows }) + '\n');
  }
  let marked = 0, notFirm = 0, changed = 0;
  for (const r of rows) {
    const s = S[r.i];
    const prev = JSON.stringify([s.tableDep || null, s.watch || null]);
    delete s.tableDep; delete s.watch;
    if (r.dep) {
      const d = { if: r.dep.read, alt: fam(r.dep.alt), from: fam(r.pick), firm: fam(r.pick) === fam(s.pick), bb: +(+r.dep.gainBB).toFixed(2), src: 'engine' };
      s.tableDep = d; s.watch = watchLine(d, s.pick); marked++; if (!d.firm) notFirm++;
    }
    if (JSON.stringify([s.tableDep || null, s.watch || null]) !== prev) changed++;
  }
  summary[file] = { spots: S.length, marked, notFirm, changed };
  if (!check) fs.writeFileSync(fp, JSON.stringify(data) + '\n');
}
fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 1) + '\n');
console.log(JSON.stringify(summary));
if (check && Object.values(summary).some(x => x.changed)) process.exit(1);
