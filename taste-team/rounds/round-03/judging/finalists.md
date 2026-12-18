# Finalists

## I-241 · The way back · reached independently by 2 people
**Runes Where You Fell** (next)
Pitch: The BB he gave away to mistakes in last night's practice session lies as one golden stain on the Table Road at the spot that cost the most, and the morning gives him one try to pick it back up by getting that kind of spot right.
The moment: 7:10 am, Levi opens the app after a bad Thursday. Between "You · 1093" and Cal on the road there is a small gold glow labelled "−14.6 BB · second pair, 3 players, big flop bet". He taps it, a fresh spot of that exact kind is dealt, he folds, and the glow flies up into the trophy with "14.6 BB picked up", the way runes rush into the counter when you touch your bloodstain.
Grows from: the per-decision ledger cost (js/ledger.js) summed per session, and the end-of-hand line "Mistake: flop call −1.6 BB avg" on the ClubWPT table; the stain is a face only, no grade or record changes, and a miss just leaves it in the leak where it already counts (ROADMAP F: next-morning return rate after a losing session, and C: top-leak BB per 100)
Borrowed from: Elden Ring, the golden rune stain left where you died that you get exactly one trip back to recover
First slice: On Home's first open after a session that ended with mistakes, show one stain for the costliest decision's spot type; one dealt spot of that type, right = the stain empties into the trophy with its BB figure, wrong = it fades without a word.

## I-243 · Proof it's sticking
**The Leak Wakes At Rest** (next)
Pitch: A leak he closed last night does not count as closed on his road until he answers one unhinted spot from it the next morning, after sleep.
The moment: Last night "You call flop and turn bets with no pair and no draw" hit 31 of 35 and the leak-closed moment played. This morning the leak card sits grey with "Closed. Wakes after one cold answer." He is dealt jack-high facing half pot with three players, no Hint button, folds, and the card lights gold with "Held overnight: 127.6 BB per 100 you no longer pay."
Grows from: the leak-closed moment and the "Closes at 31 of your latest 35 right" line on Why you're losing, with the morning spot drawn from the weekly check-up's no-hint format; the closed status and its BB stay exactly as graded, the morning only adds a "held" stamp (ROADMAP C: leaks that stay closed after a night, measured by the next-morning cold answer)
Borrowed from: Elden Ring, a Great Rune is won at a boss but stays dormant until you activate it with a Rune Arc at a Site of Grace
First slice: After any leak-closed moment, the next app open the following calendar day deals one unhinted spot from that leak; right adds a "Held overnight" stamp to the leak card.

## I-245 · While he slept
**Reads That Survive The Night** (stretch)
Pitch: The seat reads he locked in at the practice table last night are checked overnight against what those bots really are, priced in BB, and only the right ones stay pinned to those regulars when they sit down again in the morning.
The moment: Last night he used "Read the table" to call Sam a calling station and Cal a maniac. This morning the table is full again, same regulars, but over Sam's chair is a crossed-out tag: "You read station. He's a casual: that read cost you 3.2 BB on two river calls." Over Cal, his own "station" read is still pinned, now gold, "kept: +4.0 BB".
Grows from: the "Read the table" popup with "Lock in my read", the 40-name roster with per-player history (js/roster.js, pc-roster-v1) and each bot's true type from the ClubWPT profile cards; the PC prices each read overnight as the BB difference between his best response to his read and to the true type, a vs-this-table number only (ROADMAP C: read accuracy on the regulars, and BB per 100 his reads cost)
Borrowed from: Elden Ring, resting at a Site of Grace respawns every enemy but keeps your map markers and what you have learned of the world
First slice: Keep the locked reads per roster name; next open, compare each to that bot's true type and show right/wrong tags on the seats with the hands where the read mattered; right tags stay on the seat.

## I-247 · Proof it's sticking · reached independently by 3 people
**The Mimic Plays All Night** (leap)
Pitch: Every night the PC builds a copy of him from how he actually played in the app and runs it for 10,000 hands at the ClubWPT table, so each morning he sees what his own game wins, and what it would win with his one fix.
The moment: Morning after a bad night. "Your copy played 10,000 hands while you slept: −61 BB per 100." Under it, a second copy, the same in every way except it folds the flop calls the leak card told him to fold: "−19 BB per 100." He sees that one habit is worth 42 BB per 100, measured on his own game, and a week later the first number has moved because he did.
Grows from: the shape numbers (js/shape.js, "you play like the station") and the per-decision ledger as the copy's policy, the bots from 51+ ClubWPT profiles as the table, and the overnight PC solve runner (tools/solve9) for the hands; it is a vs-this-table estimate, labelled as one, never mixed into the rating (ROADMAP B: the Am I winning BB per 100 estimate, #9)
Borrowed from: Elden Ring, the Mimic Tear spirit ash, a copy of you in your own gear that fights on its own
First slice: Fit a crude preflop + flop policy from his ledger frequencies, run 10,000 hands overnight against the loose-table bots, and show the two numbers (as is, with one leak closed) on the morning card with their error range.

## I-248 · While he slept
**Sleep Is The Save** (leap)
Pitch: The night's rating changes show as a preview, and they are only written to his record in the morning, after the PC has checked every decision of the night with a deeper solve, so the morning number is the one he can trust.
The moment: Last night ended "+16 (saves tonight)". At 7 am the rating counts from 1078, stops at 1101, and a line reads "+23: two calls you made in fog were checked overnight and were right." On a bad night it might say "+9: one fold we called right was a small mistake at depth." Either way he knows the number he wakes to has been slept on by the solver.
Grows from: the Today set-end "+16 / 1078 → 1093" moment, the Glicko-2 Table Rating, the trust gate ("not trusted here yet") and the overnight-solve arrivals (tools/solve9); this changes when the record is written, so it is an A/B change, not a face change (ROADMAP A: share of rated decisions graded against a deep answer; B: rating band width)
Borrowed from: Stardew Valley, the game saves only when you go to sleep, and the day's totals are settled on the overnight screen
First slice: Mark each night's rating change "pending"; at 4 am re-grade only the night's decisions whose phone answer was below the trust line with the PC solve, commit, and show the before/after on the first morning open.

## I-250 · The one thing today
**Table Readiness, Weighted By The Pool** (stretch)
Pitch: A morning number, built overnight, of how many BB he'd give up per 100 decisions at a ClubWPT table tonight, with the spot types under it listed Oura-style by how much each one costs him times how often it comes up there.
The moment: Levi opens the app with his coffee and sees "Table readiness 68". Under it: "River call vs a quiet bettor · comes up about 1 pot in 9 · Pay attention", then "Multiway c-bet · Good", then "Thin value · Optimal". He taps the Pay attention row and gets three spots. Two are right, and the row turns to Good only after the set is graded, and the number moves to 71.
Grows from: the approved rating per spot type (I-029) and ledger.js per-leak tallies [chances, mistakes, BB], weighted by how often each leak type comes up at the 8-max pool table. That frequency is a one-off re-tally of the existing 80,000-hand bot simulation (tools/solve9/line-freq.js, seed 7) by club-post-leaks bookOf, the same sim that already ranks the solve lines in line-freq-v2.json. Nothing new is measured about him. A row changes only on graded first-sight answers, and the weighting points practice at the spot that costs him most at the real table. (ROADMAP C: expected BB lost per 100 decisions at his table, the C.3 transfer number)
Borrowed from: Oura readiness, a 0-100 score ready at wake-up with each contributor (HRV balance, recovery index, sleep balance) on its own bar marked Optimal / Good / Pay attention.
First slice: compute the number on open from the ledger's per-leak price times the stats.byLeak shares already in data/checkup-spots.json (a stand-in for the sim tally), and show it with three contributor rows on Home's first open of the day.

## I-251 · Luck or decisions
**Which Pot Hurt** (next)
Pitch: After the one-tap "how did last night go", a second tap picks which kind of pot hurt from eight plain pictures, and the morning shows what his own app record says he does in that pot.
The moment: He taps "Lost", then the picture "I called a river bet and got shown a better hand." The screen reads: "In the app you call here 61 times in 100. Against quiet players who bet the river, the right rate is about 33." Below that are three river spots from that family, and the morning's only gold comes from folding the ones that should be folded.
Grows from: the eight leak types in js/club-post-leaks.js (bookOf, the plain sentences in leak-words.js), each with its stored acts and actLoss in pc-club-post-v1, and the heads-up river claims C3/C4/C7 that now pass in trust-gate.js, so the "right rate" is one the engine believes. The tap itself earns nothing. The reward is only a right answer in the family he named. (ROADMAP C: chances served on the family that cost him at the real table)
Borrowed from: Oura tags. You tap "alcohol" or "late meal" in the morning, and the app later shows that tag beside the readiness it predicted. A one-tap self-report instead of logging.
First slice: eight picture buttons after the "lost" tap, mapped one-to-one to leak ids, each showing his stored action rate and the record's right rate, then a 3-spot drill from the existing leak drills.

## I-252 · Luck or decisions · reached independently by 3 people
**The Decision Graph** (stretch)
Pitch: A year grid where each day's square is coloured by how well he decided that day (BB given up per graded decision against his own median), never by how much he played, with his one-tap real-night results as small dots on the same days.
The moment: The morning after a losing night he taps "Lost" and a dot lands on yesterday's square, which is deep green. Months later the grid has 40 dots, and a line appears only once the noise guard clears: "Nights after a green week: 11 won, 6 lost. After a pale week: 4 won, 10 lost." That is the first time the app has shown him that deciding better in here shows up out there.
Grows from: ledger.js keeps per-day tallies forever (retired[scope][day] with n, m and bb, written when a hand leaves the 400-hand store) plus the stored hands by schedule.js dayOf. The colour needs no new measure. The only new input is the allowed one-tap night result. The "after green weeks" line goes through noise.js gainOk (Wilson, z = 2.8), so it can't claim luck. There's no streak, and an empty day is blank, not grey. (ROADMAP C.3: proving transfer, in-app decision quality against real-night results)
Borrowed from: the GitHub contribution graph: the 52x7 day grid, the hover tooltip with the count and date, and GitHub's 2016 removal of streak counters because people gamed them.
First slice: a 12-week grid on Progress from the ledger's per-day BB per graded decision, five shades against his median, a tooltip per day, and no dots yet.

## I-253 · While he slept · reached independently by 2 people
**Tell The Night Shift** (stretch)
Pitch: The pot type he taps as last night's hurt becomes the next solve night's plan, so the PC spends tonight on the spots that cost him at the real table and they arrive as tomorrow's set.
The moment: Tuesday morning he taps "Lost · my top pair lost a big pot with three players in." On Wednesday morning Home reads "Solved overnight: 140 three-way flops where top pair met three callers." The first one is dealt, he checks where Tuesday-him would have bet, and the reveal prices the check at +3.1 BB.
Grows from: tools/solve9/plan.json (the runners solve whatever lines and flops it lists, write-once) and morning.sh (accept, test, ship at 06:00). The tap picks the plan's lines by mapping the pot picture to leak types and then to lines8.js lines. Arrival builds on the approved Mail From the Solver. The reward is right answers on the new spots, never the solve count. (ROADMAP D: library coverage of the spots he actually loses in)
Borrowed from: own
First slice: the morning tap writes one family name to a file the PC's nightly plan.js reads to reorder its weighted-random job list. Nothing else changes in the runners.

## I-257 · The one thing today · reached independently by 2 people
**One Threat For Today** (next)
Pitch: After a rough night the first card on Home names exactly one threat for today (a spot type that will test him) and one countermeasure, and the day ends with a count of how many times he met it and got it right.
The moment: Levi taps "rough night" on Home. One card, no scroll: "Today's threat: a four-caller turn bet when you hold no pair. Your countermeasure: fold, unless you hold a pair or stronger." Tonight at the end of his Today set it reads "Met it 3 times. Handled it 3 times. +6.4 BB." and he feels the loss turn into a job he finished.
Grows from: the "Why you're losing" top-leak card (the costliest leak in BB) and the NEXT TIME / BUT IF rule on the Today reveal; the threat is the top leak, the countermeasure is its stored rule line (ROADMAP C: top-leak mistake rate and leak-closed count)
Borrowed from: Airline threat-and-error management crew brief (one named threat, one countermeasure, said before departure)
First slice: One Home card built from the top leak's existing rule text; at set end, count today's ledger rows of that leak type and their graded results.

## I-281 · A second person
**The Ruling** (next)
Pitch: The morning after, one person he picks sees his three biggest losing in-app hands with the result hidden and rules "cooler or punt" before the coach reveals which it was.
The moment: Levi opens Home at 7 AM after a bad night and taps "send three to Dan." Dan gets three hands: cards, board, the actions, no minus sign. He taps punt, cooler, punt. Levi's phone buzzes: Dan was right on two; the third hand lost 58.5 BB but the coach says the decision cost nothing, so it was a pure cooler, and Levi finally has the receipt that lets him stop replaying it.
Grows from: Hands list rows that show the result and "mistake -X BB vs this table" separately, plus the overnight-solved grades that arrive late (Mail From the Solver) (ROADMAP F: the "Hands/Report" feel and the sense of "am I winning" for the app's decision score)
Borrowed from: the group-text "who got coolered" thread; Twitch chat voting before the streamer acts
First slice: Home card after a losing session picks the 3 hands with biggest result-loss and a share link of a static page with cards and actions only; Dan taps a verdict, the page then shows the stored grade. No account, no real-hand entry.

## I-288 · A second person
**The Trainer's Form Sheet** (leap)
Pitch: A page for the person who teaches others, a dad or home-game host, reads like a Racing Form: each student's last six outings per spot family as a strip, with workouts and layoffs.
The moment: Mo opens the sheet Thursday afternoon before the game. Levi's line reads "river calls: -25, -9, -4, -1, 0, +2, bullet workout" and Dan's reads "layoff 11 days." Mo tells Dan to play the practice set before tonight; Dan does it on the couch, and Mo sees the layoff clear before the cards are dealt.
Grows from: Table Rating history, per-spot-type ratings (I-029), the Hands and Report lists (ROADMAP C: steering the person up the stages, and for whoever teaches him)
Borrowed from: Daily Racing Form past-performance lines and workout notes (bullet, breeze)
First slice: Read-only page built from a student's exported rating history and per-spot results, shown as strips of six; students opt in by sharing a link. Decisions only, no chips won.

## I-289 · The morning ritual · reached independently by 2 people
**The Loss Didn't Follow** (next)
Pitch: Every morning he plays the same eight kinds of postflop spot with fresh cards, taps how last night went, and over weeks the app shows whether a losing night still shows up in his decisions the next morning.
The moment: It's 7:10 the morning after a 2-buy-in loss, and Levi taps "Lost" and plays the eight spots: 3-way flop facing a bet, river against a station, and the rest, always in the same order. The closing card reads "After lost nights your eight cost 4.1 BB. After good nights, 4.0. The loss didn't follow you in." That sentence can only be earned by deciding as well on a bad morning as on a good one, and it comes on an unpredictable morning. Showing up with a stiff game earns nothing.
Grows from: the per-decision ledger cost (js/ledger.js) on a fixed-shape morning set, filed by the allowed one-tap "how did last night go" (ROADMAP B: BB lost per 100 decisions on the morning eight, split by last night's tap)
Borrowed from: Rajio taisō: the same broadcast sequence every morning, so any stiffness shows against moves that never change
First slice: Eight fixed spot shapes with fresh cards from the existing spot banks, one tap (Won / About even / Lost), and one line comparing his average cost after Lost mornings with all other mornings, shown once 5 of each exist.

## I-291 · The morning ritual
**The Pocket Problem** (stretch)
Pitch: At breakfast he sees one spot for fifteen seconds, then it disappears, and he answers it from memory in the warm-up before that night's session.
The moment: Levi looks at a 4-way turn with top pair over his coffee, the cards fade, and the screen says only "Carry it." At 8 p.m. the warm-up opens with a blank board and four buttons, and he has to remember the spot to answer. When he gets it right, the reveal adds one word, "Carried", to the normal grade. The reward goes to reading a whole spot well enough to hold it all day, the way a Go player carries a problem to the train.
Grows from: Warm-up ("What table are you sitting at?") and the Quiz 1/3/7/16-day spacing, with the breakfast spot taken from his costliest spot family in the ledger (ROADMAP C: right answers on spots answered hours after one look)
Borrowed from: Go tsumego before breakfast, read in the head without placing stones and carried through the day unsolved
First slice: One breakfast spot, a 15-second look, then the answer as the first item of that evening's warm-up, graded as usual, with a small "Carried" stamp when it's right.

## I-292 · The morning ritual
**Lose the Least** (next)
Pitch: Some morning problems say plainly that every play loses money, and the right answer is the one that loses least.
The moment: The morning after a losing night, Levi's first problem is headed "Every play here loses. Lose the least." He picks call, and the bar shows fold −0.0, call −1.4, raise −6.8, with "Right, the best this spot has" in green on a negative number. It's the first time the app has told him that a spot where all he could do was lose a little was still a good decision, and he earns it by finding the least-bad play.
Grows from: the EV per action already shown on the reveal ("Fold +0.0 BB / Call 4 BB +3.5 BB / Raise…"), picking spots where every action's EV against the pre-hand pot is negative (ROADMAP C: right answers on spots where every play loses)
Borrowed from: Tsumego headings whose correct answer is ko or seki: the problem states that the best result isn't a clean win, and reading that is part of the skill
First slice: A filter over the existing spot banks for spots where every option is below zero, a header line on those spots, and the reveal reworded for them. Grades stay the same.

## I-294 · The morning ritual · reached independently by 2 people
**The App Is a Morning** (leap)
Pitch: Home stops being a list of tools and becomes one fixed seven-minute morning program in the same order every day: the eight, the mail, the pocket problem.
The moment: A year in, Levi doesn't think of "opening Poker Coach". He does his morning, the way his grandmother does the radio exercise: the same short chime, the same three parts, and the rating moves once, at the end. Friends who quit other trainers ask what he does, and he says "seven minutes before work." The table and tools are still there behind it. What brings him back is that the morning ends with a number the night's decisions earned.
Grows from: Home's one big button ("CHASE CAL / about 6 min") and Today's set end ("TABLE RATING +16 / 1078 → 1093") (ROADMAP F: taps from opening the app to the first graded decision)
Borrowed from: Rajio taisō's fixed broadcast program and Japanese school clubs' asa-ren (morning practice), where the order never changes and the content does
First slice: A "Morning" button on Home that runs the eight spots, then any late mail, then the pocket problem, with one rating moment at the end, used for two weeks against the current Home.

## I-299 · The way back
**Faster Than The First Time** (next)
Pitch: When a loaned support goes away again, the app shows how many right answers it took to fade it this time against the first time he earned it away.
The moment: Levi finishes the loan set and sees "Brake fades in 4. First time: 14." with two small dots, one long row and one short row. He didn't get a point for showing up; the row is short because he got the spots right without it.
Grows from: the fade criterion the coach already counts (right answers without the support); set-end "right today" tile. (ROADMAP C: the right-in-a-row count that decides promotion)
Borrowed from: driver's-ed dual-control: the instructor's own sense of ready is the number of lessons since the brake was last touched, shown to the student as it falls.
First slice: Store the spot-count at first fade; on re-fade, print both numbers on the set-end tile.

## I-305 · While he slept
**The Fog Forecast** (next)
Pitch: When a night's practice ends with decisions still waiting on the overnight solve, the coach writes down how many of them it expects to hold up, and the morning shows how many actually did, against that forecast.
The moment: At 11:40 pm the set-end card reads "5 calls made in fog. The coach expects 2.1 to hold." At 7 am, after a real ClubWPT night that went badly, Levi opens the app and the five arrive one by one from Mail From the Solver: held, held, missed, held, held. The line counts up to "4 held, +1.9 over the forecast", and the river call the forecast gave him 30% on gets a gold tick, because he read a spot the coach didn't think he could.
Grows from: js/rating.js expect(p, spot) summed over the decisions sitting in the approved Mail From the Solver "awaiting" tray (I-058), written to the set-end card at the moment the tray fills; the morning count is the late grades he would get anyway, set against a forecast fixed the night before. Grades and the rating are untouched; the reward is held minus expected, so a night of easy fog earns nothing and a hard read that holds earns gold. (ROADMAP B: share of rated decisions graded against a deep answer, shown against the expected share)
Borrowed from: I-249 + I-248
First slice: one line on the set-end card when the awaiting tray is non-empty (sum of expect() over its spots, one decimal), and one line on the first morning open after the tray empties (held minus that stored sum), with the gold tick on held spots under 40%.

## I-306 · The way back
**Return The Loan By Heart** (stretch)
Pitch: The handrail the coach loans him after a rough night must be given back by memory: he sees the loaned danger mark on one spot at breakfast, and that evening's warm-up deals the same spot bare, so the loan is only "returned" when he plays it right with the mark gone.
The moment: Levi taps "rough night" over coffee. Today's first spot is a station raising the turn, the red Stage 2 mark glowing on it with "Loaned from Stage 2", and after fifteen seconds the cards fade to "Carry it back tonight." At 8 pm, the warm-up opens on that spot again: no mark, no tag, four buttons. He folds. The reveal adds one stamp: "Loan returned. You carried the mark yourself."
Grows from: the approved coach that fades (I-133) and the Stage 2 danger marks on reveal, the Warm-up ("What table are you sitting at?") as the evening slot, and the one-tap "how did last night go" as the only trigger; the spot comes from his costliest family in the ledger. The check-up and exams ignore the loan, and the evening answer is graded like any other. The reward ("returned") is earned only by the right unaided answer hours later, so it points straight at the fold. (ROADMAP C: right answers on faded-support spots answered hours after one supported look)
Borrowed from: I-298 + I-291
First slice: one loaned spot per rough-night morning, shown with the previous stage's mark and a 15-second look; that spot goes first in the evening warm-up with all marks off, and a "Loan returned" stamp on a right answer, "Still on loan" on a miss, which keeps the loan for one more morning.

## I-310 · The one thing today
**Cal Hands You The Problem** (stretch)
Pitch: The morning after, the rival who plays like his leak texts him one spot to carry all day, and at the evening warm-up that rival is sitting in the seat when the spot comes back blank.
The moment: Home opens on Cal's face: "Here's the river I'd call you down on. Bet it or don't. Carry it." Levi looks for fifteen seconds over coffee: station on the button, four-way, top pair on a paired river. At 8 pm the warm-up deals it with no cards showing and Cal in the seat. He bets the right size. Next morning Cal's text reads "Fine. You carried it. I paid." and the rival card's "Never bluff him" line has a small "carried ×1" beside it.
Grows from: the rival cards (Cal STATION "Never bluff him"), shape.js "you play like the station" numbers picking which rival texts, I-287's fixed-string texts keyed to the top leak count, and I-291's carry-to-warm-up slot. The spot is drawn from the ledger family that rival's type costs him most; the text changes only on a right evening answer, so the line he likes reading is earned by the decision. Fixed strings, no AI. (ROADMAP F: next-morning return rate, counted only on mornings whose carried spot is answered right)
Borrowed from: I-287 + I-291
First slice: Cal and Bea only; three templated morning lines and two next-morning lines each (carried / dropped), the breakfast spot from the costliest family vs that type, answered first in the evening warm-up with the rival's face in the villain seat.

## I-312 · Proof it's sticking
**His Own Half-Life** (stretch)
Pitch: From the gaps between his own answers, the app fits how many days each leak's lesson lasts in his head, and the morning list shows which leaks are past their half-life.
The moment: 7:10 am, the day after a bad night. Home reads: "Thin value lasts you about 19 days. Last touched 6 days ago." Under it: "Big river folds last you about 5 days. It's been 9." He taps that row, gets four spots and three are right. A week later that row reads "lasts you about 8 days", the first time the app has shown him a lesson getting harder to forget.
Grows from: every graded decision already carries its time (stored hands' t, the rating log's t) and its leak id (rec.postLeak), and the drill store keeps the last day each leak was practised. For each answer, the gap since that leak's last answer plus right/wrong is the input to a per-leak half-life fit, with spot difficulty taken out by expect(). The event is the half-life getting longer, which only right answers after long gaps can do, so the reward points at keeping the decision, not at playing often. The fit stays hidden until noise.js has enough answers. (ROADMAP C: days a closed leak holds, per leak type)
Borrowed from: Duolingo's half-life regression (Settles and Meeder, ACL 2016): a half-life fitted per word from the gaps between practice and whether the learner got it right, used to pick what is due.
First slice: a node script over a backup JSON that fits one half-life per leak from (gap, right) pairs, written into a Leaks row line "lasts you about N days", with no scheduling change yet.

## I-316 · Proof it's sticking
**The Re-Sit** (stretch)
Pitch: Sixty and 180 days after he passes a stage exam, the check-up quietly re-deals the exact spots from the week he passed, scores them the way the exam did, and the stage badge gets a "held at 60 days" ring or a short list of what slipped.
The moment: A Sunday check-up two months after "Beat every button". Nothing is announced. At the end the card reads "Re-sit: you beat every button again, 15 of 20 against the best button's 11. Stage 1 held at 60 days." The ring closes around the badge. On Stage 2 the next season the re-sit names two spots that slipped, both multiway c-bets, and those are what Today deals on Monday.
Grows from: exams.js passed() records the week each exam was passed, stampWeek() already scores a week's answers against the best one-button score, and rating-ui.js pickCheckup() already recycles used spot ids once the held-out pool runs out. The re-sit takes the passed week's ids (pc-checkup-v1 weeks[wk].ids) instead of a random recycle. The ring is earned only by beating the frozen marks again on held-out, unhinted spots. The marks never change (exams.js is frozen), and a stage is never taken away, only ringed or not. (ROADMAP B: a passed stage confirmed at 60 and 180 days)
Borrowed from: the FAA flight review (14 CFR 61.56): a pilot's certificate stays, but every 24 months they fly with an instructor again on the same manoeuvres to stay current.
First slice: when pickCheckup runs 60+ days after an exam week, seed half the set from that week's ids, and stamp the re-sit line on the finished card with stampWeek's beat and per100.

## I-319 · Luck or decisions
**Right And Robbed** (leap)
Pitch: A decision that was graded right and still lost a big pot becomes a keepsake on a shelf, and the shelf is the app's second scoreboard next to the rating.
The moment: Morning, a gold card slides in: "Called with second pair, 38 BB pot: right call, 71% to win, lost to a river. Right and Robbed." It joins four others on a shelf; each shows the hand, the price of the decision in BB and how close to a coin flip the loss was. Levi realises his worst night is mostly in the right-column and his one wrong call is the single card in the grey slot beside them.
Grows from: the Hands list grades ("mistake", "BEST") crossed with the end-of-hand "You lost 8 BB" line; the trophy on Home and Progress screens as the place the shelf lives (ROADMAP F: the number is keepsakes earned only by a correct decision, and each one carries its BB price)
Borrowed from: baseball card/box score culture: the pitcher's "quality start" is credited even in a loss, because the line shows the process was good. Detail taken: process earns credit independent of the final score.
First slice: A static shelf screen that lists only stored hands graded best/fine with a lost pot over 20 BB, each as a card with grade, pot and result.

## I-320 · Luck or decisions
**The Hand After The Hit** (leap)
Pitch: The app measures how his decisions hold in the next hands after a big lost pot, and trains a short reset routine he rehearses until that number closes.
The moment: Morning card: "After a pot lost over 30 BB your next five decisions gave up 2.1 BB each, versus 0.6 on a quiet table." It offers a 20-second routine to rehearse (look off, one breath, say the next card out loud), then runs a drill that deals a bad-beat spot and a clean spot back to back and grades only the clean one. Two weeks later the line reads "0.7 BB", and Levi sees the reset is a skill with a number, like a pitcher's between-pitch routine, and the loss itself is no longer the thing he is working on.
Grows from: the stored hand order and per-hand BB grades in Hands; the table's "Next hand" button and swipe-up fold as the place the reset cue lives (ROADMAP C: his BB given up per decision in the five hands after a big loss)
Borrowed from: baseball turn-the-page routine: pitchers use a fixed physical cue after a home run so the next pitch is treated as its own pitch. Detail taken: a rehearsed cue and a measured next-pitch result.
First slice: Compute only the one number from existing stored hands (BB given up in the 5 hands after a 30+ BB loss vs baseline) and show it as a single card; no drill yet.
