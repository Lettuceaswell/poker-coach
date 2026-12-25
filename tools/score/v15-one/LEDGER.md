# v15-one ledger

| date | build | O1 font (screens ≥95%) | O2 near-black (screens ≤8%) | O3 lavender | B1 chips missing | F1 seats without a face | K1 | O4 same-app | notes |
|---|---|---|---|---|---|---|---|---|---|
| 2026-12-17 | v119 baseline | 2 of 15 (home, all-tools); table 0%, session 27–48% | 3 of 15 (home, all-tools, settings); table 67–73% | 0 | 3 (bets show only %) | 56 (no seat has a face) | fail (5 Looks + felt) | not run | table-shots classic: 8p 0, 6p 15 (T11), 8p-after 0 |
| 2026-12-17 | v120 r1 (shots v15c) | 15 of 15 | 15 of 15 | 0 | 0 | 0 | pass | 11 of 14 (progress, all-tools, reveal 0/3) | first pass of the one look |
| 2026-12-17 | v120 r2 (shots v15e) | 15 of 15 | 15 of 15 | 0 | 0 | 0 | pass | 10 of 14 (ladder, hands, progress, session-end) | tiles, reveal verdict, All tools fixed |
| 2026-12-17 | v120 r3 (shots v15g) | 15 of 15 | 15 of 15 | 0 | 0 | 0 | pass | **14 of 14, 3/3 yes** | weakest: leaks (body-font headline, text wall), progress (dense text), settings (white segmented pills). table-shots one: 8p 0, 6p 15 T11, 8p-after 0 |

2026-12-22, four doors: the old All tools screen is gone, so check.mjs opens the same screens by route (tools/lib/home-all.mjs) and its "all-tools" shot is now the More sheet. Thresholds and measures unchanged; check.mjs re-hashed in FROZEN.sha256.

2026-12-25, table colour: Levi asked for his chosen table colour back (v175). It changes the cloth only, so K1 now checks the Looks alone; every other measure is unchanged. check.mjs re-hashed in FROZEN.sha256.
