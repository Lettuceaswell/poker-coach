# Finalists

## I-506 · Fair fights between friends
**Rival ladder matched by rating** (leap)
Pitch: Automatically pair each player with one nearby-rated rival whose score you can see, and run a head-to-head ladder between the two of you.
The moment: Levi wakes to a rival who sits two points above him, and the whole week is about beating that one face on the screen. The rival is chosen by the server, so he never has to find or pick someone.
Grows from: Friends with competitive progress tracking, with painted avatars from HOUSE-3 (ROADMAP F: frictionless)
Borrowed from: own
First slice: A server job that pairs each account with the closest-rated other account once a week and shows the pair's running score on the Friends screen.

## I-509 · Your face · reached independently by 2 people
**Pick The Closest Regular** (stretch)
Pitch: The face builder starts by asking which of the table regulars looks most like you, then lets you step to faces that differ by one trait at a time, all pre-painted overnight.
The moment: He scrolls the sheet of 78 regulars, taps the guy with the black hoodie and glasses, and four neighbours bloom around it: same face without glasses, lighter hair, darker skin, a beanie. He taps "no glasses", four new neighbours bloom, and after five taps the face looks like him and the coach says "Sitting down as you."
Grows from: the 78-face sheet img/faces/table.webp and the overnight face drawer (tools/faces/draw.py, cast.json); because painted faces can't be layered, the builder becomes a walk through a graph of pre-drawn faces, one trait step per tap (ROADMAP F: v13-face, the builder costs a few taps and still lands on a face he claims)
Borrowed from: Mii Maker: "Start from a look-alike" shows ready faces, you pick the closest and only then adjust.
First slice: Draw 6 one-trait neighbours for 12 base regulars overnight (about 70 faces) and ship the pick-then-step picker for those 12.

## I-511 · Your face
**The Card In Your Hand** (next)
Pitch: Your profile card is your face holding the two cards of your best decision ever, stamped with the day you first sat down.
The moment: His card shows his clay face holding 4♠ J♠, the turn where he gained +40, the felt behind him, and small type: "At the table since Dec 2 · Stage 1 · best decision +40 BB vs this table". A friend opens it and taps the two cards, and that exact spot plays for them to try.
Grows from: img/faces/you.webp (the "You" face already holds two cards) and the Today set end line "Biggest move: +40, 4♠J♠ turn, 4 players, facing 10.5 BB" (ROADMAP F: the profile shows something earned, not something bought)
Borrowed from: Pokémon Scarlet/Violet League Card: a photo of your own trainer with the date the journey started, made to be traded.
First slice: Pre-draw each face variant with two plain card fronts in hand, lay the best-move cards over those fronts, add the "since" date and one BB line labelled Balanced or vs this table.

## I-515 · Fair fights between friends · reached independently by 2 people
**Ties Inside the Band** (next)
Pitch: On the friends board, friends whose rating bands overlap share one step, so nobody "leads" by noise.
The moment: Levi opens the friends board after a Thursday session at 1262 ±70. Dana is 1248 ±90. They don't stand one above the other: their two faces share a step labelled "too close to call", and a thin line says "about 40 more right answers settles it". Two steps up, Mike's face sits alone at 1410 ±60 because that gap is real.
Grows from: js/rating.js `band(p)` (2 × RD) and `provisional(p)` (RD > 110), which already turn into "1240 ±80" on Home. Ranks become groups where bands overlap, and a friend with RD > 110 shows "?" and stands beside the board, not on it. Table and Balanced are two separate boards, never one. (ROADMAP B: Table Rating shown with its band, now also between people)
Borrowed from: Lichess, the "?" after a provisional rating while the deviation is high.
First slice: A static board for Levi and one test account: group by overlapping 2×RD intervals, "?" for RD > 110, Table track only.

## I-516 · Safe on every device
**The Save Log** (next)
Pitch: Your account shows every save it ever kept, like a commit history: when, which device, what changed. Tap any day to get it back.
The moment: Levi's phone died mid-week and the new one feels empty. Gear → Your data → History lists "Tue 9:14 pm · iPhone · +34 ClubWPT hands, +12 drill answers" and below it "Sat · Linux computer · kept when you chose the other copy". He taps Tuesday and sees "183 hands, 1258" before he restores it. Nothing he did was lost, and he can see that.
Grows from: The server already writes `history/<time>-rev000123.json` and `-stash-<why>.json` (KEEP 30 revs, the last one of each day for 90 days, 100 stashes) with `device` on each. js/backup.js `summarize()` / `summaryText()` already turn stores into "183 ClubWPT hands, 40 drill answers". It needs a `GET /api/history` that returns summaries (not stores) and the difference between neighbouring revisions. (ROADMAP F: COMPARISON "Sync across devices" row: safety you can see)
Borrowed from: Git's `git log`: each commit has an author (here, the device), a time and a parent, and you can check out any one of them.
First slice: A server route that lists history files with summarize() run on each. A read-only list in Your data, with no restore button yet.

## I-519 · Learning together
**Leak Blend** (stretch)
Pitch: Two friends get a "plays alike" percentage and one shared drill queue made from both their priced leaks. Each card wears the face of the friend whose leak it is.
The moment: Levi and his brother open their Blend: "You play 72% alike. Biggest difference: he folds the river too often, you call too often." The queue alternates. A small face of his brother in the corner of a card means "this one costs him 3.1 BB/100". Levi gets it right, and the card says so in Levi's own grade. Nothing about his brother's record changes.
Grows from: js/shape.js `shape()` (the whole-game numbers against the pool types, with `wilson()` intervals, so the match % can say when it isn't sure yet) and js/ledger.js `leakCard(id)` / `preLeaks()` (leaks priced in BB). The queue feeds the existing leak drills, and every grade stays in the person's own vs-this-table record. Blend is ClubWPT scope only, never mixed with 6-max or Balanced. (ROADMAP C: leaks closed, now trained from two players' leaks)
Borrowed from: Spotify Blend: the taste-match % and each track carrying the avatar of whoever's listening put it there.
First slice: The match % from two shape() outputs, plus a 10-card drill set from each player's top two priced leaks, with face badges.

## I-521 · Safe on every device
**Merge, Don't Choose** (leap)
Pitch: When two devices played offline, the account merges both lines of play the way Git merges branches, so you never have to pick one copy and drop the other.
The moment: Levi played a week of drills on his phone at the cabin with no signal, while his PC browser played the table at home. Back online, there's no "which copy do you keep?" Instead: "Merged: 212 hands from the PC, 96 drill answers from the phone. Your rating was replayed in order: 1271." He never sees a conflict screen again.
Grows from: js/sync.js `decide()` today returns 'conflict' and asks, and the dropped copy goes to `/api/stash`. The data can merge. Hand stores are lists of hands with ids. The ledger keeps per-day retired totals. The rating log rows carry `t`, `ok`, `id` and `sr`, and `rateOne()` is pure, so the merged log can be replayed in time order through Glicko-2 (the spot RD comes from data/spot-ratings.json). The server already keeps the common ancestor (the last synced rev). (ROADMAP F: "Sync across devices" row from "Even" to ahead: offline on every device, nothing dropped)
Borrowed from: Git: a merge commit with two parents and a three-way merge against the common ancestor, not "theirs or mine".
First slice: A node merge for pc-club-v1 hands (union by id against the base rev) and pc-rating-v1 (union the logs, replay through rateOne), tested on two stashed real copies.

## I-523 · Learning together
**The Leak Twin Letter** (next)
Pitch: When a friend closes a leak that you also still have, a letter waits on your Home at 7 a.m. with the exact spot he got wrong before and now gets right.
The moment: Levi opens the app at 7 a.m. and a small mailbox on Home has one letter with Dan's painted face on the stamp: "Dan closed 'calling the river with one pair' (+7.2 BB). You still leak it: -1.8 BB a hand." Under it is one button, "Try Dan's spot", which drops him into the very spot Dan missed first. He is not shown Dan's rating, only the leak and the fix, and the letter does not exist unless Dan really fixed something.
Grows from: the "Fixed it: 2 returns you missed before, now right (+7.2 BB)" box on the Today set-end and the 8 priced leak types in js/ledger.js / js/shape.js (ROADMAP B: leaks closed, and BB lost per decision)
Borrowed from: Animal Crossing: New Horizons mailbox, where the letter and the attached gift are one object; here the letter is the news and the attached gift is a spot.
First slice: One leak-closed event from one friend, matched against the other's open leaks, rendered as one letter card on Home with a Try button.

## I-525 · The circle · reached independently by 2 people
**The Visit Card** (next)
Pitch: Opening a friend's page shows his Table Road exactly as it stands now with a "since you last looked" strip of what changed, so you notice his progress the way you notice a changed island.
The moment: Levi taps Mia's face and her Road appears read-only: the rival cards, a gold check on Cal that was not there Tuesday, and a strip of three small lines: "Passed Cal", "Closed a river leak", "Checkpoint: Pot odds". No numbers of hers beyond what she turned on in her Share list. He sees how far along she is without a ranking on top.
Grows from: the Table Road with rival cards and passed check marks on Home, and the account/friends step the round decided (ROADMAP F: tap count to a friend's progress; B: Table Rating stage)
Borrowed from: Animal Crossing: New Horizons island visits, where you arrive in the friend's place as it is now and see what changed, not a stats page.
First slice: Render a second account's saved road state in the same Home component with a "Visiting" bar and a changed-since list stored as three event types.

## I-530 · Learning together
**Sent Ahead** (leap)
Pitch: You can send a Ladder rung you already cleared to a friend, and when he passes it your own memory meter for that concept gets a "taught" mark and a one-question refresher.
The moment: Dan passes the pot-odds checkpoint at 11 p.m. and Levi's phone shows at 7 a.m.: "Mia passed Pot odds, the rung you sent. Here is one question to keep it sharp." He answers it, the meter for the concept moves, and a small gold "taught 1" appears on his concept page. He cleared the rung months ago; teaching it makes him hold it for longer.
Grows from: the honest concept memory meters in Concepts and the Ladder's checkpoint (ROADMAP B: concept retention, C: rungs cleared)
Borrowed from: Duolingo Friend Quests (a goal that needs a friend's action) and own, with the protege effect (teaching helps the teacher) as the learning basis, which is moderately well-evidenced.
First slice: A "send rung" action, a pass event routed to the sender, and one refresher question scheduled in the existing 1/3/7/16-day quiz.

## I-531 · The first minute · reached independently by 3 people
**The Locker Has Your Name** (next)
Pitch: The account is made in one name field and one thumb tap, with the first graded spot already on screen behind it, and the password is a thing the app hands you, not a thing you invent.
The moment: A man opens the app cold. Bea, in her goggles, says "What do they call you?" and he types "Hal"; a thumbprint prompt makes a passkey, and the account exists. His name appears on a plate where the road now says "Start here", and the first placement spot slides up on the next tap. He never saw the words "password" or "confirm email". A three-word recovery phrase (like "red-barn-seven") is shown once on a card he can screenshot, and it is what a new phone will ask for.
Grows from: the "Start here" node with the "You" bubble on the fresh Home screen and the first-screen "FIND YOUR STARTING SCORE" button; server/sync-server.js accounts (ROADMAP F: taps from cold open to first graded decision, target 1, here 3 with the account inside)
Borrowed from: Pokemon Red/Blue opening (name asked by a character, one line, then the story moves) plus Switch first boot (nothing between the name and the home screen)
First slice: A name field and one button on the first screen that creates a local account, makes the recovery phrase, and drops straight into placement spot 1; the server hand-off waits until the first reveal.

## I-537 · Your face
**The Face Earns Its Gear** (leap)
Pitch: The face builder starts plain and unlocks each rival's signature piece of gear (Bea's goggles, Cal's cap) when you pass that rival.
The moment: She passes Cal at 1235 and her portrait gets the teal cap he wore, with a short click. On a friend's profile tile she sees a face with three pieces of gear, and knows that person has passed three rivals, which she can read from the face before the number.
Grows from: the five rival portraits and "beat" versions in img/faces/, and road passing (ROADMAP F: gear unlocked per rating step)
Borrowed from: Switch icons (many profile icons unlock only by playing the game they come from)
First slice: Draw one cap and one goggles variant of the default face overnight and unlock each after the matching rival pass.

## I-540 · Proof outside the app
**The Receipt Card** (next)
Pitch: After a set he can share one image of a real decision with the coach's grade chip and +BB on it, plus his rating with its plus-or-minus band and decision count, stamped so it can be checked.
The moment: Priya gets a 74 BB-saved read on a nasty four-caller flop and shares the card to the group chat. Dan sees her face, "Stage 3, 1310 ±90 after 412 decisions", the hand, and the green chip. He doesn't see results or chips won, and a small line says "Balanced" or "vs this table", never both. He taps the card, lands on that exact spot, and meets the account step after he sees how hard the spot is.
Grows from: The reveal's grade chip and +BB, the Table Rating ± band on Home, and the ledger rows in js/ledger.js (ROADMAP B: decision count behind a rating a friend can trust)
Borrowed from: Chess.com's shared game review (the position and engine verdict are the invite) and sharp-betting trackers that always print sample size next to a record
First slice: Render one card from the existing reveal screen to a PNG with a link that opens that seed; stamp it with the ledger revision and MODEL tag from I-341.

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

## I-560 · Your face · reached independently by 2 people
**A Portrait For Each Stage** (stretch)
Pitch: The night you pass a stage, the PC repaints your built face with the same traits but the bearing of someone who has climbed, and the old portraits stay in a row you and your friends can flip through.
The moment: Ty taps his sister's face and it turns over like a tag. On the back are four portraits of the same woman, left to right: a nervous grin at Stage 0, steadier at 2, and at Stage 3 a calm half-smile with a short stack of chips at her shoulder. Each one is dated. He can't buy any of them or pick them in the builder. She played her way into each one.
Grows from: tools/faces/draw.py and cast.json, the overnight PC painter, and the 128 px sprite cells in js/faces.js. The trait builder picks gender, skin and hair. The stage adds a pose and props layer that only a passed exam unlocks, painted overnight from the same seed and served like the rivals' "beat" variants in img/faces/ (ROADMAP F: reward earned by an exam pass, visible to friends; no runtime AI).
Borrowed from: Nafudakake, the same tag moved up row by row, so the board holds your history. Also the BJJ habit of keeping your old belts.
First slice: Paint two variants of you.webp (Stage 0 and Stage 1) in draw.py. When the Stage 1 exam is passed, swap the Home face and keep the old one behind a flip on the face.

## I-561 · Proof outside the app
**The Ring Is A Credential** (leap)
Pitch: Three years on, a teal Stage-3 ring on anyone's face means the same thing everywhere: they passed the same frozen exam, version-stamped, and anyone can tap the ring to check which exam, when, and with what band.
The moment: At a home game a stranger mentions he plays "the coach app". Levi asks to see his face, taps the ring, and reads "Stage 3 · Crushing the loose table · exam set v9 · passed 2028-04-11 · Table 1612 ±41". No argument about who's good. In three years the ring has come to mean what a purple belt means on any mat in any city.
Grows from: Exams frozen in js/exams.js (gauge v9) and the I-341 version stamp on ledger rows. The ring and its stamp can be checked against the server's signed record, so a ring can't be faked by editing localStorage. Balanced rings (Stages 4–5) are a separate colour family and never stand in for Table ones (ROADMAP B: the rating means the same across players; E: the Stage 4–5 ceiling gets a public meaning).
Borrowed from: BJJ belts: a belt colour means roughly the same thing in any academy, because it's earned in front of a professor, not bought. That's why you can walk into an open mat anywhere and be put with the right partners.
First slice: A tap on your own ring shows the exam id, the gauge version, the pass date and the band, signed by Levi's server. A second account can check it with one tap.

## I-562 · The circle
**Your Group Gets A Board** (leap)
Pitch: The app stops being one person's coach and becomes a small academy. Each friend group gets its own wall of tags in stage rows, a record of who brought whom in, and the one rule that keeps it honest: nothing on the wall moves except by a decision graded right.
The moment: Three years on, the Thursday group's wall has eleven tags. Levi's is in the top row, Ty's two rows below, and a thin thread runs from Levi's tag to the three people he brought in. When the newest of them, Priya, passes Stage 2, her tag slides up a row with a wooden knock, and everyone's phone shows the same board the next morning. People in the group say the app is "the dojo". They can't imagine getting better at poker without the wall.
Grows from: server/sync-server.js, which today allows one account on Levi's PC. It becomes many accounts in named groups, reached over free Tailscale Funnel. Each group's board is built from stage and leaks-closed data already computed on each phone, and every member chooses what their tag shows (face, stage, tape; ratings only if they opt in). The thread from whoever brought you in is shown, never scored. It isn't part of anyone's rating, so it can't reward recruiting over deciding (ROADMAP F: friends and return visits around earned rank; B: comparisons that stay honest; COMPARISON "Sync across devices" row).
Borrowed from: Nafudakake (the whole member board in rank rows, moved only by promotion) and the BJJ lineage habit of naming who you trained under.
First slice: Two to six accounts in one group on Levi's server. The board shows tags in stage rows with faces and tape, read-only, and updates once a day from each member's last sync.

## I-564 · Friends at your table
**Last Month's You** (leap)
Pitch: One seat at the loose table is your own ghost, playing the way your saved decisions from 30 days ago say you played. Your old leaks are now an opponent's leaks, and you learn to punish them.
The moment: Levi sits down and the seat on his right wears his own face with a faded ring: "You, Nov 18". The ghost calls a river with second pair the way he used to. Levi value-bets thin into it and gets graded +0.6 BB in "vs this table". The coach adds: "You called here 9 times last month. That cost you 4.1 BB." For the first time he sees his leak from the other side of the pot.
Grows from: the save history revisions (the last revision of each day is kept for 90 days) and js/shape.js shape numbers, run on a 30-day-old store and mapped to the nearest of the 51+ bot profile cards. The ghost's hands are graded in "vs this table" only and never touch his Balanced record. (ROADMAP B: a measured gap between his shape now and 30 days ago, shown where he plays)
Borrowed from: I-528 + I-516
First slice: Compute shape numbers on the history revision closest to 30 days ago, pick the nearest bot card, and seat it once per session with the "You, <date>" ring plus one line naming the leak it carries.

## I-566 · Fair fights between friends
**Stones On The Leaks** (stretch)
Pitch: Handicap stones don't sit in a pile. Each one sits on one of the weaker player's open leaks, and it comes off the board for good on the day he closes that leak. The family's stone count becomes a shared progress chart that only better decisions can move.
The moment: In March Ty gets four stones, labelled river calls, pot odds, c-bet too often and min-raise. By June there are two. He didn't play more matches. He closed two leaks, and those stones lifted off his side with a click on the morning each one closed. On the match screen he sees "March 4 stones · June 2 stones". Levi realises the stones measure the distance between them, and Ty is the one shortening it.
Grows from: the Glicko-2 spot ratings and the edge picker in tools/edge-test.js. Stones are placed on the star points of the weaker player's open leaks (the existing leak list and its 31-of-35 closing rule). A stone lifts only when its leak closes, so no match result can move one. Matches still never move either rating. Table and Balanced matches keep separate stones. (ROADMAP B: a cross-player gap built from closed leaks; F: friend play that rewards only better decisions)
Borrowed from: I-558
First slice: On the async 10-spot match card, label each stone with the name of one of the weaker player's open leaks, and keep a dated per-pair log of the stone count so the result card can say "4 stones in March, 2 now".

## I-574 · The first minute
**Your Vet Walks You In** (leap)
Pitch: A friend who invited you becomes your assigned veteran on day one, walking you through the first week as a living version of the coach.
The moment: Priya opens Dan's link. Dan's face sits beside hers with a line he recorded once, "I'll show you where I lost my first 40 BB." On her road, the first three lessons are the three biggest leaks Dan closed, each with his before-and-after number. When Priya closes the first one, Dan's phone shows "Priya closed her first leak", and he gets a small earned mark only when her decisions improve, not when she shows up.
Grows from: the rival card sheet (speech bubble, tip line, "CHASE CAL" button) and the ledger's leaks-closed records in js/ledger.js plus the Ladder path (ROADMAP C: steering a new player up the stages; B: leaks closed by the invited player)
Borrowed from: an NFL rookie's assigned veteran buddy (the veteran shows you the building and the playbook in week one) plus Sleeper's invite link that opens inside the league.
First slice: An invite link that carries a friend's three closed leaks and one recorded line, and a road node for the new player that pulls those three drills and reports one "leak closed" back to the friend.

## I-576 · Friends at your table
**Ghost Outline On Your Hand** (next)
Pitch: Play a deal a friend already played, and a faint ghost chip at each decision shows what he did there and what it cost or earned in BB.
The moment: Levi gets "Mo played this deal" on Home and sits down with the same cards. At the turn, after he commits, a see-through chip lands on the felt: Mo bet half pot, +0.8 BB. At the end a small banner says "New ghost data: you beat Mo by 2.1 BB on this deal."
Grows from: the table's bet chips and the review panel's +BB result per decision, plus the seeded deal each hand already has (ROADMAP B: BB lost per decision is the number the two ghosts are compared on)
Borrowed from: Mario Kart time-trial ghosts: the ghost is a recording of one real run, drawn as an outline, and beating it flashes "New ghost data".
First slice: One deal, one friend's recorded decisions and BB results stored on the server and fetched. The ghost chip appears only after your own action, so it never shows the answer first, and the ghost chip follows the table rules (T2/T3: in front of its own seat, never over another chip).

## I-578 · Friends at your table
**Thursday Night Room** (stretch)
Pitch: Up to eight friends join one room, all get the same seeded deals in the same order, and the table shows each friend's face lighting up as he commits.
The moment: Thursday 8pm, four faces gather in a lobby with name tags, like the Fortnite party screen, and the host taps Deal. Everyone gets the same board, each in his own seat position; as each friend commits a small face-chip glows at the edge of the felt. After each hand the faces line up with the answer each chose and the BB each lost or won against the app's answer, and Mo says "Dan, you folded that?"
Grows from: the bot faces sprite sheet in js/faces.js, the seeded deals, and server/sync-server.js reached through the free Tailscale Funnel (ROADMAP F: v13-face feel; B: friends' BB lost per decision on the identical deals, an apples-to-apples comparison)
Borrowed from: Fortnite's party lobby (everyone's character visible before the match, you see who joined) and PokerStars Home Games (a private invited table among friends).
First slice: A room code, two phones, ten shared deals; each phone plays its own game offline once the deals have been fetched, and results are posted at the end. Bots at the table are graded against the pool model exactly as at a solo table; the friends are not seats at the felt, they are glow chips on the rail, so the table rules for seats hold.

## I-583 · Rank worn on the face
**Every Leak Leaves Its Mark** (leap)
Pitch: Each of the eight leak types has its own visible mark on your painted portrait, so friends can tell not just how many leaks you've closed but which ones, without a single word or number.
The moment: Three years on, Mo looks at Levi's face on the friends list: reading glasses pushed up on his head (river calls fixed), a closed fist resting on his chips (stopped over-bluffing multiway), sleeves rolled up (thin value bets fixed). Mo says, "Still no glasses on you, huh?" to Dan, and Dan knows exactly which leak he means. The group talks about poker in the marks.
Grows from: The 8 leak types in shape.js, the leak-closed moment, the "Why you're losing" list, and tools/faces/draw.py painting variants overnight like the rivals' "beat" portraits. Each mark is a pre-painted variant of your built face, swapped in only when that leak closes by its rule and swapped out if it reopens; marks change no grade or record. Table and Balanced leaks use different mark families (worn objects vs the backdrop light) so they never blur (ROADMAP F: closed leaks visible where friends look; B: which leak, not just a count).
Borrowed from: The BJJ belt that tells a story through wear, combined with the knife roll's rule that each object means one exact skill.
First slice: Paint two marks for two leak types onto you.webp in draw.py, swap them in when each leak closes, and show a one-line legend on tap: "Glasses: stopped calling rivers too light."
