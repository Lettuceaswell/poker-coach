# Branch: The climb on the wall

# next

## I-601 · The climb on the wall
**Where Your Rating Lives** (next)
Pitch: Beside his Table Rating, the console shows three performance ratings, one each for practice, the held-out check-up and live table play, so he can see whether his skill survives the trip from drills to a real hand.
The moment: Under the big "1312 ±84", three small chips sit in a row: "Today spots: plays like 1460 · Check-up: 1390 · At the table: 1240". Levi sees a 220-point drop between practice and play, and it lands harder than any leak name because it's his own number in three rooms. A week later the gap is down to 120 and he feels it as proof the work is crossing over.
Grows from: every pc-rating-v1 log row already stores kind ('today' | 'placement' | 'checkup'), ok and sr (the spot's rating), so a performance rating per kind is a direct Glicko inverse over existing rows. For table play, why.js liveRating() already gives every stored ClubWPT decision a spot rating from its stored options. Nothing new is graded, the Table Rating doesn't move, and all three chips are vs this table (the Balanced track gets its own row when it has a rated set). (ROADMAP C: the "knows it, loses it at the table" gap the why tag measures, shown for the whole game, not one leak)
Borrowed from: Lichess puzzle dashboard, a performance rating per slice shown next to your overall rating, over a chosen window.
First slice: Compute the three performance numbers over the last 30 days in a test script, then put one chip row under the rating on the 1440 console, each chip hidden until it has 30 rated rows.

## I-609 · The climb on the wall
**Daily Candles** (next)
Pitch: His Table Rating history is drawn as one candle per day, the body running from the day's first rating to its last, with the plus-or-minus band as the wick.
The moment: He opens the console and the last two weeks of candles fill the big middle tile. Tuesday is a tall teal body, Thursday a tiny one with a long wick, and today's candle is still open, glowing, waiting for him. He reads the band at a glance and knows how sure the number is.
Grows from: the Table Rating with its ± band and the weekly rating history in js/rating.js and js/rating-ui.js (the chart that shows only week by week today). (ROADMAP B: Table Rating band, made readable)
Borrowed from: own, from the trading candle; the open-and-close-of-the-day framing echoes Wordle's one-per-day rhythm.
First slice: Group the existing rating history by day and draw body and wick as SVG on desktop Home for the last 30 days, with no new numbers.

## I-615 · The climb on the wall
**Rating Rope** (next)
Pitch: On the console, the Table Rating history is a taut rope you can grab and pluck with the mouse, and how it rings depends on how sure the rating is.
The moment: It is Saturday after a night at the real site; Levi sits down at the 1920 screen and the weekly rating line is drawn as a rope across the top of the war room. He drags a point on it with the mouse and lets go; it twangs and rings down. He notices the loose weeks jiggle long and the weeks with a tight band snap quiet, and he keeps plucking just to hear which weeks were solid.
Grows from: The rating history per week and the ± band (js/rating-ui.js, js/rating.js). Rope looseness is the band width for that week, one rating drawn at a time (Table or Balanced, a switch, never blended). Nothing here changes a number. (ROADMAP F: face score P1, currently 4.0)
Borrowed from: Apple HIG motion: springs that keep gesture velocity and can be grabbed mid-motion, used as the damping model for the string.
First slice: One SVG line of the last 8 weeks of Table Rating; mouse-down on it pulls the nearest point, release runs a damped spring, damping set by that week's ± band (wide band rings longer). No sound yet.

## I-648 · The climb on the wall
**The Interval Column** (next)
Pitch: Beside each rival on the Table Road, the console shows the rating gap to the one directly ahead and whether that gap closed or opened over his last five sessions, like an F1 interval column.
The moment: Levi sees "Cal +157 ▼ closing 22 a session, about 7 sessions" in white, then "Bea +410 ▲ opening" in amber. He stops chasing Bea in his head and books tonight for Cal's spots. On the wall it feels like calling a pit stop: you aren't racing the leader, you're racing the car in front.
Grows from: Table Road's "157 to pass Cal" line (js/road.js) and the weekly rating history (js/rating.js). "Sessions to catch" = gap / his mean rating gain per session, shown only when the ± band leaves the sign clear, otherwise "too close to call". (ROADMAP C: rival passes per month)
Borrowed from: F1 timing screen, the Interval column (gap to the car ahead) and the engineer's "closing three tenths a lap" read.
First slice: One column on the existing rival list: gap, an arrow for the last 5 sessions, and the plain "about N sessions" estimate.

## I-658 · The climb on the wall · reached independently by 2 people
**Scrub The Climb** (next)
Pitch: He drags the mouse along his Table Rating line and a number rolls, with the one decision that moved it that day shown under the cursor.
The moment: Hovering across the line he sees the rating roll 1384 ... 1391 ... 1420, and a ribbon beneath marks "leak closed", "exam passed", "check-up". At the jump he parks the cursor and the readout names the decision: "Folded K-K-9 to a turn raise from Cal, saved 12 BB." He clicks it and the hand opens. The line is green over the week he climbed and the console frame holds a faint green edge, red if he slid.
Grows from: js/rating.js and rating-ui.js (rating history per week), exam flags and check-up dots (the "built but barely used" list in essence.md), the ledger (ROADMAP F: Home's rating panel; B: no number changes, only a view)
Borrowed from: Robinhood portfolio line, the line and screen taking the sign colour and the scrubbing number that rolls with the finger
First slice: Rating history drawn at desktop width with a hover readout that rolls digits and a one-line "biggest decision that day" from the ledger, plus an event ribbon underneath.

## I-663 · The climb on the wall
**The Undercut Call** (next)
Pitch: The Interval column stops at "about 7 sessions to Cal" and then names the one leak that, closed, cuts it to 4, so he picks tonight's work like a pit wall calling an undercut.
The moment: Levi opens the console and sees "Cal +157, about 7 sessions" with a thin second line under it: "close river-bottom-pair calls (41 BB) → about 4." He clicks it, the drill starts, and he feels like a strategist who just found the cheaper way past the car ahead. A week later the line reads "about 2", and the 2 came from decisions he made.
Grows from: Table Road's "157 to pass Cal" (js/road.js), weekly rating history (js/rating.js), per-leak BB cost in js/ledger.js and the 8 leak types in js/club-post-leaks.js; the shorter estimate is gap / (mean gain + that leak's priced cost turned into rating), vs this table only, and it shows only when the ± band keeps the order clear (ROADMAP C: rival passes per month)
Borrowed from: I-648 + I-655 (CROSS)
First slice: Under the top rival in the existing list, one line: the priciest leak by BB and the sessions-to-pass estimate if its cost went to zero, or "too close to call."

# stretch

## I-588 · The climb on the wall
**Rating Ladder With Stage Badges** (stretch)
Pitch: A chess-style rating panel that shows your current rating, your stage, and the points needed for the next stage.
The moment: A stage badge flips to a new rank and the rating number ticks up with a short sound.
Grows from: the desktop home screen (ROADMAP F: desktop legibility)
Borrowed from: own
First slice: A static rating card with the current stage badge and a "points to next stage" line.

## I-650 · The climb on the wall
**Timescale Buttons** (stretch)
Pitch: Every rate on the console (BB lost per 100 decisions, right-answer rate, calibration hit rate) gets the same row of window buttons, last 50 / 500 / 4,000 decisions, so he can see whether a change is real or one night's noise.
The moment: After a bad night Levi clicks 50 and his flop line is ugly. He clicks 500 and it's flat. He clicks 4,000 and it's still sloping down. He sits down that evening with a normal plan instead of a repair plan, and he feels like he read the data better than his mood did.
Grows from: The ledger's 4,000 graded decisions and the BB/100 band in js/progress.js. Each window draws its own ± band, and a short window only turns amber when it sits outside the long window's band. Next to it is a split like Factorio's: BB earned vs the one-button baseline on the left, BB given up to mistakes on the right. (ROADMAP B: sessions where the plan follows a real change instead of a noisy one)
Borrowed from: Factorio production statistics, the same chart with 5m / 1h / 10h / 1000h buttons and produced vs consumed side by side.
First slice: The three window buttons on one tile, BB lost per 100 decisions with bands, plus an "outside the band" amber flag.

# leap

## I-613 · The climb on the wall
**The Time Machine** (leap)
Pitch: A scrubber under the console lets him drag back to any day and see the whole console exactly as it stood then, tiles, leaks, roster reads and library size.
The moment: He drags the thumb back to October and the rating candles shrink, the ticker prices swell, the library count falls to 40 flops and his own face looks younger. He drags forward and watches each number settle into today's. After a year, the whole operation is a thing with a past he can walk through.
Grows from: the per-decision ledger (js/ledger.js) and rating history, which are enough to replay every number up to any date, and the Morning Edition archive. Every number at a past date is recomputed from stored decisions, never stored again. (ROADMAP B: rating history and band at any past date; also F)
Borrowed from: Strava's weekly story: your week is told against your previous weeks, and this makes the same comparison scrubbable across the whole console.
First slice: A date slider that re-runs only the leak ticker and candles for that date from ledger rows up to it.

## I-660 · The climb on the wall
**The Second Location** (leap)
Pitch: Passing a stage opens a second storefront on the console, the tight 6-max table, with its own rating and its own books, never merged with the first.
The moment: He passes "Crushing the loose table" and the console splits: the left half is the loose table business he runs, the right half is a dark storefront with a lock and a plain rule, "Open when the loose table holds through three check-ups." Three weeks later the door opens and his face is on a new, empty ledger at Rating 1200. A stage 1 rival stands in the window. He is the owner of two shops and the second starts from nothing by design.
Grows from: the existing "Tight table" 6-max mode, Table Rating plus Balanced Rating shown separately, weekly held-out check-up (ROADMAP C: Climb, a second ladder opened by a held first one)
Borrowed from: AdVenture Capitalist angel reset, a second planet where you start over with what you've learned, instead of grinding the first forever
First slice: Console tiles per table type, each with its own rating and check-up dots; the second tile is locked until the first has three clean check-ups.
