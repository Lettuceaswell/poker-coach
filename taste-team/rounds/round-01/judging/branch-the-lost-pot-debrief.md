# Branch: The lost-pot debrief

# next

## I-003 · The lost-pot debrief
**Hand replay with solver line beside his line** (next)
Pitch: Replay any graded hand with the solver's line drawn next to the line he actually played.
The moment: He sees the one street where his line split from the solver and why it cost chips.
Grows from: Per-decision solver grading.
Borrowed from: Chess.com
First slice: Replay one hand's flop decisions, with the grade and solver line shown per street.

## I-045 · The lost-pot debrief
**Cards Took, You Took** (next)
Pitch: Split the "You lost 8 BB" line into two stacked bars, what the cards took and what his decision took, with a plain stamp when the decision was fine.
The moment: He loses 8 BB with top pair in a five-way pot and his thumb is already moving to "Next hand" angry. For one second a wide grey bar reads "Cards took 6.4" and a thin red sliver reads "Your call took 1.6". If the call was right, the sliver is gone and a green stamp says "Good call. The pot just didn't go your way."
Grows from: End-of-hand block "You lost 8 BB / Mistake: flop call -1.6 BB avg" on the table screen (ROADMAP F: face/feel score, no grade or stored number changes)
Borrowed from: NTSB final report: probable cause is stated separately from the outcome, and some accidents list no pilot-action link at all
First slice: Draw two bars from the two numbers already printed on the end-of-hand block; add the "good call" stamp when the flop grade is not a mistake.

## I-050 · The lost-pot debrief
**Keep This** (next)
Pitch: Next to the "Next time fold" line, the coach names one decision in the same hand that was right and should be kept.
The moment: Right under "You lost 8 BB / Mistake: flop call -1.6" a green line reads "Keep: you raised before the flop (+0.9 BB)." A player who has lost eight times in a row feels the app say something true and kind about his game for the first time, and he can see which one to keep doing.
Grows from: Hand replay with grades and cost, the River: BEST chip, and the leak tracker's per-decision costs (ROADMAP F: feel; reward counts up, never grades)
Borrowed from: US Army AAR: sustains are named alongside improves, so the debrief never reads as all failure
First slice: On the end-of-hand block pick the best-graded decision with a positive BB result and print one sentence in plain words.

# stretch

## I-047 · The lost-pot debrief
**The Chain Of Links** (stretch)
Pitch: After a lost big pot, show the hand as a short chain of linked decisions, each priced in BB, with the first link that made the pot big named as the root.
The moment: He sees four small boxes joined by lines: "Called 3 BB from the blind (-0.2)", "Called 6 BB flop bet, 3 players (-1.6)", "Checked river, BEST (0)". The biggest link glows and says "Root: the flop call. Fix this and the pot stays small." He leaves knowing which single choice to change, not that he was unlucky or bad.
Grows from: js/ledger.js per-decision ledger with cost and coach text (rarely shown as a story) and the hand replay (ROADMAP A: answers he can trust, each link priced in the same BB as the grade)
Borrowed from: NTSB final reports: a timeline of facts, then a probable-cause chain with contributing factors each carrying its own weight
First slice: On the end-of-hand screen, list the hand's graded decisions from the ledger in order, bold the costliest, one plain sentence for the root.

## I-125 · The lost-pot debrief
**Guess The Split** (stretch)
Pitch: After a lost pot, before any bars show, he drags one slider to guess how much of the loss was the cards and how much was his call, then the app reveals the real split and scores his guess.
The moment: Dale-style, a player has just lost 8 BB with 8s on K-8-4 against two others. The screen says only "You lost 8 BB. How much was the cards?" and he slides to 6. The bars slam in at "Cards 6.4 / Your call 1.6" and a small line reads "You were off by 0.4. You blame luck about right." A player who always says "I got sucked out" sees, over weeks, a calibration number that tells him whether he blames the right thing.
Grows from: End-of-hand block "You lost 8 BB / Mistake: flop call -1.6 BB avg" and the Calibration setting in Settings (ROADMAP C: calibration of blame becomes a visible stat that steers what he drills)
Borrowed from: US Army AAR: the "what did we expect" step comes before "what happened", so the gap itself is the lesson; plus the app's own calibration training
First slice: After a lost pot over 5 BB, show a 0-to-loss slider and a Lock button; on lock, reveal the two stored numbers and store the guess error in a new local list, no grade changes.

## I-126 · The lost-pot debrief
**The Rematch Hand** (stretch)
Pitch: After a lost-pot debrief names one thing to change, the very next hand the app deals is a stored spot from the same family so he can make the fix straight away and see it priced.
The moment: He leaves the debrief reading "Next time fold: one decent pair, big flop bet, 3 players". He taps Next hand and gets 7s on Q-7-2 facing a big bet from two players. He folds, and a green line says "Fixed: -1.6 BB avoided". Between the loss and the fix there was no day of waiting.
Grows from: Today's "Fixed it: 2 returns you missed before, now right" and "Practice return, not scored - like a spot you missed", plus the spot-family tags on Drills (ROADMAP C: leaks fixed count on the Stage 1 goal line moves sooner)
Borrowed from: Army AAR "next" step closed by a second training iteration on the same task, not a note in a file
First slice: When a flop-call mistake is graded, make the next hand dealt come from the stored library of that same family and label it "Rematch" in the table corner, scored in the normal ledger.

## I-127 · The lost-pot debrief
**The Family Page** (stretch)
Pitch: Tapping the debrief opens a page for the whole family of spots he just lost ("top pair, five-way, facing a bet") showing every time he has been here, his record, and the split of cards versus call across all of them.
The moment: He taps "Been here before?" after the loss. It reads "9 times. Lost 41 BB. Cards took 12, your calls took 29." Three of the nine rows glow red where he called and one green where he folded. For the first time one bad beat is one dot in a pattern, and the pattern is his.
Grows from: Hands (25 of 187 stored) and Leaks "WHERE IT HAPPENED" hand list with BB, and the spot-family tags Drills use (ROADMAP A: Truth, the split shown at family size not one hand)
Borrowed from: Upswing spot-family lessons: a lesson is about one recurring situation, with many examples, not a single hand
First slice: From the end-of-hand block, filter the stored hands by the same street/pair type/player-count tag, list them with each BB result, and sum the two numbers.

## I-128 · The lost-pot debrief
**Their Side Of The Pot** (stretch)
Pitch: The debrief flips the pot over and shows the winner's decision graded too, so he sees whether the opponent just got there or played it badly and got lucky.
The moment: "BTN wins 18.6 BB, Three Kings." Beneath it a second small card: "BTN bet 6 BB with K-J. Against this table that bet earns +2.1 BB. Fine bet, good result." Or the reverse: "BTN's bet was -0.9 BB. He got lucky. You still should have folded." He learns the cards and the call can be split on both sides of the table.
Grows from: Opponents tab in Analysis, the "OUR READ" line on bettors, and the Table model of loose players (ROADMAP A: Truth, graded against the same vs this table model)
Borrowed from: NTSB final reports: every party's action gets its own finding, not just the pilot's
First slice: On the end-of-hand block, grade the winning opponent's last bet with the model the app already uses for "OUR READ" and print one plain line.

## I-129 · The lost-pot debrief
**Saved Pots** (stretch)
Pitch: A running tally counts the pots he did NOT lose because he made the fix, priced in BB, and the counter appears the moment he folds the hand the debrief taught him to fold.
The moment: A week after the 8-BB loss he folds second pair to a big flop bet. The table shows "Saved Pot +1.6 BB" and the week total ticks to "11 saves, +17.6 BB". The loss that once hurt is now the origin of a number that only goes up, so the best ten seconds from Today's "Fixed it" also happen at the table.
Grows from: Today set-end "Fixed it: 2 returns ... (+7.2 BB)" line and the Stage 1 goal "Leaks fixed 0 of 7" on the rating card (ROADMAP B: the BB saved counts toward the rating's leaks-fixed number)
Borrowed from: Khan Academy mastery levels: the level reflects what he can do now, so the saves counter only counts spots in the leak family he lost before
First slice: Count a correct fold or check in a hand whose family matches a past graded mistake, show it as a chip after the hand, and keep a weekly sum on Progress.

## I-130 · The lost-pot debrief
**Cool-Down Debrief Room** (stretch)
Pitch: After a session in which he lost a big pot, a short guided room replays the one lost pot as the four AAR questions in order (what you expected, what happened, why, what to change) and ends with a single-line promise he can tap.
The moment: He closes the table after a -12 BB session and the app does not go straight to Home. A quiet screen asks "What did you expect this hand to do?" with three buttons, then shows the result, the two numbers, and one fix. He taps "I will fold this" and the Home rating card shows that line on top until he proves it. The room takes under a minute and he leaves calm and with a plan.
Grows from: "Table -12.0 BB" on the table seat card, Orbit review in Settings, and the Review tool's "costliest first" list (ROADMAP C: one named change per session steers the Ladder)
Borrowed from: US Army After Action Review: four questions in fixed order, sustains beside improves, one task to train next; Khan Academy mastery: the promise drops if a later test is missed
First slice: When the session's table total is below -10 BB, open a 4-screen room on exit using the costliest hand from Review, store the chosen fix as a pinned line on Home.

# leap

## I-009 · The lost-pot debrief
**Spoken reasons after each decision** (leap)
Pitch: After each graded decision, the app says one short spoken reason for the grade in table terms.
The moment: He hears "too big for the pot, you give away the price" while his hands are still on the phone.
Grows from: Graded decisions, plain poker words.
Borrowed from: own
First slice: Speak the grade reason for one decision type, with a mute toggle on Home.

## I-052 · The lost-pot debrief
**Run It Back Twenty** (leap)
Pitch: After a lost pot, one tap re-deals the same flop decision against twenty new runouts so he sees what that call actually averages.
The moment: He taps Run it back. Twenty small boards flip past, he "called" each time, and the total settles: "Won 7, lost 13, average -1.6 BB. Same as the app said." The 8 BB he lost becomes one sample out of twenty, and for the first time he feels that one result is not the decision.
Grows from: The "-1.6 BB avg" wording on the end-of-hand block, the live phone solver, and "EV per action" on the coach reveal (ROADMAP A: Truth, the avg shown as a lived average)
Borrowed from: GTO Wizard trainer: each decision shows EV loss in bb per action, so he sees a number rather than pass/fail; own twist: make the number sampled
First slice: Sample 20 runouts from the real board and the table's range model, count outcomes for the call, show won/lost/average on the end-of-hand screen as a flip-card animation.
