# Branch: Proof outside the app

# next

## I-540 · Proof outside the app
**The Receipt Card** (next)
Pitch: After a set he can share one image of a real decision with the coach's grade chip and +BB on it, plus his rating with its plus-or-minus band and decision count, stamped so it can be checked.
The moment: Priya gets a 74 BB-saved read on a nasty four-caller flop and shares the card to the group chat. Dan sees her face, "Stage 3, 1310 ±90 after 412 decisions", the hand, and the green chip. He doesn't see results or chips won, and a small line says "Balanced" or "vs this table", never both. He taps the card, lands on that exact spot, and meets the account step after he sees how hard the spot is.
Grows from: The reveal's grade chip and +BB, the Table Rating ± band on Home, and the ledger rows in js/ledger.js (ROADMAP B: decision count behind a rating a friend can trust)
Borrowed from: Chess.com's shared game review (the position and engine verdict are the invite) and sharp-betting trackers that always print sample size next to a record
First slice: Render one card from the existing reveal screen to a PNG with a link that opens that seed; stamp it with the ledger revision and MODEL tag from I-341.

# stretch

## I-544 · Proof outside the app
**Ahead Of The Close** (stretch)
Pitch: When an overnight solve moves an answer and an old decision of his was closer to the new answer than the old one, he earns a quiet stamp, and friends can see how many stamps he holds.
The moment: At 7 a.m. Dan's card says "3 of your old decisions were ahead of the solver this week." One is a river call from October that the new overnight pool solve now prefers by 0.4 BB. The stamp shows only the count and the hands behind it, and cannot be gamed because it only pays when the solver later proves him right; a friend who sees "Dan: 17 ahead" understands that he thinks, not just that he plays a lot.
Grows from: Ledger rows with MODEL stamps (I-341) and the overnight solve outputs in tools/solve9 that are "invisible to him" (ROADMAP A: Truth; B: a number that cannot be farmed)
Borrowed from: Closing-line value in sports betting: a pick is judged by whether the market later moved toward it, not by whether it won
First slice: On re-price, flag any ledger row where his chosen action's EV gain exceeds the engine's earlier best by a set margin, and count them on his profile.

## I-563 · Proof outside the app
**Notarised Hunches** (stretch)
Pitch: Every "ahead of the solver" stamp carries the save-log revision that proves when he made the call, so a friend can tap a stamp and see "chosen Oct 12, iPhone, rev 000123; the solver agreed Dec 17". The stamp is a dated receipt, not a claim.
The moment: Mo doubts that Dan saw the river call before the solver did. He taps Dan's stamp. It opens on the October save: the hand, Dan's call, the old answer saying fold by 0.3 BB. Below that is this week's re-price saying call by 0.4 BB. The two dates sit 66 days apart. Mo stops arguing and starts asking Dan how he saw it.
Grows from: the ledger rows with MODEL stamps (I-341) and the tools/solve9 re-price runner, joined to the server's `history/<time>-rev000123.json` files that already record `device` and time. The re-price finds the row and the history finds the first revision that held it, so the stamp can't be backfilled by editing a store after the fact. (ROADMAP A: re-priced answers that move a player's record, made verifiable)
Borrowed from: I-544 + I-516
First slice: When the re-price flags a row, look up the oldest history revision that contains its hand id and save `{rev, device, time}` on the stamp. His own profile shows "first saved Oct 12 on iPhone" under each stamp.

# leap

## I-522 · Proof outside the app
**Verified by Replay** (leap)
Pitch: A friend's rating carries a "verified" mark only when Levi's server has rebuilt it from that friend's own decision log, so a number on the board can't be typed in.
The moment: The friends board shows Mike at 1610 with a small check under his face. Levi taps it: "Rebuilt from 1,384 first-sight decisions on the server, model stamp v8." A new friend's 1900 has no check, only "not replayed yet". Nobody has to argue about whether someone edited their numbers, because the board only trusts what it can re-run.
Grows from: Every number is computed on the phone in localStorage, so on its own it can't be trusted between people. But `rateOne()` is pure and node-importable, the log rows hold `ok`, `id` and `sr`, data/spot-ratings.json is the same for everyone, ledger rows carry `STAMP_TAG`, and the server already stores each account's revisions. The server can replay the log and check it matches the claimed rating, and it can chain each rev's hash to its parent so history can't be rewritten later. (ROADMAP B: the rating becomes a number other people can trust)
Borrowed from: Lichess's server-side ratings (a profile rating isn't self-reported), plus Git's hash chain, where each commit's hash covers its parent.
First slice: A server script that replays one account's latest pc-rating-v1 log through rateOne and reports match or mismatch for the table and balanced tracks.

## I-546 · Proof outside the app
**The Open Ledger** (leap)
Pitch: A coach, streamer or serious player can publish a read-only, verifiable decision record, so anyone can check their claimed level before paying or following.
The moment: A streamer says "I'm a stage-5 player" and posts one link. A viewer opens it and sees the Table Rating with its band, the decision count, spot-type strengths, and the "ahead of the solver" count, all stamped from the ledger and impossible to edit after the fact. The viewer joins to see the same spots, and is now a new user. Backers and students finally have a way to check a coach's claim, and that is the thing people pay for.
Grows from: Ledger plus revision guard in server/sync-server.js, rating history chart, check-up results, and the MODEL stamp (ROADMAP B: a rating other people can trust)
Borrowed from: Verified track-record sites for sports-betting sellers (sample size, line-by-line record, no deleting losing picks); chess ratings used as a credential
First slice: A public page rendered from one account's ledger with a hash chain of revisions, showing rating, band, hands, and the Balanced and vs-this-table records kept apart.

## I-561 · Proof outside the app
**The Ring Is A Credential** (leap)
Pitch: Three years on, a teal Stage-3 ring on anyone's face means the same thing everywhere: they passed the same frozen exam, version-stamped, and anyone can tap the ring to check which exam, when, and with what band.
The moment: At a home game a stranger mentions he plays "the coach app". Levi asks to see his face, taps the ring, and reads "Stage 3 · Crushing the loose table · exam set v9 · passed 2028-04-11 · Table 1612 ±41". No argument about who's good. In three years the ring has come to mean what a purple belt means on any mat in any city.
Grows from: Exams frozen in js/exams.js (gauge v9) and the I-341 version stamp on ledger rows. The ring and its stamp can be checked against the server's signed record, so a ring can't be faked by editing localStorage. Balanced rings (Stages 4–5) are a separate colour family and never stand in for Table ones (ROADMAP B: the rating means the same across players; E: the Stage 4–5 ceiling gets a public meaning).
Borrowed from: BJJ belts: a belt colour means roughly the same thing in any academy, because it's earned in front of a professor, not bought. That's why you can walk into an open mat anywhere and be put with the right partners.
First slice: A tap on your own ring shows the exam id, the gauge version, the pass date and the band, signed by Levi's server. A second account can check it with one tap.
