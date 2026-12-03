// Gauge v7 frozen constants for the ClubWPT pool (machine-readable twin of POOL.md).
// Persona parameters and the softening p are NOT here: they are feature knobs.
export const ARCHETYPES = ['reg', 'casual', 'fish', 'bigfish', 'maniac'];
export const SEAT_MIX = { reg: 0.15, casual: 0.30, fish: 0.30, bigfish: 0.15, maniac: 0.10 };
export const MIX_TOL = 0.04;            // absolute tolerance on observed archetype seat share
export const BANDS = {                  // percent
  vpip: [32, 40],
  pfr: [12, 18],
  openLimp: [12, 25],
  multiway: [40, 60],                   // % of flops with 3+ players
  fishFoldTo3bet: [30, 45],             // fish + bigfish openers
  passiveRiverAggr: [0, 25],            // casual+fish+bigfish: (bet+raise)/river actions, ASSUMPTION (B6)
};
export const MIN_SAMPLE = {             // denominator counts per frozen seed
  vpip: 10000, pfr: 10000, openLimp: 3000, multiway: 3000, fishFoldTo3bet: 150, passiveRiverAggr: 2000,
};
export const POOL_SEEDS = [7001, 7002];
export const POOL_HANDS = 20000;
export const SEATS = 8;
export const RAKE = { pct: 0.05, capBB: 8 };
export const COVERAGE_SEEDS = [7301, 7302];
export const COVERAGE_HANDS = 3000;     // hands per seed (time-capped, see cats/coverage.js)
export const EXPLOIT_SEEDS = [7701, 7702];
export const EXPLOIT_HANDS = 12000;     // hands per seed per table per arm
export const EXPLOIT_MIN_HANDS = 20000; // total paired hands per table below which points are 0
export const ROBUST_TOL_BB100 = -3;     // paired (table-answer minus Balanced) vs regular-only table
export const ROBUST_ZERO_BB100 = -6;    // robustness points reach 0 here
export const GAIN_FULL_BB100 = 5;       // vs-pool CI lower bound for full points
