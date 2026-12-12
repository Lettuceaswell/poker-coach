// Gauge v9-pool (frozen 2026-12-11, BEFORE the real-pool retune is judged by it). Supersedes v8's pool constants where listed;
// everything else is v8 unchanged. Written from evidence, not from the bots:
//   MEASURED  research/clubwpt-profiles.csv, 51 real profile cards (preflop only), shrunk K=300 hands -> REAL_BUCKETS.
//   LEVI      research/levi-reads-2026-12-11.md (his read, not measured): two-way flops are rare, usually 3-4 players -> MULTIWAY_FLOP.
//   ASSUMPTION nit postflop bands (no published per-type numbers; tight-passive players fold more and reach showdown less than regs).
// Persona parameters are feature knobs and are NOT here. Never edit this file to fit a tune; a new gauge gets a new folder.
import * as V8 from '../v8/pool-config.js';
export * from '../v8/pool-config.js';
export const ARCHETYPES = [...V8.ARCHETYPES, 'nit'];
export const FOLD_TO_CBET = { ...V8.FOLD_TO_CBET, nit: [50, 75] };        // ASSUMPTION
export const WTSD = { ...V8.WTSD, nit: [20, 32] };                         // ASSUMPTION
export const MULTIWAY_FLOP = [55, 75];                                      // LEVI
export const BUCKETS = ['nit', 'tight', 'middle', 'loosePassive', 'looseRaiser'];
export const bucketOf = (v, p) => (v <= 20 ? 'nit' : v <= 30 ? 'tight' : v <= 40 ? 'middle' : p <= 10 ? 'loosePassive' : 'looseRaiser');
export const REAL_BUCKETS = { nit: 7.8, tight: 23.5, middle: 39.2, loosePassive: 7.8, looseRaiser: 21.6 }; // MEASURED, % of seats
export const BUCKET_TOL = 6;      // percentage points; ~1 SE of a share near 25% at n=51 cards
export const SEAT_MIX = null;     // v8's archetype-weight check is retired (it checked the bots against guessed weights)
export const POOL_SEEDS = [8900001, 8900002];
