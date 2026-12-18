# Ledger

One row per experiment. The prediction and pass bar are written before the run and never edited after. Verdict: PASS, FAIL or UNCLEAR.

| # | Date | Assumption | Prediction and pass bar (frozen first) | Result | Verdict | What changed |
|---|---|---|---|---|---|---|
| E001 | 2026-12-17 | A1, A2 (river) | On random river spots in the live tree (66% bet, 3x raise, all-in, 3 bets; pot 10; stack 15/30/60; 120–300 overlapping weighted combos a side), solved to 0.002% of pot: (a) the solver's EV is within its own exploitability of the exact LP game value; (b) an independent best response gives the same exploitability to 1e-6% of pot; (c) the same strategy priced by both codebases agrees to 1e-9 BB. Raked spots (5% cap 6 BB): (b) and (c) only, since the LP needs zero-sum. | 16 unraked: largest gap to the LP value 0.00064% of pot (solver's own figure 0.0016–0.0020%). 26 spots (16 unraked, 10 raked): exploitability agrees to 1.6e-14, EVs and best-response values to 2.6e-15 BB. | **PASS** | A1 PROVEN on rivers, A2 CHECKED on rivers, A11 closed. Proof table: unraked river rung 3, raked river rung 2. |

## Notes per experiment

### E001
- Code: `experiments/e001-lp-oracle/`. `export.mjs` dumps a solved spot. `oracle.py` is the independent side: its own hand evaluator, brute-force card removal over every hand pair, payoffs rebuilt from the rules, a sequence-form LP solved by HiGHS, and an exact best response. Run: `sh run.sh <python with scipy>`; raw rows in `results.jsonl`.
- Limits, stated plainly:
  - The oracle takes the *shape* of the betting tree (who acts, which sizes) from the solver's dump. Payoffs, card removal, the equilibrium and the best response are its own. A wrong bet-size rule in the tree builder would not be caught here.
  - Rivers only. Chance cards, suit shortcuts and the depth-limited flop are E002.
  - Ranges of 120–300 combos. Spots with 300 combos and deeper stacks made the LP run over five minutes and were cut (only one 300-combo spot is in the set); the best-response check has no such limit.
  - This was the set-up run, so the prediction was written in the same session as the code, not in a commit before it. From E002 on the ledger row is committed first.
- The raked rows show what A4 is about: the two players' EVs sum to about −0.7 BB (the rake), so there is no single "game value" for an LP to find.
