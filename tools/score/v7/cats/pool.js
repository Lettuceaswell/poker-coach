// Pool category (15 pts): pool-stats in-process per frozen seed. 6 stats x 2 pts + mix check 3.
import { poolStats } from '../../../pool-stats.js';
import { CFG, zero, r2 } from './common.js';
const CAT = 'Pool', STAT_PTS = 2, MIX_PTS = 3;
const NAMES = { vpip: 'table VPIP', pfr: 'table PFR', openLimp: 'open-limp', multiway: '3+ players on flop', fishFoldTo3bet: 'fish fold to 3-bet', passiveRiverAggr: 'passive river aggression' };

export async function run(root, opts = {}) {
  const seeds = opts.seeds || CFG.POOL_SEEDS, hands = opts.hands || CFG.POOL_HANDS;
  const out = [];
  try {
    const runs = [];
    for (const seed of seeds) {
      const r = await poolStats({ root, seats: CFG.SEATS, hands, seed, pool: 'clubwpt', cfg: CFG });
      if (r.unsupported) { for (const k of Object.keys(NAMES)) out.push(zero('pool.' + k, CAT, STAT_PTS, r.reason)); out.push(zero('pool.mix', CAT, MIX_PTS, r.reason)); return out; }
      runs.push(r);
    }
    for (const k of Object.keys(NAMES)) {
      const per = runs.map(r => r.stats[k]);
      const ok = per.filter(s => s.inBand).length;
      out.push({ id: 'pool.' + k, category: CAT, points: r2(STAT_PTS * ok / runs.length), max: STAT_PTS,
        reason: `${NAMES[k]}: ${per.map(s => (s.v == null ? 'n/a' : s.v.toFixed(1)) + (s.enoughSample ? '' : ' (n too small ' + s.n + ')')).join(' / ')} vs band ${CFG.BANDS[k].join('-')}`, raw: per.map(s => ({ v: s.v, n: s.n, inBand: s.inBand })) });
    }
    let okSeeds = 0; const dev = [];
    for (const r of runs) {
      const worst = Math.max(...Object.keys(CFG.SEAT_MIX).map(a => Math.abs((r.mix[a] || 0) - CFG.SEAT_MIX[a])));
      dev.push(r2(100 * worst)); if (worst <= CFG.MIX_TOL) okSeeds++;
    }
    out.push({ id: 'pool.mix', category: CAT, points: r2(MIX_PTS * okSeeds / runs.length), max: MIX_PTS,
      reason: `worst archetype share deviation (pp) per seed: ${dev.join(' / ')}, tolerance ${100 * CFG.MIX_TOL}`, raw: runs.map(r => r.mix) });
  } catch (e) {
    return [zero('pool.error', CAT, STAT_PTS * 6 + MIX_PTS, 'pool sim failed: ' + (e.message || e))];
  }
  return out;
}
