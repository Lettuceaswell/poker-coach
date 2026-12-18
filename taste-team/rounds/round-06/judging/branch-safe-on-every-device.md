# Branch: Safe on every device

# next

## I-496 · Safe on every device
**Stay signed in on every device** (next)
Pitch: Keep the session alive so a returning player opens the app straight to the Table Rating, with no login prompt.
The moment: Levi opens the PWA on his phone at the table cafe and it is already his rating and his last drill. A sign-out is a deliberate tap, never an accident.
Grows from: Accounts that sync to the owner's own server (ROADMAP F: frictionless)
Borrowed from: own
First slice: A long-lived refresh token stored in local storage, checked once at launch against the owner's server, with a silent fallback to offline mode.

## I-516 · Safe on every device
**The Save Log** (next)
Pitch: Your account shows every save it ever kept, like a commit history: when, which device, what changed. Tap any day to get it back.
The moment: Levi's phone died mid-week and the new one feels empty. Gear → Your data → History lists "Tue 9:14 pm · iPhone · +34 ClubWPT hands, +12 drill answers" and below it "Sat · Linux computer · kept when you chose the other copy". He taps Tuesday and sees "183 hands, 1258" before he restores it. Nothing he did was lost, and he can see that.
Grows from: The server already writes `history/<time>-rev000123.json` and `-stash-<why>.json` (KEEP 30 revs, the last one of each day for 90 days, 100 stashes) with `device` on each. js/backup.js `summarize()` / `summaryText()` already turn stores into "183 ClubWPT hands, 40 drill answers". It needs a `GET /api/history` that returns summaries (not stores) and the difference between neighbouring revisions. (ROADMAP F: COMPARISON "Sync across devices" row: safety you can see)
Borrowed from: Git's `git log`: each commit has an author (here, the device), a time and a parent, and you can check out any one of them.
First slice: A server route that lists history files with summarize() run on each. A read-only list in Your data, with no restore button yet.

## I-517 · Safe on every device
**Your Devices** (next)
Pitch: A list of every phone and computer signed in to your account, with when each signed in, and one tap to sign a lost one out.
The moment: Levi lent his old iPad to his nephew. In Your devices he sees "iPhone (this one), signed in Dec 12", "Linux computer, Dec 2" and "iPad, Nov 30". He taps Sign out next to the iPad. The next time that iPad syncs it gets a quiet "signed out on another device" and his progress stays his.
Grows from: sync-server.js `accounts.users[u].tokens[sha(token)] = {device, t}`. It already stores device name and time for each token, and `/api/logout` already deletes one token. The new parts are a route that lists the tokens (by hash prefix) and one that revokes a chosen token. (ROADMAP F: the "Sync across devices" row, account safety)
Borrowed from: Google Account's "Your devices" page: each device with its last activity and a Sign out button.
First slice: Add `last` (last request time) to the token record, a GET that lists the tokens and a DELETE by hash prefix, shown as one list in Your data.

## I-536 · Safe on every device
**The Table Remembers You Back** (next)
Pitch: On the first return after any gap, or on a new phone, the next rival on the road greets you by name with one thing you did last time.
The moment: Hal opens the app the next day on a new phone after restoring. Cal's card slides up: "Hal. Welcome back. Last night you folded to my river bet twice and you were right both times. 157 to go." It is one line from the ledger, only about a decision that earned BB, with one tap to carry on at the same place.
Grows from: the "since last time" Home block and the rival speech bubbles on 02-rival-card (ROADMAP F: day-after return rate; B: pairs with the ledger)
Borrowed from: own
First slice: A greeting line made from the last session's best-graded decision type, said by the next rival, shown once per return.

# stretch

(none)

# leap

## I-521 · Safe on every device
**Merge, Don't Choose** (leap)
Pitch: When two devices played offline, the account merges both lines of play the way Git merges branches, so you never have to pick one copy and drop the other.
The moment: Levi played a week of drills on his phone at the cabin with no signal, while his PC browser played the table at home. Back online, there's no "which copy do you keep?" Instead: "Merged: 212 hands from the PC, 96 drill answers from the phone. Your rating was replayed in order: 1271." He never sees a conflict screen again.
Grows from: js/sync.js `decide()` today returns 'conflict' and asks, and the dropped copy goes to `/api/stash`. The data can merge. Hand stores are lists of hands with ids. The ledger keeps per-day retired totals. The rating log rows carry `t`, `ok`, `id` and `sr`, and `rateOne()` is pure, so the merged log can be replayed in time order through Glicko-2 (the spot RD comes from data/spot-ratings.json). The server already keeps the common ancestor (the last synced rev). (ROADMAP F: "Sync across devices" row from "Even" to ahead: offline on every device, nothing dropped)
Borrowed from: Git: a merge commit with two parents and a three-way merge against the common ancestor, not "theirs or mine".
First slice: A node merge for pc-club-v1 hands (union by id against the base rev) and pc-rating-v1 (union the logs, replay through rateOne), tested on two stashed real copies.

## I-571 · Safe on every device
**Bump To Bring Your Playbook** (leap)
Pitch: Moving to a new phone is holding the two phones together and tapping once, and the account travels device to device with no server and no password.
The moment: Hal gets a new phone on Christmas. The old one shows a ring of his own painted face; he opens the app on the new one, picks "I have a playbook", and holds the phones side by side. The ring fills like a Switch user transfer, and his road, rating and 3,100 hands appear on the new screen with "Transferred, 3,100 hands" on a plate. The old phone offers "keep or clear this one" and nothing else.
Grows from: js/backup.js file backup/restore and the offline-first PWA (the phone does the live solving), versus js/sync.js's need for his PC's server (ROADMAP F: sign-in friction on a new device; COMPARISON.md "Sync across devices" row)
Borrowed from: Nintendo Switch system transfer (the new console pairs to the old one nearby and pulls your user across, no account typed) plus Pokemon Bank-style moves between handhelds; the detail taken is that proximity replaces the password.
First slice: A QR code on the old phone containing a one-time local key and an address on the same Wi-Fi; the new phone scans it, downloads the backup over the local network, and restores it.

## I-573 · Safe on every device
**The Locker Clean-Out** (leap)
Pitch: Leaving the app, or being away a month, is a honest goodbye with a box of your things, and coming back is a short, honest re-measure, not a guilt message.
The moment: Hal taps "I'm taking a break" in Gear and a crate drops: a season-review card (rating line, closed leaks in BB, best hand) he can keep, his backup file, and a held locker with his name on the plate. Ninety days later the app opens on the plate and says "Welcome back, Hal. Your rating band widened from ±70 to ±140 while you were gone: play a short combine and we will tighten it." Twelve hands later the band shrinks and his number is true again.
Grows from: the Table Rating's ± band (Glicko-2 widens it with time away), the placement flow behind "FIND YOUR STARTING SCORE", and js/backup.js (ROADMAP B: rating honesty after inactivity; F: a warm return that is not a streak-guilt nag)
Borrowed from: NFL "clean out your locker" day at season end (a box of your things, a handshake, the plate stays for a bit) plus Glicko-2's rating deviation that grows with inactivity; the detail taken is that being away has a true, neutral cost.
First slice: A "take a break" button that writes the backup and a one-screen season card, and a return screen that shows the current ± band and starts a 10-spot mini-placement.
