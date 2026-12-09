# Round 03 — Triage

Axis: the gap between Levi's vision (a low-IQ player climbs from losing → crushing a loose 8-handed ClubWPT table → one day beating pros; every element legible to him; his unspoken questions answered; concepts legible at the bottom with substance to the top; the simple version stays true; maybe stages/epochs) and the app at **d4221bb** (v52, port 8790). Log only: nothing was fixed or committed.

Runs: **15 findings files on disk** (the brief to this triage said 16): 11 live wave-1 runs (T01, T02, T03, T04, T08, T09, T10, T12, T13, T15, T15V) + 4 wave-2 read-through analysts (T11 Okafor learning science, T16 Bea plain language, T17 Ortiz concept depth, T18 Dmitri solver provenance). T15V is Duane's second run on the `veteran` profile. `work/` holds the same 15 R3 folders, so no 16th run exists to triage (unresolved: which run the brief counted). T05, T06, T07 and T14 did not run this round.
Raw findings: **212** (210 numbered + 2 unnumbered T15 ideas; T15V has no F-2).
After dedupe: **66 new items B-195…B-260** + **24 existing rows extended** (29 raw findings, each counted once, appended as "R3: …") + 8 cross-reference notes on rows whose gap became a new item (B-006, B-007, B-083, B-084, B-096, B-098, B-110, B-116; not counted) · **Dropped: 1**.
Buckets (new): **AUTO 33 · DECISION 32 · PARK 1**. Severity of new items: major 54, minor 11, idea 1, blocker 0.
Lead verifies used: V1 → B-196, V2 → B-197, V3 → B-199, V4 → B-195, V5 → B-248.
Order inside buckets: AUTO pins first (verified wrong output or a broken CLAUDE.md rule: B-195…B-199), then ROI = impact × runs (cap 5) ÷ effort; DECISION: the five that decide what the app is (B-228…B-232), then ROI.

Rules used
- One raw finding → one item (primary root cause). Where a finding touched two items, it is listed under the one whose fix would answer it.
- Wave-2 analysts (T11, T16, T17, T18) count as runs; their cross-run syntheses (e.g. T11-5, T11-8) are mapped to the root-cause item they argue for.
- T03 and T13 answered by scripted policies (T11's method note); their transfer outcomes are weighted lower in the themes but their screens are real.
- Status for every new AUTO: "open (log only, R3)"; DECISION: "open (R3)". Round cell carries `03 · vision dimension · stages`.

## Drops (1)
| Raw ID | Reason |
|---|---|
| T03-8 | Repeat of open B-104 (pinned Next bar covers the verdict); the tester said so and B-104 already lists drills |

Not dropped but flagged: T08-12 (the tester corrected her own "five columns" to four; the finding stands on the 32-blank grid), T15V-1 (repro and shot fields belong to other findings; the home-screen text is confirmed by T15V-3's shots), T04-6 (no shot; V3 confirmed from the log), T04-7 (seen on the screenshot, not a timing claim), T15-10 (no line on a J3o limp; not verified, may be an ungraded estimate).

## Theme map (9 themes)
| # | Theme | Items | Raw | Runs | Stages hurt |
|---|---|---|---|---|---|
| TH1 | One canned reason over opposite answers | 9 new + 1 ext | 28 | 12 | 0-3 |
| TH2 | Words and numbers that change meaning | 14 new + 5 ext | 41 | 11 | 0-3 |
| TH3 | Measurement that tracks fold rate, not skill | 5 new + 3 ext | 20 | 8 | 1-4 |
| TH4 | The app never changes as he climbs | 6 new + 4 ext | 27 | 10 | 0-5 |
| TH5 | Fish rules taught as laws, and rules that argue | 7 new + 2 ext | 27 | 8 | 1-5 |
| TH6 | No path past the fish | 5 new + 1 ext | 16 | 6 | 3-5 |
| TH7 | Labels claim more than the engine has | 10 new + 1 ext | 14 | 3 | 1-5 |
| TH8 | Base skills missing: hand strength, which hands, outs, position | 7 new + 3 ext | 28 | 11 | 0-3 |
| TH9 | The loudest moments are silent | 3 new + 4 ext | 10 | 4 | 0-3 |

### TH1 · One canned reason over opposite answers (12 runs, stages 0-3)
The vision says every grade answers "what did I do wrong, what do I do next time". The app picks its reason sentence from the kind of answer and the opponent label (poolbr.js:1097-1117), so "a calling station calls too much and rarely bluffs" sits over Fold, Bet and Call; 0 of 176 reveals name his hand class, right answers say only "That is the play", a miss names "the green option" instead of a move, "bet thinner" sits on pot-size bets, "Both answers agree" ignores size, and preflop grades are a bare "Fold 100%". Every tester who tried built a rule from the only cue named (the opponent) and watched it fail; six of nine player runs ended at "the coach is random".
Items: B-228 (reason), B-244 (next-time line), B-234 (Why order), B-245 (preflop reason), B-200 (bet thinner), B-204 (both agree), B-205 (gate note), B-207 (green option), B-208 (empty BEST); ext B-014.

### TH2 · Words and numbers that change meaning (11 runs, stages 0-3)
The vision says legible on the screen he is looking at, the first time. Sentences are short (Flesch-Kincaid 1.4-8.4), but the key words do two or three jobs: "range" (hands, error band, his guess), "close" (fine, not fine, finished), "lost" (real chips, practice, a per-100 rate), "medium" (bet and hand), "vs this table" (a model the Ladder says is "not your table"), twelve grade words, red for five things. BB figures are long-run averages that read as this hand's money ("calling 6.5 cost 17"). The Why gives three strength numbers pointing three ways.
Items: B-201, B-203, B-206, B-213, B-215, B-216, B-217, B-220, B-221, B-224, B-225, B-226, B-227, B-252; ext B-077, B-109, B-122, B-157, B-174.

### TH3 · Measurement that tracks fold rate, not skill (8 runs, stages 1-4)
The vision says answer "am I getting better?" and "how much is this costing me?". Every leak is defined by its right answer, so each set has one right action (Fold 87/87, Bet 48/48) and a no-look policy passes; the numbers that moved tracked fold rate or sample size (Progress 61/67/33/100/100%; 91% after a fold-everything close); two leaks show 82% and 0 of 19 for one habit; "28 of 40 chances" reads as distance to a close it won't give; there is no win rate and no money. The one control (the T15V baseline line) showed zero skill.
Items: B-195, B-209, B-229, B-230, B-246; ext B-097, B-102, B-132.

### TH4 · The app never changes as he climbs (10 runs, stages 0-5)
The vision's open idea is stages. Today the same home, warm-up promise, quiz, Ladder rung ("1 of 6 · 0 done") and table coach greet a day-1 player, a 187-hand veteran and a leak-closer; ten right drill answers or fourteen days of sets move nothing on home; a closed leak is a card swap with no tally; reviews redeal the exact hand; a fresh install hands a stage-0 player an Orbit "90% range" exercise after three hands and a day-1 Concepts wall of MDF and mixed strategies.
Items: B-219, B-231, B-233, B-240, B-241, B-248; ext B-105, B-136, B-137, B-190.

### TH5 · Fish rules taught as laws, and rules that argue (8 runs, stages 1-5)
The vision says the simple version stays true when deeper layers arrive. The rungs state exploits as laws ("they do not bluff"), never where they stop, and screens argue: rung 4 never bluff a station vs live Whys that bluff-raise stations; rung "size up" vs leak "bet small" vs lesson "40%"; rung 2 "raise top pair" vs a −15 BB checkpoint; maniac "call" vs "raise for value"; the pot-odds card's "pot" vs the drill's "pot"; home's #1 leak (thin value) vs the rung that calls it "not advice"; opponent types never defined.
Items: B-214, B-222, B-236, B-238, B-242, B-243, B-250; ext B-127, B-147.

### TH6 · No path past the fish (6 runs, stages 3-5)
The vision ends at beating pros. The Ladder tops out at "call maniacs" (two rungs marked unproven); there is no regular/thinking-player layer; the table model's villains never read his line; ClubWPT has no Balanced postflop record (and "no priced mistake" reads clean); the answer never deepens (one green action forever, Balanced in % and the table in BB); Concepts, board-read numbers and node lock exist but nothing links them; nothing says which answer to follow.
Items: B-210, B-237, B-249, B-253, B-254; ext B-087.

### TH7 · Labels claim more than the engine has (3 runs, stages 1-5)
CLAUDE.md requires every answer to say what kind it is. One voice and one colour carry a converged river solve, a 90-iteration depth-limited flop solve, a pot-odds rule of thumb and stale baked text: Balanced "Fold 100%" on a flush, "Call BEST" at −4.2 vs Fold 0, the club preflop leak graded against Balanced, "95% sure" bands that are dice noise, frequency grading, a one-size no-rake Balanced tree compared with a three-size raked table answer, flop values that assume he never bluffs later.
Items: B-197, B-198, B-199, B-211, B-223, B-255, B-256, B-258, B-259, B-260; ext B-091.

### TH8 · Base skills missing: hand strength, which hands, outs, position (11 runs, stages 0-3)
The vision's bottom rung is "legible at the bottom". The hand label calls two pair "a pair of sixes"; "medium" covers board-paired two pair; the top leak's rule needs a win % nobody at stage 1-2 could make (outs live only in the Orbit coach that never opens at ClubWPT); which hands to play, position and hand reading have no ClubWPT lesson; the Ladder starts at river folds; Concepts stop at heads-up math in a multiway game.
Items: B-196, B-218, B-232, B-235, B-239, B-247, B-251; ext B-115, B-135, B-145.

### TH9 · The loudest moments are silent (4 runs, stages 0-3)
The vision says answer "did I win, what did I do wrong" when it matters. A 1 BB call with 83s gets a red chip; an 88.5 BB or 100 BB call-down ends with "You lost" and no grade or recap; a 15.8 BB check mistake is replaced before he reads it; the chip stops opening on his turn; a win shows four numbers.
Items: B-202, B-212, B-257; ext B-107, B-158, B-167, B-170.

## Dedupe map (B-ID → raw findings)

| B-ID | Bucket | Sev | Raw IDs | #runs | Effort | Dim | Stages | Theme | Title |
|---|---|---|---|---|---|---|---|---|---|
| B-195 | AUTO | major | T03-5, T08-3, T15-1, T15V-3 (V4) | 4 | S | wrong-takeaway | 1-2 | TH3 | Two "call too much" leaks show opposite scores for one habit: Progress "You call bets with nothing ... Played right 82%" next to home "Mistake in 19 of 19" |
| B-196 | AUTO | major | T01-1, T01-2, T04-9 (V1) | 2 | S | wrong-takeaway | 0-3 | TH8 | The hand name under his cards ignores a board pair: two pair shows as "a pair of sixes" / "pocket twos", and "Ace high" when the board pair plays |
| B-197 | AUTO | major | T02-2, T18-7 (V2) | 2 | S | trust/measurement | 1-3 | TH7 | The baked drill file disagrees with itself: "Call BEST" at -4.2 BB while Fold is +0.0 (7 of 258 picks are not the best row), and 11 of 36 priced reason lines quote a different BB than their rows |
| B-198 | AUTO | major | T18-5 | 1 | S | trust/measurement | 1-3 | TH7 | At the ClubWPT table the #1 preflop "Why you're losing" habit is graded against Balanced ("hands the solver folds") while the chip graded the same click against the table |
| B-199 | AUTO | major | T04-6 (V3) | 1 | M | trust/measurement | 3-5 | TH7 | Balanced says "Fold 100%" with a jack-high flush facing a 16 BB river bet into 44.5 (the sheet's own bullets say win about 90%, need 26%) |
| B-200 | AUTO | major | T04-2, T10-3, T13-3 | 3 | S | wrong-takeaway | 2-3 | TH1 | "Bet thinner" is printed over pot-size picks, full houses and overpairs, and every reader takes it as "bet smaller" |
| B-201 | AUTO | major | T04-3, T10-8, T01-9 | 3 | S | legibility | 0-3 | TH2 | The Why gives three strength numbers that point different ways ("beats 94% of the hands you would play this way" / "win 57% against theirs" / "across all ... 49%"; 19% / 13% / 73% next to a +80 BB bet) |
| B-202 | AUTO | major | T01-3, T08-1, T15-6 | 3 | S | unspoken-question | 0-2 | TH9 | The red MISTAKE chip doesn't look tappable (an unexplained "?") and stops opening the Why on his own turn, so the mistake he is reading can't be explained |
| B-203 | AUTO | major | T03-6, T04-10, T15-12, T17-16, T16-2, T08-5, T08-8 | 6 | M | wrong-takeaway | 0-2 | TH2 | BB figures are long-run averages (later streets included, or practice) but read as this hand's money: "calling 6.5 cost 17 BB", "BEST" check at -4.9 BB, "Folding saves 25.8 BB", "Lost about 47.8 BB" in a drill, MISTAKE on a pot he won |
| B-204 | AUTO | major | T10-2, T18-3 | 2 | S | wrong-takeaway | 3-5 | TH1 | "Both answers agree here" when the table bets pot and Balanced jams (or table 15.5 vs Balanced 10), and the why-they-differ line is one of six canned causes, always the opponents |
| B-205 | AUTO | major | T04-11, T09-14 | 2 | S | unspoken-question | 3-5 | TH1 | The withheld-answer note says "our table model suggests betting the turn ... goes against what is known" while the line still shows "Bet 6.5", even when he faces a bet, and never says what to do instead |
| B-206 | AUTO | minor | T01-12, T01-14, T15-8, T15-9, T15V-7 | 3 | S | legibility | 0-1 | TH2 | Table notation a beginner can't read: "83s/52o" as his hand's only name, "BB" as both seat and money ("MISTAKE BB"), unlabelled "80%"/"107%" raise chips, "1 top-up" for a bust, T♠/low-card-first on the end card |
| B-207 | AUTO | major | T16-3 | 1 | S | unspoken-question | 0-2 | TH1 | After a miss the drill names a colour, not a move: "Against this table the green option is worth 17.0 BB more" |
| B-208 | AUTO | major | T11-4 | 1 | S | unspoken-question | 1-3 | TH1 | A right answer carries the least information: 111 of 111 BEST reveals say "That is the play" with no BB edge and nothing about his hand |
| B-209 | AUTO | major | T12-1 | 1 | S | wrong-takeaway | 1-3 | TH3 | "28 of 40 chances to a verdict" reads as 12 spots from closing; the real bar (80% over the latest 20) is hidden until 40, and one goal has four finish lines (10, 14, 20, 40) |
| B-210 | AUTO | major | T09-5 | 1 | S | trust/measurement | 4-5 | TH6 | At ClubWPT "Balanced: no priced mistake" reads as a clean record; there is no Balanced postflop grade there at all |
| B-211 | AUTO | major | T18-1 | 1 | S | trust/measurement | 3-5 | TH7 | The table "Balanced" flop line ("Call 98% · All-in 2%") is shown from a 90-144-iteration, depth-limited solve with no mark |
| B-212 | AUTO | major | T04-7 | 1 | S | unspoken-question | 2-3 | TH9 | A mid-hand grade is replaced by the next decision's line before he reads it: checking trips "MISTAKE ... costs 15.8 BB" is gone when the bot bets |
| B-213 | AUTO | major | T08-6 | 1 | S | legibility | 0-2 | TH2 | Drill cards are not labelled: five cards in two rows and no "board" / "your hand", so Q Q J over 9 J read as "queens and jacks" |
| B-214 | AUTO | major | T02-1, T02-12 | 1 | S | wrong-takeaway | 1-2 | TH5 | The pot-odds card's "pot" is before the bet; the drill and Ladder header's "pot" already includes it, so the card's formula gives 5-8 points too low on the app's own drills |
| B-215 | AUTO | major | T01-4 | 1 | S | legibility | 0-1 | TH2 | The chip's Balanced mix reads as chips or certainty: "Fold 100%", "Bet 84% · Bet 16%" (same word twice, no sizes), "Raise 58% · Check 42%" on a GOOD check |
| B-216 | AUTO | major | T16-4 | 1 | S | legibility | 1-3 | TH2 | "Close" means fine and not fine in one Why paragraph ("so either is fine" ... "graded close, not fine") and "finished" on home (LEAK CLOSED) |
| B-217 | AUTO | major | T16-1 | 1 | S | legibility | 0-2 | TH2 | "Range" means three things: a group of hands, a BB error band ("95% range ±0.85", "the ranges overlap") and his own low-high guess (Orbit), two of them in one panel |
| B-218 | AUTO | major | T10-9 | 1 | S | unspoken-question | 3 | TH8 | Multiway Whys never name which player is the bettor ("when a calling station bets like this" with two opponents) and size changes in 4-way pots come with no multiway reason |
| B-219 | AUTO | major | T11-9, T13-5 | 2 | M | trust/measurement | 2-3 | TH4 | Cross-day reviews redeal the exact missed hand (answered from memory) and never retire spots he got right: 7 day-0 hands back on day 2, the same KK spot on 3 visits |
| B-220 | AUTO | minor | T08-9, T15V-4 | 2 | S | legibility | 1-2 | TH2 | "Drill your top postflop leak: calling flop and turn bets too light" wraps to three lines in a two-line button; the third is cut off |
| B-221 | AUTO | minor | T12-12, T15V-9 | 2 | S | legibility | 0-2 | TH2 | Ladder rungs sell themselves in statistics: "+9.28 BB per spot vs this table (1091 spots in 400k simulated hands, 95% range ±0.85)" |
| B-222 | AUTO | minor | T17-15 | 1 | S | wrong-takeaway | 3 | TH5 | Maniac rung and hint say "Call, and let them keep betting"; the leak sentence for the same rung blames him for just calling ("raise for value") |
| B-223 | AUTO | minor | T18-12 | 1 | S | trust/measurement | 1-3 | TH7 | Multiway green picks labelled "vs this table (our model)" come from a pot-odds rule of thumb, not the table model |
| B-224 | AUTO | minor | T16-7 | 1 | S | legibility | 0-2 | TH2 | Red means five things on one Why: suit, MISTAKE, raise, minus, and "bets or raises" in the hand-strength bars, so the bars read as a page of errors |
| B-225 | AUTO | minor | T16-13 | 1 | S | unspoken-question | 0-1 | TH2 | "WHY YOU'RE LOSING" sits under "Last table: 5 hands · +2.0 BB" |
| B-226 | AUTO | minor | T16-10, T16-11, T16-12, T16-14 | 1 | S | legibility | 0-2 | TH2 | Words doing two jobs: "medium" sizes the bet and the hand on one drill screen, "cards" means flash cards and playing cards, "spot" is defined only in a 50-word sentence, "After this choice I assume you play on like this" reads as an order |
| B-227 | AUTO | minor | T01-15 | 1 | S | legibility | 0-1 | TH2 | Chip text cut mid-name: "SB · pocket fours, under" |
| B-228 | DECISION | major | T11-1, T04-1, T02-4, T02-9, T10-13, T11-7, T11-8, T04-16 | 4 | L | wrong-takeaway | 1-3 | TH1 | The reason line is chosen from the answer and the opponent label, never from what decided it, so one sentence ("calls too much and rarely bluffs") sits over Fold, Bet and Call and no reusable rule survives |
| B-229 | DECISION | major | T11-2, T03-3, T12-3, T11-11 | 3 | M | wrong-takeaway | 1-3 | TH3 | Every leak is defined by its right answer, so each practice set has one right action (light-call Fold 87 of 87, thin value Bet 48 of 48); a no-look policy passes, and the next leak flips the lesson with no bridge |
| B-230 | DECISION | major | T11-5, T11-12, T13-7 | 2 | M | trust/measurement | 1-4 | TH3 | No signal measures learning: the numbers that moved tracked fold rate or sample size, and the one with a control (the no-thought baseline) showed zero skill |
| B-231 | DECISION | major | T12-6, T12-10, T12-11, T12-13, T12-14, T12-15 | 1 | L | stage-fit | 0-5 | TH4 | Stages: the climb has no visible arc. A leak closing is a card swap with no tally or next step; warm-up, quiz, table coach and home tiles read the same on day 1, at hand 187 and after a close |
| B-232 | DECISION | major | T17-5, T17-6, T17-8, T17-14 | 1 | L | depth | 0-2 | TH8 | The ClubWPT path never teaches the floor: which hands to play at a loose 8-handed table, position, how to read his hands from the action, or tilt / stop-loss |
| B-233 | DECISION | major | T12-7, T09-13, T17-12, T08-12, T08-13, T15V-10 | 5 | S | stage-fit | 0-2 | TH4 | Concepts' first contact is a random 14-idea quick check (MDF, equity realization, "polarized" first), every "Don't remember" re-queued (14 → 28 cards), a 40-blank grid card and two equal doors |
| B-234 | DECISION | major | T08-2, T15-11, T04-15 | 3 | S | legibility | 1-3 | TH1 | The Why opens with "Your decision is graded and counted", BB rows with 95% bands and "overlap ... graded close, not fine" before any reason; the one line he needs is last or below the fold |
| B-235 | DECISION | major | T11-3, T17-7, T10-1, T15V-5, T15-13, T08-14 | 6 | M | unspoken-question | 1-3 | TH8 | His top leak's only rule ("fold when your hand can't win often enough for the price") can't be run below stage 3 (no outs or win-% method), and at stage 3 it breaks on draws vs stations with a false "You are ahead" reason |
| B-236 | DECISION | major | T17-9, T02-6, T02-15, T10-11, T09-12, T18-14 | 5 | M | legibility | 1-3 | TH5 | Opponent types are never defined (only "calling station", in a refresher that likely never serves), the read line lists every seat at "3 in 10" without marking the bettor, and rungs treat a 4-in-10 (or a given 0.8) read as fact |
| B-237 | DECISION | major | T04-4, T16-5 | 2 | S | unspoken-question | 1-4 | TH6 | Nothing says which answer to follow, Balanced or "vs this table", or that "this table" is a model and not his table (the Ladder alone says "The pool is a model, not your table") |
| B-238 | DECISION | major | T09-4, T04-5, T10-10, T15-4 | 4 | M | wrong-takeaway | 1-5 | TH5 | Bluffing calling stations: rung 4 says never, the Fold-equity card says fold equity is zero, while live Whys and drills pick bets and raises vs stations ("a calling station gives up often enough") under "calls too much and rarely bluffs" |
| B-239 | DECISION | major | T11-6, T17-2, T15-5 | 3 | M | wrong-takeaway | 0-3 | TH8 | Hand strength has three naming systems that disagree ("medium" covers two pair with the board pair, top pair is "medium" in one lesson and "worth a raise" in another), and no layer teaches that strength depends on the action and the number of players |
| B-240 | DECISION | major | T03-1, T13-2, T12-8, T13-8 | 3 | M | unspoken-question | 1-3 | TH4 | Practice never shows on home: 10 right drill folds over 3 days (and 14 days of sets) leave the leak card, Ladder and Concepts word for word the same, and the aim stays "call less" while his misses became "bet more" |
| B-241 | DECISION | major | T12-2, T10-7, T13-6 | 3 | M | stage-fit | 1-4 | TH4 | The Ladder is frozen at "rung 1 of 6 · 0 done" on day 1, at hand 187 and after closing a leak; no placement, no test-out, and a winning reg must pass five checkpoints to reach the maniac rung |
| B-242 | DECISION | major | T09-1, T17-3, T09-6, T02-10, T17-17 | 3 | M | depth | 2-5 | TH5 | Fish rules are stated as laws ("they do not bluff", "calling to keep them honest pays the whole bet") and never point at the theory that bounds them (MDF's "When it lies" arrives late, as recognition, in another room) |
| B-243 | DECISION | major | T09-9, T10-5, T12-4 | 3 | M | unspoken-question | 2-3 | TH5 | After the light-call leak closes, home's new #1 leak is thin value ("costs about 441 BB every 100 spots"), while the Ladder's thin-value rung says it "LOST money in the simulation: unproven, not advice" and is locked |
| B-244 | DECISION | major | T01-17, T15-IDEA1, T15V-8 | 3 | M | unspoken-question | 0-2 | TH1 | "What do I do next time?" is never answered in words: not under the chip, not in the replay of his own leak hand, not at hand end |
| B-245 | DECISION | major | T11-10, T15-3, T01-5, T15-10 | 3 | M | wrong-takeaway | 0-1 | TH1 | Preflop feedback is all outcome: "MISTAKE ... Fold 100%" with no reason, hand group or BB (134 of 134 lines), BEST on JTo/A9o next to MISTAKE on K5o, and some calls get no line at all |
| B-246 | DECISION | major | T10-6, T10-15, T15V-1, T15V-11 | 2 | M | unspoken-question | 1-4 | TH3 | "Am I winning, and how much in real money?" has no answer: no win rate per 100 hands with a "how sure" range, no buy-ins or dollars; the only per-100 figures are mistake-loss rates (932 per 100 next to a 760 total) |
| B-247 | DECISION | major | T09-3, T17-11, T09-15 | 2 | M | stage-fit | 0-3 | TH8 | The Ladder is sorted "best-paying first" by simulation BB, so a beginner starts on river folds, ClubWPT preflop is one rung, the 6-max Ladder opens on "Turn basics" with opening hands last, and the top rung is the least-proven one |
| B-248 | DECISION | major | T01-6 (V5) | 1 | S | stage-fit | 0 | TH4 | On a fresh install an "Orbit 1" review opens by itself at his first big-blind hand, covers Next and asks for a "90% range" on break-even math |
| B-249 | DECISION | major | T04-14, T17-10, T09-10, T18-8 | 4 | L | depth | 4-5 | TH6 | No path past the fish: the Ladder ends at "call maniacs", no rung covers regulars, the table model's villains never read his line (so "they call with worse" is true by construction), and node lock sits unreachable at the bottom of Lab |
| B-250 | DECISION | major | T17-1, T10-4, T10-14 | 2 | M | wrong-takeaway | 3 | TH5 | Value sizing vs stations is taught three opposite ways: rung "size up", leak line "bet small so worse hands call", lesson "about 40%", Concepts "merged → small", while the picks follow hand strength (strong big, thin small, scare card check) |
| B-251 | DECISION | major | T09-8, T17-4, T17-13 | 2 | M | depth | 2-5 | TH8 | Concepts stops at heads-up math: no multiway version of the four bet numbers, no position, texture or adjusting card, ranges after MDF, and no equity card though cards lean on "equity" and "range" |
| B-252 | DECISION | minor | T16-15, T16-9, T15V-6, T01-16, T01-8 | 3 | M | legibility | 0-2 | TH2 | About twelve answer words on two scales (Best, Good, Close, Size, Wrong size, Mistake, Rare, NOT QUITE, MISS, NOT GRADED, "estimate, rough", NOT THIS TABLE, "fine") |
| B-253 | DECISION | minor | T02-3, T02-11, T09-7, T09-11, T04-12, T04-17 | 3 | M | depth | 1-4 | TH6 | Concepts is an island: cards have no "use it at the table" step or worked example, formulas need inputs never given, no "next idea" door, and the Why's range/nut-advantage numbers never name their card |
| B-254 | DECISION | major | T18-15, T18-10 | 1 | M | depth | 3-5 | TH6 | The answer never gets deeper as he does: always one green action; Balanced shows only how often, the table only what it's worth, so the two can't be compared |
| B-255 | DECISION | major | T18-4 | 1 | M | wrong-takeaway | 1-5 | TH7 | Balanced grades by how often the solver takes an action, not by what it costs: a 0-BB equilibrium play is "Rare" or red, and the preflop leak list counts it |
| B-256 | DECISION | major | T18-6 | 1 | M | trust/measurement | 2-5 | TH7 | "95% sure" bands measure dice noise inside the bot model (±0.1 BB on a river), not whether the model of humans is right |
| B-257 | DECISION | major | T15-2, T15-IDEA2 | 1 | M | unspoken-question | 0-2 | TH9 | "You lost 100 BB" never says which choices cost it; the per-step costs vanish and don't add up |
| B-258 | DECISION | major | T18-2, T18-11, T18-17 | 1 | L | trust/measurement | 3-5 | TH7 | Balanced and "vs this table" don't play the same game (Balanced flop/turn tree has one 66% size and no rake; the table has 33/66/100% and 5% rake) and the gap is blamed on the opponents |
| B-259 | DECISION | major | T18-9 | 1 | L | wrong-takeaway | 3-5 | TH7 | Flop and turn table values assume he never bluffs later (and never check-raises), so draws, floats and semi-bluffs are priced as give-ups |
| B-260 | PARK | idea | T18-16 | 1 | M | trust/measurement | 3-5 | TH7 | One provenance tag on every answer and number ("solve · converged" / "solve · early" / "table model" / "rule of thumb"), tap for the source map |

**Extensions of existing rows**

| Row | Raw IDs | #runs | Theme | R3 note |
|---|---|---|---|---|
| B-014 | T02-5 | 1 | TH1 | R3: "Maniac" defined both ways by the same drills ("A maniac rarely bluffs" vs "bets and raises a lot, bluffs included"); she leaves with no model of the type (T02-5) |
| B-077 | T01-10 | 1 | TH2 | R3: first screen: nothing says whose turn it is or which seat is him; pre-action buttons look like acting buttons and queue a call (T01-10) |
| B-087 | T04-13 | 1 | TH6 | R3: the Opponents seat chip exists but shows the preflop range grid, not the postflop behaviour every Why sentence relies on (T04-13) |
| B-091 | T18-13 | 1 | TH7 | R3: Lab says "the same solver as live coaching" but runs fixed 600 (node lock 100) iterations with no convergence shown; its 3-way "Bet 79%" is a linear formula (lab.js:58) (T18-13) |
| B-097 | T12-5 | 1 | TH3 | R3: after the fold-everything close, Progress headlines 91% and 22.2 BB per 100 (was 61%, 566.3) next to a -58.2 BB table and a new 42% leak: reads "time to move up" (T12-5) |
| B-102 | T13-1 | 1 | TH3 | R3: a visit with no graded table spots showed "100%, 0.0 BB lost" minutes after a set that lost 73.9 BB; over 14 days the headline (61/67/33/100/100%) never matched the end screen's direction (T13-1) |
| B-105 | T03-9, T12-9 | 2 | TH4 | R3: unchanged for 4 days ("Last table: 40 hands" stays, hero always Start) (T03-9); day 1 the card says "Play a few hands" while the one button runs 13 drills first, delaying his first leak (T12-9) |
| B-107 | T01-13 | 1 | TH9 | R3: an 88.5 BB loss (three calls 7, 18.5, 62 BB) ends with no grade while a 1 BB call with 83s got a red chip (T01-13) |
| B-109 | T04-8, T15-7 | 2 | TH2 | R3: "WRONG SIZE ... costs 6.6 BB · overlaps the pick" on a 2/3-pot bet the Why called close (T04-8); red MISTAKE "overlaps the pick" 0.6 BB looks the same as 34 BB (T15-7) |
| B-115 | T01-11, T15-14 | 2 | TH8 | R3: 6-max fresh: "you play hands the solver folds. 1 time" after 38 and 88 BB call-downs (T01-11); "Under the gun +1 ... solver folds" with no hand list or what to do instead (T15-14); the engine half is B-198 |
| B-122 | T16-6 | 1 | TH2 | R3: the line reads as a disclaimer: three negatives ("no table answer", "Not a table grade", "no BB price") around "4 of 4", so it gets skipped (T16-6) |
| B-127 | T02-8, T09-2 | 2 | TH5 | R3: rung 2 text "top pair with a good kicker ... worth a raise" while its checkpoint grades that raise -15.2/-7.6/-6.7 BB; failed twice following the text (T02-8); rung 1's example and items are no-pair folds that fold vs anyone, so the exploit vs Balanced gap is never shown (T09-2) |
| B-132 | T03-4, T08-11 | 2 | TH3 | R3: Progress "94%, 32.2 per 100" one tap from launch "80%, 489.5 per 100" for the same leak (T03-4); one card: "Mistake in 15 of 28" beside "Played right 43%" and 932.5 per 100 vs -759.7 total (T08-11) |
| B-135 | T02-14 | 1 | TH8 | R3: wish: one line "you win ~X%, you need Y%" on every call-or-fold reveal so pot odds can be learned from drills (T02-14) |
| B-136 | T10-12 | 1 | TH4 | R3: the LEAK CLOSED card can't be tapped, has no "next", and is gone after one table visit (T10-12) |
| B-137 | T03-7 | 1 | TH4 | R3: 2-minute bursts get 3-4 of 13 items, the counter restarts at "item 1 of 13" each day, so a burst player never sees an end of the daily set (T03-7) |
| B-145 | T08-7, T13-4 | 2 | TH8 | R3: two pair with the pair on the board is "medium" in the fold reveal; teach-back "fold two pair to any bet" (T08-7, T13-4) |
| B-147 | T02-7 | 1 | TH5 | R3: rung 1 text never mentions straights or flushes, then deals a made straight on drill 8 (fold MISTAKE 65.6 BB, call MISTAKE 9.8) (T02-7) |
| B-157 | T16-8 | 1 | TH2 | R3: seven names for one daily set: Daily session, Today, Placement round, Warm-up, Start, set, Drills (T16-8) |
| B-158 | T08-4 | 1 | TH9 | R3: four numbers for one win ("You win 39.9", "You: +22.4", gold +39.9 chip, "Table +22.4"), none labelled net or gross (T08-4) |
| B-167 | T01-7 | 1 | TH9 | R3: Orbit list marks a won hand "mistake no BB price" next to green +1.5, with no way to see the mistake (T01-7) |
| B-170 | T08-10 | 1 | TH9 | R3: example hands show "-51.9 BB vs this table" and a bigger "-96.0" with no labels; read as a 96 BB leak (T08-10) |
| B-174 | T02-13 | 1 | TH2 | R3: Concepts practice miss shows the right working but not which answer she tapped (T02-13) |
| B-190 | T03-2 | 1 | TH4 | R3: yesterday's three misses come back, answered right, with the same "BEST That is the play" as any first try; nothing says "fixed" (T03-2) |
