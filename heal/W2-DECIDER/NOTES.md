# HEAL W2-DECIDER: one Decider, one reason source

Branch `heal/W2-DECIDER` (base ac6ead3). New: `js/decider.js`, `js/reason.js`, `js/rules.js`, `data/rules.json`, `tools/heal/reason-test.js`, `tools/heal/rules-consistency-test.js`, `tools/heal/why-shots.js`.

## How it fits
- `decide(spotData)` (decider.js) builds one **Decider** object per graded decision:
  - `hand`: the handclass class and words
  - `win`: his chance vs the hands that act this way (poolbr posterior, `res.win`)
  - `need`: the price
  - `read` + how sure (the bettor by seat in multiway)
  - `players`
  - `decidedBy`: the deciding factor
  - `flip` {cue, when, to, `source: 'engine' | 'rule'`}
  - `provenance`, `readSensitive`, `rules` (ids in data/rules.json)
  - `edgeBB` / `lossBB`
- `reasonFor(spotData, {chosen, tier})` (reason.js, pure, works in node) returns:
  - `line`: reason line + edge in BB "on average"
  - `next`: the next-time line from the flip
  - `verdict`: names his move and the right one
  - `follow`: which answer to follow
  - `prov`: the provenance tag
  - `rules`, `code`, `vs`, `gaps`
- Engine flips: poolbr `answerGen` re-asks with the focus read swapped (`ALT_READ`), or folds shifted ±10 points when the sensitivity pass flags a flip. A flip counts only when the other action wins by `flipBar` = max(0.5 BB, 3% of the pot).
  - Read flips that run against the type are not taught; the next flip source is used instead. Those are: tighter vs a maniac, or a weak-hand bluff into a station.
  - Otherwise a rule flip applies: the price break-even size, the class where calling starts by street and size, or the player count.
- Preflop: the flip is the nearest same-family hand whose answer differs, in the same solved node.

## 1. Items

| B-id | status | what | proof |
|---|---|---|---|
| B-228 | fixed | Reason built from the Decider (hand class, win vs price, read, players, factor), not the pick type; poolbr's canned templates are gone. Finish pass: the river `trap` clause no longer talks about later streets, and a no-pair hand over a board pair is "ace high; the pair is the board's", never "the board plays". | reason-test (1463 baked + 320 seeded: names the class, read-only archetypes, action = pick) |
| B-244 | fixed | One "Next time" line from the flip factor appears in 7 places: the Why sheet (tap shows the rule's works-when, stops-when and proof), under a Mistake chip, on drill/item reveals, on replay rows, on the 6-max drill reveal, on the orbit review's worst decision and in the hand recap. Finish pass: a multiway check's "then bet" boundary starts at a strong hand (rule multiway.strong-only), not "one decent pair". | reason-test (next agrees with the pick and flip; 71/71 engine flips re-asked and changed); shots *-chip.png |
| B-234 | fixed | Why order: verdict + BB → reason → next time → which answer; the rows, bands, facts and grids sit under "More", collapsed at stage ≤ 2. `getStage()` is a stub returning 1 (TODO W2-CLIMB). | shots 01-12 |
| B-245 | fixed | Preflop: hand group + seat + table on the Why ("Ace-6 offsuit is a weak offsuit ace: from the button against a raise…") and on every preflop chip, as its second line, action first ("Fold: a weak offsuit ace, button, vs a raise"). The engine flip comes from the node's 169 mixes. | shots 01,02,04,05 |
| B-200 | fixed | No "bet thinner". The value clause says "worse hands still call a big bet" / "bet small and worse hands still call" and the size the rows chose. Also removed from the station lesson reveal. | reason-test banned + source scan |
| B-204 | fixed | `diffLine`: "Both answers agree here." only when the action AND the size agree. A size or mix difference is stated, not blamed on the pool (answers.whyDiff, explain.exploitReason). | reason-test agree cases, run7-answers |
| B-205 | fixed | `withheldNote`: a withheld answer says what to do by the price (fold / call / close) or check. The status line facing a bet shows the price act, never a bet. | r1-grading (withheld), shots |
| B-207 | fixed | Verdict names his move and the right one: "Folding was worth about 4.7 BB more than calling, on average." | reason-test verdict (every option of every baked spot) |
| B-208 | fixed | Right answers carry their edge: "Right: folding was worth about 4.6 BB more than calling, on average." | shots 09,10,12 |
| B-014 | fixed | The archetype named is the read's own; verbs come from his action; the BB gap is against the option it names. | reason-test archetype/bb, r1-grading B-014 |
| B-061 | fixed | Postflop lines are generated (no canned sentence). whyDiff states the measured difference; preflop exploitReason keeps its measured cause. | run7-answers, replay-explain |
| B-201 | fixed | One strength number on the club Why (the win %). The own-hands rank and the hands-vs-hands lines are words; the board-read bar is not on the club sheet. | shots, coach-test |
| B-218 | fixed | Multiway lines name the bettor's seat ("vs BB's half-pot river bet, 3 players"); the player count is in the rule. | shots 03,11 |
| B-222 (text) | partial | `call.maniac` says which hands raise ("raise only with two pair or stronger; call with the rest"). The rung and leak sentences live in CURRICULUM files (club-post-ladder/drills/leaks), not touched. | rules.json |
| B-242 | partial | Every rule carries stopsWhen + proof, shown one tap under the next-time line; the flip names where the rule stops ("unless he is a maniac"). Rung lines and the Concepts link are CURRICULUM's. | rules-consistency-test |
| B-250 (text) | partial | One sizing rule in the registry (`size.by-strength`) and in the reason's value clause. The rung, leak, lesson and Concepts texts are CURRICULUM's files. | rules.json, reason lines |
| B-237 | fixed | One "Which answer to follow" line on every club Why. | shots |
| B-203 | fixed (lane part) | "on average" is on every BB in reasons and verdicts (table, reveals, replay, recap). The hand recap says "the loss was the cards" when every choice was fine. The Today end screen is W2-SESSIONS. | reason-test, shots |
| B-217 | fixed | Bands read "between X and Y" (option rows) with no "95% sure". Calibration says "low-high guesses" / "Your guess: between X% and Y%". "Range" is used only for hands. | run8-table PLAIN scan, calib-verdict |
| B-224 | fixed | Bet/raise colour is violet (#b48cff) in the app COLOR, answers BAR, br-view BARC and the fifths bars; red is only Mistake. | shots |
| B-139 | fixed | Calibration verdict: a fold whose numbers clear price + cushion says the price is not what decides it (and names the factor). A raise rule needs "worse hands call / wins now". No table answer: "judge it yourself". | calib-verdict-test |
| B-140 | fixed | The Why header comes from the record: graded / rough estimate (not counted) / not graded yet / assisted. | shots (state line) |
| B-161 | fixed | Orbit review opens on "Where the BB went": the worst priced decision with its BB and next-time rule. Calibration runs on that spot when it has a price. | code + replay path |
| B-257 | fixed | Hand-end status line: "Mistake: flop call −14.6 BB avg +1" or "No graded mistakes: the cards"; the replay head carries the long recap. | code |
| B-035 | fixed | The price line carries a clause when the pick goes the other way (postflop: "later bets", "a raise behind"; preflop: "this hand wins less than that after the flop…"). | shots 01,04,05 |
| B-135 (line) | partial | Live Whys show "you win about X%, you need Y%". Drill/item reveals show "you need Y%" only: the baked spots carry no win % until CURRICULUM rebuilds them with `res.win` (TODO). | shots |
| B-260 | fixed | Provenance tag on every reason: solved / early solve / table model / rule of thumb / rough estimate. | shots |

Counts: 27 items, 23 fixed, 4 partial (B-222, B-242, B-250: the rest is CURRICULUM's files; B-135: needs the baked win %), 0 not done.

## 2. Files touched outside the lane (small hunks)
- **js/br-view.js** (W1-GRADE):
  - `tablePanelHTML(sp, show)` drops the `[data-reason]` line when the head shows it.
  - Bands now read "between".
  - Withheld text comes from `withheldNote`; the status line shows the price act when facing a bet.
  - BARC violet.
- **js/club-lessons-ui.js** (CURRICULUM): `showPost` verdict, reason and next time from `reasonFor`; `reasonOf` uses `reasonFor`; "the green option" fallback reworded; the station lesson's "value-bet thinner" reworded.
- **js/club-post-ui.js** (CURRICULUM): the Ladder item reveal adds the verdict, reason and next time; "green play" fallback reworded.
- **js/app.js**, beyond the chip, Why and replay functions:
  - imports, `loadRules()`
  - `startBrJob` / `attachBr` (job.spot, sp.brSpot, sp.toCallBB)
  - `handSteps` (reset at startHand) and the hand-over status line (recap)
  - `whySnapshot` header, `grade`, `lateGrade`, `openCoachPanel`, `deskCoachDetail`, `postflopPanelHTML`, `onBrUpdate`
  - replay (`stepReasonHTML`, `handRecapHTML`), `pivotalSpot`, `openOrbitReview`
  - COLOR
  - `lineHand` / `boxHand` → `cardWordsFit` (finish pass, rule T10): card-name words use rank letters, then only the head ("Full House") when still long.
- **css/style.css**: one block for `.why-head` / `.why-reason` / `.prov-tag` / `.rule-tap` / `.why-more` / `.chip-next` / `.recap-line` (before `.facts`).
- **sw.js**: precache decider/reason/rules + data/rules.json (no CACHE bump; that happens at ship).
- **tools/score/v8/ui-lib.js**: `openWhy` opens `details[data-more]`, so the gauges still read the numbers.

## 3. Tests (final code, 2026-12-09; one sequential run, nothing else running)
| test | result |
|---|---|
| `node tools/heal/reason-test.js` | PASS 52970/52970: 1463 baked spots (253 drills, 94 items, 1116 6-max) + 300 seeded decisions, 66/66 engine flips re-asked and changed. New checks this pass (no "later" on river lines, multiway check boundary ≥ a strong hand, no "the board plays") fail on b29ad2d: 37 river + 55 boundary failures. |
| `node tools/heal/rules-consistency-test.js` | PASS 201/201 (21 rules) |
| other tools/heal: constant-policy, data-invariant 907, grade 80/80, hand 286/286, ledger, pool-gate, pool-target 138/138 | PASS |
| replay-explain 1455/0, coach-test 903/0, rules-test 109/0, r1-grading, r1-sessions, calib-verdict, run8-grade, run7-answers | PASS |
| `node tools/table-shots.js` | **0 broken in all 15 look×mode runs** (classic/lounge/arcade/paper/tv × 8p, 6p, 8p-after). Before the fix: classic-8p 2× T10 "SB · Full House, Queens [over Fives]" under the pot; then arcade-8p 4× T10 hero-hand outside the box (same full-house name). |
| `node tools/run8-table-test.js` | PASS this run ("distinct postflop decisions compared: 27 + 9 withheld", wrong 0). The count is time-boxed (10 min): it failed (21 + 8) when run beside why-shots and table-shots; base ac6ead3 gave 38 + 21 in the same busy window. Load-dependent, not a code failure. |
| `node tools/run8-drills-test.js` | FAILED 2, the same two lines as base ac6ead3 (run side by side): `FAIL 10 random spots re-priced with another seed, strict: … (36/40 options overlap, 32 inside, 1 spots with a non-overlap 152:check 152:bet:3.5 152:bet:6.9 152:bet:10.5, max deviation 11.02 BB)` and `FAIL 24 random spots (fresh seed), strict: no non-overlapping option`. Base: `(34/40 … 2 spots with a non-overlap 152:… 19:bet:4.1 19:bet:8.3, max deviation 13.58 BB)` + the same 24-spot line. Known flop-interval issue (LOG w-drills-rebuild); this lane does not touch drill pricing. |

## 4. Teach-back (15 phone shots, 390x844, dsf 1; final run 2026-12-09)
Runs: `why-shots.js --max-ms 1500000` (01-11, seed 20261209), then `--only post-fold-hu,post-nopair,post-mw,post-check --start 11 --seed 7` (12-14) and `--only post-fold-hu,post-nopair --start 14 --seed 11` (15). Files: heal/W2-DECIDER/shots/NN-*.png (+ `-chip.png`, the table under the grade chip), heads in shots/index.json. The shot numbers are new: the old 07/11 (king high / ace high) spots did not recur, so 13, 14 and 15 are the no-pair shots. Each line: spot · what a stage-1 player takes away · verdict.
- **01 BTN A6o vs UTG raise + 2 callers, fold, Best (rough estimate).** Fold a weak offsuit ace on the button vs a raise unless A-Q offsuit or stronger; 36% vs the raiser beats the 23% price, but the hand plays badly after the flop. Chip: "Fold: a weak offsuit ace, button, vs a raise". TRUE.
- **02 UTG1 KJo first in, folded, Fine (solved).** Raise two big cards from early seat; K-T offsuit or weaker folds. Chip "Raise: two big cards, early seat, first in". TRUE (the Fine tier for a 5% fold is W1-GRADE's scale, not this lane's).
- **03 SB JTo behind limpers, call, Best (estimate).** Complete two big cards from the SB behind limpers; J-5 offsuit or weaker folds. TRUE on the estimate (labelled rough estimate).
- **04 BTN KQo behind 3 limpers, raise to 5.5, Best (estimate).** Raise two big cards on the button over limpers; K-4 offsuit or weaker folds. TRUE on the estimate (labelled).
- **05 BTN KQ on J♠4♠A♥, call a half-pot bet HU, Best.** A draw (gutshot + two overcards) calls a half-pot flop bet HU unless you hold nothing. Win 58% vs need 26% (6 into 17.5, checked). TRUE.
- **06 same hand, turn A♣ checked to him, bet 1/3, Best.** Bet small with a draw vs a loose, passive player on the turn HU, else check with nothing. Win 70% (model), "worse hands still call" a small bet. TRUE on the model.
- **07 same hand, river Q♦: Q + board aces, bet pot, Best +9.3.** A strong hand bets big on the river vs this player unless he is a thinking regular. 91% win. TRUE (the hero box says "Pair of queens", the title "two pair": W1-HAND naming, see §5).
- **08 BB 44 (+gutshot) on 3♥5♦A♥ vs UTG+1's small bet 3-way, raised, Mistake −9.9.** Fold a weak pair to a small flop bet 3-way unless the others are regulars. 19% vs 20%. Chip "Next time fold: a weak pair facing a small flop bet, 3 players". TRUE (both BB numbers name their option).
- **09 same hand, turn 4♣ (set), checked, Mistake −9.7.** Bet big with a very strong hand on the turn HU unless he is a regular. 83%. Chip "Next time bet big: …" (action first). TRUE.
- **10 UTG AQ on J-A-2-4-7 river, checked, Best +0.8.** Check top pair good kicker on the river vs a loose, passive player unless he is a maniac. The reason clause said "a bet folds out the worse hands that could pay you later": FALSE on the river (no later street). FIXED in reason.js (`trap` on the river: "but worse hands rarely call a bet here"); reason-test asserts no "later" on any river line.
- **11 BB K3 on 3♦A♦J♠, 5 players, checked, Best.** Check bottom pair 5-way. The boundary said "unless you hold one decent pair or stronger (then bet)", which contradicts the multiway rule it quotes (bet only strong hands): FALSE. FIXED in decider.js (a multiway check's bet boundary starts at a strong hand: "top pair with a good kicker or stronger"); reason-test asserts it. Shots 12 and 13 show the fixed boundary.
- **12 BB K9 on A-K-8, 3 players, checked, Best.** Check one decent pair 3-way unless the others are regulars. TRUE.
- **13 MP AK on Q♥3♥4♣, 4 players, checked, Best +7.3.** "Next time: no pair, ace high, with no bet to you on the flop, 4 players → check, unless you hold top pair with a good kicker or stronger (then bet)." Names the high card. TRUE.
- **14 MP AQ on T-T-8 vs SB's half-pot bet, 3 players, fold, Best.** Rule names "no pair of your own, ace high"; 29% vs 25% "about the price, calling still loses a little". The hand phrase said "(the board plays)", which is FALSE (his ace and queen play). FIXED: "No pair of your own (ace high; the pair is the board's)"; reason-test bans "the board plays".
- **15 HJ Q8 on K♦6♠7♠ vs UTG+1's half-pot bet, 4 players, fold, Best.** "No pair, queen high, facing a half-pot flop bet, 4 players → fold, unless the others are thinking regulars (then raise)." 12% vs 25%. TRUE.
- Verdict: 12 of 15 TRUE as shot; 3 FALSE (10, 11, 14), all fixed at the Decider/reason source and gated in reason-test (the new checks fail on b29ad2d: 37 river lines, 55 multiway boundaries). No banned phrases on any shot ("bet thinner", "the green option", "Both agree", the station line, solver words). Every rule carries its boundary ("unless …"). Chips read action first.
- Missing: a postflop fold heads-up. Three runs (~50 min) never reached one; fold is covered postflop multiway (14, 15) and preflop (01).

## 6. Status: done (2026-12-09, code at 3cb2078)
- table-shots: 0 breaks in all 15 look×mode runs (two causes fixed: the coach line's "SB · Full House, Queens over Fives" under the pot in classic-8p, and the hero box's long full-house name in arcade-8p; both now use `cardWordsFit` in app.js: rank letters, then the head "Full House" when still long).
- why-shots: 15 shots reviewed (§4); 3 false lines fixed at the source.
- Tests: §3.

## 5. For the overseer
- **Baked data.** The drill, item and 6-max spots carry no `win`, `flips` or `reason` from the Decider yet, so reveals compute the line at reveal time with a strength proxy instead of the win %.
  - CURRICULUM's rebuild should store `brAnswer`'s `win` / `price` / `flips` and `reasonFor`'s line, next and rules.
  - The baked `reason` strings (some still say "bet thinner") are no longer shown on any screen I own. data-invariant-test still checks them.
- **Engine flips trust the model.**
  - Where the model has a corner (e.g. "fold a weak pair to a maniac"), the read flip is not taught (`againstType`).
  - Some table picks are model-confident but odd for a beginner, e.g. raising ace high heads-up vs a likely maniac. The line now names the read in those spots ("from HJ (most likely a maniac, …)") and carries it into the next-time rule. Whether to trust such picks is the trust gate's job (W1-POOL / B-238).
- **Title vs class.** The hero title from W1-HAND naming can say "(two pair)" for a board pair while the reason says "(a weak pair)". The reason uses the 7-class strength. Not changed here.
- **Stage.** `getStage()` is a stub (1). W2-CLIMB: `setStageSource(stage.getStage)` or replace the import.
- **Non-club 6-max postflop Why** keeps its old layout (no Decider head); its drill reveal uses the Decider.
- `reason-test` needs no fixtures; ~5 min for 320 seeded decisions. It fails on the base (no `reasonFor`).

## 7. Sendback status at pause (2026-12-09)
Overseer sendback on a450d81: flip boundaries that are model quirks were taught as rules (shot 15 "then raise" with queen high 4-way; shot 09 "set → check vs a regular").
1. **Done.** `teachableFlip(f, D, s)` in js/decider.js is the one filter. It rejects 5 cases: (1) no pair, or a draw smaller than an open-ender or flush draw, told to bet/raise with 3+ players; (2) a two-pair-or-better hand that bets or raises, flipped to check/call; (3) a strong hand or better told to check because 3+ players are in (contradicts multiway.strong-only); (4) a type the read never seriously considered: not the top type, and not the second type at 25% or more; for "regulars", no read has a regular; (5) a draw boundary on the river. `pickFlip` keeps the first teachable candidate from `flipCandidates`. Added candidate: a value bet's floor is "one decent pair or weaker (then check)".
2. **Done.** Fallback order: `ruleFlip` uses the quoted rule's new `unless` field in data/rules.json (keyed f/c/r/rf, {when, to, cls?}), itself filtered. When the registry isn't loaded yet, a plain-words boundary stands in. Every postflop next-time line now has a boundary; 185 had none before.
3. **Done.** reason-test gates the 5 cases plus "every rule has a boundary", using its own `realDraw` copy. On a450d81 the gate fails 608 times: 185 no boundary, 160 strong hand checking multiway, 147 two-pair+ told to check/call, 47 "regulars" with no regular in any read, 8 no-pair bets 3-way, plus read-type and river failures. Final code passes 61964/61964. 523 of 1763 corpus lines changed. Engine flips fell from 66 to 20 (+1 reg) of 300 seeded.
4. **Partial.** The spots of 09 and 15 can't be reproduced, because why-shots' choices are random. With the new code their next lines (rebuilt in node from the same hand, board, flip and reads) read:
   - 09: "… very strong hand … → bet big, unless you hold only top pair or weaker (then check)."
   - 15: "no pair, queen high, … 4 players → fold, unless the bet is a fifth of the pot or smaller (then call)."

   New phone shots, all viewed and TRUE:
   - 16: top pair + nut flush draw, bet big HU, floor at one decent pair.
   - 17: king high 4-way, check unless top pair with a good kicker or stronger.
   - 18: ace high + gutshot HU, check unless a pair.

   Not yet shot: a very strong hand's value bet, and a 3+-way no-pair spot that faces a bet. The why4 run was stopped at the pause.
5. **Tests rerun on the final code:** reason-test, rules-consistency (264/264, now checks `unless`), replay-explain 1506/0, coach 900/0, r1-grading and calib-verdict: all PASS. **Not rerun:** table-shots (no layout change since 0 breaks), run7-answers, run8-*, the other tools/heal tests.
- Left at the pause: the two re-shoots and the read-type filter. Both done in §8.

## 8. Sendback finished (2026-12-10)
1. **Deterministic shots.** `tools/heal/why-spot-shots.js` (seed 20261210) rigs his cards and the flop at his preflop turn (deck tail rewritten, clashing cards swapped out of other seats), calls, and shoots the flop Why when the action matches. Two runs gave the same two spots. Viewed with Read, both TRUE and readable:
   - `shots/19-value-set.png`: MP 7♥7♦ on 7♠K♣2♦, checked to him HU, bet pot, Best. "a very strong hand … heads-up → bet big, unless you hold only a weak pair or weaker (then check)."
   - `shots/20-mw-nopair-bet.png`: UTG1 Q♥8♣ on K♦6♠7♠ vs UTG's huge bet, 3 players, fold, Best. "no pair, queen high, facing a huge flop bet, 3 players → fold, unless you hold top pair with a good kicker or stronger (then call)."
   - The first takes showed two more false boundaries, fixed in decider.js `flipCandidates`:
     - 19 first said "unless you hold only top pair or weaker (then check)". Heads-up, top pair still bets (size.by-strength). A value bet's check floor is now a weak pair HU and one decent pair multiway.
     - 20 first said "unless you hold a pair or stronger (then call)" for a huge bet 3-way. A bottom pair doesn't call that. The flop/turn call floor now goes up one class for a big bet with 3+ players, and two for a huge one (capped at top pair with a good kicker).
   - Shot 16's line ("floor at one decent pair", HU) is older than this change; HU it now reads "a weak pair or weaker".
2. **Read-type filter (case 4) loosened.** `tools/heal/dropped-dump.js --n 900` found 134 read-type boundaries; case 4 dropped 120. `dropped-sample.md` holds 40 of them, proportional by kind and judged one by one: 28 true and useful, 12 false.
   - **New rule (one sentence):** a boundary naming a type the read didn't seriously consider is still taught when the change is what that type is known for: vs a maniac, check instead of betting, call instead of raising, call instead of folding with a pair or real draw, raise only with two pair+; vs a calling station, fold to his bet, call instead of raising, never bluff-raise, value-bet one decent pair+. Bluffing or betting into a maniac, and every "vs regulars" boundary, stay out.
   - Code: `typeTrue()` in js/decider.js; reason-test has its own copy (`typeTrueCopy`).
   - On the 40: the rule keeps all 28 true ones and drops all 12 false ones (40/40 agree). False kinds: check→bet vs a maniac (contradicts "let him bet"), raising one pair into a maniac (call.maniac), bluff-raising a maniac, ace-high-gutshot calls.
   - Read cues in reason-test's 300 seeded decisions: 30 (was 20 at 8fc7a1e).
3. NOTES §7.5 fixed: coach-test was 900/0 at 8fc7a1e, not "903→900". Its check count varies from run to run (unseeded bot hands: 815, 920, 925, 946 today, 897 on 8fc7a1e); it always shows 0 failed.
4. **Tests (final code, 2026-12-10).** The machine was shared with A-POOLSOLVE's 6 solver processes.
   - `reason-test`: **PASS 62017/62017**. 300 seeded decisions. Engine flips 47, all 47 re-asked and changed. Cues: hand 171, rule 62, read 30, price 19, foldMore 10, foldLess 7, reg 1, none 0.
   - The same reason-test on a450d81's code: **FAIL boundary: 579** (60358/60937). That is the 608 minus 29, and the only gate change is the `typeTrueCopy` disjunct. So the 29 are exactly the read-type boundaries now judged true; every other original failure is still caught.
   - rules-consistency 264/264 · replay-explain 1498/0 · coach 815/0 (count varies, see 3) · r1-grading PASS · calib-verdict PASS · run7-answers ALL OK.
   - tools/heal: constant-policy, data-invariant 907, grade 80/80, hand 286/286, ledger, pool-gate, pool-target 138/138: all PASS.
   - run8 tests that PASS: br, brute, gauge-sim, gaugeui, grade, proof, robust, small.
   - `run8-drills`: FAILED 2, the known strict re-price lines. Spot 152 this run: "38/40 options overlap … 152:bet:3.5 152:bet:6.9, max deviation 17.56 BB", plus the 24-spot fresh-seed line. Not chased.
   - `run8-ladder`: FAIL 13 here, and **the same 13 lines on a450d81** (checked side by side). Pre-existing: ladder drill pools (mw-cbet, pot-control, no-bluff-station checkpoints) plus one browser waitForSelector timeout. Not this lane's code.
   - `run8-table`: three runs, under load 20-28 on 16 cores (A-POOLSOLVE's solvers). Every failure is a time-box or timing item, and a different one each run:
     - Run 1 died at page.goto (6 s timeout).
     - Run 2 (log /tmp/w2d-out-run8-table-test.run1.log) FAILED 9: 3× "no ready answer within 6 s", 5 from one HU-turn Why whose More rows read empty text (numbers equal cs.br), and the resulting "wrong 4".
     - Run 3 (pinned to cores 0-7) FAILED 2. The DOM vs cs.br check was clean: 32 + 8 withheld, 125 rows, **wrong 0**. The 2 failures: "430x932 HU and multiway both reached (MW false)" and "acting before ready marked the record early (7 early, 0 graded on time)" (late grades under load).
     - No check that reads reason or flip text failed. Rerun on a quiet machine to confirm.
   - `node tools/table-shots.js`: **0 broken in all 15 look×mode runs**.
