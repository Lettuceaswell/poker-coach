# PHASE-B: the high score, build order (2026-12-14)

Source: SPEC.md "The high score: Table Rating" (Feature Swipe 2026-12-14, all 11 Y). ROADMAP.md phase B. Claude orders the work.
Rule from ROADMAP: freeze the gauge first, then climb it. Nothing below may tune its own pass marks.

## Order (dependencies first)

**Wave 1: foundations (tonight, in tandem)**
- W1-RATE (Claude): `js/rating.js` pure Glicko-2 (player and spot), a rating event log (pc-rating-v1, in the backup), fed by
  first-sight, unassisted, trusted decisions only: drills, Today, warm-up, check-up, ClubWPT table postflop. Two tracks, Table and
  Balanced, never mixed. Spot ratings seeded offline from simulated learners (`tools/rate-spots.js` -> data/spot-ratings.json).
- W1-POOL (CPU): held-out check-up pool `data/checkup-spots.json` from fresh seeds (20000000+); never served by drills/Today.
- W1-WARM (builder agent, worktree): #11 the pre-session warm-up. Brief: lanes/warmup/BRIEF.md.

**Wave 2: the number exists** (shipped 2026-12-14, v67; check-up pool rebuilt with a value harvest so one button is right on <=45%)
- Home rating card (#1, #2): "Table Rating 1240 ±80", trend, Balanced under it (hidden until it has decisions).
- Placement test (#7): 15 spots from the spread of spot ratings; seeds the player's rating and RD.
- Rating moments (#8): end of every set: delta and the decision that moved it most.
- Check-up (#3): 20 spots a week from the held-out pool, BB per 100 decisions vs last week.
- Spot rating on reveal (#4).

**Wave 3: the climb**
- Climb gauge v9 (`tools/score/v9`): simulated learners (improving / stagnant / one-button / memoriser) on the real rating code;
  stage pass marks proposed from them. **Freezing needs Levi's go** (like v9-pool).
- Stage exams (#6) on the frozen marks. (shipped 2026-12-15, v68)
- Edge serving (#5): Today picks spots rated just above him (70-85% right), spaced misses and interleaving kept. (shipped v69)
- "Am I winning?" BB/100 estimate (#9), labelled a model estimate, with its range.
- Rating history chart (#10): Progress, exam flags, check-up dots. (shipped v69)

**Also queued (before the swipe):** C6 river overbet in the menu, plain-words pass on Ladder/Concept rule texts, W3-SAFE/W3-TABLE.

## Done when
Home shows "Table Rating N ±RD · Stage k · next: <exam>", every number from the ledger/rating log; the v9 gauge passes
(improver reaches Stage 3, stagnant and one-button don't); tests below are green.

## Climb gauge v9: proposed stage exams (2026-12-14, NOT frozen: needs Levi's go)
`node tools/score/v9/climb.js --runs 30 --balanced` (simulated learners, real rating code, real spots, policy-balanced serving):
- **Stage 1 Floor:** one weekly check-up where he beats every one-button play on the same 20 spots.
*(Marks raised 2026-12-25, v176, with Levi's go: gauge `tools/score/v22-exams`. Stage 2: 400 BB per 100. Stage 3: 250. Both weeks must also beat every one-button play. The rating marks stay.)*
- **Stage 2 Not losing:** Table Rating >= 1450 and two check-ups in a row costing <= 650 BB per 100 decisions.
- **Stage 3 Crushing the loose table:** Table Rating >= 1575 with its band (±) <= 160, and two check-ups in a row <= 500.
Result (30 runs x 60 days): improver S1 100% (day ~24), S2 90% (~43), S3 67% (~50). Stuck learner, habits-only, every one-button
play: S2 0%, S3 0%. Memoriser: S2 3% (1 of 30), S3 0%. Stuck/habits/memoriser pass S1 ~75% (S1 is the floor, as ROADMAP sets it).
Rule found by the gauge: only policy-balanced sets move the rating (fold/call/bet-raise .3 each, check .1); unbalanced, an
always-Check/Fold player out-rated a stuck learner.
