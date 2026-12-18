# Branch: The circle

# next

## I-500 · The circle
**Add a friend with a code** (next)
Pitch: Give each player a short friend code he can share, and let a friend add him by typing it in.
The moment: Levi texts his code to a mate from the same card room, and the friend is on his list in one step. No search, no public profile, no waiting for an invite to be accepted.
Grows from: Friends with competitive progress tracking (ROADMAP F: frictionless)
Borrowed from: own
First slice: A six-character code generated per account and a single text field under Friends that links the two accounts on the server.

## I-525 · The circle · reached independently by 2 people
**The Visit Card** (next)
Pitch: Opening a friend's page shows his Table Road exactly as it stands now with a "since you last looked" strip of what changed, so you notice his progress the way you notice a changed island.
The moment: Levi taps Mia's face and her Road appears read-only: the rival cards, a gold check on Cal that was not there Tuesday, and a strip of three small lines: "Passed Cal", "Closed a river leak", "Checkpoint: Pot odds". No numbers of hers beyond what she turned on in her Share list. He sees how far along she is without a ranking on top.
Grows from: the Table Road with rival cards and passed check marks on Home, and the account/friends step the round decided (ROADMAP F: tap count to a friend's progress; B: Table Rating stage)
Borrowed from: Animal Crossing: New Horizons island visits, where you arrive in the friend's place as it is now and see what changed, not a stats page.
First slice: Render a second account's saved road state in the same Home component with a "Visiting" bar and a changed-since list stored as three event types.

## I-549 · The circle
**Studying Now** (next)
Pitch: A friend's row shows one line of what they are working on, the kind of spot, never their rating or their results.
The moment: At 9:40pm Mo opens the app and under Kim's name it reads "3-way flop spots, 7 of 10 right today". He taps in and starts the same warm-up because someone else is in the room. Nothing in the row says who is ahead.
Grows from: spot-type ratings (I-029) and the Warm-up in Training, which already knows the spot type being served (ROADMAP F: sessions started per week)
Borrowed from: Discord presence: the green dot plus "Playing X" is the whole conversation starter.
First slice: Each device writes its current drill's spot type and a count of right answers today into the synced profile; the friend row reads it.

## I-577 · The circle
**Closed A Leak Today Line** (next)
Pitch: A friend's rival card carries one small line under his face when he closes a leak, like "Mo closed: calling rivers with bottom pair".
The moment: Levi opens Home before bed and sees Mo's face with a gold tick and that one line, nine minutes old. He did not need to be told to play; he goes to his Ladder rung because he wants his own line to be there tomorrow.
Grows from: the five rival cards on Home with faces, and the leaks-closed count in the leak list (ROADMAP F: the pull to return, counted by days with a right answer, not by showing up)
Borrowed from: Discord's presence line under a name, which tells you what a friend is doing right now without asking him, and only to people in the same server.
First slice: A leak closed event, written only when the engine's own leak price crosses to closed, sent to friends who accepted. The friend chooses once whether to show it, and the line never says "online", "played today" or any count of sessions, so nothing rewards turning up.

# stretch

## I-505 · The circle
**Get a nudge when a friend passes you** (stretch)
Pitch: Send a short notification when a friend's Table Rating moves above the player's, with a one-tap link to the next drill.
The moment: The phone buzzes with his mate's name and the new stage, and the tap lands him on the drill that closes the gap. A notification that is about someone he knows gets opened more than one about the app.
Grows from: Friends with competitive progress tracking (ROADMAP F: frictionless)
Borrowed from: own
First slice: A server check after each synced rating change that queues one push notification per friend who has just been passed.

## I-552 · The circle
**Reaction Faces** (stretch)
Pitch: The only reactions a friend can send are the faces already painted for the bots, and each one unlocks by being earned in the moment it describes.
The moment: Kim closes a leak. Mo gets a card with her face, then taps the "beat" face back at her; it is the same painted expression a rival wears when you beat him. His own reaction palette only has the silhouette until he has passed that rival, so a friend ahead of him can send a face he has not unlocked yet.
Grows from: the five rivals' "beat" and silhouette portraits in img/faces/ and js/faces.js (ROADMAP F: reward per session)
Borrowed from: Fortnite emotes in the party lobby: a reaction is a small act you do beside friends, not a chat box.
First slice: One reaction (the beat face) sendable only on the friend's leak-closed or rating-moment event.

# leap

## I-538 · The circle
**The Binder Of Friends** (leap)
Pitch: Friends are collected as faces in a binder where each card shows only what that person chose to show and how far up the road they are.
The moment: Hal flips his binder on the couch: six cards, each a painted face with a stage ring and one line the person wrote. He taps Dan's and sees their rating and a gap to Hal in plain words, "you are 41 ahead". A card hides anything its owner turned off.
Grows from: Table Rating with its plus or minus band and stage, and the Home rival cards (ROADMAP B: friend-compare views, who sees what set per card)
Borrowed from: Pokemon Red/Blue (a collection of rivals and trainers you meet and can check)
First slice: A friends list screen using the sync server for one friend's shared card with rating, stage and face, plus a switch for what is public.

## I-562 · The circle
**Your Group Gets A Board** (leap)
Pitch: The app stops being one person's coach and becomes a small academy. Each friend group gets its own wall of tags in stage rows, a record of who brought whom in, and the one rule that keeps it honest: nothing on the wall moves except by a decision graded right.
The moment: Three years on, the Thursday group's wall has eleven tags. Levi's is in the top row, Ty's two rows below, and a thin thread runs from Levi's tag to the three people he brought in. When the newest of them, Priya, passes Stage 2, her tag slides up a row with a wooden knock, and everyone's phone shows the same board the next morning. People in the group say the app is "the dojo". They can't imagine getting better at poker without the wall.
Grows from: server/sync-server.js, which today allows one account on Levi's PC. It becomes many accounts in named groups, reached over free Tailscale Funnel. Each group's board is built from stage and leaks-closed data already computed on each phone, and every member chooses what their tag shows (face, stage, tape; ratings only if they opt in). The thread from whoever brought you in is shown, never scored. It isn't part of anyone's rating, so it can't reward recruiting over deciding (ROADMAP F: friends and return visits around earned rank; B: comparisons that stay honest; COMPARISON "Sync across devices" row).
Borrowed from: Nafudakake (the whole member board in rank rows, moved only by promotion) and the BJJ lineage habit of naming who you trained under.
First slice: Two to six accounts in one group on Levi's server. The board shows tags in stage rows with faces and tape, read-only, and updates once a day from each member's last sync.
