# Branch: The coach steps back

# next

## I-137 · The coach steps back
**Three chips, three exits** (next)
Pitch: On a top pair against four callers the spot screen carries three coach chips, and each stage takes one off and hands that job to him.
The moment: Stage 1: he sees "LOOK AT: a strong hand (top pair, good kicker)", "4 callers: small bet, one will call" and "To call you need 29%" already written. Moving into Stage 2 the hand-name chip is a blank box he fills (rung 1's seven classes), then the callers-and-size chip goes and he types how many callers pay. At Stage 3 the last chip, the odds line, is gone: he sets his own price before the bar draws, and the bar is only the check. Each exit says what replaced it: "That chip was you saying it. Now you say it."
Grows from: the "LOOK AT" and "To call you need 29%" chips on the Today spot screen and the seven hand classes of rung 1 "Know what you have" (ROADMAP C: his stage-to-stage climb rate)
Borrowed from: Driver's-ed dual-control car: support lifted one pedal at a time, never all at once
First slice: One spot family, "top pair, 4 callers": hand-name chip becomes blank at Stage 2, and the reveal shows the original chip beside his typed answer.

## I-139 · The coach steps back · reached independently by 2 people
**Look away?** (next)
Pitch: Before a support is taken away the coach asks "ready for me to look away?", and he can say "not yet" and get it back at no cost.
The moment: He has named the hand right six times running. The reveal ends with a small card: "I've been naming your hand for you. Want to try it without me? [Try it] [Not yet]". Tapping Not yet brings the chip back and nothing is marked down; two weeks later it asks again. Tapping Try it, the next spot shows a gray box where the chip was, and the screen says in one line what is on him now.
Grows from: the per-decision "assisted" flag in js/ledger.js and the Hint button on Today/Ladder spots (ROADMAP C: stage-to-stage climb)
Borrowed from: Driver's-ed instructor saying "your car" aloud when handing over the controls, so the handover is spoken and agreed
First slice: One prompt after the sixth right hand-name in the family, storing his choice; no change to any grade.

## I-140 · The coach steps back
**The rope that isn't clipped** (next)
Pitch: At Stage 2 the coach stays silent unless he is about to lose more than 2 BB, then it catches him, and the number of catches is how the app knows he's ready for Stage 3.
The moment: He is playing a four-caller top-pair hand, finger over Call on a big river bet. The screen holds for a heartbeat: "Caught. This call costs about 5 BB." He chooses again. At set end a plain count: "Caught 4 times this week, down from 9." It never alters a grade; it is a count of times the coach had to step in. At 0 catches over 30 hands the family is cleared for solo.
Grows from: the "After I act" toggle and the swipe-up-to-fold on the table, plus the per-option BB values the Coach reveal already holds (ROADMAP C: hands-to-Stage-3 pace)
Borrowed from: Climbing mock lead: you trail the rope without clipping it, so the belayer still catches the fall, and the falls you take tell the coach how ready you are
First slice: One trap condition (cost over 2 BB on this family) shows the catch card before the action is locked; count stored per week.

## I-145 · The coach steps back
**Multiway sizing reminder** (next)
Pitch: When three or more opponents see the flop, a one-line sizing reminder appears before the bet decision.
The moment: The player holds top pair with four players in and sees "many callers: size for value" before tapping a bet.
Grows from: Solver grading of each decision
Borrowed from: Chess.com (move hints)
First slice: One static hint at the flop decision node whenever the pot has 3+ players.

## I-159 · The coach steps back
**Wear Two Of Four** (next)
Pitch: At Stage 3 the help pills on a top-pair multiway spot (OUR READ, LOOK AT your hand, To call you need X%, the caller count) become charms with limited slots: he picks which two to wear before the hand, and the ones he leaves off are what he's trusting himself to read.
The moment: Today, Stage 3, a slot tray appears above a top-pair four-way spot: four charms, two notches. Levi drags "OUR READ" and "To call you need" in and leaves "LOOK AT: You have top pair" off, because he names his hand without help now. After the reveal a quiet line says "Without the compass: 9 of 10 right in this spot", and the empty notch feels like a medal.
Grows from: The "LOOK AT You have no pair (jack high)" and "To call you need 29%" pills and the "OUR READ" row on Today spots (04-today-item1-spot) (ROADMAP C: right rate on 4-way spots with aids off)
Borrowed from: Hollow Knight: the Wayward Compass charm that puts "you are here" on Cornifer's map but costs a notch, so wearing it means giving up something else.
First slice: On Today items in the top-pair 3+ caller family for Stage 3 profiles, hide all pills behind a 2-slot picker and log which pills were worn with each decision; show the "without X: n right" line.

## I-175 · The coach steps back
**The Kicker Is Hidden** (next)
Pitch: At Stage 1 every one-pair hand is just "top pair" and the kicker stays face-down; the kicker only appears at Stage 2 when it starts to decide who is ahead.
The moment: At Stage 1 his K-Q and K-9 both read "Top pair" and both get the same answer, so he stops trying to out-think a pair he can't read yet. Months later a message arrives at Stage 2: "Kickers now matter", and the lower card finally lights up with a number: "of the hands that call you here, 1 in 3 beat a K-9." The thing he once ignored is now the thing the app has trained him to look for.
Grows from: the hand strength name on the table ("Second pair" in the BB badge) and Ladder rung 1 "Know what you have" (ROADMAP C: Ladder stage 1 hand-naming rung)
Borrowed from: Anki minimum information principle: one fact per card, so the kicker is a separate card that does not exist until its turn.
First slice: In the Stage 1 coach text for one-pair multiway hands, never name the kicker; at Stage 2 add one line "your kicker is a K-9, it loses to K-J, K-Q, K-A".

## I-208 · The coach steps back
**The Rope Clips When You Drift** (next)
Pitch: The Stage 2 coach only catches him on the spot family where his last few days of play have drifted toward a calling station, and says that is why it caught him.
The moment: Practice table, top pair, four callers, big river bet, finger on Call. The screen holds: "Caught. You've been calling like Cal this week. This call costs about 4 BB." He folds. Three sessions later his fast line has come back down, the rope on that family comes off without any message, and the first time he folds that river without being caught he notices the silence.
Grows from: the "After I act" toggle on the in-app table, the per-option BB values the Coach reveal holds, and the call share on counted top-pair 3+ player chances (rec.br.chosen against rec.br.pick). A catch never changes a grade or a stored record. It is counted on its own. App table only, never during a real ClubWPT hand. (ROADMAP C: hands-to-Stage-3 pace)
Borrowed from: I-140 + I-168
First slice: Arm the catch card (cost over 2 BB) only on the top-pair multiway family, and only while his 3-day call-share average is more than 10 points above the right rate. Store catches per week.

# stretch

## I-138 · The coach steps back
**The solo endorsement** (stretch)
Pitch: His first solo on top pair, four callers is a hand with no chips, no reads, no hint and no reveal until the pot ends, and passing it writes a dated entry in a logbook.
The moment: After he has named, sized and priced it himself in three sessions, the app offers the solo: "Your solo. I'll be in the car park." The table is bare. He bets a third of the pot, gets two calls, checks the turn, folds to a big river bet. At the end a log line appears: "Solo, top pair, 4 callers, 17 Dec, matched the answer on all 3 streets, -0.4 BB vs best." Beside it, a stamp that says what the coach now stops doing for good.
Grows from: the Ladder's "6-of-8 checkpoint" and test-outs, and the weekly check-up's no-hint spots (ROADMAP B: Table Rating confidence)
Borrowed from: FAA student pilot's first supervised solo: the instructor signs a dated logbook endorsement for the specific conditions before getting out of the plane
First slice: A single hand dealt on request from the stored spot bank, flagged "solo", graded only at the end, entry saved in a list on Progress.

## I-142 · The coach steps back
**Wheels back on for a new caller** (stretch)
Pitch: Support is kept per spot and per caller count, so fading at 3 callers does not remove it at 4, and the coach comes back one chip for each new complication.
The moment: He soloed the 2-caller top pair weeks ago. Today the table deals four callers and the chip that named the hand reappears, small and gray, with "New caller. One chip back, only for the first hand." He plays it, the chip fades again, and the family card now reads "2 callers solo, 3 callers solo, 4 callers with coach".
Grows from: the spot-type families in Progress and the "Familiar / Proficient / Mastered" and the Four-Caller Line idea of spot families (ROADMAP C: stages as steering)
Borrowed from: Climbing progression top-rope to lead: you move to a harder route and go back on the rope for one climb, then lead the next one
First slice: A support-state table keyed by (family, callers) read by the Today spot screen to decide which chips to draw.

## I-160 · The coach steps back
**Shortcut To The Turn** (stretch)
Pitch: Once his record shows he makes the flop bet with top pair into four callers reliably, a door opens and those hands at the table start on the turn, where his Stage 3 decisions actually live.
The moment: Levi sits at the loose table, gets A-Q on Q-7-3 with four callers, and instead of the flop the screen shows a small door sliding open: "Flop: you bet 7 BB (your usual, 33 of 36 right)", and he lands on the turn facing Cal's check and Bea's lead. He never has to walk the corridor he already cleared; every minute at the table is spent at the boss. A tap on the door walks him back through the flop any time he wants.
Grows from: The ClubWPT table's flop decision (03-table-flop-facing-bet), the ledger's per-decision right/wrong, and the approved "rating per spot type" (4-way flops) (ROADMAP F: graded turn/river decisions per session minute)
Borrowed from: Dark Souls: the one-way shortcut door that, once kicked open, means you never again walk the cleared corridor back to the boss.
First slice: For profiles where the 4-way flop spot rating clears a bar, auto-play the hero's majority flop action (logged as "shortcut, not graded") in that family and start at the turn; a toggle in Settings turns it off.

# leap

## I-144 · The coach steps back
**Silent flight** (leap)
Pitch: After the first solo, a whole 30-hand ClubWPT session runs with the coach silent, and only afterwards does a debrief open the few decisions that cost over 1 BB.
The moment: The table shows no grade chips, no reveal, no "BEST". Thirty hands go by, felt blue, bets and folds. At the end the coach speaks once: "You were solo for 30 hands. I'd have stopped you twice, both flop calls with top pair, four callers, one pot." Fewer words than before, and the two hands open like a short film.
Grows from: the After I act toggle, "Table -12.0 BB" end-of-hand summary and the "Before -> now when leaving the table" scorecard (ROADMAP F: frictionless feel; no grade changes, the grades are stored and shown late)
Borrowed from: FAA student's longer cross-country solo: the instructor is not there at all and reads the log afterward
First slice: A table setting "silent session" that withholds chips and reveals and stores them for the end-of-session debrief.

## I-163 · The coach steps back · reached independently by 2 people
**Verbs Are Items** (leap)
Pitch: The table's buttons become abilities: Stage 1 has only Fold / Call / Check / one Bet, and each stage gives him a new verb (raise sizes, then check-raise, then the thin river bet), with the locked verb drawn as a visible door that shows what it would have earned.
The moment: Stage 1, top pair, four callers, Levi has two buttons and the hand is simple. Next to them sits a dim padlocked button, "Check-raise", with "+2.4 BB here" on it in grey. Three stages later the padlock cracks on promotion night, and the next time he's in that exact spot the button is lit, and the Hands list quietly marks every old hand where that grey number sat.
Grows from: The size row (Min / 2.5x / 3x / 4x / Pot / All-in) and Raise button on the table, and the six stages with exams in js/exams.js (ROADMAP C: verbs unlocked per stage, and Stage 1 decision time on 4-way spots)
Borrowed from: Metroid: the visible locked door you can see (and here, price) long before you have the item that opens it.
First slice: Behind a Stage 1 table option, hide raise sizes and check-raise for postflop multiway pots; the full grade is still stored against every option, and the hidden option's BB shows on a padlocked button.

## I-180 · The coach steps back
**Top Pair Retires** (leap)
Pitch: At Stage 3 the label "top pair" is retired with a small ceremony, because he now plays the price and the lineup, and the app shows him the hand class was a training wheel.
The moment: Stage 3 begins and the card says "You no longer need 'top pair'. Here is what it was standing in for." The coach shows his hand as a spot in the range ("this hand is 38th of 120 combos that call a bet here"), and the sentence he learned at Stage 1 is still true: it was the first one-word summary of that range. The simple lesson did not get replaced; it got opened.
Grows from: the hand name label under his cards (Second pair, Top pair) and the "Your range from BB" grid in Analysis (ROADMAP E: the Stage 4 move from hand names to ranges)
Borrowed from: own
First slice: One Stage 3 card for one top-pair spot showing where the hand sits in the range, with the Stage 1 sentence quoted above it as "still true".
