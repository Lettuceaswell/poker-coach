# Branch: The morning after

# next

## I-002 · The morning after · reached independently by 2 people
**Morning-after leak recap** (next)
Pitch: After a losing night, Home opens with the three costliest leaks from that session, each with a one-tap drill.
The moment: Over coffee he sees the exact three spots that cost money, not a wall of stats.
Grows from: Drills on costliest leaks, the overnight solver, per-decision grading.
Borrowed from: Strava
First slice: One card on Home after any net-loss session: top three leaks and a "drill this" button for each.

## I-030 · The morning after
**Form before you sit** (next)
Pitch: Before he sits down, a single "form" line compares the BB he gave up per decision this week with his 6-week average, so he knows whether his game is sharper or rustier than usual.
The moment: Thursday, 8:40 pm, phone on the couch before he opens ClubWPT. The warm-up's last card reads "Form: sharper than usual. This week you give up 0.6 BB a decision, your 6 weeks 0.9 BB." Two lines on a small chart, the short one under the long one. He sits down knowing that his edge is real this week and not just hope.
Grows from: The js/ledger.js windows {window:'days', days} and the per-day retired totals in pc-ledger-v1 (n, m, bb for each day) give BB lost per graded spot by day. Apply Strava's two decaying averages to that series. It is shown on the Warm-up (js/warmup.js) and never during a hand. (ROADMAP C: BB lost per graded spot, the climb's rate)
Borrowed from: Strava Fitness & Freshness: Fitness (about 42 days) and Fatigue (about 7 days) are decaying averages of one log, Form is the gap between them, and the athlete adds nothing new.
First slice: A small chart on the Warm-up's last card: the 7-day and 42-day lines of BB lost per graded spot, plus one sentence, shown only once 14 or more days have graded spots.

## I-053 · The morning after
**Ripening Shelf** (next)
Pitch: Each spot he missed and then fixed sits in one of four shelf slots with a visible clock (1, 3, 7, 16 days), and opening it at the ripe moment is a recall test that stamps "Held" if he gets it right.
The moment: Thursday 7 a.m., Levi opens the app and slot two has a soft glow: a missed flop fold from Monday, ripe at day 3. He taps, the spot appears with no hint, he folds, and the slot stamps "Held 3 days" and slides the spot to the 7-day clock. A miss only restarts the clock, quietly, no red.
Grows from: the Quiz 1/3/7/16-day schedule and the Today "Fixed it: 2 returns you missed before, now right" line, shown as a shelf on Home above the road (ROADMAP F: graded spots right, 49% all-time, via earned retention)
Borrowed from: Clash Royale chest slots: four fixed slots, each with a visible countdown that you check on waking.
First slice: A four-slot strip on Home fed by the existing quiz due dates; tap a ripe slot to open that one spot; "Held N days" stamp on a right answer.

## I-054 · The morning after
**One Hand, One Try** (next)
Pitch: Every morning one spot, rated just above him, is waiting for a single answer, and a Wordle-style grid of his last 28 mornings builds up on Home.
The moment: Levi, coffee in hand, taps the single card on Home, sees a river spot, answers once, and the day's square turns green with a little number (the spot's rating, 1420). Over a month the grid fills in colour and he can see the squares get taller in difficulty while the greens stay.
Grows from: spot ratings (shown only as one line on reveal today) and the edge-serving in Today (ROADMAP C: Table Rating, steered by spot difficulty)
Borrowed from: Wordle: one puzzle a day and the spoiler-free colour grid of how it went.
First slice: Pick the day's spot from existing spot ratings (rating = his +60); one answer, one coloured square stored per day; no streak shown, only the grid.

## I-061 · The morning after
**The Cut-Up Reel** (next)
Pitch: Opening the app the morning after plays his own in-app decisions regrouped by situation, as short clips in a row.
The moment: Levi opens it at 8 a.m. and sees "Facing a flop bet, 3 players: 5 clips." Each clip is just the board, the bet and his choice, trimmed to the decision, and it auto-advances. By the third one he says out loud that he keeps calling with a pair of eights, and the pattern is the lesson.
Grows from: the per-decision ledger (js/ledger.js) and the "WHAT YOU MISSED" rows on the Today set-end screen (ROADMAP F: first-minute value, Friction score)
Borrowed from: NFL Monday film cut-ups by situation, clips trimmed snap-to-whistle
First slice: One reel for his single costliest situation type from the last session, 4 to 6 clips, no grades shown until the reel ends.

## I-062 · The morning after
**Right First** (next)
Pitch: The morning-after screen always opens with the best decision he made in the last session, then one thing to change, in that order.
The moment: He expects a list of sins. Instead the first line says "Best call: folded 9-high on the turn facing 10.5 BB, saved 6 BB," then "One change: flop calls with no pair." He leaves with a plan and not a scolding.
Grows from: "Biggest move" and "Biggest miss" lines on Today's set-end card (ROADMAP F: reward after a bad night)
Borrowed from: Hansei, the reflection that names what you did well and ends in one next action
First slice: Reorder the existing biggest-move line above the miss, and add a single "One change" line taken from the top leak.

## I-064 · The morning after
**The Box Line** (next)
Pitch: Every session ends with one fixed-order footer line of tiny facts that he can compare day to day.
The moment: At the bottom: "Hands 41 · Flop calls 9 (6 missed) · Folds 12 · Showdowns 7". The next morning it reads "Flop calls 6 (3 missed)" and he sees the drop without a chart.
Grows from: "7 right today / 1 day in a row" tiles on the set-end screen (ROADMAP F: legible progress)
Borrowed from: Newspaper box score footnote line in constant order
First slice: Four counters in the same order, stored per session, shown with yesterday's beneath.

## I-103 · The morning after
**Before → now when leaving the table** (next)
Pitch: Leaving the ClubWPT table shows one postflop scorecard and what moved since he sat down.
The moment: He taps back after 40 hands and sees "flop calls: 6 right of 8, up from 4" before Home.
Grows from: the table exit and per-leak chances (tester-swarm B-080) (ROADMAP C: graded results he actually sees)
Borrowed from: own
First slice: a one-screen recap on table exit with the top leak's before → now.

## I-115 · The morning after
**Try 1 next to try 212** (next)
Pitch: The morning after his signature spot finally earns "That's how it's made", the reel plays only two clips: his very first try at that spot and the one that closed it, side by side.
The moment: 8 a.m. The reel opens with no title. On the left is November's first table hand: a decent pair facing a big flop bet with 3 players in, red, -4.2 BB. On the right is last night's unseen version, green. Each clip shows only the board, the bet and his choice. Nothing else plays. Five months fit into two frames, and he sends it to a friend.
Grows from: I-097's tally strip and its one closing sentence, played through I-061's morning reel. Both clips come from the stored ledger (js/ledger.js), with no new grades (ROADMAP F: first-minute value on the day after a leak closes)
Borrowed from: CROSS I-097 + I-061
First slice: When the top leak's "closes at 31 of 35" bar is met by table decisions, set a flag. The next app open shows a two-clip reel: the earliest and latest ledger entries for that spot family.

# stretch

## I-056 · The morning after
**Your Week Film** (stretch)
Pitch: Monday morning Home offers a five-card swipe story of last week built only from the ledger, told against his own previous four weeks.
The moment: He swipes: "Flop calls with air cost 61 BB per 100 hands, down from 94", "Tuesday you played like the station, Thursday like a nit" (the shape numbers), "The one that fooled you twice", "You passed Cal on Wednesday", and one line of what next week's Today leans toward. The last card is empty on purpose: "No more to read. Go play."
Grows from: the per-decision ledger (js/ledger.js) and the shape numbers (js/shape.js), both "rarely shown as a story" (ROADMAP F: Table Rating trend, shown as a weekly story)
Borrowed from: Strava's weekly story: compare to your own recent weeks, short swipeable cards, one standout stat per card.
First slice: One card only, "cost per 100 decisions this week vs your last four", on Monday's Home; add the other four cards later.

## I-063 · The morning after
**Chosen Benchmark Bars** (stretch)
Pitch: He picks who to be measured against (a Stage 3 player at this table) and sees BB gained or lost by street against that player.
The moment: Flop bar is red, river bar is green, and one is labeled "Biggest chance: flop calls, +9 BB". He sees that the night was not all bad, only one street was.
Grows from: Leak pricing in BB (js/shape.js) and the stage ladder (ROADMAP B: Table Rating by street)
Borrowed from: Arccos strokes gained, ranked by category against a chosen benchmark handicap
First slice: Three bars (preflop, flop, turn-river) versus the Stage 2 average, from stored ledger costs.

## I-108 · The morning after
**Fog that your hands clear** (stretch)
Pitch: The stage map has fog rooms: spot families the engine has no trusted answer for. Playing a hand in fog is never wasted. It puts that exact spot at the head of tonight's PC solve queue, so his own play decides what the solver studies while he sleeps. In the morning the solve lands, the room is drawn, and the decision he made in the dark gets graded late.
The moment: Tuesday night he plays a 4-way turn on a paired board, and the screen says "fog: no trusted answer yet, sent to tonight's solve." Wednesday morning, before he touches anything, one grey room on the Stage 2 map has walls and a name, "paired turn, 4 players, checked to you", and a card under it: "Your call from last night: right, +0.8 BB." The map grew because he went there.
Grows from: The "121 decisions were not graded" line and the trust gate (I-058), the pencil/ink stage outline map (I-024), the overnight flop library and its stamped solves (ROADMAP A: ungraded decisions, 121 toward 0; ROADMAP D: solved coverage of the spots he actually reaches)
Borrowed from: CROSS I-058 + I-024
First slice: Log each "not trusted here yet" decision with its spot key into a queue file the overnight solver reads first; when a matching solve is stamped, grade the stored decision and show "N old decisions answered overnight" on Progress. The fog grid comes later.

## I-110 · The morning after
**Seal a guess in the envelope** (stretch)
Pitch: When he makes a decision the app can't grade yet, he seals a confidence with it: "sure", "lean" or "guess". The overnight answer then opens two envelopes, whether he was right and whether his confidence was honest. Over weeks the awaiting tray becomes a calibration record for the hardest, least-solved spots, where knowing what you don't know is worth the most.
The moment: Morning mail: "3 answers arrived. Your 'sure' call: right. Your 'lean' fold: wrong, -2.1 BB. Your 'guess' raise: right." Under it a new line: "When you say sure, you're right 81% of the time. When you say guess, 52%." He starts saying "guess" less often and meaning it more.
Grows from: The awaiting tray that gets graded late (I-058), calibration training in the coaching rules, the trust gate (ROADMAP B: calibration hit rate as a measured number beside the Table Rating; ROADMAP A: ungraded decisions turned into graded ones)
Borrowed from: PUSH I-058
First slice: On the "not trusted here yet" reveal, add three confidence chips (sure / lean / guess), store them with the decision, and when a late grade lands show the right rate per chip on Progress. No grade or rating change from the chips themselves.

# leap

## I-058 · The morning after
**Mail From the Solver** (leap)
Pitch: A decision he made when the app had no trusted answer goes into an "awaiting" tray, and when the overnight solve produces that answer, it is graded late and moves the rating with a visible "arrived overnight" mark.
The moment: Levi opens the app and the trophy ticks up by 7 before he touches anything: "3 old decisions got their answer overnight: 2 right, 1 wrong (-3.4 BB)". The 121 decisions that were never graded stop being a dead number and become a slow stream of mail, each one a tiny earned reward or a precise correction.
Grows from: the "121 decisions were not graded" line on Progress, the trust gate ("not trusted here yet") and the overnight flop library (ROADMAP A: ungraded decisions, 121 today)
Borrowed from: Clash Royale chest timers: something you earned waits in a slot until a clock you do not control finishes.
First slice: Count first-sight decisions that were ungraded for lack of an answer and show "awaiting an answer: N" on Progress; later grade them when a matching solve lands.

## I-059 · The morning after · reached independently by 2 people
**Slept On It** (leap)
Pitch: A "last five before bed" set and a next-morning blind re-test of the same spots measure how many he missed at night that sleep fixed, and keep that number as a personal figure.
The moment: At 10:40 p.m. he misses 3 of 5 and goes to bed. At 7 a.m. the same three come back with no hint, he gets 2, and the card says "Slept on it: 2 of 3 came back" and later "Over 60 nights, sleep fixes 41% of your misses". The app has learned when he learns.
Grows from: the Today "WHAT YOU MISSED" list, the quiz spacing and the sleep-consolidation research named in CLAUDE.md (ROADMAP C: right lately, e.g. 4 of 12 on the top leak)
Borrowed from: Strava's weekly story, which turns raw logs into one number about you; and Clash Royale chest timers, where the unlock clock is the point (here the clock is the night).
First slice: Tag misses made after 9 p.m. and re-serve exactly those spots first thing the next morning; store "came back right / total" per night.

## I-067 · The morning after
**The Season** (leap)
Pitch: Every night is a game, every morning after is film, and a fixed-it record is the standing.
The moment: Home shows "Season: 9 mornings fixed, 3 not." He loses a night, opens the film, fixes one thing, and the record ticks up even though the chips went down.
Grows from: Table Road and rival cards, Rating history chart (ROADMAP F: reason to return)
Borrowed from: Monday film session in a season record, loss is data
First slice: One record row counting mornings where a prior miss spot was answered right.

## I-068 · The morning after
**The Game Plan Office** (leap)
Pitch: The film becomes a three-line game plan for his next real ClubWPT night, read before he sits down.
The moment: Sunday evening he sees "Tonight: 1. Fold air on turn. 2. Value-bet second pair vs Cal. 3. Size flop raises." He closes the app and sits down lighter.
Grows from: Warm-up "BEFORE YOU SIT DOWN" card and top leak (ROADMAP C: steering)
Borrowed from: NFL game plan built from the prior week's film; Hansei next-action
First slice: Warm-up shows the top three leak lines from the last film in plain words.
