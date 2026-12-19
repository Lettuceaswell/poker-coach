# E019: a multi-valued leaf for the depth-limited flop (design, 2026-12-19)

D7/E004: the flop solve stops at the turn close and values it as showdown equity averaged over river cards. That leaf
says "nobody bets the river", so the BB's flop under-defends and IP gains 1.73% of pot against it in the full game (bar
0.5%). D34: full river trees don't fit at real ranges, and the phone can never hold one. E018 tests a lite river tree.
This is the other route: keep the depth limit, change what the leaf is worth.

## 1. The mechanism in the source (what the paper actually says)

Brown, Sandholm & Amos, "Depth-Limited Solving for Imperfect-Information Games", NeurIPS 2018 (arXiv 1805.08195; read
2026-12-19 from the arXiv PDF):

- At the depth limit the opponent is not assumed to play one fixed strategy. "The opponent may choose among a number of
  strategies for the remainder of the game"; each one gives a different value to every leaf, and the choice is made
  **separately at each leaf infoset**, so 10 strategies over 100 leaf infosets is 10^100 combined strategies (§4).
- Theory (Prop. 1): if the searcher played a Nash strategy before the subgame, knowing the leaf values of that strategy
  against **every pure opponent continuation** is enough to recover a Nash strategy inside the subgame. In practice "a
  few" continuations do: "excellent performance is obtained in poker with fewer than ten opponent strategies".
- How the continuations are made: from a **blueprint** (an abstract whole-game solve). Either the *bias* approach
  (blueprint with fold x10 renormalised, biased to check/call, biased to bet/raise: four strategies, used on Modicum's
  second round) or the *self-generative* approach (add approximate best responses one at a time, double-oracle style;
  ten strategies on the first round). Leaf values: stored in a table, or estimated by Monte Carlo rollouts of the
  stored strategies (three rollouts per leaf), or a DNN.
- Results: in no-limit flop hold'em, exploitability against an off-tree bet falls as continuations are added and at 16
  values is close to having the bet in the abstraction (Fig. 2; read from the figure, no table). Modicum (4-core CPU,
  16 GB, 700 core hours of blueprint) beat Baby Tartanian8 and Slumbot; naive depth-limited solving (one value per leaf)
  lost to Baby Tartanian8 (Table 1).
- Pluribus (Brown & Sandholm, Science 2019) uses the same leaf with **both** players choosing among k = 4 continuations
  (blueprint, and blueprint biased toward folding, calling, raising). *Stated from memory of the Pluribus paper's
  supplement, not re-read this session.*

What we don't have: a blueprint. The paper's guarantee rests on the continuations being good strategies of the real
rest-of-game (biased blueprints, or best responses). Our continuations below are hand-written rules, so **no guarantee
carries over**; E019 measures what they buy. That is the main thin spot in this design (speculative until measured).

## 2. The leaf as built here (`input.mvLeaf`, opt-in)

Where: every turn close in a depth-limited flop solve with chips behind (the nodes that today are `EQ` leaves on a
4-card board). All-in closes keep today's exact runout. Flop all-ins are unchanged.

**Continuations.** One menu, used by both players. A continuation is a rule for the river, applied per river card:

| k | name | bets as first bettor (OOP first; IP when checked to), 66% pot | calls a bet |
|---|---|---|---|
| 0 | passive | never | top 50% |
| 1 | value | top 20% | top 35% |
| 2 | polar | top 25% + bottom 12% | top 45% |
| 3 | aggressive, sticky | top 35% + bottom 20% | top 65% |

"Top x%" is by hand strength on that 5-card board, as a weighted share of the player's own **input range** (the range at
the flop root, weights as given, combos live on that board, ties at mid-rank). One bet, no raise. If both pick k = 0
nobody bets and the leaf equals today's showdown leaf exactly (tested: `mv-test.mjs` (1)).

**The choice.** At each leaf both players choose a continuation **simultaneously and per combo** (Pluribus style: both
choose; the paper's own version lets only the opponent choose, with the searcher fixed to the blueprint, which we
don't have). It is a small simultaneous matrix game at the leaf: each player has regrets and strategy sums over K = 4,
updated by the same DCFR as every other node. The choice is per leaf, so across the ~thousands of turn closes the
combined river behaviour is rich even with four rules.

**The value matrix.** For a leaf with half-pot H, bet B = min(0.66 x pot, stack), OOP combo h, IP combo j, river card c
(pairs sharing a card excluded), with s = sign(strength h - strength j) on board + c:

| OOP's rule says | IP's rule says | OOP gets |
|---|---|---|
| bet | call | s (H + B) |
| bet | fold | + H |
| check, then call | bet | s (H + B) |
| check, then fold | bet | - H |
| check | check | s H |

averaged over the 44 rivers each pair can see. U[a][b](h, j) is this table under OOP rule a, IP rule b. Never stored:
for one river and one opponent rule it is three showdown walks and two fold passes, O(n) each, with masked reaches
(`mvRiver` in `js/postflop/solver.js`). Checked against brute-force pair enumeration to 5e-12 BB (`mv-test.mjs` (3)).

**Sampling.** CFR passes walk the same rotating river orbits as today's sampled leaves (`leafSamples`, default 1);
exploitability, EVs and best responses walk every river exactly.

## 3. Cost against today

Per CFR pass, a leaf costs K_opp x 5 O(n) passes per sampled river instead of 1, plus K x n to combine: about 20x the
leaf work at K = 4. Measured on thinned E004 ranges (66 combos a side, SRP Qs8s3s): **4.9x slower per pass** than
today's depth-limited flop. Real ranges (`cost.mjs time`, CO-BB-SRP 7s6s3h, 469 x 335 combos, rake off, one process on
the shared machine, 150 s each): today 32 ms per pass, 0.089% of pot of its own game after 150 s; mv leaf **292 ms per
pass (9x)**, 0.83% after 160 s; one exact exploitability check 0.6 s vs 8.8 s. RSS 0.33 vs 0.37 GB. The mv game is a
different (bigger) game, so the two exploitability numbers are each in their own game.

Memory: regrets + sums for both players at every turn close, 2 x K x (n_oop + n_ip) floats, plus per-river class bytes
(2 x K x n per river board, not in the estimate, a few tens of MB on the largest line). `estimateSolve`, real ClubWPT line
ranges, rake off (`cost.mjs est`):

| Line, flop | combos | today (v2) | mv leaf | ratio |
|---|---|---|---|---|
| BTN-BB-SRP As7d2c | 637 x 546 | 0.102 GB | 0.156 GB | 1.5x |
| BTN-BB-SRP Kh9h4c | 622 x 540 | 0.086 | 0.124 | 1.4x |
| SB-BB-LMP As7d2c | 728 x 1008 | 0.175 | 0.297 | 1.7x |
| SB-BB-LMP 7s6s3h | 752 x 984 | 0.146 | 0.236 | 1.6x |
| CO-BB-SRP 7s6s3h | 469 x 335 | 0.059 | 0.086 | 1.5x |

Against the full and lite river trees (`../resolve-cost/`: lite 1.05-6.3 GB, full 2.6-20 GB on the same lines) the mv
leaf is one to two orders of magnitude smaller.

## 4. Phone

Memory fits: 0.09-0.30 GB estimated against the ~650 MB WASM budget, about 1.5x today's live flop. Speed is the
problem: 5-9x slower per pass, and the leaf loop runs in plain JS (the WASM kernels cover the showdown walks and fold
passes it calls, not the masking and combining around them). A phone flop that takes 20-40 s today would take minutes
unless (a) the combine loop goes into a WASM kernel, (b) K drops to 2-3 for the phone, or (c) fewer passes are needed.
So: **phone-feasible on memory, not yet on speed**; a kernel port is the obvious next step if E019 passes.

## 5. Not handled (stated)

- Rake: `mvLeaf` throws on a raked solve. The river rake term is easy to add (the showdown walk already takes it) but
  was left out of the prototype; E019 is unraked like E004.
- Thresholds are shares of the **input** range, not of the range that actually reaches the leaf. After a turn bet and
  call, "top 25%" of the flop range may be most of what is left, or none of it. Four rules soften this but don't fix
  it; a reach-aware rule makes the leaf non-linear in the strategies, which CFR can't take. A real fix is the paper's:
  continuations from a blueprint (e.g. a coarse lite-river solve) instead of rules.
- No river raise, one bet size, no check-raise. The full game has them; their value is not in the leaf.
- The turn answers the app shows come from a fresh turn solve with river betting (E004 note); only the flop strategy of
  this solve is used, and only that is measured.

## 6. The measurement (E019, frozen in LEDGER.md before running)

E004's flop family on the 4 smallest E004 spots (SRP Qs8s3s, LMP Qs8s3s, SRP Kh9h4c, SRP 7s6s3h; 64-68 combos a
side, unraked): solve with `mvLeaf` depth-limited, lock one player's flop into the full game with river betting, let
CFR answer, and read the other player's gain against E004's `full` row with the NashConv interval. Compared with
E004's dl gains on the same 4 spots: IP gains 1.36% on average when OOP's dl flop is locked, OOP gains 0.55% when IP's is.
