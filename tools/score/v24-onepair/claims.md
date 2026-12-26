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

## Results (appended 2026-12-26; fresh seeds 41 and 42, 8,000 hands each per engine): all five bars hold, ships
- **P1** the new rule against the old, real bots, 727 red spots: after the check / call / fold **+2.9 +-0.8 BB**, after the bet / raise +1.0 +-0.9. (On the old engine's 764 spots: +3.2 +-0.8 and +0.0 +-0.9.)
- **P2** `fresh` minus `played`: **-0.7 BB** (said 4.7, earned 5.4). Old engine, same seeds: +1.7 (7.1 against 5.4); heads-up raises 5.0 said, 1.8 earned.
- **P3** 30,000 whole hands, 2,413 played differently: +5.6 +-12.6 BB per 100 hands (2 SE). Not worse; not proven better.
- **P4** median worlds at the live budget: heads-up 1,088 against 1,408 (77%), three or more players 384 against 384.
- **P5** 30 river spots: none different. With `oldRule` the new code repeats the old answers, 20 of 20.

Still visible: about 1 BB of "it looked best" on the pick itself (`said` minus `fresh`), largest for multiway raises (2.3).
Raw runs: `runs/*.jsonl.gz` (gunzip, then `diag.mjs report`).

## Scope decision (2026-12-26, after the bars, before shipping): one-pair hands only
The re-priced data failed two older sourced gates the bars above did not cover: with a set and three or more players in, the new rule checks the flop
11 of 12 times (v10-mw M1) and the turn against two regulars 12 of 12 (M4), and air no longer bets less multiway than heads-up (C5). Against our bots
trapping may really pay that much; against people the sources say bet. The suspect is the bots' betting when checked to (`bluff` 0.3 on the flop and
turn, an assumption band). So the new rule prices only what was measured here, `strong` and `medium` hands (`lookScope`); very strong hands and air
keep the fixed rule. P1, P2, P4 and P5 were measured on exactly those hands and stand; P3 is run again on the scoped engine (seed 43).

**P3 on the scoped engine (30,000 hands, seed 43, 1,022 played differently): +11.5 +-8.9 BB per 100 hands (2 SE).** Better, not only "not worse". It is
one seed, against our bots.
Stored answers after the merge: 44 of about 2,060 changed kind (23 drills, 18 check-up spots, 3 items); 8 spots dropped. Full suite 52 of 52.
