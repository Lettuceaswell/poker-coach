# ROADMAP: the one path to the high score

Written 2026-12-10 (planning only, no build). This is the first file to read. It sits above `TODO.md` (the live Now / Next / Later list), `heal/` (the current build plan), `COMPARISON.md` (the solver scoreboard) and the frozen gauges in `tools/score/`. When they disagree, this file wins and the other one gets fixed.

## The pillars: what this app is about (GD-71, 2026-12-26; Levi can strike or reword any line)
Drawn only from Levi's own rules. A feature that fails a test, or does what the last column refuses, doesn't get built.

| Pillar | The test | What we refuse |
|---|---|---|
| **The grade is the truth** | Would this number be the same if the cards had fallen the other way? | A softened grade; an answer the solver doesn't trust; the pot speaking louder than the play |
| **Rewards mark learning** | Which right answer earned this? | Rewards for showing up, time spent, or luck |
| **One next step** | From a cold open, is the next thing obvious? | A menu of equal choices; a next step when today is done |
| **Plain at the bottom, true to the top** | Is the Stage 1 sentence still true at Stage 5? | A simplification he has to unlearn |
| **It is poker on felt** | Does this look like a hand at his table? | Quiz cards; use during live play; typing in hands |

Check (GD-72): in the next swarm or verify phase, three blind reviewers use the build for ten minutes and write down what it is about. A pillar fewer than two of them name isn't delivered yet.

## 1. The high score

**The high score is Levi's Table Rating: one number that climbs as his decisions get better, the way a chess puzzle rating does.**

- **What's graded:** every first-sight decision he makes in the app (table hands, drills, check-ups), scored by what it cost in BB against the app's answer. The cards that fell don't count. Assisted decisions (coach showing) and auto-folds never count.
- **Why decisions and not results:** his real ClubWPT results can't be the score. He won't type hands in, and NLHE swings so much (about 90 BB per 100 hands) that proving a +5 BB/100 edge takes about 125,000 hands. Grading each decision against a solved answer takes the luck out, which is how GTO Wizard's trainer scores players.
- **How it's computed:** Glicko-2 (the open rating maths Lichess uses for puzzles). Each spot also gets its own rating, from how often players miss it, so a hard spot answered right moves him more than an easy one. One wrong click doesn't crater it, and the rating comes with a "how sure" band.
- **What keeps it honest:**
  - **Held-out check-ups.** About 20 fixed spots a week that never show up in drills, so a rising number can't just mean he memorised the drills (AUDIT #3).
  - **Only trusted answers grade him.** A spot behind the trust gate ("not trusted here yet") doesn't move the rating.
  - **Two ratings, never mixed:** a **Table** rating (vs this table, the main one) and a **Balanced** rating (vs the solver), per the CLAUDE.md rule.

### The climb: six stages, each with an exam (Steps Method shape)
Like the Dutch chess Steps Method, each stage is a short exam he passes, not time served. The rating says where he is. The exam says he's ready to move up.

| Stage | Plain name | He can... | Exam to leave it (thresholds frozen in phase B, not invented here) |
|---|---|---|---|
| 0 | New | play hands and get graded | finish the placement test |
| 1 | Floor | name hand strength, play the right hands by seat, count outs, spot who's who | floor rungs passed; check-up beats the one-button baseline |
| 2 | Not losing | stop paying the loose table: no big postflop leak open | check-up costs ≤ the Stage-2 bar in BB per 100 decisions; top 3 leaks closed |
| 3 | **Crushing the loose table** | win big pots vs stations, maniacs and passive players, multiway too | Table rating ≥ Stage-3 bar; all 7 leak types closed; river check-up passes |
| 4 | Solid vs good players | play close to Balanced when the table isn't soft | Balanced rating ≥ Stage-4 bar on the Balanced check-up |
| 5 | Beats thinking players | beat opponents who adjust to him | wins vs adaptive (node-locked) villains in the Lab, with a CI above 0 |

**Stage 3 is the end goal for now.** That's his real game (CLAUDE.md: loose games first, pros much later). Stages 4 and 5 are the ceiling the design has to leave room for. The simple version taught at Stage 1 has to stay true at Stage 5.

## 2. What the high score depends on (the critical path)
The rating can only be as true as the answers it grades against. So the order is fixed:

```
A. TRUTH ──► B. MEASURE ──► C. CLIMB ──► (Stage 3 reachable)
   │                                     ▲
   └──────────── D. DEPTH (solver) ──────┘──► E. CEILING (Stages 4–5)
```

### Phase A: Truth (answers he can trust). *In progress as HEAL.*
1. Finish HEAL Wave 2 (`heal/HANDOFF.md` steps 1–3): DECIDER sendback, WIRE Phase B, ship.
2. **The river model** (AUDIT top-1; only 3 of 8 sourced claims pass). Fix how the pool plays the river: passive players' river raises are mostly value, maniacs barrel bluffs, stations call value bets. Then open the trust gate wherever a claim passes. This is the biggest truth gap, because the river is where loose-game money changes hands.
3. Re-run the pool preflop solves at the stake-keyed rake cap, limp-aware (fixes B-085, the withheld first-in answers, and the 31.6% of his flops that start off-tree after pool limps).
4. HEAL Wave 3, **W3-SAFE and W3-TABLE only**. W3-DEPTH moves to phase D.
- **Done when:** claims passing ≥ 6 of 8, no answer shown that the engine doesn't believe (AUDIT #7–9), the HEAL verify pass is clean.

### Phase B: Measure (the high score exists). *Done 2026-12-15 except step 5 (the real-phone check, Levi's 10 minutes).* B.1 v63, B.2-B.4 v66-v68 (Table Rating, placement, weekly held-out check-up, exams frozen in `js/exams.js` from gauge v9). The Balanced track exists in `js/rating.js` but has no rated Balanced set yet (phase E).
1. **Counting defaults** (AUDIT #1): if his phone has the coach on, nothing counts. Show "N decisions not counted: coach was on" and fix the default.
2. **The weekly check-up** (held-out, about 20 loose-game postflop spots, trusted spots only). A new feature, so it goes through a Feature Swipe first.
3. **The Table Rating + Balanced Rating** (Glicko-2, spot ratings seeded from simulated learners) replace the scattered progress numbers. One number on home, plus its trend.
4. **Freeze the stage exams.** Thresholds come from simulated learners and the one-button baseline, written into a new frozen gauge (`tools/score/v9`, the "climb gauge") before anything climbs it. This is the Zenith rule: freeze the gauge first, then optimise.
5. **The real-phone check** (AUDIT #5): bench.html numbers and 3 screenshots from his iPhone 17e. This is the only step that needs about 10 minutes of Levi's time.
- **Done when:** home shows "Table Rating 1240 ±80 · Stage 1 · next: the floor exam", and every number on every screen comes from the ledger.

### Phase C: Climb (the app steers him up the stages)
1. *(Shipped 2026-12-15, v69: tools/edge-test.js.)* **Serve at the edge:** Today picks spots whose rating sits just above his, aiming for 70–85% right (desirable difficulty, the same matching Lichess uses for puzzles). Spaced misses and interleaving stay.
2. *(First step shipped 2026-12-15, v70: the stage exits run through the exams, one ladder on Home.)* **One path, like Duolingo's 2022 redesign:** the Ladder becomes the stage path (floor rungs first, with test-out), and Concepts, drills and lessons hang off its rungs instead of sitting as separate rooms. Screens that serve no stage get cut or folded in (AUDIT #24: 63 modules, Analysis has 8 tabs).
3. **Prove transfer:** does a leak get cheaper at the table after its drill set turns strong? (AUDIT #4)
- **Done when:** a simulated improving learner reaches Stage 3 on the frozen climb gauge, a stagnant one doesn't, and none of it can be farmed with one button. *(Gauge v9, 2026-12-15: improver passes exam 3 in 60% of 60-day runs, stagnant / one-button / memoriser / habits 0%. Holds for the rating exams; the stage path (C.2) still to build.)*

### Phase D: Depth (the solver, as the engine under the ratings)
`COMPARISON.md` stays the scoreboard against the commercial tools, but its levers are now ranked by how much they move the rating's truth at his table:
1. Rake-aware postflop solver, then re-solve the flop library under a new spec hash. *(Solver done 2026-12-14; library v2 shipped as the app's library 2026-12-14.)*
2. More ClubWPT flops per line (frequency-ranked), plus the limp lines. *(2026-12-25: the river-aware v3 recipe became affordable: a native core runs one solve on every core, byte-equal to the JS solver, about 180 single-raised or 45 limped flops a night, was 65 and 4. Gauge v21-native; pilot nights in `tools/native/night.mjs`.)*
3. Balanced flop/turn on the same size menu (B-258, behind the 2.0 s speed gate), 3-way flop solves for common loose spots.
4. Then the full-strength items: 50/200 BB depths, more preflop sizes, deeper trees.
- "Beat GTO Wizard everywhere" stays the long ambition (CLAUDE.md). It's pursued by D only where it serves A, or where it opens Stages 4–5.

### Phase E: Ceiling (Stages 4–5)
Balanced check-up and rating, the "thinking players" layer (Lab node lock reachable from rungs, villains locked to the pool model, then villains that adapt), and a GTO bot table mode.

### Phase F: Face (frictionless, added 2026-12-16)
The North Star now asks for *frictionless*, *dopamine maxed*, *teaches better than Duolingo* and *feels better than PokerStars*. The engine is deep (phases A, B, D), but the 2026-12-16 playtest (PLAYTEST.md notes 1–6) shows the layer he touches every visit losing what the engine earns. A rating can only climb through feedback he actually sees, so F feeds C. It runs as its own lane next to A: front-end files, not the engine.

**Where the leverage is, biggest first** (each names the number it moves):
1. **Feedback that stays** (note 1). Every gain in the Table Rating goes through immediate, specific feedback (Hattie & Timperley 2007; Kluger & DeNisi 1996 add that feedback about the task helps while feedback aimed at the person can hurt, so the chip grades the decision, never him). His result vanished in 0.15 s after a fold, at his turn, at showdown and under auto-folds. *Moves: graded results he actually sees per decision (was near 0 after folds).* **Shipped 2026-12-16 (v112).**
2. **Home = today's one step, in the same place every time** (notes 3, 5, 6). About 14 entry points and a rating card holding 6 unframed concepts, so he chooses before he plays. Fixed routines in a stable context are what turn practice into a habit (Wood & Neal 2007; Lally et al. 2010: about 66 days median). Choice overload is real but conditional (Chernev et al. 2015 meta-analysis: it depends on the task and on how hard the options are to compare), so it's *speculative* as the main cause; the fixed routine is the stronger reason. Duolingo's 2022 single path is the working model. Home gets its own design (not a table Look), from compared mockups Levi picks. The rating card answers his three questions (how am I doing, what is today, why it raises my number), each concept with its one-line meaning, and counts up ("18 right"). *Moves: frictionless gauge (below), taps from cold open to first graded decision.* **Shipped 2026-12-17 (v114): Levi's pick, Table Road + path + the after-session moment; v13-face 31 of 33 rows (was 2), P1 6.4 (was 4.0, target 8). v115 critique round: P1 7.4.**
3. **Plain words for the two answers** (note 4). "vs this table" appears about 110 times and means nothing to a new player. One constant, a plain pair Levi picks (Feature Swipe), shown where the two answers differ, plus a one-tap meaning. *Moves: new-player comprehension.*
4. **The "why" he read is the "why" he rereads** (note 2). Save the live Why / coach-pane text with the decision, so the replay shows what he saw. Rereading your own explained mistakes is retrieval plus feedback on the spot that cost you. *Moves: replay steps with a full reason (6-max postflop has none today).*
5. **Settings in groups, the panels on the same face** (note 3). Settings' 17 rows into Game / Coach / Look / Training / Data, the Stage test setting hidden. Ladder, Quiz and Lessons get home's design and the READING gauge. *Moves: READING score per screen.*

**The gauge, frozen before any F build past step 1** (`tools/score/v13-face/`, the Zenith rule): per screen (Home, Ladder, Quiz, Lessons, Settings, Review), at 430x932 and 1366x768:
- new-player persona (3 independent reviewers, median) answers his three questions unprompted after one read;
- choices on Home's first screen that aren't the next step, and taps from cold open to the first graded decision (target 1);
- terms on screen with no meaning within one tap (target 0);
- READING-GAUGE.md score;
- a dopamine-audit read: does each reward point at the learning (earned, visible progress), not just activity.
- **Done when:** every screen scores at least 8 of 10 on the persona median, Home's first screen offers one next step, and Levi has picked Home's design from compared mockups.

~~Leave alone: the table and its Looks (Levi, 2026-12-16).~~ Reversed by Levi 2026-12-17: "make every screen in the entire app cohesive with the home page … we don't need multiple looks anymore."
7. **Spots feel like poker** (swarm round 5, v171, 2026-12-22). Every practice spot is a hand on the felt, the coach says one sentence, and Home + More went from 40 buttons to 11 (`deletion-log.md`). *Moves: v13-face choices on Home; next swarm's "what did I do wrong?" answered in one read.*
6. **One app, one look** (backtrack, 2026-12-17). The design system itself was the root: DESIGN.md was Linear and Home alone was a game. Now the navy jewel is the app: one look, a blue felt table, a face for every player, BB and % on every bet. *Moves: gauge v15-one (`tools/score/v15-one/`): screens a blind reviewer calls "the same app as Home" (baseline: Home alone).* **Shipped 2026-12-17 (v120).** Phase A stays the critical path for truth; F never changes a grade, a number or a store.

## 3. How work gets picked (Shape Up, not a backlog)
- **No growing backlog.** `TODO.md` holds only Now (the current phase's next 3–5 steps), Next (the following phase) and Later (one line per phase D–E item). Anything else lives in `research/archive/` or the swarm backlog and has to be pitched again to come back. Old ideas that matter come back on their own.
- **Every piece of work names its phase and which number it moves:** the rating's truth (A), the rating existing (B), the climb (C), or a COMPARISON row (D/E). Work that moves none of them doesn't get built.
- **Bets are sized up front** (a lane, a night, a Zenith run), and each one runs against a gauge frozen before it starts.
- Tester swarm rounds are the verify step at the end of a phase, not a source of new work during one.

## 4. Where everything lives now
| File | Role |
|---|---|
| `ROADMAP.md` | this: the high score, the phases, the picking rule |
| `TODO.md` | Now / Next / Later only |
| `heal/HANDOFF.md`, `heal/PLAN.md` | phase A's build plan and decisions (until HEAL closes) |
| `COMPARISON.md` | solver and product scoreboard (phase D/E levers) |
| `SPEC.md` | Feature Swipe verdicts, including the rejected list |
| `CLUBWPT.md`, `SOLVE-SPEC.md`, `CONCEPTS.md` | his game, the stamped solve recipe, and the Concepts design |
| `LOG.md` | what exists and how to test it |
| `research/AUDIT-2026-12-05.md` | the 25 shortfalls (inputs to A–C) |
| `research/archive/TODO-2026-12-10.md` | the old TODO, verbatim: Zenith runs 2–8, swarm R1/R2 lists, old next steps |
| `tester-swarm/backlog.md` | B-items; HEAL owns the open ones |
| `tools/score/v2…v8` | frozen gauges from past runs; v9 (the climb gauge) is phase B's job |

## 5. Stolen from (and what we took)
- **Lichess puzzle rating / Glicko-2** (lichess.org/faq, glicko.net/glicko/glicko2.pdf): rate both the player and the problem, match problems to the player, show a confidence band.
- **Steps Method, Dutch chess curriculum** (stappenmethode.nl/en): stages ordered by dependency, each with a workbook exam.
- **Duolingo's single path (2022)** (blog.duolingo.com/new-duolingo-home-screen-design): one path instead of a tree, test-outs to skip ahead, everything hangs off the path.
- **GTO Wizard trainer scoring** (gtowizard.com): grade by EV lost per decision, not by results.
- **Shape Up, "Bets, not backlogs"** (basecamp.com/shapeup/2.1-chapter-07): drop the backlog, re-pitch, fixed-size bets.
- **Now / Next / Later roadmap** (prodpad.com/blog/invented-now-next-later-roadmap): three columns instead of dated lists.
- **Ericsson's expert-performance approach** (Ericsson & Smith 1991): measure skill on representative tasks held out from practice, which is where the check-up comes from.
- **Our own Zenith runs** (v2 36→77, v4 39→72, v6 29→83): freeze one gauge, then climb it. The climb gauge (v9) reuses that pattern.
