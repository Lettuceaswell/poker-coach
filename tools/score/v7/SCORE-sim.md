# Gauge v7: sim categories (merged into SCORE.md by w-gauge-ui)

| category | points | module | what |
|---|---|---|---|
| Pool | 15 | tools/score/v7/cats/pool.js | 6 stats x 2 pts (fraction of the frozen seeds in band with enough sample) + mix check 3 |
| Coverage | 20 | tools/score/v7/cats/coverage.js | preflop exact share x 10 + postflop solved/locked share x 10 over seeded 8-seat hero decisions; thin nodes are estimates and score 0 |
| Exploit | 20 | tools/score/v7/cats/exploit.js | vs pool: 12 x clamp(CI lower bound of table-answer minus Balanced / 5 BB/100); robustness vs regs: 8 pts at >= -3 BB/100, linear to 0 at -6 |

Every module: `export async function run(root, opts) -> [{id, category, points, max, reason, raw}]`; never throws; 0 points when the feature API is missing.
Constants: tools/score/v7/pool-config.js. Targets: POOL.md.
