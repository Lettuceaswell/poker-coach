# Branch: Friends at your table

# next

## I-567 · Friends at your table
**Dan Sits Down Mondays** (next)
Pitch: Every Monday one of the existing 51 bot cards wears a friend's face, the card nearest his shape numbers that week, with a single line saying what changed since last Monday. It's a ghost that updates weekly, with no new bot engine.
The moment: Monday morning Levi sees Dan at seat 4: "Dan played like the Station last week. This week he's the Nit." Levi has to stop value-betting thin into that seat. Dan's real study changed Levi's table, and nobody wrote any new bot code.
Grows from: js/shape.js ("you play like the station"), the bot cast of 51+ profile cards and js/roster.js. Each week's shape numbers pick the nearest existing card, with no parameter mapping. Hands against that seat grade only as "vs this table". (ROADMAP B: practice against a real player's measured, changing shape)
Borrowed from: I-528
First slice: A Monday job that finds the nearest profile card to each friend's current shape numbers, seats one friend-faced card in the session, and shows the "last week / this week" card names on the seat tooltip.

## I-576 · Friends at your table
**Ghost Outline On Your Hand** (next)
Pitch: Play a deal a friend already played, and a faint ghost chip at each decision shows what he did there and what it cost or earned in BB.
The moment: Levi gets "Mo played this deal" on Home and sits down with the same cards. At the turn, after he commits, a see-through chip lands on the felt: Mo bet half pot, +0.8 BB. At the end a small banner says "New ghost data: you beat Mo by 2.1 BB on this deal."
Grows from: the table's bet chips and the review panel's +BB result per decision, plus the seeded deal each hand already has (ROADMAP B: BB lost per decision is the number the two ghosts are compared on)
Borrowed from: Mario Kart time-trial ghosts: the ghost is a recording of one real run, drawn as an outline, and beating it flashes "New ghost data".
First slice: One deal, one friend's recorded decisions and BB results stored on the server and fetched. The ghost chip appears only after your own action, so it never shows the answer first, and the ghost chip follows the table rules (T2/T3: in front of its own seat, never over another chip).

# stretch

## I-578 · Friends at your table
**Thursday Night Room** (stretch)
Pitch: Up to eight friends join one room, all get the same seeded deals in the same order, and the table shows each friend's face lighting up as he commits.
The moment: Thursday 8pm, four faces gather in a lobby with name tags, like the Fortnite party screen, and the host taps Deal. Everyone gets the same board, each in his own seat position; as each friend commits a small face-chip glows at the edge of the felt. After each hand the faces line up with the answer each chose and the BB each lost or won against the app's answer, and Mo says "Dan, you folded that?"
Grows from: the bot faces sprite sheet in js/faces.js, the seeded deals, and server/sync-server.js reached through the free Tailscale Funnel (ROADMAP F: v13-face feel; B: friends' BB lost per decision on the identical deals, an apples-to-apples comparison)
Borrowed from: Fortnite's party lobby (everyone's character visible before the match, you see who joined) and PokerStars Home Games (a private invited table among friends).
First slice: A room code, two phones, ten shared deals; each phone plays its own game offline once the deals have been fetched, and results are posted at the end. Bots at the table are graded against the pool model exactly as at a solo table; the friends are not seats at the felt, they are glow chips on the rail, so the table rules for seats hold.

## I-580 · Friends at your table
**Scout Dan Then Sit** (stretch)
Pitch: Before a session you read a friend's scouting card, a plain statement of how he plays, then play thirty hands against a seat tuned to it, graded in its own record called "vs Dan".
The moment: Levi opens "Scout Dan" and sees four plain lines: calls too many rivers, never folds top pair, bets small on the flop. A banner says "This is a vs Dan model. It will not touch your Balanced record or your vs this table record." He sits down, wins 11 BB against the painted face of his friend, and the card shows which line he exploited.
Grows from: the pool-model grading (the "vs this table" best-response grade), the shape numbers in js/shape.js and the roster in js/roster.js (ROADMAP B: a third, separate record whose model is stated in words he can read)
Borrowed from: the post-game argument at a home game ("you always do X"), turned into numbers someone can check, and Mario Kart's ghost, which is another person's real recorded behaviour you race against.
First slice: One friend's shape numbers published with his consent, mapped to a stated model, with one fixed seat at one table; a separate record named "vs Dan" is kept next to Balanced and vs this table and never merged into either. The friend can see who scouted him, and can turn his card off at any time.

# leap

## I-528 · Friends at your table · reached independently by 4 people
**Dan's Ghost Gets Better** (leap)
Pitch: A friend appears as a bot at your practice table, playing the way his own recorded decisions say he plays, and every leak he closes is closed in the ghost too.
The moment: Levi sits at the loose table and the seat to his left wears Dan's face. Last week Dan's ghost called every river; this morning a note says "Dan stopped doing that Tuesday" and the ghost folds the river for the first time. Levi realises he has been practising against an opponent who learns from what Dan learns.
Grows from: the shape numbers in js/shape.js ("you play like the station"), the bot cast of 51+ profile cards, and the roster's per-player history in js/roster.js (ROADMAP B: practice vs a real, changing player)
Borrowed from: Animal Crossing villagers, who exist whether or not you are there and are different each time you come back; here the villager is a friend.
First slice: One friend's shape numbers mapped to the nearest bot parameters, and re-mapped whenever his numbers change.

## I-564 · Friends at your table
**Last Month's You** (leap)
Pitch: One seat at the loose table is your own ghost, playing the way your saved decisions from 30 days ago say you played. Your old leaks are now an opponent's leaks, and you learn to punish them.
The moment: Levi sits down and the seat on his right wears his own face with a faded ring: "You, Nov 18". The ghost calls a river with second pair the way he used to. Levi value-bets thin into it and gets graded +0.6 BB in "vs this table". The coach adds: "You called here 9 times last month. That cost you 4.1 BB." For the first time he sees his leak from the other side of the pot.
Grows from: the save history revisions (the last revision of each day is kept for 90 days) and js/shape.js shape numbers, run on a 30-day-old store and mapped to the nearest of the 51+ bot profile cards. The ghost's hands are graded in "vs this table" only and never touch his Balanced record. (ROADMAP B: a measured gap between his shape now and 30 days ago, shown where he plays)
Borrowed from: I-528 + I-516
First slice: Compute shape numbers on the history revision closest to 30 days ago, pick the nearest bot card, and seat it once per session with the "You, <date>" ring plus one line naming the leak it carries.
