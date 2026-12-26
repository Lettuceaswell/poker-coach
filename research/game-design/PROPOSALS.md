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
