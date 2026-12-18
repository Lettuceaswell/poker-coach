# Decisions: where the app differs from best practice, and what we do about it

Levi, 2026-12-17: the project must "find discrepancies between the best practices it finds and how we've set up our app. And when those discrepancies exist, make hard decisions on how our app needs to be fixed."

## The rule (no finding ends as a pitch)

Every discrepancy gets a row here, and every row gets one of three verdicts **in the session that finds it**:

| Verdict | Meaning | When |
|---|---|---|
| **FIX** | The app changes. The row names what gets built and what the app says until then. | Best practice is a theorem, or every serious tool does it and ours has no support; or a measured cost over the bar. |
| **MEASURE FIRST** | One named experiment decides between FIX and KEEP, with the bar written now. Compute and build work that depends on the answer stops until it runs. | The gap is real but its size decides whether a costly rebuild is worth it. Never used twice on the same row. |
| **KEEP** | We stay different on purpose, with the reason and the measured cost. | The cost is measured and under the bar, or our way is better for his game. |

Bars: a cost over **0.5% of the pot** (solver truth) or over **0.5 BB per decision** (coaching answers) is a FIX. Under it is a KEEP.

Hard rules:
- **Say the truth at once.** Whatever the verdict, if the app's wording claims more than section 1 of the README allows, the wording changes in the next ship, before the fix.
- **A FIX outranks new features.** FIX rows go to `TODO.md` "Now" in the order below; phase D and F work that builds on a FIX row's broken part waits.
- **No silent downgrades.** A FIX can only become KEEP through a ledger experiment that measures the cost under the bar.
- **Levi can veto any row.** Until he does, the verdict stands and gets built.
- **Each research session ends by re-reading this table:** new rows from that session's findings, and the top unbuilt FIX is the next session's first job.

Where discrepancies come from: (1) a ledger experiment that fails; (2) a KNOWN GAP in `ASSUMPTIONS.md`; (3) the best-practice audit below, re-run whenever `SOURCES.md` grows.

## The table (first audit, 2026-12-17)

Order = build order. "Best practice" cites `SOURCES.md`.

| # | Best practice | What the app does | Verdict | The decision |
|---|---|---|---|---|
| D1 | A best reply is only taught as a rule where it holds across the plausible range of the opponent model (restricted Nash / data-biased response: Johanson 2007, 2009). | 40 of 114 Ladder spots change answer if the pool calls 30% lighter or tighter than assumed (E013), and are taught and graded as firm. | **FIX** (built 2026-12-17: marks v125; the robust check v126, build-time only, E015: 29 of E013's 35 found, 5 extra) | Those 40 carry a "depends on the table" mark and a watch-for line, and stop counting as firm answers in the Table Rating. The engine's robustness check (`robust.reg/shifted`) gains the call-stickiness and fold-bar changes, so every future spot is tested the same way. |
| D2 | The opponent model is fitted to measured behaviour on every street it is used. | Postflop numbers have no real-table measurement; only VPIP/PFR do (X1b). | **FIX** | E014: Levi captures whatever postflop numbers ClubWPT shows. Until a number is measured, the model's 30% band stays and D1's marks stay. No further hand-tuning of postflop bot numbers to fit intuition claims. |
| D3 | With rake, report each player's gain from deviating, not the mean (PioSolver docs; Gibson 2013). | `accept.js` and the live meter use the mean (NashConv / 2), so one player's large gain can hide. | **FIX** | The accept bar and the shown accuracy use the larger of the two players' gains. Wording: raked answers are "neither player gains by changing alone", never "unbeatable". |
| D4 | Solves ship at 0.1–0.5% of pot (GTO Wizard, PioSolver practice); strategies only settle under 1%. | Library accept bar is 1.0%; live phone answers are looser still. | **FIX** | Library accept bar becomes 0.5% (v2: p90 is 0.43%, so about a tenth of files drop out and re-solve longer). Live answers over 1% keep their "estimate" label and never grade. |
| D5 | Multiway has no unique or safe equilibrium; quality is each player's gain plus stability across runs (Pluribus; GTO Wizard 3-way benchmarks). | 3–8 player preflop and 3-way rivers are called "Balanced" like heads-up answers; 98% of 8-max nodes are thinly visited. | **FIX** (wording now) + **MEASURE FIRST** (E008) | Now: multiway Balanced is worded "a steady self-play answer", never "unbeatable" or "GTO". E008 sets the rule: an answer shows as Balanced only if every player's gain is under 0.5% of pot and it agrees across 10 seeds; otherwise it is an estimate and doesn't grade. |
| D6 | Preflop is solved with postflop played out or with measured postflop values (HRC v3, GTO Wizard, PioSolver flop subsets). The leading tools have moved off a flat realization factor. | Every preflop file scores a flop as equity × 1.14 / 0.83 (P1). All postflop ranges inherit it. | **FIX** | Decided without waiting for the size: the flat factor goes. Preflop is re-solved with per-hand, per-matchup values measured from our own postflop solves (the `tools/calib` route, redesigned: heads-up lines first, by ClubWPT frequency). E006 step 1 sets the order of lines, not whether. Until re-solved, preflop answers are "model", not "solved". |
| D7 | A flop strategy is judged in the full game: lock it, let a full solver best-respond (GTO Wizard benchmark method). A fixed showdown-equity leaf has no guarantee (DeepStack; Brown 2018). | Library v2 and the live flop solve remove river betting and measure quality inside that shorter game (A5). | **MEASURE FIRST** (E004) | Bar: each player's gain against the locked flop strategy in a tree with river betting ≤ 0.5% of pot → KEEP. Over it → FIX: the library is re-solved with river betting (coarser river menu or GPU), under a new spec hash. **No more solve nights on the v2 spec until E004 runs.** |
| D8 | Bet sizes are chosen per spot, or 2–3 per street (one well-chosen size loses about 0.3% of pot; ours is fixed at 66%). | One size for every spot (A6). | **MEASURE FIRST** (E005) | Bar 0.5% of pot against a 3-size opponent. Over it → SOLVE-SPEC's "wide for opponents, narrow for hero" menu becomes the spec. Runs with E004 so the library is re-solved once, not twice. |
| D9 | Re-solving a later street is only safe with the opponent's values carried over (Burch 2014; Brown & Sandholm 2017). | Turn and river re-solve from flop ranges alone (A8). | **MEASURE FIRST** (E012) | Bar: value at the seam within 0.5% of pot of the flop solve's. Over it → the re-solve carries the opponent's flop values (the re-solve gadget). |
| D10 | A best reply maximises every later decision too. | Flop/turn "vs this table" answers fix the hero's later play by a heuristic and sample worlds (X2). | **MEASURE FIRST** (E011) | Bar 0.5 BB against brute force on small cases. Over it → later streets are maximised (backward induction over the sampled worlds). Until then the number is worded as "at least". |
| D11 | Formulas are taught with the conditions they hold under. | MDF and bluff-share cards state the unraked polar formula; at his table rake moves the answer (50.0% → 48.7%), and against a pool that under-bluffs MDF is the wrong tool. | **FIX** (after E009 lists every card) | Each card's formula carries its conditions and the ClubWPT version; a card that can't be made true at his table moves to the Balanced track only. |
| — | Discounted CFR with exact best-response checks (Brown & Sandholm 2019; Johanson 2011). | Same, and E001 proved it against an exact LP on rivers. | **KEEP** | Core engine stays. E002 extends the proof to turn and flop. |
| — | Honest accuracy shown to the user. | Trust gate, estimate labels. | **KEEP** | Ahead of the commercial tools; D3–D5 make it stricter. |
