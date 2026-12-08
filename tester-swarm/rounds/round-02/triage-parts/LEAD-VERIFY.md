# Round 02 lead verification

Read-only check of six claims against the code at 0b21fb2. Scratch: tester-swarm/work/lead-verify/.

## V1 · T10-P F-1 · station/fish turn fold wall: CONFIRMED
- **Reproduced.** `node tester-swarm/work/T10-P/botsim.mjs` (40k hands, real engine and bots) gives heads-up fold rates to the first bet of the street:

  | Archetype | Flop | Turn | River |
  |---|---|---|---|
  | fish ("Calling station") | 13% | **74%** | 33% |
  | bigfish | 10% | **80%** | 40% |
  | casual | 24% | 90% | 47% |
  | reg | 47% | 82% | 62% |

  The turn is stricter than the river for every type, which no real player does.
- **Mechanism.** js/bots.js:101-102: call iff `e*stick > potOdds + fc`, where `e` is equity vs random hands. The turn uses `fcutL`; js/bots.js:18-19 sets fish 1.5 and bigfish 1.4, against a flop `fcut` of 0.5 and 0.33 and a river `fcutR` of 0.8 and 0.75. The equity bar facing a half-pot bet is `(0.25+fc)/stick`:

  | Archetype | Flop | Turn | River |
  |---|---|---|---|
  | fish | 0.33 | **0.76** | 0.46 |
  | bigfish | 0.28 | **0.79** | 0.48 |

  On the turn a station continues only with roughly top-pair-good-kicker or better.
- **Root cause.** LOG.md:438 (w-pool-sound, d160588): the river bar was cut so stations call down, then "a higher turn bar so WTSD stays in band (ASSUMPTION ... no sourced number)". The WTSD band was met by building a turn fold wall.
- **The pool model inherits it.** js/postflop/poolbr.js:32 imports CLUB_PERSONAS, and :350 replicates the same call bar per street (`fcutL` on the turn). "vs this table" is a best response to these exact bots. T10-P's third-pair turn bet (Bet +7.1 vs Check +1.1 BB at 28% equity) is fold equity from this wall.
- **No data file sets a turn fold rate.** tools/score/v8/pool-config.js:14-17 has only flop FOLD_TO_CBET (fish 20-40, bigfish 15-35) and WTSD bands, and line 23 says "No turn-aggression target ... NOT scored". CLUBWPT.md has no postflop fold number (B5 is preflop fold to 3-bet). This is why the gauge passes 19/19 with the wall in place.
- **Fix direction.**
  - Add per-archetype fold-to-turn-bet and fold-to-river-bet bands to the v8 pool config (stations roughly 30-45% on the turn, labelled ASSUMPTION), and require turn fold ≤ flop-to-river monotone sanity.
  - Re-tune `fcutL` down, with WTSD held by a lower river bar or a stickier `stick`.
  - Re-run pool-check, which re-solves and stales the drill data through PERSONA_HASH, then rebuild the drills.

## V2 · T04-B2 F-1 · 1 BB min-bet graded as a big bet: CONFIRMED
- **The default is Min.** js/app.js:620-632 (pickDefault): with the coach not showing a raise, `selTo = list[0]` = `['Min', L.minTo]` (Levi, 2026-12-06), so the primary Bet is 1 BB.
- **The grade snaps to the nearest bet.** js/br-view.js:28-34 `chosenOption` (and the same rule in js/club-post.js:50-58 `chosenKey`) maps the bet to the aggressive option nearest in absolute BB, with no distance limit.
- **The tree has no small sizes.** js/postflop/poolbr.js:940-944 `rootOptions` offers only 33/66/100% pot plus all-in, and skips any size ≥ the stack. So with pot 123.6 and 39.2 behind, the only bet is "All-in 39.2", and a 1 BB bet is graded, priced (lossBB 38.1) and booked as that all-in.
- **Where the wrong number lands.** gradeBr's lossBB feeds the chip, the Hands row and club-post `recordDecision` (L.loss, the leak price).
  - It also cuts the other way: a 1 BB poke counts as BEST when the pick is the 33% bet.
  - Partial mitigation exists: js/size-lesson.js:113 (replay only) says "smaller than any size the model scores, so it was scored as its nearest one". The chip and the leak cost carry no such note.
- **Fix direction.** Add a min-bet (`L.minTo`) row to rootOptions so tiny bets are priced on their own. Or, when |chosen − snapped| exceeds about 50% of the chosen size, grade it "not graded: size off the tree" (or re-solve off-tree, js/postflop/offtree.js), and keep it out of L.loss.

## V3 · T08-B F-1 vs T03-W · Fold button facing a bet: CONFIRMED (T08-B), and T03-W reconciled
- **No Fold button at hero's turn.** js/app.js:697-706 renderActions builds the row as Check or Call, Raise and More only. The kit run (work/lead-verify/v3-fold.mjs, fresh-club, turn facing 7 BB) read the buttons as `["Call 7BB","Raise 14BB","more"]`. Screenshot: work/lead-verify/shots/01-facing-bet.png.
- **How you fold at your turn.**
  - Swipe up past 70 px (js/app.js:990, `dy < -70`). A shorter flick snaps back with no message.
  - Keyboard: js/app.js:2426.
  - Accessibility gap: the hero cards (#heroCards) have no aria name.
- **What T03-W's "Fold button" was.** It is the advance-action row shown while others act. At js/app.js:695 the button is labelled "Fold" when he owes chips (`data-pre="checkfold"`). Per js/app.js:1101-1116 that armed fold is stored `auto`/`assisted` (B-008), so those folds never count toward leaks. That bears on T03-W's open question about whether its 10 hands moved the leak numbers.
- **Fix direction.** Swipe-to-fold stays (CLAUDE.md), so "add a Fold button" is a DECISION item. The new, fixable parts:
  - a "swipe farther" cue when the flick stops between about 30 and 70 px;
  - an aria-label or role on #heroCards.

## V4 · T08-D2 F-3 · bet-size % label uses the wrong pot: CONFIRMED
- **The bug.** js/club-lessons-ui.js:322-327 `neutralPrompt`: `before = sp.pot - sp.toCall; f = toCall/before`. `sp.pot` already includes callers who acted after the bettor, so their chips inflate the denominator. The prompt is rendered at js/club-lessons-ui.js:223.
- **Counted in the data.** In data/postflop-club-drills.json, 17 of the 130 facing-bet items have one bet followed by callers before hero.
  - Example: index 196 (seed 9108438, flop) reads "SB bet 6 BB, UTG+1 called", pot 22, toCall 6. The label says "A small bet: 38%"; the true size is 6/10 = 60%, "A big bet".
  - T08-D2's flop item (8 into 40 with two callers) shows 25% where the truth is 50%.
- **Fix direction.** Size against the pot when the bet was made: `pot - toCall*(1 + callersAfter)`, read from `_spot.history`, or bake `sizePct` at build time (tools/build-club-drills.js). This covers raises too, since toCall ≠ bet once hero has chips in.

## V5 · T00-R F-T00R-2 · B-035 equity sentence: CONFIRMED as an incomplete fix (not a regression)
- **In scope.** backlog.md:77, B-035 decision (a): "hide the equity line when a table answer exists". Fix commit 347bcc0 (its message names "the replay step of a table-graded decision") changed only js/app.js. It hid the replay `Price x% · your equity y%` line (`!d.br`) and the chip tag.
- **Where the sentence comes from.** It is js/size-lesson.js:109: "Facing a bet: ... a call needs to win N% ...; against the hands they play like this you win about M%".
  - sizeLessonHTML renders only when `d.br` exists, so this sentence always sits beside a table answer: squarely what B-035(a) meant to hide.
  - It was added by B-022 (1982d27), which is older than 347bcc0. So the fix missed it rather than the bug coming back.
  - The two R1 fixes pull opposite ways: B-022 wants the price bullet when facing a bet, B-035 wants no equity beside a table answer.
- **80% vs 24% is two different quantities, but it still contradicts on screen.**
  - 24% is the price.
  - 80% is `rec.eq = sp.eqNum` (js/app.js:1642), from js/ranges.js:151 `estimate()`: equity vs Balanced preflop ranges crudely narrowed by js/ranges.js:101 `narrow()` (any aggressive action keeps strong hands plus a bluff share). On the river, equity is realized, so this is not an equity-vs-realization gap.
  - The Fold pick comes from the pool model's posterior on the bettor (rraise 0.9: river raises are near-nuts). These are two opponent models.
  - The wording "the hands they play like this" claims the 80% is the pool's number, which it isn't.
- **Fix direction.** When `d.br` exists, keep the price clause (B-022) and drop the "you win about M%" clause. Or compute it against the pool posterior and label it "vs this table".

## V6 · T09-E2 F-1, T11-D2 F-1/F-2, T12-E2 F-6 · light-call leak is one-sided: CONFIRMED
- **Which spots are chances.** js/club-post-leaks.js:129: a light-call chance is a flop or turn spot, facing a bet, with the table pick = fold. Earlier rules take first claim: line 123 (river), line 125 (maniac bettor with a pair and pick call/raise) and line 127 (not facing).
- **Why always-fold scores 100%.** isMistake (lines 104-109) grades the chosen option vs the pick. Folding when the pick is fold is always BEST, so blanket folding scores 100% and closes the leak (js/club-post.js:104-114 recordDecision, then judge).
- **The equity backup is one-sided too.** The B-058 backup eqLightCall (lines 148-155) only admits spots with eq < need − 0.05, so a fold there is also always right. It is kept out of the close.
- **Where a wrong fold is booked.** Facing a flop/turn bet with pick call or raise, he folds:
  - Maniac bettor (posterior ≥ 0.5) and a pair: **club-post-call-maniac** (line 125).
  - Air (handClassOf lines 71-95) with a station in the hand and pick call: **club-post-no-bluff-station** (line 131). This rule has no `facing` guard, so an over-fold is filed as "you bluff a station". That is a misfile.
  - Three or more players, one pair (medium or strong), and pick call: **club-post-pot-control** (lines 135-137), with the words "you bet or raise one pair too big". This is T11-D2 F-2 and T12-E2's multiway rows.
  - Everything else books **no leak (null)**:
    - heads-up vs a non-maniac with pick call or raise (T09-E2's hands 469/477, T12-E2's −1.2 BB HU fold);
    - any monster (two pair or better);
    - multiway with pick raise;
    - multiway air with no station.
- **The drills inherit it.** tools/build-club-drills.js:15/95/122 tags items with the same leakOfPost. In data/postflop-club-drills.json there are 34 light-call items and 0 with a pick other than fold (T09-E2 F-10, T11-D2 F-1).
- **Fix direction.** Make the spot type two-sided. Every flop/turn facing-bet spot that isn't maniac/river-claimed becomes a "price vs hand" chance whatever the pick, so a fold when the pick is call/raise is a miss. Or add a paired "folds flop/turn bets too much" leak that must stay clean for light-call to close. Then:
  - guard line 131 with `!facing`;
  - make pot-control's words action-aware (the B-007 acts);
  - rebuild the drills with mixed answers.
