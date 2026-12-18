### HOUSE-1 · next · Sign in before first hand
Pitch: Ask for an account once, on first launch, before any hand is dealt, so progress is tied to a login from day one.
The moment: Levi finishes his first drill and sees a "Save your progress" card, so he understands why he is signing in before he plays. Nothing he has done is lost when he switches phones.
Grows from: Accounts that sync to the owner's own server (ROADMAP F: frictionless)
Borrowed from: own
First slice: A sign-up screen gates the app shell, with email and password against the owner's server and a session token kept on the device.
Only me: no

### HOUSE-2 · next · Stay signed in on every device
Pitch: Keep the session alive so a returning player opens the app straight to the Table Rating, with no login prompt.
The moment: Levi opens the PWA on his phone at the table cafe and it is already his rating and his last drill. A sign-out is a deliberate tap, never an accident.
Grows from: Accounts that sync to the owner's own server (ROADMAP F: frictionless)
Borrowed from: own
First slice: A long-lived refresh token stored in local storage, checked once at launch against the owner's server, with a silent fallback to offline mode.
Only me: no

### HOUSE-3 · next · Pick a painted avatar
Pitch: Let the player choose one of a small set of painted cartoon faces as his profile picture.
The moment: The first time he opens Settings he sees his own face among the bot faces he already knows, which makes the app feel like his. Changing it takes one tap and the change is instant.
Grows from: Profile pictures, pick one (ROADMAP F: frictionless)
Borrowed from: own
First slice: A grid of twelve existing bot portraits in Settings, with the chosen one saved to the account and shown in the header.
Only me: no

### HOUSE-4 · stretch · Build your own painted face
Pitch: Let the player make a painted cartoon avatar from gender, skin tone, hair and colour choices, drawn in the same style as the bot faces.
The moment: He spends a minute swapping hair and skin until the face looks like him, and he keeps changing it as he climbs. Each choice updates the preview live so there is nothing to get wrong.
Grows from: Profile pictures, build one (gender, skin, hair, colours, painted cartoon style) (ROADMAP F: frictionless)
Borrowed from: own
First slice: Three layered painted parts (head, hair, eyes) with two colour pickers, rendered to one image in the Settings preview.
Only me: no

### HOUSE-5 · next · Show your face at the table
Pitch: Put the player's chosen avatar on his seat at every table he plays and in his own header, so he sees himself in the game.
The moment: He sits down in the hand review and the hero seat carries his painted face instead of a generic outline. It reads as his game, and he is more careful with a seat that is his.
Grows from: Profile pictures, pick one or build one (ROADMAP F: frictionless)
Borrowed from: own
First slice: The hero seat in the table view reads the avatar image from the account and falls back to the default face when none is set.
Only me: no

### HOUSE-6 · next · Add a friend with a code
Pitch: Give each player a short friend code he can share, and let a friend add him by typing it in.
The moment: Levi texts his code to a mate from the same card room, and the friend is on his list in one step. No search, no public profile, no waiting for an invite to be accepted.
Grows from: Friends with competitive progress tracking (ROADMAP F: frictionless)
Borrowed from: own
First slice: A six-character code generated per account and a single text field under Friends that links the two accounts on the server.
Only me: no

### HOUSE-7 · stretch · Friends' Table Ratings side by side
Pitch: Show each friend's Table Rating beside his own, with the same six stages, so the climb is visible for everyone on the list.
The moment: Levi sees his mate is one stage above him and the gap in points is written next to his name. The number is what pulls him back to the next drill.
Grows from: Friends with competitive progress tracking (ROADMAP F: frictionless)
Borrowed from: own
First slice: A Friends list that shows each friend's avatar, name, current stage and rating from the server, refreshed when the app opens.
Only me: no

### HOUSE-8 · stretch · Weekly friend league
Pitch: Run a weekly table where friends are ranked by how many BB they gained from graded decisions, reset every Monday.
The moment: On Sunday night Levi sees he is third in the league and two good sessions would move him up. Each week starts even again, so a late starter can still win.
Grows from: Friends with competitive progress tracking (ROADMAP F: frictionless)
Borrowed from: own
First slice: A server-side weekly sum of BB gained per account, shown as a short ranked list under Friends with a Monday reset.
Only me: no

### HOUSE-9 · next · Same progress on every device
Pitch: Sync drills, leaks, the daily set and the Table Rating through the owner's server so the same state shows on phone and desktop.
The moment: He finishes the daily set on the phone during his lunch break and the desktop already shows it when he sits down that evening. He never has to think about where he left off.
Grows from: Accounts that sync to the owner's own server (ROADMAP F: frictionless)
Borrowed from: own
First slice: Push and pull a single JSON state blob per account on each completed drill, with the newer write winning.
Only me: no

### HOUSE-10 · stretch · Challenge a friend to the daily set
Pitch: Let a player send a friend the same daily set and see both scores once each has finished.
The moment: Levi sends his mate the set with a line of text, and the next morning both scores appear on the same card. Hidden until both have finished, so neither can copy the other's answers.
Grows from: Friends with competitive progress tracking (ROADMAP F: frictionless)
Borrowed from: own
First slice: A server record that stores the daily set id and each player's score, with a result card shown once both entries exist.
Only me: no

### HOUSE-11 · stretch · Get a nudge when a friend passes you
Pitch: Send a short notification when a friend's Table Rating moves above the player's, with a one-tap link to the next drill.
The moment: The phone buzzes with his mate's name and the new stage, and the tap lands him on the drill that closes the gap. A notification that is about someone he knows gets opened more than one about the app.
Grows from: Friends with competitive progress tracking (ROADMAP F: frictionless)
Borrowed from: own
First slice: A server check after each synced rating change that queues one push notification per friend who has just been passed.
Only me: no

### HOUSE-12 · leap · Rival ladder matched by rating
Pitch: Automatically pair each player with one nearby-rated rival whose score you can see, and run a head-to-head ladder between the two of you.
The moment: Levi wakes to a rival who sits two points above him, and the whole week is about beating that one face on the screen. The rival is chosen by the server, so he never has to find or pick someone.
Grows from: Friends with competitive progress tracking, with painted avatars from HOUSE-3 (ROADMAP F: frictionless)
Borrowed from: own
First slice: A server job that pairs each account with the closest-rated other account once a week and shows the pair's running score on the Friends screen.
Only me: no
