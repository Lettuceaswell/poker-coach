# Branch: Beyond one player

# next

## I-678 · Beyond one player
**Chat Votes** (next)
Pitch: Levi can put one practice spot on the desk and let whoever is in the room vote by show of hands before he reveals; he taps the tally, then the engine's answer shows the room's score.
The moment: Thursday after the game, four friends crowd behind his chair. Spot on screen: top pair, three callers, the bet comes. "Call or fold, hands up." Three hands up for call. He taps 3 on CALL, 1 on FOLD, and hits Reveal. The engine says fold, and the console says "The room went 3 to 1 for the wrong answer. The one fold was right." The man who folded gets the groan and the grin. Nothing is stored about the friends.
Grows from: the Today and Ladder spots with reveal and "Next time" rule cards, the one-hero-one-button screen, rebindable keys in js/keys.js for the tally keys. The tally is a desk scoreboard, not a rating and not stored on any friend. (ROADMAP F: face score, a room's reaction to a graded reveal)
Borrowed from: Twitch poker chat votes: the streamer holds the reveal, chat votes, and the reaction when chat is wrong is the show.
First slice: A "Ask the room" button on the reveal screen of one spot: two big tally buttons (Call and Fold), then the reveal shows the room's share beside the engine's answer.

## I-679 · Beyond one player
**The Backer's Letter** (next)
Pitch: Once a month the console writes one plain page a backer could read: what Levi studied, what he fixed, what his rating did, and what it cost him per 100 hands before and after, with every number from his own ledger.
The moment: End of the month, his brother, who staked him in a home game years ago, asks "so is it working?" Levi presses one button and the page opens: his rating moved, three leaks closed with their BB price, the BB/100 band, and one hand he used to lose and now wins. It reads like a makeup statement from a staking deal, and he feels like a pro with a backer to answer to. He reads it aloud; no number there came from showing up.
Grows from: the rating history (js/rating.js, js/rating-ui.js), the leak ledger priced in BB (js/ledger.js, js/club-post-leaks.js), and the BB/100 estimate with its band from data/winrate.json (js/progress.js). It shows only measured moves and states a band when one is wide. (ROADMAP B: the BB/100 estimate and rating band shown as a monthly statement)
Borrowed from: Poker staking makeup statements, where a backer receives a plain sheet of the player's results against the deal; and a racing syndicate's monthly report to owners.
First slice: One printable page for the last 30 days: rating start and end with band, leaks closed with BB, one hand turned from wrong to right, and the BB/100 band; no sharing, no account.

## I-680 · Beyond one player
**Two Keys, One Spot** (next)
Pitch: Two people sit at one desk and each locks an answer with their own key on the same spot; the console reveals both against the engine's answer and keeps a plain score between them for the night.
The moment: Levi and his friend Sam, on the Thursday fridge-ledger night, sit side by side. A spot appears. Levi hits his key, Sam hits his; neither sees the other's pick. Reveal: "Levi: fold. Sam: call. Engine: fold. Levi +1." The score line says Levi 6, Sam 4, and Sam slams the key harder on the next one. The real feeling is a rivalry at the felt, with the engine as referee.
Grows from: the one-hero-one-button spot screen and rebindable keys per screen in js/keys.js, the Ladder and Today spots with their reveal. Only the engine's grade scores a point; the duel score is a desk tally, never a rating, never stored against Sam. (ROADMAP F: face score, a second person on the same earned reveal)
Borrowed from: The Thursday home game's side bets on a hand; and the arcade two-player screen where each side has its own button and the machine is the judge.
First slice: A "two players" toggle on a Today session: two rebindable keys lock answers, one reveal for both, a running tally on screen.

# stretch

## I-633 · Beyond one player
**Interrupt Key** (stretch)
Pitch: A friend sits beside him at the desk, the console replays his worst night's hand street by street, and the friend hits one key to stop it where they would have done something different.
The moment: Saturday morning, a Thursday-game friend leans in. Levi replays the 46 BB river call aloud as the board deals; at the turn the friend taps the spacebar and says "right there, I'm out." The console freezes and, after the hand, says where the money really left: "Your friend stopped it at the turn. The first costly decision was the turn: 3.4 BB." Levi grins like a man whose pal was right and he knows it.
Grows from: the Hands list and hand replay (js/replay), the per-decision BB cost in js/ledger.js, rebindable keys per screen in js/keys.js (ROADMAP F: the Face score, a desk-only two-person mode)
Borrowed from: the home game's post-game argument: the loser retells the hand and the table interrupts at the street where they disagree
First slice: Replay one in-app hand with a single "stop here" key; on stop, show whether that street holds the hand's first costly decision (yes or no, with its BB). No scoring of the friend.

## I-634 · Beyond one player
**Tout Sheet** (stretch)
Pitch: A friend writes three plain tips for his next ClubWPT night, and after the session the console cashes each tip against his in-app practice and keeps the friend's record.
The moment: Before sitting, the console shows "Dan's sheet: 1. Don't call the maniac's third bet with a pair. 2. Bet your top pair big into Cal types. 3. Fold the limp-raise." Next morning each line is stamped "held" or "missed" from his own practice decisions in those spot families, and the board says "Dan's tips: 8 of 12 held." Dan gets bragging rights only when Levi actually decided better, and Levi gets to feel like a man with a sharp man in his corner.
Grows from: the 8 leak types and "Why you're losing" (js/club-post-leaks.js, js/shape.js), the Warm-up that fills in the table he's about to play (ROADMAP C: the Climb, leak tags closed per week)
Borrowed from: the handicapper community around a racetrack: tipsters whose win-pick records are kept and compared in the open
First slice: One friend picks up to three tips from a fixed menu of the 8 leak families; the console scores each as "held" if his decisions in that family cost less than the week before.

# leap

## I-606 · Beyond one player
**Spots Rated By The Players** (leap)
Pitch: Spot ratings stop being guesses from simulated learners: every first-sight answer from every player using the app moves that spot's own rating, and his console shows which spots the crowd finds hardest and how his answers moved them.
The moment: A new panel on the console reads "Your 212 answers moved 31 spot ratings this month". Beside it, a ticker: "Turn check-raise vs a station: was 1345 (simulated), now 1512 from 1,140 real tries. You got it right at 1290." Levi realises the hard spots he beats are hard for real people, not hard by a formula, and every giant kill on his shelf now carries a crowd number behind it.
Grows from: data/spot-ratings.json is labelled "method: simulated learners … ASSUMPTION until real misses exist", and rating.js keeps spot ratings fixed on the phone because "one player can't calibrate a spot". The Glicko update in rating.js already runs both ways. Pooling first-sight answers across players (through the existing sync server, or a later multi-player home) lets each spot play its own rating, the way it's already defined. This changes the app from a one-man coach to a measured population, and every rating he holds gets a real yardstick. Table and Balanced stay two separate spot ratings. (ROADMAP B: spot rating rd, which today is 90–159 from a model, and the honesty of the Table Rating band)
Borrowed from: Lichess puzzles, where every puzzle carries its own Glicko rating that moves with each player's attempt. That's the same maths this app already runs, pointed the other way.
First slice: Run a second app profile through 50 Today spots, feed both profiles' first-sight results into a spot-rating update offline, and show the before/after table for those 50 spots.

## I-630 · Beyond one player
**Fade The Public** (leap)
Pitch: Each spot shows what share of all players picked each action, and the console lists the spots where the crowd is most wrong, so a sharp's edge is where the public misses.
The moment: He opens the console and sees "76% of players call here. The engine says fold. Your record here: 5 for 5." Against that row sits another where everyone is right and his record is 2 for 6. He learns which spots are crowded and safe, and which are contrarian and pay. A hundred strangers can read the same board, and each has a reason to come back and a reason to tell a friend.
Grows from: spot ratings (difficulty from miss rates, shown as one line on reveal today) and the per-spot "this spot 1350, you 1240". (ROADMAP F: reach, the next hundred users, plus B for the spot ratings it sharpens)
Borrowed from: sportsbook "public betting percentages" and the sharp rule of fading the public, treating a crowded side as a signal.
First slice: Aggregate the existing miss rates per action for Levi's own account and the people he invites; show "share who picked each answer" with a minimum sample of 30 on each row, and say plainly when it is below that.

## I-636 · Beyond one player
**The Other Chair** (leap)
Pitch: The console has a guest seat: a non-poker person sits at the desk after a session and runs a printed-style review of his night by asking him the prompts on their screen.
The moment: Sunday night, his wife sits in the second chair. Her half of the screen reads "Ask him: which hand cost the most? What did he think the bettor had?" and when he answers, a button reveals the coach's version. At the end the console shows her one line: "He found 2 of 3." She never learned poker, and he feels like a trainer briefing his partner, with every number from his own ledger.
Grows from: the Review and Report screens in the left rail, the "Why you're losing" card, the one-hero-one-button set end (ROADMAP F: the Face score, a two-person desk surface)
Borrowed from: the home game's post-game argument, where whoever did not play the hand asks "what did you put him on?" and the answer is the lesson
First slice: A "guest view" page built from the last session: three prompts from the costliest decisions, a reveal button, and a plain tally line; no account for the guest.

## I-637 · Beyond one player
**Clip That** (leap)
Pitch: Friends who follow his console can clip any of his right decisions onto a wall with their name on it, so his best plays are noticed by someone else.
The moment: At 8 a.m. the Wall has a new card: the river fold with the nut flush on board, "+7.8 BB, clipped by Dan, 'nice fold'". It is the same hand he barely noticed last night. A strip of friend-clipped cards sits beside his rating band, and he feels watched in the good way, like a streamer whose clip got picked.
Grows from: accounts and friends inside honest rating bands (approved round 6), the result panel's Right +BB chip, the sync server and read-only revisions (server/sync-server.js) (ROADMAP F: the Face score, earned reward from a second person)
Borrowed from: Twitch clips: a viewer, not the streamer, captures the moment and it carries the clipper's name
First slice: A "clip" button on a friend's view of one right decision, stored with the friend's name next to it; losing decisions cannot be clipped.

## I-646 · Beyond one player
**Hang Your Name Over A Door** (leap)
Pitch: When a player passes the Stage-3 exam, his frozen game can become a named "shop" on newcomers' Table Road (his face, his stage, the way he plays), and his console counts the newcomers who learned to beat it.
The moment: Three years on, Levi's console shows a small sign with his painted face: "Levi's table, Stage 3. 212 players have sat here; 41 passed you this month." He clicks one newcomer's pass and sees the hand where they caught his old habit of calling turn bets too light. Players say the sign is what made the top of the climb feel like owning something, because the master's name now hangs over another door.
Grows from: Table Road's rivals with faces (js/road.js, Bea 921 to Kim 1683), the Mimic copy of his decisions, the frozen exam proof in js/exams.js, and the sync server on his PC (ROADMAP F: graduates whose game stays playable as a rival after Stage 3)
Borrowed from: Sushi apprenticeship: noren-wake, the master granting a finished apprentice the right to hang the shop's name over his own door. Also Scouts: the merit badge counselor, the person who earned the skill and is listed as the one a younger scout goes to.
First slice: On Levi's own install, freeze a Mimic of his current game as a sixth rival on a fresh profile's Table Road and count how many hands a newcomer takes to pass it.

## I-654 · Beyond one player
**The Team Principal's Wall** (leap)
Pitch: The console can run a stable of players: a coach (Levi for a friend, or later for his kid) sees each player's sector board side by side and sets their next session plan, which arrives on that player's phone.
The moment: Levi has three columns on his 1920 screen: himself, a friend from the home game, a newer player. The friend's flop row is yellow three weeks running. Levi sets "flop calls warm-up, coach After I act" in that column. The friend's phone opens on it the next evening, and Levi feels the console has turned him from a player into the one running the team.
Grows from: The Sector Board (T13-1), the Pre-Session Report's Suggestion (T13-3), and the existing account / sync layer that already moves a ledger between devices. The coach only sets plans, never grades, and each player's numbers stay their own. (ROADMAP C: players reaching Stage 2; the app's audience grows from one player to coach plus players)
Borrowed from: Football Manager, setting each player's individual training focus from the squad screen and reading the result in the next report.
First slice: A read-only second column showing a shared export's sector board next to his own, plus a "send this plan" link the other phone opens.
