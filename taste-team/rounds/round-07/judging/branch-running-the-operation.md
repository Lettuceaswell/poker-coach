# Branch: Running the operation

# next

## I-599 · Running the operation · reached independently by 2 people
**The Sitting Clock** (next)
Pitch: A console chart shows how good his decisions are at each minute into a sitting, after allowing for how hard each spot was, so he knows how long his sharp stretch lasts before he books a night.
The moment: It's 6:40 pm and Levi has the console up before he opens the ClubWPT client. Along the bottom of the war room runs one line across a 0–120 minute axis, shaded in three bands: "Sharp" to 64 min, "Holding" to 88, "Fading" after that, with a small tag reading "from 41 sittings, 1,180 graded spots". He sets a 60-minute timer on his phone and feels like a pro who knows where his edge runs out, not a guy hoping tonight is different.
Grows from: history.js already stamps hand.sit (start of the sitting, SIT_GAP 30 min) and rec.ms. why.js liveRating() turns any stored decision into a spot difficulty, and its "fade" split (LATE_MIN 90) already judges lateness against his own baseline. Today that only comes out as a one-word why tag on a leak. The curve is the same maths in one-minute buckets with Wilson bands, and a zone is drawn only where its band clears zero. (ROADMAP F: v13-face persona median at 1366x768, "Am I getting better?" answered unprompted)
Borrowed from: Strava Fitness & Freshness, the Form line shaded into named zones so you read a state, not a number.
First slice: A node script over his stored ClubWPT hands prints right-minus-expected per 10-minute bucket with bands. If any bucket's band clears zero, it gets a single tile on the 1920 console.

## I-640 · Running the operation
**Hang The Noren** (next)
Pitch: The console has a shop curtain. When he hangs it to go play on ClubWPT, every chart and answer closes and the screen shows only a session clock and the three rules from his warm-up; when he takes it down, the debrief opens.
The moment: 8:55 PM. Levi finishes the warm-up and presses "Going to the tables." A navy curtain with the blue felt woven in drops over the whole 1440 screen, leaving only "Open since 8:55" and his three IF/DO lines, which he reads once before he opens the ClubWPT client. At 11:20 he lifts it and the console opens on the after-session screen. Three years on, players say the curtain is how they know they run a shop with opening hours: study is the prep kitchen, the real table is service, and the two never touch.
Grows from: the house rule that nothing is used during a live hand, the Warm-up ("fills in the table he's about to play") and the desk rail's THIS SESSION box (Hands / Net / Accuracy / Assisted) (ROADMAP F: share of real nights with a warm-up before and a debrief after, not measured today)
Borrowed from: Sushi apprenticeship: the noren hung out at opening and taken in at close, with the prep (shikomi) all done before it goes up
First slice: One "Going to the tables" button on the desktop Home that blanks the console to a clock plus the warm-up's rules, and one "Back" that opens the after-session moment. It stores nothing and grades nothing.

## I-641 · Running the operation
**Pick Your Table First** (next)
Pitch: Before he opens ClubWPT, the console tells him which kind of table his current game beats and which kind beats him, from his own copy (the Mimic) played overnight against different line-ups of the regulars.
The moment: Levi reads one card on the 1366 laptop before he logs in: "Your game beats tables with two or more Cals: about +9 BB/100 (could be 2 to 16). It loses with two Kims: about −6." That night he skips a table full of tight regulars without a second thought. Three years on, players say this card made them feel like hustlers for the first time, because a hustler picks his game before he plays it.
Grows from: the Mimic copy-sim and BB/100 band (v140, js/progress.js, data/winrate.json), with the 40-regular roster types (js/roster.js) as the line-ups (ROADMAP C: BB/100 estimate, by line-up, for the line-up he chooses)
Borrowed from: own
First slice: Run the existing Mimic overnight against three fixed line-ups (station-heavy, mixed, reg-heavy). Show the three BB/100 bands on one vs-this-table card that he reads before a session and that is gone once the curtain is hung.

## I-649 · Running the operation · reached independently by 2 people
**Assistant's Pre-Session Report** (next)
Pitch: Before each session the console shows one three-box card (Strength, Concern, Suggestion), where the Suggestion is a real setting he accepts with one click.
The moment: The card reads: Strength "river value bets, 9 right in a row, +31 BB banked"; Concern "flop calls with nothing, back up to 118 BB per 100"; Suggestion "Coach on After I act for flop calls tonight, 10-spot warm-up first". He clicks Accept. It feels like his assistant manager has already done the scouting, and he only has to sign it.
Grows from: "Why you're losing" (js/club-post-leaks.js) for the Concern, the closed-leak streaks for the Strength, and the existing coach modes (Always / After I act / Off) plus the warm-up as the Suggestion's levers. The Suggestion never changes a grade. (ROADMAP C: share of sessions that start with the warm-up on the top leak)
Borrowed from: Football Manager, the assistant's report card, where each concern comes with "I suggest we..." and an accept button.
First slice: The card with three fixed rules (best streak, costliest rising leak, then the warm-up it implies) and one Accept that queues the warm-up.

# stretch

## I-591 · Running the operation
**Daily Drill Queue With Streak** (stretch)
Pitch: A queue of today's drills with a visible streak counter that rewards coming back each day.
The moment: You finish the last drill of the queue and the streak number jumps with a small burst of color.
Grows from: the desktop home screen (ROADMAP F: desktop legibility)
Borrowed from: own
First slice: A list of today's drills with a checkbox each and a streak number that increments on full completion.

## I-610 · Running the operation
**Field Reports** (stretch)
Pitch: Whatever he played on the phone away from the desk arrives on the console as a dispatch from the field: the hands, the one best decision, and what it did to the numbers.
The moment: He sits down and the top-left tile says "From the phone, 3 sittings, 41 decisions." The best call is lifted out in a card with its +BB and the board, and the leak ticker already moved because of it. The desk feels like head office and the phone like an agent who reports in.
Grows from: the sync server and the per-decision ledger (js/ledger.js) that already carry phone sessions to the PC, plus the phone's one-step path in BACKTRACK.md. The dispatch is a grouping of ledger rows by device and sitting; nothing new is graded. (ROADMAP F: reward is the best graded decision, shown the next time he sits down)
Borrowed from: Strava's weekly story: the best single effort pulled out as the headline of a stretch of activity.
First slice: On desktop Home, group ledger rows since his last desktop visit by device and gap of over an hour, and show count plus the single best decision by BB.

## I-666 · Running the operation
**The Surprise Audit** (stretch)
Pitch: A leak with a hired manager gets audited without warning: one spaced hand from that leak turns up in a normal drill, and if he misses it the manager is fired and the minutes come back.
The moment: Two weeks after hiring a manager for river stations, a hand slides into his warm-up unlabelled. He folds correctly and a stamp lands on the board: "Audit passed. Manager kept. 5 minutes stay yours." He feels like an owner whose floor runs without him. The one time he misses, the unit goes amber again and the plan says 24 minutes, and he knows exactly why.
Grows from: the 8 drill-backed leak types and the leak-closed moment, Today / Warm-up schedule, the hire-a-manager board; audit spacing follows the existing spaced-repetition intervals and the verdict is one graded decision, never a streak for showing up (ROADMAP C: Climb, daily minutes fall as leaks close and stay closed)
Borrowed from: I-657 (PUSH)
First slice: For each closed leak, insert one unlabelled hand of that type into Warm-up at 3, 7 and 21 days; a miss reopens the leak and adds its minutes back to Today.

# leap

## I-592 · Running the operation
**Session Recap Scorecard** (leap)
Pitch: After each session, a one-screen scorecard with grades, BB won or lost, and the single best decision of the night.
The moment: The recap pops up with your best hand circled and a grade of A on it.
Grows from: the desktop home screen (ROADMAP F: desktop legibility)
Borrowed from: own
First slice: A recap panel that lists session BB total, average decision grade, and the top-graded hand.

## I-595 · Running the operation
**Weekly Quests From Your Leaks** (leap)
Pitch: Turn the top leaks into a weekly quest list with targets, progress bars, and a reward at the end.
The moment: A quest bar fills to full and a small banner announces that the week's quest is complete.
Grows from: the desktop home screen (ROADMAP F: desktop legibility)
Borrowed from: own
First slice: Three quest cards built from the top leaks, each with a target number and a progress bar.

## I-605 · Running the operation · reached independently by 3 people
**The Study Desk Returns** (leap)
Pitch: The console works like an investment desk for his study time: for each leak it shows how much win rate each hour of drilling has actually bought back, so he spends tonight's 30 minutes where the return is highest.
The moment: A column of tickers sits on the right of the war room: "River folds: 2h 10m drilled → +1.9 BB/100 bought back (≈ +0.9 per hour)", "Multiway c-bets: 1h 40m → +0.3 (≈ +0.2 per hour)". The pot-control row is lit gold, "best return next: +1.4 per hour, est.". Levi moves his half hour there like a fund manager moving money, and next week the console shows whether the call paid.
Grows from: the stores already hold both sides. Time: club-lessons-ui.js saves itemSecs per drill item and acc seconds per run, and drill items keep leak and day. Return: winrate.js prices each leak as p × cost[id] BB/100 from data/winrate.json, and pc-leakstate-v1 keeps his before and now windows per spot. Return per hour = the change in p × cost across the drilled window ÷ hours drilled, with its band, vs this table only. It changes the app from "here is your leak" to "here is where your next hour earns most". (ROADMAP C: BB/100 estimate gained per study hour; B if the return per hour becomes a tracked number)
Borrowed from: Strava Fitness & Freshness, every logged activity turned into one effort number that feeds a running curve. Here every drilled minute feeds a running return.
First slice: For his single most-drilled leak, compute minutes drilled vs the change in p × cost over the same days in a script. If the band clears zero, show one ticker row.

## I-653 · Running the operation
**The Strategy Predictor** (leap)
Pitch: Before a training week the console races two or three plans against each other overnight (close leak A first, or B, or both at half pace) and shows each plan's projected BB/100 at the loose table, like a one-stop vs two-stop race prediction.
The moment: Sunday night Levi sees three lines on one chart, the way SC2 draws both players' income. "Fix flop calls first" crosses above "fix river bluffs first" around day 9 and ends 14 BB/100 ahead. He picks it, and the week's Today queue rearranges. He feels like he chose the strategy instead of just grinding whatever came up.
Grows from: The Mimic copy-sim and data/winrate.json (js/progress.js, v140), each leak's BB price, and his own measured rate of closing a leak per drill set. Each plan runs the Mimic with that leak patched at his historical close speed, on the PC overnight, and every line carries its band. (ROADMAP C: projected weeks to Stage 3, and whether the chosen plan beats the default order)
Borrowed from: F1 race strategy software, predicted race time for each stop plan with the crossover lap shown; StarCraft II post-game, all lines on one axis so the crossing is visible.
First slice: Two plans only (top leak first vs second leak first), Mimic runs overnight, one chart in the morning, one "Use this plan" button.

## I-657 · Running the operation
**Hire A Manager** (leap)
Pitch: When a leak stays closed through enough unhinted decisions, he "hires a manager" for it: the drill queue stops serving it, and the console hands back the minutes.
The moment: He drills "calling stations' river bets" until the console shows 20 unhinted rights in a row, then a plain card: "Hire a manager for this leak? Your daily plan drops from 24 to 19 minutes." He clicks Hire, the unit on the board goes quiet, and the freed five minutes slide to the next-priciest leak with a small whoosh. He is no longer a student, he is the owner running a floor of eight businesses, and the one on the board still amber is the one he works today.
Grows from: the 8 drill-backed leak types and leak-closed moment, Today / Warm-up / Quiz schedule, the leak card in the left rail; minutes are counted from his own drill time per answer (ROADMAP C: Climb, the minutes he is told to study each day fall as leaks close)
Borrowed from: AdVenture Capitalist managers, hired once so a business runs without tapping and the player's time goes to the next one
First slice: A "board" of the 8 leak types on the desktop Home, each showing worked, closed, or managed; one Hire button that appears after a fixed run of unhinted rights and trims Today's minutes by that drill's average.
