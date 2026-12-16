# Gauge v12-shape: the showdown flag bars, measured from the ClubWPT bot pool's own winners (frozen 2026-12-16, before any measuring)

ROADMAP phase A (Truth). Source: `tools/score/v11-leaks/HANDOFF.md` item B3. The bars in `js/shape.js` RULES came from 6-max and
full-ring sources: `wtsdHigh` 0.32 and `wsdLow` 0.46 (the calls-down-light flag), `wtsdEdgeLo` 0.22 (the folds-easily flag).
The number it moves: how well the two showdown flags match the game he plays. Measure what the pool's winning players do and set the
bars from that. Run: `node tools/score/v12-shape/measure.js` (writes `tools/score/v12-shape/result.json`, prints the table).
Never edit a claim below: append a ruling at the bottom.

## Method (frozen)
1. **Sim.** Real `js/engine.js` + `js/bots.js`, 8 seats, the ClubWPT pool (`makeBot(..., {pool:'clubwpt'})`), rake 5% capped at 8 BB
   (`tools/score/v9-pool/pool-config.js`), blinds 5/10, every stack reset to 100 BB before each hand (same loop as
   `tools/score/v9-pool/postflop-stats.js`). The whole table is re-seated every **1000 hands**: one **stint** is one seat holding
   one archetype for 1000 hands.
2. **Sample.** 8 seeds, 12000001 to 12000008, 100000 hands each (800000 hands, 6400 stints of 1000 hands). Seeds 12000000 and up are
   used by no earlier gauge.
3. **Per stint** (the same definitions `js/shape.js` uses for a stored hand): `flops` = hands where the seat was still in when the
   flop was dealt; `sd` = of those, hands that went to a showdown without the seat folding; `sdWon` = of those, hands with net > 0
   after rake; `net` in BB. WTSD = sd / flops, W$SD = sdWon / sd.
4. **Winners.** An archetype (reg, casual, fish, bigfish, maniac, nit) is a winner when its pooled net per 100 hands after rake is
   above 0 AND the lower end of its 95% interval is above 0 (mean of its stints' net per 100 hands, plus or minus 1.96 standard errors
   across its stints). If no archetype qualifies, there are no winners: report that, change no bar, stop.
5. **Winners' stints.** Pool the stints of every winning archetype, each stint counting once. A stint counts for WTSD when it saw
   at least **100** flops (the flag's own floor), and for W$SD when it had at least **40** showdowns (the flag's floor).
6. **Bars** (percentiles with linear interpolation, then rounded to a whole percent):
   - `wtsdHigh` = the 90th percentile of the winners' stint WTSD (a winner shows more than this about one stint in ten);
   - `wtsdEdgeLo` = the 10th percentile of the winners' stint WTSD;
   - `wsdLow` = the 10th percentile of the winners' stint W$SD.
   The noise rules stay as they are: a flag still needs its Wilson 95% bound clear of the winners' published edge
   (`wtsdEdgeHi` 0.28 is not part of this measurement and is not touched).
7. **Decision rule.** A measured bar replaces the current one only when it differs by more than 2 percentage points. Within 2 points,
   keep the current bar and record that.
8. **Context only (not used to set a bar):** a per-archetype table (stints, WTSD, W$SD, net per 100 hands with its interval), and the
   same percentiles for the non-winning stints, so the page can say how far the bars sit from the losers.
9. **Caveat, written next to the bars.** The bots' parameters are assumptions tuned to the pool's VPIP/PFR cards, not measured
   ClubWPT postflop play. This measures what winners of this pool do; the source is the pool model, not the real site.

## Rulings (appended after measurement; the claims above are unchanged)
- **Result (2026-12-16, `result.json`, 800000 hands, 6400 stints).** Winners: reg (+30.9 BB/100), nit (+53.1), casual (+11.4); the other three lose
  (fish -26.5, maniac -166.6, bigfish -190.3). Winners' stints: WTSD p10 / p50 / p90 = 21.9 / 27.5 / 33.3 (n 2995); W$SD p10 / p50 / p90 =
  45.5 / 54.0 / 62.6 (n 2682). Losers' stints: WTSD 32.8 / 38.3 / 43.0, W$SD 34.7 / 43.5 / 51.8. Measured bars 33 / 22 / 45 against the current
  32 / 22 / 46: all within 2 points, so rule 7 keeps the current bars. They stand on the pool's own winners as well as on the published ranges.
