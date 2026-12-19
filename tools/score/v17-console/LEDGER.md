# v17-console ledger

One row per run of `node tools/score/v17-console/check.mjs --label <name>` plus the `reviewer-prompt.md` protocol. Shots in `runs/<label>/`.

| date | build | C1 empty (1920 / 1440 / 1366) | C2 five Qs median (1920 / 1440 / 1366) | C3 feel median (1920 / 1440 / 1366) | C4 taps | C5 green | C6 | C7 | C8 | guards | L1 | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-18 | v142 baseline (d96ca658), no console yet | 67.1% / 56.0% / 49.0% | 2 / 2 / 2 (reviewers 2,2,2 / 2,2,2 / 2,2,3) | 3 / 3 / 3 (3,3,3 / 3,3,3 / 3,3,4) | 1 (Chase Sam -> drill spot) | 0 / 0 / 0 (green image pixels 0.05-0.10%) | n/a | n/a | n/a (pricing module = raw store: true) | G1-G5, G7, G8 pass; G6 n/a; G9a 0 H fails; G9b 8p 0, 8p-after 3 (T11), 6p 15 (T11), load 0.8 | not asked | measured today's desktop Home (phone column + rail + right pane). Every reviewer: Q1 (losing, Net -312.7 BB) and Q4 (Chase Sam) only; "No leaks yet" on the rail and the right pane contradicts the 7 priced leaks in the store; the "Hands this session" rail list overlaps into unreadable text; "kids' game, not a business dashboard". |
