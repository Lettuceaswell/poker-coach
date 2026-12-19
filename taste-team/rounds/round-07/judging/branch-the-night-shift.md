# Branch: The night shift

# next

## I-639 · The night shift · reached independently by 2 people
**The Neta Case** (next)
Pitch: The top strip of the desktop console is a lit glass case holding the flops his PC solved overnight, each tagged with what his own past hands on that kind of flop cost or won him, so he picks the morning's study the way a sushi chef picks the day's fish.
The moment: 7:10 on a Saturday, coffee in hand, Levi wakes the 1920 screen. Six new flops sit in the case. One of them, K-7-2 with two of a suit, glows brightest: "you've played 31 hands on flops like this, −44 BB vs this table." He clicks it and the felt opens on that flop. Three years on, regulars say a console with no case would be a shop with no fish: the morning's catch is the reason they sit down.
Grows from: tools/solve9 morning accept.js and data/club-flop-lib/ (new solved flops each morning, invisible to him today), joined to the per-decision cost in js/ledger.js (ROADMAP F: share of overnight-solved flops he opens within a day, 0 today because he can't see them)
Borrowed from: Sushi apprenticeship: the counter's glass neta case, restocked each dawn from the market, where the chef points the guest to what's best today
First slice: A strip at the top of the desktop Home that lists last night's accepted flops. Each shows the count of his ledger decisions on that flop family and their summed BB cost, labelled vs this table. Clicking one deals a hand on that flop.

## I-668 · The night shift
**Since You Left** (next)
Pitch: The Morning Edition cut down to one headline line across the top of desktop Home, written from the biggest priced change in the ledger since he last opened the console.
The moment: He opens the console on Wednesday and the top line reads "Since Monday: calling rivers with bottom pair, 41 → 29 BB." Nothing else moved and nothing else is in the line. He feels like the boss checking the overnight number before the staff speak, and he clicks it to see the hands.
Grows from: js/ledger.js BB cost per leak and the existing Home tiles; one fixed rule (largest drop or rise in any leak's BB per 100 decisions since last open, vs this table only), and "No change since Monday" when nothing moved (ROADMAP F: legibility of the whole operation in one look)
Borrowed from: I-612 (SHRINK)
First slice: Store the last-open timestamp, diff each leak's cost since then, print the largest change as one line with the session count as its edition number.

# stretch

## I-597 · The night shift
**Solver Spot Library Browser** (stretch)
Pitch: A browsable library of solved spots, filterable by position and board, that you can open straight into a drill.
The moment: You filter to the button on a dry flop and a spot card appears ready to train.
Grows from: the desktop home screen (ROADMAP F: desktop legibility)
Borrowed from: own
First slice: A filterable list of solved spots with position and board columns and an "open" button per row.

## I-607 · The night shift
**Solve Slots** (stretch)
Pitch: The console has four "solve slots" for the overnight solver, each showing a real flop cooking with a real countdown, and a finished one waits to be opened by playing that flop.
The moment: He sits down at 7 a.m. and slot two is lit gold: "K-7-2 rainbow, 4 callers, solved, 0.8% off". Slot three still shows a bar sinking toward the 1% line with "about 40 min left". He taps the gold one, the flop drops onto a small table, he picks his play cold, and only then does the solve's answer open with its BB price.
Grows from: tools/solve9 (the overnight plan and its logs), data/club-flop-lib/ (the stamped flops), and the "Fog that your hands clear" / "Mail from the Solver" ideas, which this does not repeat: this is the visible production line, not the grading. Slot time left comes from the solve's own log; a slot opens only when the accept step stamped it. (ROADMAP D: ClubWPT flops solved and stamped; also F)
Borrowed from: Clash Royale chest slots: a fixed few slots, each with a countdown that runs while you are away, and a tap-to-open ready state.
First slice: Read the last night's solve log and accept list into a four-card strip on the desktop Home with the real flop, status (solving, solved, thrown out) and time left, and let the solved ones open into one cold-play spot.

# leap

## I-612 · The night shift
**The Morning Edition** (leap)
Pitch: The console opens on one front page each day, the same shape every day, with a numbered edition and a single headline picked from the biggest honest change in his operation.
The moment: At 7 a.m. the page reads "Edition 212: THE RIVER LEAK GOT CHEAPER", with a tall column of what changed under it: rating settled, three flops solved, Mara firmed up, one bill down. He reads it like a boss reading the overnight report, and the shape is identical to yesterday so he sees at a glance what moved. Past editions stack in a drawer to flip through.
Grows from: all the existing numbers (js/rating.js, js/club-post-leaks.js, data/winrate.json, js/roster.js, data/club-flop-lib/) with the ledger as the source; the headline is chosen by a fixed rule on the biggest decision-driven change, and a day with no change says so. (ROADMAP F: legibility of the whole operation in one look; also C)
Borrowed from: Wordle's one fixed edition per day, and Strava's weekly story where the app picks the biggest change and makes it the headline.
First slice: One static page generated from today's tiles with a fixed five-slot layout, a headline rule over three change types, and the edition number stored in a list.

## I-621 · The night shift
**The Morning Deck** (leap)
Pitch: Every flop the PC solved overnight arrives on the console as a card in a physical deck that grows each morning, which he can riffle, fan and flick.
The moment: Levi sits down and the deck on the desk is thicker than it was last night, with a gold edge on the new cards. He holds the mouse button and drags across it, fanning it out; the cards rise and tilt toward the cursor; he flicks one off the top and it spins to a stop face up, showing a flop and one plain word. Nothing is asked of him; he fans it again.
Grows from: The overnight solves (tools/solve9/, data/club-flop-lib/), which arrive each morning and are invisible to him today. Each card is one real solved flop; the deck count is the number of solved flops in the file. (ROADMAP F: face score P1, currently 4.0)
Borrowed from: Balatro: the deck view, where cards fan out, lift and tilt toward the cursor, and the deck's thickness shows what you have.
First slice: Read the flop library file, draw the flops as stacked cards with the last night's batch edged gold, add a hold-drag fan. No answers on the faces yet.
