# Branch: Learning together

# next

## I-523 · Learning together
**The Leak Twin Letter** (next)
Pitch: When a friend closes a leak that you also still have, a letter waits on your Home at 7 a.m. with the exact spot he got wrong before and now gets right.
The moment: Levi opens the app at 7 a.m. and a small mailbox on Home has one letter with Dan's painted face on the stamp: "Dan closed 'calling the river with one pair' (+7.2 BB). You still leak it: -1.8 BB a hand." Under it is one button, "Try Dan's spot", which drops him into the very spot Dan missed first. He is not shown Dan's rating, only the leak and the fix, and the letter does not exist unless Dan really fixed something.
Grows from: the "Fixed it: 2 returns you missed before, now right (+7.2 BB)" box on the Today set-end and the 8 priced leak types in js/ledger.js / js/shape.js (ROADMAP B: leaks closed, and BB lost per decision)
Borrowed from: Animal Crossing: New Horizons mailbox, where the letter and the attached gift are one object; here the letter is the news and the attached gift is a spot.
First slice: One leak-closed event from one friend, matched against the other's open leaks, rendered as one letter card on Home with a Try button.

## I-529 · Learning together
**Footprints And Rung Notes** (next)
Pitch: The Ladder path shows a small face on every rung a friend has passed, with how many tries it took, and a friend can leave one note from a fixed list on a rung.
The moment: Levi opens the Ladder at 7 a.m. and on rung 6 there is a tiny Mia face with "2 tries" and a note card from her that reads "Watch the size of the bet, not the cards." The path he is climbing already has people on it, and the note costs him one tap to read. She could pick only from a short list of plain poker words, so nobody types free text to a real person.
Grows from: the Ladder path (13+ rungs, 6-of-8 checkpoints) and the Concepts card text in CONCEPTS.md (ROADMAP C: rungs cleared; F: the path feels travelled)
Borrowed from: Animal Crossing mailbox letters (a short message found at your door) and Wordle's share, which never gives away the answer. The notes never name the answer.
First slice: Store "passed rung N, M tries" per account and show friend faces on the path; add three preset notes on one rung.

## I-575 · Learning together
**Ask Dan About This Hand** (next)
Pitch: After a hand you got wrong, send that one spot to a friend; he answers it on his own phone, and his choice appears next to yours and the app's answer.
The moment: Levi misses a river fold in a loose multiway pot and sees a small "Send to a friend" button on the review panel, with Mo's painted face on it. Two minutes later at the fridge Mo's answer lands under his own: "Mo: call. App: fold, costs 4.2 BB." Mo's face looks sheepish, and Levi says "see, you do it too" out loud.
Grows from: the review panel's grade chip and +BB result after a hand, plus the friend list and faces from this round's friends decision (ROADMAP F: v13-face feel, taps from cold open to first graded decision stays 1 because the friend sees the spot as his first hand)
Borrowed from: the post-game home-poker argument ("what would YOU have done?"), which is a spot, two answers and a ruling from whoever kept the ledger.
First slice: Share one finished decision as a link or file that holds only the cards, the action history and the question; the friend's phone grades his answer with the same engine and shows both answers beside the app's. His answer is graded as a normal decision in his own record, never in yours, and the spot carries its label (Balanced or vs this table) so the two never mix.

# stretch

## I-519 · Learning together
**Leak Blend** (stretch)
Pitch: Two friends get a "plays alike" percentage and one shared drill queue made from both their priced leaks. Each card wears the face of the friend whose leak it is.
The moment: Levi and his brother open their Blend: "You play 72% alike. Biggest difference: he folds the river too often, you call too often." The queue alternates. A small face of his brother in the corner of a card means "this one costs him 3.1 BB/100". Levi gets it right, and the card says so in Levi's own grade. Nothing about his brother's record changes.
Grows from: js/shape.js `shape()` (the whole-game numbers against the pool types, with `wilson()` intervals, so the match % can say when it isn't sure yet) and js/ledger.js `leakCard(id)` / `preLeaks()` (leaks priced in BB). The queue feeds the existing leak drills, and every grade stays in the person's own vs-this-table record. Blend is ClubWPT scope only, never mixed with 6-max or Balanced. (ROADMAP C: leaks closed, now trained from two players' leaks)
Borrowed from: Spotify Blend: the taste-match % and each track carrying the avatar of whoever's listening put it there.
First slice: The match % from two shape() outputs, plus a 10-card drill set from each player's top two priced leaks, with face badges.

## I-524 · Learning together · reached independently by 2 people
**The Fixed-Spot Chest** (stretch)
Pitch: A small group of friends fills one weekly chest, but only by getting right a spot they had missed before, and it opens on a hairstyle the PC drew overnight for everyone's face builder.
The moment: On Sunday morning the chest on Levi's friends strip shows three coloured slices (his, Dan's, Mia's) and a line at 12 repaired spots, with Levi's slice labelled "5 spots you used to miss". It opens: a new hair colour, drawn once on the PC, appears in all three builders at once. Nobody can fill it faster by playing more hands, because only a repaired miss counts and each person's slice is capped at a third.
Grows from: the profile-face builder (gender, skin, hair style, hair colour) over a pre-drawn trait set from tools/faces/draw.py and cast.json, and the repaired-miss count behind "Fixed it" (ROADMAP F: reward and return, with each slice tied to B decision gains)
Borrowed from: Clash Royale clan chest: a shared fill line that opens for every member, with each person's share visible in it. The cap per person is my own, so volume cannot buy it, which is why it differs from a leaderboard or league.
First slice: A dummy chest for two accounts counting repaired misses from the ledger, with a fixed three-reward list.

## I-526 · Learning together
**The Two-Halves Quest** (stretch)
Pitch: Two friends share one weekly bar, "close six old misses together", where each can fill at most half, so neither can carry the other.
The moment: At 7 a.m. Levi sees a bar with his face on the left half, already gold from Sunday, and Mia's half pale with two segments filled overnight. There is nothing red anywhere; a stalled half just sits there waiting. He does one Today drill on an old miss and his last segment locks in with the chip click, and Mia's phone shows the bar a notch fuller.
Grows from: Today's practice set, the day pips and "Fixed it" repaired-miss count, and learning quests on Home (ROADMAP F: days he returns to repair, tied to B leaks closed)
Borrowed from: Duolingo Friend Quests: one bar for two, with each person's contribution drawn separately. I changed the unit from "lessons done" to "old misses now right", and capped each half, so it cannot reward showing up. It carries no streak, so nothing is lost by missing a day.
First slice: A weekly pair record with two counters of repaired misses, each capped at 3, drawn as one split bar.

## I-543 · Learning together
**Tail His Week** (stretch)
Pitch: A player can follow a better friend's training mix for a week, and the app later reports whether following paid, in BB, with its sample size.
The moment: Priya taps "Tail Dan's week" and gets the same Warm-up and Ladder rung order that closed his most BB. Seven days later a card reads "Tailing Dan: -0.06 BB per decision across 190 decisions. Too few to say it worked; 140 more." Her own baseline stays visible, so she learns which friend's plan works on her, not who sounds smartest.
Grows from: Today's edge-served plan, Ladder rungs, and leak pricing in BB (ROADMAP C: which plan actually moves a rating)
Borrowed from: tipster tracking in sports betting, where a follower's record is kept separately from the tipster's, with sample size always printed; also Strava clubs sharing routes
First slice: Copy one friend's Today ordering for seven days, with a before-and-after cost per decision for the follower and a "too few to say" line under 150 decisions.

## I-550 · Learning together
**Hand Dare** (stretch)
Pitch: He picks one hand he got wrong, sends it to a friend as a dare, and the friend plays that exact spot cold while the app shows both costs in BB side by side.
The moment: Mo's cost on a river call was 4.2 BB and he wants to know if it is him or the spot. He sends it to Dan with one line, "thoughts?". Dan plays it cold, loses 0.3 BB, and Mo sees the number and the coach's reason together; no chips won, no winner banner.
Grows from: js/ledger.js (per-decision cost) and the hand replay; the dare reuses a stored hand (ROADMAP B: more graded decisions per learner)
Borrowed from: a poker Discord hand-history channel: post a hand with one line and let others answer; the dare adds a grade.
First slice: A "Send as dare" button on one ledger row that exports a seeded spot as a link and a result card that shows both costs.

## I-551 · Learning together
**Leak Bounty** (stretch)
Pitch: A friend puts a bounty on one of your leaks, a tick on the fridge sheet, and it is paid only when your own drills show the leak closed.
The moment: Dan writes "Mo will never stop calling river overbets with second pair." For two weeks the line sits on Mo's profile with a small tally mark. The night the leak-closed moment fires, Dan's face on Mo's phone gets the "beat" expression and the mark is struck through. Mo texts Dan "pay up", and what Dan owes is a drink at the Thursday game, not a number in the app.
Grows from: the eight drill-backed leak types and the leak-closed moment (shape.js, leaks); the "beat" faces in img/faces/ (ROADMAP B: leaks closed)
Borrowed from: the home-game fridge ledger: a column per person with tick marks for the whole night. Different from the rejected multipliers because nothing pays out in the app; the only thing that counts is the leak actually closing.
First slice: One free-text bounty on one leak type between two accounts, struck through by the existing leak-closed event.

## I-579 · Learning together
**The Rail Leaves Pins** (stretch)
Pitch: A friend who is further up the stages can watch a replay of your session from the rail and drop pins on the decisions he would stop you at.
The moment: Next morning Levi opens a finished session and three small faces sit on the rail at the edge of the screen. One pin on a flop check says "Bea would never get here: look at who is behind you", from a friend two stages up, and tapping it shows the exact BB cost. Levi feels watched in the good way, the way a regular at the home game leans over a shoulder after the hand.
Grows from: the session review and the leak pricing in the ledger (js/ledger.js), plus the friend list from this round's decision (ROADMAP C: steering him up the stages by a person he trusts, with every pin tied to a priced decision)
Borrowed from: a Thursday home game's rail, where the person who busted early stands behind the table and comments, and nobody minds because it is after the hand; also Discord threads attached to a message.
First slice: One pin type attached to one past decision, one line of text, chosen from the friend's own review of your replay; it shows only after the session is finished (never live), and it is not a grade: the engine's grade stays the only number, and a pin cannot move your rating.

# leap

## I-530 · Learning together
**Sent Ahead** (leap)
Pitch: You can send a Ladder rung you already cleared to a friend, and when he passes it your own memory meter for that concept gets a "taught" mark and a one-question refresher.
The moment: Dan passes the pot-odds checkpoint at 11 p.m. and Levi's phone shows at 7 a.m.: "Mia passed Pot odds, the rung you sent. Here is one question to keep it sharp." He answers it, the meter for the concept moves, and a small gold "taught 1" appears on his concept page. He cleared the rung months ago; teaching it makes him hold it for longer.
Grows from: the honest concept memory meters in Concepts and the Ladder's checkpoint (ROADMAP B: concept retention, C: rungs cleared)
Borrowed from: Duolingo Friend Quests (a goal that needs a friend's action) and own, with the protege effect (teaching helps the teacher) as the learning basis, which is moderately well-evidenced.
First slice: A "send rung" action, a pass event routed to the sender, and one refresher question scheduled in the existing 1/3/7/16-day quiz.

## I-554 · Learning together
**The Sponsor** (leap)
Pitch: A friend two stages ahead can be a sponsor: they get a read-only view of the leaks you agreed to share and pick the one drill that you do next.
The moment: Dan is Crushing the loose table and Mo is still Not losing. Dan opens Mo's shared leak list and picks one: "start with calling too wide on the turn." Mo's Today starts with that spot and Dan's coloured name sits in the corner. When Mo closes it, Dan's profile shows "helped close one", and nothing in the rating changes for him.
Grows from: Today's edge-served selection (70-85%) and the leak list priced in BB (ROADMAP C: leaks closed per week)
Borrowed from: the home game, where the one who is better teaches the table over the post-game argument; own.
First slice: Mo shares only his top three leak names with one account, and that friend can pin one to the top of Today.
