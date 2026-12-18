// DECISIONS D3 (2026-12-17): the shown accuracy is the larger of the two players' best-response gains, in % of the root pot.
// With rake the game is not zero-sum, and the mean (solver.exploitability(), NashConv / 2) can hide one player's large gain
// (PioSolver docs; Gibson 2013). Kept outside solver.js on purpose: solver.js is a frozen file of the flop library
// (tools/solve9/accept.js FROZEN), and this reads only its public values.
export function maxGainPct(solver) {
  const [b0, b1] = solver.bestResponseValues(), [v0, v1] = solver.evs();
  return Math.max(b0 - v0, b1 - v1) / solver.rootPot * 100;
}
