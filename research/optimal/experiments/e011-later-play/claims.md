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
