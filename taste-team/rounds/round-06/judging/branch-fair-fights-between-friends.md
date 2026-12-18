# Branch: Fair fights between friends

# next

## I-515 · Fair fights between friends · reached independently by 2 people
**Ties Inside the Band** (next)
Pitch: On the friends board, friends whose rating bands overlap share one step, so nobody "leads" by noise.
The moment: Levi opens the friends board after a Thursday session at 1262 ±70. Dana is 1248 ±90. They don't stand one above the other: their two faces share a step labelled "too close to call", and a thin line says "about 40 more right answers settles it". Two steps up, Mike's face sits alone at 1410 ±60 because that gap is real.
Grows from: js/rating.js `band(p)` (2 × RD) and `provisional(p)` (RD > 110), which already turn into "1240 ±80" on Home. Ranks become groups where bands overlap, and a friend with RD > 110 shows "?" and stands beside the board, not on it. Table and Balanced are two separate boards, never one. (ROADMAP B: Table Rating shown with its band, now also between people)
Borrowed from: Lichess, the "?" after a provisional rating while the deviation is high.
First slice: A static board for Levi and one test account: group by overlapping 2×RD intervals, "?" for RD > 110, Table track only.

# stretch

## I-502 · Fair fights between friends
**Weekly friend league** (stretch)
Pitch: Run a weekly table where friends are ranked by how many BB they gained from graded decisions, reset every Monday.
The moment: On Sunday night Levi sees he is third in the league and two good sessions would move him up. Each week starts even again, so a late starter can still win.
Grows from: Friends with competitive progress tracking (ROADMAP F: frictionless)
Borrowed from: own
First slice: A server-side weekly sum of BB gained per account, shown as a short ranked list under Friends with a Monday reset.

## I-504 · Fair fights between friends
**Challenge a friend to the daily set** (stretch)
Pitch: Let a player send a friend the same daily set and see both scores once each has finished.
The moment: Levi sends his mate the set with a line of text, and the next morning both scores appear on the same card. Hidden until both have finished, so neither can copy the other's answers.
Grows from: Friends with competitive progress tracking (ROADMAP F: frictionless)
Borrowed from: own
First slice: A server record that stores the daily set id and each player's score, with a result card shown once both entries exist.

## I-512 · Fair fights between friends
**The Versus Screen** (stretch)
Pitch: When you start the weekly check-up, a two-second screen shows your face beside a friend who already took this week's same check-up, and their score stays hidden until you finish.
The moment: He taps "Weekly check-up", the screen splits: his face left in teal, his friend Maya's face right, both with their stage and title, a "VS" between them, then it slides into spot 1. Twenty spots later the right side flips over: "You 14 right, Maya 12 right, same 20 spots", and nobody's rating moved because of the other.
Grows from: the Weekly check-up card ("20 spots, no hints, the same test idea every week") and the five rivals' face cards on Table Road (ROADMAP B: the check-up becomes a fair, same-spots comparison between friends)
Borrowed from: Clash Royale's battle loading screen: both names, levels and clan badges face to face before play, and friendly battles that move no trophies.
First slice: Friends who took the same week's check-up see each other's right-count after finishing; the versus screen shows only friends who opted in to show this.

## I-518 · Fair fights between friends
**Same Spot, Both of You** (stretch)
Pitch: A crosstable between two friends built only from spots both of you met for the first time, so the score compares identical problems.
The moment: On Dana's friend card, under her face: "Spots you both met fresh: 41. You 29 right, Dana 24. Last 10: 7–4." Levi taps it and sees the six spots where they split, hardest first. On a 1490-rated river spot Dana called and he didn't, and she was right. He opens that one first.
Grows from: Every `pc-rating-v1` log row already stores `id` (the spot), `ok`, `track`, `kind`, `sr` (the spot's fixed rating from data/spot-ratings.json, the same file for everyone), and rows exist only for first-sight, unassisted, trusted decisions (`rateDecision` enforces that). Intersecting two friends' logs by `id` within one track gives a head-to-head on identical, difficulty-matched spots, with no extra session. This differs from "Settle It": nobody plays a set together. The score builds up from normal play, and Table and Balanced keep separate crosstables. (ROADMAP B: rating made comparable between people, spot by spot)
Borrowed from: Lichess crosstable: the total score against one opponent plus the last-10 run.
First slice: Each friend's account shares only `[id, track, ok, sr]` for first-sight rows. One card shows the count, both totals and the split spots.

## I-542 · Fair fights between friends
**Spot Crowns** (stretch)
Pitch: Every spot family has a crown, held in your friend group, for the lowest BB lost per decision over a minimum number of hands.
The moment: Priya opens Home and sees "Dan holds Four-Caller Top Pair: 0.21 BB per decision, 63 hands. You: 0.34, 41 hands, 22 more hands to qualify." There is no push alert and no countdown: the crown is only ever shown when she chooses to look. She tries the family for ten minutes because she can see the gap and the hands needed to qualify.
Grows from: Spot families and spot-type ratings (I-029 Your rating, spot type by spot type) and the decision ledger (ROADMAP B: per-spot-type numbers; F: a reason to reopen)
Borrowed from: Strava segment KOM/QOM, where a named stretch has a crown, a minimum effort and a visible gap to it; Strava "Local Legend", which counts attendance, is the part I left out because showing up does not count here
First slice: One crown for one spot family in a group of two, with a minimum of 30 graded decisions and the gap shown on the spot-rating screen.

## I-557 · Fair fights between friends
**The Sunday Banzuke** (stretch)
Pitch: Once a week, after the check-up window closes, the app publishes one fixed ranking sheet of you and your friends, with names in calligraphy that shrinks down the ranks, Table on the East side and Balanced on the West, and it never changes until next Sunday.
The moment: Sunday 9 pm, the sheet unrolls on Kim's phone. Her name has moved up two lines, and the brush letters are visibly bigger than last week. Under her name sits the one decision she made right that a stronger friend got wrong. Three years on, the group calls Sunday night "sheet night". Nobody checks ranks midweek, because there's nothing to check.
Grows from: The weekly held-out check-up ("20 spots, no hints · the same test idea every week") and the two ratings in js/rating.js. A name moves only on the check-up result and the Table Rating with its ± band, both earned by decisions. East = vs this table and West = Balanced: two columns, never one merged order. A friend who skipped the week keeps last week's line, marked "rested". No drop, no nag (ROADMAP B: one frozen weekly comparison computed from the ledger; F: return visits anchored to a fixed day, not a streak).
Borrowed from: Sumo banzuke: published on a fixed day and frozen through the tournament, rank shown by the size of the calligraphy down to the "magnifying-glass" bottom division, East and West sides.
First slice: A static Sunday sheet for 2 to 6 accounts on Levi's server, East column only, names sized by rank, frozen until the next Sunday, with each person's check-up BB lost per decision under their name.

## I-558 · Fair fights between friends · reached independently by 2 people
**Stones On The Board** (stretch)
Pitch: A stronger and a weaker friend play an even match by each answering spots pitched at their own level, and before it starts the screen lays one stone per gap in skill on the weaker player's side, like a Go handicap game.
The moment: Levi (Stage 3) and his brother Ty (Stage 1) open a Saturday match, and Ty sees four black stones click onto his side of the board. That's the gap, stated honestly. Twenty spots later Ty wins, because he beat his expected score by more than Levi beat his. He screenshots the four stones next to "Ty won, even game". Three years on, "how many stones do you give him?" is how the family talks about each other's poker.
Grows from: The spot ratings in Glicko-2, which already know each player's expected score on any spot, and Today's 70–85% edge picking (tools/edge-test.js). Each friend gets a set at their own edge, and the winner is whoever beats their own expectation by more, in BB lost per decision. Stones = rating gap ÷ a fixed step, shown and never hidden. Table and Balanced matches are separate. A match never moves either rating; only the decisions inside it count, as they always do (ROADMAP B: fair cross-rank comparison from existing spot ratings; F: friend play that rewards only better decisions).
Borrowed from: Go club handicap stones: one stone per rank of difference, placed on fixed star points, so the game is even and the win is real for either player.
First slice: An async 10-spot match between two accounts, each set picked by the existing edge picker. The result card shows the stones, each player's "right vs expected", and the winner.

## I-566 · Fair fights between friends
**Stones On The Leaks** (stretch)
Pitch: Handicap stones don't sit in a pile. Each one sits on one of the weaker player's open leaks, and it comes off the board for good on the day he closes that leak. The family's stone count becomes a shared progress chart that only better decisions can move.
The moment: In March Ty gets four stones, labelled river calls, pot odds, c-bet too often and min-raise. By June there are two. He didn't play more matches. He closed two leaks, and those stones lifted off his side with a click on the morning each one closed. On the match screen he sees "March 4 stones · June 2 stones". Levi realises the stones measure the distance between them, and Ty is the one shortening it.
Grows from: the Glicko-2 spot ratings and the edge picker in tools/edge-test.js. Stones are placed on the star points of the weaker player's open leaks (the existing leak list and its 31-of-35 closing rule). A stone lifts only when its leak closes, so no match result can move one. Matches still never move either rating. Table and Balanced matches keep separate stones. (ROADMAP B: a cross-player gap built from closed leaks; F: friend play that rewards only better decisions)
Borrowed from: I-558
First slice: On the async 10-spot match card, label each stone with the name of one of the weaker player's open leaks, and keep a dated per-pair log of the stone count so the result card can say "4 stones in March, 2 now".

# leap

## I-506 · Fair fights between friends
**Rival ladder matched by rating** (leap)
Pitch: Automatically pair each player with one nearby-rated rival whose score you can see, and run a head-to-head ladder between the two of you.
The moment: Levi wakes to a rival who sits two points above him, and the whole week is about beating that one face on the screen. The rival is chosen by the server, so he never has to find or pick someone.
Grows from: Friends with competitive progress tracking, with painted avatars from HOUSE-3 (ROADMAP F: frictionless)
Borrowed from: own
First slice: A server job that pairs each account with the closest-rated other account once a week and shows the pair's running score on the Friends screen.
