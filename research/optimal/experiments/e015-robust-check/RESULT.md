# E015 result (2026-12-17): FAIL by one spot on recall; shipped as the build-time check at x0.8 / x1.2

Bars frozen in PREDICTION.md before the run. Two runs, both reported (the plan allowed one strength change).

| Run | Pools | Recall (E013's 35 stick / fold-bar spots) | False alarms (bar 12) | All 40 fragile | Agree with E013, all 114 | Cost vs the phone's pass |
|---|---|---|---|---|---|---|
| 1 | stick x0.7, fold bars x1.3 (and the reverse) | **30 of 35** (pass) | **29** (fail) | 32 of 40 | 77 of 114 | +266% (fail) |
| 2 | stick x0.8, fold bars x1.2 (and the reverse) | **29 of 35** (fail by 1) | **5** (pass) | 31 of 40 | 100 of 114 | +317% (fail) |

What it means:
- Moving both numbers at once at E013's full 30% is a much stronger change than E013's one-at-a-time models: on river
  spots it flips 29 extra answers (calls vanish, so raising pays 30-45 BB more). At 20% the combined pools agree with E013
  on 100 of 114 spots: 31 of its 40 fragile spots found, 5 marked that it didn't.
- Missed at x0.8: fold-river fr16, call-maniac cm1 / cm9 / cm11, pot-control pc15 / pc18 (they flip under one number moved 30%
  but not under both moved 20%). Extra at x0.8: thin-value tv7, mw-cbet mc10, pot-control pc9 / pc31 / pct22.
- Cost fails both ways (four alternative pools, and rivers are enumerated exactly), so by the frozen rule the check runs at
  build time only (`brAnswer(..., {depCheck: true})`), never on the phone. The phone's answers are unchanged: 40 of 40 Ladder
  answers identical to the previous engine, field for field.

What shipped (DECISIONS D1, second half):
- `poolbr.js`: pools `tight` / `loose` and `tableDep()`; `robust.dep = {read, pool, alt, gainBB}` under `depCheck`.
- `build-club-post-items.js` prices every item with the check and stores `engineDep`; `mark-table-dep.mjs` marks any spot
  E013 never ran from it. The 114 current spots keep E013's marks (38 models at 600 samples is the stronger test).
- Next: when the item set is re-priced, re-run E013 rather than trusting the engine check alone (its recall is 29 of 35).
