## I-248 · While he slept
**Sleep Is The Save** (leap)
Pitch: The night's rating changes show as a preview, and they are only written to his record in the morning, after the PC has checked every decision of the night with a deeper solve, so the morning number is the one he can trust.
The moment: Last night ended "+16 (saves tonight)". At 7 am the rating counts from 1078, stops at 1101, and a line reads "+23: two calls you made in fog were checked overnight and were right." On a bad night it might say "+9: one fold we called right was a small mistake at depth." Either way he knows the number he wakes to has been slept on by the solver.
Grows from: the Today set-end "+16 / 1078 → 1093" moment, the Glicko-2 Table Rating, the trust gate ("not trusted here yet") and the overnight-solve arrivals (tools/solve9); this changes when the record is written, so it is an A/B change, not a face change (ROADMAP A: share of rated decisions graded against a deep answer; B: rating band width)
Borrowed from: Stardew Valley, the game saves only when you go to sleep, and the day's totals are settled on the overnight screen
First slice: Mark each night's rating change "pending"; at 4 am re-grade only the night's decisions whose phone answer was below the trust line with the PC solve, commit, and show the before/after on the first morning open.

## I-256 · Proof it's sticking
**He Becomes The Pool's Field Reporter** (leap)
Pitch: One more morning tap, about a single telegraph and never a hand ("a quiet player raised the river: it was a monster / a bluff / didn't see"), and over months his own reports test the trust gate's river claims against the real ClubWPT pool.
The moment: Night 63, and Levi taps "quiet raise on the river · monster" as he has 21 times before. Home shows "Your table: 19 of 22 quiet river raises were monsters. The engine says 85 of 100. Your nights agree." The river-raise answer that has been withheld behind "not trusted here yet" opens with his name in the source line, and the next spot it grades is a fold he now makes without flinching.
Grows from: trust-gate.js, where a river raise is still withheld because "no claim tests it", and the C3/C4/C7 claims tested only against the bot pool (tools/score/v8/claims.md). It also builds on the approved Three Telegraphs, whose counts give each report its slot. No cards, sizes or results are entered, only one of three words about one event. The reward is the gate opening on answers he can now trust, and it points at the fold. (ROADMAP A: sourced claims passing, the "≥ 6 of 8" done-when)
Borrowed from: eBird, where each birder's per-outing checklist counts are pooled into the range and abundance maps scientists use, turning a hobbyist's routine into a measurement.
First slice: one optional tap row under the night result for the river-raise telegraph only, stored locally, with a running "x of y were monsters" line next to the engine's own number for that claim.

## I-249 · The morning ritual
**Beat The Coach's Forecast** (next)
Pitch: Every morning set opens with the engine's own guess of how many he'll get right, and the reward is beating that guess, not finishing the set.
The moment: 7:05 am, the morning after he dropped two buy-ins on ClubWPT. Levi opens Today and the top line reads "The coach expects 7.4 right out of 12." He ends on 10, the line counts up to "+2.6 over the forecast", and the two spots the forecast gave him less than a 40% chance on get a gold tick. A bad night didn't make the coach any softer on him, and he still beat it.
Grows from: js/rating.js expect(p, spot), the Glicko chance he gets a spot right, summed over the spots Today already serves (data/spot-ratings.json; the rating log already keeps sr per entry). The reward is right minus expected, which is reward prediction error made literal. A longer set raises the forecast with it, so playing more earns nothing, and the gold goes only to right answers on spots he was expected to miss. (ROADMAP C: Today's hit rate held at 70-85% and the Table Rating)
Borrowed from: Lichess puzzle dashboard, where each theme's performance rating is shown against your own rating, so you see how far above or below expectation you played.
First slice: one line above Today item 1 (the sum of expect() over the served spots) and one line on the set-end card (right minus that sum, to one decimal), with no new store.

## I-298 · The way back
**Handrails On Loan** (next)
Pitch: After a rough-night tap, the coach supports he faded past come back for that morning's practice only, stamped "on loan from Stage 2", and never touch the weekly check-up.
The moment: Levi opens Today at Stage 3 and the red danger mark he stopped seeing a month ago glows again on a station raise, with a small tag "Loaned from Stage 2 - just for this set". He doesn't have to ask for it. After the set the tag reads "Returned. You did 4 without it." Tomorrow the mark is gone and nobody says he was moved down.
Grows from: the approved "coach that fades" and the Stage 2/3 danger marks on reveal; the check-up's "no hints" rule stays as is. (ROADMAP C: the stage-exam pass rate, since the check-up stays unsupported)
Borrowed from: PT home program after a flare-up: step back exactly one level, never to zero, and write the level down; plus climbing top-rope vs lead, where the climber always knows which rope is on.
First slice: One flag "loan one level" on Today for one morning; the previous stage's mark shows with the loan tag; check-up and exams ignore the flag.

## I-291 · The morning ritual
**The Pocket Problem** (stretch)
Pitch: At breakfast he sees one spot for fifteen seconds, then it disappears, and he answers it from memory in the warm-up before that night's session.
The moment: Levi looks at a 4-way turn with top pair over his coffee, the cards fade, and the screen says only "Carry it." At 8 p.m. the warm-up opens with a blank board and four buttons, and he has to remember the spot to answer. When he gets it right, the reveal adds one word, "Carried", to the normal grade. The reward goes to reading a whole spot well enough to hold it all day, the way a Go player carries a problem to the train.
Grows from: Warm-up ("What table are you sitting at?") and the Quiz 1/3/7/16-day spacing, with the breakfast spot taken from his costliest spot family in the ledger (ROADMAP C: right answers on spots answered hours after one look)
Borrowed from: Go tsumego before breakfast, read in the head without placing stones and carried through the day unsolved
First slice: One breakfast spot, a 15-second look, then the answer as the first item of that evening's warm-up, graded as usual, with a small "Carried" stamp when it's right.

## I-242 · While he slept
**The Shipping Bin Count** (next)
Pitch: Every right decision he made in last night's practice goes into a bin, and the next morning the bin is counted out loud by kind of decision, each priced in BB against his next-best option, before one total lands.
The moment: He opens the app with coffee. The screen reads "Shipped last night" and ticks up one row at a time: "Good folds ×9 · +31.4 BB", "Value bets ×3 · +6.2 BB", "Calls that were right ×4 · +5.0 BB", then a fourth row slides in late, "Arrived overnight ×2 · +3.8 BB", the decisions the solver only graded while he slept. The total stops at +46.4 BB and he can see that most of his night's value came from folding.
Grows from: the reveal's "+8.3 BB vs calling" figure (EV gap to the next-best action) already stored per decision in the ledger, grouped by action, plus the approved late grades from Mail From the Solver dropping into the same bin; the number is already computed, only the counting is moved to the morning (ROADMAP F: next-morning return rate; C: share of BB earned by folds in loose multiway pots)
Borrowed from: Stardew Valley, the overnight shipping screen that pays nothing at drop-off and counts the bin by category (Farming, Foraging, Fishing, Mining, Other) before the total
First slice: A morning card with three rows (folds, bets, calls) and a total, built from yesterday's ledger, counted up with the existing earned-beat sound.

## I-287 · The one thing today
**Cal's Morning Text** (next)
Pitch: The morning after a losing night, the rival who beat him, Cal or Bea, sends a one-line trash-talk text that names the exact habit he got caught on.
The moment: Home opens with Cal's face: "You called me down with nothing again, that's 4 times. Love it." Levi laughs, hates it, and plays his practice set folding the no-pair spots. Next morning Cal's text reads "Fine. You folded. Somebody taught you." and it's the best line he reads all week.
Grows from: rival cards (Cal STATION "Never bluff him"), shape.js "you play like the station" numbers and the Table Road passed-rival moment (ROADMAP F: reward and the return pull)
Borrowed from: the fantasy-football group chat's specific, wrong-footed-by-next-week smack
First slice: Three templated lines per rival keyed to the top leak count and last-session change; line flips when the count drops. No AI; fixed strings and existing numbers.

## I-261 · Proof it's sticking
**Skills That Can Slip** (leap)
Pitch: Every spot family gets a plain level (familiar, proficient, mastered), and a short unit test can knock one down a level overnight, so the morning shows what held.
The moment: Levi opens Home and sees "Fold with no pair vs a flop bet: still proficient. Count your outs: knocked back to familiar (two misses on the test)." The drop shows a price: "-3.1 BB if it stays." He drills it once and the level comes back with a visible step up, a real reward from a real recovery.
Grows from: the Ladder rungs and their 6-of-8 checkpoint, the Quiz 1/3/7/16-day schedule, and the approved per-spot-type rating (ROADMAP C: share of rungs holding after 7 days)
Borrowed from: Khan Academy mastery levels (familiar, proficient, mastered) and unit tests that can lower a level
First slice: Show three level words for the top three leak types, computed from checkpoint passes and last-7-day results; add one four-spot unit test.
