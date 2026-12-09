# HEAL W1-WIRE: Wave 1 merged, wired, re-priced

Branch `heal/W1` (base c92d0d0). Merges: W1-HAND e3069c1 (fast-forward), W1-GRADE dfb227a (92bdeb4), W1-LEDGER cb6570d (ac78332), W1-POOL c864f78 (c51e5a5). Wiring b22f041; data e3fb66f; tests/fixtures and the final data in the commits after.

## 1. Items

| B-id / hand-off | status | what I did | proof |
|---|---|---|---|
| Merge | done | 4 lanes in order. Doc conflicts (LOG, SPEC, backlog) kept every lane's entries (backlog status cells joined per row). Code conflicts: app.js `postflopSpot` base (GRADE `potBB` + POOL `provenance`: both kept); tools/r1-grading-test.js (LEDGER's saved-hand store path + GRADE's `/^Mistake/` word check: both kept). | all tests below |
| B-110 / B-145 (leak half) | fixed | `club-post-leaks.handClassOf` = `handclass.legacyClassOf` (one classifier; leak thresholds unchanged). Records carry `strength` (7 words); the ClubWPT migration re-reads every stored hand's class. | hand-test, run8-grade (QQ on K-K-2-9-3 now `strong`) |
| B-145 (reason noun) | fixed | poolbr fold reason: "medium hands are behind" -> his class from handclass ("a weak pair", "one decent pair", "even a strong hand", else "your hand"). | data-invariant-test, drills re-priced with it |
| B-168 | fixed | explain.js uses `rangeStrengthWords` ("Pocket kings is the 2nd-best of all 169 starting hands.") | replay-explain-test, coach-test |
| B-206 (callers) | partial | explain.js names hands with `preflopNameOfClass`; app.js `ownHand` preflop = `preflopName` (hero box "Pocket 4s", "K-8 offsuit"; handclass `shortPhrase` letters past 15 chars). The coach chip's `className` ("AKs") stays: table notation is W3-TABLE. | table-shots |
| GRADE hand-off: pot in isMistake | fixed | `isMistake` and the one-button `policyRight` pass `br.pot ?? rec.pot` (new `potOf`) to `tierOf`; `decorate` passes the pot to `gradeOptions` and stores `br.pot`. | ledger-test, constant-policy-test, run8-grade |
| B-255 (leak list) | fixed | `history.leakOf`: Balanced leaks only when `grade.balancedIsMistake` (EV loss over the Fine bar when priced; outside the mix <3% when not). Table-answer preflop leaks keep the 15% rule. | coach-test (B-255 assertion added), run6-leak, run6-today |
| B-098 (ledger half) | fixed | app.js stores a withheld answer's price on the decision (`rec.wprice`, live and late paths; trust-gate withholds only, not sanity-gate). `club-post-leaks.withheldGrade` -> `trustGate.gradeWithheld`; `club-post.recordEq` books it as an equity-vs-price record: turn on light-call (fold right) / over-fold (call right), river on "other spots"; inside ±10 points not graded. Home/Progress eq line words each side. | run8-grade "late answer withheld: graded by equity vs price", ledger-test |
| B-085 (live path) | partial | `readSpot` calls `pool-answer.outOfLine`; an out-of-line table row is not shown green: Balanced answer, labelled "vs this table is out of line with Balanced here (on the re-solve list)", estimate, not graded. The re-solve itself stays open (overnight). | pool-gate-test, pool-answer-browser-test |
| Rake cap | fixed | `RAKE_CAP_BB {micro 8, low 6, mid 4}`, default 6; Settings > Stakes row (ClubWPT only); the note under Game says the live cap. CLUBWPT.md "Rake caps". Builders price at 6 BB. | run7-table-test (new assertion) |
| run8-table count | fixed | needs >= 20 compared and compared + withheld >= 30 (intent kept: 30 decisions reach a verdict). | run8-table-test |
| B-197 re-price | fixed | drills `--reprice` (ids kept, model c11f0d06 recorded), items, lessons; withheld-kind picks dropped (drills) or marked withheld (items); see §4. | tools/heal/data-invariant-test.js |
| Precache / CACHE | done | sw.js CACHE v55 (one bump, above main's v54); `js/ledger.js`, `js/pool-answer.js` added; main's `js/flop-lib.js` kept (handclass/grade were in). | grep |
| Merge origin/main (solve9) | done | Fast-forward main c92d0d0 -> solve9 merged into heal/W1 (feff7cd). Conflicts: sw.js (both precache lists, CACHE v55), LOG/TODO (union). Their 27-line app.js hook kept as is; when the library mix replaces the answer, `libAsk` now tags it `provenance` / `balProvenance` = 'solved'. No protected value touched (solver.js, eval7, wasm, preflop trees, SOLVE-SPEC.md, flop sizes in postflop-coach.js, preflopRanges). | accept.js 2556 accepted / 0 rejected; lib-test 8482/0 |
| run8-table jargon | fixed | br-view's B-199 'reply' note (from GRADE) said "outside the range the solve plays"; run8-table's plain-words scan rejects "range". Now: "The balanced player never holds your hand here, so this is the best play for your exact hand against how it plays." | run8-table-test |

## 2. Files touched outside the lanes' lists (all small, listed)
- js/club-post-leaks.js, js/club-post.js, js/history.js (W1-LEDGER): wiring above.
- js/explain.js, js/postflop/poolbr.js (reason noun only), js/handclass.js (one `shortPhrase` line for long preflop names).
- js/app.js: import lines; `RAKE_CAP_BB`/`rakeCapBB`/`newGame`; applySettings (stake seg + table note); the settings click handler (stake); `ownHand`; `readSpot` (B-085); `attachBr` (`brPrice`); `logHeroDecision` (wprice); `lateGrade` (wprice).
- index.html: Stakes row. js/club-home.js: `eqLineHTML` words per side. js/trust-gate.js `keepSpot` + js/club-post-ladder.js `ladderKeep` honour baked `withheld` / `bluffVsStation`.
- js/progress.js, js/analysis.js, js/report.js, js/ledger.js: "Close counts as right" -> "Fine counts as right" (the GRADE scale has no Close; seen on the Progress shot).
- Builders: tools/build-club-drills.js (reprice keeps ids, drop filter, merge ids, `safer` label, 6 BB), tools/build-club-post-items.js (withheld mark, reason for the stored pick, 6 BB), tools/club-post-lessons.js (6 BB).
- Tests changed to the merged rules: coach-test(+limp) (2% not 3-5% for "rare play is a leak"; new B-255 check), run6-leak-test (same), run8-grade-test (QQ on board pair = strong), run7-table-test (cap by stake), run8-table-test (count), run8-drills-test ("near tie", the GRADE word), tools/score/v6/learners.js (planted leak costs 1.2-1.5 BB, over the Fine bar; at 0.15-0.30 BB the one scale calls them Fine).
- CLUBWPT.md, SPEC.md, LOG.md, tester-swarm/backlog.md.

## 3. Tests
Run on the final merged code (after origin/main) unless marked.
- tools/heal: hand-test 286/286, grade-test 80/80, ledger-test, constant-policy-test, pool-target-test 138/138, pool-gate-test, data-invariant-test 907 checks: **all PASS**. data-invariant-test fails 72 of 909 on the old data (its proof).
- solve9 (main): `tools/solve9/accept.js` accepted 2556 / rejected 0; `tools/solve9/lib-test.js` 8482 passed / 0 failed. accept.js needs `data/eq169.bin` (gitignored); W1 has a gitignored symlink to the main checkout's copy (read only, like node_modules). accept.js rewrites manifest.json / rejects.json on every run; I restored both, so nothing of theirs changed.
- rules-test 109/0, coach-test 1091/0, r1-grading, run6-leak 48/0, run7-table, run8-grade: PASS (re-run after the main merge).
- Before the main merge, on the wired code: replay-explain, r1-sanity-gate, r1-review, r1-sessions, run6-leakclosed, run6-price, run6-today, run6-backup, run7-poolsolve --data, run8-robust, run8-proof, run8-br (643 s), offtree, postflop-test --quick, pool-answer-browser: PASS.
- run8-table-test: ALL OK (258 ok, 0 FAIL) after the B-199 wording fix above.
- table-shots: TOTAL broken rules 0 in every look.
- run8-drills-test: 2 FAIL (the strict re-price checks; also fail on c92d0d0). run8-ladder-test: 13 FAIL (11 already on the merged base before wiring; see §4).
- Phone shots 390x844 in heal/W1-WIRE/shots/ (veteran, fresh-club: home, table hand with grade chip, Progress; settings Stakes row): looked at, no overlap; the chip uses the short hand name.

## 4. For the overseer
- **Ladder content is thin after the retune + two-sided gate (run8-ladder-test: 13 FAIL; 11 FAIL already on the merged code before my wiring/data, incl. a browser timeout).** The gate withholds every multiway bet and every bluff into a station, so the mw-cbet and pot-control rungs lose their bet items, and on the retuned pool the no-bluff-station items flip to "bet" (bluffVsStation, withheld): 30 of 94 items are marked withheld. Checkpoints fall under 8 distinct items, constant "always bet/check" reaches 7 of 8. This is W2-CURRICULUM's B-229/B-243 work (new contrast items, rungs whose sim value doesn't clear 0); I did not author items.
- **Lesson re-price moved the ladder order** (data/club-post-lessons.json, 300k paired hands each, seeds 9200000+): fold-river 927.7 -> 1960 BB/100 spots, no-bluff-station 19.2 -> 348.1, thin-value -124.8 -> +228.7, mw-cbet 44.3 -> 87.2, pot-control 509.6 -> 15.2 (±249, not proven), call-maniac -615.3 -> -524.1 (±586, still negative). Old numbers are kept in each lesson's `passes`; the raw pass is data/club-post-passes/heal-w1-wire.json. `tools/club-post-merge.js` rebuilds the file from older passes only: do not run it without adding this pass. iso-raise (preflop) not re-run.
- **call-maniac drills are scarce**: the full answer's posterior rarely reads the bettor as a maniac >= 0.5 after the retune, so only 15 of 253 drill spots are call-maniac (26 before; a 40,000-hand targeted harvest found 47 candidates, 11 kept). run8-drills plan-share checks pass now; worth a look in the pool model (maniac evidence) by the overseer.
- **Drills**: 258 -> re-priced 193 kept (65 dropped: 21 now over-fold, 17 no drill leak, 27 withheld kinds; 2 more dropped later for a safer pick over 1 BB), refilled by 3 seeded harvests to 253 (`dropped` in the file lists every rejected spot, harvest rejects included). Ids of every kept spot are unchanged; new spots are numbered after the old highest id (up to 318). 4 spots carry a labelled safer pick (within 1 BB). Over-fold has drill-worthy spots (21 dropped here) but no drill UI yet (LEDGER follow-up).
- **Pricing under load**: drill pricing is time-budgeted (1.8 s per spot) and ran while another session's solves held cores 2-15 at nice 19. The two strict re-price checks in run8-drills-test still fail (they failed on the base too); one spot (152) deviated 17.6 BB on a fresh seed.
- **Rake**: the preflop pool solves and the pool gauges still assume an 8 BB cap (not rebuilt here). The cap only touches pots past 120 BB.
- **Not done here**: the coach chip still names preflop hands as "AKs" (W3-TABLE B-206 notation); Progress on a fresh install with one unfinished hand says "No sessions yet" (session not saved until the hand ends; W2-CLIMB).
- Hand-test now reports "legacy differences: none" because handClassOf IS the new classifier; its fuzz still checks the classifier against the evaluator.
