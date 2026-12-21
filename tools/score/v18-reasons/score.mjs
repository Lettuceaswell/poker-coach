// Gauge v18-reasons: one command. Long (about 10-20 min): run it in a unit and wait with `systemctl --user is-active`:
//   systemd-run --user --unit=v18-score --working-directory=$PWD -p StandardOutput=file:/tmp/v18-score.log -p StandardError=file:/tmp/v18-score.log \
//     node tools/score/v18-reasons/score.mjs [--label <name>] [--reuse-export] [--no-capture] [--workers 8]
// 1. export.mjs: every drill spot's reveal through the real app (2 variants) -> out/export.json      (--reuse-export: keep it if same sha)
// 2. capture.mjs: the frozen 40-spot sample through the kit on a real server, byte for byte vs the export (AG)
// 3. families.mjs: A-D and G over the screens + stored facts
// 4. packets.mjs: E/F reviewer packets -> runs/<label>/packets/; folds in reviews from runs/<label>/reviews/ when all are there
// Prints the table (value vs bar, PASS / FAIL / PENDING) and writes runs/<label>.json. Exit 0 only when every row passes.
import fs from 'fs';
import path from 'path';
import { HERE, loadData, gitSha, dirty, writeJSON, sha256File } from './lib.mjs';
import { exportAll } from './export.mjs';
import { captureAll } from './capture.mjs';
import { scoreFamilies } from './families.mjs';
import { writePackets, scoreReviews } from './packets.mjs';

const has = (k) => process.argv.includes(k);
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const sha = gitSha(), dt = new Date().toISOString().slice(0, 10);
const label = arg('--label', `${dt}-${sha}${dirty() ? '-dirty' : ''}`);
const RUN = path.join(HERE, 'runs', label);
fs.mkdirSync(RUN, { recursive: true });
const log = (...a) => console.log(...a);

// 0. the frozen files must be what FROZEN.sha256 says
const frozenBad = [];
if (!fs.existsSync(path.join(HERE, 'FROZEN.sha256'))) frozenBad.push('FROZEN.sha256 (missing)');
else for (const line of fs.readFileSync(path.join(HERE, 'FROZEN.sha256'), 'utf8').trim().split('\n')) {
  const [h, f] = line.split(/\s+/); const p = path.resolve(HERE, '../../..', f);
  if (!fs.existsSync(p) || sha256File(p) !== h) frozenBad.push(f);
}
if (frozenBad.length) log(`FROZEN CHECK FAILED: ${frozenBad.join(', ')} changed since the freeze`);

const data = loadData(), samples = JSON.parse(fs.readFileSync(path.join(HERE, 'samples.json'), 'utf8'));
const truth = JSON.parse(fs.readFileSync(path.join(HERE, 'spot-truth.json'), 'utf8')).spots;
const picksBase = JSON.parse(fs.readFileSync(path.join(HERE, 'picks-baseline.json'), 'utf8'));
const pickLogF = path.resolve(HERE, '../../../research/reasons-v2/pick-changes.json');
const pickLog = fs.existsSync(pickLogF) ? JSON.parse(fs.readFileSync(pickLogF, 'utf8')) : null;

// 1. export
const EXP = path.join(HERE, 'out/export.json');
let exp = null;
if (has('--reuse-export') && fs.existsSync(EXP)) { exp = JSON.parse(fs.readFileSync(EXP, 'utf8')); if (exp.sha !== sha || exp.dirty !== dirty()) { log(`export is from ${exp.sha}${exp.dirty ? ' (dirty)' : ''}, not ${sha}: exporting again`); exp = null; } }
if (!exp) { log('exporting every spot through the real app ...'); exp = await exportAll({ workers: +arg('--workers', 8), log }); writeJSON(EXP, exp); }
const failed = Object.values(exp.spots).filter(s => !exp.notServed.includes(s.id) && ['pick', 'miss'].some(v => !s[v] || s[v].error));
log(`export: ${exp.n} spots, ${failed.length} failed, ${exp.notServed.length} not served, ${exp.secs}s`);

// 2. anti-gaming capture
let ag = null;
if (!has('--no-capture')) { log('anti-gaming capture of the frozen 40-spot sample through the kit ...'); ag = await captureAll({ exp, ids: samples.ag, log }); writeJSON(path.join(RUN, 'capture.json'), { n: ag.n, bad: ag.bad, rows: ag.rows.map(({ screen, ...r }) => r) }); }

// 3. families
const fam = scoreFamilies({ exp, data, truth, picksBase, pickLog });

// 4. E/F
const key = writePackets(exp, data, samples, path.join(RUN, 'packets'));
const rv = scoreReviews(path.join(RUN, 'reviews'), key);

const rows = [
  { fam: 'AG', key: 'AG', name: 'anti-gaming: 40-spot real-UI capture = export, byte for byte (80 screens)', value: ag ? ag.n - ag.bad : 'skipped', bar: ag ? ag.n : 80, ok: !!ag && ag.bad === 0 && ag.n === samples.ag.length * 2, n: ag ? `${ag.bad} mismatched` : '--no-capture' },
  { fam: 'AG', key: 'X', name: 'export complete (every served spot, both variants) and frozen files intact', value: failed.length + frozenBad.length, bar: 0, ok: !failed.length && !frozenBad.length && exp.n === data.spots.length, n: `failed ${failed.length}, frozen files changed ${frozenBad.length}; not served by Drills (flat): ${exp.notServed.length}` },
  ...fam.rows,
  { fam: 'E', key: 'E', name: 'reviewers (Hal 0-5, 30 frozen spots, median of 3 then mean)', value: rv.E ? rv.E.value : 'pending', bar: 4.0, ok: rv.E ? rv.E.value >= 4.0 : null, n: rv.E ? `reviewers ${rv.E.reviewers.join(' / ')}` : `packet ready: runs/${label}/packets/E-packet.md` },
  { fam: 'F', key: 'F1', name: 'rule transfer: held-out picks predicted from the learn reveals', value: rv.F ? rv.F.heldPct : 'pending', unit: rv.F ? '%' : '', bar: 90, ok: rv.F ? rv.F.heldPct >= 90 : null, n: rv.F ? rv.F.reviewers.map(r => `${r.held}/${r.n}`).join(' / ') : `packets ready: F-stage1.md, F-stage2.md` },
  { fam: 'F', key: 'F2', name: 'rule transfer: silent breaks (wrong and the reveal does not say why)', value: rv.F ? rv.F.silent : 'pending', bar: 0, ok: rv.F ? rv.F.silent === 0 : null, n: rv.F ? rv.F.reviewers.map(r => r.silent.length).join(' / ') : '' },
  { fam: 'G', key: 'G2', name: 'LOG.md tests for touched files + table-shots (the lead runs them)', value: 'lead', bar: 'all pass', ok: null, n: 'not run by this gauge' },
];
const show = (r) => `${r.value}${typeof r.value === 'number' && r.unit ? r.unit : ''}`;
const bar = (r) => (typeof r.bar === 'number' ? (r.unit === '%' || ['A1', 'A2', 'A3', 'C1', 'C2', 'C4', 'D', 'F1'].includes(r.key) ? `${r.key === 'D' || r.key === 'F1' ? '>= ' : ''}${r.bar}%` : r.key === 'E' ? `>= ${r.bar}` : `${r.bar}`) : r.bar);
log(`\nGauge v18-reasons · ${label} · data ${data.model} · ${exp.n - exp.notServed.length} served spots of ${exp.n}`);
log('row  value        bar        result   what');
for (const r of rows) log(`${r.key.padEnd(4)} ${show(r).padEnd(12)} ${String(bar(r)).padEnd(10)} ${(r.ok === true ? 'PASS' : r.ok === false ? 'FAIL' : 'PENDING').padEnd(8)} ${r.name}${r.n ? ` (${r.n})` : ''}${r.base != null ? ` [R4 baseline ${r.base}]` : ''}`);
const allPass = rows.every(r => r.ok === true);
log(allPass ? '\nALL ROWS PASS' : `\n${rows.filter(r => r.ok === false).length} FAIL, ${rows.filter(r => r.ok == null).length} PENDING`);
const B = fam.detail.B;
writeJSON(path.join(HERE, 'runs', `${label}.json`), {
  gauge: 'v18-reasons', label, sha, dirty: dirty(), at: new Date().toISOString(), model: data.model, spots: exp.n, rows,
  detail: { A: fam.detail.A.slice(0, 300), Acount: fam.detail.A.length, B: Object.fromEntries(Object.entries(B).filter(([k]) => /^b\d/.test(k))), readWhys: B.readWhys, habitUnclassified: B.habitUnclassified, C: fam.detail.C, D: { pairs: fam.detail.D.pairs, sep: fam.detail.D.sep, sepText: fam.detail.D.sepText, namedCounts: fam.detail.D.namedCounts, unsepSample: fam.detail.D.unsepSample }, G: fam.detail.G, AG: ag ? ag.rows.filter(r => !r.ok).map(({ screen, ...r }) => r) : null, E: rv.E, F: rv.F },
});
log(`wrote tools/score/v18-reasons/runs/${label}.json`);
process.exit(allPass ? 0 : 1);
