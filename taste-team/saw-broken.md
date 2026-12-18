# Saw broken (for Tester Swarm)

One line each, as tasters reported them. Unverified.

- R01 T02, T11: placement result reads "Table Rating −422 → 1078", which looks like a negative starting rating.
- R01 T02: Today set end shows "+16" for 1078 → 1093 (a 15-point move).
- R01 T08: desktop end-of-hand sidebar "Hands this session" rows overlap (pot / mistake / cards stacked). Known pre-existing (TODO: desktop left rail).
- R01 T04: table reveal line "Next time fold: one decent pair facing a big flop bet, 3 pl…" truncates on the felt (phone).
- R01 T04: Leaks "Where it happened" row shows −25.5 BB on a 186 BB river pot with no hand type beside it.
- R01 T06: Home on day 4 looks the same as day 1 apart from the flame going to 0; nothing marks the days away.
- R01 T10: Progress says "A trend shows after 3 days" while the card above says "after a few days".
- R01 T11: seeded mid-climb Ladder shows passed rungs as "Passed · best 0 of 8" (may be the seed profile).
- R01 T03: tools/solve9/STATUS.md says app.js rakes with an 8 BB cap vs the spec's 6 BB (TODO says the default stake is already 6 BB; micro stays open).
- R02 T02w: end-of-hand names a hand "8s + board pair" while Ladder rung 1 teaches seven class names (a weak pair, one decent pair…); table and lesson use different words.
- R03 T03: tools/solve9/STATUS.md notes app.js's ClubWPT game rakes 5% capped at 8 BB, while SOLVE-SPEC and the brief say cap 6 BB (check which is right).
- R04 T02: table shot facing a 6 BB flop bet shows "BEST BB · second pair / vs this table (our model): Check (your choice)" — Check isn't legal facing a bet; check whether this label appears before he acts.
- R04 T12: placement "3 of 15 right" with start 1078 ±233, and Progress "Table Rating over time" is empty until day 3.
- R04 T09: Lab and Library desktop shots: left-rail "hands this session" list has overlapping text.
- R04 T11: seeded Ladder path shows rungs 1–6 "Passed · best 0 of 8" (may be the localStorage seed).
- R04 T03: E013 summary-noreads.json reports the same four headline numbers as summary.json (64.9 / 0.477 / 9.0 / 55.3); the no-reads arm may not differ.
- R04 T03w: js/library.js RAKE_TXT says the preflop export is capped at 4 BB and "ClubWPT caps at 8 BB", while stamps say capBB 6 and app.js RAKE_CAP_BB gives 8/6/4 by stake.
