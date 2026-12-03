// Pool realism (10): share of ALL targets (v7 preflop + v8 postflop) in band on BOTH frozen seeds. Exposes poolInBand(root) for the veto.
import * as C from '../pool-config.js';
import { postflopStatsWorker } from '../postflop-stats.js';
import { log, round } from '../lib.js';
export const MAX = 10;
const TARGETS = ['vpip', 'pfr', 'openLimp', 'multiway', 'fishFoldTo3bet', 'passiveRiverAggr', 'passiveRiverRaise', 'wtsdTable',
  ...C.ARCHETYPES.map(k => 'foldToCbet.' + k), ...C.ARCHETYPES.map(k => 'wtsd.' + k), 'seatMix'];
export const measure = async (root, opts = {}) => {
  const hands = Math.max(1000, Math.round(C.POOL_HANDS * (opts.seedsScale ?? 1)));
  log(`[pool] ${C.POOL_SEEDS.length} seeds x ${hands} hands`);
  return Promise.all(C.POOL_SEEDS.map(seed => postflopStatsWorker({ root, seed, hands })));
};
export function score(runs) {
  const res = {}; let inb = 0;
  for (const t of TARGETS) {
    const per = runs.map(r => (t === 'seatMix' ? { v: null, inBand: r.mixInBand } : r.stats[t]));
    const ok = per.every(x => x && x.inBand);
    res[t] = { inBand: ok, perSeed: per.map(x => x && { v: round(x.v, 1), n: x.n, inBand: x.inBand, band: x.band }) }; if (ok) inb++;
  }
  return { targets: res, inBand: inb, total: TARGETS.length, failing: TARGETS.filter(t => !res[t].inBand) };
}
export async function poolInBand(root, opts = {}) {
  const runs = opts.runs || await measure(root, opts); if (runs.some(r => r.unsupported)) return { ok: false, reason: runs.find(r => r.unsupported).reason, failing: [] };
  const s = score(runs); return { ok: s.inBand === s.total, ...s };
}
export async function run(root, opts = {}) {
  const runs = await measure(root, opts);
  if (runs.some(r => r.unsupported)) return { points: 0, max: MAX, subs: { pool: { points: 0, max: MAX, raw: null } }, notes: [runs[0].reason] };
  const s = score(runs); const pts = MAX * s.inBand / s.total;
  return { points: round(pts, 2), max: MAX, subs: { pool: { points: round(pts, 2), max: MAX, raw: `${s.inBand}/${s.total} targets in band`, ...s } }, notes: s.failing.length ? ['out of band: ' + s.failing.join(', ')] : [] };
}
