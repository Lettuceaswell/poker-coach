# HEAL / W1-POOL notes

Lane: make the "vs this table" engine and the bots honest. Branch heal/W1-POOL, base c92d0d0.

## 1. Items

| B-id | status | what | proof |
|---|---|---|---|
| B-096 | fixed | New `tools/score/pool-targets.json`: fold-to-bet bands per archetype × street × HU/MW, plus size classes (a third, two thirds, a pot) and VPIP/PFR/WTSD/AF bands. Each band has a source or an ASSUMPTION label; sources S1-S5 and R1-R4 (R = the solve9 research file, citations copied). Station rule: turn fold ≤ flop + 5 points. A big river bet is the only place stations fold notably more. Bots retuned in `js/bots.js` (fcut/fcutL/fcutR, stab rates, new `mwk` multiway call softening, river `bluffR`, river bluff-raise 0.25×). The model (`poolbr.modelDist`) uses the same transforms. CLUB_MODEL_VERSION 6. | `node tools/heal/pool-target-test.js` 138/138 rows in band (was 137 failures); `node tools/pool-check-r8.js --frozen` inBand true (hash c11f0d06069ffe9c); before/after table in LOG.md |
| B-098 | fixed (decision a) | `js/trust-gate.js` is two-sided. It withholds (a) "care" bet-bluffs into a station (`answer.bluffVsStation`, or baked "Our model has … folding to a bet" reasons), (b) river call/raise picks facing a bet, and (c) every multiway bet/raise pick on any street. `gradeWithheld({street,toCall,price,chosen})` grades withheld turn/river facing-bet spots on equity vs price ±10 points: an over-fold is a miss too. `answer.price = {eq, need, n}` comes from the engine. | `node tools/heal/pool-gate-test.js` (the 72% vs 31% fold repro is a miss) |
| B-238 | fixed (gate half) | Bluff picks into a station read are withheld, not graded. Re-checked after the retune: on 36 seeded answers, 3 picks are still bluffs into a station, so the gate stays on. All 3 are withheld; none is shown. | pool-gate-test: "bluff-into-a-station picks 3 (shown 0)" |
| B-259 | partial | Equity-based continuation in the playout (`heroView`). Later villain bets narrow his range by rank. Hero semi-bluffs a draw when checked to (eq ≥ .30, draw share ≥ .12, ≤ 2 opponents) and calls on equity vs price. Before/after on 6 spots below. Left: a check-raise continuation, plus the "later bluffs not counted" wording (text lane). | `node tools/heal/pool-continuation-examples.js` |
| B-256 | fixed (data) | Every answer carries `readSensitive` and `sensitivity {shift: 0.10, rival, foldMore{pickBB, rivalBB, n, flips}, foldLess{…}, flipsIf}`. Villain fold rates are re-priced ±10 points with common random numbers. A flip means the best other kind of play beats the pick by more than 0.1 BB. Wording is for the text lane. | pool-gate-test: read-sensitive 8 of 36 (flip if they fold more: 7, if they fold less: 4) |
| B-223 | fixed (data) | `provenance` on every answer: `ranges.estimate()` gives 'rule', `brAnswer` gives 'model', `pool-answer` resultFrom gives 'solved'. app.js passes it through to the coach spot ('rule' for estimates, 'model' once the table job lands). The visible label is for the text lane. | pool-gate-test "ranges.estimate() answers carry provenance rule" |
| B-166 | fixed | Rivers with 5+ players always use the cut tree (no re-raises after the first bet, ≤ 120 sampled hands). Rivers 4-way and up use a work budget (TREE_WORK_MAX) and fall back to the cut tree. 4+-way flop equity uses the lighter design. `answer.cut` says so in words. | pool-gate-test: 6-way river 1.5 s (was 9 s here, 11.9 s on a phone), labelled cut |
| B-192 | fixed | The continuation model was the cause: the old playout gave up or called blindly, so it charged a free check for future calls it could have folded. With the equity continuation, the 5-way K♥T♠ on A♦Q♦T♣ spot prices Check at +1.9 BB (was +0.1; the reported −9.8 came from an older build). | pool-gate-test "B-192 spot: Check 1.85 BB" |
| B-057 | fixed (re-checked) | The sanity gate still holds after the retune: 0 of 36 seeded answers fail it. r1-sanity-gate-test passes. | pool-gate-test, r1-sanity-gate-test |
| B-085 | partial | Found it: the pool preflop solve (data/preflop-8-pool.*) calls or 3-bets JTo/KJo/A6o/QJo/KTo vs UTG/UTG1/MP opens from HJ/CO/BTN/SB where Balanced folds (60 of 120 probe cells). `pool-answer.js` `outOfLine()` marks those spots as an estimate with `suspect:'cold-call-vs-early-open'`, "out of line with Balanced: on the re-solve list". Left: the re-solve (not this lane), and the live app's preflop path (below). | pool-gate-test "JTo / KJo / A6o vs an early open are marked out of line" |

Counts: 7 fixed, 2 partial (B-259, B-085), 1 fixed gate-half (B-238 as briefed). 0 not done.

### B-259 before → after (BB, `node tools/heal/pool-continuation-examples.js`)
| spot | before (old continuation) | after | pick before → after |
|---|---|---|---|
| B-192: 5-way flop, K♥T♠ on A♦Q♦T♣, checked to | Check +0.2 · bets −4.4 / −5.4 / −4.9 | Check +1.9 · bets −0.1 / −0.6 / −0.3 | check → check |
| HU flop, A♥5♥ on K♥8♥2♣ (nut flush draw), checked to | Check +4.9 · bets +5.4 / +6.1 / +6.5 | Check +5.5 · bets +6.3 / +7.2 / +8.2 | bet 5.5 → bet 5.5 |
| HU flop, 9♠8♠ on T♦7♣2♥ (open-ender) vs a 3 BB bet | Call +2.8 · raises +3.7 / +4.1 | Call +3.8 · raises +4.0 / +3.4 | raise 10.5 → raise 7.5 |
| HU turn, J♥T♥ on Q♥9♠3♥ 2♣ (combo draw) vs 5 BB | Call +4.0 · raises +1.5 / +0.9 | Call +3.6 · raises +0.8 / −0.0 | call → call |
| 3-way flop, A♣K♦ on Q♠J♥4♣ (gutshot + overs), checked to | Check +3.7 · bets +2.7 / +1.6 / +1.0 | Check +4.4 · bets +5.2 / +5.8 / +5.7 | check → bet 5.3 |
| 3-way turn, 7♦6♦ on A♦9♦4♠ K♣ (flush draw) vs 3 BB + a call | Call +1.2 · raises −2.0 / −3.4 | unchanged | call → call |

Draws now earn their semi-bluff value: the checked-to draw bets gain 1-4 BB. Calls with a draw lose a little, since he no longer calls every later bet blind.

### Drills (`node tools/build-club-drills.js --check <id>`, every 6th baked spot)
43 baked spots checked (every 6th of 258; stored model hash b9ec21fd…, now c11f0d06…):
- 14 picks change: 4 only the bet size; 10 change the kind of play (5 bet → check, 3 check → bet, 1 call → fold, 1 fold → raise).
- 25 spots have at least one option whose new interval misses the stored one.

This is expected after the retune. The drill lane must re-price (`build-club-drills.js --reprice`); I did not rebuild data/*.json.

## 2. Files touched outside the lane
- `js/app.js`, 4 small hunks, all in the table-answer path:
  - both `untrustedPick` calls pass `answer: r`, so the gate can see `bluffVsStation`;
  - the withheld branch stores `job.price = r && r.price`, for two-sided grading;
  - the postflopSpot base gets `provenance: e.provenance || 'rule'`;
  - attachBr sets `sp.provenance = job.result.provenance || 'model'`.
- `data/pool-check.json`: regenerated by `node tools/pool-check-r8.js --frozen`. The persona hash changed, and gradingOn needs it to match. inBand is true on the frozen gauge seeds. On the tuning seeds, seatMix noise fails at times, so `--frozen` is the one to use.
- `data/preflop-8-pool.bin` / `.vis`: gunzipped locally so run7-poolsolve-test --data can run. They are gitignored and not committed.

## 3. Tests (final code)
| test | result |
|---|---|
| tools/heal/pool-target-test.js | PASS 138/138 rows in band (before: 137 failures) |
| tools/heal/pool-gate-test.js | PASS (36 answers, median 731 ms; 6-way river 1.5 s, cut; B-192 check +1.85 BB) |
| tools/pool-check-r8.js --frozen | inBand true, hash c11f0d06069ffe9c |
| run8-br-test | all passed (BR-004 fidelity and the river-raise posterior check needed the two fixes in §4) |
| run8-grade-test, run8-robust-test, r1-grading-test, r1-sanity-gate-test | pass |
| run7-poolsolve-test --data | ALL OK |
| rules-test | 109 passed, 0 failed |
| coach-test | 941 passed, 0 failed |
| pool-answer-browser-test | ALL OK |
| run8-drills-test | FAILED 3: "model clubwpt-b9ec21fdd86bcad3 equals the current CLUB_PERSONAS hash" (stale drills, expected after a retune), plus the two strict re-price checks (failed at base too) |
| run8-table-test (taskset 2-7,14-15) | FAILED 1: "distinct postflop decisions compared DOM vs cs.br: 25 (97 option rows, wrong 0)" (needs ≥ 30); --decisions 48: 23 (89 rows, wrong 0). Without taskset (--part ab): 22 compared, 85 rows, wrong 0, withheld 9. Cause: each size walks at most 10 min (about 31 decisions on this loaded PC), and the wider B-098 gate now withholds multiway bets on every street (6-9 per run), so fewer than 30 are left to compare. Every compared row matches (wrong 0) and there were no page errors. Fix belongs in the test (not my file): count withheld decisions toward the 30, or raise maxMs. |

## 4. For the overseer
- **Where the ledger should read the two-sided grade (not edited, per the brief):** in `js/club-post-leaks.js`, when a table answer was withheld (`job.withheld`), call `trustGate.gradeWithheld({street, toCall, price: job.price, chosen})`. It only grades turn/river facing-bet spots and returns `{verdict:'miss'|'fine', side:'over-fold'|'over-call', eq, need, margin, missBy}`. Book a `miss` as a mistake priced as missBy × pot-to-call share, or as an unpriced miss. Over-folds should go to the light-fold leak (pairs with B-097).
- **Rake cap:** ClubWPT caps rake at 6 BB (0.02/0.05 to 0.10/0.20) or 4 BB (0.20/0.50+) at 5+ players. The engine and app use `capBB: 8` (js/app.js:77 `newGame`, not my files). It should become a setting keyed by stake, default 6 BB. poolbr reads the cap from spot.rake, so it follows whatever the app passes.
- **B-085, live path:** the live app answers preflop "vs this table" from `coach.js loadPoolBig`, not `pool-answer.js`. The `outOfLine()` guard covers pool-answer.js callers only. app.js `readSpot` (another lane) should call `poolAnswer.outOfLine(g, seat, res, bal)` or the coach.js equivalent before showing the green pick. The real fix is the re-solve.
- **Band tensions (frozen v8 gauge vs research):**
  - The v8 reg fold-to-cbet band is 45-65; the research says 36-50. Reg flop HU lands at 53/47 (bots/model), inside both.
  - v8 passiveRiverAggr ≤ 25 rests on a premise the research contradicts: fish river AFQ is 52%, and our stat counts checks. We pass at about 25, a thin margin.
  - Casual 30/7 preflop has no source. It was not retuned, because the preflop pool data is built from those fields and this lane may not rebuild data.
  - Fish stab rate .30 vs the research's ~14% donk rate. It is needed to hold v8 WTSD with non-wall station folds.
- **Drill data is stale:** run8-drills-test fails "model … equals the current CLUB_PERSONAS hash" plus the strict re-price checks. That is expected after a persona retune. The baked drills (hash b9ec21fd…) need the drill-rebuild lane (`build-club-drills.js --reprice`). The 2 strict re-price failures were already there at base.
- **Text lane:** `readSensitive`/`sensitivity.flipsIf`, `provenance`, `cut`, `price` and `bluffVsStation` are data only. The words on screen are for the text lane: "if they fold a bit more, Bet wins", "rule of thumb", "big multiway river: simplified".
- **Speed:** sensitivity re-pricing adds two runs at 0.2 of the time budget each, so the median answer is ~0.7 s on this PC.
- **Fidelity:** the BR-004 bot-vs-model check failed once, at 500 Monte Carlo deals for 4+-way river equity (biased 0.04 on one spot). Restored to 4000 deals. The cut tree keeps the 6-way river fast anyway.
- The run8-br-test posterior check ("a river raise shifts toward strong hands") needed river bluff-raises at 0.25× the stab rate, not 0.4×. River calls are tighter now, so a raise read less strong than a call. ASSUMPTION: micro-stakes river raises are value-heavy.
