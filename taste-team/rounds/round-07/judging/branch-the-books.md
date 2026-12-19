# Branch: The books

# next

## I-587 · The books
**Live Bankroll in Big Blinds** (next)
Pitch: A bankroll chart that reads in BB, with each session as a step up or down and a running total in the corner.
The moment: You open the console and see your roll climb in BB, with the last session's jump lit up in green.
Grows from: the desktop home screen (ROADMAP F: desktop legibility)
Borrowed from: own
First slice: One BB-denominated line chart of session results on the home screen, reading from the existing session log.

## I-600 · The books
**The Seven-Line P&L** (next)
Pitch: The "Am I winning?" estimate is laid out like a profit-and-loss statement: what a steady regular wins at this table, then one line per priced spot showing what his mistakes there cost, ending at his own number.
The moment: The top-right tile of the console reads like a ledger page. "Steady regular at your table: +40.4 BB/100." Under it, seven red lines step down: "Multiway c-bets −3.1, Pot control −2.4, River folds −1.9 …", each with its "could be ±" in small grey, and a bold bottom line: "You: +29.8 (+21 to +38) · vs this table". He sees the 3.1 line and thinks like an owner: that's the department to fix this week.
Grows from: js/winrate.js already computes estimate = w0 − Σ p[id]·cost[id] from data/winrate.json (w0 40.39 ±2.52, seven cost rows with ci95, 4,000,000 Mimic hands) and his measured miss rate p per spot. cardHTML shows only the verdict line and "Your biggest fix", so the other six terms of a sum the app already does never reach a screen. Unmeasured spots appear as a grey "not measured yet (p = 0.5, whole range)" line, exactly as the maths treats them. (ROADMAP F: v13-face, "What did I do wrong?" and "Am I winning?" answered at a glance on desktop)
Borrowed from: own (an accountant's income statement, top line minus costs to bottom line)
First slice: Render estimate()'s per-id terms as a waterfall in the existing Progress card on desktop only, every line labelled "vs this table".

## I-614 · The books
**Last Week's Ghost Line** (next)
Pitch: A line shows the BB he has given up across this week's decisions, with last week's line drawn behind it as a pale ghost to beat.
The moment: By Wednesday his line is already running below the ghost, and the gap shows as a small green sliver. He sits at the table and the line moves a hair with every graded decision, so he feels each good decision pulling it down.
Grows from: the ledger's per-decision BB cost (js/ledger.js) and the weekly check-up rhythm (js/progress.js). Both lines are cumulative BB given up per decision, so quiet days cannot beat the ghost. (ROADMAP F: BB given up per decision, this week vs last)
Borrowed from: Lichess Puzzle Storm's combo bar and its personal-best marker, and Strava's this-week-so-far overlay on last week.
First slice: A two-line chart on desktop Home from ledger rows grouped by calendar week.

## I-625 · The books
**The Vig Line** (next)
Pitch: On the "Am I winning?" chart, the rake is drawn as a hurdle line so he sees how many BB per 100 he must out-decide the table by before he earns anything.
The moment: His BB/100 band floats at +1.8 and the console shows a grey bar under it labelled "Rake takes 4.1". He reads it plainly: he beats the table by 5.9, the house keeps 4.1, he keeps 1.8. Next week a fixed leak lifts the gross bar and the kept slice visibly widens, and he knows what each fix is worth in money kept, not just in grades.
Grows from: the v140 BB/100 estimate and data/winrate.json with the Mimic copy-sim, plus the 5% rake and caps in CLUBWPT.md that the table already applies. (ROADMAP B: the BB/100 estimate shown gross and net of rake)
Borrowed from: Pinnacle's no-vig closing price: take the bookmaker's margin out first, then judge the edge. Sharps also quote break-even win rate at -110 (52.4%) so every bettor knows the hurdle before the first bet.
First slice: Rerun the same simulated hands with rake counted both ways (both are computed by the table engine), and draw gross, rake and net as three bars with the existing band on the net.

## I-632 · The books
**Against The Coach** (next)
Pitch: A console tile counts the times he went against the coach's pick and prices each one honestly, so overruling the coach becomes a record he can win.
The moment: He sees "Went against the coach: 14 times. 11 cost under 0.3 BB. 3 cost 6.2 BB. Your gut earned its keep on river calls." The coach face tips its hat; the three costly ones are one click away. He feels like a handicapper who knows exactly when to trust his own read, and the number only ever rises when his decision was better.
Grows from: the per-decision ledger with BB cost and coach pick (js/ledger.js), the Right / grade chip on the result panel (ROADMAP B: Measure, the share of overrules that held)
Borrowed from: Twitch chat voting on the streamer's decision: the running "chat was right N of last 10" tally, and the streamer's announced "going against chat"
First slice: Over the last 200 graded decisions, count picks different from the coach's best, split by BB cost under 0.3 vs over, and show two numbers with the grade kind (Balanced or vs this table) named, never mixed.

## I-655 · The books
**The Wedge** (next)
Pitch: A Home chart draws his decisions priced in BB against the coach's pick on the same hands, and the gap between the two lines is cut into coloured slices, one per leak.
The moment: He opens the console after a session and sees two lines that start together and drift apart: the coach line climbing, his line trailing. The gap is a wedge in eight colours, the fattest slice labelled "calling rivers with bottom pair, 41 BB". He clicks that slice and the drill for it starts. Next week the wedge's newest stretch is visibly thinner at the edge, and he knows the thinning is his.
Grows from: js/ledger.js (per-decision BB cost), js/club-post-leaks.js (the 8 leak types), the empty "Why you're losing" right pane; the wedge is drawn from costs the ledger already stores, no chip results (ROADMAP F: Home pane shows the price of leaks at a glance; B: no number changes)
Borrowed from: HM3/PT4 results graph, the shaded area between the won line and the all-in EV line
First slice: One chart on the existing desktop right pane: cumulative BB for his graded decisions vs the same decisions at the coach's pick, one wedge colour per leak type, tooltip on hover.

## I-656 · The books
**Dividends** (next)
Pitch: Every leak he has closed pays a small dividend line each session, the BB per 100 decisions he no longer gives away.
The moment: After a session he hits "Cash out" on the console and lines appear one at a time with dotted leaders: "Folding top pair to a raise ... +0.6 BB". The lines tick up on a count, and the last line is "Held for 3 weeks ... +0.4". He hits the total and thinks: I own these. A closed leak keeps paying only while his play keeps it closed.
Grows from: js/shape.js and club-post-leaks.js (a leak's old price vs his current rate), the leak-closed moment, the session box (Hands / Net / Accuracy / Assisted) in the left rail (ROADMAP F: reward wording counts up, never grades)
Borrowed from: Balatro cash-out screen, each source counted on its own line, plus the interest line paid on what is already banked
First slice: A cash-out card at the end of a session: one line per closed leak, old price minus current price times how often the spot came up this session, summed. No line appears if the leak reopened.

## I-667 · The books
**The Clawback Line** (next)
Pitch: The Wedge gains a gold band for every BB he has won back from the coach's line and a dotted tip that says the date each slice reaches zero at his current pace.
The moment: After Thursday's session the wedge's river slice is thinner, the gold band under it reads "18 BB clawed back this month," and the dotted tip says "gone by Jan 9." He drills twice on Friday and the date jumps to Jan 4. He has a deadline he set himself and is beating, the strategist's feeling of a plan running ahead of schedule.
Grows from: js/ledger.js per-decision BB cost and js/club-post-leaks.js leak types behind The Wedge; clawback = drop in each slice's cost per 100 decisions, the date is a straight-line fit shown only when its band is under a week, else "not enough hands yet" (ROADMAP F: Home pane shows the price of leaks at a glance)
Borrowed from: I-655 (PUSH)
First slice: On the wedge chart, hover a slice to see BB clawed back over 30 days and a projected zero date, or "not enough hands yet."

# stretch

## I-687 · The books
**The Luck Line** (stretch)
Pitch: A console chart draws his table results in BB beside the line his decisions alone would have earned, and labels the gap "luck".
The moment: Levi finishes a night at the practice table down 38 BB and opens the console expecting a bad feeling. The red "what the cards did" line is deep underwater, but a steady blue "what your decisions earned" line sits above zero, and the gap between them is shaded and stamped "Luck: -41 BB". He leans back like a grinder who just read the all-in EV line and knows the variance, not his play, took the money.
Grows from: the practice-table hand results (the "-17.0 BB" Net in the left rail's This Session box and the result panel) and the per-decision BB cost in js/ledger.js; "decisions earned" is plain arithmetic: BB cost of each graded decision summed against the best pick on that same hand, labelled Balanced or vs this table and never mixed, and hands with no BB price are drawn as a grey gap, not guessed (ROADMAP F: Home shows "Am I winning?" and "What did I do wrong?" at a glance on desktop)
Borrowed from: Hold'em Manager 3 / PokerTracker 4 results graph: the won line against the all-in EV line, with the shaded area between them read as luck
First slice: On the desktop console, one two-line chart over the last 500 graded hands (actual net BB vs net BB minus ledger costs), the gap shaded and totalled, graded-kind named in the corner.

## I-688 · The books
**Show Me The Receipts** (stretch)
Pitch: Every number on the console is clickable and opens the exact list of hands that add up to it, the way an accountant drills from a total to the invoices.
The moment: Levi sees "Multiway c-bets: -3.1 BB/100" in the red and, instead of arguing with it, he clicks. A drawer slides out with the 23 hands in a ledger, each with its BB cost, and the last line reads "Total -3.1, and it adds up". He feels like the person in the room who can prove every figure, and he can't be bluffed by his own dashboard.
Grows from: js/ledger.js rows (BB cost, assisted flag, coach text) and the "Why you're losing" right pane, which today only says "No leaks yet"; every console tile would carry the ledger query that produced it, and a tile whose rows do not sum to its number shows a red "does not reconcile" instead of a number (ROADMAP A: every figure shown can be reproduced from stored records)
Borrowed from: QuickBooks and Excel pivot drill-down: double-click a total and you land on the transactions beneath it, and the footer tells you if they reconcile
First slice: Make the three Home tiles (Net BB, leak price, BB per 100) clickable, each opening a side drawer listing the ledger rows behind it with a reconcile line.

## I-689 · The books
**Leak Budget, Variance Report** (stretch)
Pitch: Each Sunday he sets a budget for how many BB he will let one leak cost this week, and the console runs a plain budget-versus-actual report on it.
The moment: On Sunday Levi drags a slider: "River folds: allowed to cost 1.0 BB per 100 decisions." By Thursday the row is green, "0.6 used, under budget", and a bar shows what he saved. He did not just practise, he managed a line item and beat it, and it feels like a manager's win, not a streak.
Grows from: the leak prices in js/club-post-leaks.js and js/shape.js, the weekly check-up rhythm in js/progress.js, and the empty right pane; the budget is only a target on a number the ledger already measures, and a week with too few graded decisions shows "not enough hands to judge", not a green tick (ROADMAP C: steering him to the one leak worth fixing this week)
Borrowed from: budget-versus-actual variance reports in small-business accounting (YNAB's category target and "left to spend" bar is the version most people know)
First slice: A one-slider budget on the biggest priced leak only, and a bar on Home showing the week's cost against it, read from existing ledger rows grouped by week.

## I-691 · The books
**Restated Earnings** (stretch)
Pitch: When an overnight solve arrives and re-prices a spot he already played, the console shows the old and new price as a restatement, and the net moves with the news.
The moment: Levi opens the console at 7 AM and sees a quiet ticker: "Overnight solve landed: K-7-2 three-way. 6 of your old hands re-priced. Net +2.3 BB restated." One of those spots flips from "mistake" to "you were right all along" and he sees the line step up. He reads it like a trader whose position got a better price overnight, and he trusts the grades more because they admit when they change.
Grows from: tools/solve9/ and data/club-flop-lib/ (new solved flops arrive each morning, invisible to him today) and the stored per-decision BB cost; the original grade is never overwritten, and the restatement is a second column with its solve date, so nothing he earned is faked (ROADMAP A: answers he can trust, and the app owning its own corrections)
Borrowed from: company earnings restatements: a filing shows "as originally reported" next to "as restated", and the change is the story
First slice: After each morning's accept.js, list ledger decisions in the newly solved spots, show old and new BB cost side by side with the net change, and keep the old value untouched in the record.

## I-692 · The books
**The Balance Sheet** (stretch)
Pitch: His poker skill is laid out like a balance sheet: spots he owns for sure on one side, spots that are only fragile luck on the other, and net worth in the middle.
The moment: Levi sees "Sturdy: 61 spots. Fragile: 23. Open leaks: 4. Skill net worth: up 7 since last week", and the fragile column has one row glowing: a spot he got right three times but would not survive a changed board. He drills it and the row slides across to Sturdy with a clink and the total ticks up. He feels like an owner turning a shaky asset into a solid one.
Grows from: E013 sturdy-versus-fragile robustness on 114 Ladder spots, Ladder rungs and concept memory meters, and the priced open leaks in js/club-post-leaks.js; net worth is a count of spots by status, never a made-up score, and nothing moves unless a measured result moved it (ROADMAP B: how many Ladder spots he holds sturdily)
Borrowed from: AdVenture Capitalist and its angel reset screen: a banked total you can see grow, with the one decision that compounds it called out
First slice: One Home card with three counts (sturdy, fragile, open leaks) from existing robustness and ledger data, and a "weakest fragile spot" row that links to its drill.

# leap

## I-645 · The books
**The Move-Up Desk** (leap)
Pitch: Once he's crushing his stake, the console turns into a career desk that tells him, from his own measured game and the measured pool and rake at the next ClubWPT stake, whether moving up would make or lose money.
The moment: Two years in, Levi opens the desk: "At 5/10: about +7 BB/100 (3 to 11). At the next stake: about +1 (−5 to 7); the pool there calls less on the river." He decides to stay and close one more river leak first, and that feels like an owner's call, not a gamble. Three years on, players say this desk is what turned the app from a teacher into the place they manage a poker career.
Grows from: the Mimic copy-sim BB/100 band (v140), the stake-keyed rake caps in CLUBWPT.md and ClubWPT profile intake, which would need a measured pool per stake. Until that pool exists, the desk says "no pool measured here" and shows no number (ROADMAP E: stakes with a measured pool and an honest BB/100 estimate, 1 today)
Borrowed from: own
First slice: For the one stake measured today, show the Mimic band with rake split out. Add a second stake only once enough profile cards from that stake have been taken in.
