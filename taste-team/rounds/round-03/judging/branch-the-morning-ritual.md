# Branch: The morning ritual

# next

## I-249 · The morning ritual
**Beat The Coach's Forecast** (next)
Pitch: Every morning set opens with the engine's own guess of how many he'll get right, and the reward is beating that guess, not finishing the set.
The moment: 7:05 am, the morning after he dropped two buy-ins on ClubWPT. Levi opens Today and the top line reads "The coach expects 7.4 right out of 12." He ends on 10, the line counts up to "+2.6 over the forecast", and the two spots the forecast gave him less than a 40% chance on get a gold tick. A bad night didn't make the coach any softer on him, and he still beat it.
Grows from: js/rating.js expect(p, spot), the Glicko chance he gets a spot right, summed over the spots Today already serves (data/spot-ratings.json; the rating log already keeps sr per entry). The reward is right minus expected, which is reward prediction error made literal. A longer set raises the forecast with it, so playing more earns nothing, and the gold goes only to right answers on spots he was expected to miss. (ROADMAP C: Today's hit rate held at 70-85% and the Table Rating)
Borrowed from: Lichess puzzle dashboard, where each theme's performance rating is shown against your own rating, so you see how far above or below expectation you played.
First slice: one line above Today item 1 (the sum of expect() over the served spots) and one line on the set-end card (right minus that sum, to one decimal), with no new store.

## I-289 · The morning ritual · reached independently by 2 people
**The Loss Didn't Follow** (next)
Pitch: Every morning he plays the same eight kinds of postflop spot with fresh cards, taps how last night went, and over weeks the app shows whether a losing night still shows up in his decisions the next morning.
The moment: It's 7:10 the morning after a 2-buy-in loss, and Levi taps "Lost" and plays the eight spots: 3-way flop facing a bet, river against a station, and the rest, always in the same order. The closing card reads "After lost nights your eight cost 4.1 BB. After good nights, 4.0. The loss didn't follow you in." That sentence can only be earned by deciding as well on a bad morning as on a good one, and it comes on an unpredictable morning. Showing up with a stiff game earns nothing.
Grows from: the per-decision ledger cost (js/ledger.js) on a fixed-shape morning set, filed by the allowed one-tap "how did last night go" (ROADMAP B: BB lost per 100 decisions on the morning eight, split by last night's tap)
Borrowed from: Rajio taisō: the same broadcast sequence every morning, so any stiffness shows against moves that never change
First slice: Eight fixed spot shapes with fresh cards from the existing spot banks, one tap (Won / About even / Lost), and one line comparing his average cost after Lost mornings with all other mornings, shown once 5 of each exist.

## I-292 · The morning ritual
**Lose the Least** (next)
Pitch: Some morning problems say plainly that every play loses money, and the right answer is the one that loses least.
The moment: The morning after a losing night, Levi's first problem is headed "Every play here loses. Lose the least." He picks call, and the bar shows fold −0.0, call −1.4, raise −6.8, with "Right, the best this spot has" in green on a negative number. It's the first time the app has told him that a spot where all he could do was lose a little was still a good decision, and he earns it by finding the least-bad play.
Grows from: the EV per action already shown on the reveal ("Fold +0.0 BB / Call 4 BB +3.5 BB / Raise…"), picking spots where every action's EV against the pre-hand pot is negative (ROADMAP C: right answers on spots where every play loses)
Borrowed from: Tsumego headings whose correct answer is ko or seki: the problem states that the best result isn't a clean win, and reading that is part of the skill
First slice: A filter over the existing spot banks for spots where every option is below zero, a header line on those spots, and the reveal reworded for them. Grades stay the same.

# stretch

## I-291 · The morning ritual
**The Pocket Problem** (stretch)
Pitch: At breakfast he sees one spot for fifteen seconds, then it disappears, and he answers it from memory in the warm-up before that night's session.
The moment: Levi looks at a 4-way turn with top pair over his coffee, the cards fade, and the screen says only "Carry it." At 8 p.m. the warm-up opens with a blank board and four buttons, and he has to remember the spot to answer. When he gets it right, the reveal adds one word, "Carried", to the normal grade. The reward goes to reading a whole spot well enough to hold it all day, the way a Go player carries a problem to the train.
Grows from: Warm-up ("What table are you sitting at?") and the Quiz 1/3/7/16-day spacing, with the breakfast spot taken from his costliest spot family in the ledger (ROADMAP C: right answers on spots answered hours after one look)
Borrowed from: Go tsumego before breakfast, read in the head without placing stones and carried through the day unsolved
First slice: One breakfast spot, a 15-second look, then the answer as the first item of that evening's warm-up, graded as usual, with a small "Carried" stamp when it's right.

# leap

## I-263 · The morning ritual
**The Brief You Hear** (leap)
Pitch: The PC renders a sixty-second spoken morning brief overnight (last night's best decision, the one threat, the one rule) that he can listen to before he opens the app.
The moment: Levi pours coffee and taps play. A calm voice: "Best decision last night: fold on the turn, saved 8.3 BB. One threat today: four callers, no pair. Rule: fold unless you hold a pair." He is already carrying the rule when he opens the table, and no screen was involved.
Grows from: the overnight PC solve pipeline (tools/solve9) and the audio drills pitched earlier, but used here for the morning brief (ROADMAP F: reviews started per week)
Borrowed from: Airline crew briefing (spoken, one threat, before departure) and the Army AAR "sustain, improve" pair
First slice: Render one text brief to an audio file overnight from the existing top-leak and best-decision lines; play it from Home.

## I-294 · The morning ritual · reached independently by 2 people
**The App Is a Morning** (leap)
Pitch: Home stops being a list of tools and becomes one fixed seven-minute morning program in the same order every day: the eight, the mail, the pocket problem.
The moment: A year in, Levi doesn't think of "opening Poker Coach". He does his morning, the way his grandmother does the radio exercise: the same short chime, the same three parts, and the rating moves once, at the end. Friends who quit other trainers ask what he does, and he says "seven minutes before work." The table and tools are still there behind it. What brings him back is that the morning ends with a number the night's decisions earned.
Grows from: Home's one big button ("CHASE CAL / about 6 min") and Today's set end ("TABLE RATING +16 / 1078 → 1093") (ROADMAP F: taps from opening the app to the first graded decision)
Borrowed from: Rajio taisō's fixed broadcast program and Japanese school clubs' asa-ren (morning practice), where the order never changes and the content does
First slice: A "Morning" button on Home that runs the eight spots, then any late mail, then the pocket problem, with one rating moment at the end, used for two weeks against the current Home.

## I-295 · The morning ritual
**The Front Door Is the Morning After** (leap)
Pitch: The first thing a stranger does in the app is the morning eight after his own bad night, with no account or setup, instead of a 15-spot placement test.
The moment: A ClubWPT player who lost $40 last night searches for help, opens the link, taps "Lost" and plays eight spots in four minutes. The card says "Starting Table Rating 1120 ± 260. Tomorrow's eight will firm it up." His first contact turns a losing night into his first rated morning. The app is now for anyone the morning after a loss, not only for people already set on improving, and the reward is a rating that firms up only as he decides better.
Grows from: the placement test ("FIND YOUR STARTING SCORE / 15 spots, about 4 min") and its Glicko-2 ± band (ROADMAP B: rating band width after the first three mornings)
Borrowed from: Rajio taisō in the park: anyone joins in, with no sign-up, because the moves are the same for everyone
First slice: Make the eight fixed shapes a placement path on the fresh first screen, and compare how wide the rating band is after three mornings with the band after the 15-spot test.
