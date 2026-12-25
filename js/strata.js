// PHASE-B W2 (overseer, v9 climb gauge): answer strata for rated sets (Today, placement, check-up). Pure.
// a rated set is served by which one-button play would be right, so no single
// button out-rates a learner. fold .3, call .3, agg (bet/raise) .3, check .1; a short stratum is filled from the others in proportion.
// Is the answer clear enough to test him on? Clear = no other KIND of play (fold / check or call / bet or raise) comes close: the engine's stored
// margin, the same rule the grade uses (br-view gradeOptions). sp.close also counts two bet sizes worth about the same, which threw out
// 196 of 246 spots where betting is plainly right (2026-12-25). A spot without stored facts falls back to it.
export const isClear = (sp) => !!sp && (sp.facts && typeof sp.facts.close === 'boolean' ? !sp.facts.close : !sp.close);
// D21: and it holds whoever sits there. Only these move the Table Rating.
export const isFirm = (sp) => isClear(sp) && !sp.tableDep;
export const STRATA = { fold: 0.3, call: 0.3, agg: 0.3, check: 0.1 };
export const stratumOf = (sp) => { const k = String(sp.pick).split(':')[0]; return k === 'bet' || k === 'raise' ? 'agg' : k in STRATA ? k : 'agg'; };
// whole-spot targets per stratum for n spots, given how many each stratum has available
export function strataTargets(n, have) {
  const K = Object.keys(STRATA), cap = (k) => have[k] || 0, ideal = Object.fromEntries(K.map(k => [k, 0]));
  let left = Math.min(n, K.reduce((a, k) => a + cap(k), 0));
  for (let it = 0; it < 8 && left > 1e-9; it++) { // water-fill: share in proportion, a stratum stops at what it has
    const open = K.filter(k => cap(k) - ideal[k] > 1e-9); if (!open.length) break;
    const W = open.reduce((a, k) => a + STRATA[k], 0); let used = 0;
    for (const k of open) { const g = Math.min(left * STRATA[k] / W, cap(k) - ideal[k]); ideal[k] += g; used += g; }
    left -= used;
  }
  const t = Object.fromEntries(K.map(k => [k, Math.floor(ideal[k] + 1e-9)]));
  let rest = Math.min(n, K.reduce((a, k) => a + cap(k), 0)) - K.reduce((a, k) => a + t[k], 0);
  // whole spots: largest remainder; a tie goes to the heavier stratum (15 spots: 5 / 5 / 4 / 1, so no button tops 40%)
  for (const k of K.slice().sort((a, b) => (ideal[b] - t[b]) - (ideal[a] - t[a]) || STRATA[b] - STRATA[a])) { if (rest <= 0) break; if (t[k] < cap(k)) { t[k]++; rest--; } }
  return t;
}
