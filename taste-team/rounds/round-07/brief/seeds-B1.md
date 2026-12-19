## I-655 · The books
**The Wedge** (next)
Pitch: A Home chart draws his decisions priced in BB against the coach's pick on the same hands, and the gap between the two lines is cut into coloured slices, one per leak.
The moment: He opens the console after a session and sees two lines that start together and drift apart: the coach line climbing, his line trailing. The gap is a wedge in eight colours, the fattest slice labelled "calling rivers with bottom pair, 41 BB". He clicks that slice and the drill for it starts. Next week the wedge's newest stretch is visibly thinner at the edge, and he knows the thinning is his.
Grows from: js/ledger.js (per-decision BB cost), js/club-post-leaks.js (the 8 leak types), the empty "Why you're losing" right pane; the wedge is drawn from costs the ledger already stores, no chip results (ROADMAP F: Home pane shows the price of leaks at a glance; B: no number changes)
Borrowed from: HM3/PT4 results graph, the shaded area between the won line and the all-in EV line
First slice: One chart on the existing desktop right pane: cumulative BB for his graded decisions vs the same decisions at the coach's pick, one wedge colour per leak type, tooltip on hover.

## I-612 · The night shift
**The Morning Edition** (leap)
Pitch: The console opens on one front page each day, the same shape every day, with a numbered edition and a single headline picked from the biggest honest change in his operation.
The moment: At 7 a.m. the page reads "Edition 212: THE RIVER LEAK GOT CHEAPER", with a tall column of what changed under it: rating settled, three flops solved, Mara firmed up, one bill down. He reads it like a boss reading the overnight report, and the shape is identical to yesterday so he sees at a glance what moved. Past editions stack in a drawer to flip through.
Grows from: all the existing numbers (js/rating.js, js/club-post-leaks.js, data/winrate.json, js/roster.js, data/club-flop-lib/) with the ledger as the source; the headline is chosen by a fixed rule on the biggest decision-driven change, and a day with no change says so. (ROADMAP F: legibility of the whole operation in one look; also C)
Borrowed from: Wordle's one fixed edition per day, and Strava's weekly story where the app picks the biggest change and makes it the headline.
First slice: One static page generated from today's tiles with a fixed five-slot layout, a headline rule over three change types, and the edition number stored in a list.

## I-657 · Running the operation
**Hire A Manager** (leap)
Pitch: When a leak stays closed through enough unhinted decisions, he "hires a manager" for it: the drill queue stops serving it, and the console hands back the minutes.
The moment: He drills "calling stations' river bets" until the console shows 20 unhinted rights in a row, then a plain card: "Hire a manager for this leak? Your daily plan drops from 24 to 19 minutes." He clicks Hire, the unit on the board goes quiet, and the freed five minutes slide to the next-priciest leak with a small whoosh. He is no longer a student, he is the owner running a floor of eight businesses, and the one on the board still amber is the one he works today.
Grows from: the 8 drill-backed leak types and leak-closed moment, Today / Warm-up / Quiz schedule, the leak card in the left rail; minutes are counted from his own drill time per answer (ROADMAP C: Climb, the minutes he is told to study each day fall as leaks close)
Borrowed from: AdVenture Capitalist managers, hired once so a business runs without tapping and the player's time goes to the next one
First slice: A "board" of the 8 leak types on the desktop Home, each showing worked, closed, or managed; one Hire button that appears after a fixed run of unhinted rights and trims Today's minutes by that drill's average.

## I-622 · Trophies and toys
**Your Week As A Song** (leap)
Pitch: One key plays his week back as a short piece of music, one note per graded decision, so a night of better decisions sounds different from a bad one.
The moment: Levi hits P on Saturday morning. A pulse ticks and the week plays in a minute: each right decision is a note in the key, each costly one a note a half step off, and the leak he closed on Wednesday suddenly turns into a chord that resolves. He plays it twice, nodding, before he opens the Leaks tile.
Grows from: The per-decision ledger with BB cost and the weekly check-up dots (js/ledger.js), the leak-closed moment. Pitch comes only from the stored grade and BB cost of each decision; days with no play are silence, never a filler note. (ROADMAP F: face score P1, currently 4.0)
Borrowed from: Tetris Effect: the soundtrack is built out of the player's own moves, in the key of the track.
First slice: Take the last 7 days of ledger entries, map each decision to one pentatonic note (right = in key, costly = off), play them at a fixed tempo in a day-by-day sweep.

## I-629 · The people in the book
**Make The Book** (leap)
Pitch: He quotes numbers for how the pool plays, how often the station folds to a river bet and how wide the maniac opens, and gets graded when new profile cards arrive, the way a sharp is graded by the closing line.
The moment: Saturday he types his quote for "Cal folds to a flop bet: 22%" and "Bea opens 41%". Three weeks later a new batch of ClubWPT profile cards lands and the console shows "your quote 22, the close 27: 5 off, and the model that sets your table answers moved with it." Over months a line plots how close his quotes sit to the close. He is a market maker reading a pool, and the skill is readable the way CLV is.
Grows from: the 51 real ClubWPT profile cards and the intake page (research/clubwpt-profiles.*), the pool model behind "vs this table", and the roster of 40 regulars with types. (ROADMAP B: a second rating, how well he reads a pool)
Borrowed from: Pinnacle's closing line as the honest judge of a quote, with CLV as a record of judgement and not of luck.
First slice: One quote (the station's river fold rate) with a plain band, stored dated; when the next batch of cards arrives, the stored number is shown against the measured one with the gap in points.

## I-642 · Leaks as readouts
**The Embusen** (stretch)
Pitch: The middle of the console is the 8-max table seen from above, with all his graded decisions drawn as footprints by seat and street, laid over the faint footprint pattern of a player who passes the Stage-3 exam, so he sees where his walk leaves the line.
The moment: A year in, with 4,000 decisions behind him, Levi glances at the 1920 console. His footprints follow the faint gold pattern everywhere except one patch: from the big blind, on the turn, they wander far off it in red. He doesn't read a word; the shape tells him. Three years on, players say they read their whole game like a karate teacher reads feet, before anyone looks at the hands.
Grows from: the per-decision ledger (seat, street, BB cost) in js/ledger.js and the shape numbers in js/shape.js, with the target pattern taken from gauge v9's simulated improver who passes exam 3. One view is vs this table and one is Balanced, never on the same floor (ROADMAP C: leak types closed toward Stage 3's "all 7 closed")
Borrowed from: Karate kata: the embusen, the fixed floor line each kata traces (Heian Shodan's I-shape), which the teacher checks a student's footwork against
First slice: A seats-by-streets grid of his BB lost per 100 decisions, vs this table only, drawn as footprints on the felt, with the passing improver's same grid drawn in faint gold underneath.

## I-644 · The console's frame
**Front Of House, Back Kitchen** (stretch)
Pitch: The console is split by a curtain: the front of house (vs this table: the money, the regulars, the BB/100) takes the wide side, and the back kitchen (Balanced: the craft, the Balanced rating, the Lab) is a narrower room behind it, and no tile ever spans both.
The moment: At 1920, two-thirds of the screen is the shop floor: winnings band, rivals, leaks in BB. Behind a thin navy curtain on the right sits the kitchen, quiet, with the Balanced rating and its ± band. At 1366 the curtain becomes two tabs. The day Levi passes into Stage 4, the curtain slides left and the kitchen gets as wide as the floor. Three years on, players say the split is why they never once confused "beating Cal" with "playing perfectly".
Grows from: the never-mix rule and the two ratings in js/rating.js (Table Rating, plus a Balanced Rating with no rated set yet), Stage 4's exam "Balanced rating ≥ Stage-4 bar" (ROADMAP F: tiles mixing Balanced and vs-this-table numbers, held at 0)
Borrowed from: Sushi apprenticeship: the counter facing the guests versus the back kitchen where the apprentice cooks rice for years before he's let out front
First slice: A console frame with two fixed regions and a divider. Every existing tile is assigned to exactly one side, with a test that fails if a tile reads from both tracks.

# leap

## I-648 · The climb on the wall
**The Interval Column** (next)
Pitch: Beside each rival on the Table Road, the console shows the rating gap to the one directly ahead and whether that gap closed or opened over his last five sessions, like an F1 interval column.
The moment: Levi sees "Cal +157 ▼ closing 22 a session, about 7 sessions" in white, then "Bea +410 ▲ opening" in amber. He stops chasing Bea in his head and books tonight for Cal's spots. On the wall it feels like calling a pit stop: you aren't racing the leader, you're racing the car in front.
Grows from: Table Road's "157 to pass Cal" line (js/road.js) and the weekly rating history (js/rating.js). "Sessions to catch" = gap / his mean rating gain per session, shown only when the ± band leaves the sign clear, otherwise "too close to call". (ROADMAP C: rival passes per month)
Borrowed from: F1 timing screen, the Interval column (gap to the car ahead) and the engineer's "closing three tenths a lap" read.
First slice: One column on the existing rival list: gap, an arrow for the last 5 sessions, and the plain "about N sessions" estimate.
