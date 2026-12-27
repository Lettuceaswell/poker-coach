# E011: what does the stand-in for his later play cost a "vs this table" answer?

Written 2026-12-27 before the run. Decides DECISIONS D10 and D20. ROADMAP phase A (Truth).

**Question.** A flop or turn answer assumes he plays later streets by a rule (`heroLook` for one pair, `heroHeuristic` for the rest), so its BB are "at least".
How far under the best possible play is it, and does that change the pick or a red grade?

**Oracle** (`exact.mjs`). Heads-up turn spots, where everything can be written out: every hand and type the read leaves him, every river card, every bet the bots'
own formula makes, and at each of his later decisions the play worth most against the hands still possible (check, 33 / 66 / 100% pot, 2.5x, all-in when short;
no raise after the third one in). No sampling. It shares the engine's rules, read and bot formula, so it tests the later play only, not the model of the table.

**Spots.** 40 heads-up turn decisions from seeded bot games (seed base 38,000,000), 20 one-pair ("look") and 20 other. Engine = 6 draws x 1,500 hands.

**Rulings, set now** (bar from D10: 0.5 BB):
- Mean shortfall over options at most 0.5 BB, and the engine's pick gives up at most 0.5 BB on average against the oracle: D10 KEEP, "at least" may go on turns.
- Over the bar for one of the two groups: that group's later play is a FIX (same oracle as its gauge).
- D20: if over 5% of the engine's red grades are not mistakes to the oracle, those spots leave the rated sets until the fix.
Limit: says nothing direct about flops or pots with three or more players.

## Result (run 2026-12-27)
| Group | Spots | Shortfall, BB an option (by spot) | The pick gives up | Red, but not a mistake | Real mistakes missed |
|---|---|---|---|---|---|
| One pair (`heroLook`) | 20 | 0.37 (0.38 +-0.37) | 0.01 BB | 2 of 37 | 9 of 44 |
| Other hands (`heroHeuristic`) | 20 | **2.08 (2.06 +-1.59)** | 0.40 BB | 3 of 33 | 10 of 40 |
| All | 40 | 1.21 (1.22 +-0.85) | 0.20 BB | **5 of 70 (7.1%)** | 19 of 84 |

- **One pair: within the bar.** **Other hands: over it, so a FIX.** The rule leaves about 2 BB an option on the table, mostly by missing later value and bluffs.
- **D20 trips:** 7.1% of reds are not mistakes, bar 5%. The count is small (5 of 70), so the true share could sit on either side of the bar; the rule was set before the run and stands.
- **The oracle had a bug in its first run, found after it.** It remembered a player's action chances under `type + 8 x win chance`, and two different hands can share that
  number (type 0 at 50%, type 2 at 25%). A second, separately written solver disagreed by up to 0.1 BB, which exposed it. Fixed (`+ win chance / 2`), the two agree to 1e-14 BB
  on 8 of 8 turns, and the whole run was repeated: the table above is the repeat. No ruling changed (first run: 0.38 / 2.08 / 1.22 BB, the same red counts).
- The exact answer took 1.3 s (median) and 17.7 s (worst) in this plain version on a busy PC.
- Not covered: flops, and pots with three or more players.
