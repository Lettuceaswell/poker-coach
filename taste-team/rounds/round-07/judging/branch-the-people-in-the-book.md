# Branch: The people in the book

# next

## I-675 · The people in the book
**Past Performances** (next)
Pitch: Each regular gets a Racing Form style line on the console: a face, his type, and the last ten hands he played against that name drawn as ten small dots, green where his decision was right and red where it cost him.
The moment: Thursday night is tomorrow. Levi scans a strip of seven faces and sees Cal's line: six green dots in a row, then two reds. He reads it the way a handicapper reads a horse: Cal is a station, and Levi is on a streak of calling him right, but the last two reds were both thin river bets. He clicks the second red and lands on that hand.
Grows from: the 40-regular roster and per-player history in js/roster.js, per-decision right/wrong with BB cost in js/ledger.js, painted faces. Dots show his decision grade only, never the cards' result, and under ten hands the line is shorter, never padded. (ROADMAP F: face score, a person-shaped read he can parse in one glance)
Borrowed from: Daily Racing Form past performances, one fixed-shape row per runner of its last starts, read in a second.
First slice: One strip on desktop Home: faces of the regulars he has met, each with up to ten dots from his last graded decisions in hands where that name was in the pot.

## I-676 · The people in the book
**Name That Player** (next)
Pitch: Before a session the console shows a regular's face and three things he did in a past hand, and asks Levi to name his type, then shows the roster's type and a plain one-line why.
The moment: Face of Bea, three lines: "Limped under the gun. Called a raise with J-8 offsuit. Folded to the river bet with two pair." Levi taps STATION. The card flips: "Right. Bea is a station." Next card: a face with two lines, tap, wrong, and the console says what the third line would have told him. Ten cards, a short score, and he goes to the table seeing names, not seat numbers.
Grows from: the 40-regular roster types and stored hand history in js/roster.js and the five Table Road rivals in js/road.js, scored only against the roster's own types. The three lines are quoted from real hands in the app. Never used mid-hand; it is a before-session warm-up. (ROADMAP C: a one-to-one read skill that carries to the Warm-up)
Borrowed from: The home game's argument "what did you put him on?", turned into a quiz with the answer on the back, like the Twitch chat guessing the villain's range before the streamer flips the cards.
First slice: Ten cards drawn from stored hands for five roster faces, one tap for type, a flip with the roster's type and the line that gave it away.

## I-677 · The people in the book
**Over Or Under** (next)
Pitch: One tap on a pool number: "Do loose players fold to a flop bet more than 40% of the time?" He taps Over or Under, and the console reveals the number the pool model actually uses.
The moment: Saturday coffee. The console puts a face and a card: "Cal folds to a flop bet." A slider-free choice, OVER 40 or UNDER 40. He taps UNDER, and the reveal says "The table model has Cal at 31. You were right." The streak counts only taps he got right on a given number. Tomorrow's line is a different player and number, and each right call sharpens how he plays the table he sits at that night.
Grows from: the pool model behind "vs this table" and the 40 regular types in js/roster.js, the table caption on Home. Numbers come from the model as it already stands, never invented; the reveal says which model version it is. (ROADMAP C: knowing the pool, the Climb for a loose-table crusher)
Borrowed from: Handicappers posting an over/under against the morning line: the number is the track's, the skill is leaning the right side of it.
First slice: One daily line from a fixed list of ten pool facts, tap Over or Under, reveal with the model's number and the face of the player it describes.

# stretch

## I-611 · The people in the book
**Regulars Sharpen** (stretch)
Pitch: Each of the 40 regulars on the roster carries a read that gets more certain as he meets them, and the console shows which reads firmed up since his last visit.
The moment: A narrow board on the right says "Mara: station, now sure (31 hands)" and "Tom: looked like a nit, now unsure". He clicks Mara and sees the one line the app will now grade by when she sits at his table. He has the feeling of a working file full of people he knows.
Grows from: the 40-name roster and per-player history in js/roster.js, the five rivals with faces on Table Road in js/road.js, and the 78 painted faces. A read firms up only from the real hands he has played against that name in the app; the type is the roster's own, never invented. (ROADMAP F: sureness count of each read)
Borrowed from: Clash Royale's trophy road: a long path whose places keep changing state; here the places are people.
First slice: A list on desktop Home of regulars whose hand count against him crossed 10, 20 or 30 since last visit, face and the one-line read, sorted by newest.

## I-620 · The people in the book
**Seat the Lobby** (stretch)
Pitch: The console's middle is a card-room lobby of tables, and he can drag faces from the 40-name regular roster into seats to build a table just to see what it feels like.
The moment: Levi picks up Cal from a shelf of faces; the seat dots at a table tile pulse where Cal can sit. He drops Cal, Bea and Sam in, and the felt takes on a color while a plain line reads "this table calls too much, folds too little", worked out from the players' stored types. He swaps Bea for Carl and watches the line change.
Grows from: The 40-regular roster with types and history (js/roster.js), 78 painted faces, Table Road's five rivals (js/road.js), and the table choice on Home (loose 8-max, tight 6-max). The caption is computed from the faces' own stored types, with no new stats. (ROADMAP F: face score P1, currently 4.0)
Borrowed from: PokerStars lobby: each table row shows filled and empty seat dots and a player count before you sit.
First slice: One 6-seat tile, a strip of 12 roster faces, drag-to-seat, and a one-line caption from counting types.

## I-659 · The people in the book · reached independently by 3 people
**Book Of Business** (stretch)
Pitch: A table of the regulars he plays, each face with how his decisions priced against that player, sorted by who he out-decides and who out-decides him.
The moment: He sorts the roster by "BB per 100 decisions vs this player" and Cal sits on top: "Cal: you take 3.1". He clicks Cal's row and sees his rule against the station, three of his last five calls, and a tag "keep doing it". At the bottom sits Kim in red: "Kim: you give up 2.4, 31 decisions." He thinks: that is where my next dollar is, and he drills against her type.
Grows from: js/roster.js (the 40 regulars and per-player history), the bots from profile cards (type tags STATION / CASUAL), the Table Road rival faces (ROADMAP C: Climb, picks the opponent type to work on)
Borrowed from: HM3 reports, the per-opponent row table you sort and drill into to find who you beat and who beats you
First slice: One sortable table on desktop Home: face, type, hands together, decision BB per 100 when this player was in the pot, with n shown and rows under a threshold greyed.

## I-664 · The people in the book
**Scout The Mark** (stretch)
Pitch: Before he chases a rival on the Table Road he must put his own number on the one habit of that rival the pass plan hinges on, and the next batch of profile cards grades his scouting.
The moment: The road says Cal is next; the console asks one thing: "Cal folds to a river bet: your number?" He types 30, the engine's model says 34, and the pass plan loads. Three weeks later new cards land: "You 30, close 27, model 34. You read Cal better than the model did." He is the hustler who sized up the mark before sitting down, and he was right.
Grows from: the 51 ClubWPT profile cards and intake page (research/clubwpt-profiles.*), the roster of 40 regulars (js/roster.js), the pool model behind "vs this table", and Table Road (js/road.js); his quote never changes the model or any grade, it is scored only against measured cards (ROADMAP B: a second rating, how well he reads a pool)
Borrowed from: I-629 + I-648 (CROSS)
First slice: One quote box on the next rival's road card for one stat, stored dated; when that player's newer card arrives, show his number, the model's and the close side by side with the gap in points.

# leap

## I-589 · The people in the book
**Opponent Cast Roster Board** (leap)
Pitch: A board of the opponent types you face, each with a card showing how often you meet them and how you fare against them.
The moment: You click a villain type and get a short profile card with your win rate and the spot you struggle with most.
Grows from: the desktop home screen (ROADMAP F: desktop legibility)
Borrowed from: own
First slice: A grid of opponent-type cards pulled from existing opponent data, each showing hand count and net BB.

## I-629 · The people in the book
**Make The Book** (leap)
Pitch: He quotes numbers for how the pool plays, how often the station folds to a river bet and how wide the maniac opens, and gets graded when new profile cards arrive, the way a sharp is graded by the closing line.
The moment: Saturday he types his quote for "Cal folds to a flop bet: 22%" and "Bea opens 41%". Three weeks later a new batch of ClubWPT profile cards lands and the console shows "your quote 22, the close 27: 5 off, and the model that sets your table answers moved with it." Over months a line plots how close his quotes sit to the close. He is a market maker reading a pool, and the skill is readable the way CLV is.
Grows from: the 51 real ClubWPT profile cards and the intake page (research/clubwpt-profiles.*), the pool model behind "vs this table", and the roster of 40 regulars with types. (ROADMAP B: a second rating, how well he reads a pool)
Borrowed from: Pinnacle's closing line as the honest judge of a quote, with CLV as a record of judgement and not of luck.
First slice: One quote (the station's river fold rate) with a plain band, stored dated; when the next batch of cards arrives, the stored number is shown against the measured one with the gap in points.
