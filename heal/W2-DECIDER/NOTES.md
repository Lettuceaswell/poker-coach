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
| B-228 | fixed | Reason built from the Decider (hand class, win vs price, read, players, factor), not the pick type; poolbr's canned templates are gone. | reason-test (1463 baked + 320 seeded: names the class, read-only archetypes, action = pick) |
| B-244 | fixed | One "Next time" line from the flip factor appears in 7 places: the Why sheet (tap shows the rule's works-when, stops-when and proof), under a Mistake chip, on drill/item reveals, on replay rows, on the 6-max drill reveal, on the orbit review's worst decision and in the hand recap. | reason-test (next agrees with the pick and flip; 71/71 engine flips re-asked and changed); shots *-chip.png |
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
- **css/style.css**: one block for `.why-head` / `.why-reason` / `.prov-tag` / `.rule-tap` / `.why-more` / `.chip-next` / `.recap-line` (before `.facts`).
- **sw.js**: precache decider/reason/rules + data/rules.json (no CACHE bump; that happens at ship).
- **tools/score/v8/ui-lib.js**: `openWhy` opens `details[data-more]`, so the gauges still read the numbers.

## 3. Tests (final code)
| test | result |
|---|---|
| `node tools/heal/reason-test.js --n 320` | PASS 51376/51376 (final code, incl. the new no-pair high-card check): 253 baked drills + 94 items + 1116 6-max + 320 seeded decisions. It checks class, archetype, action = pick, banned words, every BB vs its row (±0.06), the verdict for every option, the next line vs the flip, and the station condition. Every engine flip is re-asked and changes the pick. |
| `node tools/heal/rules-consistency-test.js` | PASS (21 rules: unique ids; says ≤ 15 words; worksWhen, stopsWhen, nextLayer and proof present; no jargon; every rule the code quotes exists; glossary complete). The reason-test covers whether rules agree with the picks. |
| other tools/heal tests (r1-grading, r1-sessions, constant-policy, ledger, pool-gate, pool-target 138/138, hand 286/286, grade 80/80, data-invariant 907) | PASS |
| replay-explain 1468/0, coach-test 958/0, rules-test 109/0, run8-grade, calib-verdict, run7-answers | PASS |
| `node tools/table-shots.js` | Run A (chip line replaces the dim line): 0 broken in all 15 look×mode runs, T11 fixed. Run B (after the last chipNext/CSS tweak, action-first + one-line ellipsis): 8 broken, all T10 in classic-8p / arcade-8p. These are "SB · Full House, Queens" under the pot, plus one hero-hand text outside the box. Run B dealt a different hand sequence (frames 40 vs 37), and that grade line has no chip-next line, so this is probably the long made-hand name, not my change. Not yet confirmed: **rerun**. |
| `node tools/run8-table-test.js` (solo) | FAILED 1, and the same failure is on the base: "distinct postflop decisions compared: 17 + 8 withheld" (needs ≥ 30 in total; W1-POOL logged 25 on the base). 0 wrong option rows. Contrast, PLAIN and layout all pass. |
| `node tools/run8-drills-test.js` | FAILED 2, both on the base: the strict drill re-price overlap (LOG w-drills-rebuild, a known flop-interval issue). Unrelated to the reason code. |

## 4. Teach-back (11 phone shots, 390x844, dsf 1; `node tools/heal/why-shots.js`, run shots7, before the last chip tweak)
The shots are in heal/W2-DECIDER/shots/; the run in progress at stop (shots8) overwrote some files. Each entry: the spot, what a stage-1 player concludes, and whether that is true.
- **01 BTN A6o, fold, Best (rough estimate).** "Fold a weak offsuit ace on the button vs a raise unless A-Q or stronger; 36% beats the 23% price but the hand plays badly after the flop." TRUE.
- **02 UTG1 KJo, raise, Best (solved).** "Raise two big cards from early seat, fold K-T and weaker." TRUE.
- **03 UTG1 king high, call a half-pot river bet 3-way, Mistake −4.7.** "Fold no pair to a river bet multiway unless one decent pair or stronger." TRUE.
- **04 HJ AJo, call vs a raise, Best (estimate).** "Call a big ace from the middle vs a raise, fold A-T or weaker." TRUE.
- **05 SB Q9s, fold, Mistake (no BB price).** "Table answer: call suited hands from the SB vs a raise, though 35% < 38%, because of implied pots; Q-8s or weaker folds. Balanced folds." TRUE on the table model. The rule is anchored to the queen-suited family, and the screen says the Balanced answer differs.
- **06 BTN ace high (board paired), raise vs a big flop bet HU, Mistake −30.6.** "Fold no pair to a big flop bet heads-up unless it is a quarter pot or less." TRUE. It shows two BB numbers (−30.6 vs raising in the verdict, 1.3 vs calling in the reason); each is labelled with its option.
- **07 CO king high (board paired), shove vs a big turn bet, Mistake −58.9.** Same rule on the turn. TRUE. The chip line read "No pair facing a big turn bet, heads-up → fold"; it now names the high card ("Next time fold: no pair, king high, …").
- **08 BB gutshot 3-way flop, bet 1/3, Fine (0.8).** "Check a draw multiway vs a passive player unless HJ is a maniac." TRUE.
- **09 BB gutshot 3-way turn, check, Best.** "Check a draw multiway unless they fold more than most." TRUE.
- **10 BB ace high 4-way flop, check, Best.** "Check no pair, ace high, multiway unless a pair or stronger." TRUE.
- **11 HJ ace high (board paired), shove vs a loose passive half-pot turn bet HU, Best +9.8.** Was "no pair … → raise", which a stage-1 player reads as "raise any no-pair hand": FALSE. FIXED: postNext now names the high card even when the board plays ("no pair of your own, ace high, … from a loose, passive player, heads-up → raise"), and reason-test asserts it. Re-shoot pending.
- Missing: no postflop fold-HU shot, because the session ran out before one came up. Fold is covered preflop (01) and in the rules of 03, 06 and 07.

## 6. Status at stop (overseer asked to wrap up) and next steps
- WIP commit. Code tests are green: reason-test, rules-consistency, replay-explain, coach, rules, r1-grading, calib-verdict, run8-grade, run7-answers and the other heal tests.
- Open items:
  1. Rerun `node tools/table-shots.js` and check whether the T10 "Full House, Queens" breaks are deterministic. If they are, shorten the grade line's hand name for made hands (lineHand) or let the status wrap before the pot.
  2. Rerun `node tools/heal/why-shots.js --max-ms 1500000`, view every shot, and update §4. Confirm 07/11 now show the high card, and the action-first chip lines (`Fold: …`, `Next time fold: …`).
  3. run8-table-test still fails 1 (17 + 8 decisions < 30), the same as the base. run8-drills fails 2 (strict re-price), the same as the base.
  4. After the commit, update tester-swarm/backlog.md statuses: run `python3 /tmp/w2d-backlog.py <sha>` from the worktree. The script maps 23 fixed and 4 partial items, and it may be gone after a reboot. The table in §1 has the same content.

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
