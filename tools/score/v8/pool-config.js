// Gauge v8 frozen constants for the ClubWPT pool (machine twin of POOL.md). Written BEFORE any engine answer or
// postflop-tuned bot existed (decision R8-D2). Persona parameters are feature knobs and are NOT here.
import * as V7 from '../v7/pool-config.js';
export const ARCHETYPES = V7.ARCHETYPES;
export const SEAT_MIX = V7.SEAT_MIX;
export const MIX_TOL = V7.MIX_TOL;
export const SEATS = 8;
export const RAKE = { pct: 0.05, capBB: 8 };
// v7 preflop bands re-asserted unchanged (percent).
export const PRE_BANDS = V7.BANDS;
export const PRE_MIN_SAMPLE = V7.MIN_SAMPLE;
// Postflop bands (percent). Each: [lo, hi], source tag in POOL.md.
// foldToCbet: facing the FIRST bet on the flop, made by the preflop last aggressor, share that fold; by archetype of the folder.
export const FOLD_TO_CBET = { reg: [45, 65], casual: [35, 55], fish: [20, 40], bigfish: [15, 35], maniac: [25, 45] };
// WTSD: of seat-hands that saw the flop, share that reach showdown without folding. Table-level and by archetype.
export const WTSD_TABLE = [28, 38];
export const WTSD = { reg: [24, 32], casual: [28, 38], fish: [33, 45], bigfish: [33, 48], maniac: [28, 40] };
// River raise frequency of passive types: raises / (raises + calls + folds) when facing a river bet; casual+fish+bigfish pooled.
export const PASSIVE_RIVER_RAISE = [1, 8];
// Passive river aggression (bet+raise)/river actions, casual+fish+bigfish: v7 band 0-25 kept (PRE_BANDS.passiveRiverAggr).
export const MULTIWAY_FLOP = [40, 60];
export const POST_MIN_SAMPLE = { foldToCbet: 300, wtsd: 2000, passiveRiverRaise: 300, passiveRiverAggr: 2000, multiway: 3000, tableWtsd: 10000 };
// No turn-aggression target: no source found, so it is NOT scored (omitted rather than invented).
export const POOL_SEEDS = [8800001, 8800002];
export const POOL_HANDS = 20000;
export const RESEAT_EVERY = 250;
