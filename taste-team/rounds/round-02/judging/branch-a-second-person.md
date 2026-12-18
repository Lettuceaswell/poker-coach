# Branch: A second person

# next

## I-223 · A second person
**Say It To Someone** (next)
Pitch: After he learns the Stage 1 top-pair-four-callers rule, the app hands him a thirty-second spoken script to say to a real person, and the person asks him the three questions a newcomer always asks.
The moment: Levi is at the kitchen counter and his brother-in-law, who has never played, is eating cereal. Levi taps "Say it to someone", the phone shows one plain sentence ("One pair, four callers: it is usually a check-and-call, not a big bet") and the number "matches in X of Y spots here", and the brother-in-law reads out "Why not bet? What if I hold ace-king? What if it is only two callers?" Levi answers aloud, then checks each answer against the card's "but if" line, and his stumble on the third question is the thing he drills next. This happens before or after a session, never at a table.
Grows from: The "NEXT TIME DO ... BUT IF ..." card on every reveal and the Stage 1 rule with its truth rate ("matches in X of Y spots here"). (ROADMAP C: the Stage 1 to Stage 2 climb, rules he can state, not only follow)
Borrowed from: Feynman-style teach-back and the classroom "turn and tell your neighbour" routine; the detail taken is that a real listener's naive question exposes the gap before a quiz does.
First slice: One card for the top-pair-four-callers rule only: the sentence, the number, three fixed questions with the plain answer to each, and a "which question did I miss" tap that queues one drill from that exception.

## I-224 · A second person
**Friends In The Seats** (next)
Pitch: Before a practice session he names four seats after the real people he plays with on Thursday, and each name wears the face of the nearest existing table type.
The moment: The flop-first four-caller pot deals, and the callers are labelled Dad, Doug, Marcy and the guy from church, each with the grin of Cal or the goggles of Bea. Levi has a pair of kings and the thought that arrives is not "four callers" but "Dad never folds and Marcy never bets", and he checks the top-pair line anyway. At reveal the grade is exactly what it would have been against the plain faces; only the room feels different.
Grows from: The rival faces and type labels (Cal STATION, Bea MANIAC), the 78 table faces and the roster of 40 named regulars (js/roster.js). (ROADMAP F: the feel and return rate of the table)
Borrowed from: Pokerstars Home Games and Wii Sports "Mii" casts: the detail taken is that a table you recognise as your own people is re-read with more care than a table of strangers.
First slice: One settings field, "Seat names", four text boxes that replace display names in the existing roster for the practice table; the type under each name is picked from the five existing types by one tap, and no grade, solver input or stored record reads the name.

## I-225 · A second person
**The Fridge Ledger** (next)
Pitch: Two or three people who learn together keep a shared one-line ledger for just the top-pair-four-callers family, scored by decision cost in BB and never by chips won.
The moment: Thursday after the game, Mo's phone shows a short list: "Top pair, four callers, this week: Levi gave up 1.1 BB a spot, Doug 2.4, Marcy 0.3." Nobody can say "I got unlucky", because the number ignores the river, and Doug laughs and asks for the card that explains the 2.4. The ledger resets only when somebody asks for it.
Grows from: The per-decision ledger with cost (js/ledger.js), the "Cards Took, You Took" split of what the cards took against what his decision took, and the spot-family tag. (ROADMAP B: the rating of a spot type, with an honest comparison across people)
Borrowed from: The fridge ledger at a home game, a magnet sheet of who owes what; the detail taken is that a ledger kept in plain sight and at one fixed place is read every week, and that it holds one column only.
First slice: An export of one line from the existing ledger (family, count, average BB given up) into a copyable text block of three names, pasted into the group chat by hand, with no server and no accounts.

# stretch

## I-226 · A second person
**Hot Potato Pot** (stretch)
Pitch: Two friends play one four-caller pot as a relay: the first plays the flop and sends it on, and the second inherits the pot the first one built and plays the turn and river.
The moment: Levi bets the flop big with top pair and sends the hand to his friend Doug's phone. Doug opens a turn card in a pot of 34 BB he never chose, and has to decide with one pair against Levi's size. When the hand ends, the end-of-hand screen shows two cost lines side by side, and the first thing both of them see is that Levi's flop bet made Doug's job impossible, at a price in BB.
Grows from: The table's flop-to-river reveal flow and the Caller Line idea (where bet turns into check), plus the end-of-hand bars that split the cards from the decision. (ROADMAP C: understanding that a flop decision sets up every later one, priced for the Stage 2 climb)
Borrowed from: Relay and tag-team formats, and correspondence chess by post: the detail taken is that each player inherits a position they did not choose, so the cost of an earlier move falls on someone who can feel it.
First slice: The hand is stored as a small text code (seed, flop line, pot) that is copied by hand into the friend's app; the second half plays from a stored state, with each person's grade shown only on their own street.

## I-227 · A second person
**Mirror Seat** (stretch)
Pitch: A real newcomer plays the first rung of the Ladder on his own phone, and Levi sees the newcomer's top-pair plays in a mirrored copy of his own Stage 1 history.
The moment: Levi's niece plays six top-pair spots on her phone while he does the dishes. Afterwards he opens a page that shows her answers beside the ones he gave on his first day, spot by spot, with his old answer and hers sharing a colour when they match. He sees that she calls a big flop bet with top pair four ways, which was his leak too, and that the thing which stopped him is the same sentence he can now say to her.
Grows from: The placement test's fifteen spots with "Your first fifteen" day-one answers, and Ladder rung 1 ("Know what you have", the seven hand classes). (ROADMAP C: a faster Stage 1 to Stage 2 route, and a check that the rules he has learned work on a person who has not)
Borrowed from: Twitch co-streaming and "watch me react to my first video" formats, where a second person's raw take is set beside the host's; the detail taken is that the viewer learns most at the points where the two diverge.
First slice: Levi sends the niece one fixed six-spot link that runs in the browser with no account and returns her six answers as a text code; he pastes the code into a page that overlays them on his own day-one answers.

## I-228 · A second person
**Beat The Line** (stretch)
Pitch: A friend sets a "morning line" for his week, a number of BB he will give up in top-pair-four-caller spots, and the line is settled by decision cost, never by chips won.
The moment: On Sunday Mo texts the line: "Levi gives up under 1.5 BB a spot in four-caller top pair this week." Through the week the phone shows only a small bar with the current figure, and on Friday the result lands as "Beat the line by 0.4 BB", with the three spots that moved it most. Mo cannot be proven right by a lucky river, because the number never sees one.
Grows from: The leaks priced in BB (shape.js, "Why you're losing"), the "Cards Took, You Took" split, and the spot-family tag. (ROADMAP B: a family-level measure that others can point at)
Borrowed from: The Daily Racing Form morning line and past-performance figures: a handicapper posts a number before the event, and the form is judged against conditions rather than the winner's purse.
First slice: Levi types the number his friend sent into one field; the app compares it with the average BB given up from the ledger for that spot family over seven days and shows over or under, with no network involved.

# leap

## I-143 · A second person
**Pip, the new driver** (leap)
Pitch: At Stage 3 the roles swap: a newcomer named Pip plays the four-caller top pair hand badly, and he is the one standing with a foot over the second brake.
The moment: Pip's stack sits on the screen with a hand he has already shown. Pip bets pot into four callers. Levi gets one button: "Stop him" or "Let him". If he lets Pip take the pot, Pip's mistake gets named only afterwards, and the app scores whether Levi's call to stop matched the answer for the spot. It is how he finds out whether he can do alone, out loud, what the coach used to do.
Grows from: Table Road's rival faces (Bea maniac 921, Sam casual 1347) and the rival cards with tips (ROADMAP E: the ceiling, he can teach and tell)
Borrowed from: Driver's-ed dual-control car turned around: the student now has the instructor's pedal and has to decide when to use it
First slice: Five stored spots where a character shows a leak, one button "Stop him" / "Let him", graded against the stored answer.

## I-193 · A second person
**The Thursday Thread** (leap)
Pitch: The app becomes the place where his twelve friends argue about hands: one seeded hand is posted, everyone votes bet, check or fold, and the coach answers last.
The moment: Mo posts "Hand of the week: top pair, four callers, K-8-4." The seed lives in a link, not a manual hand entry. Eleven friends vote on their phones and a bar fills: nine bet, two check. Levi sees the room's bar and the coach's answer (check, +1.4 BB) side by side, and below them a line: "The room has matched the coach on 38% of these." The post-game argument now ends in a number, and the people in it are real.
Grows from: the stored flop library and the hand replay with grades, plus the sync/backup path; the self-hosted sync server holds only seeds and votes, no accounts and no payments. (ROADMAP F: Face)
Borrowed from: a poker Discord's hand-history channel (a hand posted as a fixed short form and replies as the lesson) and Twitch chat voting (the public vote bar that fills before the reveal).
First slice: One seeded hand as a link that opens the same deal on two phones, a tally kept on the sync server, and a reveal that shows the vote bar beside the engine's answer.

## I-196 · A second person
**Pass The Phone, Pass The Pot** (leap)
Pitch: Two real people play one pot on one phone, he as the bettor with top pair and a friend as one of the four callers, then the coach grades both seats.
The moment: Thursday at the kitchen table, Levi hands the phone to his brother after the screen says "Cal's seat". His brother, with a flush draw and no idea, calls. The phone comes back and shows both decisions together: the bet graded in BB, the call graded in BB, and one sentence for each person. The loose-table lesson is no longer about a face on a screen but about a person who really did call.
Grows from: the Hands list and replay with grades and cost, plus the pace of the swipe-to-fold table; the other three callers remain bots, and the pass screen hides each person's cards until it is his turn. Same-phone play needs no account and is never used during a live hand on the real site. (ROADMAP F: Face)
Borrowed from: a Thursday home game where everyone at the table is real and the loudest part is the argument that follows, plus PokerStars Home Games' named seats.
First slice: A pass screen and two decisions on one stored flop, graded by the existing answer for the bettor seat and the caller seat, shown together on one card.
