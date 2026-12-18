# Branch: The table decides

# next

## I-079 · The table decides
**Answer Ticket** (next)
Pitch: Tap the answer line and see its ticket: pool model version, solve date, how close to perfect, rake used, and what was not played out.
The moment: A GTO Wizard subscriber taps "Bet 75%" on the reveal and gets a small mono-spaced card: "vs this table · pool v8 · solved 2026-12-14 · 0.28% of pot off perfect · 5% rake, cap 6 BB · river not played out". Nothing is hidden and nothing is jargon. He screenshots it to prove the number to his study group.
Grows from: Coach reveal's trust gate and "not trusted here yet" label, flop library stamps (SOLVE-SPEC rake stamp), accuracy-shown row of COMPARISON.md (ROADMAP A: answers that show their own stamp)
Borrowed from: Bloomberg Terminal: every number sits next to its source and time; PioSolver's printed accuracy % of pot.
First slice: A tap-to-open line under the answer on the library-served flop answers only, reading the stamp already stored in the file.

## I-081 · The table decides
**Flip Line** (next)
Pitch: Under a "depends on the table" answer, one plain sentence names the exact table habit at which the answer changes.
The moment: Levi folds the bluff-catch and sees: "Switches to a call if this table bluffs the river more than 1 time in 4." Then at the table, a bot he has watched is known to bluff more than that, and he knows exactly which fact decides. Before this he only saw "watch for: players who call more".
Grows from: Ladder amber line "Watch for: if players here call more than most..." (v125), node-lock Lab per-street lock, rival cards' tendencies (Cal station, Bea maniac) (ROADMAP A: fragile spots carrying a number, not a hint)
Borrowed from: Pinnacle: no-vig break-even price, the number at which a bet stops being worth it; here the break-even is a pool habit.
First slice: For 10 Ladder fragile spots, sweep the one pool knob in the node lock and store the crossing point; replace the watch-for sentence with the stored number.

## I-082 · The table decides
**Leak, Split By Table** (next)
Pitch: "Why you're losing" splits each leak's BB cost into the part that costs you at any table and the part that only costs you at this loose pool.
The moment: He sees "Calling flop and turn bets with nothing: 127.6 BB per 100. 61 of it costs you at any table. 66 only because this pool bets light." He now knows which half is a hole in his game and which half is a read he may adjust. A tougher table would erase only the second half.
Grows from: "Why you're losing" top-leak card, the paired-sim leak pricing, Table (vs this table) and Balanced records kept apart (ROADMAP A: leaks priced with separate sturdy/pool-only parts)
Borrowed from: Pinnacle CLV: separates the part of a result that is skill (beating the close) from the part that is variance; same split, here skill-at-any-table versus pool luck.
First slice: For the single top leak, price its spots twice, once with the vs-this-table EV and once with the Balanced EV, and print both numbers on the card.

## I-088 · The table decides · reached independently by 2 people
**The Thursday Card** (next)
Pitch: Before a session, the warm-up shows a past-performance line for each regular likely at the table, in the style of a racing form.
The moment: Levi opens the warm-up on Wednesday night and sees a printed-looking card: "Carl, nit. Last 6: F F F R F F. Folded to your last 3 bets. Trip: folds the river." Cal's line reads "C C C C F C". He has not played a hand and he already knows who is across from him.
Grows from: the 40-name returning-regular roster with types and per-player history (js/roster.js, pc-roster-v1) and the pre-session Warm-up that fills in the table he is about to play (ROADMAP C: steering him, and A: the vs-this-table answer he can trust). Second person is simulated (rival characters drawn from the roster); each line is computed from the bot's own stored play, so no faked number.
Borrowed from: Daily Racing Form: the past-performance line, a dense row of recent finishes and a trip note read before the race, never during
First slice: One row per roster name on the warm-up screen with last six actions facing a bet and one trip note from stored history.

## I-111 · The table decides
**Kim's one line, this week** (next)
Pitch: Keep the soul of "what a thinking player would take from you" without the Lab run. For one spot, 3-way flop facing a bet, use his own fold rate from the ledger and price a pure air bet against him by plain arithmetic: what a bettor wins per try by firing with nothing. Show it next to the same number against Balanced folding.
The moment: Under Kim's card on the table: "Against the way you play 3-way flops, my half-pot bluffs with nothing make +1.4 BB each try. Against Balanced they make 0." Levi doesn't need the math; he needs the plus sign next to her name. Two weeks of drills later the line reads +0.3.
Grows from: The ledger policy tallies (T.pol fold count) and bots.js lifeStats (I-035), the per-leak drill pages (ROADMAP E: a first measured "what a best response takes from him" number, one spot wide; ROADMAP C: a leak that has a price on a face)
Borrowed from: SHRINK I-035
First slice: One function: bluffEV = pot × fold% − bet × (1 − fold%) for half-pot, using his fold% in 3-way flop facing a bet with a minimum sample of 30, printed as one line on Kim's card with "vs this table" labeling and the Balanced figure beside it.

# stretch

## I-032 · The table decides
**The table-proof rulebook** (stretch)
Pitch: The 55% of loose-multiway spots whose answer held up under all 24 versions of the table model become a short book of rules that hold at any loose table. The rest are filed as "reads": spots where the right play depends on who is at the table.
The moment: A new player opens "Rules" and the first page reads "3-way flop, you missed, two callers behind: check. This held at every table we tried." He can trust it without understanding the solver. Next to it, the "Reads" tab says that on river calls the answer flips mostly when the players call less than we think. That gives him one thing to watch at the table instead of ten.
Grows from: research/optimal/experiments/e013-model-risk/summary.json and results.jsonl: 114 Ladder spots, spots_never_flip_joint_pct 55.3, by_spot_type (flop 3-way 64% never flip one at a time), and "drivers", which ranks the table traits that flip answers ("stick x0.7" is the biggest at 1.76 BB). Today it only drives the "depends on the table" mark on 40 spots. The sturdy side is never shown as a teaching asset. (ROADMAP A: share of taught answers that are table-proof)
Borrowed from: own
First slice: Generate the Rules page from the spots that never flip in summary.json, one plain sentence each from the Ladder spot's existing NEXT TIME line, grouped by flop 3-way, flop 4-way and river 2-way.

## I-051 · The table decides
**The Winner's Card** (stretch)
Pitch: The player who took the pot gets a showdown card added to a running book on that player, shown the next time he sits with that name.
The moment: BTN showed Kx and won with Three Kings. Next orbit, his name has a small book icon: "Cal: seen at showdown 3 times, all with a king. Called 4 BB with Kx." The lost pot becomes the first page of someone's file, and the next time that player bets, he reads it.
Grows from: The 40-name returning-regular roster with per-player history (js/roster.js, pc-roster-v1) and rival cards on Table Road (ROADMAP C: steering him up the stages by knowing the pool)
Borrowed from: own
First slice: Store each showdown card against the roster name; add one line to the player's hover/tap card listing what he showed and how he played it.

## I-077 · The table decides
**Survival Bar** (stretch)
Pitch: Next to every "vs this table" answer, a thin bar shows how loose or tight the pool could be and still keep this answer best.
The moment: A reg reviewing a bluff-catch sees the bar half green. A marker says "you are here, Cal-heavy table" and the green stops where callers drop under 3 in 10. He sees the answer is right for this table and wrong for a nit table, and he sees where the line sits, in one glance, like an eval bar.
Grows from: "Depends on the table" amber marks on 40 Ladder spots (v125), E013 sturdy/fragile, the node-lock Lab, the Coach reveal's Balanced vs vs-this-table pair (ROADMAP A: share of answers that carry a trust range)
Borrowed from: Stockfish/Lichess eval bar: one horizontal shape carries the whole judgment; here the axis is the pool, not the position.
First slice: Overnight, re-solve the 60 ClubWPT flop-library lines at five pool looseness settings; store the answer at each; draw the bar for the flop answers only.

## I-078 · The table decides · reached independently by 2 people
**The Closing Model** (stretch)
Pitch: Every graded decision is re-priced when the pool model improves, and the app shows whether your old decisions still beat the new truth.
The moment: A month in, the profile-card count passes 100 and the pool model is re-fit. A reg opens Progress and sees "14 decisions re-priced. You called +1.2 BB on average against the old table; the new table says +1.9. Your reads beat the closing model." Or the reverse, honestly: "The old model flattered this fold." He now trusts the app because it grades itself too.
Grows from: Progress screen's "graded against the table answer that was ready before you acted", ClubWPT profile-card intake (51+ cards toward 200), pool model v8 bands, stored graded decisions (ROADMAP B: rating that does not move when the model is rebuilt)
Borrowed from: Pinnacle closing-line value: the later, better price is the honest judge of an earlier decision; you beat the close or you did not.
First slice: When the pool file is next rebuilt, re-grade the last 200 stored postflop decisions against the new file offline and print the average move in BB next to the old one on Progress. Records stay untouched; it's a second column.

## I-080 · The table decides
**Where The Table Decides** (stretch)
Pitch: A single colored map of every flop in the ClubWPT library showing which boards give the same answer at any table and which boards flip with the pool.
The moment: A reg who paid for aggregate reports opens the map and sees 1,100 flops in a grid: deep blue is "survives any table", amber is "depends on the table". He taps the amber cluster (low paired boards) and gets a drill set of just those. He thinks: nobody else shows me this because nobody else has a pool model.
Grows from: ClubWPT flop library v2 (3,915 flops, 60 lines), Spot library screen (9-09 Library), amber Depends-on-the-table marks, drills from the flop library (ROADMAP D: share of library flops with a stated sturdiness)
Borrowed from: GTO Wizard aggregate reports: one grid colored by strategy across all flops; here the color is sturdiness instead of action.
First slice: Take the Survival Bar's five-setting solves for 100 flops of one line and render a 10x10 sturdy/fragile grid inside Library.

## I-102 · The table decides
**Exploit-vs-Balanced difference per step** (stretch)
Pitch: Every reviewed step shows how far the vs-this-table answer sits from the Balanced one, in BB, so he sees where the table pays him to deviate.
The moment: On a river call against a station the replay row reads "the table pays 3.1 BB more for folding here than balance does".
Grows from: the two answers on every reveal, estverdict/closetier (tester-swarm B-079) (ROADMAP A: answer kinds he can tell apart)
Borrowed from: own
First slice: one extra column on replay rows where both answers exist.

## I-104 · The table decides
**Opponent postflop tendencies on the seat** (stretch)
Pitch: Tapping a seat shows how that player type plays after the flop and names the villain type the grade assumed.
The moment: He taps the station's face and reads "calls flop bets 70%, rarely raises; your grade assumed a station".
Grows from: seat profiles and the Opponents tab (tester-swarm B-087) (ROADMAP A: answers he can trust)
Borrowed from: own
First slice: three postflop numbers on the seat sheet from the pool model.

## I-106 · The table decides
**Provenance tag on every answer** (stretch)
Pitch: One tag on every answer and number says where it came from (solve converged, solve early, table model, rule of thumb), tap for the source.
The moment: He sees "table model" under a river fold and taps to read which pool numbers it rests on.
Grows from: trust gate and estimate labels (tester-swarm B-260) (ROADMAP A: answers he can trust)
Borrowed from: own
First slice: a tag on the reveal's answer line with four values.

## I-113 · The table decides
**Rules that go stale** (stretch)
Pitch: Each simple rule stores the range of tables it holds true for. The truth rate is measured at five pool settings, not one. When his measured table drifts out of that range, the rule card fades on its own and asks to be learned again.
The moment: Levi has trusted "More players: bluff less, true in 94 of 100 here" for two months. One week his table reads change: fewer stations, more folders. He opens Home and that rule card has gone grey. It says, "Your table got tighter. This rule is now true in 68 of 100. Here are the 3 spots where it stopped working." He never thought a rule could expire. Now he knows rules belong to tables.
Grows from: I-100's truth rate per rule and I-077's re-solve at five looseness settings, joined into one stored range per rule. "vs this table" stays its own record, and only the card's look changes, never a grade (ROADMAP A: share of shown rules that carry a measured truth range, not one number)
Borrowed from: CROSS I-100 + I-077
First slice: For rung 13 only, compute the truth rate on the 60 flop-library lines at the five overnight looseness settings and store the five numbers. Show "true from loose to medium tables" under the rule. Grey the card when the pool model's looseness falls outside that range.

## I-118 · The table decides
**The tighten reel** (stretch)
Pitch: After the morning reel plays, one slider tightens the pool. Clips whose right answer would flip at a tighter table turn amber, so he sees which of last night's plays were right only because his table was loose.
The moment: The reel ends on five clips facing a flop bet. He drags the slider from "Tonight's table" to "Nit table". Two clips go amber. The call with eights that was green is now a fold. "These 2 were right because your table pays off. At a tight table they lose 3.1 BB." He learns that winning here and playing well are not the same thing, and he learns it from his own hands.
Grows from: I-061's morning cut-up reel and I-077's answers stored at five looseness settings, for flop-library lines only. Grades and stored numbers never change: the slider only shows the other tables' answers, labelled "vs a tighter table", and never mixes them with Balanced (ROADMAP A: share of his reviewed answers shown with how far they hold across tables)
Borrowed from: CROSS I-061 + I-077
First slice: For reel clips that match one of the 60 overnight five-setting flop lines, add a five-stop slider. Each clip goes amber at the stops where the stored answer differs from tonight's.

# leap

## I-011 · The table decides
**Custom spot sandbox** (leap)
Pitch: He builds his own range-versus-range spot, and the overnight solver grades his plan against it by morning.
The moment: He sets up a spot from his own hunch and wakes up to the solver's verdict on it.
Grows from: The overnight solver, drills, Ladder.
Borrowed from: GTO Wizard
First slice: Choose one flop from a fixed list and get a solver grade on one bet line, overnight.

## I-012 · The table decides
**Monthly value ledger against the subscription** (leap)
Pitch: A monthly ledger shows leaks closed, rating change and estimated dollars saved, set beside a $200/month solver bill.
The moment: At month end he sees the app paid for itself, in his own numbers, instead of in marketing.
Grows from: Table Rating history, leak tracking, drill results.
Borrowed from: Mint
First slice: One ledger line per month: leaks closed and rating change, with no dollar estimate yet.

## I-035 · The table decides
**What Kim would take from you** (leap)
Pitch: The app builds a bot from his own measured habits and uses the Lab's best-response engine to show how many BB a thinking player would win from him per 100 hands, and how. Stage 5 then becomes a fight against his own reflection.
The moment: Levi reaches stage 4 and Kim's card no longer says "Studies every day". It says "Against the way you play, I'd make 14 BB per 100. I'd bet small into you on 3-way flops, because you fold 61% there." He fixes it. A month later Kim's number against him is 6, and that number is now his ceiling score.
Grows from: The shape.js numbers (aggression, went to showdown, won at showdown, the sizing habit) and the per-leak policy tallies in ledger.js (T.pol fold/call/bet) describe how he plays. bots.js lifeStats and js/lab-core.js node lock + bestResponseGain() already compute how much a player gains by exploiting a locked strategy. Lock him, solve for Kim. (ROADMAP E: the stage 4-5 ceiling, BB/100 a best response takes from him)
Borrowed from: own
First slice: For one spot type (3-way flop facing a bet), lock the hero's fold/call/raise frequencies to his ledger policy tallies in the Lab, run best response, and print the BB the bettor gains against him versus against the Balanced answer.

## I-083 · The table decides
**The ClubWPT Census** (leap)
Pitch: A public, dated page that says how the ClubWPT Gold pool plays this month, built only from the profile cards players choose to share, with its own forecast tracked against the next batch.
The moment: A regular on a ClubWPT forum posts "Poker Coach says Gold is 4 points looser than last month, bet more thin value" and 30 people click through. They find numbers, sample size, the date, and last month's forecast marked right or wrong. Some upload their own profile screenshots to move the number. The tool they pay $200 a month for cannot give them this, because it never looked at this pool.
Grows from: ClubWPT profile-card intake (51+ cards, 40-name roster), pool bands in research/micro-pool-2026-12-09.md, Bots built from real cards (ROADMAP A: pool model sourced share and age)
Borrowed from: Pinnacle's published closing line: a public market price that others judge themselves against, and a record that must be right to be believed.
First slice: One static page generated from the existing cards: sample size, six pool numbers with ranges, and the date of the next refresh; no uploads yet.

## I-084 · The table decides
**Dispute The Engine** (leap)
Pitch: A reg who disagrees with an answer taps "I disagree" and the PC runs a paired simulation overnight, then reports in the morning who won and by how many BB.
The moment: Levi's friend, a 3NL grinder who thinks the app is too passive on a wet flop, taps Dispute on the reveal. At 7 a.m. a card says "16,000 paired hands: your line +0.4 BB, the app's line +1.3 BB, 95% range 0.6 to 2.0. The app stood." Or "The app lost: its answer is down-graded and marked for a re-solve." The tool that can be wrong in public is the one he stays with.
Grows from: gauge v8 paired simulation (+25.3 BB/100 [11.1, 39.5]), Lab custom solve, trust gate and claims C1-C8 (ROADMAP A: claims checked per month, count that stood)
Borrowed from: Stockfish/Lichess analysis board: "deeper analysis" re-runs the engine on request instead of trusting the first number; Pinnacle: the closing line settles an argument.
First slice: A "Dispute" button that writes the spot and the two lines into a queue file; the nightly job runs one paired sim per entry and posts the result as a Since-last-time card.

## I-107 · The table decides
**Sit in Kim's chair** (leap)
Pitch: At each form's Stage 5 reading, Levi switches seats. He becomes the bettor on the same fixed form, and the player behind him is his own past self, locked to his ledger habits for that spot. The reading is no longer what to do. It is how to beat the player he used to be, and the grade is how close his attack gets to the engine's best response against that ghost.
The moment: Form 3 again: 8♥K♠4♠, three-way. This time Levi holds the bet and the caller wears last month's avatar. "Last-month Levi folds 61% here." He bets small with air three times and the reveal says: "You took 2.9 BB per try off your old self. Best possible: 3.4." Then the same form deals him back into his own seat, and folding 61% now feels like a hole he knows how to use.
Grows from: The forms that get re-read at each stage (I-093), the ledger policy tallies (T.pol) and the Lab's node lock plus bestResponseGain() (I-035), the Stage 4–5 rows in ROADMAP section 1 (ROADMAP E: BB/100 a best response takes from him, shown per form; ROADMAP C: Stage 5 exam as a reading of an old form)
Borrowed from: CROSS I-093 + I-035
First slice: On Form 1 only, lock the caller seat to his ledger fold/call/raise tallies for 3-way flop facing a bet, let him play the bettor for five tries, and grade each try in BB against the Lab's best response to that lock. The bettor seat is graded on its own track ("vs your old self") so it never mixes into Balanced or vs-this-table.
