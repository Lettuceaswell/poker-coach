# Branch: The people in the pot

# next

## I-169 · The people in the pot
**How Sticky, Not How Many** (next)
Pitch: At Stage 3, the top-pair four-caller lesson shows that the answer depends on how sticky the callers are far more than on how many there are.
The moment: Levi has played by "four callers, slow down" since Stage 1, and it was right most of the time. At Stage 3 the reveal lines up his four callers by stickiness, and one sentence appears: "In the app's test of 24 tables, making callers less sticky changed 28 answers. Changing how the number of callers counts changed 4." The rule he learned still holds. He now knows why it holds.
Grows from: research/optimal/experiments/e013-model-risk/summary.json drivers ("stick x0.7" 1.76 BB, 28 spots; "mwk x0.7" 0.10 BB, 4 spots; passive picks flip 20% vs aggressive 4%) and the stick knob per persona in js/bots.js. Stage 1 keeps the count rule. Stage 2 adds the stickiness pips on the faces. Stage 3 shows the measured sentence and that check/call answers flip five times as often as bet answers. (ROADMAP C: share of Stage 3 top-pair multiway checkpoint spots he gets right on the passive-pick side)
Borrowed from: own
First slice: A Stage 3 concept card that holds the two E013 numbers and three of his own counted top-pair 4-way spots, each with the callers' believed types from rec.br.posterior.

## I-189 · The people in the pot
**Say It Out Loud** (next)
Pitch: Each caller at the table says one line in his own voice that announces his type ("I never fold a pair"), and after the hand the app shows whether the line was true.
The moment: He bets top pair on K-8-4 and Cal's bubble pops up, "A pair is a pair, friend." Four callers, four bubbles. At showdown Cal turned over 7-6 on a K-8-4 board and the card under his face says "He said it. He did it." He stops thinking "four callers" and starts thinking "Cal is in, and Cal never goes away."
Grows from: the bots' types (station, maniac, nit, casual, reg) and Cal's rival-card line "I didn't drive here to fold", plus the 51 real profile cards the bots are built from; the line is chosen from the bot's measured call-with-a-pair rate, so Stage 1 hears it plain and Stage 3 hears subtler lines (a nit says "I only play good cards" and then calls with ace-high) that he must discount. Never changes a grade. (ROADMAP F: Face)
Borrowed from: live table talk, where players announce their style and the announcement is itself the tell (the "I never fold a pair" line).
First slice: Five lines, one per type, shown as a bubble over each seat that calls a flop bet in the Cal/Bea/Sam/Carl/Kim seats, with one "he said it, he did it" line on the end-of-hand card when the claim is shown at showdown.

## I-190 · The people in the pot
**Why They Called** (next)
Pitch: When four people call his top-pair bet, each caller's seat gives a one-line reason in his own voice for why he is still in.
The moment: The hand ends and he sees four small cards flip, each with a sentence: Bea "Any ace is a hand", Sam "I had a flush draw and a hunch", Carl "Honest, I just had the king", Cal "Pot's big". He sees that the pot is full of reasons to call, not four people with nothing. The word "callers" stops meaning a crowd and becomes four hands that each have a way to win.
Grows from: the end-of-hand card ("BTN wins 18.6 BB · Three Kings", "Mistake: flop call -1.6 BB avg") and the opponent range peek; each caller reason is drawn from that bot's real range at the flop (pair, draw, ace-high, nothing) and said by type, with Stage 1 showing only the hand name, Stage 3 the range share ("a flush draw is 1 in 5 of Sam's calls"). (ROADMAP C: Climb)
Borrowed from: the radio second-guess segment, where every caller gives his reason in one breath and you can judge the reason before the host does.
First slice: On the end-of-hand card for any multiway pot, the winner and each caller who showed down get one reason line from a table of 5 types by 6 hand shapes (30 lines).

## I-198 · The people in the pot
**Count the Heads** (next)
Pitch: In a pot with three or more opponents, the bet buttons stay dim until he taps each caller's face once, and what one tap shows grows deeper at each stage.
The moment: Stage 1: he taps four faces, "1, 2, 3, 4", the buttons light up, and he bets. That's the whole form. Stage 3, three years in, it's the same four taps, but each face flips to show that player's type and the one hand that player would raise him with, and by the fourth tap he already knows. Players say the four taps are what they do in their heads at the real table now. It's the bow before the kata.
Grows from: The table's seat faces, the turn-order highlight and the "OUR READ" line. The tap order is the order they act after him. (ROADMAP F: graded multiway decisions made with every caller counted, plus C: 4-way flop spot rating)
Borrowed from: The karate "yoi" (ready stance) before every kata, and the bunkai idea that the same motion is read deeper at each belt.
First slice: Practice table only (never the real site). In pots with four or more players, add a tap-each-face gate whose Stage 1 reading is just the count. Measure whether 4-way flop mistakes fall.

## I-210 · The people in the pot
**Cal's Count On The Tag** (next)
Pitch: The "Regulars Learn Back" leap, made shippable this week: at Stage 3 the STATION tag on a four-way reveal gets the regular's name and one true count from his own hands, and the answer itself doesn't change.
The moment: Levi's top pair, four callers, the reveal says bet. Under it, where "vs a station" used to be, it now reads "vs a station: Cal, called a flop bet 4-way 31 of 38 times with you." It is the same answer, but he knows Cal now. Next week, when the overnight per-name answer arrives, the count is already where it will sit.
Grows from: roster.js (pc-roster-v1: name, persona, seen count, last date) and the per-seat action history the engine already replays (poolbr observedActions). It is counted on the phone from stored hands, and shown only when there are 10 or more chances. It is a label on the "vs this table" answer and never feeds a grade. (ROADMAP E: share of Stage 3 four-way reveals that name a known regular)
Borrowed from: I-172
First slice: A phone-side tally of each named regular's flop call when facing a bet in 3+ player pots from his stored hands, printed under the type tag on Stage 3 reveals for regulars he has 10+ chances against.

# stretch

## I-161 · The people in the pot
**Four Chairs Fill Up** (stretch)
Pitch: The top-pair-four-callers spot gets its own little table with four empty chairs, one per caller type, and a chair fills only when his record proves he plays top pair right against that type; whoever sits there then speaks one line in every later reveal of the spot.
The moment: Stage 1, the table has one chair lit: "Any caller: bet your top pair." Months later, at Stage 3, Levi's fold to Bea's turn shove fills the third chair, and Bea walks in and sits down. The next time he has top pair four-way with a maniac in it, the reveal carries one line in her voice: "I shove draws here, sugar. Call me down once, not twice."
Grows from: The Home table picture with locked seats ("NEXT The loose table"), rival faces and tips (Cal, Bea, Sam), and the 40-name roster types (ROADMAP C: types covered in the 4-way top-pair family, 1 of 4 to 4 of 4)
Borrowed from: Dark Souls: Firelink Shrine filling with the people you freed, each standing in a fixed place and offering one thing.
First slice: One page for the top-pair 4-way family showing four type chairs (station, casual, fish, maniac) lit from ledger results by caller type, and one canned line per filled chair added to that family's reveal.

## I-170 · The people in the pot · reached independently by 2 people
**Read the Callers First** (stretch)
Pitch: Before the reveal in a multiway pot he guesses what kind of player each caller is, and his guess is graded against what the engine believed from their actions.
The moment: Stage 2, a four-way flop, he holds KQ on K-9-4. Before the coach opens, he taps each face once: station, casual, station, maniac. The reveal shows the engine's belief beside his: he matched three. The one he missed, he called a station, but the engine read him as a nit from his preflop raise, and that one read is why the answer was check, not bet.
Grows from: rec.br.posterior (js/club-post.js enrich stores poolbr makePosterior's marg: per live seat, the chance of each player type given what that seat did) and rec.br.live. Stage 1: no guessing, just the one word the engine believed for the bettor. Stage 2: tap a type for each caller, scored on matches. Stage 3: the reveal also shows the seat's real type from the roster (pc-roster-v1 persona), so he sees when the engine itself was fooled. (ROADMAP C: read match rate on 3+ player spots)
Borrowed from: own
First slice: On counted 3+ player flops, an optional one-tap type row per caller before the reveal, scored against the top type in rec.br.posterior and stored as a read tally.

## I-178 · The people in the pot
**The Dark Seat** (stretch)
Pitch: In a four-caller top-pair spot, one caller's face is dark, and the lesson is to say what that unseen hand must be for the bet to be right.
The moment: Three players show their faces, a nit, a station, a maniac, and the fourth seat is a grey silhouette. He taps "pair" and "draw" until the bet he wants to make still works; if no guess makes it work the app says so ("every hand he could hold beats your bet"). The dark seat is the one subtraction: the missing caller is the whole lesson.
Grows from: the face for every player and persona types on the table (BTN has the shocked face, HJ the red cap) (ROADMAP C: the lineup-aware Stage 3 postflop rung)
Borrowed from: Brilliant (one interactive per screen, here "fill in the missing piece") and Anki's cloze deletion applied to a seat.
First slice: One spot where the dark seat's possible hands are a stored list from the overnight solve, and the tap grid shows whether each guess still makes the bet right.

## I-191 · The people in the pot
**The Call-In Panel** (stretch)
Pitch: After a top-pair hand a panel of the table's people phone in with opposing takes on his flop line, each wrong in the way their type is wrong, and he taps whose take the engine agrees with.
The moment: Flop line done, the coach goes quiet, and Cal says "Bet big, they'll pay", Carl says "Check, four callers means someone has you", Bea says "Bet and keep betting". He has 10 seconds and one tap. The coach then shows a tick by one voice and a sentence on why the other two were right only at a different table. At Stage 1 one voice speaks (Cal); at Stage 2 two (Cal and Carl) so he sees bet versus check; at Stage 3 all five, and the one who is right changes with the lineup.
Grows from: the Why card built from numbers on the reveal, the Balanced versus "vs this table" answers (each caller's take is labelled with which kind it matches, never mixed), and rival tips like Cal's "Never bluff him". (ROADMAP C: Climb)
Borrowed from: the sports-radio second-guess segment of a 4th-down call: several callers with opposite certain takes, and the host settling it with a number.
First slice: Two scripted voices (Cal, Carl) on the Why card for one family, "top pair, 3+ callers, flop", with a one-tap pick before the check mark appears.

## I-192 · The people in the pot
**Be The Caller** (stretch)
Pitch: A drill deals him one of the four callers' hands and has him play the pot from that seat against a bettor who has top pair.
The moment: He is Cal, holding 7-6 on K-8-4, facing a bet from the "hero" bot. He calls because it feels right, and the app says "You were getting 3.2 to 1 and had 8 outs, that call is fine." Then it deals him Sam's hand and the same call is a -2 BB mistake. The one time he is on the caller side he learns what those four people are actually holding and why top pair gets so little of the pot.
Grows from: the flop-facing-bet screen (the "Call 6 BB / Raise 12 BB" bar and the hand-strength tile at bottom right) and the stored ClubWPT flop library; the seat swaps, the answer is graded against that player's own range, and the score is its own spot rating, "caller, 4-way flop", kept apart from his bettor ratings. (ROADMAP D: Depth)
Borrowed from: own
First slice: Twenty stored flops from the library, each dealt from the caller's side, graded by the existing call/fold answer and counted in a separate line on the Leaks screen.

## I-194 · The people in the pot
**Cast The Pot** (stretch)
Pitch: He picks which four people are in the pot, from the roster, and sees the same top-pair flop change its answer as the cast changes.
The moment: One flop on screen: K-8-4 with his pair of kings. Below, five face slots. He drops in Cal, Cal and Sam and the answer says "Bet 3/4 pot, they pay." He swaps one Cal for Bea and the bar flips to "Check, Bea raises" with a plain price in BB. He has moved the answer with his hands and learned that the table matters before any rule told him so.
Grows from: the roster of 40 regulars with types (js/roster.js) and the pool-aware ClubWPT flop library (overnight solves); only combinations already solved are offered, and the rest are greyed with "solving tonight". At Stage 1 the cast is two faces, at Stage 2 four, at Stage 3 the full lineup of tonight's table. (ROADMAP D: Depth)
Borrowed from: the PokerStars Home Games table, where the host picks who sits in each seat, so the cast is the game.
First slice: Three fixed casts for one stored flop (calling station x4, mixed, nit-heavy) switched by three face-tap buttons, each showing its stored answer.

# leap

## I-172 · The people in the pot · reached independently by 2 people
**The Regulars Learn Back** (leap)
Pitch: At Stage 3 his "vs this table" answer for a four-caller pot is priced against how these named regulars have actually played in his own hands, learned overnight on the PC.
The moment: Levi sits down and Cal, Dot and Rook are in the pot with him again, after 140 hands together. The reveal no longer says "vs a station". It says "vs Cal, who has called a flop bet 4-way 81% of the time across your hands", and the bet size it picks for his top pair is bigger for it. The table stops being a type and becomes people he knows.
Grows from: roster.js (pc-roster-v1, 40 named regulars with a persona, a seen count and a last date), the full action history the engine already replays per seat (poolbr observedActions), and rec.br.live plus rec.br.posterior saved on every decision. An overnight job on the PC fits a per-name stickiness from his own stored hands. It stays one "vs this table" answer, never mixed with Balanced. Stage 1 and 2 see only the type. Stage 3 sees the name and its count of hands. (ROADMAP E: BB per decision gap between the type answer and the per-name answer on his 4-way spots)
Borrowed from: own
First slice: A PC script that reads an exported backup, tallies each regular's flop call rate facing a bet in 3+ player pots, and lists the names whose rate sits outside their persona's stick band.
