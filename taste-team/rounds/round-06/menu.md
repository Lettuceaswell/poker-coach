# Round 06 — Menu

## In one paragraph
This round says the app wants to stop being a coach for one man and become a place with your name on the door. You walk in, say your name, and the coach knows you on every device. You wear a face painted in the same clay style as the regulars, and it shows what you have earned, not what you bought. Friends can drop by and look, and they compete only on what better decisions earn, with the plus-or-minus band always showing so nobody "leads" by luck. The grain holds: no friend can change a grade, Balanced and vs this table stay apart, and everything a friend sees is something its owner chose to share.

## Picks

### 1. I-531 · The Locker Has Your Name · The first minute · next
Why this: Everything else stands on it, and it is the cheapest way to do what you asked: no one plays a hand without an account. One name field, one thumb tap, a passkey and a short recovery phrase. No "password" or "confirm email" screen. Three tasters came up with it on their own. That is partly because it is obvious, but it also won all four of its heats, and nothing else in the pool does the job.
Opens up: Every friend feature, the save log, faces tied to a person, and a 30-day history for the ghost seat (pick 7). From hand one, every hand is saved under a name.
First slice: The first screen asks "What do they call you?", with a name field and one button. It creates the account and shows the recovery phrase once on a card you can screenshot, then opens placement spot 1. Save to the server at the first reveal, so the first graded hand is already backed up. Two cautions. Passkeys only work over HTTPS, so plain Tailscale http will need the Funnel's HTTPS address or a fallback phrase login. And once the server is reachable through the Funnel, three words is too weak a password, so use five words or limit how many guesses the server allows.

### 2. I-509 · Pick The Closest Regular · Your face · stretch
Why this: This is how the face builder works in the painted style. A painted face can't be pulled apart into layers. So instead of sliders, you take a short walk through faces that were already painted. You pick the face that looks most like you, and then each tap moves one trait: gender, skin tone, hairstyle, hair colour, glasses or a hat, shirt colour. It covers both halves of what you asked for. "Choose from a selection" is the first grid. "Edit a default picture" means starting the walk from the plain You face. The bracket scored it 2/4, and a curator cut it as "just the decided builder". It is the decided builder, and it's here because this is the right way to build it.
Opens up: Your face on your seat, your friends list and your visit card. Each face in the walk is a fixed seed that the PC can repaint later (I-560's portrait for each stage, cellared below).
First slice: Overnight, draw 12 base faces chosen to cover both genders and a spread of skin tones. Give each one 6 one-trait neighbours, about 70 faces in all, in a separate player sheet. Ship a picker that lets you pick a face, then step one trait at a time. Player faces must never be the faces of bots at your table, or you would sit across from your own twin (see question 3). Painted faces only: no photo upload, because a photo is a real person's face and the painter can't run on the phone.

### 3. I-516 · The Save Log · Safe on every device · next
Why this: You said the risk is playing and losing it. This shows you it isn't lost: every save, which device made it, what changed ("+34 hands, +12 drill answers"). The server already keeps these files and backup.js already writes the summaries, so most of the work is one new route. The bracket called it plumbing. It's the plumbing you can see, and that is what turns a forced login from a toll into a safety net.
Opens up: Restore from any day, the 30-day-old copy that Last Month's You needs, and later merging instead of choosing (the wildcard).
First slice: A `GET /api/history` route that runs summarize() on each history file and returns only the summaries, never the stores. Show them as a read-only list under Gear → Your data. Restore comes later.

### 4. I-556 · Tape On The Frame · Rank worn on the face · next
Why this: It puts progress on the face without repainting anything. The ring is drawn in code, so a strip of white tape per closed leak sits on top of any painted face, with no layering needed. The tape is earned only by the closing rule that already exists (31 of your latest 35 right), and it comes off if the leak reopens. A friend can read how close you are to your next exam at a glance, with no number shown.
Opens up: Friends read each other's climb from the friends list. Later, I-583 can give each leak its own painted mark.
First slice: Draw 0 to 7 tape bars on your own face ring on Home, driven by the leaks-closed count, with one line on tap: "4 of 7 leaks closed. Tape comes off if one reopens."

### 5. I-525 · The Visit Card · The circle · next
Why this: It's the first thing you do with a friend: tap his face and see his Table Road as it stands right now, with a short strip of what changed since you last looked ("Passed Cal", "Closed a river leak"). There's no ranking on top and none of his numbers beyond what he turned on. It is a game's home screen (Animal Crossing visits) with the honest engine underneath. Two people reached it alone, and here that reads as real pull: it won all four of its heats.
Opens up: Every friend feature after it reuses the same parts: a second account's saved state, a share list, and "changed since" events.
First slice: Show a second account's saved road read-only in the Home component, with a "Visiting" bar and three kinds of event (passed a rival, closed a leak, passed a checkpoint). Each friend turns these on in a Share list. Friends arrive through the free Funnel, by invite only.

### 6. I-515 · Ties Inside the Band · Fair fights between friends · next
Why this: It's the rule that makes "be competitive with friends" honest. When two friends' bands overlap, their faces share one step labelled "too close to call", with "about 40 more right answers settles it". A friend whose rating is still uncertain shows "?" and stands beside the board, not on it. Table and Balanced get two boards, never one. This is your one-number-with-an-honest-band taste carried over to people. It was reached twice, and its job is to keep everything else honest.
Opens up: Any friends board, group wall or head-to-head can be built on top without misleading anyone.
First slice: A board for you and one test account: group by overlapping bands (2 × RD), "?" when RD > 110, Table track only.

### 7. I-564 · Last Month's You · Friends at your table · leap
Why this: It's the best teaching idea in the pool, and the account makes it possible. One seat at the loose table plays the way you played 30 days ago, built from your saved shape numbers. Your old leaks become an opponent's leaks, and you learn to punish them, graded in vs this table only. It hits your priority head-on (postflop in loose games), it needs no other person's consent, and it shows your improvement where you play. It won 3 of 4 heats.
Opens up: A measured gap between you now and you a month ago, shown at the table. Later, a friend's measured play could sit in that seat (I-528, cellared by its curator until consent exists).
First slice: Run shape() on the history copy closest to 30 days old and pick the nearest of the 51+ bot profile cards. Seat it once per session with a faded "You, Nov 18" ring and one line naming the leak it carries. It needs 30 days of saved history, so ship it a month after pick 1.

**Better as one:** picks 2 and 4 are one face. The walk picks the painted face, and the tape is drawn on its ring. Build them as two items, but design the friends-list face with both in mind. Picks 5 and 6 are also one screen in the end (the friends list with the board), but the visit should ship first.

**Order:** account first, because nothing else exists without it. Then your face, because it's the second thing you asked for and every friend screen shows it. Then the save log, so the forced login proves it was worth it before friends arrive. Then tape, which works solo on Home and gives the face something earned before anyone looks at it. Then friends: the visit first, because it needs the Funnel and the share list that the board will reuse, and then the honest board. Last comes the ghost seat, which can't start until 30 days of saved history exist.

## Wildcard

### I-521 · Merge, Don't Choose
What the bracket missed: It lost as "invisible plumbing I'd never notice", and that is exactly why it matters. Once everyone must log in and play on a phone and a PC, two devices going offline stops being rare. Today sync.js answers that with "which copy do you keep?", the most stressful screen in the app and a quiet way to lose hands. The data can merge: hands have ids, and rating rows can be replayed in time order through rateOne(), which has no side effects. "Merged: 212 hands from the PC, 96 drill answers from the phone. Rating replayed: 1271" is the save log's promise kept on the worst day. Nobody will notice when it works. Everyone notices the day it doesn't, and "frictionless" is in the North Star.

## Cellar notes (every finalist not above)
- I-560 A Portrait For Each Stage: the right earned reward for the face, but it needs a built face to repaint first · ripens when I-509 ships and a player passes a stage exam.
- I-583 Every Leak Leaves Its Mark: a lovely idea, but each mark combination is another pre-painted variant · ripens after tape (I-556) ships; keep the first slice to two marks.
- I-537 The Face Earns Its Gear: gear tied to passing rivals is earned, but it overlaps I-560 and I-583 for the same face slot · ripens if stage portraits feel too slow to arrive.
- I-511 The Card In Your Hand: a proud profile card, but it needs a face and a share path first · ripens after I-509 and I-525, as the back of the visit card.
- I-540 The Receipt Card: strong as a way to invite people, but friends come by invite for now · ripens when the Funnel is live and you want people outside your circle to come in.
- I-561 The Ring Is A Credential: a signed exam ring is real value, but it matters only once strangers meet · ripens when more than one group exists.
- I-544 Ahead Of The Close: clever, but too hard to read at Stage 1 · ripens when overnight re-prices run on a schedule and Stages 3+ are reachable.
- I-562 Your Group Gets A Board: the long-run picture of the circle · ripens after I-525 and I-515 prove that sharing and honest ranking work with two or three people.
- I-523 The Leak Twin Letter: a good friend-to-practice link, but it shares leak data · ripens once the share list exists and a friend opts in to share leaks.
- I-530 Sent Ahead: teaching helps the teacher (moderate evidence), but it needs friends and routed events · ripens after I-525's event model.
- I-519 Leak Blend: two players' leaks in one queue; exposes both leak lists · ripens after I-523 proves people will share leaks.
- I-574 Your Vet Walks You In: a warm first week, but it depends on invite links and friends' closed leaks · ripens when the invite link ships.
- I-576 Ghost Outline On Your Hand: an honest same-deal comparison · ripens when friends' recorded deals are stored on the server (after I-525).
- I-578 Thursday Night Room: fun and obvious, but a big step into live multiplayer · ripens after I-576 shows same-deal play works on its own time.
- I-566 Stones On The Leaks: honest handicaps, but it needs a match mode first · ripens when a friend match exists.
- I-506 Rival ladder matched by rating: the server picks a stranger, and it lost every heat · ripens only as friends-only, inside I-515's bands.

## Direction questions for Levi
1. **What does a friend see of you by default?**
   - (a) Face, stage ring and tape only; rating and leaks only if you switch them on. **← my lean**
   - (b) Everything, including rating and leak list.
   - (c) Nothing until you switch each thing on.
2. **Who can make an account on your PC's server once it's reachable through the Funnel?**
   - (a) Invite link only: a friend sends a link, the link opens the name screen. **← my lean**
   - (b) Anyone with the address.
3. **Can a player's face be a face the bots use?**
   - (a) No: player faces come from their own painted sheet, so you never sit across from your twin. **← my lean**
   - (b) Yes, pick any of the 78; when you sit down, the bot wearing it gets swapped for another face.
