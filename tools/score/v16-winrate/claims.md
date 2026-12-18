# Gauge v16-winrate: "Am I winning?" + The Mimic (SPEC Phase B #9, Taste-Team round 3 I-247). Frozen 2026-12-18 before any build.

What it measures: whether the app's BB-per-100-hands answer is an honest model number, and whether a fix's worth is right.

## The model (written before the run)
- **The copy:** a steady regular (`reg` bot) at the ClubWPT 8-max table (8 seats, 100 BB, 5% rake capped at 6 BB, pool bots drawn by
  CLUB_WEIGHTS), except in the seven priced spots (`tools/club-post-lessons.js` hero(): six postflop rungs + iso-raise), where it
  makes that spot's mistake with his measured miss rate p[id] and plays the rule otherwise.
- **W0:** the copy with every p = 0 (BB/100 hands, 95% range). **c[id]:** BB/100 hands that p[id] = 1 costs, from paired seeds.
- **Phone estimate:** est(p) = W0 − Σ p[id]·c[id]; range from W0's and each c's 95% range plus each p's uncertainty (Wilson 95%
  on his chances). A leak with under 10 chances uses p = 0.5 with the range 0–1 ("not measured yet").

## Claims (pass all)
| id | claim | bar |
|---|---|---|
| W1 | Linear holds: for 12 seeded random p vectors (each p uniform 0–1), the phone estimate is inside the direct Mimic sim's 95% range | ≥ 11 of 12 |
| W2 | Precision: W0's 95% half-width | ≤ 2.5 BB/100 |
| W3 | Fix worth: each c[id] has a 95% range that excludes 0 for the ids whose rung value is proven (js/rung-value.js) | all of them |
| W4 | Words: the card says "model estimate", "vs this table", the steady-regular assumption, and a range; never feeds the Table Rating or the Balanced record | text + code check |
| W5 | Order (Levi's round-3 direction): the fix's worth shows before any raw BB per 100 | DOM order check |
| W6 | Honest when unmeasured: with no chances at all the range is wider than 10 BB/100 and the card says how many of 7 spots are measured | fixture check |
