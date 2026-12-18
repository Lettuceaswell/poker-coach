# Branch: The one thing today

# next

## I-257 · The one thing today · reached independently by 2 people
**One Threat For Today** (next)
Pitch: After a rough night the first card on Home names exactly one threat for today (a spot type that will test him) and one countermeasure, and the day ends with a count of how many times he met it and got it right.
The moment: Levi taps "rough night" on Home. One card, no scroll: "Today's threat: a four-caller turn bet when you hold no pair. Your countermeasure: fold, unless you hold a pair or stronger." Tonight at the end of his Today set it reads "Met it 3 times. Handled it 3 times. +6.4 BB." and he feels the loss turn into a job he finished.
Grows from: the "Why you're losing" top-leak card (the costliest leak in BB) and the NEXT TIME / BUT IF rule on the Today reveal; the threat is the top leak, the countermeasure is its stored rule line (ROADMAP C: top-leak mistake rate and leak-closed count)
Borrowed from: Airline threat-and-error management crew brief (one named threat, one countermeasure, said before departure)
First slice: One Home card built from the top leak's existing rule text; at set end, count today's ledger rows of that leak type and their graded results.

## I-273 · The one thing today · reached independently by 2 people
**One Note, Then Swings** (next)
Pitch: The morning-after Home shows one sentence about last night's costliest decision type, then a five-spot batting practice on exactly that type, and the page is visibly turned when it ends.
The moment: Levi opens the app with "Table -12.0 BB" still in his head. The screen holds one line ("Big flop bets with one pair, 3 players: the call cost you 1.6 BB each time") and one yellow button, "Swings, 3 minutes". Five spots later the line gets a stamp, "Page turned: 4 of 5 right", and the screen clears to the normal road.
Grows from: the end-of-hand "Mistake: flop call -1.6 BB avg" line, the ledger cost per decision and the Today set-end card layout (ROADMAP F: Frictionless face, first-minute clarity)
Borrowed from: baseball manager's day-after routine: one clubhouse note, then batting practice, then the game is over
First slice: On open after a session with a graded mistake, replace Home's top card with the single costliest decision type from the ledger and a 5-spot Today set of that type; stamp on 4 of 5 right.

## I-274 · The one thing today · reached independently by 2 people
**The Range Bag** (next)
Pitch: Last night's in-app decision cost, split by street and decision type, sets how many reps of each type tonight's warm-up contains.
The moment: Before sitting down, Levi opens Warm-up and sees five bars like clubs in a bag: "Flop calls 9 reps, turn bets 4, river calls 3, preflop 1, sizing 0". Each right answer in a rep shrinks that bar's cost number in BB; a wrong one does not. When the bags empties he sees the biggest bar fell from 2.1 BB to 1.4 BB.
Grows from: Warm-up (pre-session) screen, the ledger cost per decision (js/ledger.js) and the leak tracker priced in BB (ROADMAP C: Climb, steering him up the stages)
Borrowed from: Arccos / Shot Scope strokes-gained practice plans: range time is allotted in proportion to strokes lost by shot type in the last round
First slice: Group the last 7 days of ledger cost by street and action, round to a rep count out of 15, and fill Warm-up with spots in those proportions, showing the bars.

## I-287 · The one thing today
**Cal's Morning Text** (next)
Pitch: The morning after a losing night, the rival who beat him, Cal or Bea, sends a one-line trash-talk text that names the exact habit he got caught on.
The moment: Home opens with Cal's face: "You called me down with nothing again, that's 4 times. Love it." Levi laughs, hates it, and plays his practice set folding the no-pair spots. Next morning Cal's text reads "Fine. You folded. Somebody taught you." and it's the best line he reads all week.
Grows from: rival cards (Cal STATION "Never bluff him"), shape.js "you play like the station" numbers and the Table Road passed-rival moment (ROADMAP F: reward and the return pull)
Borrowed from: the fantasy-football group chat's specific, wrong-footed-by-next-week smack
First slice: Three templated lines per rival keyed to the top leak count and last-session change; line flips when the count drops. No AI; fixed strings and existing numbers.

# stretch

## I-250 · The one thing today
**Table Readiness, Weighted By The Pool** (stretch)
Pitch: A morning number, built overnight, of how many BB he'd give up per 100 decisions at a ClubWPT table tonight, with the spot types under it listed Oura-style by how much each one costs him times how often it comes up there.
The moment: Levi opens the app with his coffee and sees "Table readiness 68". Under it: "River call vs a quiet bettor · comes up about 1 pot in 9 · Pay attention", then "Multiway c-bet · Good", then "Thin value · Optimal". He taps the Pay attention row and gets three spots. Two are right, and the row turns to Good only after the set is graded, and the number moves to 71.
Grows from: the approved rating per spot type (I-029) and ledger.js per-leak tallies [chances, mistakes, BB], weighted by how often each leak type comes up at the 8-max pool table. That frequency is a one-off re-tally of the existing 80,000-hand bot simulation (tools/solve9/line-freq.js, seed 7) by club-post-leaks bookOf, the same sim that already ranks the solve lines in line-freq-v2.json. Nothing new is measured about him. A row changes only on graded first-sight answers, and the weighting points practice at the spot that costs him most at the real table. (ROADMAP C: expected BB lost per 100 decisions at his table, the C.3 transfer number)
Borrowed from: Oura readiness, a 0-100 score ready at wake-up with each contributor (HRV balance, recovery index, sleep balance) on its own bar marked Optimal / Good / Pay attention.
First slice: compute the number on open from the ledger's per-leak price times the stats.byLeak shares already in data/checkup-spots.json (a stand-in for the sim tally), and show it with three contributor rows on Home's first open of the day.

## I-260 · The one thing today
**Probable Cause Chain** (stretch)
Pitch: For his single costliest in-app mistake he walks a four-link chain (setup, what he saw, what he did, what it cost), then names the probable cause, and the overnight solve checks the name.
The moment: Morning, Levi opens last night's worst spot (a -25.5 BB river call). Four taps in AAR order: "What was supposed to happen? What happened? Why? What next?" The "why" is a pick from four plain cause words. When the overnight answer arrives, a stamp reads "Cause confirmed: you thought the price was fine; it was short 24 points." The surprise is bigger when he was wrong about why, so he reads it.
Grows from: the why tag and the diagnostic questions behind the leaks, plus the per-decision ledger's cost and coach text (ROADMAP A: share of why-tags the engine agrees with)
Borrowed from: NTSB probable-cause chains and the Army After Action Review's four questions
First slice: Run the four steps on one mistake from the ledger; compare his cause pick to the existing why tag for that spot and show matched or not.

## I-264 · The one thing today
**Threat Pips** (stretch)
Pitch: Through the day a small pip lights each time the table deals the named threat, and it turns gold only if he handled it better than last time.
The moment: Levi plays a six-hand session after the brief. A hollow pip appears when a four-caller no-pair spot arrives; he folds and it fills gold with "+2.4 BB, better than your last". At end of day: "Threat met 4 times: 3 better than before." It is earned only by a better decision, never by arriving.
Grows from: the table's end-of-hand "Mistake: flop call -1.6 BB avg" line and the per-decision ledger cost field (ROADMAP C: top-leak mistake rate in the same session)
Borrowed from: Airline threat-and-error management (threats are tracked through the flight, not only briefed) and the sports-psych cue word idea
First slice: Tag ledger rows that match the day's threat; draw a pip on the hand-end card and fill it gold only when cost beats his last result in that spot.

## I-276 · The one thing today · reached independently by 2 people
**Swing Thought for Tonight** (stretch)
Pitch: Before sitting down he picks one rule from his own Ladder rules as tonight's swing thought, drills three spots on it, and next morning sees how that rule did in the app.
The moment: At 7 pm he taps "Fold no pair to big flop bets" and plays three spots on it, then goes off to ClubWPT. Next morning the rule's card shows its truth rate in his in-app decisions, "12 of 14 right, up from 9 of 14", and a one-tap "kept it / forgot / never came up" is saved beside it.
Grows from: "Next time DO ... BUT IF" rules on the reveal card, "I-100 rule truth rates" approved item, Warm-up (ROADMAP C: Climb)
Borrowed from: golf swing thoughts and the Arccos pre-round plan: one cue per round, reviewed after it
First slice: A rule picker on the Warm-up screen, 3 drill spots for it, and a morning card that shows that rule's last-7-day right count from the ledger.

## I-277 · The one thing today
**Miss Pattern** (stretch)
Pitch: After each batting set, a dispersion picture shows which way his misses go, such as calls that should be folds, and tightens over weeks.
The moment: Levi finishes 20 reps and sees a dot cloud: 11 of his 13 misses lie on the "called, should fold" side, a few on "folded, should call". Two weeks later the cloud is narrower and the centre has moved toward zero.
Grows from: ledger action chosen versus best action with cost, and shape numbers (js/shape.js, "you play like the station") (ROADMAP B: Measure, leak BB/100)
Borrowed from: golf launch-monitor and Arccos miss dispersion ("your miss is a right fade")
First slice: Plot last 30 graded decisions on one axis (too loose to too tight) sized by BB cost, shown at the set end.

## I-278 · The one thing today
**The Posted Lineup** (stretch)
Pitch: The last screen of the morning posts tomorrow's three spots as a lineup card, one slot held for a fresh overnight solve.
The moment: He sees "Tomorrow: 1. Flop call, 3 players. 2. Turn double-barrel. Pinch hitter: arrives tonight", with the BB his current misses cost in each. Tomorrow the pinch hitter slot is filled with a spot the PC solved overnight, marked "solved while you slept".
Grows from: Today (edge-served daily set), tools/solve9 overnight outputs, ClubWPT flop library (ROADMAP F: Face, reward and return)
Borrowed from: baseball lineup card posted the night before, with a bench slot for the pinch hitter
First slice: Show the next day's set family names and costs at set end; reserve one slot filled from the newest overnight solve file.

## I-310 · The one thing today
**Cal Hands You The Problem** (stretch)
Pitch: The morning after, the rival who plays like his leak texts him one spot to carry all day, and at the evening warm-up that rival is sitting in the seat when the spot comes back blank.
The moment: Home opens on Cal's face: "Here's the river I'd call you down on. Bet it or don't. Carry it." Levi looks for fifteen seconds over coffee: station on the button, four-way, top pair on a paired river. At 8 pm the warm-up deals it with no cards showing and Cal in the seat. He bets the right size. Next morning Cal's text reads "Fine. You carried it. I paid." and the rival card's "Never bluff him" line has a small "carried ×1" beside it.
Grows from: the rival cards (Cal STATION "Never bluff him"), shape.js "you play like the station" numbers picking which rival texts, I-287's fixed-string texts keyed to the top leak count, and I-291's carry-to-warm-up slot. The spot is drawn from the ledger family that rival's type costs him most; the text changes only on a right evening answer, so the line he likes reading is earned by the decision. Fixed strings, no AI. (ROADMAP F: next-morning return rate, counted only on mornings whose carried spot is answered right)
Borrowed from: I-287 + I-291
First slice: Cal and Bea only; three templated morning lines and two next-morning lines each (carried / dropped), the breakfast spot from the costliest family vs that type, answered first in the evening warm-up with the rival's face in the villain seat.

# leap

## I-238 · The one thing today
**Ladder reroutes after a bad night** (leap)
Pitch: The Ladder moves the next lesson to the one that fixes last night's most costly leak, and the old order waits behind it.
The moment: The lesson path itself changes in response to his real results, so his plan follows the damage.
Grows from: leaks
Borrowed from: own
First slice: When a session's top leak has a lesson on the Ladder, move that lesson to the front of the next-up slot.
