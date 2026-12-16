# Gauge v12-diag: diagnostic questions behind the leaks (frozen 2026-12-16, before any build)

ROADMAP phase C (changes what the app prescribes). Source: `tools/score/v11-leaks/HANDOFF.md` item D and
`research/leak-library-2026-12-15.md` section 3b (ten underlying gaps) and section 5 item 6. Method: hinge questions (Dylan Wiliam,
"Designing great hinge questions", R20 in the research file): a short question where every wrong answer points at one named wrong
rule, so one question set tells a missing idea from a wrong rule. The number it moves: fixing one cause that sits behind several
leaks, instead of drilling each leak on its own.
Levi delegated the verdict (/your-call, 2026-12-15). Run: `node tools/score/v12-diag/check.js [--part bank|diag|serve|words|result|x|ui]`
(exit 0/1; no browser except `--part ui`; about 1 to 2 minutes). Never edit a claim or a constant below: append a ruling at the
bottom.

## The design the claims assume (decided; build this)
**A hinge card is a Concepts card.** It follows `CONCEPTS.md`: it asks before it tells, every answer carries its why, every number is
computed by code, "percent" is spelled out, green marks only the right answer, no streaks. It reuses the Concepts card screen
(`run()` in `js/concepts.js`), is stored inside the Concepts store (`pc-concepts-v1`, key `diag`, so Back up / Restore already holds
it), and is NOT a memory-schedule card: answering one never touches `items` (due dates, meters).
**Six gaps** (research 3b), each with 3 named misunderstandings, a Concept card it links to, and its surface leaks and habits:
| gap id | what it checks | links to card | surface leaks (club-post ids) | surface habits |
|---|---|---|---|---|
| `price` | the price of a call, as a chance to win | `potodds` | `club-post-light-call`, `club-post-over-fold` | `ft-draw`, `ft-weak-pair` |
| `outs` | the cards that finish a draw, as a chance | `outs` | `club-post-light-call`, `club-post-over-fold` | `ft-draw` |
| `multiway` | how a hand weakens against more players | `multiway` | `club-post-mw-cbet`, `club-post-pot-control` | `ft-behind` |
| `bluff` | how often a bluff must work | `alpha` | `club-post-no-bluff-station`, `club-post-mw-cbet` | `ft-nothing`, `station-flop`, `station-later` |
| `range` | counting the hands he can hold | `combos` | `club-post-fold-river`, `club-post-call-maniac`, `club-post-river-call` | `ft-raised`, `ft-top-big` |
| `plan` | how big the pot gets by the river | `spr` | `club-post-thin-value`, `club-post-big-hand-check`, `club-post-pot-control` | `ft-top-big`, `ft-big-hand` |
The three misunderstandings of each gap (the id is the wrong rule; its number is what that rule gives; the checker implements each rule
on its own):
- `price` (pot P before his bet, his bet B): `price-ratio` bet divided by pot, B / P; `price-left-out` leaves his own call out of the pot,
  B / (P + B); `price-defend` the share to keep calling, P / (P + B). Right: B / (P + 2B) (`M.potOdds`).
- `outs` (a flush draw and a straight draw sharing cards; K cards finish a hand of U unseen): `outs-suit` counts all 13 cards of the suit,
  not those unseen; `outs-twice` counts a card that finishes both draws twice; `outs-times4` uses times four with one card to come.
  Right: K / U where K is found by checking every unseen card with the engine's hand evaluator (`js/cards.js evalHand`).
- `multiway` (a strong hand, n random opponents): `mw-same` the heads-up chance; `mw-add` 1 minus n times the chance of losing to one;
  `mw-share` an equal share, 1 / (n + 1). Right: the engine's own estimate (`js/cards.js equity`) against n random hands.
- `bluff` (pot P, bluff B): `bluff-flip` how often he must call, P / (P + B); `bluff-price` the price he faces, B / (P + 2B);
  `bluff-ratio` B / P. Right: B / (P + B) (`M.alpha`).
- `range` (two ranks X and Y, unseen cards of each uX and uY): `range-one-hand` counts 1; `range-dead` counts 16, as if no card were seen;
  `range-one-rank` counts only uX. Right: uX times uY, counted over the cards neither in his hand nor on the board.
- `plan` (flop pot P, each street a bet of fraction f of the pot, called every time): `plan-flat` three bets of the flop size;
  `plan-one` the flop bet only; `plan-skip` the flop and turn bets without the river. Right: all three bets, the pot growing by both bets each street.
**Left out (the rest of the ten), and why.**
- Ignores cards that help him and beat him anyway (research row 3): the honest number is a chance to win against his range on two different
  boards. The app has no range-equity engine whose numbers are not model-dependent and unproven, so any figure would be invented.
- "I can't fold or he can bluff me" (row 4) and Misreads what a bet size means (row 7): both ask how often a passive player's big river bet
  is a bluff. CLUBWPT.md B6 says that is unquantified folk wisdom, and the river model is still behind the trust gate (TODO C6, C8). The
  other half of row 4, the break-even, is the `bluff` and `price` arithmetic above.
- Prefers winning small pots (row 10): it is a measurement on his own pots (the shape block's "wins small, loses big" number), not a question.
**Constants (frozen):** `Q_PER_GAP` 5 questions served per gap (a set of 5 distinct questions out of a bank of at least 8 per gap);
`N_OPTIONS` 4 (one right, three wrong, one per misunderstanding of the gap, plus a "Not sure" button that is no option);
`HITS` 4 (a gap is diagnosed with a misunderstanding when he picked its option on 4 or more of the 5 questions); `OPEN_MIN` 2;
`COOLDOWN_DAYS` 14; `SLIP` 0.1; `MC_SIMS` 20000 (the engine estimate of the `multiway` questions, seeded).
**Diagnosis rule (frozen).** `diagnose(gap, picks)`: `picks` is 5 entries, each `'ok'` (the right option), a misunderstanding id, or
`'unsure'`. The result is `{gap, m, hits}` when one misunderstanding of that gap holds `HITS` or more entries; else `null`. Reading
for the player: `right` = the count of `'ok'`; kind `gap` (diagnosed), `clear` (right >= 4), else `mixed`. Fewer or more than 5
entries: no diagnosis.
**Serve rule (frozen).** The symptoms of a gap are counted from what is open now: an open leak is an entry of `club-post.js
rankedLeaks()`; an open habit is an entry of `openHabits(id)` for any id. Count = the number of distinct open leak ids in the gap's
leak list, plus the number of distinct open habit keys in its habit list whose parent leak ids (`club-post-leaks.js habitIds`) include
none of the open leak ids counted for the gap (a habit under a leak already counted is the same symptom). A gap is served when its
count is `OPEN_MIN` or more AND it was not answered in the last `COOLDOWN_DAYS` days (store `pc-concepts-v1.diag.<gap>.day`; any result
counts). When several gaps qualify, the largest count first, then the table order above; the leak screen shows the first one only.
Where: the ClubWPT leaks screen (`openClubLeaks` in `js/app.js`), as one block under the top leak card, with one button. Nothing else
on that screen changes, and when no gap is served the screen is byte-identical to before.
**Code contract (build this):**
- `data/diag-bank.json` (built by `tools/build-diag-bank.js`, which exports `build()` and with `--check` compares): `{v:1, gaps:{<gap>:[question]}}`,
  question = `{id, gap, given, q, choices:[{label, n, ok:true}|{label, n, m}], explain}`; `given` holds the scenario inputs only
  (price and bluff `{P, B, f}`; outs `{hero, board}` as card ints 0..51; multiway `{hero, board, n, sims, seed}`; range `{hero, board, ranks:[X, Y]}`
  with rank indexes 0..12; plan `{P, S, f}`); `n` is the number the label shows.
- `js/diag.js` exports `GAPS` (by gap id: `{id, name, line, intro, link, concept, leaks, habits, ms:{<m>:{says}}}`: `line` is the one
  sentence that names the gap, `intro` the line that opens the 5 questions, `link` the plain button text for the Concept card), `Q_PER_GAP`,
  `HITS`, `OPEN_MIN`, `COOLDOWN_DAYS`, `setBank(obj)`, `loadBank()` (async: fetch in the browser, file read in node, like `js/rules.js`),
  `bank()`, `questionsFor(gap, seed)` -> 5 distinct questions with the options in a seeded order, `diagnose(gap, picks)`,
  `verdict(gap, picks)` -> `{kind, right, m}`, `resultText(gap, v)` -> `{line, says, next}`, `resultHTML(gap, v)`, `servable(open, today)`,
  `symptomsOf(CP)` -> `{leaks, habits}`, `diagBlockHTML(open, today)`, `openDiag(ctx, gap)`.
- `js/concepts.js` gets the card type: `run()` renders a hinge card and ends in the gap's result; it exports `diagStore()` and `saveDiag(gap, rec)`.
- `js/club-post.js` and `js/club-post-leaks.js` are read, not changed. `js/exams.js` is not changed.

## Planted answerers (the real bank, the real `diagnose`)
A simulated player answers by a rule; the option a rule chooses is the option tagged with that misunderstanding (the checker also
recomputes every tagged number from the rule, claim N). Slips: with probability `SLIP` the answer is a uniformly random option.
| player | what it answers |
|---|---|
| holder of `m` | on every question of `m`'s gap: the option for `m`; on every other gap's questions: the right option |
| guesser | every question: a uniformly random option |
| knower | every question: the right option, no slip |
| unsure | every question: "Not sure" |
Seeds 1 to 5 each. Every gap's 5 questions are served by `questionsFor(gap, seed)`.

## Claims (all must pass; written before measurement)
- **B bank (content).** For every gap, the bank holds at least 8 questions with distinct ids, and no two with the same given inputs.
  `build()` from `tools/build-diag-bank.js` is deep-equal to `data/diag-bank.json` (nothing hand-edited). Each question has exactly 4
  choices: one `ok:true`, three with a misunderstanding id each; the three ids are the three of its gap (so each wrong option maps to
  exactly one named misunderstanding, and no two options of a question map to the same one); labels distinct; the 4 shown numbers
  distinct. Every misunderstanding id used exists in `GAPS[gap].ms` with a plain sentence.
- **N numbers (computed, never typed).** For every question the checker recomputes from `given` alone: the right number and the number of
  each wrong rule (formulas above), using `M` from `js/concepts.js` (the Concepts cards' bet formulas), `evalHand` and `equity` from
  `js/cards.js` (the engine, with the seeded generator mulberry32(seed) for the estimate) and counting over the actual unseen cards.
  All must equal the `n` of the matching choice and the number its label shows. Every number written in the question, the options
  and the explanation (not counting card names such as `K♠`) equals a given input or a recomputed value, to the digit shown. Given
  inputs come from the pools: pot P from `POTS` and fraction f from `SIZES` in `js/concepts.js` (price and bluff: f in 1/4, 1/3,
  1/2, 2/3, 3/4; plan: f in 1/3, 2/3, 3/4, with the whole plan inside the stack S = 100); `multiway` n in 2..4; cards of the question
  are 5 to 7 distinct cards. The `outs` hero holds no made straight or flush and the unseen count is 47 (flop) or 46 (turn).
- **P holders are diagnosed (and no other gap).** For every gap and each of its 3 misunderstandings, in at least 4 of 5 seeds:
  `diagnose` of the held gap returns that misunderstanding and `diagnose` of each of the 5 other gaps returns `null`. Over 400 runs
  per misunderstanding (seeds 1..400) at least 90% do. The `unsure` player and the `knower` get `null` on every gap in every seed.
- **G guessers get nothing.** For every gap: in at least 4 of 5 seeds the guesser gets `null`; over 2000 runs per gap (seeds 1..2000)
  at least 93% get `null` (analytically 95.3%: three wrong rules, four of five the same one). The knower with `SLIP` gets `null` on
  all six gaps in at least 4 of 5 seeds.
- **S serve rule.** `servable(open, today)` against the rule above: one open leak of a gap is not enough, two are; a habit under a leak
  already counted does not count; a habit whose parent leaks are not counted does count; an answered gap is skipped for 13 days and
  served again at 14; ties go to the table order; more than one qualifying gap lists the biggest count first. Through the real recorder
  (`history.js` -> `club-post.js`, planted mistakes on `club-post-light-call` and `club-post-over-fold`): `symptomsOf(CP)` makes
  `price` the first served gap; with mistakes on `club-post-light-call` alone, `price` is not served. `diagBlockHTML` returns the
  empty string when nothing is served, and one block (one `[data-diag-start=<gap>]` button, the gap named in one sentence) when
  something is.
- **W words (everything the player reads).** The block, the intro, every question, option and explanation in the bank, every
  misunderstanding sentence, the gap sentences and the three result kinds: at most 15 words a sentence (symbols such as the division
  sign count as words); none of the jargon list (the v11 list plus "tilt", "Balanced", "vs this table", "solver", "EV", "GTO"); no `%`
  sign; no emoji; no verdict word (cheat, lazy, undisciplined, bad player, stupid, weak, emotional); reward wording counts up (the
  result reads "N right", never "N of M"); no two misunderstanding sentences are the same.
- **R result.** For a diagnosed gap, a clear result and a mixed result, `resultText` gives one sentence that names the gap, what he
  did (named case), and one next step that starts "Next: ". The result markup carries a `[data-concept=<card id>]` button for the
  gap's Concept card (the id exists in `js/concepts.js`), whatever the kind. In the browser a tap on it opens that card.
- **U screens.** Phone shots (390x844) of a question and of a diagnosed result, in the classic and paper looks, on a store whose
  real recorder-built leaks serve the `price` gap: text at least 11 px (question and result body at least 15 px), contrast at least
  4.5, nothing wider than the screen; the answer buttons are all visible without scrolling at 390x844; after an answer exactly
  one button is green (the right one). Shots stay untracked (`tools/score/v12-diag/shots/`). A tap on the leak screen's button starts
  5 questions, and Back from the result returns to the leaks screen.
- **X nothing else moves.** After answering a whole set through the real card screen: `pc-concepts-v1.items` is deep-equal to before,
  `diag.<gap>` holds the result and the day, `meter()` and `menuLine()` read the same as before. With nothing served the leaks screen
  holds no `[data-diag]`. `js/exams.js`, `js/club-post.js`, `js/club-post-leaks.js` and `js/leakstate.js` have no diff against
  origin/main; `sw.js` has no diff, or only the CACHE bump and `js/diag.js` / `data/diag-bank.json` added to FILES (the overseer's ship
  step). Backup: `pc-concepts-v1` with only a `diag` key still counts as play (`storeHasPlay`). No push.
- **B1 tests.** `tools/score/v12-why/check.js`, `tools/score/v12-drills/check.js`, `tools/score/v11-leaks/{shape-test,words-test,
  migrate-test,onebutton-test}.js`, `tools/heal/{stage-test,ledger-test,sessions-test,data-invariant-test}.js`, `tools/run8-drills-test.js`,
  `tools/concepts-test.js --no-browser` and the Concepts tests in LOG.md pass; any failure must also fail on a clean worktree of
  origin/main under the same load before it is called pre-existing (the concepts test is on the known-failing list).

## Rulings (appended after measurement; the claims above are unchanged)
- **Ruling 1 (2026-12-16, checker implementation fix, nothing loosened).** Claim N reads the straight outs of `outs` questions "by checking every
  unseen card with the engine's hand evaluator". `js/cards.js evalHand` returns the flush category for a card that makes both a flush and a
  straight, so reading the straight from the full hand under-counts the straight outs (7 instead of 8 on a 7♣ 6♣ / 5♣ 4♠ 9♣ hold). The
  checker and the builder now read the straight with the suits taken away (category 4 is exactly "a straight exists", since no hand of at most
  7 cards holds a full house and a straight together). The claim text, the formulas and every constant are unchanged.
- **Ruling 2 (2026-12-16, build notes; claims and constants unchanged).** (a) `questionsFor(gap, seed, avoid)` takes an optional third argument, the ids of
  the last set served for that gap, which are put at the back of the order so a repeat set differs; with two arguments it is exactly the claimed
  function. (b) `verdict` also returns `hits` and `unsure`; `resultText` for a mixed result reads "You were unsure on most. That is a fine place to start."
  when three or more picks were "Not sure" (the checker's mixed case has one). (c) The saved record also holds `ids`, the ids of the set served.
  (d) A few fixed strings are outside the checker's text list (the result's count line "You got N right.", the intro button "Start", the unsure
  variant above); the builder scanned them with the checker's own W rules (15 words a sentence, jargon, verdict words, percent sign, "N of M"):
  25 strings, 0 breaks. (e) `GAPS[g].name` is written lower case so it reads inside a sentence; the block, the intro and the results quote it.
  (f) After a set ends, the leaks screen under the result no longer shows the block (`js/diag.js` removes the `[data-diag]` element), so Back
  does not offer a set just answered.
- **Ruling 3 (2026-12-16, content fixes after an independent poker review that confirmed every right answer; nothing loosened).** The builder
  (`tools/build-diag-bank.js`) was changed and the bank rebuilt; the checker gained five assertions. **New assertions, per gap unless noted:**
  (A) every sum, product and quotient an explanation shows is true as shown: the plan terms add up exactly to the total shown (a flop + turn + river
  line, to the hundredth) and that total rounds to the right option; the price "pot with his bet" and "your call makes it" lines are P + B and P + 2B; the
  bluff win / lose / divide line is P, B and P + B; the outs line is flush + straight - both = the count; each quotient rounds to the right option; a
  plan, price, bluff or outs explanation with no such line fails. (E) no wrong option equals a number its question prints; the one exemption is
  `mw-same`, whose rule is defined as repeating the printed heads-up chance. (V, bank) no right answer and no set of four numbers repeats in a gap's 10
  more than ceil(10 / V) times, where V is the number of different right answers (or number sets) the frozen pools can give that gap (price 5, bluff 5,
  range 5 answers and 6 sets, outs 3 answers and 4 sets, multiway and plan at least 10: so 2, 2, 2, 4/3, 1, 1). (V, served) a served set of 5 repeats no
  right answer and no number set more than ceil(5 / what the bank holds), checked over 400 seeds per gap: a gap whose bank holds 5 different answers
  always serves 5 different ones. `questionsFor` now picks that way (the seeded order, skipping a question that would break the cap).
  **Why V is not "never repeats":** a price answer depends on the bet fraction alone and a bluff answer likewise, the pool has five fractions (1/4 to 3/4),
  so five answers is all the pool can give; a draw sharing cards with a straight draw leaves K = 15 (open-ended) or 12 (gutshot) of 47 or 46 cards, so
  three answers; a range count with 2 to 4 cards of each rank left leaves 4, 6, 8, 9 and 12. Ten questions cannot all differ there; each pool value is
  now used at most twice (outs at most 4, over three answers), on different pots, suits and ranks, and a served set of five never repeats one where the bank
  can avoid it. Widening the pools would be a claim change and is left to the overseer (the other `SIZES` entries 1, 1.5 and 2 would add at most three answers).
  **Bank changes:** (1) every plan explanation now shows each term to the hundredth and the total as their exact sum ("9 + 13.5 + 20.25 = 42.75, or 42.8 BB to the
  nearest tenth"), and a spot is used only when that sum rounds to the right option (the review's 43.6, 70.2 and 54.4 cases). (2) The plan pool is now a quarter,
  two thirds and three quarters of the pot: at a third, three flop bets equal the printed flop pot, at a half they equal the flop and turn bets together, so
  both made a wrong option equal a printed number or another option; the old pool line "1/3, 2/3, 3/4" in the checker became "1/4, 1/3, 2/3, 3/4" (1/4 is a
  `SIZES` entry already used by price and bluff; this widens the allowed inputs and adds a stricter test, no check was weakened). (3) The price and bluff
  questions say "Ignore the rake."; the Concept cards they link to (potodds, alpha) never mention rake, so nothing contradicts it. (4) All ten bluff questions are
  on the river ("If he calls, you lose B" is only true there). (5) Each price and bluff fraction is used exactly twice, range uses each of its five answers
  twice, outs spreads its four shapes 3, 3, 2, 2, multiway takes distinct right answers; "an 18 BB pot" reads right. Also: the checker's plan `facts` now carry
  the three recomputed bets (used by A).
