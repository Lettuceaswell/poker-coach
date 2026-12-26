# Game design proposals for Poker Coach

Delivered from the game design library (`~/Projects/game-design`), which uses Poker Coach as its test case. Every row is **Claude's proposal**: nothing here is decided, built or pitched yet. Levi judges. Rows that become features go through Feature Swipe and `SPEC.md`; rows that become gauges are frozen before anything climbs them.

- **Kind:** FIX (the app works against good evidence), MEASURE FIRST (log it before changing anything), NEW (a feature to pitch).
- **Moves:** the `ROADMAP.md` phase and the number.
- **Source:** the library page holding the evidence and its strength. Paths are under `~/Projects/game-design/`.
- New batches are appended at the bottom with a date. Rows are never renumbered.

## Start here (Claude's shortlist of 133, 2026-12-25)

**Status 2026-12-25:** the "Log first" group is built (v179, gauge `tools/score/v25-session`), except GD-04 and GD-80.

**Status 2026-12-26 (v180):** built: GD-19, 21, 25, 26, 27, 49, 71, 83. Kept as is: GD-13, GD-20. Waiting: GD-18 (gauge row S3), GD-37 (too little data), GD-72 (next swarm), GD-80 (quiet machine). Reasons in `SPEC.md`. Next: GD-66, GD-54, GD-106.

**Log first. Cheap, changes nothing he sees, and most later rows need these numbers.**
- GD-01 to GD-03: an enjoyment gauge beside rating and pull (continued play after the daily step, checked against easiness).
- GD-07: the four cells (right-won, right-lost, wrong-won, wrong-lost) and what he does next.
- GD-06 and GD-45: how his sessions end, and what was on screen when they did.
- GD-89: does reading the Why lower the re-miss rate on that spot type? No learning product publishes this.
- GD-80 and GD-79: seconds of animation per 100 decisions, and input lag against a 100 ms budget.
- GD-09: days opened against days earned.

**Fix or audit. The evidence says the app should not do the opposite.**
- GD-19 and GD-83: the grade is the loud moment, and every effect is tied to a right answer (n = 1,699: effects not tied to success lowered felt competence).
- GD-13: the rating leads with trend and range.
- GD-66: help fades as skill rises (60 experiments: help raises novices and lowers experts).
- GD-106: a drilled spot counts for less than a cold one (Lichess does this in its rating).
- GD-54: a leak is "closed" only on a later, mixed test, and can reopen.

**Pitch. New things, for Feature Swipe.**
- GD-71 and GD-72: a one-page pillar sheet, then check blind reviewers can state the pillars from the build.
- GD-25 and GD-26: "days this week" with two free skips beside the streak.
- GD-37: rivals remember, quoting his own numbers against their table type.
- GD-49: a finished state for the day.
- GD-18: the odds stated before the cards.

**Overlaps to merge when judging:** GD-24 with GD-90 (confidence tap); GD-97 with GD-108 (a praise class); GD-34 with GD-110 (unrated speed mode); GD-04, GD-88 and GD-98 (per-release questions: one short form, not three).

**Flagged against a standing rule:** GD-84 (a tick on commit sits close to "rewards only for learning") and GD-92 ("say it back" adds a step against "frictionless").

Batch 2's "Already there?" lines were written from the docs and keyword searches, not from running the app. Check each against the build before treating it as a FIX.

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

### Onboarding and the first session (from `concepts/onboarding-and-first-session.md`)
**Proposal (Claude's, for the owner to decide).** Nothing here changes a grade, adds a reward for anything but learning, uses loss-framed copy, asks for hand entry, or runs during live play. Proposals already made in the 2026-12-25 consult and in `PROPOSALS.md` (GD-01 to GD-35) are not repeated; where one is close, it is named.

What the files show the app has today: a one-screen account gate (name and password) that leads "straight into placement"; a placement of 10 spots (8 to 15 items) on a fresh install whose result names the weakest spot; first-time players see the full coaching scaffold before answering; Ladder rungs run idea → worked example → drills where "help fades: full for 2, one line for 2, then minimal" → an unassisted checkpoint; a glossary with a tap sheet; a Hint and a "Look at" strip (not on placement or check-ups); the v13-face gauge counts taps from cold open to the first graded decision and terms with no meaning within one tap. Source: Poker Coach `LOG.md`, `ROADMAP.md`.

#### GD-62. First-session step log
- What: On a fresh install (and on the scripted fresh-install persona) write one timestamped event per step: open, gate done, first graded decision, placement done, placement result seen, first daily step done, close; then whether the app was opened the next day. Report seconds and taps between steps per build.
- Why: F1 and F7 (medium to strong: steps before play cost players; tutorials are not automatically worth their time); Measures table. No public benchmark transfers (F13), so the comparison is build against build.
- Moves: F (frictionless gauge: taps and seconds from cold open to first graded decision); B (a number that exists).
- Measure: seconds from cold open to first graded decision on a fresh install, per release. Target set from the first reading, then only down.
- Size: small. Kind: MEASURE FIRST.
- Already there?: taps from cold open are in v13-face; whether that count starts before the account gate is unknown. Step timestamps: unknown.

#### GD-63. Play before the name
- What: Let a new player answer the first graded spot (or the whole placement) before the name and password screen. Ask at the placement result ("save this rating"), with a "Later" button; nothing is lost if he taps Later.
- Why: F7 (medium: about +20% daily users at Duolingo from moving sign-up back; "Later" beat a loss-worded dismiss). F8 (players take the direct route to play).
- Moves: F.2 (one next step; taps from cold open to first graded decision, target 1).
- Measure: P1's seconds and taps to first graded decision, before and after. For other people using the app: share of fresh installs that reach a first graded decision.
- Size: small to medium (the local-first store must hold a rating with no account). Kind: NEW.
- Already there?: the gate comes first today (`LOG.md`: "straight into placement" after the gate).

#### GD-64. Placement accuracy, and the placement shown as a band
- What: Log the rating and its deviation at the end of placement, then the rating after 50 and after 100 further graded decisions, and at the first check-up. Show the placement result as a range in plain words ("somewhere between A and B; it narrows as you play") and call it a starting estimate.
- Why: F10 (ten items leave about ±210 to ±240 by the rating formula; derived arithmetic, medium). F11 (even Duolingo publishes no accuracy figure, weak-medium). This is the placement-specific case of GD-13 (lead with trend and range).
- Moves: B (the rating's honesty at day one); F (rating card).
- Measure: absolute gap between placement rating and rating after 50 decisions; target: inside the stated band at least 19 times in 20 in the simulated learners, and for him once.
- Size: small. Kind: MEASURE FIRST.
- Already there?: a band ("±80") is on Home per `ROADMAP.md`; whether the placement result screen shows it, and whether placement accuracy is logged, unknown.

#### GD-65. An adaptive placement with a written stop rule
- What: Start placement on a clear, easy spot, pick each next spot near the running estimate, and stop when the deviation falls under a set value or at a maximum count, whichever comes first. Choose the two numbers by running the gauge-v9 simulated learners through it.
- Why: F10 (stop on precision with a cap, chosen by simulation: standard adaptive-testing practice, medium). F11 (start very simple, then adapt). F14 and 6.F28 (the first item should be winnable; here by item choice, never by grade).
- Moves: B (placement precision per item); F (a beginner's first minute).
- Measure: items used and deviation at stop; placement accuracy from P3; right or wrong on item 1 for a true beginner persona.
- Size: medium. Kind: NEW.
- Already there?: placement is 10 spots (8 to 15) with slot k drawn from rating band k of 15 and strata balancing (`LOG.md`), which reads as a fixed easy-to-hard ladder, not adaptive. Unknown whether any stop rule on the deviation exists.

#### GD-66. Fade help on skill, not on count
- What: Choose the help level for a drill from his record on that spot family (its right rate or rating and how sure it is), not from how many items he has seen. Low or unknown: worked example and full method. Middle: one line. High: nothing before the answer. If he then misses twice, step help back up.
- Why: F2 (strong: d = 0.505 for novices with help, −0.428 for the knowledgeable; when unsure, give help). F9 (strong in structured domains: example → part-worked → unaided). F3 rule 7 (tips only for players making the mistake).
- Moves: C (first-sight right rate on the next unseen item of the family); F (words on screen before the answer).
- Measure: the "help effect" row in Measures: right rate on the next unseen item after full help versus minimal help, split by prior right rate. If full help stops paying above some right rate, that is his fade point.
- Size: medium. Kind: MEASURE FIRST, then FIX if count-based fading is shown to mismatch.
- Already there?: fading by count ("full for 2, one line for 2, then minimal") and a first-timer flag (`LOG.md`). Skill-keyed fading: not seen.

#### GD-67. Log every help open, and check its sign
- What: Count Hint, glossary and "Look at" opens before the answer, and Why opens after it, per graded decision. Once a month compare the right rate on the next similar spot with and without a pre-answer open.
- Why: F1 (strong that help on demand can cut either way: −12% progress in one game, positive in another). The consult's "share of misses followed by opening the Why" covers after-answer opens only.
- Moves: B (a help-open rate exists); C (hints that teach versus hints that replace thinking).
- Measure: pre-answer help-open rate per 100 decisions, and the next-item right rate split by it.
- Size: small. Kind: MEASURE FIRST.
- Already there?: unknown whether opens are logged. Assisted decisions already do not count toward the rating.

#### GD-68. Terms met before they are explained, in first-session order
- What: Script the fresh-install path (gate, placement, result, first daily step) and count poker and app terms shown before any explanation of them on that or an earlier screen. Do the same for words on screen before the first decision.
- Why: F3 (eight-word limit; lean on what the player already knows), F6 (one language task at a time; test what terms mean to a fresh reader), F8 (a missed fact is a pitfall). The v13-face row "terms with no meaning within one tap" measures reach; this measures order, and placement is exactly where a beginner meets seat names and bet words cold.
- Moves: F.3 (new-player comprehension), READING gauge.
- Measure: terms-seen-before-explained on the fresh path (target 0 outside placement; inside placement, the count he could not have known is the number to drive down by item choice or a one-line gloss that does not hint at the answer).
- Size: small. Kind: MEASURE FIRST.
- Already there?: glossary tap sheet and the one-tap-meaning gauge row exist. An order-of-first-sight count: not seen.

#### GD-69. A teaching table for the Ladder: one idea per rung, a gate, a re-teach
- What: One row per rung: the single idea it teaches, the unassisted item that proves it, the wrong belief it is there to correct, and the later rung or check-up where it is asked again without help. Flag any rung that introduces two ideas and split it.
- Why: F4 (strong as practice: Valve split rooms that taught too much, re-taught what did not stick, and ended with "training wheels off"). F6 (space between new things).
- Moves: C.2 (the stage path).
- Measure: rungs with more than one new idea (target 0); share of rung ideas that reappear unassisted in a later check-up; right rate on those reappearances.
- Size: small (a table), medium if rungs split. Kind: MEASURE FIRST.
- Already there?: rungs end in an 8-item unassisted checkpoint; 18 named wrong rules exist in the gap questions (`LOG.md`). A per-rung table of idea, belief and re-teach point: unknown.

#### GD-70. Basic accessibility pass, starting with colour
- What: Audit against the Game Accessibility Guidelines basic list. First item: wherever green means the coach's pick or a grade chip is coloured, confirm a second cue (word, shape or icon) carries the same meaning.
- Why: F16 (medium-strong consensus list), F6 (about 8% of men are colour-blind; never colour alone).
- Moves: F (READING score per screen; legible to a beginner).
- Measure: basic items met out of applicable; screens where colour is the only carrier (target 0).
- Size: small. Kind: FIX if any grade is colour-only; otherwise KEEP.
- Already there?: a 13 px / AA contrast / 44 px target audit and rebindable keys (`LOG.md`). Colour-only meaning: unknown.

### Design pillars and experience goals (from `concepts/design-pillars-and-experience-goals.md`)
**Proposal (Claude's, for the owner to decide).** Nothing here changes a grade, adds a reward for anything but learning, uses loss-framed copy, asks for hand entry, or runs during live play. Proposals GD-01 to GD-35 are not repeated; where one is close it is named.

What the files show the app has today: a North Star sentence and hard rules in `CLAUDE.md`; a roadmap where "every piece of work names its phase and which number it moves" and "work that moves none of them doesn't get built"; frozen gauges per quality; a rejected list in `SPEC.md`; a `deletion-log.md` (Home and More went "from 40 buttons to 11"); three-reviewer blind scoring as a standing practice. I did not find a pillar sheet, an anti-pillar list, or a check that reviewers can state what the app is about from the build alone.

#### GD-71. Write the pillar sheet (a draft to edit, not a decision)
- What: One sheet at the top of `ROADMAP.md` using the template above. A draft drawn only from his own stated rules, for him to strike or reword:
  1. *The grade is the truth.* Test: would this number be the same on a bad day? Anti: never a softened or rounded-up grade, never an answer the engine does not believe.
  2. *Rewards mark learning.* Test: which first-sight right answer earned this? Anti: nothing for showing up or time spent.
  3. *One next step.* Test: from a cold open, is the next thing the only thing? Anti: no menu of equal choices before play.
  4. *Plain at the bottom, true to the top.* Test: is the Stage 1 sentence still true at Stage 5? Anti: no simplification that must be untaught.
  5. *It is poker on felt.* Test: does this look like a hand at his table? Anti: no abstract quiz cards; nothing for use during live play; no hand entry.
- Why: F1 (medium: clear vision 0.56 with outcomes), F3 (3 to 5 pillars and one filter question), F5 (anti-pillars as real non-goals), F12 (weak: our method).
- Moves: all phases as a picking rule; first F (Face), where most feature choices are made.
- Measure: P2's match count; P3's traceable share.
- Size: small. Kind: NEW (process).
- Already there?: the content exists scattered across `CLAUDE.md` and `ROADMAP.md`; a single sheet with tests and anti-lines was not found.

#### GD-72. Vision-agreement check with blind reviewers
- What: Three fresh reviewers (the existing blind-reviewer setup) use the build at phone size for ten minutes with no docs and write "the three to five things this app is about" and "one thing it clearly refuses to do". Count statements that map to a written pillar; list the extras and the misses.
- Why: F1 (medium: the survey item, turned into a build-side test), F6 (a sharp pillar should be visible from outside).
- Moves: F (it extends v15-one's "is this the same app" to "is this the app we meant").
- Measure: matches out of pillars, median of three; target all pillars named by at least two of three reviewers. A pillar nobody names is either not delivered or not a pillar.
- Size: small. Kind: MEASURE FIRST.
- Already there?: blind three-reviewer medians exist for legibility and look; none asks what the app is about. Unknown otherwise.

#### GD-73. A pillar tag beside the phase tag
- What: Each TODO item and LOG entry already names its phase and number; add the pillar it serves and, if any, the pillar it could damage. Count over the last 20 ships: share with a pillar, count of "none", count with a damage flag.
- Why: F3 (the filter question), F4 (medium: name the pillar a feature could damage; the auction-house case). Close to GD-12 (a trace sheet per change) and GD-33 (decoration test); this is the one-word version that can be counted.
- Moves: the picking rule in `ROADMAP.md` section 3.
- Measure: share of ships traceable to a pillar (target near all); orphans listed by name.
- Size: small. Kind: MEASURE FIRST.
- Already there?: phase and number tags, yes. Pillar tags: not found.

#### GD-74. One number per pillar, on one scoreboard
- What: Map each pillar to a gauge that already exists and show the five together: truth → sourced claims passing and contradictions (phase A's bar); rewards → attendance rewards on Home (GD-30's count, target 0); one next step → taps from cold open to first graded decision and non-step choices on Home; plain and true → the v13-face persona score and terms without a meaning; poker on felt → v15-one's blind "same app" count. Where a pillar has no gauge, that gap is the finding.
- Why: F12 (weak: our method), F4 (pillars without a check did not stop a breaking feature).
- Moves: B (measure) and F; it adds no new gauge, only the mapping.
- Measure: pillar gauge coverage (pillars with a number and pass line, out of five); pillars passing per release.
- Size: small. Kind: NEW.
- Already there?: every named gauge exists per `ROADMAP.md` and the consult. A per-pillar scoreboard: not found. The management console may be the natural home; unknown.

#### GD-75. Tag the rejected list with the anti-pillar that rejected it
- What: Go through `SPEC.md`'s rejected features once and write beside each the anti-pillar that explains the no. Rejections that fit none show a missing anti-pillar; add it to the sheet.
- Why: F5 (medium for the definition: non-goals define scope), F7 (a kill needs a direction behind it, or it is "guessing").
- Moves: Feature Swipe and Taste-Team rounds (fewer pitches that were always going to be a no).
- Measure: share of rejections with a reason; in later rounds, share of pitches rejected for an already-written anti-pillar (should fall).
- Size: small. Kind: NEW (process).
- Already there?: a rejected list with reasons exists in `SPEC.md` per `CLAUDE.md`; whether reasons are grouped: unknown.

#### GD-76. A first-playable gate for each new mode
- What: Before any large new mode is built out (the Balanced track, the GTO bot table, adaptive villains in the Lab), build the smallest finished piece: a handful of spots at shipping quality, with grading, the Why, and the look all done. Write beforehand the question it answers and the result that would stop it. Judge it with the pillar tests and the blind reviewers before widening.
- Why: F9 (strong as practice: two finished levels or cancel), F14 (state the question the slice answers), F7 (write the constraint first; Clash Mini put it off).
- Moves: E (Ceiling), and D where a solver feature has a face.
- Measure: modes that passed a written gate before build-out, out of modes started; days from start to gate.
- Size: medium per mode. Kind: NEW (process).
- Already there?: bets are sized up front and run against a frozen gauge (`ROADMAP.md` section 3), which is close. A "finished small piece first, with a stop result written down" rule: not found.

#### GD-77. Count cuts per release
- What: Keep `deletion-log.md` as a running tally: items removed per release (screens, buttons, modes, settings, copy blocks), each with the pillar that justified it. Show the count beside the count of additions.
- Why: F10 (cut to the edge of the core), subtractive design (held: Unpacking), F6 (fewer, sharper).
- Moves: F (frictionless: choices on Home, modules count; the audit's "63 modules").
- Measure: cuts per release against additions per release; a run of releases with zero cuts is the flag.
- Size: small. Kind: MEASURE FIRST.
- Already there?: `deletion-log.md` exists for at least one round. A per-release tally: unknown.

#### GD-78. A change rule for the vision
- What: One line on the sheet: only the owner changes a pillar; each change is dated, gets a one-line reason, and triggers P2 again. Agents may propose, not edit.
- Why: F1 and F2 (medium: shifts in direction and badly handled design changes were the strongest negative signals in the survey).
- Moves: all phases; protects the frozen-gauge habit from a drifting target.
- Measure: pillar changes per quarter (expect few); P2 match count before and after each change.
- Size: small. Kind: NEW (process).
- Already there?: dated owner rulings are recorded throughout `CLAUDE.md` and `ROADMAP.md`. A rule tied to a pillar sheet: not applicable until P1.

### Game feel for card and table games (from `concepts/game-feel-for-card-and-table-games.md`)
**Proposal (Claude's, for the owner to decide).** Not repeated here: the proposals already in `consults/2026-12-25-poker-coach.md` (grade gets the big animation and cards the small one, odds stated before cards, trend and band, the four-cell log, three gauges). What the app has today is read from `SPEC.md`, `ROADMAP.md`, `js/sfx.js` and a keyword search of `js/` and `index.html`; I did not run the app.

#### GD-79. A latency log with a 100 ms budget
- What: Record input-to-next-paint for every action with the Event Timing API (threshold lowered to 16 ms), tagged by action type (fold, call, size change, commit, next hand, open Why). Show p75 and worst per type on the management console. Treat any type with p75 over 100 ms as a defect and over 200 ms as a blocker.
- Why: G3 (strong for the bands), 6.F6 (strong).
- Moves: F (the frictionless face), and it guards D's "2.0 s speed gate" from leaking into taps.
- Measure: p75 per action type per week from the local log; once, a 240 fps phone video of ten folds as the outside check.
- Size: small. Kind: MEASURE FIRST.
- Already there?: `performance.now` is used in solver and console code; I found no per-tap latency log.

#### GD-80. An animation ledger: seconds per 100 decisions
- What: Give every animation a row: name, duration, how often it fires per 100 decisions, and a tag "information" or "ceremony". Sum to "seconds of animation per 100 decisions" and "seconds of blocked input per 100 decisions". Log taps that land while input is blocked.
- Why: 6.F7 (strong for UI), G11 (medium).
- Moves: F.
- Measure: the two totals per release; blocked taps per session trending to zero.
- Size: small. Kind: MEASURE FIRST.
- Already there?: a Speed setting exists in Settings (`data-key="speed"`, values include Relaxed and a normal step); what it scales is unknown.

#### GD-81. Sizing log, and presets kept as the first-class path
- What: For every bet or raise log the method (preset chip, drag onto felt, typed), time from opening the sheet to commit, and the number of value changes before commit. Keep presets and Min/All-in as the primary path; treat any slider as rough-sizing only, with the value shown above the finger.
- Why: G6 (strong that sliders miss exact values: 13.4% exact, 3.7 s), G14 (weak).
- Moves: F; feeds A indirectly, because a mis-sized bet is graded as a decision.
- Measure: median corrections per sizing by method; share of sizings with 2 or more corrections.
- Size: small. Kind: MEASURE FIRST.
- Already there?: presets 33/50/75/Pot with Min and All-in always offered, a raise sheet above the keyboard, and the approved I-424 (drag any size chip onto the felt to commit). A range input exists in `index.html`; whether it is the bet control is unknown.

#### GD-82. Forgiveness for the drag-to-bet gesture, and a slip tag
- What: Apply platform constants to I-424: no drag starts until the finger has moved 8 dp; releasing back on the chip tray or outside the felt cancels; the felt drop zone is wider than it looks; the pressed state shows within one frame and holds at least 64 ms. Separately, add a one-tap "that was a slip" tag on a graded decision. The tag never changes the grade or the rating; it only counts.
- Why: G4 (strong), G8 (medium), G14 (weak).
- Moves: F.
- Measure: cancels per 100 drags; slips per 1,000 decisions. If slips cluster on one control, that control is the fix.
- Size: small. Kind: NEW (the gesture guard) and MEASURE FIRST (the tag).
- Already there?: swipe-to-fold and I-424 are approved; no undo or slip record was found in `js/` or `SPEC.md`.

#### GD-83. Success-only audit of every effect, with an occlusion check
- What: List every sound, vibration and animation with its trigger. Two tests per row: does it ever fire on a non-success, and does anything drawn in the first 500 ms after a commit cover the grade chip or the BB number. Order effect sizes by how hard the earned event is (routine right answer smallest, first-ever fix of a named leak larger, stage exam pass largest).
- Why: G1 (strong in its own setting), G16 (medium).
- Moves: F.2; protects the rule "rewards only for real learning events".
- Measure: count of effects that fired on a non-success (target 0); count of frames where the grade is covered (target 0), from the screenshot tools.
- Size: small. Kind: FIX if any row fails, otherwise a standing check.
- Already there?: `js/sfx.js` states "sound + haptics for earned beats only" and "small win = small sound; passing a rival = the one fanfare". The occlusion test is not there as far as I could see.

#### GD-84. A light commit tick, separate from reward sounds
- What: One short, low vibration and one quiet click at the instant a decision is committed, the same every time, before any grade. It confirms the input and carries no praise. It follows the Sound setting.
- Why: G7 (medium: any haptic beat none, stronger did not help), 6.F10 (every interaction wants clear audio feedback), G1 (plain reliable feedback outscored loud unearned feedback).
- Moves: F.
- Measure: the "this version or the last one?" question after the release; PXI Ease of Control items before and after.
- Size: small. Kind: NEW.
- Already there?: haptics exist for earned beats only, with an iPhone workaround; a neutral commit tick was not found. It is an input acknowledgement, not a reward, so it sits outside the rewards rule; the owner may see it differently.

#### GD-85. A staged grade reveal on exams and the weekly check-up only
- What: On the decisions that count most (stage exam, weekly check-up), reveal the grade in two beats inside 1 second, skippable by a tap, in the manner of GGPoker's gating: off for everyday drills, on for the high-stakes set, never longer than the budget. Everyday decisions stay instant.
- Why: G10 (weak to medium: opt-in, skippable, gated), 6.F15 (medium), 6.F7.
- Moves: F, and B's exams.
- Measure: skip rate of the reveal (if he taps through nearly every time, remove it); exam re-take rate unchanged.
- Size: small. Kind: MEASURE FIRST.
- Already there?: unknown how exam reveals differ from drill reveals today.

#### GD-86. A top speed that removes ceremony and keeps information
- What: Using P2's tags, define the fastest speed step as: ceremony animations at zero, information animations at their shortest readable form (chips to pot, board card appears). Log each speed change with its direction. Honour the system reduced-motion setting on every screen.
- Why: G11 (medium), 6.F7 (strong).
- Moves: F.
- Measure: direction of his speed changes over a month; decisions per minute by speed step set against first-sight accuracy, to see that faster is not sloppier.
- Size: small to medium. Kind: MEASURE FIRST.
- Already there?: a Speed setting and `prefers-reduced-motion` handling exist in several files; coverage per animation is unknown.

#### GD-87. Target size and spacing as written table rules
- What: Add two rules to the table-rules checker: every tappable thing is at least 1 cm on its short side at phone scale (larger for the main action), with at least 2 mm between neighbours, and Fold is never adjacent to All-in without that gap.
- Why: G5 (strong).
- Moves: F.
- Measure: rule breaks from the screenshot run (target 0); slips per 1,000 decisions from P4.
- Size: small. Kind: FIX if the checker finds breaks, otherwise a standing rule.
- Already there?: `tools/table-rules.js` holds layout rules (seats, chips, Min/All-in); whether a size rule exists is unknown.

#### GD-88. Six feel items, asked once per release
- What: The three PXI Ease of Control items and the three Audiovisual Appeal items (G15), 7-point, after a release that changed the table, beside the forced choice already proposed.
- Why: G15 (strong as an instrument).
- Moves: F gauge.
- Measure: change in the two construct means across releases.
- Size: small. Kind: MEASURE FIRST.
- Already there?: the consult proposed PXI challenge and mastery items monthly; these six are not in it.

### Feedback, clarity and explanation (from `concepts/feedback-clarity-and-explanation.md`)
**Proposal (Claude's, for the owner to decide).** Not repeated here: what `consults/2026-12-25-poker-coach.md` already proposes (share of misses followed by opening the Why, the four-cell log, grade before cards) and what ROADMAP phase F already holds (F.1 feedback that stays, F.4 the saved Why). What the app has today is read from `SPEC.md`, `ROADMAP.md` and a keyword search of `js/`; I did not run the app. Nothing below changes a grade.

#### GD-89. A read log for the Why: dwell against reading time, and re-miss by read or skimmed
- What: For every graded decision store the reason's word count, whether each layer was opened, and how long it stayed up. Mark it "read" when time ≥ words ÷ 4 seconds. On the console show, per month: skim share on Mistakes, and the re-miss rate on the next first-sight meeting of the same spot type after read versus after skimmed.
- Why: E7 (medium-strong: skimming went with lower gains), E1 (strong: explanation is where the effect is), Short version 8 (nobody publishes this).
- Moves: C (the app steers him), with F.4.
- Measure: the two re-miss rates and their gap. A gap near zero means the Why text is not doing work and should be rewritten before more is added.
- Size: small. Kind: MEASURE FIRST.
- Already there?: the Why sheet, its fixed order and a collapsed "More" exist; I found no open or dwell logging in `js/`.

#### GD-90. A confidence tap on a sample, and sure-and-wrong spots come back first
- What: On a sample of decisions (for example the warm-up, or one in five drills), take one tap of confidence with the action: sure, lean, unsure. A sure-and-wrong decision gets its Why opened by default and is scheduled to return within the week ahead of other misses.
- Why: E5 (medium-strong: sure errors are corrected best, and return if the answer fades).
- Moves: C; adds a row to B's measures.
- Measure: correction rate at next meeting for sure-and-wrong against unsure-and-wrong; share of sure answers that were right (his calibration on decisions).
- Size: medium. Kind: NEW.
- Already there?: calibration training exists in the orbit review as 90% interval questions; sure / lean / unsure dots exist on the Why card for the coach's own confidence. A per-decision confidence from him was not found.

#### GD-91. A second look after a gap: today's mistakes again at the end of the session
- What: Keep the instant grade. Add a short closing strip that re-shows the session's one to three costliest Mistakes with their reason, at least 10 minutes after they happened, as a re-decision first and the reason second.
- Why: E4 (medium: delayed 0.73 versus immediate 0.68; feedback versus none 0.70 versus 0.51), E14 (attempt first).
- Moves: C; touches the consult's point about what he sees last.
- Measure: next-day first-sight accuracy on those spot types against Mistakes that got no second look (alternate days).
- Size: small to medium. Kind: MEASURE FIRST.
- Already there?: hand replay and the orbit review exist; a timed end-of-session re-decision was not found. The approved "morning after" round may overlap; I did not read it.

#### GD-92. "Say it back" on a sample of Mistakes
- What: After the Why on some Mistakes, one prompt: "Next time?" He answers in a few words by voice or text, or skips. The line is stored and shown to him, above the coach's line, the next time that spot type appears in replay. It is never graded.
- Why: E6 (medium-strong: self-explanation g = 0.55, and better than being told; pick-from-a-list was the weakest form, so no multiple choice), E7 (the hint authors' own suggestion).
- Moves: C.
- Measure: re-miss rate on spot types with a say-back against those without; skip rate (if he skips nearly all, drop it).
- Size: medium. Kind: NEW. It adds a step, which pulls against "frictionless"; a sample and a skip keep the cost bounded.
- Already there?: every graded decision carries a coach-written "Next time" line; nothing in his own words was found.

#### GD-93. The one-read test, run on him once a month
- What: Once a month, after a session, show one of that session's Mistakes with the board and action only and ask "what did I do wrong?". He answers in one line. A fixed reviewer rule scores whether it matches the stored reason. Keep the hit rate as a gauge row.
- Why: E12 (the survey items do not test understanding of a single message), E11 (heuristics are opinion), E3.
- Moves: F.7 ("what did I do wrong?" answered in one read) and the READING gauge, with the real player instead of a persona.
- Measure: hit rate per month; misses name the Why texts to rewrite.
- Size: small. Kind: MEASURE FIRST.
- Already there?: persona reviewers answer this in the swarm and gauge runs; a version answered by him was not found.

#### GD-94. One-tap definitions everywhere a graded decision is explained
- What: Extend the glossary check to the Why sheet, the reveal sentence and the replay rows: a script scans rendered text for glossary words that are not tappable and for jargon missing from the glossary, and reports a count per screen.
- Why: E11 (medium: context-sensitive help; no manual needed), 6.F24.
- Moves: F; the READING gauge.
- Measure: undefined-term count per screen (target 0); glossary taps per week as a sign of which words still cost him.
- Size: small. Kind: FIX where the count is above zero.
- Already there?: `js/glossary.js` is "the one meaning per word", with dotted tappable words on Home and the Leaks panel; coverage on the Why sheet and replay is unknown.

#### GD-95. Log how hints are used
- What: Wherever a hint exists, log whether it was opened before any attempt and how long it was up against its word count. Keep hints from ending in the answer on rated first-sight spots.
- Why: E7 (medium-strong), E2 (Shute: no hint chains that end in the answer).
- Moves: B (keeps first-sight grades clean), C.
- Measure: hint-before-attempt count per week; first-sight accuracy on hinted against unhinted spots of the same type.
- Size: small. Kind: MEASURE FIRST.
- Already there?: calibration training has a "hint before commit"; whether hints exist elsewhere, and whether a hinted answer still counts as first-sight, is unknown.

#### GD-96. Emphasis follows cost
- What: Keep the four grade words. Let the visual weight of a Mistake reveal scale with its BB cost in three steps (small, medium, large), and write down the reading order at the reveal (grade word, BB, reason, then cards and everything else) as a rule the screenshot tools check.
- Why: E10 (medium: hierarchy; visual impact should match gameplay impact), G1 on the game-feel page (strong in its setting: feedback that hides the key signal lowers felt competence).
- Moves: F.
- Measure: in the one-read test (P5), can he say which of two Mistakes cost more without reading the numbers.
- Size: small. Kind: NEW.
- Already there?: the chip label carries the BB ("Mistake −2.3 BB") on one scale of four words; whether size or emphasis varies with cost is unknown. This changes presentation only; the grade and the number stay as computed.

#### GD-97. If a praise class is ever added, define it by rule, and do not rescale to comfort
- What: A note for the design file more than a build. Chess.com added Brilliant and Great by explicit rules and re-scaled accuracy to be less discouraging. The first is compatible with the hard rules if the rule is about the decision (for example "Great: the only play within 1.5 BB, found at first sight on a spot type he used to miss"). The second, rescaling a score so it reads kinder, is not, and should not be copied.
- Why: E8 (strong as practice, no evidence on effect), E2 (praise sparingly; feedback about the task).
- Moves: A (grades he can trust), F.
- Measure: if built, first-sight accuracy on the spot types that earned the label against matched types that did not.
- Size: small. Kind: NEW, optional.
- Already there?: four words (Best, Fine, Mistake, Not graded); no praise class above Best.

#### GD-98. Six clarity items once per release
- What: The three PXI Progress Feedback items and the three Goals and Rules items (E12), 7-point, after a release that changed feedback or Home.
- Why: E12 (strong as an instrument).
- Moves: F gauge.
- Measure: change in the two construct means across releases, read beside P5's hit rate.
- Size: small. Kind: MEASURE FIRST.
- Already there?: the consult proposed PXI challenge and mastery items; these six are not in it.

### Duolingo (from `cases/duolingo.md`)
Proposal (Claude's, for the owner to decide). None of these repeat GD-01 to GD-35 in the test case's proposal list.

#### GD-99. One retry with one clue
- What: after a graded miss, offer "try once more" with a single clue line before showing the answer. The first try keeps its grade; the retry is logged apart and earns nothing.
- Why: Duolingo Chess's escalating hints [D8][D9] (weak: no result published); matches Chess.com's Retry in Game Review (see `cases/chess-puzzle-trainers.md`). Failure then success is rated highest (library 3.F13, medium).
- Moves: C.1 (learning from a miss), F.1 (feedback that stays).
- Measure: re-miss rate on the same spot type 7+ days later, retry-used versus not.
- Size: small. Kind: NEW.
- Already there?: the log lists retry code in six files, but whether a clue-first retry exists after a graded miss is unknown.

#### GD-100. Guided-to-open rungs
- What: on each stage's first rungs show two candidate plays; on later rungs show the full menu. The rung card says which form it is.
- Why: Duolingo Chess's guided-to-open order [D8] (weak); GTO Wizard's Simple / Grouped / Standard difficulty does the same thing (see `cases/gto-wizard-and-poker-trainers.md`) (medium: two products converge).
- Moves: C.2 (one path), F (legible to a beginner).
- Measure: first-sight right rate on a rung's first ten spots in each form; time per decision.
- Size: medium. Kind: NEW.
- Already there?: the app has a "grouped / difficulty" notion in 12 files; whether it steps by rung is unknown.

#### GD-101. Play-through mode beside stop-on-miss
- What: a table mode where no grade interrupts the hand; all grades arrive in one review at hand end. Offer it as a named choice beside the current behaviour.
- Why: Video Call's rule that the partner does not correct mid-call [D6] (weak, design rationale only); GTO Wizard offers both "pause after mistake" and uninterrupted play.
- Moves: F.1.
- Measure: voluntary continuation (GD-02) and Why-open rate in each mode.
- Size: small. Kind: MEASURE FIRST.
- Already there?: unknown.

#### GD-102. A year (or month) in review with a style, not a rank
- What: a recap page from the ledger: decisions graded, the three leaks closed, the spot he improved most, and one "style" line drawn from his data (for example "river caller turned river folder"). No sharing prize.
- Why: Duolingo found rank-only recaps were shared mostly by the top 10% and that a style gave everyone a headline [D14] (medium for the pattern, no figures).
- Moves: F (rating card answers "am I getting better").
- Measure: does he open it twice; one question, "did anything here surprise you?"
- Size: medium. Kind: NEW.
- Already there?: "recap" appears in six code files (hand and table recaps); a period recap is unknown.

#### GD-103. State-only home-screen tile
- What: if the PWA gets a widget or badge, it shows two facts only: today's step done or not, and days this week. One drawing per state; no change by hour.
- Why: the widget's value was "simply reminding a learner of their current streak, and whether or not it's at risk" [D15] (weak-medium: no figure, selection likely).
- Moves: F.2.
- Measure: days active per week before and after.
- Size: small. Kind: NEW.
- Already there?: unknown.

#### GD-104. Fake it on one device first
- What: adopt the rule for any social or rival feature: build a local-only version with scripted "friends" and get his reaction before any server work.
- Why: Friend Streak's first prototype [D13] (medium as process advice from the team that shipped it).
- Moves: process, all phases.
- Measure: features killed before server work.
- Size: small. Kind: NEW (process).
- Already there?: rivals are already local; this is a rule for what comes next.

#### GD-105. Say what a change removes
- What: each release note that he sees names one thing the change costs, in a line.
- Why: the path post named its own costs [D3]; the energy change did not match its own announcement and drew the largest protest [D12] (weak: two cases).
- Moves: F.
- Measure: "this version or the last?" (GD-04) answers after releases with and without the line.
- Size: small. Kind: NEW (process).
- Already there?: unknown.

### Chess puzzle trainers (Lichess, Chess.com, Chessable, ChessTempo) (from `cases/chess-puzzle-trainers.md`)
Proposal (Claude's, for the owner to decide). None repeat GD-01 to GD-35.

#### GD-106. Count a drilled spot less than a cold one
- What: weight each rated result by how much the setting gave away. A spot inside a named leak drill or a single-street drill counts at a reduced weight on a right answer (start at 0.2 to 0.7, as Lichess does); a spot met first at the table or in the mixed daily set counts in full.
- Why: Lichess's theme weights [C12] (medium: shipped at scale by the system the app's rating is modelled on; no effect study).
- Moves: B.3 (rating truth), C (farming).
- Measure: gap between drill right-rate and check-up right-rate on the same spot types; GD-11's share of rating gain from mastered spots.
- Size: medium. Kind: MEASURE FIRST (first log what share of rating gain comes from named drills).
- Already there?: unknown. The rating uses Glicko-2 with spot ratings; no sign in the roadmap of weighting by context.

#### GD-107. Fixed class table, published
- What: show the grade classes as one small table with their BB or pot-share cut-offs, the same on every screen, and link it from every chip. Praise classes, if any, are defined by separate stated rules and never by loosening a cut-off.
- Why: Chess.com publishes its expected-points table [C13]; GTO Wizard does not publish its "significant" threshold and that is a noted gap (see its case). (medium)
- Moves: A (a grade he believes), F.3 (terms with a meaning one tap away).
- Measure: v13-face "terms with no meaning within one tap" count.
- Size: small. Kind: FIX if the cut-offs are not shown anywhere today.
- Already there?: green chips and +BB results exist; whether the cut-offs are published in-app is unknown.

#### GD-108. A rare, rule-based praise class
- What: one extra mark for a right answer on a spot whose own rating sits well above his (for example 200+), or a right fold of a strong hand. Stated rule, no easing by level, expected under 3% of decisions.
- Why: Brilliant and Great are Chess.com's most talked-about classes [C13][C14] (weak: no number). Rewards should be competence feedback (library 4.F13, medium).
- Moves: F.1, C.
- Measure: share of decisions marked; whether he opens the Why on marked decisions.
- Size: small. Kind: NEW.
- Already there?: one code file mentions a "great" or "brilliant" style mark; scope unknown.

#### GD-109. Key-moments review
- What: after a table session, review opens on the three decisions that cost the most BB plus the best one, each with Retry before the answer. The full list stays one tap away.
- Why: Game Review's key-moments walk and Retry [C14] (medium: shipped pattern); end of session shapes memory (library 4.F19).
- Moves: F.4 (the why he rereads), C.
- Measure: share of sessions where review is opened; re-miss rate on reviewed spots.
- Size: medium. Kind: NEW.
- Already there?: replay rows with verdict and reason exist; a top-moments entry with retry is unknown.

#### GD-110. Storm-style clock for the unrated speed mode
- What: if the unrated speed mode exists or is built (GD-34), give it Storm's economy: a fixed clock, a miss costs seconds, a run of right answers adds seconds, and report the average of the last five runs, not the best.
- Why: Lichess Storm constants [C8]; Serper on averages [C22] (medium for the design, weak for learning value).
- Moves: C (warm-up), F.
- Measure: avoidance share (GD-10); first-sight right rate in the next rated set after a speed run.
- Size: medium. Kind: NEW.
- Already there?: two code files mention an unrated or speed mode; details unknown.

#### GD-111. Player-set difficulty as an offset
- What: one three-way control (easier / normal / harder) that shifts the target spot rating by a fixed amount each way, shown in rating points. The rating maths is unchanged.
- Why: Lichess's five levels [C9] (medium). Autonomy supports enjoyment (library 3.F1).
- Moves: C.1.
- Measure: which setting he uses; right rate and continuation in each (and the easiness-leak check, GD-03).
- Size: small. Kind: NEW.
- Already there?: edge serving aims at 70 to 85%; a player control is unknown.

#### GD-112. Thumbs on each spot
- What: after the Why, an optional up or down on the spot. Down-voted spots go to a review list for the maker, not out of his rating.
- Why: Lichess's popularity score drives its quality tiers [C1] (medium).
- Moves: A (finds answers he does not believe).
- Measure: down-votes per 100 spots, by spot family.
- Size: small. Kind: NEW.
- Already there?: unknown.

#### GD-113. Schedule the decision, not the hand
- What: when a miss is re-queued, queue that single decision point with its own interval ladder (the 4 hours to 6 months ladder is a ready default), and cap the daily due list so it cannot grow without limit.
- Why: MoveTrainer's per-move timers [C5]; the uncapped queue is the standing complaint (weak-medium).
- Moves: C.1 (spaced misses).
- Measure: due-list size over time; delayed first-try accuracy (GD-01).
- Size: medium. Kind: MEASURE FIRST (log the current due-list size first).
- Already there?: spaced misses exist per the roadmap; granularity and cap unknown.

### GTO Wizard and other poker trainers (from `cases/gto-wizard-and-poker-trainers.md`)
Proposal (Claude's, for the owner to decide). None repeat GD-01 to GD-35.

#### GD-114. Grade by cost only, and say so where rivals do not
- What: keep classes tied only to BB (or pot-share) cost. Where the solved answer mixes, any action in the mix with near-zero cost gets the top class. Put one line in the class table: "a rare play that costs nothing is not a mistake here."
- Why: GTO Wizard's 3.5% frequency rule and Postflop+'s equal-EV "OK" versus "Perfect" are the clearest recurring complaint [G11][G15] (medium: vendor rule fetched, complaints from store reviews).
- Moves: A (a grade he believes).
- Measure: count of graded decisions where the class is worse than top and the cost is under the noise floor. Target 0.
- Size: small. Kind: FIX if any such decision exists; else KEEP and state it.
- Already there?: the roadmap says decisions are scored by BB cost; whether a frequency rule leaks in anywhere is unknown.

#### GD-115. Cost shown as BB and as share of the pot
- What: the result chip shows the cost in BB, with the share of the pot in small type beside it.
- Why: GTO Wizard added pot-share because BB alone over-weights big pots [G11] (medium, vendor rationale).
- Moves: F.1.
- Measure: reading-gauge score on the chip; whether he can say which of two mistakes was worse.
- Size: small. Kind: NEW.
- Already there?: BB on the chip exists; pot share unknown.

#### GD-116. "How often?" input for mixed spots
- What: on spots where the answer is a real mix, offer a slider or three buttons ("rarely / about half / mostly") instead of a single action, graded by the BB cost of the stated frequency.
- Why: GTO Wizard's Frequency input [G8] (weak: no result published). It removes the die and the "I guessed the wrong side of a mix" feeling.
- Moves: C (depth without false misses), A.
- Measure: share of misses that fall on mixed spots, before and after.
- Size: medium. Kind: MEASURE FIRST (count how many of his misses are on mixed spots today).
- Already there?: fifteen code files mention RNG or dice; a frequency answer is unknown.

#### GD-117. Strip noise actions before a spot can grade him
- What: at bake time, drop actions under a set frequency (say 1%) whose removal changes EV by less than the noise floor, and re-normalise. Log how many spots changed.
- Why: GTO Wizard's own December 2026 clean-up of "tiny mixed bets" [G7] (medium).
- Moves: A, D.
- Measure: spots whose top class set shrinks; down-votes on spots (see chess case P7).
- Size: medium. Kind: MEASURE FIRST.
- Already there?: unknown.

#### GD-118. One spot of the week, six sides
- What: each week one spot from his biggest open leak, on a fixed card: the coach's sentence, the picture of both ranges, ten drilled variations, the rule it teaches, and a "what would change this?" question. Nothing is won for finishing.
- Why: Spot of the Week's shape [G13] (weak: launched a month ago, no result).
- Moves: C (closing a leak), F.2 (same place every time).
- Measure: that leak's BB per 100 decisions in the following two check-ups.
- Size: medium. Kind: NEW.
- Already there?: SPEC mentions a daily or weekly spot idea in two files; status unknown.

#### GD-119. Name the modes: Full hand, Street, Spot
- What: three named entry points with fixed behaviour: Full hand (table), Street (one street of many hands), Spot (one decision, instant redeal). Each says whether it is rated.
- Why: GTO Wizard's mode names are the category's shared vocabulary [G8] (medium). A player arriving from any other trainer already knows them.
- Moves: F.3 (plain words), F.2.
- Measure: v13-face persona can say what each mode is for.
- Size: small. Kind: NEW.
- Already there?: table hands and drills exist; naming is the owner's call.

#### GD-120. Line under the answer: what the pool does differently
- What: where the Table answer differs from the Balanced answer, one sentence states the difference and its size ("against this table, betting earns 0.4 BB more because they call too much").
- Why: the standing complaint that solver trainers teach balanced play and give no reasons [G12][G16][G18] (medium as a market gap, weak as evidence of effect).
- Moves: F.3, C.
- Measure: Why-open rate; re-miss rate on spots where the two answers differ.
- Size: medium. Kind: NEW.
- Already there?: both answers and a Why exist; a stated difference line is unknown.

### Balatro (from `cases/balatro.md`)
Proposal (Claude's, for the owner to decide). None repeat GD-01 to GD-35; the sequential grade reveal (consult section 3e, GD-19) is not re-proposed.

#### GD-121. The table names his hand for him
- What: a small live label by his cards that names what he holds on each street in card-room words ("top pair, weak kicker", "flush draw + gutshot", "nothing yet"). It can be switched to "quiz me" on the rungs that teach hand reading.
- Why: Balatro removes hand reading as a barrier by doing it for the player; the designer chose poker for its familiar words [B8][B10] (medium: maker's stated reasons, one hit game).
- Moves: F (legible to a beginner), C stage 1.
- Measure: time per decision and first-sight right rate for a new-player persona with and without the label.
- Size: small. Kind: NEW.
- Already there?: unknown. Stage 1 teaches naming hand strength; a live label is not mentioned in the roadmap.

#### GD-122. Points shown as two factors
- What: when a right answer earns rating or daily progress, show it as two visible factors: how hard the spot was × how cleanly he played it. Both factors come straight from numbers the rating already uses; nothing is invented or rounded up.
- Why: chips × mult (6.F15, medium). A product of two honest numbers shows why a hard spot answered right is worth more.
- Moves: F.1, B (the rating is understood).
- Measure: can he say, unprompted, why one right answer moved him more than another (v13-face persona question).
- Size: small. Kind: NEW.
- Already there?: the rating already weights by spot difficulty; whether the screen shows it is unknown.

#### GD-123. Twenty words, four lines
- What: a hard limit on every coach sentence, rule line and quest text: at most four lines and 20 words on the first face. Longer material goes behind "More". Add a script that counts.
- Why: LocalThunk's joker text rule [B8] (medium).
- Moves: F.3, READING gauge.
- Measure: count of first-face texts over the limit. Target 0.
- Size: small. Kind: FIX where texts exceed it.
- Already there?: the Why sheet is "head first, numbers under More"; a counted limit is unknown.

#### GD-124. Session tally that counts up
- What: at session end, the right decisions count up one at a time with a rising tone to the day's total, then the BB saved against his own average of a month ago. Counting only, never "N of M". Skippable; short when small.
- Why: sequential resolve (6.F15, medium); remembered enjoyment leans on the end (library 4.F19, medium). Fits the standing rule that reward wording counts up.
- Moves: F.1, F.2.
- Measure: voluntary continuation next session; "this version or the last?".
- Size: small. Kind: NEW.
- Already there?: a hand-end recap line and sound on earned beats exist; a counted session tally is unknown.

#### GD-125. A use-rate target for every optional feature
- What: for each optional thing (retry, hint, speed mode, quests, the Why sheet) write the expected use rate before building, then compare with the log monthly. A feature far under its target is cut or moved; far over means the default is wrong.
- Why: the skip mechanic's 15 to 25% target (2.F19); the three joker failure classes [B8] (medium).
- Moves: process; B (measure).
- Measure: features inside their band.
- Size: small. Kind: MEASURE FIRST.
- Already there?: unknown.

#### GD-126. One reserved effect
- What: pick one sound and one visual and reserve them for a single rare event (a right answer on a spot rated well above him, or passing a stage exam). Never reuse them.
- Why: fire only on large scores (2.F8); Diablo's reserved drop sound (library 6.F16) (medium: two makers).
- Moves: F.1.
- Measure: how often it fires per week (target: rare, under a few times); his answer to "what felt good?".
- Size: small. Kind: NEW.
- Already there?: sound and haptics on earned beats shipped (v118); whether one is reserved is unknown.

### Poker clients (PokerStars, GGPoker, social poker apps, and the "recreational" rooms) (from `cases/poker-clients.md`)
Proposal (Claude's, for the owner to decide). None repeat GD-01 to GD-35. Nothing here is for use while a real-money client is open.

#### GD-127. Decisions per minute, with fast-fold as the lever
- What: log graded decisions per minute of table play. Then make "next hand at once after my fold" the default at the practice table (bots finish unseen; his last result stays on screen as it does now), and compare.
- Why: fast-fold gives up to four times the hands per hour [K1, fetched]; shorter clocks gave about 9% [K8, fetched] (strong that it raises volume: every large room adopted it; nothing published on learning).
- Moves: F (frictionless), C (more first-sight decisions per session).
- Measure: graded decisions per minute before and after; first-sight right rate must not fall (the easiness and speed check).
- Size: medium. Kind: MEASURE FIRST.
- Already there?: auto-folds and swipe-to-fold exist and feedback now persists after a fold (v112); whether the next hand deals instantly after his fold is unknown.

#### GD-128. A wait budget for bots
- What: a written rule that no bot action takes longer than a set time on screen (for example 0.6 s each, 2 s total between his decisions), with a test that fails the build when exceeded.
- Why: PokerStars cut its clocks because waiting on simple decisions was the drag [K8]; under 100 ms feels instant and 100 to 500 ms suits frequent animation (library 6.F6, 6.F7) (medium).
- Moves: F, table rules.
- Measure: median and worst gap between his decisions, from the log.
- Size: small. Kind: MEASURE FIRST.
- Already there?: table layout has written rules and a test harness; a timing rule is unknown.

#### GD-129. Rival faces that show how they play
- What: each bot's face takes one of a small set of expressions that maps to its style class (for example loose-passive, maniac, tight), learned only from hands he has seen against it, and updating as he sees more. Tapping the face says the class in words.
- Why: Run It Once's dynamic avatars: eight groups from three stats, shown by expression [K6, fetched] (medium: shipped design with a stated rationale; no outcome data).
- Moves: C stage 1 ("spot who's who"), F (rivals with faces), Fantasy.
- Measure: a read quiz: can he name a rival's class from the face and then from play; BB lost against each class over time.
- Size: medium. Kind: NEW.
- Already there?: rivals have faces and the pool has player types; whether the face encodes the type is unknown.

#### GD-130. Four-colour deck on by default, and count misreads
- What: ship the four-colour deck as the default with a one-tap switch, and tag any miss where the answer turned on a flush or flush draw. Compare misread-type misses between deck styles.
- Why: standard option in every client; partypoker added it in its recreational overhaul [K10, fetched]; Balatro ships a high-contrast deck (see its case) (medium by convergence; no study).
- Moves: F, A (misses that are reading errors are not poker errors).
- Measure: share of misses on flush-dependent spots, by deck style.
- Size: small. Kind: MEASURE FIRST.
- Already there?: one code file mentions a four-colour deck; default and logging unknown.

#### GD-131. A kept hand
- What: let him pin a hand he played well into a small gallery (the board, his line, the grade, the one-sentence why). At most a few per week. No sharing reward.
- Why: GGPoker's Hand Moments turn a hand into a keepsake [K20, fetched] (weak: no number). It gives Expression a small, honest outlet: he chooses what he is proud of; the grade does not change.
- Moves: F.4 (the why he rereads).
- Measure: does he pin; does he reopen pinned hands.
- Size: small. Kind: NEW.
- Already there?: hand sharing appears in 13 code files; a personal gallery is unknown.

#### GD-132. Completion rate as a kill rule for quests
- What: log each quest type's completion rate. Any type finished less than half the time over a month is cut or rewritten; none is replaced by a harder personalised target.
- Why: PokerStars removed personalised challenges after three-quarters went unfinished and players called them opaque [K15, fetched] (medium: one operator, a stated number and a reversal).
- Moves: F.2, the reward audit.
- Measure: completion rate per quest type; share of quests completed on already-mastered spots (GD-11).
- Size: small. Kind: MEASURE FIRST.
- Already there?: quests exist; completion logging unknown.

#### GD-133. Where the BB goes: by hand and by seat
- What: two pictures from the ledger: BB lost to mistakes by starting-hand group and by seat. Mistake cost only, never card results, so it cannot flatter.
- Why: PokerCraft's hole-card and position views are its most-cited features [K20, fetched] (weak-medium). The trainer's version is cleaner because it uses decision cost.
- Moves: C (pick the next leak), F.
- Measure: does the next leak he picks match the biggest cell.
- Size: medium. Kind: NEW.
- Already there?: a leak card exists; these two cuts are unknown.
