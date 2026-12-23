# v13-face ledger (one row per scored build; never edit a row)

| date | build | H1 starts (≤5) | H2 next step | H3 height (≤1.15) | H4 1 tap | H5 terms (0) | H6 "N of M" (0) | H7 chars (≤350) | H8 own face | S1 groups (≥4) | S2 | S3 | S4 | P1 (≥8) | rows |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-17 | v112 baseline | 18 / 19 fresh | none | 2.45 / 2.2 fresh (390) | none | 17 / 14 fresh | 6 / 2 fresh | 1360 / 953 fresh | 5 faces | 0 | n/a | pass | pass | **4.0** (4.0, 3.0, 4.2) | 2 of 33 |
| 2026-12-17 | v114 Table Road (D road + G path + F moment) | 4 / 4 fresh | 1 tap (#roadStep) | 1.0 / 1.0 | 1 tap | 0 / 0 | 0 / 0 | 328 / 336 fresh | identical in 5 Looks | 0 | fail | pass | pass | **6.4** (6.4, 6.4, 6.4) | 31 of 33 |
| 2026-12-17 | v115 critique round (plain step + leak cost, rating says what it measures + stage, ring labelled, one distance) | 4 / 4 fresh | 1 tap (#roadStep) | 1.0 / 1.0 | 1 tap | 0 / 0 | 0 / 0 | 338 / 295 fresh | identical in 5 Looks | 0 | fail | pass | pass | **7.4** (7.4, 7.4, 6.4) | 31 of 33 |

P1 baseline notes (grader, baseline-v112-persona.md): all three reviewers scored Q4 = 0 (most terms unknown: vs this table, check-ups, light, "37 of 40", Balanced answers, orbit reviews) and Q2 = 1: the screen contradicts itself ("Today's practice done, 30 come back tomorrow" beside Practice again / Quick 2 minutes / Play / Warm up). None could link today's step to the rating (1271 -> 1450). Fix these first (2+ reviewers flagged each).

v114 P1 notes (grader, 3 of 3 readers, all 1/2/1/1, Q5 7): each could place himself on the road (1271 above Cal and Bea, below Sam) and name the one step. Shared gaps: "call less light" not tied to his top leak or its cost (Q3); what Table Rating measures and whether 1271 is good (Q1); the ring fill means nothing nameable; "Everything", "limpers" and "ClubWPT" opaque (Q4). S1/S2 are Settings (F step 5), out of this build's scope.

v115 P1 notes (grader): Q2 2/2/2 and Q3 2/2/1 now (the step names his top leak). Q1 still 1 for all three: nothing says whether 1271 is good (fix: "Stage 1 of 5: Learning"). Q4 still 1: "loose table", "BB per 100 hands", "ClubWPT 8-Max" and what reaching 1450 earns are unknown to all three.

2026-12-22, four doors: S1-S4 reach Settings through More (Home > More > Settings); nothing measured changed. H1 counts buttons only: Home has five (rating, arena, the gold step, Play, More); the rival's line above the gold step is a tappable div[role=button] and is counted in tools/doors-test.mjs instead (6 on Home, 11 with More open).
