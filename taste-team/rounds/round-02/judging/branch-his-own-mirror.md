# Branch: His own mirror

# next

## I-166 · His own mirror
**Players Behind You, Sorted** (next)
Pitch: His top-pair multiway score is split by how many players are still to act behind him and sorted against his overall score, weakest cut first.
The moment: Stage 2. Levi taps his 4-way flop rating and sees four rows, worst first: "3 still to act behind you: 1080 (you overall 1260)", "2 behind: 1190", "1 behind: 1300", "last to act: 1410". He had always counted callers. Nobody had told him that what hurts him is the callers who haven't acted yet.
Grows from: rec.behind (js/club-post.js enrich, rules v3: players still to act behind him) and rec.hclass on every counted chance, inside the approved "rating per spot type". Stage 1 shows one sentence only: "With players still to act behind you, top pair bets less." Stage 2 shows the sorted rows. Stage 3 crosses them with rec.raised ("bet, then raised with 2 behind"). (ROADMAP B: spot-type ratings, the behind cut)
Borrowed from: Lichess puzzle dashboard: a performance rating per theme, sorted by the gap to your overall rating so the weakest theme is listed first.
First slice: A table on Progress with right % and BB lost for counted top-pair 3+ player chances, split by rec.behind 0/1/2/3+ and sorted by the gap to his overall right %.

## I-167 · His own mirror
**What They Showed Down** (next)
Pitch: Every hand the callers turned over against his top pair in 4-way-plus pots is pinned in one wall, so he sees what loose players really arrive with.
The moment: Levi is sure he lost to "always the flush". The wall says otherwise: of 31 showdowns against his top pair four-way, 11 were two pair or better made on the flop, 7 were a worse ace, 6 were draws that got there, and 7 were plain junk he beat. He stops blaming the river and starts respecting the flop check-call.
Grows from: history.js endHand stores cur.shown (name, position, cards) for every caller who showed, beside rec.hclass and rec.players for the hand. Stage 1: the wall of cards in plain classes. Stage 2: each slice set beside what the engine expected (rec.br.posterior, the type mix it believed for those seats). Stage 3: the wall split by the type the engine believed, so "the station showed a worse ace 9 of 14 times" is in his own data. (ROADMAP A: hands shown vs the pool model's expected mix at 4-way)
Borrowed from: own
First slice: A Hands-list filter "top pair, 4+ players, went to showdown" that lays out the shown cards grouped by the 7-word class (handclass.js strengthOf).

# stretch

## I-168 · His own mirror
**Drifting Toward Cal** (stretch)
Pitch: Two decaying averages of how often he just calls with top pair in multiway pots, one slow and one fast, drawn against the right rate, show when he is drifting into a calling station.
The moment: Thursday before a session, the warm-up shows two lines. The slow one, six weeks: he calls top pair four-way 38% of the time, the right rate on his spots is 35%. The fast one, this week, says 57%, and Cal's tiny face sits at the top of the chart. He has been tired and passive, and the drift shows before the leak tracker has enough hands to price it.
Grows from: rec.br.chosen and rec.br.pick on every counted chance with a timestamp, plus the one-button bits already packed into each leakstate seq code (encode(right, pol): which of fold, call or bet would have been right). Stage 1: the right rate only ("on your spots, top pair four-way bets about half the time"). Stage 2: the two averages. Stage 3: the gap is split by pool type of the bettor. (ROADMAP C: days from drift starting to a leak being priced)
Borrowed from: Strava Fitness & Freshness: one log, a 42-day and a 7-day decaying average, with the gap shown as its own line.
First slice: On the Leaks screen, two EWMA lines (half-life 21 days and 3 days) of his call share on counted top-pair 3+ player chances, with a flat line for the call share of the picks on the same chances.

## I-206 · His own mirror
**Which Word Are You Ignoring** (stretch)
Pitch: His drift mirror is split by status word, so he can see which word he has stopped listening to this week, for example betting "Standoff" spots as if they were "Alive".
The moment: Thursday warm-up, two short rows. "Alive: you bet 71%, right is 74%. Fine." "Standoff: you bet 48% this week, slow line 22%, right is 18%." Cal's tiny face sits at the end of the Standoff row. Levi doesn't need a leak report. He knows which word to watch for tonight, and Alive still means what it meant on day one.
Grows from: rec.br.chosen and rec.br.pick on every counted chance, with a timestamp, plus the status word from the frozen EV thresholds stored on each one-pair 3+ way decision. Stage 1 shows one row per word it knows (Alive, Dead), Stage 2 adds the Standoff row, Stage 3 adds Fight. Before-session warm-up only. (ROADMAP C: days from drift starting to a leak being priced)
Borrowed from: I-168 + I-200
First slice: On the warm-up, one line per Stage 1 status word with a 3-day half-life average of how often he took that word's action, next to the right rate on the same chances.

# leap

## I-156 · His own mirror
**Multiway ladder** (leap)
Pitch: Rivals compete on a separate ladder for multiway top pair play, apart from the overall rating.
The moment: The player sees they rank third in multiway play while ranking first in their stage.
Grows from: Rivals, chess-style rating
Borrowed from: Strava (segment leaderboards)
First slice: A single multiway leaderboard built from the existing rating history.

## I-188 · His own mirror
**The Spot Tax** (leap)
Pitch: Each kind of spot carries a "tax" the average Stage 3 player pays, and the loss is shown as "you paid 3.4 against a tax of 1.1".
The moment: After a five-way loss Levi sees a third bar: "This spot costs the average player 1.1 BB. You lost 3.4." He realises some losses are the price of a spot, so he stops being angry at spots and learns which ones he overpays.
Grows from: Spot ratings (difficulty from miss rates) and the Table Rating bands; the end-of-hand bars. (ROADMAP B: Measure; A: Truth)
Borrowed from: NTSB: contributing factors are weighed separately from the probable cause.
First slice: Compute tax from the spot's average cost in the ledger across all stored decisions of that family; show it only when 30 or more hands exist.
