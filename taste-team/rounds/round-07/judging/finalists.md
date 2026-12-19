# Finalists

## I-602 · Trophies and toys · reached independently by 2 people
**Giant Kills** (next)
Pitch: A trophy shelf on the console lists the hardest spots he ever got right on first sight, each with the spot's rating, his rating that day, and how many points it gave him.
The moment: Down the console's left edge hang five small framed cards, the top one reading "Turn fold vs a min-raise, spot 1655, you were 1180, +31". Levi clicks it and the spot re-deals in read-only replay. Nobody handed him this trophy for logging in: he beat a problem rated 475 points above him, and the card shows the gap.
Grows from: the pc-rating-v1 log keeps every rated first-sight decision with sr, r0, r1 and ok (up to 3,000 rows), and rating.since() already finds "biggest" for the after-set moment, then forgets it. The shelf is a sort of rows already kept: ok = true, ordered by sr − r0, top five, and a new entry only pushes in by beating the fifth. It lives on the vs-this-table track, with a separate shelf when Balanced has rated rows. (ROADMAP F: dopamine-audit read, "every reward points at a better decision")
Borrowed from: own
First slice: A five-card shelf built from the existing log on the 1920 console, each card opening the existing replay for that spot id.

## I-603 · Leaks as readouts
**Strengths Against The Button** (stretch)
Pitch: Every leak spot is sorted into two console columns, "Where you beat the button" and "Where the button beats you", by comparing his right-answer rate with the best result from pressing fold, call or bet every time in those same spots.
The moment: Two columns of navy cards fill the middle of the war room. On the left, green margins: "River folds: you 78%, best button 61%, you beat autopilot by 17". On the right, one card in amber: "Multiway c-bet: you 52%, always-check 58%. A robot beats you here." Levi feels like a strategist reading his own desk. The left column is what his edge is made of, and the right column is the one place a robot would do better, so that's where tonight's drill goes.
Grows from: pc-leakstate-v1 stores one letter per ClubWPT chance where bit 0 = he was right and bits 1–3 = whether the fold / call / bet one-button policy was right on that same spot. The ledger also keeps pol {fold, call, bet} and polN per hand, and exams.js stamps the best one-button score on each check-up. Stage 3's "positive skill line on 2 families" is computed from this, but he never sees the margins. (ROADMAP C: leak families with a positive skill line, the stage 3 gate)
Borrowed from: Lichess puzzle dashboard, its two columns, "Strengths" and "Improvement areas", sorted from the same per-theme numbers.
First slice: Decode the letter strings for his open and closed spots into margin-vs-best-button with Wilson bands, then render the two columns on desktop, hiding any spot under 20 chances.

## I-605 · Running the operation · reached independently by 3 people
**The Study Desk Returns** (leap)
Pitch: The console works like an investment desk for his study time: for each leak it shows how much win rate each hour of drilling has actually bought back, so he spends tonight's 30 minutes where the return is highest.
The moment: A column of tickers sits on the right of the war room: "River folds: 2h 10m drilled → +1.9 BB/100 bought back (≈ +0.9 per hour)", "Multiway c-bets: 1h 40m → +0.3 (≈ +0.2 per hour)". The pot-control row is lit gold, "best return next: +1.4 per hour, est.". Levi moves his half hour there like a fund manager moving money, and next week the console shows whether the call paid.
Grows from: the stores already hold both sides. Time: club-lessons-ui.js saves itemSecs per drill item and acc seconds per run, and drill items keep leak and day. Return: winrate.js prices each leak as p × cost[id] BB/100 from data/winrate.json, and pc-leakstate-v1 keeps his before and now windows per spot. Return per hour = the change in p × cost across the drilled window ÷ hours drilled, with its band, vs this table only. It changes the app from "here is your leak" to "here is where your next hour earns most". (ROADMAP C: BB/100 estimate gained per study hour; B if the return per hour becomes a tracked number)
Borrowed from: Strava Fitness & Freshness, every logged activity turned into one effort number that feeds a running curve. Here every drilled minute feeds a running return.
First slice: For his single most-drilled leak, compute minutes drilled vs the change in p × cost over the same days in a script. If the band clears zero, show one ticker row.

## I-607 · The night shift
**Solve Slots** (stretch)
Pitch: The console has four "solve slots" for the overnight solver, each showing a real flop cooking with a real countdown, and a finished one waits to be opened by playing that flop.
The moment: He sits down at 7 a.m. and slot two is lit gold: "K-7-2 rainbow, 4 callers, solved, 0.8% off". Slot three still shows a bar sinking toward the 1% line with "about 40 min left". He taps the gold one, the flop drops onto a small table, he picks his play cold, and only then does the solve's answer open with its BB price.
Grows from: tools/solve9 (the overnight plan and its logs), data/club-flop-lib/ (the stamped flops), and the "Fog that your hands clear" / "Mail from the Solver" ideas, which this does not repeat: this is the visible production line, not the grading. Slot time left comes from the solve's own log; a slot opens only when the accept step stamped it. (ROADMAP D: ClubWPT flops solved and stamped; also F)
Borrowed from: Clash Royale chest slots: a fixed few slots, each with a countdown that runs while you are away, and a tap-to-open ready state.
First slice: Read the last night's solve log and accept list into a four-card strip on the desktop Home with the real flop, status (solving, solved, thrown out) and time left, and let the solved ones open into one cold-play spot.

## I-608 · Leaks as readouts · reached independently by 3 people
**The Ticker Tape** (next)
Pitch: A strip across the top of the console lists each of his leaks like a stock, with its price in BB per 100 decisions and how it moved since he last sat down.
The moment: The strip reads "CALL FLOP NO PAIR 3.1 ▼0.6 · RIVER OVERFOLD 1.4 ▲0.1 · BIG POT SIZING 0.9 ▬". The first one is green and a little taller than the rest, because he fixed it on the phone on Tuesday. He feels like a trader whose position just came in, and the one red tick tells him what to chase today.
Grows from: the leak pricing and eight leak types in js/club-post-leaks.js and js/shape.js, and the per-decision BB cost in js/ledger.js. Price is his average BB given up on that leak's spots over his latest 100 decisions of that type, and the move compares it with the same window at his previous visit, so only decisions can move it. (ROADMAP F: Why-you're-losing total in BB; also C)
Borrowed from: own; the shape is a market ticker, and the moves-since-last-time arrows are Strava's "vs last week" deltas.
First slice: One row of eight tickers on the desktop Home computed from the ledger window, with the previous visit's value stored beside each, arrow and colour only.

## I-612 · The night shift
**The Morning Edition** (leap)
Pitch: The console opens on one front page each day, the same shape every day, with a numbered edition and a single headline picked from the biggest honest change in his operation.
The moment: At 7 a.m. the page reads "Edition 212: THE RIVER LEAK GOT CHEAPER", with a tall column of what changed under it: rating settled, three flops solved, Mara firmed up, one bill down. He reads it like a boss reading the overnight report, and the shape is identical to yesterday so he sees at a glance what moved. Past editions stack in a drawer to flip through.
Grows from: all the existing numbers (js/rating.js, js/club-post-leaks.js, data/winrate.json, js/roster.js, data/club-flop-lib/) with the ledger as the source; the headline is chosen by a fixed rule on the biggest decision-driven change, and a day with no change says so. (ROADMAP F: legibility of the whole operation in one look; also C)
Borrowed from: Wordle's one fixed edition per day, and Strava's weekly story where the app picks the biggest change and makes it the headline.
First slice: One static page generated from today's tiles with a fixed five-slot layout, a headline rule over three change types, and the edition number stored in a list.

## I-613 · The climb on the wall
**The Time Machine** (leap)
Pitch: A scrubber under the console lets him drag back to any day and see the whole console exactly as it stood then, tiles, leaks, roster reads and library size.
The moment: He drags the thumb back to October and the rating candles shrink, the ticker prices swell, the library count falls to 40 flops and his own face looks younger. He drags forward and watches each number settle into today's. After a year, the whole operation is a thing with a past he can walk through.
Grows from: the per-decision ledger (js/ledger.js) and rating history, which are enough to replay every number up to any date, and the Morning Edition archive. Every number at a past date is recomputed from stored decisions, never stored again. (ROADMAP B: rating history and band at any past date; also F)
Borrowed from: Strava's weekly story: your week is told against your previous weeks, and this makes the same comparison scrubbable across the whole console.
First slice: A date slider that re-runs only the leak ticker and candles for that date from ledger rows up to it.

## I-622 · Trophies and toys
**Your Week As A Song** (leap)
Pitch: One key plays his week back as a short piece of music, one note per graded decision, so a night of better decisions sounds different from a bad one.
The moment: Levi hits P on Saturday morning. A pulse ticks and the week plays in a minute: each right decision is a note in the key, each costly one a note a half step off, and the leak he closed on Wednesday suddenly turns into a chord that resolves. He plays it twice, nodding, before he opens the Leaks tile.
Grows from: The per-decision ledger with BB cost and the weekly check-up dots (js/ledger.js), the leak-closed moment. Pitch comes only from the stored grade and BB cost of each decision; days with no play are silence, never a filler note. (ROADMAP F: face score P1, currently 4.0)
Borrowed from: Tetris Effect: the soundtrack is built out of the player's own moves, in the key of the track.
First slice: Take the last 7 days of ledger entries, map each decision to one pentatonic note (right = in key, costly = off), play them at a fixed tempo in a day-by-day sweep.

## I-623 · The console's frame · reached independently by 2 people
**Colour-Linked Panels** (next)
Pitch: Every panel on the desktop console belongs to a colour group, and tapping a spot family, a regular or a leak in one panel instantly re-aims every panel in that colour.
The moment: He is at the console Sunday morning and clicks "Cal" in the roster panel. The leak list drops to what he lost against Cal, the hand strip shows only his hands against Cal, and the rating chart pins the dots where Cal beat him. One click, five panels move together, and he feels like a trader who just switched tickers. A second colour group stays on "river" so he can compare two things side by side.
Grows from: js/roster.js (40 regulars), js/ledger.js (per-decision cost), js/shape.js (leak types) and the Hands list, all of which exist and are shown nowhere together on the desktop. (ROADMAP F: the number of questions he can answer in one glance without leaving the console)
Borrowed from: Bloomberg Terminal colour-coded panel groups (red/green/yellow/blue): changing the security in one panel changes every panel in that group.
First slice: Two panels (Leaks and Hands), one colour group, click a leak type and the Hands panel filters to it with a count and the BB total in its header.

## I-629 · The people in the book
**Make The Book** (leap)
Pitch: He quotes numbers for how the pool plays, how often the station folds to a river bet and how wide the maniac opens, and gets graded when new profile cards arrive, the way a sharp is graded by the closing line.
The moment: Saturday he types his quote for "Cal folds to a flop bet: 22%" and "Bea opens 41%". Three weeks later a new batch of ClubWPT profile cards lands and the console shows "your quote 22, the close 27: 5 off, and the model that sets your table answers moved with it." Over months a line plots how close his quotes sit to the close. He is a market maker reading a pool, and the skill is readable the way CLV is.
Grows from: the 51 real ClubWPT profile cards and the intake page (research/clubwpt-profiles.*), the pool model behind "vs this table", and the roster of 40 regulars with types. (ROADMAP B: a second rating, how well he reads a pool)
Borrowed from: Pinnacle's closing line as the honest judge of a quote, with CLV as a record of judgement and not of luck.
First slice: One quote (the station's river fold rate) with a plain band, stored dated; when the next batch of cards arrives, the stored number is shown against the measured one with the gap in points.

## I-639 · The night shift · reached independently by 2 people
**The Neta Case** (next)
Pitch: The top strip of the desktop console is a lit glass case holding the flops his PC solved overnight, each tagged with what his own past hands on that kind of flop cost or won him, so he picks the morning's study the way a sushi chef picks the day's fish.
The moment: 7:10 on a Saturday, coffee in hand, Levi wakes the 1920 screen. Six new flops sit in the case. One of them, K-7-2 with two of a suit, glows brightest: "you've played 31 hands on flops like this, −44 BB vs this table." He clicks it and the felt opens on that flop. Three years on, regulars say a console with no case would be a shop with no fish: the morning's catch is the reason they sit down.
Grows from: tools/solve9 morning accept.js and data/club-flop-lib/ (new solved flops each morning, invisible to him today), joined to the per-decision cost in js/ledger.js (ROADMAP F: share of overnight-solved flops he opens within a day, 0 today because he can't see them)
Borrowed from: Sushi apprenticeship: the counter's glass neta case, restocked each dawn from the market, where the chef points the guest to what's best today
First slice: A strip at the top of the desktop Home that lists last night's accepted flops. Each shows the count of his ledger decisions on that flop family and their summed BB cost, labelled vs this table. Clicking one deals a hand on that flop.

## I-641 · Running the operation
**Pick Your Table First** (next)
Pitch: Before he opens ClubWPT, the console tells him which kind of table his current game beats and which kind beats him, from his own copy (the Mimic) played overnight against different line-ups of the regulars.
The moment: Levi reads one card on the 1366 laptop before he logs in: "Your game beats tables with two or more Cals: about +9 BB/100 (could be 2 to 16). It loses with two Kims: about −6." That night he skips a table full of tight regulars without a second thought. Three years on, players say this card made them feel like hustlers for the first time, because a hustler picks his game before he plays it.
Grows from: the Mimic copy-sim and BB/100 band (v140, js/progress.js, data/winrate.json), with the 40-regular roster types (js/roster.js) as the line-ups (ROADMAP C: BB/100 estimate, by line-up, for the line-up he chooses)
Borrowed from: own
First slice: Run the existing Mimic overnight against three fixed line-ups (station-heavy, mixed, reg-heavy). Show the three BB/100 bands on one vs-this-table card that he reads before a session and that is gone once the curtain is hung.

## I-645 · The books
**The Move-Up Desk** (leap)
Pitch: Once he's crushing his stake, the console turns into a career desk that tells him, from his own measured game and the measured pool and rake at the next ClubWPT stake, whether moving up would make or lose money.
The moment: Two years in, Levi opens the desk: "At 5/10: about +7 BB/100 (3 to 11). At the next stake: about +1 (−5 to 7); the pool there calls less on the river." He decides to stay and close one more river leak first, and that feels like an owner's call, not a gamble. Three years on, players say this desk is what turned the app from a teacher into the place they manage a poker career.
Grows from: the Mimic copy-sim BB/100 band (v140), the stake-keyed rake caps in CLUBWPT.md and ClubWPT profile intake, which would need a measured pool per stake. Until that pool exists, the desk says "no pool measured here" and shows no number (ROADMAP E: stakes with a measured pool and an honest BB/100 estimate, 1 today)
Borrowed from: own
First slice: For the one stake measured today, show the Mimic band with rake split out. Add a second stake only once enough profile cards from that stake have been taken in.

## I-654 · Beyond one player
**The Team Principal's Wall** (leap)
Pitch: The console can run a stable of players: a coach (Levi for a friend, or later for his kid) sees each player's sector board side by side and sets their next session plan, which arrives on that player's phone.
The moment: Levi has three columns on his 1920 screen: himself, a friend from the home game, a newer player. The friend's flop row is yellow three weeks running. Levi sets "flop calls warm-up, coach After I act" in that column. The friend's phone opens on it the next evening, and Levi feels the console has turned him from a player into the one running the team.
Grows from: The Sector Board (T13-1), the Pre-Session Report's Suggestion (T13-3), and the existing account / sync layer that already moves a ledger between devices. The coach only sets plans, never grades, and each player's numbers stay their own. (ROADMAP C: players reaching Stage 2; the app's audience grows from one player to coach plus players)
Borrowed from: Football Manager, setting each player's individual training focus from the squad screen and reading the result in the next report.
First slice: A read-only second column showing a shared export's sector board next to his own, plus a "send this plan" link the other phone opens.

## I-655 · The books
**The Wedge** (next)
Pitch: A Home chart draws his decisions priced in BB against the coach's pick on the same hands, and the gap between the two lines is cut into coloured slices, one per leak.
The moment: He opens the console after a session and sees two lines that start together and drift apart: the coach line climbing, his line trailing. The gap is a wedge in eight colours, the fattest slice labelled "calling rivers with bottom pair, 41 BB". He clicks that slice and the drill for it starts. Next week the wedge's newest stretch is visibly thinner at the edge, and he knows the thinning is his.
Grows from: js/ledger.js (per-decision BB cost), js/club-post-leaks.js (the 8 leak types), the empty "Why you're losing" right pane; the wedge is drawn from costs the ledger already stores, no chip results (ROADMAP F: Home pane shows the price of leaks at a glance; B: no number changes)
Borrowed from: HM3/PT4 results graph, the shaded area between the won line and the all-in EV line
First slice: One chart on the existing desktop right pane: cumulative BB for his graded decisions vs the same decisions at the coach's pick, one wedge colour per leak type, tooltip on hover.

## I-658 · The climb on the wall · reached independently by 2 people
**Scrub The Climb** (next)
Pitch: He drags the mouse along his Table Rating line and a number rolls, with the one decision that moved it that day shown under the cursor.
The moment: Hovering across the line he sees the rating roll 1384 ... 1391 ... 1420, and a ribbon beneath marks "leak closed", "exam passed", "check-up". At the jump he parks the cursor and the readout names the decision: "Folded K-K-9 to a turn raise from Cal, saved 12 BB." He clicks it and the hand opens. The line is green over the week he climbed and the console frame holds a faint green edge, red if he slid.
Grows from: js/rating.js and rating-ui.js (rating history per week), exam flags and check-up dots (the "built but barely used" list in essence.md), the ledger (ROADMAP F: Home's rating panel; B: no number changes, only a view)
Borrowed from: Robinhood portfolio line, the line and screen taking the sign colour and the scrubbing number that rolls with the finger
First slice: Rating history drawn at desktop width with a hover readout that rolls digits and a one-line "biggest decision that day" from the ledger, plus an event ribbon underneath.

## I-659 · The people in the book · reached independently by 3 people
**Book Of Business** (stretch)
Pitch: A table of the regulars he plays, each face with how his decisions priced against that player, sorted by who he out-decides and who out-decides him.
The moment: He sorts the roster by "BB per 100 decisions vs this player" and Cal sits on top: "Cal: you take 3.1". He clicks Cal's row and sees his rule against the station, three of his last five calls, and a tag "keep doing it". At the bottom sits Kim in red: "Kim: you give up 2.4, 31 decisions." He thinks: that is where my next dollar is, and he drills against her type.
Grows from: js/roster.js (the 40 regulars and per-player history), the bots from profile cards (type tags STATION / CASUAL), the Table Road rival faces (ROADMAP C: Climb, picks the opponent type to work on)
Borrowed from: HM3 reports, the per-opponent row table you sort and drill into to find who you beat and who beats you
First slice: One sortable table on desktop Home: face, type, hands together, decision BB per 100 when this player was in the pot, with n shown and rows under a threshold greyed.

## I-663 · The climb on the wall
**The Undercut Call** (next)
Pitch: The Interval column stops at "about 7 sessions to Cal" and then names the one leak that, closed, cuts it to 4, so he picks tonight's work like a pit wall calling an undercut.
The moment: Levi opens the console and sees "Cal +157, about 7 sessions" with a thin second line under it: "close river-bottom-pair calls (41 BB) → about 4." He clicks it, the drill starts, and he feels like a strategist who just found the cheaper way past the car ahead. A week later the line reads "about 2", and the 2 came from decisions he made.
Grows from: Table Road's "157 to pass Cal" (js/road.js), weekly rating history (js/rating.js), per-leak BB cost in js/ledger.js and the 8 leak types in js/club-post-leaks.js; the shorter estimate is gap / (mean gain + that leak's priced cost turned into rating), vs this table only, and it shows only when the ± band keeps the order clear (ROADMAP C: rival passes per month)
Borrowed from: I-648 + I-655 (CROSS)
First slice: Under the top rival in the existing list, one line: the priciest leak by BB and the sessions-to-pass estimate if its cost went to zero, or "too close to call."

## I-666 · Running the operation
**The Surprise Audit** (stretch)
Pitch: A leak with a hired manager gets audited without warning: one spaced hand from that leak turns up in a normal drill, and if he misses it the manager is fired and the minutes come back.
The moment: Two weeks after hiring a manager for river stations, a hand slides into his warm-up unlabelled. He folds correctly and a stamp lands on the board: "Audit passed. Manager kept. 5 minutes stay yours." He feels like an owner whose floor runs without him. The one time he misses, the unit goes amber again and the plan says 24 minutes, and he knows exactly why.
Grows from: the 8 drill-backed leak types and the leak-closed moment, Today / Warm-up schedule, the hire-a-manager board; audit spacing follows the existing spaced-repetition intervals and the verdict is one graded decision, never a streak for showing up (ROADMAP C: Climb, daily minutes fall as leaks close and stay closed)
Borrowed from: I-657 (PUSH)
First slice: For each closed leak, insert one unlabelled hand of that type into Warm-up at 3, 7 and 21 days; a miss reopens the leak and adds its minutes back to Today.

## I-671 · Leaks as readouts
**Leak Chains** (leap)
Pitch: The console reads the order of his mistakes, which leak tends to follow which within the next few decisions, and draws his tilt as a chain diagram, so he learns his own spiral before he sits down.
The moment: Saturday morning Levi sees a diagram of eight leak nodes with arrows between them, and one fat red arrow: "After a big river call that lost, your next 10 decisions overfold the turn 2.3x as often. 14 times in 30 days." He has felt that spiral for years and never seen it counted. He writes one rule on the pre-session card ("after a lost river call, sit out one orbit") and the next week the arrow is thinner, because the cost really did fall.
Grows from: js/ledger.js already holds every graded ClubWPT decision in order, with its time, leak type (leakOfPost), mistake flag and lossBB, and the hand result is stored with each hand. A conditional rate (P(leak B in the next k decisions | event A) vs his base rate of B, with a Wilson band) needs no new data, just a join nobody has run. It's shown only after a session, never as a live prompt. It changes the project from grading single decisions to reading a session's dynamics. vs this table only. (ROADMAP C: BB lost per decision in the families that follow a trigger)
Borrowed from: own
First slice: A script prints the top three "A then B" pairs from his ledger where B's rate after A is above its base rate by more than the band, and shows the strongest one as a single arrow card on the console.

## I-675 · The people in the book
**Past Performances** (next)
Pitch: Each regular gets a Racing Form style line on the console: a face, his type, and the last ten hands he played against that name drawn as ten small dots, green where his decision was right and red where it cost him.
The moment: Thursday night is tomorrow. Levi scans a strip of seven faces and sees Cal's line: six green dots in a row, then two reds. He reads it the way a handicapper reads a horse: Cal is a station, and Levi is on a streak of calling him right, but the last two reds were both thin river bets. He clicks the second red and lands on that hand.
Grows from: the 40-regular roster and per-player history in js/roster.js, per-decision right/wrong with BB cost in js/ledger.js, painted faces. Dots show his decision grade only, never the cards' result, and under ten hands the line is shorter, never padded. (ROADMAP F: face score, a person-shaped read he can parse in one glance)
Borrowed from: Daily Racing Form past performances, one fixed-shape row per runner of its last starts, read in a second.
First slice: One strip on desktop Home: faces of the regulars he has met, each with up to ten dots from his last graded decisions in hands where that name was in the pot.

## I-679 · Beyond one player
**The Backer's Letter** (next)
Pitch: Once a month the console writes one plain page a backer could read: what Levi studied, what he fixed, what his rating did, and what it cost him per 100 hands before and after, with every number from his own ledger.
The moment: End of the month, his brother, who staked him in a home game years ago, asks "so is it working?" Levi presses one button and the page opens: his rating moved, three leaks closed with their BB price, the BB/100 band, and one hand he used to lose and now wins. It reads like a makeup statement from a staking deal, and he feels like a pro with a backer to answer to. He reads it aloud; no number there came from showing up.
Grows from: the rating history (js/rating.js, js/rating-ui.js), the leak ledger priced in BB (js/ledger.js, js/club-post-leaks.js), and the BB/100 estimate with its band from data/winrate.json (js/progress.js). It shows only measured moves and states a band when one is wide. (ROADMAP B: the BB/100 estimate and rating band shown as a monthly statement)
Borrowed from: Poker staking makeup statements, where a backer receives a plain sheet of the player's results against the deal; and a racing syndicate's monthly report to owners.
First slice: One printable page for the last 30 days: rating start and end with band, leaks closed with BB, one hand turned from wrong to right, and the BB/100 band; no sharing, no account.

## I-682 · The console's frame
**Box Box: Table Slides In** (next)
Pitch: Launching the in-app table doesn't leave the console: the console folds into a 260px pit-wall strip on the left, the table takes the rest of the screen, and when he ends the session the strip's numbers fly back into their home tiles.
The moment: At 1920 he presses P. The console slides left and narrows to a 260px column with four readouts: tonight's one target leak ("Big bets with one pair: 0 of 3 right tonight, cost 4.2 BB"), hands, net BB, and rating change. The table plus its docked coach fill the other 1660px, the same layout that already works. At 1366 the strip turns into a 44px bar across the top. When he presses Esc, the four numbers fly to their tiles on the console and that tile's "after" line lights up, so the walk from the table back to his books is one animation. The target-leak readout answers one question: is tonight's drilling sticking at the table, or should he stop playing and run five drill spots on it?
Grows from: the docked coach beside the table (BACKTRACK "What survives"), the THIS SESSION box (Hands / Net / Accuracy / Assisted) in today's left rail, rebindable keys in js/keys.js. This is only the practice table in the app, never ClubWPT. (ROADMAP F: screens he passes through between the console and his first graded decision, and back, 0 page loads)
Borrowed from: the Football Manager match-day screen. The pitch is the mode, the widgets you chose stay around its edge, and at full time the same screen turns into the match report without a page change.
First slice: one CSS state on the console root (console / table) with the 260px strip holding only the four readouts, plus the fly-home animation for the net BB number on Esc.

## I-683 · The console's frame
**Grid, Flag, Debrief** (stretch)
Pitch: The console keeps one fixed 12-cell grid but has three phases, "before a session" (the Grid), "just after" (the Flag) and "the morning after" (the Debrief), and each phase moves a different tile into the 2x2 hero slot top-centre, while every tile keeps its own home cell.
The moment: At 1920 the grid is 4 columns × 3 rows of 440×300 tiles, and the 2x2 hero slot is top-centre at 900×620. Before he plays (the Grid), the hero is the target leak plus the warm-up button. Rivals and the rating stay in their cells, at small size. Within an hour of his last graded decision (the Flag), the hero is the session tape for tonight, with the night's best decision pinned on it and the rating move "+18 → 1258". The next time he opens it after 5 a.m. (the Debrief), the hero is what the overnight solves changed: "Your PC solved 6 new flops; 2 of your old answers got re-priced." A thin phase badge sits in the corner like a race-control message: GRID / FLAG / DEBRIEF. At 1440 the grid drops to 3 columns and the third-row tiles become chips. At 1366 it's 3×2 plus the hero, and nothing else. Whichever tile is in the hero slot answers the question of that moment. Nothing on it is general.
Grows from: the after-session moment on Home (v114), Warm-up (pre-session), tools/solve9 morning arrivals, the per-decision ledger timestamps that tell the console which phase it's in. Tiles placed: Session Tape, Assistant's Pre-Session Report, The Sector Board from other cards (ROADMAP F: questions answered by the hero tile per phase, one each, and clicks to the phase's one action, ≤1)
Borrowed from: F1 race weekend's fixed phases (grid, chequered flag, parc fermé debrief) and FM's match-day screen changing from pre-match team talk to match to match report on the same frame.
First slice: phase detection from the ledger's last-decision time plus the clock, and only the hero slot swapping between three existing tiles. The other cells stay static.

## I-685 · The console's frame
**The Production Line** (leap)
Pitch: The whole console becomes his poker operation drawn as a factory line running left to right: decisions in, leaks found and priced, leaks worked in drills, leaks closed, rating out. Each belt shows what it made and what it used this week, and the slow belt lights up as today's job.
The moment: At 1920 the screen holds five stations, each 340px wide, joined by belts: GRADED (412 decisions this week) → FOUND (3 leaks priced, 11.8 BB/100) → WORKED (38 drill spots on them) → CLOSED (1 leak, "0.9 BB/100 back") → RATING (1258 ±60, stage 2). Each belt carries two thin lines, made and used, Factorio-style. This week the FOUND → WORKED belt is backed up: 3 leaks found, only 38 spots drilled. That belt pulses amber, and the one big button under it says "Work the pile: 12 spots on Big bets with one pair." A fifth input feeds in from above: the overnight solves ("6 flops solved, 31 more spots can now be graded"). He looks at it like a man running a shop, sees where his own process stalls, and clears it. At 1366 the line wraps to two rows, and the stalled belt always stays on screen.
Grows from: the ledger (graded decisions), js/club-post-leaks.js and js/shape.js (leaks found and priced), drills and Ladder rungs (worked), the leak-closed moment (closed), js/rating.js (output), and tools/solve9 plus the trust gate (the input that adds gradable spots). Every number already exists, and only their arrangement as flows is new. (ROADMAP C: days a found leak sits undrilled, and leaks closed per week)
Borrowed from: Factorio's production statistics window. Each item has produced and consumed lines over switchable time windows, and the bottleneck is wherever consumption falls behind production.
First slice: three stations (GRADED → FOUND → WORKED) with this week's counts and one amber belt where drilled spots per found leak fall below a fixed bar. Its button starts that drill.

## I-691 · The books
**Restated Earnings** (stretch)
Pitch: When an overnight solve arrives and re-prices a spot he already played, the console shows the old and new price as a restatement, and the net moves with the news.
The moment: Levi opens the console at 7 AM and sees a quiet ticker: "Overnight solve landed: K-7-2 three-way. 6 of your old hands re-priced. Net +2.3 BB restated." One of those spots flips from "mistake" to "you were right all along" and he sees the line step up. He reads it like a trader whose position got a better price overnight, and he trusts the grades more because they admit when they change.
Grows from: tools/solve9/ and data/club-flop-lib/ (new solved flops arrive each morning, invisible to him today) and the stored per-decision BB cost; the original grade is never overwritten, and the restatement is a second column with its solve date, so nothing he earned is faked (ROADMAP A: answers he can trust, and the app owning its own corrections)
Borrowed from: company earnings restatements: a filing shows "as originally reported" next to "as restated", and the change is the story
First slice: After each morning's accept.js, list ledger decisions in the newly solved spots, show old and new BB cost side by side with the net change, and keep the old value untouched in the record.
