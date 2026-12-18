# Assumption register

Every assumption the current build rests on, read from the code on 2026-12-17. One row is one thing that could be wrong.

Status words: **PROVEN** (ground truth agrees), **CHECKED** (independent code agrees), **SELF** (only the solver's own number), **OPEN** (never measured), **KNOWN GAP** (the maths or the code already says it isn't the real game; the size of the gap is what's unmeasured), **FALSE** (measured and failed).

"Risk" is my estimate of how much it could move an answer Levi sees at a loose table: high / mid / low.

## A. Heads-up postflop solver (`js/postflop/solver.js`, WASM kernels)

| ID | Assumption | Where | Status | Risk | Settled by |
|---|---|---|---|---|---|
| A1 | The Discounted CFR code (α 1.5, β 0, γ 2, average strategy) reaches the true equilibrium of the tree it's given. Theory says it must (Brown & Sandholm 2019, Thm 2); the question is the code. | solver.js | **PROVEN on rivers** (E001: matches the exact LP value within 0.0007% of pot on all unraked spots) · SELF on turn/flop | low | E001, E002 |
| A2 | The reported exploitability is the true one (best-response code: card removal, add-back, ties, fold terminals). | solver.js `value(p, BEST)` | **CHECKED on rivers** (E001: independent best response agrees to 1e-14, raked and unraked) · SELF on turn/flop | low | E001, E002 |
| A3 | Multi-street machinery is exact: chance-card weighting, suit isomorphism (one subtree per suit orbit), the sampled river leaves and sampled all-in runouts used during CFR. | solver.js | SELF (tests i, v in `postflop-test.js` compare the solver with itself) | mid | E002, E007 |
| A4 | With rake, "NashConv / 2 under the bar" means a good answer. True as "neither player gains by changing alone". But the raked game isn't zero-sum: the answer isn't unbeatable, needn't be unique, and a one-sided gain can hide in the mean. (PioSolver's docs say the same.) | solver.js `exploitability()` with rake; SOLVE-SPEC §3 | KNOWN GAP (meaning) · CHECKED (the number itself, E001) | mid | E003 |
| A5 | **The flop solve removes river betting** (the turn closes to showdown equity). That's an exact solve of a different game: every hand realizes all its equity on the river, so draws and bluff-catchers are worth too much and position and big hands too little. No published bound exists. Library v2's "0.28% of pot" is measured in that shortened game. | solver.js `depthLimited`; SOLVE-SPEC §3; STATUS.md | KNOWN GAP, size unmeasured | **high** | E004 |
| A6 | One bet size (66%), one raise (3x) and all-in lose little against real poker's any-size. Vendor benchmarks say one *well-chosen* size loses about 0.3% of pot; ours is fixed, not chosen per spot. | postflop-coach.js `request()` | OPEN | mid | E005 |
| A7 | The ranges fed in are right. They come from the preflop files (section P), with weights under 0.02 dropped. | ranges.js `preflopRanges` | OPEN (inherits P1) | **high** | E006 |
| A8 | Re-solving the turn and river from the flop solve's ranges gives the equilibrium's continuation. This is "unsafe subgame solving": exact only if those ranges are the true ones; no guarantee otherwise (Burch et al. 2014; Brown & Sandholm 2017). Often fine in practice, sometimes very wrong. | postflop-coach.js | KNOWN GAP, size unmeasured | mid | E012 |
| A9 | The stop rule (0.3% target, 1.0% accept bar; live phone answers looser) is tight enough that the *strategy* has settled, not just the value. GTO Wizard's rule of thumb: strategies start to settle under 1%; pros want under 0.5%. | SOLVE-SPEC §3 | OPEN | mid | E002 (strategy distance against exploitability) |
| A10 | Off-tree bets mapped by the pseudo-harmonic rule (Ganzfried & Sandholm 2013) cost little. | js/postflop/offtree.js | OPEN | low | later |
| A11 | Float precision and JS/WASM parity don't move answers. | wasm-parity-test (diff 0) | CHECKED (E001 agrees to 1e-14 in double precision) | low | closed |

## P. Preflop files (`tools/solve.js`, `solve-pool.js`, `solve-limp.js`)

| ID | Assumption | Where | Status | Risk | Settled by |
|---|---|---|---|---|---|
| P1 | **A pot that sees a flop is worth equity × a realization factor** (1.14 in position, 0.83 out, a hand-shape tweak, a ramp multiway, pulled toward 1 as stacks shorten). No postflop is played. The file is an equilibrium of that invented game, not of poker. No published measurement of this shortcut's error exists; realization really varies by hand from under 2% to about 100% of the flat figure in GTO Wizard's own examples. | solve.js `realization()`, `terminal()` | KNOWN GAP, size unmeasured | **high** | E006 |
| P2 | 169 hand classes with a class-vs-class equity table (3,000 Monte Carlo samples per pair, so ±1% noise) and no card removal between players' classes. | solve.js `buildEquity` | OPEN | low–mid | E006 |
| P3 | Multiway showdown equity from 6 sampled boards per visit is unbiased (true), and the solve runs long enough to average the noise (unmeasured). | solve.js `terminal()` | OPEN | mid | E008 |
| P4 | MCCFR self-play with 3–8 players finds "the" answer. The maths gives no such promise: no convergence proof, no unique equilibrium, no safety. Separately, 70,589 of 72,036 nodes in the 8-max file have under 64 visits. | solve.js; solve-audit check | KNOWN GAP (theory) · OPEN (stability across seeds) | **high** | E008 |
| P5 | One raise size per level, one cold-caller per level, limps only where added. | preflop-tree.js; SOLVE-SPEC §2 | KNOWN GAP | mid | re-solve under SOLVE-SPEC v1 |
| P6 | The rake in the files (5% cap 4 hard-coded; 8-max launch value unrecorded) is close enough to the real 6 BB cap. Vendor solves show preflop ranges are very sensitive to rake. | solve-audit 2026-12-09 | KNOWN GAP | mid | re-solve, stamped |
| P7 | Storing strategies as one byte per action loses nothing that matters. | pack.js | OPEN | low | E006 |
| P8 | "About 5 mbb/hand heads-up" (LOG.md) is the file's quality. It's a best response inside the invented game of P1, so it says nothing about real poker; the older gauge also read negative with rake. | LOG.md line 295; tools/calib | SELF, in the wrong game | high | E006 |

## M. Multiway postflop (`js/postflop/solver3.js`, `js/multiway.js`)

| ID | Assumption | Where | Status | Risk | Settled by |
|---|---|---|---|---|---|
| M1 | 3-way river CFR+ output is usable as "Balanced". The code's own header says it has no equilibrium guarantee. What can be certified is each player's gain from changing alone; what can't is safety against two opponents. | solver3.js | SELF (`bestResponseGain`) | mid | E008 |
| M2 | "Balanced" has a defined meaning with 3+ players. It needs one written down: proposed "no player gains more than X alone, stable across 10 seeds". | wording across the app | OPEN (a definition, then E008) | mid | E008 |
| M3 | Equal stacks, no side pots, one raise level. | solver3.js | KNOWN GAP | low | later |

## X. vs this table (`js/postflop/poolbr.js`, pool preflop file)

| ID | Assumption | Where | Status | Risk | Settled by |
|---|---|---|---|---|---|
| X1a | Best reply to the pool model is the way to win the most. True by theorem *if* opponents don't adapt and the model is right. | README §6 | PROVEN (as maths) | — | closed |
| X1b | The model's postflop numbers are close enough that the picks are right. Real data covers preflop only (72 cards: VPIP, PFR). E013: 35% of Ladder spots change answer under a 30% change to one number, nearly all from call stickiness (`stick`) and the fold bars; mean cost 0.48 BB per spot against an 8.4 BB edge. | bots.js `CLUB_PERSONAS` | **FALSE for 40 of 114 spots** (fragile), holds for 74 | **high** | E014 (measure real fold-to-bet), then re-run E013 |
| X1c | The pool plays by the *kind* of rule the bots use (hand strength against random hands, a threshold). A different rule is outside E013. | bots.js `decide()` | OPEN | high | phase A claims C1–C8, real hands |
| X2 | The flop/turn answer is a best reply. It isn't quite: hero's *later* decisions follow a fixed stated heuristic and worlds are sampled, so the number is a lower bound on the true best reply, with sampling noise. | poolbr.js MODEL CHOICES | KNOWN GAP, size unmeasured | mid | E011 |
| X3 | The river answer is exact (enumerated; hero's replies chosen per information set). | poolbr.js; `run8-brute-test.js` closed forms | CHECKED | low | closed unless code changes |
| X4 | The analytic copy of the bots' decision rule equals the bots as they play. | poolbr.js vs bots.js `decide()` | CHECKED by existing tests (pool-check) | low | closed unless bots change |

## C. Coaching

| ID | Assumption | Where | Status | Risk | Settled by |
|---|---|---|---|---|---|
| C1 | Concept formulas are exact where the card says they apply. MDF = pot ÷ (pot + bet) and bluff share = bet ÷ (pot + 2 × bet) are exact only for a polar bettor against bluff-catchers, no raises, no rake (with rake the call frequency is (P − r) ÷ (P + B − r): 48.7% not 50% at our rake, already in `rake-test.js`). Each card's "lies" line must name its real conditions. | concepts.js | OPEN (formulas correct in the toy case; conditions unaudited) | mid | E009 |
| C2 | A grade's BB cost is the true cost of the play, and a zero-cost mixed play is never marked wrong. Also open: cost against whom (the equilibrium opponent, or the pool). | grade.js, answers.js | SELF | mid | E010 |
| C3 | Rules of thumb (outs × 2 and × 4, pot-odds shortcuts) are stated with their error. These are exactly computable. | concepts.js, floor rungs | OPEN | low | E009 |
| C4 | Words like "GTO", "Balanced" and "optimal" promise only what section 1 of the README allows for that game. | app-wide copy | OPEN | mid | after E003, E008 |

## Biggest three, in order
1. **P1** (preflop is a model, not a solve). Every range, and so every postflop answer, inherits it.
2. **A5** (the flop library solves poker without river betting).
3. **P4 / M2** (multiway has no single right answer; we need a stated meaning and a stability number).

The engine's core maths (A1, A2) is the part that's now proven.
