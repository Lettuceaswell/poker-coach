// Multi-seed pricing for baked drill spots (ROADMAP A: truth of the drill grades, 2026-12-14).
// brAnswer draws, once per call, 40 pseudo posterior hands and the flop's turn-card pool from its seed. They steer the hero's
// later decisions in every sampled world, so they shift every world the same way, and the per-world 95% interval cannot see it.
// Measured: drill 70 (turn, 19.5 bet) +4.09 BB on seed s, +7.8..+8.8 on three other seeds, each with a ±0.7 BB "95%" interval.
// The fix for baked data: price K seeds, report their mean, and take the interval from the spread of the K seed means
// (t quantile, K-1 df), never narrower than the pooled within-seed error. The live phone solve is unchanged.
// Exact answers (river enumeration) are seed-free: if two seeds agree on every option to 1e-9, stop there.
import { brAnswer } from '../js/postflop/poolbr.js';

export const SEEDS_K = 5;
const T975 = { 1: 12.71, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262 };
export const seedK = (seed, k) => (seed + Math.imul(k, 1000003)) >>> 0;

export function brAnswerMulti(spot, { seed, timeBudgetMs, K = SEEDS_K, ...rest } = {}) {
  const runs = [];
  for (let k = 0; k < K; k++) {
    runs.push(brAnswer(spot, { ...rest, seed: seedK(seed, k), timeBudgetMs }));
    if (k === 1 && runs[0].options.every((o, i) => Math.abs(o.bb - runs[1].options[i].bb) < 1e-9)) break; // exact: seed-free
  }
  const n = runs.length, keys = runs[0].options.map(o => o.key);
  const options = runs[0].options.map((o0, i) => {
    const m = runs.map(r => r.options.find(x => x.key === o0.key).bb), mean = m.reduce((a, b) => a + b, 0) / n;
    if (n < K) return { ...o0, bb: mean, seeds: n }; // exact
    const between = m.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1) / n;
    const within = runs.reduce((a, r) => { const x = r.options.find(y => y.key === o0.key); return a + ((x.hi - x.lo) / 2 / 1.96) ** 2; }, 0) / n / n;
    const hw = T975[n - 1] * Math.sqrt(Math.max(between, within));
    return { ...o0, bb: mean, lo: mean - hw, hi: mean + hw, n: runs.reduce((a, r) => a + r.options[i].n, 0), seeds: n };
  });
  // the pick: the best pooled mean (data-invariant: pick = best row); reads come from the first seed run with that pick, else seed 0
  // (bake-reasons rewrites the reason from the Decider afterwards)
  const votes = {}; for (const r of runs) votes[r.pick] = (votes[r.pick] || 0) + 1;
  const pick = options.reduce((a, o) => (o.bb > a.bb ? o : a)).key;
  const base = runs.find(r => r.pick === pick) || runs[0];
  const pk = options.find(o => o.key === pick);
  const clear = options.every(o => o.key === pick || pk.lo > o.hi);
  return { ...base, options: options.filter(o => keys.includes(o.key)), pick, clear, close: !clear, seeds: n, seedPicks: votes };
}
