## I-558 · Fair fights between friends · reached independently by 2 people
**Stones On The Board** (stretch)
Pitch: A stronger and a weaker friend play an even match by each answering spots pitched at their own level, and before it starts the screen lays one stone per gap in skill on the weaker player's side, like a Go handicap game.
The moment: Levi (Stage 3) and his brother Ty (Stage 1) open a Saturday match, and Ty sees four black stones click onto his side of the board. That's the gap, stated honestly. Twenty spots later Ty wins, because he beat his expected score by more than Levi beat his. He screenshots the four stones next to "Ty won, even game". Three years on, "how many stones do you give him?" is how the family talks about each other's poker.
Grows from: The spot ratings in Glicko-2, which already know each player's expected score on any spot, and Today's 70–85% edge picking (tools/edge-test.js). Each friend gets a set at their own edge, and the winner is whoever beats their own expectation by more, in BB lost per decision. Stones = rating gap ÷ a fixed step, shown and never hidden. Table and Balanced matches are separate. A match never moves either rating; only the decisions inside it count, as they always do (ROADMAP B: fair cross-rank comparison from existing spot ratings; F: friend play that rewards only better decisions).
Borrowed from: Go club handicap stones: one stone per rank of difference, placed on fixed star points, so the game is even and the win is real for either player.
First slice: An async 10-spot match between two accounts, each set picked by the existing edge picker. The result card shows the stones, each player's "right vs expected", and the winner.

## I-528 · Friends at your table · reached independently by 4 people
**Dan's Ghost Gets Better** (leap)
Pitch: A friend appears as a bot at your practice table, playing the way his own recorded decisions say he plays, and every leak he closes is closed in the ghost too.
The moment: Levi sits at the loose table and the seat to his left wears Dan's face. Last week Dan's ghost called every river; this morning a note says "Dan stopped doing that Tuesday" and the ghost folds the river for the first time. Levi realises he has been practising against an opponent who learns from what Dan learns.
Grows from: the shape numbers in js/shape.js ("you play like the station"), the bot cast of 51+ profile cards, and the roster's per-player history in js/roster.js (ROADMAP B: practice vs a real, changing player)
Borrowed from: Animal Crossing villagers, who exist whether or not you are there and are different each time you come back; here the villager is a friend.
First slice: One friend's shape numbers mapped to the nearest bot parameters, and re-mapped whenever his numbers change.

## I-530 · Learning together
**Sent Ahead** (leap)
Pitch: You can send a Ladder rung you already cleared to a friend, and when he passes it your own memory meter for that concept gets a "taught" mark and a one-question refresher.
The moment: Dan passes the pot-odds checkpoint at 11 p.m. and Levi's phone shows at 7 a.m.: "Mia passed Pot odds, the rung you sent. Here is one question to keep it sharp." He answers it, the meter for the concept moves, and a small gold "taught 1" appears on his concept page. He cleared the rung months ago; teaching it makes him hold it for longer.
Grows from: the honest concept memory meters in Concepts and the Ladder's checkpoint (ROADMAP B: concept retention, C: rungs cleared)
Borrowed from: Duolingo Friend Quests (a goal that needs a friend's action) and own, with the protege effect (teaching helps the teacher) as the learning basis, which is moderately well-evidenced.
First slice: A "send rung" action, a pass event routed to the sender, and one refresher question scheduled in the existing 1/3/7/16-day quiz.

## I-544 · Proof outside the app
**Ahead Of The Close** (stretch)
Pitch: When an overnight solve moves an answer and an old decision of his was closer to the new answer than the old one, he earns a quiet stamp, and friends can see how many stamps he holds.
The moment: At 7 a.m. Dan's card says "3 of your old decisions were ahead of the solver this week." One is a river call from October that the new overnight pool solve now prefers by 0.4 BB. The stamp shows only the count and the hands behind it, and cannot be gamed because it only pays when the solver later proves him right; a friend who sees "Dan: 17 ahead" understands that he thinks, not just that he plays a lot.
Grows from: Ledger rows with MODEL stamps (I-341) and the overnight solve outputs in tools/solve9 that are "invisible to him" (ROADMAP A: Truth; B: a number that cannot be farmed)
Borrowed from: Closing-line value in sports betting: a pick is judged by whether the market later moved toward it, not by whether it won
First slice: On re-price, flag any ledger row where his chosen action's EV gain exceeds the engine's earlier best by a set margin, and count them on his profile.

## I-556 · Rank worn on the face
**Tape On The Frame** (next)
Pitch: Each leak you close wraps one thin strip of white tape around your face's ring, so any friend can count how close you are to the next stage without reading a number.
The moment: Mo opens the friends list and sees Levi's face with four white bars on its teal ring. He laughs out loud: "four stripes, he's testing this week". Levi never posted anything; the tape said it. A year later Mo can't picture the friends list without counting tape first.
Grows from: The rating card's "Leaks fixed 0 of 7" row of empty dots, and the coloured rings on rival portraits (Cal's teal, Bea's red, the yellow "You" ring). The ring colour is the stage and the tape is the leaks closed toward that stage's exam. Tape is earned only when a leak closes by the rule already written ("Closes at 31 of your latest 35 right"), and it comes off if the leak reopens (ROADMAP F: leaks closed shown where friends look; feeds C, stage exams reached).
Borrowed from: BJJ, the professor wrapping athletic tape round the black bar of the belt in front of the class.
First slice: Draw 0 to 7 tape bars on your own face ring on Home, driven by the existing leaks-closed count, plus a one-line tooltip: "4 of 7 leaks closed. Tape comes off if one reopens."

## I-516 · Safe on every device
**The Save Log** (next)
Pitch: Your account shows every save it ever kept, like a commit history: when, which device, what changed. Tap any day to get it back.
The moment: Levi's phone died mid-week and the new one feels empty. Gear → Your data → History lists "Tue 9:14 pm · iPhone · +34 ClubWPT hands, +12 drill answers" and below it "Sat · Linux computer · kept when you chose the other copy". He taps Tuesday and sees "183 hands, 1258" before he restores it. Nothing he did was lost, and he can see that.
Grows from: The server already writes `history/<time>-rev000123.json` and `-stash-<why>.json` (KEEP 30 revs, the last one of each day for 90 days, 100 stashes) with `device` on each. js/backup.js `summarize()` / `summaryText()` already turn stores into "183 ClubWPT hands, 40 drill answers". It needs a `GET /api/history` that returns summaries (not stores) and the difference between neighbouring revisions. (ROADMAP F: COMPARISON "Sync across devices" row: safety you can see)
Borrowed from: Git's `git log`: each commit has an author (here, the device), a time and a parent, and you can check out any one of them.
First slice: A server route that lists history files with summarize() run on each. A read-only list in Your data, with no restore button yet.

## I-532 · Your face
**Photo Day After The Score** (next)
Pitch: The face is not chosen at the door; it is chosen at the moment the first rating is revealed, so the portrait becomes the face on your road, not a form step.
The moment: She has just seen 1078 and "Already past Bea". The next card is a photo booth: four pre-drawn frames of faces (not a builder yet) drop in like a strip from the slot, one try, and she taps the one that feels like her. The pick lands on the "You" bubble on the road, now at 1078 beside Bea's goggles. The booth strip stays in her profile as the day-one photo.
Grows from: the 12-placement-result screen ("Your starting Table Rating" then "SEE IT ON THE ROAD") and img/faces/you.webp (ROADMAP F: reward on first rating, picture-set completion rate)
Borrowed from: Passport photo booth (a strip of four, you keep one, the strip is the document) plus Switch first boot (icon picked, then it sits at the home screen straight away)
First slice: After the placement result, show four candidate faces from the pre-drawn set in a row, and write the pick onto the "You" bubble on the road.

## I-509 · Your face · reached independently by 2 people
**Pick The Closest Regular** (stretch)
Pitch: The face builder starts by asking which of the table regulars looks most like you, then lets you step to faces that differ by one trait at a time, all pre-painted overnight.
The moment: He scrolls the sheet of 78 regulars, taps the guy with the black hoodie and glasses, and four neighbours bloom around it: same face without glasses, lighter hair, darker skin, a beanie. He taps "no glasses", four new neighbours bloom, and after five taps the face looks like him and the coach says "Sitting down as you."
Grows from: the 78-face sheet img/faces/table.webp and the overnight face drawer (tools/faces/draw.py, cast.json); because painted faces can't be layered, the builder becomes a walk through a graph of pre-drawn faces, one trait step per tap (ROADMAP F: v13-face, the builder costs a few taps and still lands on a face he claims)
Borrowed from: Mii Maker: "Start from a look-alike" shows ready faces, you pick the closest and only then adjust.
First slice: Draw 6 one-trait neighbours for 12 base regulars overnight (about 70 faces) and ship the pick-then-step picker for those 12.
