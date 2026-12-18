# Branch: Proof it's sticking

# next

## I-243 · Proof it's sticking
**The Leak Wakes At Rest** (next)
Pitch: A leak he closed last night does not count as closed on his road until he answers one unhinted spot from it the next morning, after sleep.
The moment: Last night "You call flop and turn bets with no pair and no draw" hit 31 of 35 and the leak-closed moment played. This morning the leak card sits grey with "Closed. Wakes after one cold answer." He is dealt jack-high facing half pot with three players, no Hint button, folds, and the card lights gold with "Held overnight: 127.6 BB per 100 you no longer pay."
Grows from: the leak-closed moment and the "Closes at 31 of your latest 35 right" line on Why you're losing, with the morning spot drawn from the weekly check-up's no-hint format; the closed status and its BB stay exactly as graded, the morning only adds a "held" stamp (ROADMAP C: leaks that stay closed after a night, measured by the next-morning cold answer)
Borrowed from: Elden Ring, a Great Rune is won at a boss but stays dormant until you activate it with a Rune Arc at a Site of Grace
First slice: After any leak-closed moment, the next app open the following calendar day deals one unhinted spot from that leak; right adds a "Held overnight" stamp to the leak card.

## I-254 · Proof it's sticking
**First Twenty, Last Twenty** (next)
Pitch: For each leak, the app shows his very first 20 decisions it ever stored as a row of squares above his latest 20, so the morning after a bad night he can see whether his play there is worse than it was or only the cards.
The moment: He wakes up sure he's getting worse. Leaks shows two rows for "River calls": the first 20 from October, 7 green, and the last 20, 16 green. On "Multiway c-bet" the two rows look the same, with no flourish, and the one button under that pair says "Three spots here."
Grows from: pc-club-post-v1 already stores seq.f, the first 20 right/wrong codes per leak id (and per habit), frozen forever, next to seq.l, the last 100 (club-post.js lines 122-157). No screen reads seq.f as a picture. Green comes only from decisions. A pair that hasn't moved points Today at the leak where he hasn't improved. (ROADMAP C: leak accuracy then and now, as seen)
Borrowed from: Spotify Wrapped's "your first play vs now", where a year of logs gives back where you started next to where you are.
First slice: two rows of 20 squares per open leak on the Leaks screen, read straight from seq.f and the tail of seq.l.

## I-262 · Proof it's sticking
**Missed Tuesday, Right Today** (next)
Pitch: Whenever a spot repeats one he missed before, the reveal wears a gold seam that says when he missed it and what the fix is worth.
The moment: Levi answers a river-facing-a-bet spot correctly. The Right card gets a thin gold line: "You missed this kind on Tuesday (-2.1 BB). Right today: +7.2 BB swing." It lasts two seconds, once per fix, and tells him a specific old mistake died.
Grows from: the set-end line "Fixed it: 2 returns you missed before, now right (+7.2 BB)" and the Today reveal's Right +8.3 BB card (ROADMAP C: fixed-miss count per week)
Borrowed from: Khan Academy mastery (the explicit mark when a previously missed skill is now correct), plus own
First slice: On reveal, look up the same spot family in the miss history and show the seam when the earlier answer was wrong.

## I-307 · Proof it's sticking
**Slips Priced Against The Forecast** (next)
Pitch: A spot family's level (familiar, proficient, mastered) only slips when he does worse than the coach expected on those spots, and only climbs back when he beats that expectation, so hard spots never cost him a level just for being hard.
The moment: The morning after a losing night Levi half expects the app to pile on. Home reads "Count your outs: held at proficient. You missed two, but they were 1450-rated spots and the coach expected you to miss them." One row down: "Fold with no pair vs a flop bet: slipped to familiar, 1.8 below forecast on easy spots, -3.1 BB if it stays." He knows the drop is real because the easy ones fell, and he drills exactly that.
Grows from: I-261's three level words on the Ladder rungs and the Quiz 1/3/7/16-day schedule, with I-249's expect(p, spot) from js/rating.js and data/spot-ratings.json as the judge of a unit test: a four-spot test moves a level only by right-minus-expected, both numbers already stored per ledger entry (sr). No new measure, a fairer trigger. (ROADMAP C: share of rungs holding after 7 days)
Borrowed from: I-261 + I-249
First slice: three level words for the top three leak types; each morning's four-spot unit test computes right minus sum of expect(); below -1.0 drops one level, above +1.0 restores one, anything between says "held" with both numbers shown.

# stretch

## I-311 · Proof it's sticking
**Cold Themes** (stretch)
Pitch: Every spot type gets two performance ratings, one from answers given within a day of drilling it and one from answers given a week or more after, and the morning list is ranked by how far the cold one has fallen behind.
The moment: The morning after a losing night Levi opens Leaks expecting to feel bad. The top row reads "River calls vs a quiet bettor · warm 1480 · cold 1290", and the row under it, "Multiway c-bet · warm 1410 · cold 1405", carries a small "holds" tick. He sees straight away that one lesson stayed and one only works while it's fresh, and the one button under the top row deals three river calls.
Grows from: pc-rating-v1's log keeps t, kind, ok and sr (spot rating) for every graded first-sight decision, and pc-club-post-sched-v1 keeps the last drill day per item and leak. Split the log by days since that leak was last drilled (under 1 day is warm, 7 or more is cold) and run the same Glicko performance on each half. That is the approved rating per spot type (I-029), cut by time. The event is a theme's cold rating catching its warm one. The reward is a "holds" tick that only cold right answers can earn, and it sends practice to the theme with the biggest gap. (ROADMAP C: cold-to-warm rating gap per spot type, the transfer number)
Borrowed from: Lichess puzzle dashboard, where each theme's performance rating sits next to your own rating and the list sorts weakest first.
First slice: on Leaks, per open leak, two win rates (warm and cold) from the rating log and the drill store's last-drilled day, sorted by gap, with the tick shown only when the cold side has 15+ answers.

## I-312 · Proof it's sticking
**His Own Half-Life** (stretch)
Pitch: From the gaps between his own answers, the app fits how many days each leak's lesson lasts in his head, and the morning list shows which leaks are past their half-life.
The moment: 7:10 am, the day after a bad night. Home reads: "Thin value lasts you about 19 days. Last touched 6 days ago." Under it: "Big river folds last you about 5 days. It's been 9." He taps that row, gets four spots and three are right. A week later that row reads "lasts you about 8 days", the first time the app has shown him a lesson getting harder to forget.
Grows from: every graded decision already carries its time (stored hands' t, the rating log's t) and its leak id (rec.postLeak), and the drill store keeps the last day each leak was practised. For each answer, the gap since that leak's last answer plus right/wrong is the input to a per-leak half-life fit, with spot difficulty taken out by expect(). The event is the half-life getting longer, which only right answers after long gaps can do, so the reward points at keeping the decision, not at playing often. The fit stays hidden until noise.js has enough answers. (ROADMAP C: days a closed leak holds, per leak type)
Borrowed from: Duolingo's half-life regression (Settles and Meeder, ACL 2016): a half-life fitted per word from the gaps between practice and whether the learner got it right, used to pick what is due.
First slice: a node script over a backup JSON that fits one half-life per leak from (gap, right) pairs, written into a Leaks row line "lasts you about N days", with no scheduling change yet.

## I-313 · Proof it's sticking
**The Meter Meets The Table** (stretch)
Pitch: Each Concepts card's memory meter, which today is only a curve guessed from his flashcard history, gets checked against his real decisions in the spots that card's rule covers, and the card is stamped "Proven at the table" or quietly marked down.
The moment: He opens Concepts after a losing night. "Price of a call" shows the meter at Strong 92%, and next to it a new line: "At the table: 11 of 18 calls right where this applies." The meter drops to "Fading" in front of him. Two cards down, "Hand strength depends on the action" reads Strong, and under it a gold stamp: "Proven at the table, 23 of 26." He drills the first and leaves the second alone.
Grows from: concepts.js recall() and meter() estimate memory from a power curve over flashcard steps alone (90% on the due day). rules.js already ties Concepts cards, rules and leak lines together by rule id, and club-post.js counts() picks out the graded table decisions per leak. The event is the meter's guess meeting the table's record. The stamp needs 20+ table chances and a Wilson interval that agrees with the meter (noise.js), so recall alone earns nothing and only right table decisions stamp the card. (ROADMAP A: honest numbers, the meter's agreement with the table)
Borrowed from: own
First slice: on three Concepts cards with a clear rule-to-leak link, show "At the table: k of n where this applies" under the meter, from counts(), with no stamp yet.

## I-314 · Proof it's sticking
**Right, And Quicker** (stretch)
Pitch: For each spot type, a Strava-style matched chart of how long his right answers take, so a lesson that has really stuck shows as right answers getting faster, while one he still has to reason out stays slow.
The moment: Levi opens the app the morning after a losing night when he felt rushed on the river. "Flop c-bet: right answers now take 4 s, down from 11 s in October." Next row: "River calls: right, but still 14 s. This one hasn't set yet." Three river spots follow, and when one comes back right in 6 s a small mark lands on that chart.
Grows from: why.js already reads d.ms (time to decide) on every stored decision and uses his quickest third for the "fast" read. Only right answers are plotted, so a fast wrong answer earns nothing, and nothing in it is a clock while he answers (time is read afterwards, never shown during a decision). The event is a spot type's median right-answer time dropping a step. The reward points practice at the right-but-slow families, which are the ones most likely to break at a fast real table. (ROADMAP C: median right-answer time per spot type)
Borrowed from: Strava Matched Runs: every run of the same route is lined up on one chart of pace over months, so you see the fitness staying.
First slice: one row per open leak on Leaks, the median ms of right answers in the first 20 against the latest 20 with timing data, from the stored hands.

## I-316 · Proof it's sticking
**The Re-Sit** (stretch)
Pitch: Sixty and 180 days after he passes a stage exam, the check-up quietly re-deals the exact spots from the week he passed, scores them the way the exam did, and the stage badge gets a "held at 60 days" ring or a short list of what slipped.
The moment: A Sunday check-up two months after "Beat every button". Nothing is announced. At the end the card reads "Re-sit: you beat every button again, 15 of 20 against the best button's 11. Stage 1 held at 60 days." The ring closes around the badge. On Stage 2 the next season the re-sit names two spots that slipped, both multiway c-bets, and those are what Today deals on Monday.
Grows from: exams.js passed() records the week each exam was passed, stampWeek() already scores a week's answers against the best one-button score, and rating-ui.js pickCheckup() already recycles used spot ids once the held-out pool runs out. The re-sit takes the passed week's ids (pc-checkup-v1 weeks[wk].ids) instead of a random recycle. The ring is earned only by beating the frozen marks again on held-out, unhinted spots. The marks never change (exams.js is frozen), and a stage is never taken away, only ringed or not. (ROADMAP B: a passed stage confirmed at 60 and 180 days)
Borrowed from: the FAA flight review (14 CFR 61.56): a pilot's certificate stays, but every 24 months they fly with an instructor again on the same manoeuvres to stay current.
First slice: when pickCheckup runs 60+ days after an exam week, seed half the set from that week's ids, and stamp the re-sit line on the finished card with stampWeek's beat and per100.

# leap

## I-247 · Proof it's sticking · reached independently by 3 people
**The Mimic Plays All Night** (leap)
Pitch: Every night the PC builds a copy of him from how he actually played in the app and runs it for 10,000 hands at the ClubWPT table, so each morning he sees what his own game wins, and what it would win with his one fix.
The moment: Morning after a bad night. "Your copy played 10,000 hands while you slept: −61 BB per 100." Under it, a second copy, the same in every way except it folds the flop calls the leak card told him to fold: "−19 BB per 100." He sees that one habit is worth 42 BB per 100, measured on his own game, and a week later the first number has moved because he did.
Grows from: the shape numbers (js/shape.js, "you play like the station") and the per-decision ledger as the copy's policy, the bots from 51+ ClubWPT profiles as the table, and the overnight PC solve runner (tools/solve9) for the hands; it is a vs-this-table estimate, labelled as one, never mixed into the rating (ROADMAP B: the Am I winning BB per 100 estimate, #9)
Borrowed from: Elden Ring, the Mimic Tear spirit ash, a copy of you in your own gear that fights on its own
First slice: Fit a crude preflop + flop policy from his ledger frequencies, run 10,000 hands overnight against the loose-table bots, and show the two numbers (as is, with one leak closed) on the morning card with their error range.

## I-256 · Proof it's sticking
**He Becomes The Pool's Field Reporter** (leap)
Pitch: One more morning tap, about a single telegraph and never a hand ("a quiet player raised the river: it was a monster / a bluff / didn't see"), and over months his own reports test the trust gate's river claims against the real ClubWPT pool.
The moment: Night 63, and Levi taps "quiet raise on the river · monster" as he has 21 times before. Home shows "Your table: 19 of 22 quiet river raises were monsters. The engine says 85 of 100. Your nights agree." The river-raise answer that has been withheld behind "not trusted here yet" opens with his name in the source line, and the next spot it grades is a fold he now makes without flinching.
Grows from: trust-gate.js, where a river raise is still withheld because "no claim tests it", and the C3/C4/C7 claims tested only against the bot pool (tools/score/v8/claims.md). It also builds on the approved Three Telegraphs, whose counts give each report its slot. No cards, sizes or results are entered, only one of three words about one event. The reward is the gate opening on answers he can now trust, and it points at the fold. (ROADMAP A: sourced claims passing, the "≥ 6 of 8" done-when)
Borrowed from: eBird, where each birder's per-outing checklist counts are pooled into the range and abundance maps scientists use, turning a hobbyist's routine into a measurement.
First slice: one optional tap row under the night result for the river-raise telegraph only, stored locally, with a running "x of y were monsters" line next to the engine's own number for that claim.

## I-261 · Proof it's sticking
**Skills That Can Slip** (leap)
Pitch: Every spot family gets a plain level (familiar, proficient, mastered), and a short unit test can knock one down a level overnight, so the morning shows what held.
The moment: Levi opens Home and sees "Fold with no pair vs a flop bet: still proficient. Count your outs: knocked back to familiar (two misses on the test)." The drop shows a price: "-3.1 BB if it stays." He drills it once and the level comes back with a visible step up, a real reward from a real recovery.
Grows from: the Ladder rungs and their 6-of-8 checkpoint, the Quiz 1/3/7/16-day schedule, and the approved per-spot-type rating (ROADMAP C: share of rungs holding after 7 days)
Borrowed from: Khan Academy mastery levels (familiar, proficient, mastered) and unit tests that can lower a level
First slice: Show three level words for the top three leak types, computed from checkpoint passes and last-7-day results; add one four-spot unit test.
