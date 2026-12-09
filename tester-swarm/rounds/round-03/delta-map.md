# Round 03 — Delta map: Levi's vision vs the app (d4221bb, v52)

Planning document. For each clause of the vision (CLAUDE.md "Who it has to work for", 2026-12-08): where the app is today, the gap, the backlog items, and what each stage needed first vs what it got. Stages: 0 doesn't know the rules · 1 losing rec · 2 break-even · 3 beating the loose table · 4 crushing it / moving up · 5 aiming at pros. Sources: 15 runs (11 live, 4 read-through analysts), 212 findings; tables condensed from T16 (Bea), T17 (Ortiz), T11 (Okafor), T18 (Dmitri).

**One line:** the engine grades well and the numbers have real sources, but the teaching layer names the answer and the opponent, not what decided it. So at every stage testers built false rules, the progress numbers mostly track how often they fold, and the app looks the same at stage 0 and stage 4.

---

## 1. Legible to a low-IQ player, on the screen he's looking at
**Today.** Sentences are short (grade 1.4-8.4). Hands are named on the table, a Why opens from the grade chip, and drill reveals price misses in BB.
**Gap.** About 40 terms stand between him and his answers, and key words do two or three jobs: "range", "close", "lost", "medium", "spot", "cards", "vs this table". There are twelve grade words. Red means five things. BB figures are averages that read as this hand's money. The hand label calls two pair "a pair of sixes". Drill cards don't say which are his. "BB" is defined only in a screen-reader label.
**Items.** B-196, B-201, B-203, B-206, B-213, B-215, B-216, B-217, B-220, B-221, B-224, B-225, B-226, B-227, B-252; ext B-077, B-109, B-122, B-157, B-174.

Words that stopped readers most (T16's word list, top 12 of 35)
| Word | Problem | Plain replacement |
|---|---|---|
| BB | seat and money; defined nowhere visible | "big blind seat" / "N chips (1 chip = the big blind)" or money |
| spot / per spot | defined in one 50-word sentence | "one choice after the flop" |
| vs this table (our model of the pool) | Ladder says "not your table" | "against loose players like ours" |
| Balanced | defined only in Export | "the safe play that works against anyone" |
| range | hands, error band, his guess | hands only; "between X and Y"; "your low-high guess" |
| lost / costs | real chips, practice, per-100 rate | "you lost 3 chips" vs "gives away ~2 chips each time" |
| price / equity | formula only, no method | "you pay 1 to win 3, so win at least 1 in 4" / "your chance to win" |
| close | fine, not fine, finished | "small mistake (about 1 chip)" / leak "fixed" |
| station / big fish / maniac / casual | only station defined; maniac used both ways | one sentence each, tap to see |
| Fold 100% / Bet 84% · Bet 16% | percent of what, which bet | "Mistake. Fold here." / sizes named |
| medium (hand and bet) | same word, two cut-offs on one screen | "one pair" / "a half-pot bet" |
| thin value / bet thinner | reads "bet smaller" | "bet hands only a little ahead: loose players call with worse" |

## 2. Answers his real, unspoken questions
**Today.** "What should I do today?" has a good answer (Start), apart from its seven names. "Did I win?" is answered in words, with two or four numbers.
**Gap.** "What do I do next time?" is never one line. "Am I getting better?" gets three numbers that disagree. "How much is this costing me in money?" and "am I winning (win rate)?" have no answer. "Which answer do I follow?" has no answer. "Was that right?" needs a tap he doesn't know exists, and the chip stops opening on his turn.
**Items.** B-244, B-207, B-208, B-202, B-212, B-257, B-246, B-230, B-195, B-209, B-237, B-225, B-240; ext B-107, B-132, B-158, B-170.

Question coverage (T16, condensed)
| Question | Where it is answered | Answered for a 6th-grade reader? |
|---|---|---|
| Did I win this hand? | hand end "You win 7.2 BB" + "You: +4.2 BB" | partly (two numbers) |
| Did I win today / overall? | Play tile "−759.7 BB", "1 top-up"; "WHY YOU'RE LOSING" under a + table | partly |
| Was that right? | chip word (coach on), 12 grade words | partly |
| What did I do wrong? | "the green option is worth 17 BB more"; Why behind a tap | no: names a colour, not the move |
| What do I do next time? | nowhere as a line; nearest is "win often enough for the price" | **no** |
| What should I do today? | home "Warm-up … Start" | yes, under seven names |
| Am I getting better? | home 43→50%, Progress 61%, end screen "4.3 better" | no: they disagree |
| How much is this costing me in money? | "932.5 BB every 100 spots"; no dollars | **no** |
| Am I winning overall (win rate)? | nowhere | **no** |
| What do I have? | label under his cards | yes, except paired boards |
| Whose turn is it / which seat am I? | a lit circle only | no |
| Which answer do I follow? | nowhere | **no** |
| How far from fixing this? | "28 of 40 chances to a verdict" | partly (misleads) |
| Who is this player? | "most likely a calling station (about 4 in 10)" | no |

## 3. Every concept legible at the bottom, with substance to the top
**Today.** There is real depth: 14 Concepts cards with "When it lies" caveats, board-read and range-advantage numbers in the Why, an opponent range grid, a node lock in Lab, and two answers per spot.
**Gap.** The app has floors and some ceilings, but almost no stairs. The base skills are missing on the ClubWPT path: which hands to play, position, outs, hand classes, reading his hands from the action, tilt. Concepts is an island with no "use it at the table" step and no next door, and it covers heads-up math only. The deep material is never linked from the hand. The answer never gets deeper than one green action.
**Items.** B-232, B-235, B-239, B-247, B-251, B-253, B-254, B-233, B-218; ext B-115, B-135, B-145.

Concept depth (T17, condensed)
| Concept | Layers present (bottom → top) | Missing |
|---|---|---|
| Pot odds | hint → 6-max rung → card + "When it lies" | a method for "how often I win" on the ClubWPT path (outs); multi-street price |
| Equity | wording inside other cards; Orbit rules of thumb (6-max only) | a card; outs ×2/×4 where he can reach it |
| EV | card | link from every BB number to "average, not this hand" |
| Hand strength | rung labels; "medium" in Whys | one class list; strength depends on action and players |
| Hand reading / ranges | "what they could hold" → combo counting | "list his hands from what he did" as a drilled step |
| Bet sizing | rung "size up" / leak "bet small" / lesson "40%" / card "merged → small" | one layered rule |
| Position | 6-max rungs only | anything at ClubWPT |
| Starting hands | 6-max rungs 9-13 of 13; ClubWPT value 3-bets only | 8-max loose-table entry ranges |
| Opponent types | station rung; five names on reads | definitions, how to spot each, the default when unsure |
| MDF | card + caveat | link to the fold-river exploit; multiway |
| Multiway | two rungs ("someone usually has a piece") | numbers: bluffs need all to fold, defence is shared |
| Blockers, mixing, SPR, implied odds, fold equity | cards | use in any drill or Why |
| Tilt / session / bankroll | none | all layers |

## 4. The simple version stays true when the deeper layers arrive
**Today.** Each rule is true in its own room.
**Gap.** The rules are stated as laws ("they do not bluff", "calling to keep them honest pays again and again") and never say where they stop. Screens argue with each other (bluffing stations, value sizing, maniac call vs raise, rung 2 raise vs checkpoint, pot before vs after the bet, thin value as #1 leak vs "not advice"). The one-answer practice sets teach "fold when they bet", and the next leak fines that rule with no bridge. Of the 24 rules testers formed, 0 are fully true as stated, 19 came from the screen's own text or item set, and none was ever corrected with "true when X, false when Y".
**Items.** B-242, B-238, B-250, B-222, B-243, B-214, B-229, B-236, B-228; ext B-127, B-147.

Misconception catalogue (T11, condensed: the rules testers took away)
| Rule taken away | From | Testers | Truth |
|---|---|---|---|
| Station (any passive player) bets → fold | "rarely bluffs … medium hands are behind" (69/176 reveals) | 6 | half-true, stage-limited |
| Fold whenever someone bets | light-call sets Fold 87/87, BEST with no price | 4 | false |
| Fold when you can't win often enough for the price | home, habit line, LEAK CLOSED | stated by 7, run by 0 of 5 at stage 1-2 | true for direct odds only |
| "Bet thinner" = bet smaller | thin-value template over pot-size picks | 3 of 3 who met it | false |
| "Calls too much" tells you the action | one sentence over Fold, Bet and Call | 2 | not a rule |
| A maniac rarely bluffs | stale drill text | 3 | false |
| Two pair is "medium": fold it | medium template over board-paired two pair | 3 | half-true |
| My hand is a pair, not two pair | table label | 2 | false |
| Pair = bet it / no pair fold, any pair call | chips without a strength rule | 3 | half-true |
| Aces and jacks call, kings don't; raising is bad | preflop "Fold 100%" with no reason | 2 | false |
| The coach is random | opposite verdicts street to street, MISTAKE on won pots | 6 | false, and the costliest |
| I'm 91-100%: time to move up | Progress headline | 4 | false |
| Balanced folds flushes / "Both agree" means size doesn't matter | B-199 / B-204 | 3 | false |

## 5. Advances with him through stages (open idea)
**Today.** Nothing in the app is staged. The same home card, warm-up promise ("1 preflop spot and 12 postflop spots, about 5 min"), quiz, Ladder ("rung 1 of 6 · 0 done"), Concepts list and table coach appear at day 1, at hand 187 and after a leak closes. Practice never moves home. A fresh install opens a stage-3 Orbit calibration exercise after three hands.
**Gap.** There is no visible climb: no "leaks fixed N of 7", no real bar, no next unlock. Nothing is gated by stage, so stage-0 players meet Balanced mixes, MDF and "90% ranges", while stage-3 players get no sizing, maniac or multiway layer. There is no placement from his history.
**Items.** B-231 (the stage decision), B-241, B-240, B-233, B-248, B-219, B-254; ext B-105, B-136, B-137, B-190.

## 6. Crush the loose 8-handed table
**Today.** This is the app's strongest clause. Postflop exploits are priced against a stated pool model, the top leak is found and drilled, and a leak can close.
**Gap.** The measures track fold rate, not skill: a fold-everything close, one-answer sets, 82% vs 0 of 19 for one habit, no win rate. The exploit answer has known model bias: bluff picks vs stations (B-096 extended), flop values that assume he never bluffs later, and "95% sure" bands that are dice noise. Multiway, most of his pots, has the thinnest teaching: no bettor named, heads-up formulas, a rule-of-thumb pick labelled as the model. Preflop, his biggest volume, is taught by trial and error, and the club preflop leak is graded against the wrong engine.
**Items.** B-195, B-198, B-209, B-229, B-230, B-246, B-238, B-259, B-256, B-218, B-223, B-245, B-250, B-243; ext B-097, B-102.

## 7. Eventually beat pros
**Today.** Some engine pieces exist: a heads-up DCFR solver, a 3-way river solver (off at ClubWPT), node lock in Lab, range-advantage numbers, and "When it lies" cards.
**Gap.** There is no layer past the fish. The Ladder ends at "call maniacs", there is no regular or thinking-player rung, and the model's villains never read his line, so "they call with worse" is true by construction. There is no Balanced postflop record at ClubWPT. Balanced flop/turn lines come from an unconverged, one-size, no-rake tree, are compared with a three-size raked table answer, and are graded by frequency. There is no EV per action on Balanced and no range view of the exploit.
**Items.** B-249, B-210, B-211, B-254, B-255, B-258, B-199, B-197, B-260; ext B-087, B-091.

Provenance map (T18, condensed: what produces what he sees)
| Screen element | Engine behind it | Honest label? |
|---|---|---|
| "Balanced", heads-up river | live DCFR, 33/75%/all-in, no rake, converges to ~0.01% | yes |
| "Balanced", heads-up flop/turn | live DCFR, depth-limited, one 66% size, shown from 40-144 iterations | no mark (B-211) |
| "Balanced", 3+ players at ClubWPT | nothing (3-way river solver off) | "not solved" is honest; Stats "no priced mistake" is not (B-210) |
| Multiway green pick while "working"/"estimate" | pot-odds rule of thumb (ranges.js) | labelled "vs this table (our model)" (B-223) |
| "vs this table" rows | best response to the bots' own formula; flop/turn later play is a fixed no-bluff heuristic | "95% sure" = sampling noise only (B-256, B-259) |
| Balanced chip Best/Good/Rare/Mistake | action frequency, not BB | no (B-255) |
| "Both agree / This table calls too much …" | 6 canned sentences by bucket shift | no (B-204) |
| Reason line | template by pick type; drills carry 12-03 text | partly stale (B-197, B-228) |
| Club preflop leak "hands the solver folds" | 8-max Balanced frequency < 15% | wrong engine for the exploit table (B-198) |
| Ladder rung value | simulated rule | statistics, not a pitch (B-221) |
| Lab | same solver, fixed 600/100 iterations, no convergence; 3-way "Bet 79%" is a linear formula | ext B-091 |

---

## Stage ladder: what the testers needed first vs what the app served first
| Stage | Testers | Needed first | Served first | Items that close the gap |
|---|---|---|---|---|
| 0 doesn't know the rules | T01, T16 lens | whose turn and which seat is his; what his hand is with the board (two pair, board pair); why he won or lost; which starting hands to play; one plain "next time" line | bare "Fold 100%" chips, a red MISTAKE with no reason or visible tap, "beats 33% of your own range / bluff-catcher", an Orbit "90% range" exercise after hand 3, "WHY YOU'RE LOSING" on a winning table | B-196, B-202, B-244, B-215, B-248, B-206, B-245, B-232 |
| 1 losing rec | T02, T15, T15V, T12-A | which hands to play at a loose 8-max table; hand-strength classes; one runnable rule ("no pair + a big bet = fold"); BB in money; what a station and a maniac are | a pot-odds hint that needs a win % he can't make, a 14-card Concepts quiz led by MDF, Ladder rung 1 river folds, two answers (Balanced vs table), "maniac" both ways, ladder value in confidence intervals | B-235, B-239, B-232, B-247, B-233, B-236, B-246, B-237 |
| 2 break-even | T03, T08, T13 | short bursts that count; proof practice counted; "when does my pair continue?"; one leak, one number | 13-30 item sets "about 5 min", a launch card frozen for days, two near-identical "call too much" leaks with opposite arrows, exact-repeat reviews | B-240, B-195, B-219, B-229, B-230; ext B-137 |
| 3 beating the loose table | T04, T10, T12-C, T13 | why the same opponent means different actions (hand vs range); sizing by hand strength; the implied-odds exception; multiway; a real win rate with a range; the next leak bridged to the last | opponent-type sentences over opposite picks, "bet thinner", rungs 5-6 "LOST money, not advice", four loss rates, a 91-100% headline, a next leak that fines the habit just rewarded | B-228, B-250, B-235, B-218, B-246, B-243, B-229 |
| 4 crushing it / moving up | none (T10 nearest) | the next skill after fish exploits; placement from his history; a win rate that says if the edge is real | nothing: Ladder rung 1 of 6, 0 done, and the path ends at "call maniacs" | B-241, B-246, B-249, B-254 |
| 5 aiming at pros | T09, T18 | where each exploit stops (the MDF bridge); a Balanced postflop baseline; frequency and EV per action; reads-locked solving | fish rules stated as laws, no Balanced postflop record at ClubWPT, an unconverged one-size Balanced flop, node lock unlinked at 100 iterations | B-242, B-210, B-211, B-254, B-258, B-249 |

## The five decisions that shape the plan
1. **B-228** Rebuild the reason line from what decided the spot (hand class, win % vs price, the read). Pick a. This is the root of TH1 and of most false rules.
2. **B-229** Build contrast pairs instead of one-answer sets. Pick a. The current sets teach "fold when they bet" and the next leak punishes it.
3. **B-230** Learning measure: show a no-thought baseline beside every "better", and count improvement on unseen spots only. Pick a.
4. **B-231** Stages, light version: a climb strip on home plus stage-gated surfaces, with the stage set from play history. Pick a. This answers the open epoch question without building a second app.
5. **B-232 / B-247** Teach the floor first (which hands, position, reading hands, stop-loss) and order the Ladder by dependency, not by money. Pick a on both.
