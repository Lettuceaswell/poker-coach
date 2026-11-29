// Gauge v4 category: calibrated-preflop-landed (10 pts), VAL-G4-007. Bound to the live bin.
// For N in 6,5,4,3 data/calib/landed-N.json = {players, md5, roundDir, round, baseline:{nashconvMbb,minutes,iterations},
//   candidate:{...}, tol, gates:{sbLimp,btnRfi,bbDef,nashconv}, pass, appliedAt} counts only if
//   md5 == md5(live data/preflop-N.bin), pass === true, roundDir exists in the worktree, candidate.nashconvMbb <= baseline.nashconvMbb*(1+T)
//   (T frozen below; the record's own `tol` is IGNORED), and for 6-max no v1 band scores lower than on the base bin
//   (git show of the base-commit bin) and the band total >= 8.41. 6-max counts => 5 pts; each of 5/4/3 that counts +5/3. 0 if 6-max fails.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bandsOf } from './bands.js';
import { md5File, r3, readJson } from './lib.js';

export const T = 0.25; // NashConv tolerance: MCCFR at 1-3 min per solve is noisy; frozen, independent of apply.js
export const BASE_COMMIT = 'abec6cb'; // v1-v4 reference commit whose data/preflop-6.bin defines the band floor
export const BASE_BAND_TOTAL = 8.41;
const NS = [6, 5, 4, 3];

function baseBands(root) { // per-band points of the base-commit bin (decoded from git, temp file)
  const tmp = path.join(process.env.TMPDIR || '/tmp', `v4-basebin-${process.pid}.bin`);
  try {
    const gz = path.join(root, 'data/preflop-6.bin');
    // data/preflop-6.bin is gitignored (real file); the tracked artifact is data/preflop-6.bin.gz
    const buf = execFileSync('git', ['show', `${BASE_COMMIT}:data/preflop-6.bin.gz`], { cwd: root, maxBuffer: 1 << 28 });
    fs.writeFileSync(tmp, execFileSync('gzip', ['-dc'], { input: buf, maxBuffer: 1 << 28 }));
    return bandsOf(tmp);
  } catch (e) { return { error: String(e.message || e) }; }
  finally { try { fs.unlinkSync(tmp); } catch {} }
}

export function judgeRecord(root, n, base) {
  const f = path.join(root, `data/calib/landed-${n}.json`);
  if (!fs.existsSync(f)) return { n, counts: false, why: 'no record' };
  let rec; try { rec = readJson(f); } catch (e) { return { n, counts: false, why: 'unparseable record' }; }
  const bin = path.join(root, `data/preflop-${n}.bin`);
  if (!fs.existsSync(bin)) return { n, counts: false, why: 'no live bin' };
  const live = md5File(bin);
  if (rec.md5 !== live) return { n, counts: false, why: `md5 mismatch (record ${rec.md5}, live ${live})` };
  if (rec.pass !== true) return { n, counts: false, why: 'pass is not true' };
  if (!rec.roundDir || !fs.existsSync(path.join(root, rec.roundDir))) return { n, counts: false, why: `roundDir ${rec.roundDir} missing` };
  const b = rec.baseline && rec.baseline.nashconvMbb, c = rec.candidate && rec.candidate.nashconvMbb;
  if (!Number.isFinite(b) || !Number.isFinite(c)) return { n, counts: false, why: 'nashconv missing' };
  if (!(c <= b * (1 + T))) return { n, counts: false, why: `candidate NashConv ${c} > baseline ${b} x (1+${T})` };
  const out = { n, counts: true, nashconv: { baseline: b, candidate: c, T }, ignoredTol: rec.tol };
  if (n === 6) {
    const cur = bandsOf(bin);
    if (cur.error) return { n, counts: false, why: 'band decode failed: ' + cur.error };
    if (!base || base.error) return { n, counts: false, why: 'base bands unavailable: ' + (base && base.error) };
    const worse = cur.items.filter((it, i) => it.points < base.items[i].points - 1e-6).map(it => it.name);
    if (worse.length) return { n, counts: false, why: 'bands worse than base: ' + worse.join(',') };
    if (cur.points < BASE_BAND_TOTAL - 0.005) return { n, counts: false, why: `band total ${cur.points} < ${BASE_BAND_TOTAL}` };
    out.bandTotal = cur.points;
  }
  return out;
}

export async function run(ctx) {
  const needBase = fs.existsSync(path.join(ctx.root, 'data/calib/landed-6.json'));
  const base = needBase ? baseBands(ctx.root) : null;
  const items = NS.map(n => judgeRecord(ctx.root, n, base));
  const six = items.find(i => i.n === 6).counts;
  let pts = 0;
  if (six) pts = 5 + items.filter(i => i.n !== 6 && i.counts).length * 5 / 3;
  for (const i of items) { i.name = `calib ${i.n}-max`; i.points = i.n === 6 ? (i.counts ? 5 : 0) : (six && i.counts ? r3(5 / 3) : 0); i.max = i.n === 6 ? 5 : r3(5 / 3); }
  return { points: r3(pts), max: 10, items, notes: { T, baseBandTotal: BASE_BAND_TOTAL, baseCommit: BASE_COMMIT } };
}
