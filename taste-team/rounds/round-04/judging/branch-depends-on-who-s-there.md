# Branch: Depends on who's there

# next

## I-337 · Depends on who's there
**The Bots Kept Their Word** (next)
Pitch: After a session at the simulated table, one line shows that the bots played exactly the pool model he was graded against, seat by seat, so a "vs this table" grade is never graded against one table while he played another.
The moment: He finishes 40 hands at the loose table and the end screen says: "Cal called flop bets 71 times in 100 (model: 70). Bea raised 18 (model: 19). You were graded against the table you played." A Pio owner who has always wondered whether a trainer's bots match its grader gets his answer in one glance.
Grows from: the "vs this table (our model)" line on the table, the bots built from 51+ ClubWPT profile cards, and the "Table -12.0 BB" session tally (ROADMAP A: gap between the bots' play and the graded model, shown per session)
Borrowed from: Into the Breach. An enemy always attacks exactly the tile it telegraphed, so the player can trust the rules even when he loses.
First slice: Count each bot's flop-call and raise frequencies during the session, set them beside the model's numbers on the end-of-hand-set screen, and flag any seat that drifted more than 5 points.

## I-376 · Depends on who's there
**Win If Right, Cost If Wrong** (next)
Pitch: Every "vs this table" answer shows two prices side by side: what it earns if the table is what the app thinks, and what it costs if the table is tighter than that.
The moment: Marcus, who owned PioSolver for six years, sees "Raise: +3.1 BB if they call like we think. −0.4 BB if they don't." on a four-way flop, and next hand "Bet: +1.2 if right, −2.8 if wrong." He folds the second exploit back to the Balanced line in his head and finally understands why some exploits are free and some are a bet on the pool.
Grows from: E013 sturdy vs fragile (35% of Ladder spots hinge on how lightly the pool calls) and the existing pool-wrong runs behind it, plus the "DEPENDS ON THE TABLE" box on the Ladder reveal; the downside number is the regret of the exploit under the tighter pool setting already computed (ROADMAP A: answers he can trust, the fragile 35%; COMPARISON: "vs this table" answer)
Borrowed from: own
First slice: On the 40 marked "depends on the table" Ladder spots, add one line under the answer with the two BB numbers from the E013 runs (as-modelled pool vs the tightest tested pool); no new solves.

## I-383 · Depends on who's there
**Plain Flag, Plain Fallback** (next)
Pitch: When a reveal rests on "depends on the table", the answer line is replaced by a short card that says "don't lean on this, go by the read" and shows the one table habit to go by.
The moment: He folds a pair on the Ladder reveal and sees DEPENDS ON THE TABLE. Where the single "Best call" bar was, a grey card says "The engine won't pick for you here. Go by your read: Cal calls everything, so raise." He sees both answers, Balanced and vs this table, side by side and unmixed, and learns the pick is his.
Grows from: the "DEPENDS ON THE TABLE / Watch for:" chip on the Ladder reveal and the OUR READ pills on spots (ROADMAP A: answers he can trust)
Borrowed from: GPS RAIM annunciation: the receiver doesn't show a position it can't trust, it shows "fall back to other instruments" and points at them.
First slice: On rungs already tagged depends-on-table, swap the single answer bar for the two-answer card plus the read line; no grade change.

# stretch

## I-338 · Depends on who's there
**Numbered Seats Of Doubt** (stretch)
Pitch: On the reveal of a multiway "vs this table" answer, each opponent's seat gets a small number for how soon a wrong read on that player would flip the answer: 1 flips it first, 3 hardly matters.
The moment: In a four-way flop pot, Levi's call is graded right. The reveal shows a "1" on the station in the cutoff, a "2" on the button maniac and a "3" on the nit. Tapping 1 reads: "If this player folds more than 4 in 10 to a bet, fold." He learns whose habits his money rides on, which no two-player solver can tell him.
Grows from: the OUR READ chips ("UTG+1 maniac 3 in 10"), the 3-player river solve, the trust gate and E013 sturdy-vs-fragile. Today the fragility is one mark for the whole spot, not split by seat (ROADMAP D: multiway answers with per-seat sensitivity, 0 to all fragile multiway Ladder spots)
Borrowed from: Into the Breach. Each enemy carries a small number for the order it will attack in, so you can see which threat comes first before you sort out the rest.
First slice: For the 40 "depends on the table" Ladder spots that are multiway, rerun the answer with each seat's model moved one notch. Rank the seats by how far each move shifts it, and show the numbers on the reveal only, after he acts.

## I-362 · Depends on who's there
**The Number Worth Knowing** (stretch)
Pitch: A reverse index lists each pool habit (river call rate, flop fold rate) with how many of his spots hinge on it, so he knows what to go and measure.
The moment: Before a session he opens the "pool sheet" and sees "Cal calls the river 64% (51 cards, plus or minus 9). 22 of your 114 Ladder spots flip below 52%." One line says "watch this at the real table afterwards", with no entry of hands, just a number to check in his head or a profile card. He sits down with one job.
Grows from: E013 sturdy-vs-fragile results (research/optimal/experiments/e013-model-risk) and the five pool archetypes with sourced bands in research/micro-pool-2026-12-09.md (ROADMAP A: pool model sourced; COMPARISON row "Pool model")
Borrowed from: Morningstar fact sheets and 538 intervals: every input shown with its sample size and range, and what the output depends on.
First slice: For three habits, count the fragile spots that flip on each one from existing E013 output and show a three-row sheet with n and interval.

## I-371 · Depends on who's there
**Two Halves Of The Pool** (stretch)
Pitch: A "sturdy" stamp only stays if a second pool model, built from the other half of the 51 real ClubWPT profile cards, gives the same answer.
The moment: A reg looks at a sturdy Ladder spot and sees "Held under both halves of the pool: built from 25 cards and again from 26." On a fragile spot he sees "Flips with the other half: depends on how lightly these players call." He now knows which answers a different sample of the same players would have broken.
Grows from: E013 sturdy vs fragile spots (research/optimal/experiments/e013-model-risk), the 51+ profile cards behind the bots, and the "Depends on the table" marks on 40 Ladder spots (ROADMAP A: the share of sturdy stamps that survive a split-half check; COMPARISON row "Pool model")
Borrowed from: split-half reliability, the standard test in psychometrics and any replication study; own use for solver answers.
First slice: Split the profile cards at random twice, rebuild the pool model each time, and rerun E013 on 20 of the sturdy Ladder spots.

## I-387 · Depends on who's there
**Tonight's Outages** (stretch)
Pitch: Before he sits down, Home lists the spot families where the engine has no trusted answer against tonight's likely lineup, with one plain rule to use instead.
The moment: On Home above CHASE CAL: "Outages tonight: river bluff-catching vs Bea. Use: fold when she checks back a draw." He reads it over coffee, not at the table. After the session the app reports whether the rule would have held.
Grows from: Home's rival road (Cal STATION, Bea MANIAC) and the roster of 40 named regulars (ROADMAP A: answers he can trust)
Borrowed from: RAIM prediction: pilots check before flight which satellites will be too few for a fix at their destination and plan around the outage.
First slice: Cross the trust-gate's untrusted families with the two bot types on today's road card; print one card on Home.

## I-392 · Depends on who's there
**The Answer Rides On Seat One** (stretch)
Pitch: On a multiway "vs this table" reveal, the seat whose habit flips the answer first also shows whether that habit is measured or only believed, so he sees what his money really rides on.
The moment: Levi folds the turn in a four-way pot and is graded right. The cutoff station wears a "1", and under it, in small grey type: "This fold rides on him calling 4 in 10 to a bet. Source: citation needed." The button maniac wears a "2" with a green "measured, ClubWPT profile cards, n = 160,000 sim hands". He realises the grade he just earned is only as solid as the shakiest number on seat 1.
Grows from: the OUR READ chips, the per-seat sensitivity rerun of the 40 multiway "depends on the table" Ladder spots, and data/pool-check.json with tools/score/v8/claims.md (C1 to C8, "folk wisdom, unquantified") (ROADMAP A: pool habits shown with a source or "citation needed") · COMPARISON "vs this table answer", "Pool model"
Borrowed from: I-338 × I-349, CROSS (numbered seats of doubt + the table model's citations)
First slice: For the 40 multiway Ladder spots, find the seat ranked 1 and look up the claim its moved habit maps to in claims.md; show "measured" or "citation needed" under the 1 on the reveal only, after he acts.

# leap

## I-358 · Depends on who's there
**Five Seats, One Hand** (leap)
Pitch: The answer to any spot is drawn as five tiny identical panels, one per table type from tight to loose, side by side.
The moment: He opens a spot and sees five small panels, each one word (bet, bet, bet, check, check) and a face for the table type. The two that disagree tell him in half a second that this one depends. No bar, no axis, no sentence; the row is the whole explanation.
Grows from: The pool model's five archetypes and the vs-this-table answer, plus the 24 pool versions behind E013 (ROADMAP E: ceiling; COMPARISON row "Pool model")
Borrowed from: Tufte's small multiples and sparklines: the same tiny graphic repeated, so comparison needs no legend.
First slice: For Ladder spots with E013 data, render one row of five word-sized answers under the reveal.

## I-366 · Depends on who's there
**Wizard Against The Pool** (leap)
Pitch: He pastes a solver's strategy for a spot and the app prices it against the loose pool, in BB per 100.
The moment: A reg pastes the GTO Wizard frequencies for a 3-bet pot. The app runs it as hero against the 40-regular pool model overnight and reports in the morning: "Balanced here earns +2.1 BB/100 at ClubWPT. The vs-this-table line earns +9.4. The gap is how light the pool calls." He now has a number for what his $200 does not know, in his own spot.
Grows from: the node-lock Lab and the best-response engine (Lab screen, paired sim) and the Balanced vs vs-this-table separation (ROADMAP D: solver depth; COMPARISON rows "Node-locking", "vs this table answer")
Borrowed from: closing-line-value backtests, where a bettor's historical picks are re-priced at the closing line; here an outside strategy is re-priced against the pool.
First slice: Accept a strategy as a frequency table for one flop spot, run the existing best-response comparison, and print the BB gap.
