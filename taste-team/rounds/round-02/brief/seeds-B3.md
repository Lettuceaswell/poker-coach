## I-200 · One form, read deeper
**Alive, Dead, Standoff** (stretch)
Pitch: Every one-pair multiway spot gets a one-word status before any action word, and the list of status words grows by one word per stage without changing the old ones.
The moment: Stage 1 has two words, "Alive" (bet, they'll pay) and "Dead" (give up). Stage 2 adds "Standoff": whoever puts more money in first loses it, so check and call small. Stage 3 adds "Fight": it depends on who's behind you. Levi's top pair, four callers, on a paired board reads "Standoff". He nods, because he's seen that word on this form 300 times. The word Alive still means exactly what it meant on day one.
Grows from: The NEXT TIME DO / BUT IF card and rung 11, "One pair: call small bets, fold big ones". The status is worked out from the spot's EV per action (the gap between bet, check and fold). Plain words only. (ROADMAP C: right-rate on one-pair multiway spots, plus F: new-player comprehension)
Borrowed from: Tsumego status words: alive, dead, seki (a standoff where neither side can safely play first) and ko (a fight decided by threats elsewhere). One word sums up the whole problem.
First slice: Show the status word above DO on the Today reveal for one-pair spots with three or more players, using the two Stage 1 words only, from EV thresholds frozen before showing it.

## I-158 · Danger signs
**Danger Mark On The Raise** (next)
Pitch: The one move that kills top pair in a loose pool, a raise from a player who only ever calls, gets a red mark the first time it happens, and the counter (fold one pair) is taught exactly once.
The moment: Stage 1, Levi bets top pair into four callers and Cal, the station whose card says "calls everything, folds almost nothing", raises. For half a second a red mark flashes on Cal's bet chip before the buttons wake up, and a single card says "A caller raised. One pair folds here." From that hand on, every time a station raises into him, at the table, in Today, in review, the same red mark flashes, and by Stage 3 he finds he's folding before it lands.
Grows from: The bet chip on each seat ("6 / 80%" on BTN, 03-table-flop-facing-bet), the rival type tags (STATION, Cal's tip "Never bluff him") and the OUR READ pills (ROADMAP C: BB/100 lost to "calls a passive player's raise with one pair")
Borrowed from: Sekiro: the red perilous-attack kanji that flashes before a thrust, and the Mikiri counter taught once in the tutorial and then used for the rest of the game.
First slice: When a seat whose read is station or casual raises postflop and the hero holds one pair, flash a red mark on that chip and show the one-time counter card the first time only; count marks seen and folds after them in the ledger.

## I-172 · The people in the pot
**The Regulars Learn Back** (leap)
Pitch: At Stage 3 his "vs this table" answer for a four-caller pot is priced against how these named regulars have actually played in his own hands, learned overnight on the PC.
The moment: Levi sits down and Cal, Dot and Rook are in the pot with him again, after 140 hands together. The reveal no longer says "vs a station". It says "vs Cal, who has called a flop bet 4-way 81% of the time across your hands", and the bet size it picks for his top pair is bigger for it. The table stops being a type and becomes people he knows.
Grows from: roster.js (pc-roster-v1, 40 named regulars with a persona, a seen count and a last date), the full action history the engine already replays per seat (poolbr observedActions), and rec.br.live plus rec.br.posterior saved on every decision. An overnight job on the PC fits a per-name stickiness from his own stored hands. It stays one "vs this table" answer, never mixed with Balanced. Stage 1 and 2 see only the type. Stage 3 sees the name and its count of hands. (ROADMAP E: BB per decision gap between the type answer and the per-name answer on his 4-way spots)
Borrowed from: own
First slice: A PC script that reads an exported backup, tallies each regular's flop call rate facing a bet in 3+ player pots, and lists the names whose rate sits outside their persona's stick band.

## I-140 · The coach steps back
**The rope that isn't clipped** (next)
Pitch: At Stage 2 the coach stays silent unless he is about to lose more than 2 BB, then it catches him, and the number of catches is how the app knows he's ready for Stage 3.
The moment: He is playing a four-caller top-pair hand, finger over Call on a big river bet. The screen holds for a heartbeat: "Caught. This call costs about 5 BB." He chooses again. At set end a plain count: "Caught 4 times this week, down from 9." It never alters a grade; it is a count of times the coach had to step in. At 0 catches over 30 hands the family is cleared for solo.
Grows from: the "After I act" toggle and the swipe-up-to-fold on the table, plus the per-option BB values the Coach reveal already holds (ROADMAP C: hands-to-Stage-3 pace)
Borrowed from: Climbing mock lead: you trail the rope without clipping it, so the belayer still catches the fall, and the falls you take tell the coach how ready you are
First slice: One trap condition (cost over 2 BB on this family) shows the catch card before the action is locked; count stored per week.

## I-184 · The lost-pot debrief
**The Blame Gauge** (stretch)
Pitch: Each debrief he first slides how much of the loss he blames on the cards, then the bars reveal the truth, and a running number tracks how much he over-blames luck.
The moment: Levi drags the slider to "70% cards, 30% me" after the Kings beat his pair. The bars show 25% cards, 75% call, and a small line on Home that week reads "You blame the cards 2.8 times more than the numbers do", which tightens to 1.4 over three weeks.
Grows from: The orbit review's 90% calibration questions and the approved "Cards took / your call took" bars. (ROADMAP B: calibration hit rate; F: feel)
Borrowed from: US Army AAR: participants state what happened and why before the facilitator reveals, so the gap becomes the lesson.
First slice: One slider before the bars on lost pots over 5 BB, stored in the ledger, and a single weekly average shown on the Analysis Stats tab.

## I-193 · A second person
**The Thursday Thread** (leap)
Pitch: The app becomes the place where his twelve friends argue about hands: one seeded hand is posted, everyone votes bet, check or fold, and the coach answers last.
The moment: Mo posts "Hand of the week: top pair, four callers, K-8-4." The seed lives in a link, not a manual hand entry. Eleven friends vote on their phones and a bar fills: nine bet, two check. Levi sees the room's bar and the coach's answer (check, +1.4 BB) side by side, and below them a line: "The room has matched the coach on 38% of these." The post-game argument now ends in a number, and the people in it are real.
Grows from: the stored flop library and the hand replay with grades, plus the sync/backup path; the self-hosted sync server holds only seeds and votes, no accounts and no payments. (ROADMAP F: Face)
Borrowed from: a poker Discord's hand-history channel (a hand posted as a fixed short form and replies as the lesson) and Twitch chat voting (the public vote bar that fills before the reveal).
First slice: One seeded hand as a link that opens the same deal on two phones, a tally kept on the sync server, and a reveal that shows the vote bar beside the engine's answer.

## I-177 · The price he sets
**A Fifth Of The Pot** (stretch)
Pitch: The pot is drawn as five slices, and the lesson is that top pair is worth a little more than one slice, not the whole pot.
The moment: Pot 13.5 BB sits on his screen cut into five slices of 2.7 BB; his pair glows a slice and a half. The note says "you're not 'ahead', you're 'a bit more than your share'," and when he bets 3x the slices turn into the bet he alone is paying for. At Stage 2 the slices become BB by street; at Stage 3 they split by caller, so the leak "you built a pot you own a fifth of" has a picture.
Grows from: the POT 13.5 BB readout and the Need 29% / Win 5% bar on the Today reveal (ROADMAP B: the BB shown on each decision, and C: a lesson per leak type)
Borrowed from: own
First slice: Draw the five slices on one four-caller reveal, with the pair's share shown as a measured slice count from the engine's own equity number.

## I-168 · His own mirror
**Drifting Toward Cal** (stretch)
Pitch: Two decaying averages of how often he just calls with top pair in multiway pots, one slow and one fast, drawn against the right rate, show when he is drifting into a calling station.
The moment: Thursday before a session, the warm-up shows two lines. The slow one, six weeks: he calls top pair four-way 38% of the time, the right rate on his spots is 35%. The fast one, this week, says 57%, and Cal's tiny face sits at the top of the chart. He has been tired and passive, and the drift shows before the leak tracker has enough hands to price it.
Grows from: rec.br.chosen and rec.br.pick on every counted chance with a timestamp, plus the one-button bits already packed into each leakstate seq code (encode(right, pol): which of fold, call or bet would have been right). Stage 1: the right rate only ("on your spots, top pair four-way bets about half the time"). Stage 2: the two averages. Stage 3: the gap is split by pool type of the bettor. (ROADMAP C: days from drift starting to a leak being priced)
Borrowed from: Strava Fitness & Freshness: one log, a 42-day and a 7-day decaying average, with the gap shown as its own line.
First slice: On the Leaks screen, two EWMA lines (half-life 21 days and 3 days) of his call share on counted top-pair 3+ player chances, with a flat line for the call share of the picks on the same chances.
