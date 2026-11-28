// Gauge v4: 7 v1 preflop bands (15 pts) from a preflop-6 bin via the FROZEN v1 decoder (read-only import).
import path from 'node:path';
import { preflopSpots } from '../frozen-preflop.js';
import { FIXTURES, clamp, r3 } from './lib.js';

/** returns {points,max,items,error?}; a decoder throw (bin layout changed) => points 0 + error. */
export function bandsOf(binFile) {
  const c = FIXTURES.v1().preflop;
  let spots;
  try { spots = preflopSpots(binFile).spots; }
  catch (e) { return { points: 0, max: 15, items: [], error: String(e.message || e), layoutChange: true }; }
  let total = 0;
  const items = Object.entries(c.spots).map(([k, b]) => {
    const v = spots[k];
    const dist = v < b.lo ? b.lo - v : v > b.hi ? v - b.hi : 0;
    const pts = b.pts * clamp(1 - dist / c.falloff_pp);
    total += pts;
    return { name: `preflop ${k}`, points: r3(pts), max: b.pts, pct: r3(v), band: [b.lo, b.hi] };
  });
  return { points: r3(total), max: 15, items };
}
export const bandsOfRoot = root => bandsOf(path.join(root, 'data/preflop-6.bin'));
