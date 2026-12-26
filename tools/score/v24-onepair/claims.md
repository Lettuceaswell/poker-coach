# Gauge v24-onepair: the engine must price his calls and checks as if he plays the later streets well

Frozen 2026-12-25 before the new rule was written. ROADMAP phase A (Truth). Number it moves: how far a red flop / turn grade for not betting or
raising a pair is from what the bet really earns.

**Diagnosis** (`diag.mjs`, 14,000 hands, seed 32; gain of the pick over the best play of another kind, BB; +- is 2 SE):

| family | said | true hands | real bots | later streets played by the coach | "later" step |
|---|---|---|---|---|---|
| raise, 3+ players, strong pair (162) | 8.1 | 10.7 | 9.4 | 2.3 | **7.1 +-3.1** |
| raise, heads-up, strong pair (160) | 6.8 | 6.5 | 6.3 | 2.7 | **3.5 +-2.5** |
| bet, heads-up, strong pair (155) | 8.1 | 7.9 | 8.6 | 6.4 | **2.2 +-2.0** |

The read of their hands and the copy of the bots add about nothing. The fixed rule that plays his later streets inside the rollout (`heroHeuristic`)
does: it wins 43.9 BB after a multiway call where the coach's own picks win 53.9, but only 3 BB less after a raise. So calls and checks are
priced too low, and bets and raises look too good beside them.

**Bars** (new rule against the shipped one; dev seed 32, judged once on fresh seeds 41 and 42 pooled, each engine on the red spots it picks itself):
- P1 the rule earns: against the real bots, seat 0 on the new rule wins more than on the old rule after the passive option (mean minus 2 SE above 0),
  and not less after the aggressive one (mean plus 2 SE at or above 0).
- P2 honest: `fresh` minus `played`, pooled over every red one-pair spot, is at most 1.0 BB or at most half of the old engine's on the same seeds.
- P3 better play: whole hands, seat 0 on the new engine's picks against the old engine's (same cards, flop and turn picks), is not worse (mean plus 2 SE at or above 0).
- P4 speed: at the live time budget it still draws at least half as many worlds as before.
- P5 river answers are byte for byte the same.

Ships only if all five hold. Thresholds are never edited after this commit.
