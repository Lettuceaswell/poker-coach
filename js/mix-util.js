// Tiny shared helpers for strategy mixes (B-021). Pure, node-importable, no DOM.
// The preflop solves write a perfectly flat row (equal bytes: 33/33/33, 50/50) wherever a hand never reaches a node: there were
// no regrets to read. Measured: 10.4M of 12.2M rows in preflop-8.bin are flat, and no row is all zeros, so a flat row is the
// only signal in the data. That is "never reached with this hand", not a strategy: never show it as solved, never grade against it.
// mix: array of numbers, or of { freq } (stored mixes are rounded to 3 decimals, so allow a small tolerance).
// A flat 2-way row (50/50) can also be a real mix, so it counts only with evidence: pass reach = this hand's own reach at the
// node (explain.js reachAt) and below 5% it is unreached. 3+ actions exactly flat is unreached on its own.
// Used by the replay and live grading (js/app.js); the Library and Lab can import it for their own "not reached" labels
// (Lab node lock: pass { minActs: 2 } when the locked line is known to cut reach to zero).
export const REACH_MIN = 0.05;
export function isUnreached(mix, { tol = 0.002, minActs = 3, reach = null } = {}) {
  if (!mix || mix.length < 2) return false;
  const f = mix.map(m => (typeof m === 'number' ? m : m && m.freq)).filter(x => typeof x === 'number');
  if (f.length < 2) return false;
  const u = 1 / f.length;
  if (!f.every(x => Math.abs(x - u) <= tol)) return false;
  if (f.length >= minActs) return true;
  return reach != null && reach < REACH_MIN;
}

export const UNREACHED_WORDS = 'Not reached: Balanced never takes this line with this hand, so there is no answer here to grade against.';
