# Branch: The first minute

# next

## I-507 · The first minute
**The Check-In Desk** (next)
Pitch: Making an account is three spoken questions at a card-room front desk, and one of them sets which table you will actually play.
The moment: A new player opens the app at 11 pm and, instead of a form, the dealer at a little desk in front of the loose-table picture says "Name for your seat plate?", then "Pick a password, I'll hold your chips", then "Where do you play: 8 players who call too much, or a tight 6?" He taps "8, who call too much", and the table picture behind the desk fills to 8 seats with his blank plate already in the empty chair. The next tap is the first placement spot.
Grows from: the fresh Home card "NEXT The loose table" with its locked-seat table picture, and the fresh default "Play ClubWPT 6-Max" next to the Settings choice Loose table / Tight table and Players 7/8 (ROADMAP F: v13-face taps from cold open to the first graded decision held at the target while the account is made on the way)
Borrowed from: Animal Crossing: New Horizons, Orville's check-in: only a few questions, and the hemisphere one silently decides the seasons of the whole island.
First slice: Replace the sign-up step with the three dealer lines on one screen over the existing table picture; the third answer writes the Table and Players settings that already exist.

## I-531 · The first minute · reached independently by 3 people
**The Locker Has Your Name** (next)
Pitch: The account is made in one name field and one thumb tap, with the first graded spot already on screen behind it, and the password is a thing the app hands you, not a thing you invent.
The moment: A man opens the app cold. Bea, in her goggles, says "What do they call you?" and he types "Hal"; a thumbprint prompt makes a passkey, and the account exists. His name appears on a plate where the road now says "Start here", and the first placement spot slides up on the next tap. He never saw the words "password" or "confirm email". A three-word recovery phrase (like "red-barn-seven") is shown once on a card he can screenshot, and it is what a new phone will ask for.
Grows from: the "Start here" node with the "You" bubble on the fresh Home screen and the first-screen "FIND YOUR STARTING SCORE" button; server/sync-server.js accounts (ROADMAP F: taps from cold open to first graded decision, target 1, here 3 with the account inside)
Borrowed from: Pokemon Red/Blue opening (name asked by a character, one line, then the story moves) plus Switch first boot (nothing between the name and the home screen)
First slice: A name field and one button on the first screen that creates a local account, makes the recovery phrase, and drops straight into placement spot 1; the server hand-off waits until the first reveal.

## I-533 · The first minute
**Who's Climbing Tonight** (next)
Pitch: A phone that already knows a few players shows their faces as tiles; tap yours and the app opens on your road, with a password only for a new device.
The moment: Hal's wife borrows his phone to try the app; the cold open is two painted faces and a plus tile. He taps his own face and lands on his road, at 1612 and Stage 3, without typing; she taps plus and gets her own locker. Each tile wears a small badge of her rating so anyone looking sees whose is whose.
Grows from: js/sync.js sign-in (today under Gear → Your data) and the faces in img/faces/table.webp (ROADMAP F: sign-in taps on a shared device, one account per profile)
Borrowed from: Netflix "Who's watching?" (the face tile is the login; a plus tile adds a person)
First slice: A launch screen listing locally stored accounts as face tiles, and a tile tap that opens that account's local data with a pin or passkey.

## I-539 · The first minute · reached independently by 2 people
**The Held Seat** (next)
Pitch: An invite link opens on a table where your friend's face already sits in the seat beside an empty chair with your name on it, and choosing your face and a nickname is the whole account.
The moment: Dan texts Priya a link on a Wednesday night. It opens on the felt with Dan's painted face grinning beside a free seat labelled "Priya?". She taps one of six faces, types her name, and her first hand is dealt before she has thought about passwords. The device key is the login, and an email or passphrase for other devices is asked for on day two, once there is something worth keeping.
Grows from: js/faces.js sprite sheet and the table seat layout, plus js/sync.js sign-in that today lives only under Gear → Your data (ROADMAP F: taps from cold open to first graded decision, target 1)
Borrowed from: Sleeper league invite link, which opens already inside the league with the commissioner's name showing before you do anything
First slice: One invite URL carrying the sender's face id and nickname; the cold open shows that face in a seat, one tap on a pre-drawn face creates the account (key stored on the device), and hand 1 is dealt.

# stretch

## I-535 · The first minute
**The Rival In The Next Room** (stretch)
Pitch: A friend's invite opens the new player's first screen with the friend's face already sitting on the road as the first rival to pass.
The moment: A coworker sends Hal a link. When he taps it, he types his name and the first card on his road says "NEXT: Chase Dan. Rated 1340. Dan says: 'Come and get it.'" Dan's face is in the same painted style as Cal. Dan, on his own phone, sees "Hal has arrived" with Hal's starting rating once Hal finishes placement.
Grows from: the rival card sheet ("CHASE CAL", the speech bubble, the tip line) and the road with "NEXT" and locked silhouettes (ROADMAP F: friend-invite completion rate; B: pairs with rating)
Borrowed from: Pokemon Red/Blue opening (the rival is already in the next room, and the first battle is with him)
First slice: An invite link carrying a friend's id; the new player's road gets a rival node built from the friend's public face, rating and one self-chosen line.

# leap

## I-569 · The first minute · reached independently by 2 people
**The Rookie Card** (leap)
Pitch: Your account is a single painted trading-card image that holds your name, face, number and rating, and the card file itself is the key you carry to a new phone or hand to a friend.
The moment: Hal finishes placement and a card slides out of the screen like a pack pull: his painted face, "#0417", Stage 2, 1190 ± 80, a corner stamp of the date. "Save your card" drops one image into his Photos. Three weeks later he drops that image on a new phone and he is home; his buddy Dan scans it and Hal is a friend, no username typed, no server asked. The card was always the account; the server only keeps the copy.
Grows from: js/backup.js backup files (named with date and hand count), the Table Rating with its ± band, and the faces in img/faces/ (ROADMAP F: sign-in taps on a new device, v13-face taps from cold open to first graded decision)
Borrowed from: Pokemon Trading Card Game for Game Boy (cards as the thing you own and trade) plus NFL rookie cards (one printed face, number and stat line); the detail taken is that the object is the identity.
First slice: Render the existing backup JSON into a PNG card (face, name, number, rating) with the backup embedded in the image data, and a "load card" button that restores from it.

## I-574 · The first minute
**Your Vet Walks You In** (leap)
Pitch: A friend who invited you becomes your assigned veteran on day one, walking you through the first week as a living version of the coach.
The moment: Priya opens Dan's link. Dan's face sits beside hers with a line he recorded once, "I'll show you where I lost my first 40 BB." On her road, the first three lessons are the three biggest leaks Dan closed, each with his before-and-after number. When Priya closes the first one, Dan's phone shows "Priya closed her first leak", and he gets a small earned mark only when her decisions improve, not when she shows up.
Grows from: the rival card sheet (speech bubble, tip line, "CHASE CAL" button) and the ledger's leaks-closed records in js/ledger.js plus the Ladder path (ROADMAP C: steering a new player up the stages; B: leaks closed by the invited player)
Borrowed from: an NFL rookie's assigned veteran buddy (the veteran shows you the building and the playbook in week one) plus Sleeper's invite link that opens inside the league.
First slice: An invite link that carries a friend's three closed leaks and one recorded line, and a road node for the new player that pulls those three drills and reports one "leak closed" back to the friend.
