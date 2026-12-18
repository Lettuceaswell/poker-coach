# Branch: The multiway lesson

# next

## I-004 · The multiway lesson
**Flashcards that appear in the matching spot** (next)
Pitch: Concept flashcards come up when a live hand matches their situation, not only on a spaced-repetition timer.
The moment: He misplays a spot, and the card for that exact spot shows up right after the hand ends.
Grows from: Concept flashcards with spaced repetition, graded decisions.
Borrowed from: Anki
First slice: When a graded decision matches a card's tag, show that card after the hand.

## I-031 · The multiway lesson
**Where you snap and lose** (next)
Pitch: A map of his postflop spots by how long he takes to decide and how much it costs him, which shows the spots where he acts fast and loses money.
The moment: After the session Levi taps "Your speed" and sees the 3-way flop bets he faces at the top: "you decide in 2 seconds, you lose 1.3 BB each". River calls sit at the bottom: "9 seconds, right 8 of 10". The lesson is not to play slower everywhere. It is to slow down at that one spot, the one he answers on autopilot.
Grows from: history.js logDecision already stamps rec.ms (decision time, v12-why, capped by MS_CAP) on every ClubWPT decision. ledger.js handTally prices each graded decision (br.lossBB, postLeak). Cross the two per leak type in club-post-leaks.js BOOK_IDS. (ROADMAP C: BB lost on the most expensive leak)
Borrowed from: own
First slice: One table in Analysis > Stats: leak type, median seconds, BB lost per spot, sorted by BB lost times quickness, with 20+ spots per row.

## I-037 · The multiway lesson
**Beat All Four** (next)
Pitch: In a multiway pot with a pair, the reveal shows one thing: four small faces, "you beat him" next to each, and one big number underneath, "you beat all four".
The moment: Levi checks top pair on a flop with four callers, the reveal opens, and no range grid and no odds bar are in sight. Cal, Sam, Bea and a nit sit in a row, each tagged "you beat him 74%", and below them in plain white, "Beat all four: 31%". He says out loud, "that's why I keep getting run over", and it lands because the big number is so much smaller than any of the little ones.
Grows from: the reveal's hand-strength-in-range and opponent range peek, plus the existing "multiway value-bet trust gate" in the solver (every number comes from the engine, the joint figure is the engine's own multiway equity, never a product I typed) (ROADMAP C: the Stage-3 exam "win big pots... multiway too" and Table Rating)
Borrowed from: Brilliant, one thing manipulable per screen, everything else removed
First slice: One reveal variant for flop/turn spots with 3 or more live opponents showing per-opponent head-up equity and the joint equity, with the range grid, odds bar and EV table folded behind "More".

## I-038 · The multiway lesson
**Blank the But-If** (next)
Pitch: The "Next time" card shows DO and hides the BUT IF as a cloze, and he taps the exception himself before it opens.
The moment: After a mistake he reads "DO: check. BUT IF [ ______ ] -> bet." Three chips sit under it: "four callers", "you hold the nuts", "you are last to act". He taps one, and the right one flips the blank to green; a wrong one shows why in one line. The rule is now something he completed, not something he read.
Grows from: the "Next time" block with DO / BUT IF / "table model" tag on the reveal, and the Why card (ROADMAP C: the 7 leak types closed, via leak-closed drills)
Borrowed from: Anki cloze deletion (the hidden span inside its own sentence) and SuperMemo's "one fact per card" rule: exactly one blank, never two
First slice: Cloze the BUT IF on only the multiway value-bet and top-pair-facing-a-bet reveals, with 3 chips built from existing rule data; log taps as retrieval, no effect on the grade.

## I-039 · The multiway lesson
**Class Slide** (next)
Pitch: A Ladder rung shows no cards at all, only a hand's class name and the number of callers, and the name slides down a class as callers are added.
The moment: The screen says "A strong hand" and "1 caller". He taps "+1 caller" and the words drop to "One decent pair", then "A weak pair", with the seven-class list from the "Know what you have" rung on the side with one slot lit. Then one question: bet or check? He learns that a top pair is not a fixed rank, it is a rank that depends on the crowd.
Grows from: the seven hand classes in rung 1 ("Know what you have": nothing yet ... a monster) and the Ladder's fading drills (ROADMAP C: Stage-2 "not losing", top 3 leaks closed)
Borrowed from: Anki minimum information (one fact only: crowd size moves the class) and Brilliant's single interactive
First slice: One rung, six spots, where the class label is computed by the engine from multiway equity bands, and grades are the existing ones; no board shown.

## I-046 · The multiway lesson
**Ahead Or Behind** (next)
Pitch: Before the coach reveal on a multiway flop, one tap says "I think I'm ahead / behind / no idea," then the reveal shows his actual chance against the callers' ranges.
The moment: Top pair, good kicker, three players still in. He taps "Ahead" because top pair feels ahead, then the reveal shows "You have 31% against what these three hold" and his tap sits next to it. The sting is the gap between what he said and the number, not the grade.
Grows from: "After I act" toggle, "hand-strength-in-range" on the coach reveal, and the orbit review's calibration questions (ROADMAP C: calibration hit rate)
Borrowed from: US Army AAR: participants state what they expected to happen before the facilitator shows what happened
First slice: One-tap three-choice chip on facing-bet flop spots with 3+ players; log the tap in the ledger; show it beside hand-strength-in-range on reveal.

## I-117 · The multiway lesson
**Name the lineup** (next)
Pitch: The lineup leap, made small enough to ship this week. Every multiway reveal gets one line naming who was in the pot by type, plus his running record against that lineup.
The moment: Three ways, he folds the turn, and the reveal says "Lineup: Station + Maniac. You're 4 right of 9 here, −11 BB so far." After a week he notices he never sees "Station + Station" lines in red. He starts calling multiway pots by who's in them, not by how many.
Grows from: I-036's lineup teaching unit, cut down to one label and one tally. It uses the persona of each live seat already stored on every ClubWPT decision (rec.br.posterior, js/roster.js). No new lessons, only the name and the count (ROADMAP C: BB lost per graded multiway spot, now readable by lineup)
Borrowed from: SHRINK I-036
First slice: Store a sorted persona-set key on each multiway decision. Print the label and the running tally for that key on the reveal. One row on Why you're losing names the costliest lineup.

# stretch

## I-006 · The multiway lesson
**Multiway postflop coach** (stretch)
Pitch: A postflop trainer that deals a flop with three loose players and asks for a plan before showing the solver line.
The moment: He has to say whether he bets, checks or gives up on a three-way flop before any answer appears.
Grows from: Postflop grading, drills, loose-pot focus.
Borrowed from: GTO Wizard
First slice: One fixed flop, three players, one question: what is your plan on the flop.

## I-040 · The multiway lesson
**Four-Caller Line** (stretch)
Pitch: A trainer plays one top-pair hand through flop, turn and river against four callers, one decision per street, and a miss restarts that hand from the flop.
The moment: He bets the flop, checks the turn, and on the river he bets, and the line goes red: "Back to the flop." Two seconds later he is on the same flop with the same four callers, and this time the turn check comes without a thought. The one-line comment under each right move says only "a third caller means a worse kicker is calling", and by the fourth replay he can say the line without looking.
Grows from: Ladder fading drills and the spot library of flop spots; the raise sheet's sizing buttons would be hidden in the trainer so the only choice is bet or check (ROADMAP C: Table Rating and the Stage-3 exam)
Borrowed from: Chessable MoveTrainer (a miss resets the line, right move plus a short comment)
First slice: Five lines of three streets each from the flop library, with a restart-on-miss rule and a one-line comment each, graded with the existing vs this table answers.

## I-042 · The multiway lesson
**Three Dots** (stretch)
Pitch: A river drill shows only the villain's face and his line as three dots (call, call, bet or bet, bet, bet), with no board and no hand, and asks how often this is a bluff.
The moment: Cal's face with a teal "STATION" tag and dots "call, call, BET". Levi taps "almost never", the dots turn into a hand, and Cal turns over two pair. Then Bea's face, "bet, bet, BET": he taps "often" and gets that right too. In ten seconds he has learned that the same bet size means two different things depending on whose face is attached.
Grows from: the rival cards (Cal the station, Bea the maniac), the river solver with the pool model, and the Ladder's "depends on the table" marks (ROADMAP A: the answers he can trust against the pool; moves the river check-up)
Borrowed from: Chessable's move-trail notation (a line is a short string you read left to right) and Brilliant's one-object screen
First slice: 12 river spots, 6 per type, with the villain line shown as dots, graded from the pool model's bluff frequency by bucket (almost never / sometimes / often).

## I-044 · The multiway lesson
**The Caller Line** (stretch)
Pitch: The app replays his multiway hand with the callers removed one at a time and shows exactly where bet turns into check.
The moment: In review, his top-pair check loses 6 BB and the screen draws a short bar: "4 callers: check. 3: bet. 2: bet." A marker sits at "4". He drags the callers off the table one by one with his thumb, and watches the verdict flip at the third. Over a month, a map fills in: for each pair strength, how many callers it takes before betting stops being right.
Grows from: the Analysis tabs and hand replay with grades, the multiway value-bet trust gate, and the overnight solves (ROADMAP D: the number of spots the solver trusts multiway; also moves leak pricing)
Borrowed from: own
First slice: One review screen for a flop value-bet mistake that re-asks the existing solver at 2, 3 and 4 callers (only where the gate trusts it) and prints the line, with no map yet.

## I-066 · The multiway lesson
**Rematch Table** (stretch)
Pitch: The morning after, the table deals him the same kind of hands that cost him, at the seat that beat him.
The moment: Bea, the maniac, sits left of him and his flop-pair hands keep arriving. He folds the one he used to call and the chip reads "Fixed: +6 BB vs last night."
Grows from: Roster of 40 regulars with histories (js/roster.js) and the ClubWPT 8-max table (ROADMAP C: leak drills in play)
Borrowed from: NFL film to practice-field rep, where the clip becomes the drill
First slice: A ten-hand table biased to deal one leak spot type and one named villain.

## I-112 · The multiway lesson
**The pots your preflop buys** (stretch)
Pitch: The flop-first table stops dealing random multiway pots and deals the ones his own preflop habits lead into, at the rate they lead there. If he cold-calls too wide, more of the dealt pots start with his weak offsuit hands on the flop, and the table keeps a running bill: what those pots cost him postflop, split by the preflop choice that bought them.
The moment: After 40 flop-first pots the summary reads: "31% of these pots came from your loose cold-calls. Those pots average -2.1 BB. The rest average +0.4." For the first time the preflop leak isn't a chart; it's the bad pots he just sat through. He tightens one cold-call range and the next session's deal visibly changes.
Grows from: The flop-first launch that deals 3–5 player spots (I-041), the ledger's preflop records and the shape.js habits, the hand store tag (ROADMAP B: spot ratings kept separate from the Table Rating; ROADMAP C: the postflop cost of a preflop leak, priced in BB)
Borrowed from: PUSH I-041
First slice: Weight the flop-first deal by his ledger's preflop action mix (open, cold-call, defend BB), tag each dealt pot with the preflop choice that would have led there, and show average BB per tag at the end of a flop-first session.

## I-114 · The multiway lesson
**The pot plays your hand** (stretch)
Pitch: After he commits, each opponent in a multiway pot shows what they would do holding his cards, based on their persona. The vs-this-table answer is shown as the one play that beats all three of their habits at once.
The moment: Flop, three ways, facing a bet with second pair. He calls. Three small faces appear: riverrat (station) "Call", tilted_tina (maniac) "Raise", mr_fold (nit) "Fold". Under them: "The best play vs these three: call. Tina's bets are wide and riverrat won't bluff the turn." He sees the lineup as three people with three opinions, and the right answer is the one that uses all of them. It isn't the scary average.
Grows from: I-086's rail reveal after the commit, with the voters swapped for I-036's live-seat personas (js/roster.js, rec.br.posterior per seat). The votes are shown only after he acts, change no grade, and are never offered in a live hand (ROADMAP C: BB lost per graded multiway spot)
Borrowed from: CROSS I-086 + I-036
First slice: On multiway reveals at the practice table, run each live seat's existing persona decide() on Levi's hand and spot, then show the three picks as face chips above the coach's vs-this-table answer.

# leap

## I-036 · The multiway lesson
**Learn the lineup, not the spot** (leap)
Pitch: The teaching unit changes from "a spot" to "who's in the pot": each multiway lesson is filed by its lineup (two stations and a maniac, or a nit and a casual), built from the regulars he keeps meeting.
The moment: Before a session the warm-up shows "Tonight's likely table: riverrat (station), tilted_tina (maniac), mr_fold (nit)". The three lessons it serves are the three-way pots with those exact types in them: "Station and maniac in, you have second pair: the maniac's bet is not the station's bet." Multiway poker stops being one scary blob and becomes a set of named lineups, each with its own rule.
Grows from: js/roster.js (40 regulars in pc-roster-v1, each with a fixed persona and seen count), the opponent model stored on each ClubWPT decision (rec.br.posterior per seat, rec.br.bettor, rec.br.live in club-post.js), and e013 summary.json by_spot_type (flop 3-way n 50, flop 4-way n 12). Lessons and drills are indexed by the sorted persona set of the live seats instead of by leak id alone. (ROADMAP C: BB lost per graded multiway spot)
Borrowed from: own
First slice: Re-tally his stored ClubWPT multiway decisions by the sorted persona set of the live seats and show the three lineups that cost him the most BB, each with its count.

## I-041 · The multiway lesson
**Flop-First Table** (leap)
Pitch: A table mode in which every hand begins on the flop, in a pot the app has already built with four callers, and the game is only the postflop pot.
The moment: He taps play and the cards are already dealt, the flop is on the felt, and the pot is 13.5 BB with five faces. No fold-fold-fold, no waiting for the one hand in seven that matters. Twenty minutes later he has played 40 multiway postflop pots, the thing he is weakest at, and the Home road shows how many BB he earned against Cal's callers.
Grows from: the ClubWPT 8-max table with swipe-to-fold, the bot types from real profile cards (station, maniac, casual), and the flop library v2 (ROADMAP B: the Table Rating, with spot ratings kept separate so the number stays honest)
Borrowed from: own
First slice: One launch button that deals from existing flop-library spots with 3 to 5 players, reuses the table, and records results in the existing hand store with a "flop-first" tag.
