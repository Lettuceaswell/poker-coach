# Branch: The lost-pot debrief

# next

## I-165 · The lost-pot debrief
**The Decision That Mattered** (next)
Pitch: After a multiway hand, the one decision with the biggest gap between his best and worst choice gets a gold mark, whether he got it right or not.
The moment: Levi finishes a five-way pot with AJ on a J-7-3 board and opens the replay. The flop c-bet sits there plain, but the turn, where Cal raised him, carries a small gold mark: "This is where the hand was decided: 19 BB between your best and worst choice." He got the flop right and the gold one wrong, and now he knows which one he should have slowed down for.
Grows from: rec.br.opts on every graded ClubWPT decision (js/club-post.js enrich keeps each option's bb, lo and hi). The size of a decision is max bb minus min bb, already stored, never shown. Stage 1: one gold mark per hand. Stage 2: the 3-4 gold decisions of the whole session, which in top-pair four-caller pots are mostly the turn facing a raise, not the flop. Stage 3: the gold decisions he got right are counted apart, as "big ones held". (ROADMAP C: share of his top-pair multiway losses that come from gold-marked decisions)
Borrowed from: chess.com Game Review key moments: the turning points are picked from the swing size alone, not from whether you blundered.
First slice: In Hand review, mark the decision in each hand with the largest max(opts.bb) - min(opts.bb), and list the last 20 ClubWPT hands' gold decisions with right or wrong.

## I-181 · The lost-pot debrief · reached independently by 2 people
**Freeze Before The Call** (next)
Pitch: After a five-way pot goes wrong, one button puts the table back at the exact second before his costly call, with the same cards and the same four callers, and lets him act again.
The moment: Levi sees "Cards took 2 BB, your call took 6 BB" on the end-of-hand screen, taps "Back to the flop", and the felt snaps back: pot 19.5, K-8-4 on board, four faces still in, his thumb over Call. He folds; the second bar on the end screen shrinks from 6 to 0 with a short tick, and the cards bar does not move, so he sees which part was never his to fix.
Grows from: Table end-of-hand "You lost 8 BB / Mistake: flop call -1.6 BB avg" lines and the replay/Hands list (js ledger decision record). (ROADMAP F: the fixed-it moment count; also C Climb)
Borrowed from: Flight simulator freeze-and-reposition: instructor stops the sim one second before the error and the student flies that second again.
First slice: One button on the end-of-hand screen for hands where his decision bar is over 1 BB; it re-opens that single decision from the stored hand; the re-answer is graded with the same engine and written as a "second try" stamp, never changing the first record.

## I-182 · The lost-pot debrief
**Near-Miss Debrief** (next)
Pitch: The cards-versus-decision bars also appear on pots he won when the decision was bad, so "you won, but the call cost you 3 BB" shows up as often as the loss does.
The moment: Dale-style: Cal's station hand hits a lucky river and Levi drags a 24 BB pot with top pair he should have folded to the turn raise. The screen says "Cards gave you 9 BB. Your call took 3 BB." He has never been told a win can be wrong, and the number is the first thing that explains why the same play loses next time.
Grows from: The end-of-hand result line ("BTN wins 18.6 BB / You lost 8 BB") and the per-decision cost field in the ledger. (ROADMAP A: trust in the grade; F: frequency of the moment)
Borrowed from: NTSB / aviation incident reporting: incidents with no accident are written up with the same chain as crashes.
First slice: When a won hand contains a decision with cost over 1 BB, show the same two bars with the cards bar as a gift in green and the decision bar as a loss in red.

# stretch

## I-183 · The lost-pot debrief
**Rewind As Far As You Are** (stretch)
Pitch: How far the freeze goes back depends on his stage: Stage 1 returns to the bad call, Stage 2 to the bet that built the pot, Stage 3 to the preflop call that let four players in.
The moment: At Stage 3 Levi taps the freeze after a lost five-way pot and the table rewinds to preflop, where he called with K-9 off from the cutoff, and the app asks only "what do you do here?" The first bar to appear is "this call made the pot four-way and cost 1.4 BB before the flop", so he learns the mistake started two streets earlier than where it hurt.
Grows from: Ladder stages (js stages/exams), the Caller Line and Chain approvals, and Why-you're-losing leak types. (ROADMAP C: stage steering; E: depth)
Borrowed from: Flight-sim instructors who reposition to the decision that set up the error, not to the error itself.
First slice: Two depths only: the bad decision and the earlier decision with the largest cost; choose which by stage.

## I-184 · The lost-pot debrief
**The Blame Gauge** (stretch)
Pitch: Each debrief he first slides how much of the loss he blames on the cards, then the bars reveal the truth, and a running number tracks how much he over-blames luck.
The moment: Levi drags the slider to "70% cards, 30% me" after the Kings beat his pair. The bars show 25% cards, 75% call, and a small line on Home that week reads "You blame the cards 2.8 times more than the numbers do", which tightens to 1.4 over three weeks.
Grows from: The orbit review's 90% calibration questions and the approved "Cards took / your call took" bars. (ROADMAP B: calibration hit rate; F: feel)
Borrowed from: US Army AAR: participants state what happened and why before the facilitator reveals, so the gap becomes the lesson.
First slice: One slider before the bars on lost pots over 5 BB, stored in the ledger, and a single weekly average shown on the Analysis Stats tab.

## I-185 · The lost-pot debrief
**The Walk-Away Line** (stretch)
Pitch: At the flop he can pre-set one line, "I get out if it is raised", and the debrief shows the exact street where he broke his own line.
The moment: Levi taps "out if raised" while holding top pair, four callers in. On the turn the maniac raises, he calls anyway, loses 9 BB, and the end screen says "You said you were out if raised. He raised. You stayed in: that took 6 BB." It is his own words, not a solver's.
Grows from: The Next-time rule line under the reveal ("Next time fold: one decent pair facing a big flop bet") and the raise sheet. (ROADMAP C: Climb; F: face)
Borrowed from: Army AAR: compares what was supposed to happen with what happened.
First slice: One optional chip beside Check/Bet on flop decisions in multiway pots; shown only at Stage 2, then fades at Stage 3.

# leap

## I-187 · The lost-pot debrief
**The Right Seat** (leap)
Pitch: At Stage 3 he sits in the instructor seat and watches an old hand of his own from Stage 1, pressing freeze where he would have stopped it.
The moment: Levi watches a replay of his own five-way call from three weeks ago, four callers, same pair, his old thumb hovering. He presses freeze one street too late; the app shows the real first costly link and says "You would have caught it on the turn, not the flop." He is now grading himself, and the Stage 3 identity stops being "the student."
Grows from: Hands list/replay and the Hand review screen, plus the rating moments after a set. (ROADMAP E: Ceiling; F: feel)
Borrowed from: Flight instruction: the debrief is run by the student after enough hours, with the instructor asking only where they would have stopped.
First slice: One stored old hand with a costly decision, a single freeze button, and a graded "within one street" result.
