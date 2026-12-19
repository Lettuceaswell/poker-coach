# Branch: Leaks as readouts

# next

## I-593 · Leaks as readouts
**Decision Grade Heatmap** (next)
Pitch: A grid of your decisions by street and position, colored by average grade, so strong and weak zones show at a glance.
The moment: A cold red cell in the river column catches your eye and tells you where to look first.
Grows from: the desktop home screen (ROADMAP F: desktop legibility)
Borrowed from: own
First slice: A 4-by-6 colored grid of average grades by street and position.

## I-608 · Leaks as readouts · reached independently by 3 people
**The Ticker Tape** (next)
Pitch: A strip across the top of the console lists each of his leaks like a stock, with its price in BB per 100 decisions and how it moved since he last sat down.
The moment: The strip reads "CALL FLOP NO PAIR 3.1 ▼0.6 · RIVER OVERFOLD 1.4 ▲0.1 · BIG POT SIZING 0.9 ▬". The first one is green and a little taller than the rest, because he fixed it on the phone on Tuesday. He feels like a trader whose position just came in, and the one red tick tells him what to chase today.
Grows from: the leak pricing and eight leak types in js/club-post-leaks.js and js/shape.js, and the per-decision BB cost in js/ledger.js. Price is his average BB given up on that leak's spots over his latest 100 decisions of that type, and the move compares it with the same window at his previous visit, so only decisions can move it. (ROADMAP F: Why-you're-losing total in BB; also C)
Borrowed from: own; the shape is a market ticker, and the moves-since-last-time arrows are Strava's "vs last week" deltas.
First slice: One row of eight tickers on the desktop Home computed from the ledger window, with the previous visit's value stored beside each, arrow and colour only.

## I-616 · Leaks as readouts
**Riffle the Leaks** (next)
Pitch: Each priced leak on the console is a short stack of chips, tall for a costly leak, and running the cursor across the stacks riffles them up like a thumb across a deck.
The moment: Levi drags the mouse slowly left to right over his eight leak stacks. Each chip in a stack lifts and drops a few ms after the one before it, a little clatter that gets lower in pitch where the leak costs more BB. The tallest stack is the one that gets the longest, deepest riffle, and he can feel "that one is big" before he reads a number.
Grows from: The 8 leak types priced in BB (js/club-post-leaks.js) and "Why you're losing" in the right pane that today says "No leaks yet". Chip count is the BB price rounded to the nearest whole BB; a closed leak is an empty felt ring. (ROADMAP F: face score P1, currently 4.0)
Borrowed from: Balatro: the hover lift and settle wobble on every card, applied to each chip with a staggered delay.
First slice: Render the leak list as stacks (1 chip = 1 BB, max 12 shown with a "+" cap), hover triggers a staggered translateY and a short tick from the sound library, pitched down by cost.

## I-624 · Leaks as readouts
**The Session Tape** (next)
Pitch: A Lichess-style advantage graph for a whole session, one point per graded decision, with mistakes as coloured dots, hover to scrub and click to open that hand.
The moment: After a bad Saturday he opens the console and sees one long line drifting down from the left, with three red dots. Two sit close together at the 22nd and 23rd decisions, the same spot family, back to back. He hovers the first, the hand appears as a small felt in the corner with his line and the coach's, and he sees the pattern in four seconds that a list would have hidden. The graph shows cost in BB, not chips won, so a lucky night with two red dots still shows two red dots.
Grows from: js/ledger.js per-decision BB cost and assisted flag, the Hands this session box and the Hand review screen. (ROADMAP F: decisions he can see priced at one glance)
Borrowed from: Lichess analysis board: the advantage graph under the board with mistake dots, hover scrub and click-to-jump. Also Stockfish eval bar: the scale is squashed so small swings near even are visible.
First slice: One session's ledger as a line plus dots at three plain sizes (small slip, mistake, big mistake) with BB thresholds written on the legend; hover shows hand, click opens the existing Hand review.

## I-647 · Leaks as readouts
**The Sector Board** (next)
Pitch: The console's centre tile is an F1 timing board where each row is a kind of poker spot and each cell is coloured purple, green or yellow by how his last session compared with his own record there.
The moment: Thursday, 6:40 pm, Levi sits at the 1920 screen before logging into ClubWPT. Twelve rows (preflop open, flop multiway facing a bet, turn barrel, river call...) and one row, "Turn: facing a bet, 3+ players", glows yellow at 41 BB lost per 100 spots against his green 22. He doesn't need to read anything else. Tonight's warm-up is that row.
Grows from: The per-decision ledger with BB cost (js/ledger.js) grouped by the spot types that already carry spot-type ratings, shown "vs this table" only, with a separate Balanced board one key away and never merged. Purple = beat his own best 100-decision stretch in that family, green = better than his 30-day median, yellow = worse than it by more than the band. (ROADMAP F: decisions graded per visit on the weakest family, via the warm-up he picks)
Borrowed from: F1 timing screen, per-sector purple / green / yellow, so one slow sector shows even when the lap time looks fine.
First slice: A static board of the 8 leak types x last session, coloured against his 30-day median, with the yellow row's "Warm up this" button.

# stretch

## I-603 · Leaks as readouts
**Strengths Against The Button** (stretch)
Pitch: Every leak spot is sorted into two console columns, "Where you beat the button" and "Where the button beats you", by comparing his right-answer rate with the best result from pressing fold, call or bet every time in those same spots.
The moment: Two columns of navy cards fill the middle of the war room. On the left, green margins: "River folds: you 78%, best button 61%, you beat autopilot by 17". On the right, one card in amber: "Multiway c-bet: you 52%, always-check 58%. A robot beats you here." Levi feels like a strategist reading his own desk. The left column is what his edge is made of, and the right column is the one place a robot would do better, so that's where tonight's drill goes.
Grows from: pc-leakstate-v1 stores one letter per ClubWPT chance where bit 0 = he was right and bits 1–3 = whether the fold / call / bet one-button policy was right on that same spot. The ledger also keeps pol {fold, call, bet} and polN per hand, and exams.js stamps the best one-button score on each check-up. Stage 3's "positive skill line on 2 families" is computed from this, but he never sees the margins. (ROADMAP C: leak families with a positive skill line, the stage 3 gate)
Borrowed from: Lichess puzzle dashboard, its two columns, "Strengths" and "Improvement areas", sorted from the same per-theme numbers.
First slice: Decode the letter strings for his open and closed spots into margin-vs-best-button with Wilson bands, then render the two columns on desktop, hiding any spot under 20 chances.

## I-604 · Leaks as readouts
**Your Habit Code** (stretch)
Pitch: The console gives him a short type code that says which beginner habit his table mistakes come from most: the strength rule, the passive button, always-call or the smallest bet.
The moment: After his 200th graded ClubWPT spot, a card flips over on the console: "Your code: PC, Passive + Caller." Under it are two plain lines: "41% of your misses were the check/fold button. 27% were calling when the bet was right." Levi laughs, because that's exactly how he plays when he's tired. Three weeks later the card flips to "PS" and the share bars show the passive habit shrinking, and he can see himself changing.
Grows from: tools/rate-spots.js rates every spot by four named beginner habits (hand-strength rule 35%, passive button 35%, always call/check 15%, smallest bet 15%), and why.js liveRating() rebuilds those four habit picks for any stored table decision from rec.br.opts and rec.hclass. A stored mistake whose chosen action equals a habit's pick gets that habit's letter. This is about his habits, not the pool-type shape in shape.js ("you play like the station"), and it's vs this table only. (ROADMAP C: which drill family Today serves; F: "What did I do wrong?" answered in one look)
Borrowed from: Spotify Wrapped, the Listening Personality card: a letter code built only from your own play, one plain sentence per letter.
First slice: A script tags his stored mistakes by habit and prints the shares. If one habit holds 30% or more of 50+ misses, a single code card goes on the console.

## I-642 · Leaks as readouts
**The Embusen** (stretch)
Pitch: The middle of the console is the 8-max table seen from above, with all his graded decisions drawn as footprints by seat and street, laid over the faint footprint pattern of a player who passes the Stage-3 exam, so he sees where his walk leaves the line.
The moment: A year in, with 4,000 decisions behind him, Levi glances at the 1920 console. His footprints follow the faint gold pattern everywhere except one patch: from the big blind, on the turn, they wander far off it in red. He doesn't read a word; the shape tells him. Three years on, players say they read their whole game like a karate teacher reads feet, before anyone looks at the hands.
Grows from: the per-decision ledger (seat, street, BB cost) in js/ledger.js and the shape numbers in js/shape.js, with the target pattern taken from gauge v9's simulated improver who passes exam 3. One view is vs this table and one is Balanced, never on the same floor (ROADMAP C: leak types closed toward Stage 3's "all 7 closed")
Borrowed from: Karate kata: the embusen, the fixed floor line each kata traces (Heian Shodan's I-shape), which the teacher checks a student's footwork against
First slice: A seats-by-streets grid of his BB lost per 100 decisions, vs this table only, drawn as footprints on the felt, with the passing improver's same grid drawn in faint gold underneath.

## I-652 · Leaks as readouts
**The Telemetry Trace** (stretch)
Pitch: His decision cost is laid out like a lap trace, with pot size along the bottom instead of track distance, and his best month's trace overlaid, so he sees which part of the "track" he loses time on.
The moment: Two lines on navy: last week's in white, his best month's in green. They match until pots pass 40 BB, then white climbs off the green. The readout says "You lose 2.1 BB per decision in big pots that your best month didn't." Tonight's drill filter becomes "pots over 40 BB". It feels like reading a sim-racing delta: braking too early into turn 9, and you know exactly where.
Grows from: The ledger's BB cost per decision plus the pot size recorded on every graded spot (the "Pot 186 BB · river" line in the hand list), vs this table only. The drill picker already filters by spot, and this adds a pot-size band. (ROADMAP C: BB lost per decision in big multiway pots)
Borrowed from: Sim-racing telemetry (MoTeC-style), the delta trace against a reference lap plotted by track distance.
First slice: A static two-line chart (last 7 days vs his best 30-day window), bucketed by pot size, with a "Drill this band" button on the widest gap.

# leap

## I-669 · Leaks as readouts
**Normal For Your Rating** (leap)
Pitch: Every leak on the console is labelled either "every 1250 player does this" or "only you do this", by checking his misses against the 4,000 simulated learners the app already uses to rate spots.
The moment: Levi opens the console on a Sunday and sees his eight leaks split down the middle. On the left, in grey: "River overfold: most players at 1250 miss this too. It fades as you climb." On the right, one card in amber with his face on it: "Multiway c-bet with no pair: players at your rating get this right 64% of the time, you 31%. This one is yours." For the first time a leak isn't proof that he's bad. It's a fingerprint, and he knows which one to hunt.
Grows from: tools/rate-spots.js already simulates a learner population: a learner rated R knows a spot with p = 1/(1+10^(-(R-1800)/400)), and otherwise answers with one of the four named beginner habits. That gives an expected right rate for every spot at every rating. Put his Table Rating (pc-rating-v1) and his per-leak ledger counts (js/ledger.js leaks{}) beside it and each leak gets an expected-vs-actual gap with a Wilson band (shape.js wilson). This is vs this table only, with the Balanced view on its own board. It changes what a leak is: from "anything you miss" to "what you miss more than your level predicts", so the drill queue goes to his own leaks first and the stage-typical ones get fixed by climbing. The labels say plainly that the crowd is simulated until real players exist. (ROADMAP C: which leak family Today serves; B: leak priced against expected-at-rating)
Borrowed from: Lichess puzzle dashboard, which compares performance per theme against your own rating instead of in absolute terms. Spotify Wrapped's "you vs other listeners" population framing.
First slice: A script reads his stored ClubWPT graded spots, replays the simulated learner at his current rating on those same spots, and prints expected vs actual right rate per leak type. Any leak more than its band below expected gets the amber "only you" card on the console.

## I-670 · Leaks as readouts
**Where It Breaks** (leap)
Pitch: Leaks stop being "open" or "closed": each spot family shows the exact spot difficulty where his play breaks, like a load test, and closing a leak means pushing that break point higher.
The moment: The console's middle wall is eight vertical gauges, one per spot family, all on the same 800–2200 spot-rating scale. Each has a white tick where he still gets half the spots right and a red crack above it. "Thin value bets: holds to 1460, breaks at 1520." After a week of drills he comes back, the tick has moved up 70 points, and the old crack mark stays on the gauge as a faint scar. He feels like an engineer reading a stress test on his own game.
Grows from: every pc-rating-v1 log row stores ok and sr (the spot's rating from data/spot-ratings.json), and the spot id maps to a family through leakOfPost in js/club-post-leaks.js. Fitting the same Elo curve rate-spots.js uses (P(right) = 1/(1+10^((D−R)/400))) to his rows in each family gives the difficulty D50 where he's right half the time, with a band from the Fisher information. That's a different kind of number from a per-family rating: it's a ceiling on the difficulty axis, and it never "closes". It replaces the binary leak-closed moment with a break point that keeps rising all the way to Stage 5. vs this table and Balanced have separate walls. (ROADMAP B: leak strength measured as a break point; C: stage 3 "leak families closed")
Borrowed from: Lichess puzzle dashboard (per-theme performance on the rating scale). Engineering load testing: the yield point marked on a stress–strain curve.
First slice: Compute D50 ± band per family from his rating log, hiding families with under 30 rows, and draw eight static gauges with the tick and band on the desktop.

## I-671 · Leaks as readouts
**Leak Chains** (leap)
Pitch: The console reads the order of his mistakes, which leak tends to follow which within the next few decisions, and draws his tilt as a chain diagram, so he learns his own spiral before he sits down.
The moment: Saturday morning Levi sees a diagram of eight leak nodes with arrows between them, and one fat red arrow: "After a big river call that lost, your next 10 decisions overfold the turn 2.3x as often. 14 times in 30 days." He has felt that spiral for years and never seen it counted. He writes one rule on the pre-session card ("after a lost river call, sit out one orbit") and the next week the arrow is thinner, because the cost really did fall.
Grows from: js/ledger.js already holds every graded ClubWPT decision in order, with its time, leak type (leakOfPost), mistake flag and lossBB, and the hand result is stored with each hand. A conditional rate (P(leak B in the next k decisions | event A) vs his base rate of B, with a Wilson band) needs no new data, just a join nobody has run. It's shown only after a session, never as a live prompt. It changes the project from grading single decisions to reading a session's dynamics. vs this table only. (ROADMAP C: BB lost per decision in the families that follow a trigger)
Borrowed from: own
First slice: A script prints the top three "A then B" pairs from his ledger where B's rate after A is above its base rate by more than the band, and shows the strongest one as a single arrow card on the console.

## I-672 · Leaks as readouts
**Your Dot On The Pool Map** (leap)
Pitch: The console draws the whole ClubWPT pool as a map, the 40 regulars and five rivals placed by how they play, and Levi is one more dot with a trail of where he was each week, so he can watch himself leave the station corner and walk toward the regs.
The moment: A navy map with soft regions: STATION bottom left, MANIAC top right, NIT bottom right, REG in the middle, and 45 small painted faces scattered through them. His own face sits in the station region with a dotted trail behind it that starts deep in the corner from his first week. This week's dot has just crossed the border, and Cal's face is now behind him. He's no longer the student being graded. He's a player in the same pool, read by the same instruments he uses to read them.
Grows from: js/shape.js already measures his whole-game shape against the pool types ("you play like the station"), the pool types carry action mixes (tools/rivals-rate.json: fold/bet/check/call/raise per type, each with a rating), and js/roster.js gives the 40 regulars a type and history. Place every type and regular by the same two shape axes (how often they put chips in, how often they fold to a bet). He gets a weekly point from the ledger window "days 7", and the trail is the stored weekly points. Only real computed shapes are used, and it's vs this table only. (ROADMAP C: shape distance to the "reg" type, a Stage 3 proxy)
Borrowed from: own
First slice: A static scatter of the six pool types plus his current shape on the two axes, with his last four weeks as a trail, faces as markers.

## I-673 · Leaks as readouts
**The Plumbing** (leap)
Pitch: The console draws where his BB actually leaves, as a flow diagram from the four beginner habits through the eight leak types to the total, so he fixes the pipe and not the drips.
The moment: Thick bands run from left to right across the 1920 screen. "Passive button" on the left splits into three leaks (thin value, multiway c-bet, pot control) and carries 11.2 of his 19 BB lost per 100 decisions. "Always call" feeds just one. Levi sees that three of his "leaks" are one habit wearing three hats, presses Drill The Pipe, and the next set mixes all three spots with one rule. A week later the whole left band has thinned, and three leak prices dropped at once.
Grows from: js/club-post-leaks.js already gives each stored mistake both a leak (leakOfPost) and a habit (habitOf / spotHabit, the same four habits rate-spots.js uses), and the ledger prices each one in BB. The flow is just those two labels counted and weighted by lossBB. The leap is changing the training unit: drills stop being picked per leak and get picked per habit, interleaved across the leaks it feeds, so one fix can move several prices. I-604 (the Habit Code) is a type card. This is the console's map of money and a new unit of training. vs this table only. (ROADMAP C: BB lost per 100 decisions across the habit's leaks; F: "What did I do wrong?" in one look)
Borrowed from: Charles Minard's 1869 map of Napoleon's Russian campaign, where the band's width is the quantity, and you watch it thin as it goes.
First slice: A static two-column flow (four habits → eight leaks) sized by his BB lost, plus a "Drill the pipe" button that serves the existing drills of the biggest habit's leaks, interleaved.

## I-674 · Leaks as readouts
**Taper For The Exam** (leap)
Pitch: Stage exams and the weekly check-up stop being something he just shows up for: the console shows each leak's form (long-term fitness minus recent fatigue) and tells him the day his form peaks, so he books the exam like a race and tapers into it.
The moment: Wednesday night the console's form chart shows two lines per family, a slow blue "fitness" and a fast pink "fatigue" from last weekend's grind, and the gap between them is climbing toward zero. A small flag reads "Form peaks Friday. Book the Stage 3 exam then; drill lightly until." He books it, does two short sets, and on Friday sits the frozen exam feeling like an athlete on race day, not a kid cramming.
Grows from: pc-rating-v1's log gives a time-stamped right/wrong stream per family, and Strava's model (42-day and 7-day exponential averages of the error cost per decision in BB, form = fitness − fatigue) runs on it as is. The exams are frozen in js/exams.js and the check-up is held-out, so nothing about the grade changes. Only when he chooses to take them changes, and the console then checks whether the predicted form matched his exam result, so the model is graded too. vs this table only. (ROADMAP C: exam pass rate at first attempt; B: form forecast vs exam result)
Borrowed from: Strava Fitness & Freshness: fitness and fatigue as two moving averages of training load, form as their difference, and the taper before a race.
First slice: Compute 42-day and 7-day averages of his BB lost per decision across all families, draw the two lines and their gap, and flag the next day the gap is forecast to turn positive if he drills lightly.
