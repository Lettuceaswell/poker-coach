# Calibration gate v4 (x-calib6, VAL-CAL-001), 2026-11-28

## The gate
`tools/solve.js` (N=2) logs `nashconv = BR0 + BR1 - (u0+u1)` in mbb next to the old `exploitability` number.
u0+u1 = -E_sigma[rake] (fold terminals are zero-sum, showdowns lose min(5%·pot, 4 BB)); one reach-weighted walk, both players on avg().
BR sum is un-halved. The old number (halved BR sum, no rake term) is ~ -99 mbb on every solve: negative, so it never measured convergence.
`tools/calib/apply.js` solves baseline (table-free) and candidate (`realization-rR.json`) here, same minutes, same seed, back to back, same core, and gates
cand <= base × (1 + tolRel). SB limp / BTN RFI / BB defense checks are unchanged. `--apply` writes `data/calib/landed-N.json` (VAL-G4-007 schema).
Test: `node tools/calib/nashconv-test.js` (NashConv >= 0 within 1e-9, non-increasing over 3 checkpoints: 15.49 -> 12.35 -> 11.59 mbb).

## Tolerance (fixed before any candidate was looked at; `data/calib/nashconv-tol.json`)
3 table-free baseline HU solves, 2 min each, seeds 101/202/303: 10.75 / 11.01 / 11.40 mbb (13.9M / 14.5M / 14.7M its). mean 11.053, spread 0.65, **tolRel = 5.88%**.

## r3n6 verdicts (dry runs, `--dir data/calib/r3n6`, 2 min per solve, seed 7 unless noted, cores 10-12 one each)
| round | SB limp 55.86→ | BTN RFI 46.27→ | BB def 62.35→ | old HU (rec. only) base→cand | NashConv base→cand (mbb) | its base/cand | limit | verdict |
|---|---|---|---|---|---|---|---|---|
| 1 | 56.13 FAIL | 40.29 pass | 57.77 pass | -99.2→-81.4 | 11.23→10.57 pass | 11.60M/11.92M | 11.89 | REFUSED (SB limp up) |
| 2 | 53.82 pass | 40.57 pass | 63.79 FAIL | -99.4→-85.6 | 10.71→11.77 FAIL | 10.88M/10.98M | 11.34 | REFUSED (BB def, NashConv) |
| 3 | 52.69 pass | 41.76 pass | 58.84 pass | -99.6→-83.0 | 10.51→12.27 FAIL (+16.8%) | 10.28M/9.38M | 11.13 | REFUSED (NashConv) |
| 3, seed 11 | same | same | same | -98.8→-82.3 | 11.45→12.81 FAIL (+11.9%) | 12.28M/12.84M | 12.12 | REFUSED |

The hypothesis (round 3 was refused only because of the wrong HU check) is **false**: round 3 passes the three behaviour checks but its HU game, built from the
measured realization table, is less converged at equal minutes (NashConv +12-17% over baseline, beyond the 5.9% seed spread, on 2 seeds).
Independently, the frozen gauge landed rule needs every v1 band no worse than base; round 3 has CO 26.58→24.47 (v4 band score 2.00→1.49), so it could not score even with a NashConv pass.
Nothing applied; no bin, `.gz`, or `landed-6.json` changed. 5/4/3-max have no candidates (r4n3/r4n4 units are running separately).

## Known limitation
NashConv measures how converged each solve is in its OWN game (baseline: flat realization; candidate: measured table), not which model is right.
A more realistic game can legitimately be harder to converge; equal-minutes comparison also penalizes a candidate whose table makes MCCFR slower (round 3 ran 9% fewer its).
Dry runs are 2-min single-core solves: noisy (tolerance covers the seed spread of the baseline only).

## Gauge v4 before/after (data unchanged, code-only tools change): calib 0/10 → 0/10, preflop 10.495 → 10.495 (2 runs each, noise 0.25). No v2 veto run: no shipped file or bin changed.

## x-tail 5/4/3-max gating (2026-11-28 16:2x CST, dry-run apply.js, 2-min HU NashConv, seed 7, tol 5.88%)
| table | round | SB limp % (base→cand) | BTN RFI | BB def | NashConv mbb base→cand (limit) | verdict |
|---|---|---|---|---|---|---|
| 3-max (r4n3) | 1 | 57.74→63.38 FAIL (must decrease) | 48.8→45.49 pass | 64.54→55.44 pass | 11.13→15.65 FAIL (11.78) | REFUSED |
| 3-max (r4n3) | 2 | 57.74→63.04 FAIL | 48.8→44.2 pass | 64.54→62.44 pass | 10.94→13.79 FAIL (11.58) | REFUSED |
| 4-max (r4n4) | 1 | 56.94→62.26 FAIL | 47.8→45.11 pass | 63.2→53.19 pass | 10.93→16.15 FAIL (11.57) | REFUSED |
Both SB limp share (rises ~5 pts) and NashConv (+26..48%) fail on every round: same pattern as r3n6. Nothing applied for 3/4-max.
| 5-max (r4n5) | 1 | 57.5→62.44 FAIL | 46.62→45.13 pass | 63.2→53.91 pass | 10.59→13.88 FAIL (11.21) | REFUSED |
All 5/4/3-max rounds refused (SB limp share rises 5 pts; NashConv +26..48%). Nothing applied, no landed-N.json; the poker-calib4 unit finished at 18:19 (run4-units.sh complete).
