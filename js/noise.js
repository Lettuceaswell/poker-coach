// Noise guard for every "you improved" claim (VAL-PT-007). A claim needs a real sample on both sides and a
// gain that clears sampling luck: the Wilson interval (Wilson 1927) of the recent window must sit above the
// Wilson interval of the earlier window (non-overlapping 99.5% (z = 2.8) bounds, strict because every answer is a fresh look, a deliberately strict bar: a small
// false-claim rate matters more here than catching every small real gain; Agresti & Coull 1998 on why Wilson
// beats the normal interval at small n). Pure functions, no DOM, no storage.
export const Z = 2.8;
export const MIN_RECENT = 15;   // answers in the recent window before any gain can be claimed
export const MIN_EARLIER = 15;  // answers in the comparison window
export const MIN_GAIN = 0.15;   // and at least 15 points of measured gain

export function wilson(k, n, z = Z) {
  if (!n) return { lo: 0, hi: 1 };
  const p = k / n, z2 = z * z, den = 1 + z2 / n, c = p + z2 / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
  return { lo: Math.max(0, (c - m) / den), hi: Math.min(1, (c + m) / den) };
}

// recent / earlier = { k, n } (successes, trials). Higher is better.
export function gainOk(recent, earlier, { minRecent = MIN_RECENT, minEarlier = MIN_EARLIER, minGain = MIN_GAIN } = {}) {
  if (!recent || !earlier || recent.n < minRecent || earlier.n < minEarlier) return false;
  const a = recent.k / recent.n, b = earlier.k / earlier.n;
  return a - b >= minGain && wilson(recent.k, recent.n).lo > wilson(earlier.k, earlier.n).hi;
}

// Personal best over per-session counts [{k, n}] (last = the session being judged). Needs a real sample in the
// last session and in the pooled earlier sessions, a lead over the best single earlier session, and a gain
// that clears the Wilson bar against the pooled earlier sessions (the best-of-many alone would be luck).
export function bestGain(sessions, { minN = 20 } = {}) {
  const last = sessions[sessions.length - 1];
  if (!last || last.n < minN) return null;
  const prev = sessions.slice(0, -1).filter(s => s.n >= 8);
  const pool = prev.reduce((a, s) => ({ k: a.k + s.k, n: a.n + s.n }), { k: 0, n: 0 });
  if (pool.n < minN) return null;
  const v = last.k / last.n, bestPrev = prev.reduce((b, s) => Math.max(b, s.k / s.n), 0);
  if (v - bestPrev < 0.01 || !gainOk(last, pool, { minRecent: minN, minEarlier: minN, minGain: 0.1 })) return null;
  return { v, bestPrev, d: v - bestPrev };
}
