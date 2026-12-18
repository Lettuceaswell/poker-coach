# Branch: Luck or decisions

# next

## I-231 · Luck or decisions
**Rating dip, with a reason** (next)
Pitch: When the Table Rating drops, show the two or three decisions that pulled it down, in plain table words.
The moment: The number falls and he sees exactly why, so the drop feels fixable rather than random.
Grows from: rating
Borrowed from: own
First slice: Attach a short "what moved it" list under the Table Rating number for any drop since the last check.

## I-251 · Luck or decisions
**Which Pot Hurt** (next)
Pitch: After the one-tap "how did last night go", a second tap picks which kind of pot hurt from eight plain pictures, and the morning shows what his own app record says he does in that pot.
The moment: He taps "Lost", then the picture "I called a river bet and got shown a better hand." The screen reads: "In the app you call here 61 times in 100. Against quiet players who bet the river, the right rate is about 33." Below that are three river spots from that family, and the morning's only gold comes from folding the ones that should be folded.
Grows from: the eight leak types in js/club-post-leaks.js (bookOf, the plain sentences in leak-words.js), each with its stored acts and actLoss in pc-club-post-v1, and the heads-up river claims C3/C4/C7 that now pass in trust-gate.js, so the "right rate" is one the engine believes. The tap itself earns nothing. The reward is only a right answer in the family he named. (ROADMAP C: chances served on the family that cost him at the real table)
Borrowed from: Oura tags. You tap "alcohol" or "late meal" in the morning, and the app later shows that tag beside the readiness it predicted. A one-tap self-report instead of logging.
First slice: eight picture buttons after the "lost" tap, mapped one-to-one to leak ids, each showing his stored action rate and the record's right rate, then a 3-spot drill from the existing leak drills.

## I-265 · Luck or decisions · reached independently by 2 people
**Luck Or Leak, 7 A.M.** (next)
Pitch: After one tap on "how did last night go", the app uses the swing band it already computes to say how much of that night was luck and how much was decisions, then points at one decision.
The moment: Levi, coffee in hand, taps "Lost big." The card says: "A night this bad happens to a break-even player about 1 in 5. Your in-app decisions cost 4.1 BB per 100 this week, down from 5.3. The part you can move is one spot." Under it sits one spot and a Fix it button. He stops replaying the river call in his head and opens the spot.
Grows from: Progress screen "-406.3 BB per 100 hands (could be anywhere from -787.2 to -25.3)" and the decision-cost line "1257.3 BB lost to mistakes"; Home Stage goal line "Right lately: 4 of 12" (ROADMAP B: Table Rating band and decision cost per 100)
Borrowed from: Strava's honest "effort vs result" split on a hard day (the effort number stays even when the pace was bad) | own for the luck-share maths, which is the band the app already shows
First slice: One tap with four faces (Won big / Won / Lost / Lost big); the answer shows only the swing band chance and this week's decision cost, no new measurement; the tap is never stored as a result.

## I-266 · Luck or decisions
**The Grid, Not The Chips** (next)
Pitch: Each session ends as a Wordle-style row of coloured squares, one per graded decision, which he can read at 7 a.m. and share as plain squares.
The moment: Levi opens Home and sees last night's in-app session as 12 small squares: nine green, two amber, one red. He taps the red one and the replay opens on the spot, with the same spot-family square from three days ago shown beside it, now green. He sends the squares to his brother with no chips and no hands, and his brother replies "what's the red one".
Grows from: Per-decision ledger with cost (js/ledger.js) and the grade chips on the Hands list (mistake -5.4 BB) (ROADMAP F: decisions graded right per session)
Borrowed from: Wordle share grid: the result as a spoiler-free coloured shape (green/yellow/grey), same shape every day so you can compare nights by eye
First slice: Render one row from the existing ledger (green = best, amber = under 2 BB cost, red = more) on the Today set-end card; copy-as-text button; nothing stored new.

## I-269 · Luck or decisions
**Guess The Price** (next)
Pitch: Before the Leaks page shows his top leak's price, he drags a slider to guess how many BB it costs, and the reveal shows his miss.
The moment: After a losing night he opens "Why you're losing" and a slider asks how many BB per 100 hands "calling flop and turn bets with no pair" costs him. He slides to 40. The page reveals 127.6 and the bar shoots past his guess. Two weeks later he guesses 90 and the truth is 94; the page says "within 5%" and he knows the leak is smaller because he fixed it.
Grows from: Leaks screen "Costs you about 127.6 BB per 100 hands you play vs this table", calibration hit rate (orbit review 90% questions) (ROADMAP B: calibration hit rate)
Borrowed from: Wordle's guess-then-reveal feedback and Clash Royale chest reveal | own for pricing a leak as a guess
First slice: Slider on the top leak card only; store guess and truth; show the gap; no new numbers.

## I-275 · Luck or decisions · reached independently by 3 people
**Felt Hard, Measured Hard** (next)
Pitch: One tap on "what felt hard last night" is set against what the app measured as costliest, and the gap is shown without blame.
The moment: He taps "Big bets" from three plain choices. After the swings the card says "You felt big bets were the problem. In the app, flop calls cost more: 1.6 BB against 0.4 BB." Or, on the weeks he is right, "You read yourself right. Third week in a row."
Grows from: the allowed one-tap "how did last night go", the Leaks screen "Why you're losing" and Orbit review calibration (ROADMAP B: Measure, calibration hit rate)
Borrowed from: hansei (Japanese reflection after a setback): name what happened and what is next, no blame; plus NFL players' film study where gut feel is checked against the tape
First slice: A three-button question on morning open; store the pick; after the next set compare it to the top ledger cost type and show one line.

# stretch

## I-252 · Luck or decisions · reached independently by 3 people
**The Decision Graph** (stretch)
Pitch: A year grid where each day's square is coloured by how well he decided that day (BB given up per graded decision against his own median), never by how much he played, with his one-tap real-night results as small dots on the same days.
The moment: The morning after a losing night he taps "Lost" and a dot lands on yesterday's square, which is deep green. Months later the grid has 40 dots, and a line appears only once the noise guard clears: "Nights after a green week: 11 won, 6 lost. After a pale week: 4 won, 10 lost." That is the first time the app has shown him that deciding better in here shows up out there.
Grows from: ledger.js keeps per-day tallies forever (retired[scope][day] with n, m and bb, written when a hand leaves the 400-hand store) plus the stored hands by schedule.js dayOf. The colour needs no new measure. The only new input is the allowed one-tap night result. The "after green weeks" line goes through noise.js gainOk (Wilson, z = 2.8), so it can't claim luck. There's no streak, and an empty day is blank, not grey. (ROADMAP C.3: proving transfer, in-app decision quality against real-night results)
Borrowed from: the GitHub contribution graph: the 52x7 day grid, the hover tooltip with the count and date, and GitHub's 2016 removal of streak counters because people gamed them.
First slice: a 12-week grid on Progress from the ledger's per-day BB per graded decision, five shades against his median, a tooltip per day, and no dots yet.

## I-296 · Luck or decisions
**Your Own Read of Last Night** (stretch)
Pitch: The morning tap has four options, lost or won crossed with "played well" or "played badly", and the morning eight shows over time whether his sense of his own play matches how he actually decides.
The moment: Levi taps "Lost · played badly", the way he always does after a loss, and plays the eight clean. After a month the card says "After 9 losses you said 'played badly' 8 times. Your mornings after those were as sharp as after wins." He finds out that he blames himself after losses whatever happened, and the event he chases is "Your read of your own game was right", earned only when an honest self-read matches the ledger.
Grows from: the calibration hit rate already computed in orbit review (buried, per essence.md) and the ledger cost on the morning set (ROADMAP B: calibration hit rate on his self-read of last night)
Borrowed from: own
First slice: A four-option tap, stored with each morning. After 20 mornings, one line compares morning cost after "played badly" taps with morning cost after "played well" taps.

## I-300 · Luck or decisions
**The Dip Dial** (stretch)
Pitch: One tap on Home ("Rough / Fine / Good") sets the morning's length and turns the existing result band into a plain card about how normal a night like that is for his decisions.
The moment: He taps Rough and sees "A bad night sits inside your band (down 4 buy-ins can happen at your decision score). The steadier number is up 49% to 51%." Under it, one button: the lap. It never asks which hands.
Grows from: Progress card "Results: -406.3 BB per 100 hands ... could be anywhere from -787.2 to -25.3" and "decision score is the steadier number". (ROADMAP B: the BB/100 estimate)
Borrowed from: PT pain scale at the start of each session: one number from the patient picks how much of the program goes today.
First slice: Three buttons above the road button; Rough chooses lap (item 1), Fine keeps Chase Cal, Good adds the weekly test; the card prints the already-computed band.

# leap

## I-317 · Luck or decisions
**Odds You Lose Tonight** (leap)
Pitch: Before he sits down, the app states the plain odds that a night at his current skill still ends in the red, so a losing night is expected weather, not a verdict.
The moment: Thursday 7pm, Levi opens Home and sees "Your decisions are the best they have been. Even so, about 4 nights in 10 at this table still lose." The fan of past-and-possible nights is a dozen faint lines, most up, four down. At 1am he is down 90 BB and the morning screen shows the line he drew last night ending in the faint four, and he feels a loss that was announced in advance, not a flaw revealed.
Grows from: the overnight PC table simulation and the stored per-decision BB prices and swing sizes; the "Form before you sit" line on Home is the slot it sits beside (ROADMAP B: the BB/100 estimate, item 9)
Borrowed from: Arccos strokes gained: a golfer's round is compared with a baseline distribution of rounds, so one bad round is read against the spread it came from. Own twist: said before the round.
First slice: One overnight job that replays 1000 simulated 3-hour 8-max sessions at his current leak profile and writes one percentage and one fan of 12 lines to a file the Home card reads.

## I-318 · Luck or decisions
**Nine Other Nights** (leap)
Pitch: Overnight the PC re-deals every in-app session he played using the same decisions on fresh cards, and the morning shows where last night sat among a thousand versions of itself.
The moment: He taps "How did last night go" and picks "lost big". A strip of a thousand small bars appears with a gold tick on his night: "Same decisions, fresh cards: you lost more than this in only 1 night of 9." Below, the median bar: "The usual result of those decisions: +6 BB." He exhales, because the number he is carrying is now one dot among many, and the app asks nothing of him except the one decision whose price was widest.
Grows from: the Hands list (stored hands, BB per hand, mistake tags) and the overnight solve queue, with Run It Back Twenty's single-flop re-deal generalised to the whole session (ROADMAP B: the BB/100 estimate, item 9)
Borrowed from: box score plus the baseball "expected runs" idea: the same plays re-run through the same park to say what the result should have been. Detail taken: the result is shown beside what the plays usually produce.
First slice: Take one stored 24-hand in-app session, re-deal remaining streets 500 times per hand with his recorded actions held fixed, and print only the percentile of his actual total.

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

## I-321 · Luck or decisions
**Results Lose The Scoreboard** (leap)
Pitch: The app's headline scoreboard is decisions, and real results are demoted to a box score in small type with a plain "this many hands before it means anything" ruler.
The moment: Home's top shows "Decisions: 94 of 100 right this week" large, and below, small, "Results: -40 BB. The cards need about 40,000 hands to show your true win rate; your decisions need 30." He moves a thumb along the ruler to see that 30 decisions already tell him something and a month of results does not. The morning after stops feeling like a result to defend.
Grows from: Home hero (rating 1078, "157 to pass Cal") and the per-decision BB price; the planned "Am I winning? BB/100 estimate" slot (ROADMAP B: the BB/100 estimate, item 9, shown with its error bar)
Borrowed from: newspaper box score: the score is one small line, the plays above it carry the story. Detail taken: ordering of importance by size of type.
First slice: One card computing hands-to-trust from the standard deviation of the engine's own per-hand BB swings, rendered as a ruler under the BB/100 number.
