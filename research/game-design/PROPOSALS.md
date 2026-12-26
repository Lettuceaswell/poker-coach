# Game design proposals for Poker Coach

Delivered from the game design library (`~/Projects/game-design`), which uses Poker Coach as its test case. Every row is **Claude's proposal**: nothing here is decided, built or pitched yet. Levi judges. Rows that become features go through Feature Swipe and `SPEC.md`; rows that become gauges are frozen before anything climbs them.

- **Kind:** FIX (the app works against good evidence), MEASURE FIRST (log it before changing anything), NEW (a feature to pitch).
- **Moves:** the `ROADMAP.md` phase and the number.
- **Source:** the library page holding the evidence and its strength. Paths are under `~/Projects/game-design/`.
- New batches are appended at the bottom with a date. Rows are never renumbered.

## Batch 1 (2026-12-25): fun, measurement, learning, streaks, ratings, luck

Source consult: `consults/2026-12-25-poker-coach.md`.

### The finding behind the batch
The app measures skill (Table Rating), clarity (v13-face, READING) and wanting (v14-pull: want-to-open, opens per day). **Nothing measures whether a session was enjoyed.** Wanting and liking are separate systems; a player can keep returning without enjoying it (strong).

### Measurement (Phase B: the gauges)

| # | Proposal | Kind | Moves | Measure | Source (strength) |
|---|---|---|---|---|---|
| GD-01 | **Three gauges that share no events.** Learning = held-out check-up, exams, first-sight accuracy on spot types unseen for 7+ days. Enjoyment = GD-02 and GD-04. Return = days active per week. | MEASURE FIRST | B: adds an enjoyment row beside rating and pull | The three move independently when one is gamed | `concepts/fun-in-learning-products.md` (medium: Duolingo dropped sessions, then time, as targets because easy content farmed both) |
| GD-02 | **Voluntary continuation:** graded decisions made after the day's one step is done, per session. | MEASURE FIRST | B: first liking signal | Trend per week | library 5.F8 (medium-strong) |
| GD-03 | **Easiness-leak check:** plot session length against first-sight right rate. If long sessions are the easy ones, GD-02 is measuring easiness. | MEASURE FIRST | B: keeps GD-02 honest | Correlation near zero | `concepts/mda-framework.md` Lomas 2013 (strong: easier meant more play and less learning, about 70,000 players) |
| GD-04 | **"This version or the last one?"** One forced choice after a release. No per-session ratings. | NEW | B, F | Share of releases preferred | library 5.F9, 5.F17 (medium) |
| GD-05 | **Monthly two-item check:** "The challenges were at the right level of difficulty for me"; "I felt a sense of mastery" (7-point). | NEW | C: checks the 70–85% band against feeling | Trend | `concepts/eight-kinds-of-fun.md` PXI items (strong as an instrument) |
| GD-06 | **Classify his stopping pattern** from the log: does he tend to stop after a miss, after a win, after a new best? Read session endings only against that baseline. | MEASURE FIRST | B | Stop probability by last result | `concepts/skill-ratings-as-reward.md` (strong: stopping rose 20% after a personal best across 133 million chess games; about 60% of players stop more after losses, 25% after wins) |
| GD-07 | **Log the four cells from day one:** right-won, right-lost, wrong-won, wrong-lost, with what he did next (next decision cost, session length, return gap). | MEASURE FIRST | B: one-player outcome-bias and tilt index | Difference between right-lost and right-won | `concepts/luck-variance-and-feeling.md` (strong for outcome bias in general; the one-player index is our construction) |
| GD-08 | **Novelty curve:** first-seen spot types, concepts and rivals per session, by week. | MEASURE FIRST | C | Flat line = drilling, not discovering | `concepts/eight-kinds-of-fun.md` (medium) |
| GD-09 | **Opened days versus earned days.** Log both. | MEASURE FIRST | B, F | Gap between them | `concepts/streaks-and-habit.md` (no published study compares earned and attendance streaks; this would be new evidence) |
| GD-10 | **Avoidance share:** share of play in unrated modes against distance from his peak rating. | MEASURE FIRST | B | Rising share near a peak = rating pressure | `concepts/skill-ratings-as-reward.md` (medium) |
| GD-11 | **Rating points by source:** share of rating gain, streak days and quest credit earned on already-mastered spots. | MEASURE FIRST | C: farming check from the enjoyment side | Target near zero | `concepts/fun-in-learning-products.md` (medium) |
| GD-12 | **MDA trace sheet for each design change:** the feeling aimed at, the dynamic expected (written before the build), the rule changed, the log number for the dynamic, the measure of the feeling. | NEW (process) | every phase | Predictions that came true | `concepts/mda-framework.md` (the chain's weak link is dynamic to feeling, so both get logged) |

### The rating (Phase B/F)

| # | Proposal | Kind | Moves | Measure | Source (strength) |
|---|---|---|---|---|---|
| GD-13 | **Lead with trend and range, not the point:** "Up 22 in four weeks, somewhere in 1510 to 1590." | FIX | F: rating card | GD-06 stop-after-drop rate | `concepts/skill-ratings-as-reward.md` (medium: feedback on change from own past helps; Glicko-2's author says report rating ± 2 RD; Overwatch 2 reversed hidden lumped updates as "discouraging") |
| GD-14 | **The weekly check-up is the rating of record;** the per-decision number is shown as a working estimate. | NEW | B | Fewer sessions ending right after a tick down | same (medium) |
| GD-15 | **Show peak and current apart,** and do not count a stop after a new peak as a failed session. | NEW | F | Time to return after a peak | same (strong for the stop effect) |
| GD-16 | **The screen after a drop points at the task:** which spot type cost the points and the right play. No wording about what kind of player he is. | FIX if any copy does otherwise | F | Why-open rate after a drop | same (medium: feedback aimed at the self lowered performance in over a third of cases) |
| GD-17 | **Three goal questions each quarter** (master the spots / beat others / avoid my rating dropping). | NEW | B | "Avoid dropping" should not outscore "master" | same (items are our adaptation, unvalidated) |

### Luck and the grade (Phase F: feedback that stays)

| # | Proposal | Kind | Moves | Measure | Source (strength) |
|---|---|---|---|---|---|
| GD-18 | **Say the odds at commit,** before the cards: "You are ahead 70% of the time here." | NEW | F.1 | GD-07 right-lost versus right-won gap shrinks | `concepts/luck-variance-and-feeling.md` (medium: feeling depends on surprise) |
| GD-19 | **The grade gets the big animation and sound; the cards get the small one.** Audit each result screen for which element moves most. | FIX where reversed | F.1 | Screens where the grade leads | same (medium) |
| GD-20 | **Do not show what a fold would have won by default.** If shown, show a spread ("wins 3 in 10"), never the one card. | FIX if shown today | F.1 | Same as GD-18 | same (medium) |
| GD-21 | **Mark a wrong play that won as loudly as a right play that lost.** | FIX if softer today | A, F | Re-miss rate on wrong-won spots | same (medium) |
| GD-22 | **Session summary in two columns:** decisions (BB lost to mistakes) and cards (BB above or below expectation, labelled outside his control). | NEW | F | Session-end mood question, GD-02 | same (weak: no product has published a result) |
| GD-23 | **Never smooth or bend the cards.** For display, show the hand run ten times beside the one that counted. | KEEP + NEW | A | none needed | same (medium: adjusted odds in other games teach wrong frequencies) |
| GD-24 | **Confidence tap on about one decision in ten;** score it (Brier). A second skill number with no card luck in it. | NEW | B, C | Brier score trend | same (medium: calibration training held into a second year in forecasting) |

### Streak and return (Phase F: Home)

| # | Proposal | Kind | Moves | Measure | Source (strength) |
|---|---|---|---|---|---|
| GD-25 | **A count that cannot be lost beside the streak:** "days this week" out of a target, "days this month". | NEW | F.2, v14-pull M1 | Return after a missed day | `concepts/streaks-and-habit.md` (medium: a shown broken streak lowers re-engagement) |
| GD-26 | **Two free automatic skips a week,** not stackable, never sold. | NEW | F.2 | Median gap after a miss | same (medium: 55% next-day return with a weekly reserve versus 37% strict) |
| GD-27 | **After a gap say "new week",** no reset animation, the next step offered as usual. | FIX if a reset shows today | F.2 | Return after a gap | same (medium) |
| GD-28 | **Ask once for a cue:** "After what will you play?" Aim the one daily reminder at it. | NEW | F.2 | Check-in regularity | same (strong for if-then plans in general, d = .65 across 94 tests) |
| GD-29 | **Watch for the streak becoming the aim:** sessions on long-run days that stop at the minimum. | MEASURE FIRST | F.2 | Share of minimum-only sessions | same (weak) |
| GD-30 | **Reward audit:** tag every reward on Home "competence" or "attendance". | MEASURE FIRST | v14-pull ethics guard | Attendance rewards = 0 | library 4.F13 (medium) |

### Climb (Phase C)

| # | Proposal | Kind | Moves | Measure | Source (strength) |
|---|---|---|---|---|---|
| GD-31 | **Fastest-climb audit:** write out what the quickest way to raise the Table Rating makes him do, minute by minute. If it is the dull path, the rating pays for the wrong thing. | MEASURE FIRST | C | Bot that maximises rating per minute: what does it play? | library 7.F1 (medium) |
| GD-32 | **Say the effort out loud once** near hard sets: mixed, spaced spots feel worse and teach more; then show his delayed score. | NEW | C | Hard-set completion | `concepts/fun-in-learning-products.md` (strong: spaced beat blocked .61 to .35 while 78% judged blocked as good or better) |
| GD-33 | **Intrinsic-integration test on every side feature:** with the poker removed, would this quest or rival play the same? If yes, it is decoration. | NEW (process) | C, F | Features passing | same (medium, one research line) |
| GD-34 | **A risk-free unrated speed mode,** kept apart from the rating. | check | C | GD-10 | same; `concepts/skill-ratings-as-reward.md` |
| GD-35 | **Do not credit the 70–85% band with enjoyment yet.** Keep it for learning; test the feeling with GD-05. | MEASURE FIRST | C.1 | GD-05 against right rate | `concepts/mda-framework.md` (strong method: n = 311, balance moved, enjoyment did not) |

### Kinds of fun (the sheet)
Proposed: **primary** Challenge, Discovery, Sensation; **secondary** Fantasy; **tracked apart** Competition; **deliberately not** Expression, relaxation, Fellowship for now. The filled sheet with goals, fail conditions and measures is in the consult, section 4.

### Open, with no evidence found
- Whether trainer rating turns into real-table results. The only check is recording real results, which this project rules out by hand.
- Decision-graded versus outcome-graded feedback has no published test in a game.

## Batch 2 (2026-12-25): branches from the term sheet

Each block is lifted whole from the named library page, where the findings cited (C1, G3 and so on) are held with their sources. Pattern: What / Why / Moves / Measure / Size and Kind / Already there.

### Competition, rivals and social play (from `concepts/competition-rivals-and-social-play.md`)
**Proposal (Claude's, for the owner to decide).** What the files show is already there: five rivals with faces, bios, a type each, "N to pass", hidden rivals above, a defeat line on passing, the chased rival saying his leak, two "past-week Kim" targets, rivals seated at the table by type, a roster link ("Like him at your tables"), approved-but-unbuilt items (rating by spot type with a rival's face, the Undercut Call, the friend Visit Card), and a pending "Chase match" pitch. Leagues are rejected in SPEC; nothing below brings them back. Nothing below changes a grade, rewards anything but a real learning event, uses loss-framed copy, asks for hand entry, or runs during live play.

#### GD-36. Rival recall test
- What: once a month, one cold question before Home loads its rivals: "Who's your rival right now, how does he play, and what beats him?" Three short answers, scored 0 to 3 against the rival's card.
- Why: C10 (a nemesis is one the player remembers; testimony), C16 (a character must be legible and consistent; weak), C3 (rivalry is specific to a pair; strong in sport).
- Moves: F (Face) 2, gauge v14 guard "blind readers must say who the next rival is and why passing them matters"; this is the same guard asked of him, over time.
- Measure: score out of 3 per month; target 3 of 3 by the third ask.
- Size: small. Kind: MEASURE FIRST.
- Already there?: the v14 guard asks blind reviewers once; no repeated ask of the player is in the files I read.

#### GD-37. Rivals remember, with numbers from his own log
- What: each rival card and the session-end beat carry one line built from logged events against that rival's table type, stated as change: "Three weeks ago you paid off my river raises 4 times in 5. This week, 1 in 5." Only real logged decisions; no line if there is no data.
- Why: C10 (memory of specific past encounters, said aloud; testimony), C16 (contingent responsiveness; weak), and `skill-ratings-as-reward.md` R3 (feedback as change from your own past strengthens the effect; strong).
- Moves: F 2 and C (Climb) 3 "prove transfer": the line is a per-type before-and-after.
- Measure: rival-card opens per session before and after; P1 score; his answer to "do the rivals feel like people from your table?" 1 to 7.
- Size: medium. Kind: NEW.
- Already there?: the chased rival "says his leak" above the gold button; a line drawn from head-to-head history is not in the files I read.

#### GD-38. Past-you on the road
- What: a marker for his own number four weeks ago, with his face, on the same road as the rivals; at session end, one line when today's first-sight cost per decision beat that marker on a spot type.
- Why: C14 (own ghost did at least as well as a generic competitor; medium-weak), C18 (appetite for beating others is not a given and falls with age; medium-strong), R3 (velocity feedback; strong).
- Moves: C 1 and F 2.
- Measure: forced choice twice a year ("beat a rival" or "beat my last month"); threshold-pull bands around the past-you marker against bands around a rival.
- Size: small. Kind: NEW.
- Already there?: "week-6 Kim" and "week-7 Kim" are a simulated learner's past weeks, and a "since-last-time beat" is listed in TODO; his own past rating as a road target is not in the files I read.

#### GD-39. Tag where every session starts, and log pull toward a rival
- What: record the first tap of each session (rival element, path step, check-up, other) and the distance to the next rival at session start and end.
- Why: C7 (a rival's score acts as a goal; medium), 4.F5 and 4.F6 (effort rises as a goal nears), R1 (stopping jumps just after a target is passed; strong). Without the tag none of the rival measures can be read.
- Moves: B (Measure), alongside the open log; F gauge v14 "measured opens per day".
- Measure: share of sessions started from a rival; decisions per session by distance band.
- Size: small. Kind: MEASURE FIRST.
- Already there?: an open log shipped (M1 baseline to 2026-12-31); whether it records entry source is unknown.

#### GD-40. Check for looser play close to a rival
- What: compare the share of over-aggressive errors (bluffs and thin calls beyond the answer) when he is within a set band of passing a rival against the same spot types when he is far from one. If it rises, move "N to pass" from the in-session strip to the session-end screen. The grade is untouched either way.
- Why: C5 (rivalry raised risk-taking 17% to 37% and heart rate; medium). A poker trainer rewards judgement, not effort.
- Moves: A (Truth) in spirit, since it protects what the rating means; C 1.
- Measure: the risk-shift row in Measures; wants a few hundred near-rival decisions before reading.
- Size: small to log, small to act. Kind: MEASURE FIRST.
- Already there?: a "chase strip" on rated reveals is listed as next in TODO; no risk comparison is in the files I read.

#### GD-41. Keep the field small, as a written rule
- What: add a design rule: Home shows the next rival and at most one other comparison target; the arena list stays under ten names; no board of generated players.
- Why: C6 (10 opponents beat 100; medium-strong), C9 (players prefer the full list only when it is short; medium-weak), C8 (boards can cap an already-strong player; medium-strong).
- Moves: F 2 (Home = one step).
- Measure: design audit count; no log needed.
- Size: small. Kind: FIX only if a build breaks it; today it is a guard.
- Already there?: yes in effect (five rivals, two Kim targets). The rule is not written in the files I read.

#### GD-42. Rematch on the type that just cost him
- What: when a table hand ends with a counted mistake against a seated rival type, offer one tap: "Rematch Cal: 5 river spots against players who call too much." Passing the set is the learning event; the rival concedes that specific point.
- Why: C2 (players learn to exploit only the mistakes their practice partners make; medium), C10 (the revenge loop was added to turn a loss into a reason to stay; testimony), C3 (repeated meetings build rivalry; strong in sport).
- Moves: C 3 "prove transfer" and C 1.
- Measure: rematch rate; error cost on held-out spots of that type before and after.
- Size: medium. Kind: NEW.
- Already there?: quests such as "fix 2 of yesterday's misses" exist; a rematch tied to a rival's type is not in the files I read. Different from the pending Chase match (duplicate poker against a rival's own play).

#### GD-43. One permanent weakness per rival, taught and tested
- What: each rival's card names one leak of that table type that never changes, and the "how to beat him" line becomes a tracked skill: his cost per decision in spots that punish that leak, shown on the card beside "N to pass".
- Why: C10 (a baked-in weakness keeps a nemesis beatable and gives a plan; testimony), C19 (each opponent tests one learnable thing; weak), C2 (medium).
- Moves: C 3; D (Depth) only in that it needs the type's spots to be trusted.
- Measure: P1's third answer ("what beats him?") right or wrong; the tracked cost falling.
- Size: medium. Kind: NEW.
- Already there?: the card has "one line on how to beat him"; an approved item (I-029) puts a rival's face on per-spot-type ratings. Whether the line is tied to a tracked number is unknown.

#### GD-44. Say once what each rival is, and measure whether they feel like people
- What: keep the plain statement on each card of what the rival is (a table type's style, a simulated learner's number), and add two items to the quarterly questions: "The players at this table feel like people I know" and "They respond to how I play", 1 to 7.
- Why: C1 (known-artificial opponents start about g = 0.6 behind; medium-strong), C12 (the cost of being found out is unmeasured and the practice has reached court elsewhere; medium), C11 (a known bot with a persona can still pull; medium).
- Moves: F gauge v14; B.
- Measure: the two items over time; rival opens.
- Size: small. Kind: MEASURE FIRST.
- Already there?: SPEC says the card is "honest about it" and never claims the number is the type's own score. The survey items are not in the files I read.

### Core loop and session design (from `concepts/core-loop-and-session-design.md`)
**Proposal (Claude's, for the owner to decide).** None of these changes a grade, pays a reward for attendance, uses loss-framed copy, asks for typed hands, or is for use during live play. Ids GD-nn refer to proposals already made; these are meant not to repeat them.

#### GD-45. One session rule and an exit-point map
- What: Write one rule for what a session is (a new session starts after 5 minutes with no input) and stamp a session id on every ledger event. On each session end, store the screen, the loop position (mid-hand, grade showing, set end, after-session moment, Home), and the nearest part-filled goal. Tabulate monthly.
- Why: C8 (medium), C11 (weak as a whole, parts medium), C1 (medium).
- Moves: B Measure. Feeds every session number in GD-02, GD-03 and GD-06, which today have no shared session definition as far as the files show.
- Measure: share of sessions that end at a designed stopping point; the table exists and has 30+ sessions in it.
- Size: small. Kind: MEASURE FIRST.
- Already there?: partly. `pc-opens-v1` counts opens and there is "one session end" and an after-session moment (LOG.md). Whether exits are logged by screen is unknown. GD-06 classifies stops by the last result, not by screen or loop position.

#### GD-46. The loop ladder, measured
- What: A one-page table with a row per rung: decision, hand, drill set or daily step, session, day, week, stage. Columns: measured median time, the goal at that rung, what varies it, what he sees when it ends. Fill the times from the ledger; leave no cell blank.
- Why: C9 (medium), 6.F22 (medium), 6.F23 (medium).
- Moves: B Measure, then F Face (an empty rung is a face problem).
- Measure: every cell filled from data; the longest rung with no end-of-unit moment is named.
- Size: small. Kind: MEASURE FIRST.
- Already there?: the rungs exist (hands, daily step, weekly check-up, stage exams). No table of their measured times was seen.

#### GD-47. The fatigue curve, then a place to stop
- What: Plot rating-adjusted cost per decision by 5-minute block into the session and by decision count. If it bends, mark the block where it does and, at the next unit end after that point, show the after-session moment as the default with "keep going" one tap away. Wording states what was done ("42 decisions, 31 right"), with no warning.
- Why: C2 (medium), C13 (weak: no published curve, so his own is the only one), C1 (medium: a decide point shortens the sitting without changing return).
- Moves: B Measure first; C Climb if a bend is found (fewer tired decisions feeding the rating).
- Measure: cost per decision in the last third of sessions falls; return gap unchanged.
- Size: small to measure, small to build. Kind: MEASURE FIRST.
- Already there?: unknown. The 70 to 85% serving band exists; no within-session accuracy plot was seen.

#### GD-48. "One more" rate at each boundary
- What: For every unit end (hand, drill set, daily step, check-up), log whether another unit starts within 30 seconds, and whether the boundary was flow (next loads by itself) or decide (he taps). Report the rate per boundary and by last result.
- Why: C1 (medium), C4 (medium for the mechanism).
- Moves: B Measure. It is the per-boundary version of GD-02 (which counts decisions after the daily step) and tells which boundary GD-02's continuation comes from.
- Measure: a rate per boundary with 50+ unit ends each.
- Size: small. Kind: MEASURE FIRST.
- Already there?: unknown. "Next" exists on reveals (LOG.md); whether it is logged as a choice is unknown.

#### GD-49. A finished state for the day
- What: When the day's step is done, Home shows it as done, with what opens tomorrow named in one line (for example the spot family or the check-up day). Further play stays one tap away as free table hands and is never queued by itself after the step.
- Why: C5 (medium as practice, weak as cause), C1 (medium), C3 (strong for spacing: a done state pushes the next exposure to tomorrow).
- Moves: F Face 2 (Home = today's one step); C Climb through spacing.
- Measure: days active per week (GD-01's return gauge) does not fall; sessions ending at the done state rise in P1's map.
- Size: small. Kind: NEW.
- Already there?: partly. The daily step and the after-session moment exist. Whether Home reads as finished after the step, or offers the next thing, is unknown.

#### GD-50. Something always part-filled at exit, and it is true
- What: At every session end, check that at least one real goal sits between 1% and 99%: decisions toward the next rung, distance to the next rival in rating points, readiness for the stage exam. Show the nearest one on the after-session moment. Nothing is pre-filled for show; the bar is the ledger's number.
- Why: C4 (medium for mechanism), 4.F6 and 7.F7 (strong), 4.F20 (medium).
- Moves: F Face; C Climb.
- Measure: "goal state at exit" from P1 (target: never zero part-filled goals); return gap by nearest-goal progress.
- Size: small. Kind: NEW.
- Already there?: partly. Table Road shows "N to pass" a rival and the path shows rungs (LOG.md). Whether the after-session moment always shows a part-filled goal is unknown.

#### GD-51. Count sessions per day and their spacing, and schedule misses to it
- What: Log sessions per active day and the hours between them. For each missed spot, record the gap to its next showing. If most days have one sitting, offer a second short one later the same day made only of that morning's misses (about 5 spots), reached from Home, never pushed by a loss-framed reminder.
- Why: C3 (strong for spacing), C2 (medium: the best add sittings, not minutes), C6 (medium: 4 sittings a day is the phone norm).
- Moves: C Climb 1 (spaced misses already stay; this checks the gaps); B Measure.
- Measure: first-sight accuracy on spot types unseen for 7+ days (GD-01's learning gauge), compared between misses re-seen the same day and those not.
- Size: medium. Kind: MEASURE FIRST, then NEW.
- Already there?: partly. Spaced misses and a warm-up exist; the desktop console has "Before you play / Just played / Morning after" phases (LOG.md). Same-day second sittings are not described.

#### GD-52. Name each timer: appointment, gate, or neither
- What: List everything in the app that runs on a clock (daily step reset, weekly check-up, streak day, quests, any cooldown). Tag each as a reason to return, a limit on staying, or both, and note what missing it costs. Remove or reword any that costs something for absence.
- Why: C12 (weak for effects, medium for the schedule pattern), C5 (medium).
- Moves: F Face; supports the v14-pull ethics guard. It extends GD-30 (which tags rewards) to timers.
- Measure: timers with a cost for missing = 0.
- Size: small. Kind: MEASURE FIRST.
- Already there?: unknown as a list. The daily step, weekly check-up, streak and quests exist.

### Progression and reward structure (from `concepts/progression-and-reward-structure.md`)
**Proposal (Claude's, for the owner to decide).** None of these changes a grade, pays a reward for attendance, uses loss-framed copy, asks for typed hands, or is for use during live play. Ids GD-nn refer to proposals already made; these are meant not to repeat them.

#### GD-53. First-attempt pass rate on every gate
- What: For each stage exam and each rung checkpoint, log the first attempt's result and the number of attempts to pass. Keep a small table: gate, first-try pass or fail, attempts, decisions played before the first try.
- Why: G2 (strong that gates help, medium on size), G6 (medium), G10 (medium).
- Moves: B Measure 4 (the frozen exams) and C Climb 2 (the stage path).
- Measure: the table exists; any gate passed first time with very little play behind it, or failed three times running, is flagged for a look (not changed: thresholds are frozen).
- Size: small. Kind: MEASURE FIRST.
- Already there?: exams are frozen in `js/exams.js` and simulated learners have pass rates (ROADMAP: the improver passes exam 3 in 60% of 60-day runs). A log of his own first attempts is unknown.

#### GD-54. "Closed" is earned on a later, mixed test, and it can reopen
- What: Give each leak or spot type four states (open, familiar, strong, closed). "Closed" can only be awarded by held-out or mixed spots met at least a week after it turned strong (the weekly check-up, or spaced spots unseen for 7+ days). A closed leak that costs more than its bar on a later check goes back to familiar, shown as "reopened" with the spot that reopened it.
- Why: G3 (medium), G4 (strong as practice), G2 (strong direction).
- Moves: C Climb (the exam for Stage 2 asks for "top 3 leaks closed", Stage 3 for all 7); A Truth, because "closed" becomes a claim the check-up backs.
- Measure: mastery state churn (reopens ÷ closes per month); re-miss rate on closed leaks at 30 days.
- Size: medium. Kind: FIX if a leak can be closed by same-day drills today; otherwise MEASURE FIRST.
- Already there?: leaks have open and closed states and drill sets "turn strong" (ROADMAP, LOG.md). The exact closing rule, and whether a closed leak can reopen, is unknown.

#### GD-55. Effort before a milestone, and the pause after it
- What: For every rung passed, exam passed and rival passed, compute decisions per day in the last fifth of the approach against the first fifth, first-sight accuracy over the same windows, the mode mix in the last 7 days, and the hours to the next session afterwards. One row per milestone.
- Why: G1 (strong for the shape), 7.F7 (strong).
- Moves: B Measure. It tells whether a visible goal is raising effort, what it is taking effort from, and whether the milestone is followed by a gap.
- Measure: the table has 10+ rows; a steer-and-drop index per milestone type.
- Size: small. Kind: MEASURE FIRST.
- Already there?: unknown. GD-06 and GD-15 cover stops after a peak rating; nothing proposed covers the approach to a milestone or mode substitution.

#### GD-56. The next goal is on screen, with its true carry-over, when a gate is passed
- What: On the exam-passed and rung-passed screens, show the next gate and how much of it the ledger already counts as done (for example leaks already closed that the next exam also needs, or rating points already above the last bar). No invented head start: the number is whatever is true.
- Why: G12 (medium), G1 (strong: activity falls to baseline right after), 7.F7 (strong).
- Moves: F Face; C Climb 2.
- Measure: post-milestone pause from P3 shortens; the next-goal bar is never at zero when it is truthfully above zero.
- Size: small. Kind: NEW.
- Already there?: partly. Home shows "next: the floor exam" and Table Road shows the next rival (ROADMAP, LOG.md). What the pass screen itself shows is unknown.

#### GD-57. Test-out: log use and false passes
- What: Record each test-out offered, taken and passed. For rungs passed by test-out, track the later first-sight miss rate on that rung's spot types against rungs passed the long way. If tested-out rungs miss clearly more, the test-out is too short or too easy; the fix would be a longer test-out, not a changed grade.
- Why: G3 (medium: Khan's top state needs a mixed later test), G6 (medium: gates should say "at least this good").
- Moves: C Climb 2 (the path "with test-out").
- Measure: test-out usage rate; miss-rate gap between the two groups after 30 days.
- Size: small. Kind: MEASURE FIRST.
- Already there?: test-outs exist on the Ladder (LOG.md mentions spots excluded from "a checkpoint, a test-out"). Logging of their later accuracy is unknown.

#### GD-58. A plateau detector that changes the diet
- What: When the weekly check-up rating stays inside its own band for four weeks while decisions per week stay above a floor, flag a plateau on the desktop console and on Home in plain words ("Your number has held steady for four weeks"). Offer one change: the diagnostic questions for his top open leak, or a spot family he has seen least. No streak or quest is touched.
- Why: G14 (medium), G6 (medium), 4.F9 (learning progress is what people pursue).
- Moves: C Climb; B Measure.
- Measure: plateaus detected; share followed by a rating move outside the band within four weeks.
- Size: small. Kind: NEW.
- Already there?: unknown. Rating history and the weekly check-up exist; the diagnostic questions exist (LOG.md, gauge v12-diag). No plateau rule was seen.

#### GD-59. Decisions per stage, with an honest forecast
- What: Show, per stage, how many graded decisions and minutes it took, and for the current stage a forecast with a range ("about 250 to 400 more decisions at your current rate to be exam-ready"), computed from his recent rating slope. Check the shape across stages: each should take a little longer than the last, not several times longer.
- Why: G5 (strong for the pattern in shipped curves), G7 (weak to medium), G13 (the three numbers of a track).
- Moves: B Measure; F Face (answers "what do I do next and how far is it").
- Measure: the forecast's range contains the actual count when the exam is passed; stage-over-stage time ratio.
- Size: medium. Kind: NEW.
- Already there?: partly. Home shows the stage and the next exam; a forecast in decisions was not seen.

#### GD-60. A transfer gate, in the Steps Method's sense
- What: Make "the leak got cheaper at the table" part of what closes a leak: after its drill set turns strong, the leak's cost in ungated table hands over the next N hands must fall below a bar before the rung is marked done. Until then the rung reads "works in drills; not yet seen at the table".
- Why: G10 (medium: the Steps Method moves pupils up when they apply it in their own games), G2 (the effect of mastery gates is smallest on tests unlike the practice).
- Moves: C Climb 3 (prove transfer), which the ROADMAP lists as still to do.
- Measure: share of drill-strong leaks that also pass at the table; time between the two.
- Size: medium. Kind: NEW.
- Already there?: C.3 names the question ("does a leak get cheaper at the table after its drill set turns strong?"); it is not described as a gate.

#### GD-61. Milestone audit by threshold type
- What: List every quest, milestone and marker the app awards. For each: is the condition a count of attempts, a count of correct first-sight answers, or a rating or exam result; is it announced in advance; what does he see the day after. Run P3's steer-and-drop index per type once data exists, and retire or re-aim any that only move the timing of play.
- Why: G1 (strong), G8 (medium), G9 (weak to medium).
- Moves: F Face; the v14-pull guard. GD-30 tags rewards as competence or attendance; this adds the threshold type and the measured before-and-after.
- Measure: milestones whose after-week falls below baseline = named; count-of-attempts conditions = 0.
- Size: small. Kind: MEASURE FIRST.
- Already there?: quests, an earned streak and stage exams exist; the rule that rewards light only on first-sight right answers is in the project's hard rules. A per-milestone before-and-after measure is not described.
