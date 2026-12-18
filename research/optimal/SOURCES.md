# Sources

Gathered 2026-12-17 by two web-research passes. Each line says what the source *proves* or *reports*. Tags: **[T]** theorem in a paper · **[M]** a measurement (vendor numbers are self-reported) · **[D]** documentation of a tool · **[F]** practitioner belief, no measurement. "unread" = cited from a summary; read it before leaning on it.

## 1. What an equilibrium guarantees
- [T] Two-player zero-sum: game value, and a Nash strategy wins at least that value against anyone. Exploitability = the mean of both best-response gains. Johanson, Waugh, Bowling, Zinkevich 2011, *Accelerating Best Response Calculation in Large Extensive Games*: https://www.ijcai.org/Proceedings/11/Papers/054.pdf (also the fast best-response method: public-tree walk, O(n) showdown with card-removal inclusion–exclusion, isomorphism weights).
- [T] 3+ players: equilibria aren't interchangeable, there's no game value and no can't-lose guarantee; CFR isn't guaranteed to reach one. Brown & Sandholm 2019, *Superhuman AI for multiplayer poker* (Pluribus), pp. 2–4: https://par.nsf.gov/servlets/purl/10119653 . Pluribus claimed wins over humans (48 mbb/game, SE 25), not Nash and not any exploitability number.
- [T] 3-player Kuhn has a family of equilibria in which one player moves value between the other two while staying in equilibrium. Szafron, Gibson, Sturtevant 2013: https://www.cs.ualberta.ca/~games/poker/publications/AAMAS13-3pkuhn.pdf (a known multiway test case).
- [T] Outside two-player zero-sum CFR still removes dominated actions; in a two-player game where |u1 + u2| ≤ δ the average is a 2(ε + δ)-equilibrium (too loose to help with a 6 BB rake cap). Gibson 2013: https://arxiv.org/abs/1305.0034
- [T] The solver's output (product of average strategies) need not be a coarse correlated equilibrium. Celli et al. 2019: https://arxiv.org/abs/1910.06228
- [T] A multiway positive result under conditions (near-polymatrix, subgame stable). MacQueen & Wright 2023: https://arxiv.org/abs/2310.11518 . Whether raked hold'em meets them is unknown.
- [D] Rake and ICM "make the game no longer zero-sum"; exploitability reported as (MES(OOP) − EV(OOP) + MES(IP) − EV(IP)) / 2. PioSolver docs: https://piosolver.com/docs/viewer/numbers_in_piosolver/
- [M] GTO Wizard on multiway: the problem is "ill-defined"; they measure a locked player's loss when the others maximally exploit (rivers ≤ 0.1% pot, turns mean 0.20%, flops not benchmarked): https://blog.gtowizard.com/gto_wizard_ai_3_way_benchmarks/ . Multiway preflop: "It's intractable to compute the Nash distance": https://blog.gtowizard.com/introducing-multiway-preflop-solving/
- Not found anywhere: a formal treatment of poker rake; a study of seed-to-seed stability of multiway hold'em solves; an independent measurement of the flat equity-realization shortcut. We measure these ourselves (E003, E008, E006).

## 2. The solving algorithms
- [T] CFR: average strategy converges at O(1/√T). Zinkevich et al. 2007: https://proceedings.nips.cc/paper_files/paper/2007/file/08d98638c6fcd194a4b1e6992063e944-Paper.pdf
- [T] Discounted CFR, defaults α 3/2, β 0, γ 2 (what our solver uses). Brown & Sandholm 2019: https://arxiv.org/abs/1809.04040
- [T] CFR+ (Tammelin 2014, https://arxiv.org/abs/1407.5042); proof repaired by Burch, Moravčík, Schmid 2019: https://arxiv.org/abs/1810.11542
- [T] The *last* strategy of RM+ variants can fail to converge; always judge the average. Cai et al. 2025: https://arxiv.org/abs/2311.00676
- [T] MCCFR (external / outcome sampling), what our preflop uses. Lanctot et al. 2009: https://proceedings.nips.cc/paper_files/paper/2009/file/00411460f7c92d2124a67ea0f4cb5f85-Paper.pdf . Variance-reduced: https://arxiv.org/abs/1809.03057
- [T/M] Faster tabular variants for poker: DCFR+ / PDCFR+ (Xu et al. 2024, https://arxiv.org/abs/2404.13891) and Hyperparameter Schedules (Zhang, McAleer, Sandholm 2024, https://arxiv.org/abs/2404.09097). Candidates for a speed experiment once truth is settled. PCFR+: https://arxiv.org/abs/2007.14358
- [M] GPU CFR: https://arxiv.org/abs/2408.14778 (we have an RTX 3060, 12 GB).

## 3. Ground truth to test against
- [T] Sequence-form linear program: exact solution of any two-player zero-sum game with perfect recall, linear in tree size (Koller, Megiddo, von Stengel 1996). Used in E001 through SciPy's HiGHS. OpenSpiel has a tested one plus Kuhn/Leduc: https://openspiel.readthedocs.io/en/latest/algorithms.html . CMU 15-888 homework with Kuhn and Leduc files: https://www.cs.cmu.edu/~sandholm/cs15-888F24/hw1/hw1.pdf
- Kuhn poker: value −1/18 to the first player; first player's family indexed by α ∈ [0, 1/3]. https://en.wikipedia.org/wiki/Kuhn_poker
- Leduc: value about −0.0856 (recompute with an LP before using as an oracle).
- [T] von Neumann poker (ante 1 each, bet B, uniform hands): value B / ((B+1)(B+4)); bet below a = B/((B+1)(B+4)) or above b = (B²+4B+2)/((B+1)(B+4)); call above c = B(B+3)/((B+1)(B+4)). Borel's game: value −B²/(B+2)². Ferguson & Ferguson: https://www.math.ucla.edu/~tom/papers/poker1.pdf
- Polar river (s = bet ÷ pot): caller defends 1/(1+s); bluffs are s/(1+2s) of the betting range (= s/(1+s) per value bet). Already our test (a). Toy-game write-up: https://blog.gtowizard.com/how-to-solve-toy-games/
- Limit hold'em anchors for a best-response checker: always-fold loses 750 mbb/g, always-call 1163.48 (Johanson 2011, above).
- Heads-up push/fold: Miltersen & Sørensen, near-optimal jam/fold: https://www.itu.dk/~trbj/papers/poker.pdf

## 4. Other solvers to cross-check against (never shipped inside the app)
- b-inary/postflop-solver (Rust, AGPL-3.0, development stopped Oct 2023): DCFR, no card abstraction; its README has a spot where it, PioSolver and GTO+ agree at 0.1% (bet 55.2%). The best outside oracle. https://github.com/b-inary/postflop-solver · https://github.com/b-inary/wasm-postflop
- bupticybee/TexasSolver (C++, AGPL-3.0): gave a different answer on that spot (63.0%), so never the only oracle. https://github.com/bupticybee/TexasSolver
- slumbot2019 (C++, MIT): CFR+, MCCFR, real-game best response. https://github.com/ericgjackson/slumbot2019
- Libratus endgames (public subgames used in the DCFR papers), contents unread: https://github.com/Sandholm-Lab/LibratusEndgames
- GTO Wizard Benchmark (play against their AI with AIVAT; tests strength, not exploitability): https://arxiv.org/abs/2603.23660

## 5. Shortened trees, re-solving, abstraction
- [T] A fixed leaf value is not valid in imperfect-information games (leaf values depend on strategy). DeepStack, Moravčík et al. 2017: https://arxiv.org/abs/1701.01724 . Multiple continuation strategies at leaves: Brown, Sandholm, Amos 2018: https://arxiv.org/abs/1805.08195
- [T] Safe vs unsafe subgame solving. Burch, Johanson, Bowling 2014: https://arxiv.org/pdf/1303.4441 . Brown & Sandholm 2017: https://arxiv.org/abs/1705.02955 ([M] unsafe scored 0.55 vs 5.4 mbb/h in one game and 396.8 vs 23.1 in another).
- [M] The measurement method we copy in E004: lock the flop strategy, let a full solver best-respond. GTO Wizard reports 0.12% of pot this way: https://blog.gtowizard.com/gto-wizard-ai-benchmarks/
- [T] Finer abstractions can be *more* exploitable. Waugh et al. 2009 (unread): https://webdocs.cs.ualberta.ca/~bowling/publications/b2hd-09aamas-abstraction.html
- [M] Abstraction-based bots are far from equilibrium in the real game (local best response). Lisý & Bowling 2017: https://arxiv.org/abs/1612.07547
- [M] Bet sizes: one well-chosen size keeps about 99.7% of the EV of a rich tree (vendor): https://blog.gtowizard.com/dynamic-sizing-benchmarks/
- [T] Off-tree bet mapping (pseudo-harmonic). Ganzfried & Sandholm 2013: https://ijcai.org/proceedings/2013/29
- [D] Accuracy bars in use: GTO Wizard 0.1–0.3% of pot; "strategies start to converge below 1%": https://blog.gtowizard.com/how-solvers-work/ · https://pages.gtowizard.com/glossary/nash-distance-dev/

## 6. Preflop
- [D] PioSolver flop subsets (25/49/75/95/184), validated on heads-up single-raised pots only: https://piosolver.com/blog/2015-11-05-flop-subsets/
- [D] HRC v3 "builds a postflop game tree, not just applying a static equity realization approximation" (so the leading multiway tool moved off the shortcut we use): https://www.holdemresources.net/blog/2023-hrc-v3-release/
- [D] MonkerSolver: bucketed postflop; "most of the exploitability comes from the postflop abstraction": https://www.monkerware.com/faq.html
- [M] Realization varies hugely by hand and position: https://blog.gtowizard.com/equity-realization/ . Rake sensitivity of preflop ranges: https://blog.gtowizard.com/preflop-raise-sizing-examining-2-key-factors/

## 7. Playing against a model
- [T] A best reply to a fixed strategy is a one-player problem, exact in one tree pass.
- [T] Restricted Nash response (Johanson, Zinkevich, Bowling 2007): https://www.cs.ualberta.ca/~games/poker/publications/NIPS07-rnash.pdf . Data-biased response (Johanson & Bowling 2009): https://webdocs.cs.ualberta.ca/%7Ebowling/papers/09aistats.pdf . Both trade exploiting for safety when the model may be wrong; candidates for the Table answer once X1 has real-hand data.
- [M] AIVAT, unbiased variance reduction for measuring play (10x fewer hands). Burch et al. 2018: https://arxiv.org/abs/1612.06915

## Ten to read first
1. Johanson et al. 2011 (best response, the definition of exploitability)
2. Brown & Sandholm 2019, DCFR
3. Pluribus (what multiway can and can't claim)
4. b-inary/postflop-solver (reference code)
5. PioSolver "numbers" docs (rake caveat)
6. GTO Wizard AI benchmarks (the lock-and-best-respond method)
7. Brown & Sandholm 2017 (safe subgame solving)
8. Ferguson & Ferguson (closed-form games)
9. Gibson 2013 (CFR outside zero-sum)
10. HRC v3 release notes and Pio flop subsets (how preflop is really done)
