# HEAL — the plan that turns 192 open swarm items into a stronger app

Owner: the overseer session (judge, never builder). Base: main `c92d0d0` (v53). Written 2026-12-09 after Tester Swarm Round 03.
Sources: `tester-swarm/backlog.md` (B-001…B-260; 126 open from R1/R2 + 66 from R3), `tester-swarm/rounds/round-03/{triage,delta-map,LEAD-VERIFY}.md`, R2 `retro.md` + `triage-parts/LEAD-VERIFY.md`.

## 1. Diagnosis: why the app is "a strong grader with a weak teacher"

The 192 items are not 192 bugs. They come from **seven root causes**, and patching symptoms one by one is how three rounds piled up. Each root cause gets one structural fix, and each fix gets a permanent test so it can't come back.

| # | Root cause | Symptoms (examples) | Structural fix |
|---|---|---|---|
| R1 | **No single truth for basic facts.** Hand strength is named by 3 systems; grades use 12 words on 2 scales; each screen counts its own numbers. | Two pair called "a pair of sixes" (B-196), "medium" two pair → "fold two pair" (B-145), Progress 82% vs home 0/19 for one habit (B-195), 4 different BB/100s (B-132), 4 numbers for one win (B-158) | **One module per fact**: `handclass.js` (what he holds), `grade.js` scale (what a choice was worth), `ledger.js` (every count on every screen), `glossary.js` (what each word means). Screens only render. |
| R2 | **Leaks are defined by their right answer.** A leak's chances are only the spots where the pick is X, so every set has one right action. | Fold-everything closes the top leak (B-097), light-call sets Fold 87/87 (B-229), rung 3 always-Check 8/8 (B-111), constants land one under the bar (B-125), the next leak fines the habit just rewarded | **Leaks are defined by the decision type, both directions.** "Facing a flop/turn bet" scores calls *and* folds; a mirror over-fold leak; **contrast pairs**; and every score is shown against the **best one-button policy** on the same spots. |
| R3 | **The reason is chosen from the answer + opponent label, not from what decided it.** | "Calls too much and rarely bluffs" over Fold, Bet and Call (B-228), "bet thinner" on pot-size bets (B-200), "Both agree" when sizes differ (B-204), "the green option" (B-207), 0 of 24 tester rules fully true | **The Decider**: every graded spot computes {hand class, win % vs the hands that act this way, price needed, the read and how sure, players in pot, *the flip factor* — the one cue that would change the answer}. Reason, next-time line, contrast pairs and lesson links are all generated from it. |
| R4 | **Rules are stated as laws in separate rooms.** Ladder, Concepts, Why and leak lines each carry their own copy of a rule. | Bluffing stations: never / zero / "both agree" (B-238); value sizing taught 3 ways (B-250); rung 2 "raise TPGK" vs −15 BB checkpoint (B-127); thin value #1 leak vs "not advice" (B-243) | **One rules registry** (`data/rules.json`): each rule has `says`, `worksWhen`, `stopsWhen`, `nextLayer`, `proof` (sim value or solver basis). Ladder, Concepts, Whys, leak lines and drills quote rules by id. A test fails if two screens disagree or a rule lacks a boundary. |
| R5 | **The engine's answers are biased, and the labels claim more than the engine has.** | Bots fold the turn 74-90% (B-096); one-sided trust gate (B-098); stale baked drills, pick ≠ best row (B-197); Balanced "Fold 100%" with a flush (B-199); min-bet priced as all-in (B-101); unconverged flop shown as Balanced (B-211); "95% sure" = dice noise (B-256) | **Retune the pool to stated, tested targets**; make the trust gate two-sided; **rebuild every baked file with invariants** (pick = argmax or a labelled safer pick within 1 BB; reason BB = row BB); **a provenance mark on every answer** (solved / early solve / table model / rule of thumb); **a read-sensitivity check**: when the pick flips under a plausible change in how often they fold, the answer says "depends on the read" instead of a fake 95%. |
| R6 | **The app never changes as he climbs.** | Orbit "90% range" after hand 3 on a fresh install (B-248); day-1 Concepts starts on MDF (B-233); Ladder "rung 1 of 6, 0 done" for 14 days (B-241); practice never shows on home (B-240) | **A stage model (0-5) computed from his own play**, a **Climb strip** on home (leaks fixed N of 7, the current goal with its real bar, what unlocks next), and stage-gated surfaces. The simple layer stays true; deeper layers open. |
| R7 | **The floor and the ceiling are missing.** | No hands-to-play, position, outs, hand classes, opponent types or tilt on the ClubWPT path (B-232, B-235); no layer past the fish (B-249); Concepts is heads-up only (B-251) | **The Ladder is ordered by dependency** (floor first, with placement/test-out); new floor rungs; a "thinking players" top layer on the solver he already has (node lock to the pool, opponents that adapt). |

## 2. Principles every builder follows
1. **Truth before teaching.** Wave 1 fixes facts, numbers and the engine; Wave 2 teaches from them. Never write teaching text over a number you didn't verify.
2. **One source per fact.** If two screens show the same thing, they call the same function. New copies of logic are rejected at review.
3. **The simple version stays true.** Every rule shown at stage 0-2 carries its boundary ("against players who rarely bluff; not against maniacs"), or it isn't shown.
4. **Skill, not fold rate.** No "better", "closed", "%" or "passed" without the one-button baseline on the same spots beside it (or under the hood as a gate).
5. **Answer his questions in his words.** Did I win? Was that right? What do I do next time? Am I getting better? How much is this costing me? Which answer do I follow? Each has one home and one number.
6. **Honest labels.** Every answer says Balanced or vs this table (CLAUDE.md) and how solid it is.
7. Existing rules stay: green = the coach's pick (+ grade chips/+BB in reviews); swipe-to-fold stays; no runtime AI or paid APIs; Balanced and vs-table records never mix; table changes ship only with `node tools/table-shots.js` at 0 breaks in every look; no manual hand entry ever; postflop in loose games first.

## 3. Decisions (I decided all 59 open DECISION items; Levi delegated: "decide for yourself best fixes")
Default: the swarm lead's "My pick" (backlog.md DECISION table) **unless overridden below**. Every decision is recorded in SPEC.md by the lane that builds it.

Overrides and unifications:
- **B-228 (reason) → a, as the Decider** (R3 above): the reason names his hand class, win % vs the hands that act, the price, and the read only when the read flipped the answer. Plus a "next time" line generated from the flip factor (B-244 a).
- **B-229 → a+b**: contrast pairs as the set's backbone (same opponent/bet, one cue differs, opposite answers), and every leak set holds 30-50% "other answer" items. A constant policy must score ≤ 60% on any set, rung or checkpoint (tested).
- **B-230 → a**: the **skill line** = his accuracy minus the best one-button policy on the same spots, first-sight spots only, for "improved". Shown as "You: 7 of 10 · one-button: 5 of 10".
- **B-231 → a, built as a real stage model** (not a quiz): stage from hands played, graded spots, leaks closed and skill line. Gates: stage 0-1 hide Balanced mixes, Orbit math, calibration, MDF-first Concepts; stage 3+ show both answers with BB per option, sizes, range views; stage 4-5 open "thinking players". Climb strip on home. Not a full second app (c rejected: cost, and the gates give 80% of it).
- **B-097 → a+b**: two-sided facing-a-bet leak + mirror over-fold leak + close guard. **B-100 → a** (two close paths) **+ B-230's baseline gate**: a leak can't close unless the latest window also beats the one-button baseline on its spots.
- **B-096 → a**, with targets written in `tools/score/pool-targets.json` (per archetype × street × HU/multiway, labelled ASSUMPTION with sources), a test that the bots AND poolbr match them, before/after table in LOG. **B-259 → in scope (partial)**: table flop/turn values credit semi-bluff continuation for draws (equity-based heuristic, labelled). **B-256 → read-sensitivity check** (R5) replaces "95% sure" wording.
- **B-098 → a**; **B-238 → a until the B-096 retune is verified, then b** (bluffs vs stations shown only with the condition in words).
- **B-243 / B-116 → a**: a rung, leak or drill whose sim value doesn't clear 0 after the retune leaves the path and stops being graded; home never ranks an unproven exploit as #1. Re-price after B-096; whatever clears 0 comes back.
- **B-232 / B-247 → a**: dependency-ordered Ladder with placement from history. New floor rungs: hand strength classes; which hands to play at a loose 8-max table (by seat); position; outs and the 2/4 rule; who's who (opponent types, how to spot each, the default when unsure); stop-loss/tilt (a short rung, no grading). Then the existing exploit rungs, then sizing by hand strength, multiway, maniacs (call **and** when to raise, B-222), then thinking players.
- **B-249 → a, scoped**: a stage 4-5 "Thinking players" layer: Lab node lock reachable from rungs and Why, preset "lock villains to the pool model" (T18 idea B-260 partner), and a note on every vs-table answer that the model's villains don't adapt. Full adaptive-villain engine = later solver roadmap (logged in TODO).
- **B-246 → a**: win rate per 100 hands with a "how sure" range, in BB and in **buy-ins** (100 BB); optional stake setting turns it into dollars. **B-132 → a** (one unit: BB per 100 hands played). **B-185 → b** (rake shown).
- **B-258 → a, staged**: Balanced flop/turn on the same size menu (33/66/100 + all-in where speed allows) and with the 5% rake cap at ClubWPT, behind the speed gate (flop answer ≤ 2.0 s on the bench); if the gate fails, the size gap is labelled instead of blamed on the pool (B-204).
- **B-255 → a**: Balanced grades by EV loss where the solver gives EVs, frequency only as a tie-break; a 0-BB equilibrium play is never red.
- **B-188 / B-089 / B-085 → a (honest label + targeted fixes)**: preflop library/answers say "preflop solve with a simple postflop model"; obvious out-of-line rows go in a re-solve list for an overnight PC solve (not this session).
- **B-248 → a**: Orbit review and calibration off until stage 2, then a dismissible card, never a panel over Next. **B-128 → a** (real ClubWPT orbit counter).
- **B-252 → one scale of four words**: **Best · Fine (≤ ~1 BB or ≤10% pot) · Mistake (−N BB) · Not graded (why)**. "Wrong size" becomes "Mistake: size" (only when the size alone costs ≥ the mistake bar). Red means only Mistake on the grade layer (B-224).
- **B-123 → a**, **B-124 → b**, **B-155 → a**, **B-164 → a**, **B-154 → a**, **B-161 → a**, **B-130 → a**, **B-129 → a**, **B-136 → a**, **B-138 → a**, **B-125 → a**, **B-131 → a**, **B-135 → a**, **B-114 → a**, **B-115 → a**, **B-109 → a**, **B-105 → a**, **B-099 → c**, **B-004 → a (as the Fine band)**, **B-030 → b**, **B-035 → superseded by the Decider line**.
- PARK items (B-075…B-095, B-189…B-194, B-260): built when they fall inside a lane's files and are small; otherwise left in the backlog with a reason. B-260 (provenance tag) is **un-parked** — it is the honesty mark in R5.

## 4. Lanes, waves and file ownership
Each lane is one builder agent in its own worktree `~/Projects/poker-coach/lanes/heal/<lane>` on branch `heal/<lane>`, cut from the wave's base. Lanes own files; edits outside the owned files must be small, localized, and listed in the lane's NOTES. `js/app.js` is shared: lanes touch only the functions named in their brief and keep hunks small. I merge lanes in the order listed and resolve conflicts by sending the lane back, never by writing code.

### Wave 1: Truth (4 lanes in parallel, base c92d0d0)
| Lane | Owns | Items |
|---|---|---|
| **W1-HAND** · hand class | new `js/handclass.js`; `js/size-lesson.js`, `js/cards.js`; app.js `lineHand`/`boxHand` only; `tools/replay-explain-test.js` | B-196, B-110, B-145 (classifier half), B-141, B-168, B-227, B-206 (hand naming half), B-239 (the class list), B-226 ("medium" for hands) |
| **W1-POOL** · pool + engine truth | `js/bots.js`, `js/postflop/poolbr.js` (model, gate and pick logic, NOT reason text), `js/trust-gate.js`, `js/pool-answer.js`, `js/ranges.js`, `tools/score/pool-*`, new `tools/score/pool-targets.json` | B-096, B-098, B-238 (gate), B-259 (partial), B-256 (read-sensitivity), B-223, B-166, B-192, B-057 recheck, B-085 (cold-call guard) |
| **W1-LEDGER** · one ledger | new `js/ledger.js`; `js/progress.js`, `js/club-post.js`, `js/club-post-leaks.js`, `js/leakstate.js`, `js/analysis.js` (stats/leaks), `js/history.js` (cap/pinning), `js/skill.js` | B-097, B-099, B-100, B-102, B-103, B-112, B-119, B-120, B-126, B-129, B-132, B-142, B-149, B-150, B-162, B-171, B-177, B-195, B-198, B-007, B-209, B-210, B-230 (data), B-246 (data), B-114 (data), B-136 (data) |
| **W1-GRADE** · one grade scale | new `js/grade.js` (or `br-view.js` as the home), `js/br-view.js`, `js/postflop-coach.js`, `js/coach.js` (grading), `js/postflop/offtree.js`, `js/narrow-solved.js` | B-101, B-004, B-109, B-117, B-118, B-252, B-216, B-255, B-199, B-211 (mark), B-215 (chip mix wording), B-167, B-093, B-118, B-019 recheck |

Gate to merge Wave 1: every lane's tests + the shared suite (§5) + table-shots 0 breaks. Then the pool retune is re-checked by me with the pool gauges, and **all baked data is rebuilt once** (drills, items, lessons) on the merged engine by W2-CURRICULUM (so the Decider text lands in the same rebuild).

### Wave 2: Teach and climb (4 lanes in parallel, base = Wave 1 merged)
| Lane | Owns | Items |
|---|---|---|
| **W2-DECIDER** · reasons | new `js/decider.js`, `js/reason.js`, `data/rules.json` (registry, shared with CURRICULUM: DECIDER owns the schema, CURRICULUM adds rungs' rules); `js/explain.js`, `js/answers.js`, poolbr reason text, Why sheet render in app.js, `js/drill-coach.js`, `js/calib-coach.js` text | B-228, B-244, B-234, B-245, B-200, B-204, B-205, B-207, B-208, B-014, B-061, B-201, B-218, B-222 (text), B-242, B-250 (text), B-237, B-203, B-217, B-224, B-139, B-140, B-161, B-257, B-035, B-135 (line), B-260 |
| **W2-CURRICULUM** · ladder, sets, data | `js/club-post-ladder.js`, `js/ladder-ui.js`, `js/club-lessons.js`, `js/club-lessons-ui.js` (ladder/lesson parts), `js/concepts.js`, `js/quiz.js`, all `data/*.json` drill/lesson/items files and their `tools/build-*` builders, `js/drill-reads.js` | B-229, B-232, B-247, B-030, B-111, B-125, B-127, B-131, B-146, B-147, B-116, B-243, B-138, B-160, B-133, B-214, B-197, B-233, B-251, B-253, B-235, B-236 (definitions), B-084, B-108, B-113, B-221, B-222, B-250, B-238 (items) |
| **W2-CLIMB** · stages, home, words | new `js/stage.js`, `js/glossary.js`; home in app.js (`renderHome`/club home), `js/club-home.js`, `css/style.css` (home + glossary) | B-231, B-241 (placement UI), B-240, B-105, B-225, B-115 (UI), B-121, B-122, B-136 (UI), B-083, B-157, B-248, B-077, B-236 (tap-to-define), B-226, B-220, B-246 (UI), B-230 (UI), B-172, B-152 |
| **W2-SESSIONS** · daily sets | `js/today.js`, `js/club-post-drills.js`, `js/schedule.js`, `js/postflop-drills.js`, `js/drills.js`, set end screens | B-130, B-106, B-137, B-144, B-148, B-159, B-169, B-190, B-219, B-191, B-143, B-163, B-082, B-086 (stage 3+), B-075 |

### Wave 3: Table, safety, depth (3 lanes, base = Wave 2 merged)
| Lane | Owns | Items |
|---|---|---|
| **W3-TABLE** · table moments | app.js table functions, `css/style.css` table parts, `js/keys.js`, `js/desk.js` | B-107, B-202, B-212, B-158, B-104, B-123, B-124, B-155, B-156, B-164, B-165, B-092, B-173, B-174, B-175, B-176, B-182, B-181, B-183, B-184, B-154, B-189, B-185, B-076, B-090, B-134, B-128, B-206 (table notation), B-077 (whose turn) |
| **W3-SAFE** · data + review | `js/backup.js`, `js/sync.js`, `js/review.js`, report/export, Hands list | B-153, B-180, B-186, B-187, B-151, B-178, B-081, B-078, B-079, B-080, B-170, B-114 (UI) |
| **W3-DEPTH** · Balanced engine, Lab, Library | `js/postflop/solver*.js`, `worker.js`, `js/lab*.js`, `js/library.js`, `js/postflop-coach.js` tree | B-258, B-211 (convergence), B-254, B-249, B-091, B-094, B-088, B-089/B-188 (label + re-solve list), B-179, B-062 |

## 5. Acceptance: how I judge (and when I send a lane back)
Every lane delivers `heal/<lane>/NOTES.md`: item-by-item status (fixed / partial / not done + why), the proof for each (test name or screenshot path), files touched outside its list, and SPEC/LOG/TODO entries made.

**Shared gate suite** (written by W1 lanes into `tools/heal/`, run by every later lane; failures block merge):
- `truth-test.js` — hand class on a fixed board corpus (two pair with board pair, board plays, wheel, board flush, combo draws); every baked drill pick = best row or a labelled safer pick within 1 BB; every reason line's BB equals its row; no drill reason names a different archetype than its read.
- `ledger-test.js` — one fixed store, every screen function (home card, Progress, Stats, Leaks, end screens, Report) returns the same counts for the same window; totals never fall as he plays; windows are labelled.
- `constant-policy-test.js` — always-Fold / always-Call / always-Check / always-Bet on every leak set, rung, checkpoint and warm-up: never ≥ 60%, never closes a leak, never passes a checkpoint.
- `rules-consistency-test.js` (Wave 2) — every rule in `data/rules.json` has worksWhen/stopsWhen/nextLayer/proof; every Ladder rung, Concept card, leak line and drill reason that states a rule quotes it by id; no two say opposite things.
- `pool-target-test.js` — bots and poolbr fold-to-bet by street × archetype × HU/multiway inside the targets.
- Plus the LOG.md tests covering the lane's files and `node tools/table-shots.js` (0 breaks, every look) for any UI lane.

**My judging, per lane:** re-run the gate suite myself; open the app in the swarm kit (profiles fresh, fresh-club, veteran, veteran-closed, plus a new over-fold profile) and reproduce the original tester repro for a sample of the lane's items; read the screenshots myself at phone size. **Send back** when: a test fails; an item is marked fixed but the repro still shows it; a fix patches one screen where the plan says one source; text is jargon a stage-1 reader can't parse; a rule is shown without its boundary; any CLAUDE.md rule breaks.

**Final acceptance (after Wave 3):** a fresh verification pass by read-only verifier agents using the swarm kit on the new build, re-running every R3 item's repro (and the R1/R2 regressions list), logging only; I fix-loop lanes until it's clean. Then bump CACHE once, push to main, rebuild swarm profiles, regenerate known-issues, and write the Round 04 launch line.

## 6. Ops rules
- At most 4 builders at once (5-hour usage limit lesson). Builders use the default model for engine/teaching lanes, sonnet for pure UI lanes.
- Worktrees under `~/Projects/poker-coach/lanes/heal/`, branch `heal/<lane>`. Never commit to main from a lane. Don't touch the main checkout (another session may be editing it) or port 8765/8790.
- Long jobs (pool sims, data rebuilds > 10 min) go in `systemd-run --user` units, not background shells.
- Nothing pushes until the final acceptance. I push the exact validated sha.
