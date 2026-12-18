# PROOF: is every answer in this app really optimal?

Started 2026-12-17 (Levi: "test assumptions against real mathematics... a rock solid method for generating exactly optimal solves for the Game Options available in the app"). ROADMAP phase **A (Truth)**, feeding **D (Depth)**. The number it moves is the **proof table** in section 3: how many of the app's answer types carry a certificate, and how strong that certificate is.

Files here:
| File | Role |
|---|---|
| `README.md` | this: what "optimal" means, the proof ladder, the loop, the queue |
| `ASSUMPTIONS.md` | every assumption the build rests on, its status, and the experiment that settles it |
| `SOURCES.md` | the papers, docs and code this rests on, with what each one proves |
| `LEDGER.md` | one row per experiment: prediction, result, verdict |
| `experiments/eNNN-name/` | the code and raw results of each experiment |

## 1. What "optimal" can and can't mean (the maths, in plain words)

"GTO" is not one thing. What can be proven depends on the game. This table is the honest ceiling for each kind of answer the app gives (sources in `SOURCES.md`).

| Game | What exists in the maths | The strongest claim anyone can make | Can we *prove* it for one answer? |
|---|---|---|---|
| Heads-up, no rake | One game value. A Nash strategy can't lose to anyone (minimax theorem). | "Within X% of the pot of unbeatable, in this tree with these ranges." | **Yes, exactly.** A best-response walk gives X. A linear program gives the true value. |
| Heads-up, raked | Not zero-sum any more. Several equilibria can exist, and "can't lose" is gone. | "Neither player can gain more than X by changing alone." | Yes for that claim (each player's gain, reported separately). Not for "unbeatable". |
| 3+ players | No game value. Equilibria aren't unique or safe. Two opponents can hurt you without colluding. The solving method (CFR) has no proof of reaching equilibrium. | "No single player can gain more than X by changing alone, and the answer is stable across runs." | Yes on rivers and turns, by checking each player. Preflop: nobody can today (GTO Wizard says so about its own). |
| vs this table (a fixed pool model) | Not a game: one player's maximising problem. | "The exact best reply to this stated model." | **Yes, exactly**, if every later hero decision is also maximised. The model itself is a separate question (measured on real hands, not here). |

Two more limits sit on top of every row:
- **The tree.** A solve is exact only for the bet sizes it was given. Real poker allows any size.
- **The ranges.** A postflop solve is only as right as the preflop ranges fed in.

So "exactly optimal" in this project means: **for each Game Option, the strongest claim in the table, with X measured by code that shares nothing with the solver, and with the tree and range losses measured too.**

## 2. The proof ladder

Every answer type sits on one rung. Work climbs rungs.

| Rung | Name | Meaning |
|---|---|---|
| 0 | Unchecked | no quality number |
| 1 | Self-checked | the solver's own best-response number |
| 2 | Independently checked | separate code (ours or another solver) gets the same number from the same strategy |
| 3 | Ground truth | an exact method (linear program, closed form) gives the true value and the solver matches it |
| 4 | Right game | rung 3, and the tree, ranges, rake and depth are shown to cost under a stated bar against the fuller game |

## 3. The proof table (the scoreboard)

Bar for rung 4 unless stated: total measured loss ≤ 0.5% of the pot (commercial solvers ship 0.1–0.5%).

| Answer type (Game Option) | Rung 2026-12-17 | Blocking assumption | Next experiment |
|---|---|---|---|
| Heads-up river, unraked (6-max live) | **3** (E001) | tree sizes (A6), input ranges (A7) | E005 |
| Heads-up river, raked (ClubWPT live) | **2** (E001) | meaning of the raked answer (A4) | E003 |
| Heads-up turn (live re-solve) | 1 | chance nodes, suit shortcuts unchecked from outside (A3); ranges from the flop solve (A8) | E002 |
| Heads-up flop, live and library v2 | 1, in a *different game* | river betting removed (A5) | E002, then E004 |
| Preflop Balanced, 2 players | 1, in a *made-up game* | flat realization factor (P1) | E006 |
| Preflop Balanced, 3–8 players | 0–1 | P1, plus no multiway guarantee (P4) | E006, E008 |
| Preflop vs this table | 1 | pool model, P1 | E006 |
| 3-way river | 1 | per-player gain not reported, stability unknown (M1) | E008 |
| vs this table, river | 2 (closed-form brute checks, `run8-proof-test`) | none at this rung | E011 |
| vs this table, flop/turn | 1 | hero's later decisions use a fixed heuristic, so not an exact best reply (X2) | E011 |
| Coaching formulas (MDF, break-even, pot odds, outs) | 1 | each card stated against its exact conditions (C1) | E009 |
| Grades (BB lost per decision) | 1 | mixed plays, which opponent the loss is priced against (C2) | E010 |

## 4. The loop (how one experiment runs)

Same shape as our score climbs (CLAUDE.md, "How we climb a score"), applied to truth instead of taste.

1. **Pick** the top open row of the queue (section 5).
2. **Freeze the prediction** in `LEDGER.md` before running: what the assumption predicts, the pass bar, what would prove it false. No edits after the run.
3. **Build an oracle that shares no code** with the thing tested. Order of preference: exact maths (LP, closed form) → brute-force enumeration → another team's solver → our own solver run a different way (weakest).
4. **Run** it. Raw results go in the experiment folder; long jobs in `systemd-run --user`.
5. **Verdict** in the ledger: PASS, FAIL, or UNCLEAR (then question the measurement first).
6. **Act:**
   - PASS: move the rung in section 3, and turn the oracle into a regression test listed in `LOG.md`.
   - FAIL: write the cost in % of pot or BB, then pitch the fix into `TODO.md` under phase A or D. Until fixed, the trust gate or label for that answer type must say what is true.
7. **Reopen** any row whose inputs changed (solver code, spec hash, ranges).

Rules:
- One assumption per experiment.
- A solver never certifies itself above rung 1.
- A result on small ranges or a small tree is stated as such; it doesn't certify the big one.
- Balanced and vs-this-table results never share a row.
- Sources are cited by what they *prove*. A vendor blog is evidence of practice, not proof.

## 5. The queue (biggest truth gain per hour first)

| # | Experiment | Settles | Oracle | Cost |
|---|---|---|---|---|
| E001 | River solver vs exact LP and independent best response | A1, A2 | sequence-form LP (HiGHS) | **done 2026-12-17** |
| E002 | Same for the turn and the depth-limited flop (small ranges): chance cards, suit shortcuts, sampled leaves | A3 | LP + independent best response | 1 session |
| E004 | **Lock the library's flop strategy into a full tree with river betting; measure each player's gain.** The headline number for library v2. | A5 | our full-depth solver on small ranges, then b-inary's solver | 1–2 sessions |
| E006 | Preflop: how wrong is "equity × a flat factor"? Step 1: measure true realization per hand from library v2 against the factor used. Step 2: heads-up preflop with real postflop values, best response against the shipped file. | P1, P8 | flop library, then full solves | step 1: 1 session; step 2: nights |
| E003 | Raked heads-up: each player's gain reported apart; does a different algorithm or seed land on a different equilibrium; hero's guaranteed floor. | A4 | independent best response; a zero-sum "opponent hurts hero" solve | 1 session |
| E005 | Bet sizes: let one player use a rich menu against the locked one-size strategy; the gain is the tree's cost. | A6 | best response in the richer tree | 1 session |
| E007 | Outside solver on the same spots (b-inary postflop-solver, AGPL, run as a separate tool, never shipped in the app). | A1–A3 at full size | another team's code | 1 session (needs Rust) |
| E008 | 3-way river: each player's gain; ten seeds; does the answer move? Kuhn 3-player as the known case. | M1, M2, P4 | brute best response, the published 3-player Kuhn family | 1 session |
| E011 | vs-this-table flop/turn: exact best reply by full enumeration on small cases against the engine's sampled answer. | X2 | brute force | 1 session |
| E009 | Concept cards: each formula against its exact conditions and a solved toy game (von Neumann, AKQ, polar river, with and without rake). | C1, C3 | closed forms | 1 session |
| E010 | Grades: a zero-cost mixed play is never marked wrong; the BB cost equals an independent action-value. | C2 | E001's oracle | 1 session |
| E012 | Turn/river re-solves from flop ranges: how far can the unsafe re-solve drift from the flop solve's values? | A8 | compare values at the street seam | 1 session |

Not experiments, because the maths already answers them: "is there one GTO answer multiway?" (no), "is the raked answer unbeatable?" (no). Those change wording and labels, and go through E003/E008 for the numbers.
