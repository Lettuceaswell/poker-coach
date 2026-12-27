# Gauge v31-exactturn: heads-up turn answers are worked out in full (DECISIONS D10, D20; ROADMAP A Truth)

Written 2026-12-27, before the judged run. Old = the v187 engine (`git archive`), new = this tree. E011 found the later-play rule 2.08 BB an option short on heads-up turns
without one pair. The new engine deals nothing there: every hand and type the read leaves him, every river, every play of the bots' formula, and at each of his later decisions
the best play on the menu (check, 33 / 66 / 100% pot, 2.5x, all-in when short; at most three raises a street). Live only, past 5 s it falls back to the dealt answer.

40 heads-up turn decisions nobody has seen (seed base 40,000,000), live settings, cold caches. Truth = the E011 oracle, written separately.
- T1 same as the oracle: every option within 0.01 BB, on every spot that did not fall back.
- T2 fall-backs: at most 2 of 40.
- T3 live error: mean squared error at most 0.1 of the old one (fall-backs counted).
- T4 reds: at most 5% are not mistakes to the oracle (D20's bar), and no more real mistakes missed than before.
- T5 wait: median no longer than the old one, slowest tenth no longer than the old one.
- T6 the whole live answer with its side questions (other tables, folds shifted, the read changed): median no longer than the old one, slowest tenth no longer than 1.2 of it.
- T7 the best play can't be worse than the rule: on every option the new value is at least a deep dealt answer (8 seeds x 900 hands, old engine) minus 3 standard errors and 0.1 BB (whole-chip rounding), in at least
  97% of options. The oracle and the engine share the rules of the game; this check does not share their later play.
Not judged: flops, three or more players (unchanged; must be the same to the last bit at a fixed seed on 10 flop, 10 three-way turn and 10 river spots = T8).

Ships only if all hold. Bars are never edited after this commit.

## Second try (written 2026-12-27 before it was run)
First judged run (`result-live.json`): T1-T5, T7, T8 hold; **T6 misses, median 1,825 ms against 1,774.** 30% of the time was one cache being asked for the same river table once a hand.
One change: the table is looked up once per river. No value changes. The same bars on 40 new spots (seed base 42,000,000), result in `result-live-2.json`.

**Second try: all eight bars hold, ships.** 40 new spots: squared error 13.3 -> 0.0 (worst gap to the oracle 1e-13 BB), wrongly red 13 of 78 -> 0 of 80, real mistakes missed 16 of 81 -> 1 of 81
(right on the edge of the bar), wait 1,191 -> 578 ms, whole answer 1,337 -> 1,210 ms, no fall-backs. Every option is at least the deep dealt answer (156 of 156).
