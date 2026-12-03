# Gauge v8: ClubWPT pool targets, postflop added (frozen with the ruler)

Machine twin: `pool-config.js`. Measured by `postflop-stats.js` (real `js/engine.js` + `js/bots.js`, `makeBot(taken, rng, {pool:'clubwpt'})`,
8 seats, rake `{pct:0.05, capBB:8}`, 20000 hands x 2 seeds 8800001/8800002, whole table re-seated every 250 hands).
Written and committed before any engine answer or postflop-tuned bot existed (R8-D2). Pool tuning moves persona knobs only, never these numbers.

**ClubWPT publishes no stats** (CLUBWPT.md A2). Every number below is either from a cited source or marked ASSUMPTION with its reasoning.
Sources named in the table are population studies of real-money micro/low stakes (pokermda mass data analysis, pokermda.com/mass-data-analysis-nlh);
I did not re-fetch them tonight, so figures taken from general knowledge of those studies are marked UNVERIFIED. Re-tune from Levi's real hands later.

## Preflop (v7 bands re-asserted unchanged; `PRE_BANDS` imports tools/score/v7/pool-config.js)
VPIP 32-40, PFR 12-18, open-limp 12-25, multiway flops 40-60, fish fold to 3-bet 30-45, passive river aggression 0-25 (all %), and the +/-4 point seat-mix check. Sources: v7 POOL.md.

## Postflop targets (percent)
| stat | band | definition | source |
|---|---|---|---|
| Fold to flop c-bet, reg | 45-65 | seat faces the first bet on the flop, made by the preflop last aggressor; share that fold | ASSUMPTION: regs fold about half to c-bets (micro-stakes average ~50%, pokermda UNVERIFIED) |
| Fold to flop c-bet, casual | 35-55 | same | ASSUMPTION: loose-passive recs call more than regs but still fold missed hands; between reg and fish |
| Fold to flop c-bet, fish | 20-40 | same | ASSUMPTION from the station definition (CLUBWPT B4 "calling station"): well below the ~50% average, the whole point of "bluff less vs a station" |
| Fold to flop c-bet, bigfish | 15-35 | same | ASSUMPTION: looser than fish (VPIP 55 vs 36, pokermda via CLUBWPT B1), folds less |
| Fold to flop c-bet, maniac | 25-45 | same | ASSUMPTION: maniacs float and raise; fold less than average but more than stations since they play many weak hands |
| WTSD, table | 28-38 | seat-hands that saw the flop and reached showdown, share | pokermda NL10 WTSD ~27-30% (UNVERIFIED), pushed up because the pool is looser than NL10 (CLUBWPT A2, B1) |
| WTSD, reg | 24-32 | by archetype | ASSUMPTION: tight regs ~ 25-28 |
| WTSD, casual | 28-38 | | ASSUMPTION |
| WTSD, fish | 33-45 | | ASSUMPTION: station = goes to showdown a lot |
| WTSD, bigfish | 33-48 | | ASSUMPTION |
| WTSD, maniac | 28-40 | | ASSUMPTION: bets and raises, but gets called down |
| River raise frequency, passive types | 1-8 | casual+fish+bigfish pooled: raises / (raises + calls + folds) when facing a river bet | CLUBWPT B6 (folk wisdom, "river raise means the nuts", unquantified), so ASSUMPTION; the lower bound 1 keeps raises from vanishing |
| Passive river aggression | 0-25 | (bet + raise) / all river actions, casual+fish+bigfish | v7 band, ASSUMPTION per B6 |
| Multiway flops | 40-60 | flops with 3+ players | v7 band; brief target |
Turn aggression: no source found, so it is not scored (an invented number would only reward tuning to it).

## Minimum samples (denominator per frozen seed; below it the stat counts as out of band and is flagged)
fold to c-bet per archetype 50 (facing a c-bet; regs face few: ~70 per 20000 hands); WTSD per archetype 1000 (flops seen), table 10000; passive river raise 300 (facing a river bet); passive river aggression 2000; multiway 3000.

## Scoring
Pool realism (10) = share of ALL targets (preflop + postflop) in band on BOTH seeds, x 10. Veto "pool targets not met while grading is on" = any target out of band.
