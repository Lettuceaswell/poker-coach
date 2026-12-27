# Poker Coach: spec

Features below were decided in Feature Swipe rounds (round 1: 2026-11-28).

## Coaching that makes you better (Y, all 10)

1. **Range grid.** A Coach button opens the 13x13 grid for the exact spot, each hand colored by the solver's mix, with your hand outlined.
2. **"Why" card.** The facts behind the pick, built from the numbers: the price to call against your equity versus their range, position, blockers, range rank. When the strategy is mixed it says so.
3. **Opponent range peek.** Tap a seat to see their likely range given this hand's actions, and the share of it you beat.
4. **Where your hand sits postflop.** Your hand's rank within your own range on the board, and what the solver does with each strength tier.
5. **Board read.** Texture tags, plus each side's equity and share of strong hands on the flop.
6. **What each option is worth.** EV per action in BB for heads-up postflop spots, so mistakes have a price. Preflop values are an estimate at most.
7. **Hand replay.** After each hand, a strip of your decisions with grades and cost; tap a step to reopen its grid and why card. Folded hands too.
8. **Leak tracker.** Mistakes grouped across sessions (e.g. "too loose UTG opens") and ranked by cost. Shown on the menu.
9. **Leak drills.** A Drills mode on the menu that serves preflop spots drawn from your top leaks, with instant grid feedback; spots you miss come back sooner. Postflop drills come later.
10. **Orbit review with calibration training** (changed by Levi from the pot-odds slider):
    - Appears once per orbit, right after your big-blind hand ends.
    - Opens with 90% interval questions about real spots from that orbit (Hubbard calibration). Example: "Give a low and high bound you're 90% sure contain the equity you needed to call." Asks about the price you needed and your real equity against their range, then reveals the truth.
    - Tracks your hit rate (target 90%) and how wide your ranges are.
    - Then lists the orbit's hands ranked strong to weak by starting hand; tap any one to open its replay.
    - The review doubles as a pacing marker: orbit count and position.
    - It can be skipped each time, and Settings can turn it off.

Built and live 2026-11-28. Postflop drills are still to come.

Rules from this round:
- Explanations come from solver data, not a live AI: no API keys, and everything works offline.
- Green stays reserved for the coach's pick.

## Zenith run 2026-11-27

Verdicts from the autonomous run, judged by the frozen gauge `tools/score/app-score.js`.

Kept:
- Postflop drills from pre-solved heads-up river/turn spots: answer first, reveal on tap (retrieval practice, Roediger & Karpicke 2006). Flop spots pending an overnight solve.
- Every postflop option priced in BB vs the solver's best; preflop answers show "cost vs the coach's pick ≈ X BB" (specific immediate feedback, Hattie & Timperley 2007). Preflop cost is a frequency-based estimate, not an EV solve: speculative precision.
- Interleaving: drills never repeat both spot type and position back to back; postflop items mix into the preflop stream on a different street when possible (Rohrer & Taylor 2007; Kornell & Bjork 2008).
- Spaced repetition, Leitner-lite: misses return in 2-3 items, then ~10 (~22 for postflop) (Cepeda et al. 2006, 2008). Within-session only; cross-day spacing is speculative and not built.
- Adaptive difficulty from rolling accuracy (>=80% edge-of-range hands, <=50% clear hands) (Bjork 1994, desirable difficulties). Speculative: measured effect is noisy.
- Progress screen and menu trend: per-session decision accuracy, BB lost per 100 decisions, calibration hit rate vs the 90% target, drill accuracy (visible progress; calibration per Lichtenstein & Fischhoff 1977, Hubbard).
- "Personal best" only on earned improvement (>=1 pt over >=8 decisions), never for activity (reward prediction error, Schultz 1997; transfer to learning is speculative).
- Postflop drill ranges are Chen-score cutoffs, not the preflop solution: speculative until rebuilt from the solve.

Rejected:
- Flat OOP limped-pot realization haircut (SB limp 56->45%, still far from ~0%; BTN worse).

Decided by Levi 2026-11-27: grade chips and +BB in review panels stay green. Also yes to: the overnight calibrated-preflop solve (TODO #1), overnight flop drill spots, and a reward moment after drill answers if it serves learning.

## Zenith run 2, 2026-11-27

Judged by gauge v2 (`tools/score/v2`). Scores are category points; noise bands (MDE) in SCORE.md.

Kept:
- Chip placement and a position-highlight lap that lights seats cumulatively, holds all lit, then fades to the button. Legibility 10.33 -> 11.91 (MDE 0.5). Design rationale is perceptual, not a learning claim.
- 13 px text, AA contrast, 44 px taps, no clipping on every screen: legibility 10.32 -> 19.71 (result-screen sampling added in v2.1 accounts for part of the baseline shift). Cognitive-load reasoning (Sweller 1988), speculative as a learning effect.
- Calibration rebuilt as coaching: definition, inputs, worked mental-math method, hint before commit, explanation on reveal, scaffolding faded by hit rate. Worked examples then fading (Sweller 1985/1988; Renkl & Atkinson 2003; Kalyuga 2003 expertise reversal); calibration training (Hubbard 2014). Coaching calibration 0 -> 1.35/2.25.
- Drill coaching (preflop and postflop) with the same scaffold and a surprise-sized reward after hard correct answers, rare on wrong: coaching 0 -> 10.85/15. Reward prediction error (Schultz, Dayan & Montague 1997); immediate specific feedback (Hattie & Timperley 2007); retrieval practice (Roediger & Karpicke 2006). Reward effect on long-term learning is speculative; Amabile & Kramer 2011 (progress principle) is speculative evidence.
- Feature reach: spot library, hand review vs solver with BB cost per decision, aggregated leak report, export (JSON/CSV): reach 0 -> 8.34. Lab: custom solve (600 fixed iterations), node-lock, multiway labelled estimate, stack depths: reach 13.34. Deliberate practice (Ericsson 1993) motivates leak reports; speculative for transfer.
- Drill ranges rebuilt from solved preflop strategy; flop spots from the overnight flop solves. Overnight calibrated-preflop pipeline (TODO #1) running.

Incomplete / not shipped: quiz prompt type; deliberate-practice and desirable-difficulty learning sub-scores; postflop library by board; all-or-nothing node-lock; multiway is an estimate, not a solve; preflop at one stack depth.

Rejected: none by the orchestrator as a feature. Gauge-side: static review/trainer text can earn reach points (accepted risk, diffs read by hand).

## Levi's verdicts on run 2's asks (2026-11-27, 19:15)
- Flop drill solve time: Claude decides. Decision: re-solve only the flops that did not converge, with a 300 s budget per spot and fewer flops, rather than raising the budget for all.
- Quiz-style prompts: yes.
- Three-player solve and per-street node-lock: Claude decides what is feasible. Decision: a real 3-player river solve (CFR over three ranges, labeled "no guarantee" and checked by locking two players and best-responding the third), plus per-street node-lock. Flop/turn three-way stays an estimate for now: the tree is too big for the phone.
- iPhone test: not now, soon.

## Zenith run 3, 2026-11-28

Judged by gauge v2 (`tools/score/v2`, noise bands in SCORE.md). Start re-score of 6ef7808: 73.51. Each kept learning change with its research; "speculative" marks thin evidence for this use.
- **Assisted decisions stay out of his record** (a pick made after the solver's answer was visible is flagged and not graded, not counted in leaks or progress). Generation effect: answers you produce yourself are remembered better than answers you read (Slamecka & Graf 1978); immediate feedback only helps when the attempt was real (Hattie & Timperley 2007). Applying it to a poker record is speculative.
- **Leak plan and adaptive difficulty (`js/skill.js`)**: drills aim at the leaks priced highest in BB; a Bayesian skill estimate with a shrinkage prior sets the target difficulty, and misses ease it off for a few items. Deliberate practice aimed at specific weaknesses with feedback (Ericsson, Krampe & Tesch-Romer 1993); desirable difficulty (Bjork 1994); a success rate near 85 percent maximises learning speed in simple learning models (Wilson et al. 2019, speculative for poker spots); shrinkage toward a prior for few observations (Efron & Morris 1977).
- **Quiz prompt type, five kinds, with a cross-day schedule (`js/quiz.js`, `js/schedule.js`, steps 1/3/7/16 days)**: retrieval practice beats rereading (Roediger & Karpicke 2006); spaced repetition with growing gaps (Cepeda et al. 2006). Step sizes are a design choice, speculative. Only DUE quiz reviews (missed this session, or due from an earlier day) are interleaved into Drills; new quiz practice is in the Quiz menu. Interleaving mixed problem types helps discrimination (Rohrer & Taylor 2007).
- **Calibration verdict that follows the coach's pick and teaches the margin**: calibration training with specific feedback on confidence (Lichtenstein, Fischhoff & Phillips 1982); worked examples then fading (Sweller 1988; Renkl & Atkinson 2003).
- **"+X BB at every winner", grade chips, reward moment**: reward prediction error as the signal behind variable reward (Schultz, Dayan & Montague 1997). Whether it deepens learning here is speculative.
- **Legibility and table layout (chips placed from real rects, two card backs, faded folds, 13 px text, 44 px taps)**: cognitive load reasoning (Sweller 1988), speculative as a learning effect.
- **Three-player river solver (`js/postflop/solver3.js`) and per-street node-lock**: CFR+ (Zinkevich et al. 2007; Tammelin 2014). With three players an equilibrium is not guaranteed to be unique or safe (Risk & Szafron 2010), so the screen says "No guarantee" and prices the result with a best-response check.
- **Flop drills**: 306 re-solved spots merged (1047 total); a spot is kept only when its solve exploitability is <= 3 percent of the pot.

Incomplete or not shipped: calibrated preflop (rounds 1 and 2 refused by the gate, round 3 pending the morning gate); full v2 history and unsealed validators are listed in tools/score/v3-CLOSEOUT.md.

## UI pass, 2026-11-28
Levi's brief: "I'm not there to look at data. I'm there to play a few hands, or maybe a fun lesson-style activity, and find out why I'm losing." Aggressive changes were asked for.
- Home has one primary action (Play) and two secondary ones: the costliest leak in plain words with its BB cost, and Lessons (Drills, Quiz). Data and tools sit below the fold. Hick's law (choice time grows with the number of equal options) and visual hierarchy: one filled card, the rest outlined.
- Leaks are written as sentences about what he does, not codes ("SB vs open: too loose" -> "In the small blind against a raise, you play hands the solver folds."). Specific feedback (Hattie & Timperley 2007). One tap from the leak to drilling it: deliberate practice aimed at the weakness (Ericsson et al. 1993).
- Review screens lead with the costly decisions; correct ones are folded away.

## Zenith run 4 (solver), 2026-11-28
- **Off-tree response (x-offtree).** When a bot bets a size the product tree lacks, the hero's strategy comes from a plain re-solve of the subgame that starts at the exact bet (gauge reference approach; the safe/depth-limited subgame-solving idea of Brown & Sandholm 2017, here without the safety margin, so it is speculative against an adaptive opponent but the gauge's frozen best response measures it at ~0 loss). Ranges are the street-start ranges, not conditioned on the villain's earlier actions on this street (limitation; conditioning with the live solve's reach at the snapped node is a possible later gain, speculative). Fallback when there is no time for MIN_ITERS iterations: pseudo-harmonic action translation (Ganzfried & Sandholm, "Action Translation in Extensive-Form Games with Large Action Spaces", IJCAI 2013), f = (B-X)(1+A)/((B-A)(1+X)); the two neighbouring subtrees' strategies are mixed per node by f (a behaviour-strategy approximation of the true mixture, speculative). Sizes below the smallest / above the largest tree size snap to it.

- (ship1b) Ship 1 deferred: the veto phase did not fit the 16:45 window; no feature verdicts changed. Research citations for run 4 are in the sections above.

### Run 4 research citations (ship1c)
- **DCFR / CFR+:** Brown & Sandholm, "Solving Imperfect-Information Games via Discounted Regret Minimization" (AAAI 2019): the postflop solver is DCFR with alpha 1.5, beta 0, gamma 2; Tammelin, "Solving Large Imperfect Information Games Using CFR+" (2014), is the regret-floor ancestor.
- **NashConv / exploitability:** Lanctot et al., "A Unified Game-Theoretic Approach to Multiagent RL" (NeurIPS 2017): NashConv = sum of both players' best-response gains; the calib gate (x-calib6) refuses a preflop round whose NashConv rises beyond a seed-spread tolerance. Tolerance from 3 seeds x 2 min is thin evidence (speculative).
- **Depth-limited / subgame solving:** Brown & Sandholm, "Safe and Nested Subgame Solving" (NeurIPS 2017) and Brown, Sandholm & Amos, "Depth-Limited Solving for Imperfect-Information Games" (NeurIPS 2018): flop solves stop at river-equity leaves; off-tree bets re-solve the exact subgame (no safety margin, speculative against adaptive opponents).
- **Action translation:** Ganzfried & Sandholm, IJCAI 2013 (pseudo-harmonic mapping), as cited above.
- **WASM SIMD:** WebAssembly fixed-width SIMD proposal (v128, shipped in Chrome 91+/Safari 16.4+); kernels are bit-identical to the JS reference (parity test diff 0), so no accuracy trade is claimed.

- (x-limp2) Limp-aware preflop extension SHIPPED as an extension file, base layout untouched (decision: the frozen v1 decoder throws on a size change). Method: node-locking of the limpers' limp frequency to the opponent model (Brown & Sandholm style subgame/lock of an opponent model; Johanson et al., "Computing Robust Counter-Strategies" / restricted Nash response, NIPS 2007, is the closest published frame: best response to a fixed model on the limp subtree, speculative on the exact analogy); external-sampling MCCFR with linear discounting (Lanctot et al. 2009; Brown & Sandholm DCFR/LCFR 2019). Hero rows are the best response to the locked bot limp frequency, NOT equilibrium rows: they are exploitative by construction for these opponents (marked as such here, not in the UI yet).

## Desktop and keyboard, 2026-11-28
Levi: a desktop version with customizable key bindings for very fast training; EliteBook first. Built as the same web app (installable window), not a separate build.
- Every action is a rebindable key per screen; `?` shows them. Fast drills: correct answers move on after 0.7 s, misses wait (immediate specific feedback on errors, Hattie & Timperley 2007; more retrieval reps per minute, Roediger & Karpicke 2006). Whether faster pacing itself helps learning is speculative.

## Concepts, 2026-11-30
Levi's brief: keep the building blocks of GTO theory (EV, pot odds, MDF, bluff math and the rest) in memory, not teach them from zero. "I recall the what, it reminds me the why." Starting from zero would be a waste and a bore. Built straight from his go, without a Feature Swipe round. Full design notes, future iterations and open concerns are in `CONCEPTS.md`.
- **Its own section** (Home > Concepts, under Drills and Quiz), not mixed into the Quiz stream (Levi).
- **Formulas on every card, as their own part** ("Where it comes from"), shown after the answer, never as the question (Levi).
- **Card types per idea:** recall the what; the why in both directions (a table moment, which idea decides it; an idea, why it matters); when it lies; and use (a decision driven by the number, from his own hands where possible). Retrieval practice (Roediger & Karpicke 2006); elaborative interrogation (Pressley et al. 1987; Dunlosky et al. 2013).
- **One bet, four numbers:** pot odds, MDF, bluff break-even and bettor's bluff share serve as each other's wrong choices at the same numbers, and an anchor table reveals one cell per tap. Interleaving for telling look-alikes apart (Rohrer & Taylor 2007).
- **Quick check instead of a course:** one question per idea. Right answers go 7 days out, misses come back tomorrow. "Don't remember" counts as a miss without guessing.
- **Honest memory meters, no streaks, hearts or XP.** Meters are estimated from his reviews and fade with time. The session end names ideas brought back to Strong (earned only). The curve and step sizes (1/3/7/16/35/80 days) are speculative.
- Rejected for now: streaks, leagues and loss-aversion prompts (they reward showing up, not remembering; SPEC rule on earned rewards).

## Zenith run 6, 2026-11-30 to 12-01 (the learning loop; held for Levi, not yet live)
Judged by gauge v6 (`tools/score/v6`, frozen 9678c20): base 28.92 -> candidate 83.05 (band 1.0). Candidate `run6-ship-candidate` (validated 4606158) is held: the frozen v2 coaching check reads 1 point under main (a one-spot sample shift), so nothing shipped without Levi's say. Each kept change with its research; "speculative" marks thin evidence for this use.
- **Today, the daily session** (hands, top-leak drills, due reviews, wrap-up with before -> now and what comes back tomorrow; resumes; placement round for a new player). Deliberate practice aimed at the costliest weakness (Ericsson, Krampe & Tesch-Romer 1993); spaced retrieval (Roediger & Karpicke 2006; Cepeda et al. 2006); a fixed daily cue to build the habit (Lally et al. 2010, speculative for an app session); visible progress (Amabile & Kramer 2011, speculative).
- **Drills follow the top leak by BB** and say why when they don't; leaks priced in BB preflop and postflop, honest river costs (settled answers only, capped by what was at risk). Specific immediate feedback (Hattie & Timperley 2007); interleaving kept at 15-50% off-leak (Rohrer & Taylor 2007).
- **One line before the answer; method behind Hint and in the reveal, fading with accuracy; full worked method only for a brand-new player's first 10 drills.** Worked examples then fading (Renkl & Atkinson 2003); expertise reversal (Kalyuga et al. 2003). Generation effect for answering before seeing the method (Slamecka & Graf 1978).
- **The Ladder** (13 rungs ranked from solver data by the BB cost of typical mistakes, his top leak first; idea, worked example, fading drills, 6-of-8 checkpoint). Mastery learning with checkpoints (Bloom 1968; Kulik, Kulik & Bangert-Drowns 1990); 85% target difficulty (Wilson et al. 2019, speculative for poker).
- **Leak closed** (live unassisted chances only, >= 40, 80% bar, Wilson-bound gain; reopens silently below 65%), and rewards gated by a noise test so luck never earns one. Reward prediction error (Schultz, Dayan & Montague 1997; speculative for learning transfer); rewards only from earned improvement (SPEC rule).
- **Per-leak chances** (live vs drill, by day; back-filled from stored hands) and **Back up my play / Restore** (every store, exact round trip). No learning claim; protects his record.
Rejected tonight: a first-timer reward exception (did not address the v2 drop; lowered v2 learning). Judgment calls for Levi: the first-timer scaffold exception (v2 coaching vs playtest note 5), combining ships 1 and 2, holding the ship over the one-spot v2 shift.

## Look contest, 2026-12-03
Levi asked for an ambitious look pass, with agents competing. Ten looks were built, each CSS-only with local fonts: current-perfected, lounge, terminal, broadcast, paper, card game, rings, gamified, brutalist, glass. They were scored blind against today's look from the same 19 phone screens. The judge scored today's look 73, then card game 72, lounge 71, paper 71, current-perfected 70, brutalist 67, rings 65, broadcast 64, terminal 63, glass 60 and gamified 60. Those margins are within a single judge's noise.
- **Kept:** Classic stays the default. Settings > Look offers Lounge, Arcade (the card game), Paper and TV (broadcast, with its clipped size row and covered seat labels fixed) as opt-in looks (`css/look-*.css`, OFL fonts in `fonts/`).
- **Rejected:** rings and gamified, which used colour without meaning and diluted green and gold; terminal, whose monospace wrapping was poor; brutalist, which shouted in all-caps and hid the coach's pick; glass, which was weakest on contrast.
- **Shared defects to fix in every look:** gold used on neutral stats on Progress and Leaks; a leftover "4.5" chip over the winner's cards; drill reveal text scrolling under Next.

## Zenith run 7, 2026-12-02/03: the ClubWPT table
Levi plays ClubWPT Gold: 8-handed, loose, with charts and HUDs banned while the client is open. Evidence and decisions are in CLUBWPT.md.
- **Kept:**
  - an opt-in ClubWPT 8-max table (5% rake capped at 8 BB, with 7- and 8-seat solves);
  - pool-tuned bots;
  - two labelled answers, with green = the "vs this table" pick at this table and Balanced in white (decision CLUBWPT §D3);
  - records tagged by mode, so the 6-max record is untouched;
  - a read-the-table question scored for calibration;
  - six exploit lessons priced in BB against the pool model;
  - a warm-up.
- **Withheld:** the table answer at first-in spots (UTG to BTN) and in limped pots. The short pool solve limp-trapped premiums and contradicted sourced directions there.
- **Not built:** the postflop table answer (node-lock). The vs-table edge is not proven (+22.6 BB/100, CI -6.5 to +51.6).

## Run 8: postflop Ladder for loose games (w-ladder)
- **Kept:** six ClubWPT postflop rungs (fold medium hands to passive big river bets; do not bluff stations; thin value; multiway c-bet restraint; call down vs maniacs; weak one pair multiway: call, do not raise), ranked by BB per 100 spots from a paired simulation against the pool model, each with one idea, a worked example from the BR engine (BB per option), fading hints, drills and an 8-item checkpoint (pass 6) that opens the next rung.
- **Weak evidence, shown as such:** thin value and call down vs maniacs LOST in the paired sim (95% range below 0); they carry a plain warning and sit last. No-bluff-station is not clearly different from 0.
- **Dropped: iso-raise ("raise bigger against limpers").** Re-priced with 3x run 7's hands in two independent 180k-hand blocks; pooled +29.5 BB/100 spots, 95% range -4.4 to +63.4 (n 9945): it does not clear 0, so it is removed from the ClubWPT ladder, Drills, Today and warm-up. Not reworded: no variant has been priced.

## Auto-fold, 2026-12-03 (Levi's ask, built directly)
Settings > Auto-fold (default off). **On the deal:** if the coach folds his hand when it's folded to him at his seat (at least 98%; the ClubWPT table answer must agree at the SB), the cards fly off at once like a swipe-fold and the next hand comes straight away (Levi: "as quickly as I receive my cards"). The big blind waits for its turn, since it often checks free or defends. At his turn, any preflop spot the coach folds at least 98% also folds itself. A short "Auto-folded K4o" note shows each time.
- It works in any coach mode. Switching the coach to Off switches auto-fold off; he can turn it back on (Levi).
- Auto-folded hands are always logged as assisted and never count toward leaks. His own decisions follow the usual coach rule: "After I act" stays unassisted.
- With the coach Off, only auto-folds are recorded (coach-Off play has never been graded).
- Mixed and close folds are never auto-folded. Spending effort on decisions that matter is the deliberate-practice idea (Ericsson et al. 1993); fewer trivial decisions reducing fatigue is speculative.

## Zenith run 8 + trust gate, 2026-12-03/04 (live v43)
Levi: "pursue the post-flop game most doggedly ... firstly and mostly in loose games." Run 8 built a pool best-response engine.
- **What it does.** With every ClubWPT villain a modelled bot, the "vs this table" postflop answer is a one-player best response. It works heads-up and multiway, uses Bayes-narrowed ranges, gives BB values with 95% ranges, says "close" when the top choices overlap, and softens a pick when a tougher pool would punish it.
- **Paired sim.** +49 BB/100 vs the Balanced/estimate hero, CI about [35, 63].
- **Around it:** postflop loose-game drills (258, 45% multiway), a postflop Ladder, a ClubWPT home led by the top postflop leak, and leak-closed for ClubWPT postflop leaks.
- **Trust gate (overseeing session).** Only 3 of 8 sourced direction claims hold, so in the failing families the pick shows only when it agrees with the research:
  - river facing a bet: fold only;
  - turn with 3+ players: no bet or raise.
  - Withheld spots are labelled and never graded. The same rule filters drills and Ladder items.
- **Rejected:** run 8's overbet experiment (exp-2b, directions 3/8 → 3/8). The iso-raise lesson was dropped as unproven.

## Phone table v2 + bet sizing, 2026-12-06 (Levi's asks, built directly)
- Kept: bet chips small and directly in front of the player who bet; bets and raises shown as % of the pot (blinds and calls stay in BB); Min and All-in always offered; postflop sizes 33/50/75/Pot; default size Min (coach showing: the coach's exact size, so green stays the coach's pick); the up arrow opens an empty typed box with the keyboard, slider above it.
- Rejected here: remembered "your last size" as the default (it fought the Min default).
- Kept (same day): opponents' stacks off the phone table; tap a seat for a ClubWPT-style profile (stack, VPIP, PFR, hands). The range peek moved behind a button in that profile.

## Tester swarm Round 01 fixes, 2026-12-08 (R1-fix, CACHE v51)

Levi approved "My pick" for all 24 DECISION items (no overrides). Each decision below says what was built; rules that changed an older written rule say so. Ten file-owned lanes in two waves, merged on `r1-fix`. Rejected: none.

Changed written rules:
- "Close spots are never mistakes" (2026-12-04) now reads: the CHOSEN option is graded against the pick, never the whole spot; an option that overlaps the pick and costs under 3 BB is never a mistake; overlap plus a loss of 1 BB or more is the amber "Close, costs ~N BB" tier (B-003/B-004).
- Coach default for new installs is "After I act" (AUDIT #1, B-013). Saved settings keep their mode.
- Self-played decisions (pre-actions, auto-fold) are stored auto + assisted and never count (B-008).
- A 7th ClubWPT postflop leak, club-post-light-call (B-058); its equity-vs-price grades live in their own record, never in the vs-this-table record.

Lead notes: the drills lane added maniac call-down contrast items to the Ladder (B-030), beyond the literal pick ("call sets/two pair, raise the nuts"), following claim C4 in tools/score/v8/claims.md. They are kept; drop them by deleting the mn(...) lines in tools/build-club-post-items.js and running it with --equity-only. B-016 says "n of 40 chances to a verdict" (leak-closed needs 2x20), not the backlog's "of 20".

### Grading core

- B-003 (auto): Grading compares only the CHOSEN option with the pick, never the whole spot. One shared rule in js/br-view.js (tierOf / gradeOptions / gradeBr / gradeWord) feeds the table chip, the leak record (club-post-leaks isMistake), the Ladder and warm-up judge, and the review chips. 'Close' / 'either is fine' only when the chosen option's band overlaps the pick. One BB number per verdict: the loss vs the pick. The written rule 'close spots are never mistakes' now reads 'a chosen option that overlaps the pick and costs under 3 BB is never a mistake'.
- B-004 (decision a, built): Three tiers. Best = the pick. Good = overlaps and costs under 1 BB, or is clear of the pick by at most 0.5 BB. Close = overlaps but costs 1 BB or more: amber 'Close, costs ~N BB' ('Size, costs ~N BB' when only the size differs), never green, not a mistake. Mistake = 3 BB or more whatever the overlap, or clear of the pick by over 0.5 BB. The Ladder judge uses the same rule: Close is neither Right nor a mistake. tierLabel() is exported for the drill and review screens.
- B-006 (decision a+b, built): softenPick swaps the pick only when the point gap is under max(1 BB, 5% of pot). A softened pick is labelled 'safer pick' (status line, Why panel, chip). The max-value option is never graded wrong: Good, plus 'worth more on our main read but risks more: not a mistake'.
- B-005 (decision b+c, built): Acting before the table answer shows a 'Not graded' chip, sets rec.early, and is counted in pc-club-post-v1 early:{n, late}. The answer keeps solving on a second worker and the grade is written back into the hand record and the club-post chances once (trust gate, sanity gate and assisted rules apply). The chip updates in place if it is still showing.
- B-057 (decision a, built; b investigated): Option-value sanity gate (poolbr sanityGate). Every value must lie within [-(stack he can still put in), pot + every call he can get], fold = 0, bands finite. A failing answer is withheld with a label, not graded, and counted (pc-club-post-v1 gate). Test: tools/r1-sanity-gate-test.js.
- B-035 (decision a, built): No equity line beside a table answer (grade chip, replay step).
- B-037 (decision b, built): Estimate answers keep the coach's green with the note 'estimate, rough'.

### Table & defaults

- B-013 (decision a): new installs default to Coach "After I act" (settings0.coach = 'after'); saved settings keep their mode. A "Coach on: not counted" pill shows over the seat box whenever the coach is turned on (seat box, T key, Gear) and once when a table starts with the coach already on. The Gear footer's Assisted N of M counts this table's decisions (6-max or ClubWPT store, via js/all-hands.js; it read only the 6-max store before).
- B-056 (decision a): the end-of-hand line keeps "X wins N BB · hand" and adds his net for the hand underneath: "You: +36.2 BB" / "You lost 38 BB" / "You: even (0)". Gold up, red down; never green.
- B-073 (decision a): the raise sheet header shows his two cards (mini) and "Pot X · to call Y". The sheet still sits fully above the simulated 336 px keyboard (S1-S4 pass at 390x844 and 375x667).
- B-074 (decision a): pinch zoom allowed (user-scalable=no removed); double-tap zoom still off (touch-action: manipulation). A Text size setting stays parked. Table rules still pass in every look.
- B-008 rule: decisions that play themselves (armed Check/Fold, Check, Call, Call any; auto-fold; fold-on-deal) are stored auto:true and assisted:true, so they never count toward leaks or the record. The swipe fast-fold counts as his own fold. A pre-action lasts one street.
- B-070 rule: only the Next hand button (or its key) deals the next hand.
- Table rules added (tools/table-rules.js): T11 coach/grade text never under the size row or actions; T12 seat-box parts never overlap; T13 floating notes never cover the table. table-shots also judges the end-of-hand frame and runs an "After I act" pass per look.

### Data safety

- B-001 (data safety): the 'has play' check that decides whether Restore asks first (and whether a first sync pulls or asks) counts every play store: the ClubWPT record, club drills and ladder, chances (both tables), leak state, schedules, Today, reads, concepts, progress and pf queue. Any other pc-/poker-coach-/pf- key counts when present, and an unreadable store counts. Only settings and key bindings don't count.
- B-002 (Levi approved My pick): Restore parses and shape-checks each store before applying, refuses a damaged file and names the part, and warns and asks when the backup has no hands. At startup a damaged store resets only itself: junk hand entries are dropped and the good hands kept, a raw copy is saved as <key>-corrupt, and a one-time note says what happened. If boot still fails, a rescue screen (Save my data / Restore a backup / Start fresh) replaces the blank app.
- B-053: backups say what is inside. The file name has date, time and hand count (poker-coach-backup-2026-12-07-1512-183-hands.json), the body has a summary, the Replace question shows both sides' counts, and a one-time note after a restore says what came back and from when.
- B-054: when signed out, Your data shows a quiet 'Sync is not set up on this device' with a Sign in to sync button. No server probe, red error or Tailscale/BigOma wording until he taps it.

### ClubWPT-aware review screens

- B-019 (Levi approved pick b): an ungraded estimate gets a red-outlined 'Likely mistake vs price' flag only when all of these hold: it faced a bet, he did not fold, Balanced's top action is Fold at 90% or more (LIKELY_TOP = 0.9), and his equity was under half the price (LIKELY_EQ_SHARE = 0.5). No BB is claimed and it never enters a leak, chance or record. It counts as a mistake in Review, Report (on its own line) and AH.handMistake (for the Mistakes filter). A hand with only ungraded estimates gets a grey dot (AH.handDot 'n'). Logic is in js/all-hands.js.
- B-046 (Levi approved pick c; b later): a BB cost is shown only from real values. vs this table uses the table answer's lossBB; Balanced uses solver option values (priceOf with a measured exploit; preflop only when option values are stored). Otherwise it says 'no BB price'. Mistakes are sorted by cost, unpriced last. A frequency gap is never printed as BB.
- B-041 (Levi approved pick a): Analysis Stats shows, per table, net over all stored hands, net over the last 30 days, and BB lost to priced mistakes per 100 hands, split vs this table / Balanced. It reads the stores, so a new table never resets it. Unpriced mistakes are counted per kind, not priced.
- B-009 rule: every review screen reads both hand stores through js/all-hands.js. vs this table and Balanced stay in separate sections and totals. A sample shows only when neither table has a stored hand, and it says why; all-assisted says so with no sample.

### Replay & explanations

- B-021 (built): a flat preflop row (equal 1/k, the solve's placeholder wherever a hand never gets) is 'Not reached', never an answer. It is never graded and never counted (rec.unreached + rec.estimate). The replay says 'Not reached: Balanced never takes this line with J4o, so there is no answer here to grade against.' A flat table row falls back to Balanced; a flat Balanced row with a real table row is graded against the table only. Shared helper: js/mix-util.js isUnreached(mix, {reach}).
- B-022 (built): Why bullets fit the spot. The price shows only when facing a raise or calling behind limpers (never first in). The limper dead-money bullet shows only in unopened limped pots. Size-lesson sizing bullets show only when he bet or raised; a call or fold gets the price-vs-wins bullet instead.
- B-023 (built): replay with no table answer shows one Balanced block and one note; one replay step open at a time.
- B-047 (built, Levi's pick): every replay chip names its answer, e.g. 'Mistake vs this table' plus 'Best Balanced' as two chips when they differ, 'vs this table · Balanced agrees' when equal, 'Balanced' or 'no table answer' otherwise. 6-max chips stay unlabelled (one answer).
- B-060 (built): one action line per replay row ('BTN bets 7.5 into 9 · UTG folds · you raise to 15'); preflop folds are omitted.
- B-061 (built): the vs-this-table reason is generated from the model's per-seat numbers on the line (raiser width here vs Balanced, fold share to his raise). A cause is stated only when the numbers support it; otherwise the text says the players still to act account for the rest.
- B-065 (built): replay row = chips + street / action line / board on its own line.
- B-069 (partial): hand words name his own holding ('ace high, board paired') in the replay size lesson; the live coach line still uses best-five naming.

### Tools & access

- B-072 (decision a+b, Levi approved): Read the table only asks for an archetype that 1 or 2 seats hold (a blind tap is right at most 2 in 7), and never asks the same question (type + seats) twice in one sitting. Each read stores its base rate (answer seats / opponent seats). Calibration is scored against it: the Progress row gives the blind-guess rate vs his hit rate and a Brier skill score (1 - Brier / Brier of always stating the base rate). The confidence slider starts at the base rate, rounded down to 5, has no preset value and must be touched (B-039).
- B-062 (decision a, Levi approved): the Library offers 3-8 players (UTG+1 and MP at 8 seats, MP at 7) and opens at the game's table size; Export follows the Library selection. Labelled Balanced.
- B-021 rule (Library/Lab): a hand or node that (almost) no hand reaches never shows a mix. Library: hero reach under 1%, or a flat row under 5%, reads 'not in range here'. Lab node lock: under 0.5% of either range reads 'not reached'.
- B-040 rule: the Quiz shows only the question and Hint before the answer; method and worked example sit behind Hint and fade with accuracy; the worked example never shares the question's ratio or any answer's value.
- B-031 rule: on every revealed answer row (Drills, Quiz, Concepts, warm-up, ladder) the coach's pick is green in each Look's --go and carries a tick.

### Leaks & measurement

- B-017 (decision b, Levi approved): ClubWPT home keeps two leak cards: 'Postflop (priority) · top ClubWPT leak' first and 'Preflop · why you're losing' second (6-max keeps 'Why you're losing'). The top preflop habit is labelled 'Most frequent habit' until it is priced in BB, then 'Costliest habit'. A spot listed both too loose and too tight is hidden while the pair's combined count is under 5 hands (leak-words.js PAIR_MIN). One combined BB-ranked list (option a) waits until preflop leaks are priced.
- B-058 (decision a, Levi approved): 7th ClubWPT postflop leak 'club-post-light-call' ('You call flop and turn bets with too little'). With a table answer it is a flop/turn bet whose table pick is fold, graded and priced like the other six. With the table answer withheld it is graded by equity vs price: the spot counts when equity < price − 5 points, a fold is right and a call is the mistake. That grade lives in its own record (pc-club-post-v1 ids.club-post-light-call.eq), is tagged rec.eqGrade kind 'equity-vs-price', and is never a table grade, never priced in BB and never part of leak-closed. 'Where your BB went' (option b) comes later.
- B-012 rule: the ClubWPT top-leak card always shows 'k of n spots'. BB/100 shows from 10 spots (early read below that, with the real BB lost), before → now from 10 spots per window, and 'nothing leaking' from 20 graded spots ('too few graded spots to call it clean' below that).
- B-007 rule: a postflop leak sentence is built from the leak id (spot type) plus the action he chose in his mistakes, so a call is never called a bluff or a bet.

### Drill content, scheduling & Ladder

- B-030 (DECISION, Levi approved b): The Ladder rungs now carry hand-written contrast items whose answers are checked by counting hands, not by the table model. Each item lists the bettor's range as hands at least as strong as a reference holding, in a tight, a middle and a loose version; the pick has to win under all three. Rung 1 gets 6 calls (sets, two pair made with both cards) and 4 raises (the nuts); the maniac rung gets 8 one-pair call-downs. These items pass the trust gate because their pick is not the model's (ladderKeep). Checkpoint items are held out of the drills (separate pools, no item in both), and no constant answer can pass a checkpoint: always Fold now scores 5/8 on rung 1 and 4/8 on rung 2. Rung 1 now reads: "Fold one pair, even top pair with a weak kicker, or a pair that only makes two pair with the board", plus a paired-board line.
- Lead may veto: the maniac call-down items go beyond the literal pick, which named only "call sets/two pair, raise the nuts". They follow research claim C4 ("vs a maniac, call down wider", tools/score/v8/claims.md), the family the trust gate withholds from the model. They are priced against "any two cards", with "bottom pair or better" as the tight version, so their range check is one-sided. That rung is still priced at -615 BB/100, labelled unproven. Drop them by deleting the mn(...) lines and running node tools/build-club-post-items.js --equity-only.
- B-024 (DECISION, a): The thin-value lesson now says "bet; size up against players who call too much" (hint, leak sentence, rung steps, old club lesson). The rung's price still comes from the simulated "bet 40% pot" rule in data/club-post-lessons.json.
- B-036 (DECISION, a+b; this lane built b): Every served ClubWPT set (warm-up, Today, Drills) and every Ladder drill set holds at least 30% bet/call/raise answers, with spots where Check or Fold is a mistake preferred. The top-leak, multiway and active quotas are capped by what the pool holds. Baseline helper for (a): club-post-drills.js alwaysPassiveScore(items) returns {k, n}, scored with the shared grade rule the way the session counts an answer (right unless it is a mistake).
- B-071: A spot where every option is within 0.5 BB is left out of every scored set, the sibling pool, and Ladder drills and checkpoints.
- B-018: A miss comes back once per session as an unscored sibling (same leak, new cards), inserted as an extra item capped at a third of the session. The original spot is due tomorrow (1/3/7/16 days). The home tiles count ClubWPT misses in ClubWPT mode.

### Warm-up, Today & session screens

- B-010 (a): ClubWPT drill items ask a neutral question before the answer, built from the spot ('A big bet: 80% of the pot. Your play?'). The leak sentence ('The habit this spot tests') and its lesson appear only after the reveal. Hints are rebuilt at render time from HINTS so they never state the play and every fade level ends on a question (retrieval without cues, Roediger & Karpicke 2006).
- B-027 (a): The ClubWPT home has one Start (#clubHomeStart in the top card). It runs today's warm-up and then the table. The Today and Warm-up tiles are hidden at ClubWPT and Play is an outlined secondary card. 6-max home is unchanged.
- B-034 (a): A warm-up/drill reveal is the grade chip (Best / Good / amber 'Close, costs ~N BB' / Mistake from BRV.tierLabel) plus one sentence with the BB, a one-line why, and the table's pick. Options, bands, reason and the multiway Balanced note sit behind 'Show numbers'. There is no empty heads-up Balanced block.
- B-036 (a): Every ClubWPT session summary prints 'Always checking or folding would get k of n postflop spots without a miss; you got m', counted by the shared grade rule (club-post-drills alwaysPassiveScore). Rebalancing (b) is in the drills lane.
- B-028 rule: one count and one time estimate (club-lessons-ui planCounts) on every screen that promises a session. The lesson slot in a postflop session is always a preflop lesson.

### Home tiles, Hands & History

- B-038 (decision a, built): One hand list, two doors. Hands (home) and Analysis > History mount the same renderer (js/analysis.js handListHTML/mountHandList) with one shared filter state. Neither entry point was removed. The filters and sort live on that one list.
- B-026 (built): ClubWPT "orbits" in the hand list are blocks of 8 hands by hand number (an 8-handed orbit), not real table orbits; they close when full. 6-max keeps the real orbit counter. Review keys are 's<orbit>'/'c<n>'. Filters and sort apply to every stored hand; the list pages (10/25/50/All plus Show more). Every total carries its scope ('Showing 25 of 146 matching (400 stored) hands · both tables').
- B-032 (built): hand-list filters sit behind one Filters chip, closed by default, which names what is on. Short labels: Won/Lost, Mistakes/Clean, Both/ClubWPT/6-max, Newest/Pot/Win/Loss/Cost, Page. All targets 44 px.
- B-033 (built): hand rows use text tags instead of a coloured dot: mistake (with its priced cost and kind, or 'no BB price'), likely mistake (no BB), the amber grade's own word (rare play / close / size off), not graded. No green tag.
- B-019 b and B-046 c (wired into lists): Mistakes filter = AH.handMistake (graded of either kind plus the likely flag). Sort 'Cost' = each hand's costliest mistake by AH.byCost, kinds never summed; picking Mistakes switches Newest to Cost.
- B-055 (built): Analysis opens on History when no hand is live. Range/Opponents/Board/Odds are greyed but stay tappable.
- B-011 (built): 'Drill this leak' aims the drills at the leak shown (6-max focus). At ClubWPT the button and tile name the postflop leak the ClubWPT drills actually aim at ('Drill your top postflop leak: …'), never the preflop leak shown above it.
- B-029 (built): at ClubWPT the home Ladder tile shows the ClubWPT postflop ladder (rung k of 6, rung name, done count).
- B-049 (built): ClubWPT warm-up/Today exits start a fresh table (joinTable), like the Play tile.

### HEAL W1-HAND: one hand classifier (B-196, B-110, B-141, B-145, B-239, B-226, B-227)
- Decision: `js/handclass.js` is the only place that names or classes what he holds. One 7-class list: nothing / draw / weak / medium / strong / veryStrong / monster (header of the module). "medium" is for hands only.
- Decision (overseer review): two pair that uses the board's pair is rated by HIS pair among the UNPAIRED board cards (the board pair is shared): bottom/third/under = weak (fragile when under the board pair), second = medium, top pair = strong with a good kicker else medium, overpair = strong. Named "a pair of sixes, plus the kings on the board (two pair)"; chip "6s + board pair". Two pair using both his cards is very strong. A hand the board makes (flush, straight, boat, board pair) that he adds nothing to is "nothing" (B-110).
- Decision: top-pair "good kicker" means ten or better everywhere (size-lesson used jack+, the leak classifier ten+).
- Built: names with the draw ("second pair + nut flush draw"), short forms for the chip/box (`shortPhrase`: "pocket 4s", "two pair, K & 6"), preflop names in words (`preflopName`), `legacyClass()` bridge to the old air/medium/strong/monster words. Gate: `tools/heal/hand-test.js`.
## HEAL W1-GRADE (2026-12-09): one grade scale
- B-252 (decided: one scale of four words): Best · Fine · Mistake (−N BB) · Not graded (why). One module, `js/grade.js` (`gradeLoss` -> {tier, word, cls, bb, why, label}); br-view.js gradeOptions/gradeBr/tierOf/tierLabel/gradeWord are adapters over it; stored records are re-read with `recordGrade` (replay chips), so old words (Good, Close, Size, Wrong size, Rare) never show. Red = Mistake only; Fine is green (it counts as right everywhere a grade is counted).
- B-004 a / B-109 a (built as the Fine bar): Fine = loss ≤ clamp(10% of the pot, 1 BB, 1.5 BB). The brief's "min(1 BB, 10% pot)" contradicts "under 1 BB never red" in pots under 10 BB; the explicit floor wins. Band overlap decides nothing any more (it is still reported as `close` for old readers). Loss is rounded once (r1) before the tier, so a Mistake never prints a number at or under the bar.
- "Wrong size" -> "Mistake: size −N BB" only when the size alone costs more than the bar; otherwise Fine (B-004 R3).
- B-216: no "close" / "either is fine" in grade text. The Why note names the other options that grade Fine ("Check is within 1.5 BB of Bet 6, so it grades Fine"); the spot-level tag reads "near tie" (`data-close` kept).
- B-167: a loss under 0.05 BB is no loss (Best); the hand list never prints "−0.0 BB".
- B-118: one BB number per step: the chip label carries it ("Mistake −2.3 BB"); the chip's second line no longer repeats it; replay chips price every Mistake row.
- B-117: a choice worth more than a softened pick reads "yours is worth a little more on our main read; the pick holds up better if the table plays differently" (never "risks more"); option rows list the pick first, then by value.
- B-101: an off-menu bet/raise is priced linearly in raise-to between the two neighbouring priced sizes (check/call is the bottom anchor), marked `est` ("your size priced between the two nearest sizes (estimate)"); within ~20% of a priced size it is that size. A min-bet is never priced as all-in. offtree.js re-solves prices the opponent's off-tree bets in the Balanced solve; the hero's own size has no phone-budget re-solve (the pool answer has no tree), so interpolation is the honest answer here.
- B-255 a: Balanced grades by EV loss when the live solve gives option values with a measured exploit ≤ 1% of pot (the run-6 price rule, now `grade.balancedLoss`, history.priceOf delegates); an equal-value play the solver rarely takes is Fine (frequency only as tie-break). Without values: main line (top or ≥ 15%) Best, 3-15% Fine (no "Rare"), under 3% "Mistake · no BB price". `grade.balancedIsMistake(rec)` is the leak-list rule (zero-cost mixes never count); the ledger lane wires it.
- B-093 (partial, decided): preflop has no option values in the app, so a fold against a 100% raise stays "Mistake · no BB price" rather than inventing a price or calling it Fine; a price needs preflop values from an overnight solve (TODO).
- B-199: when his hand is outside the range the HU solve plays (forced in at weight 0.02), the coach answers with the best reply for his exact hand from the solver's option values (`postflop-coach.heroReply`), labelled "Balanced (best reply for your hand)". Test showed the forced weight itself does not change a combo's strategy (identical mixes at 0.02 and 1 over 18 configs), and the reported Fold 100% did not reproduce from the solver, so this is a guard, not a proven root-cause fix.
- B-211: `grade.balancedProvenance`: solved only at a measured exploit ≤ 1% of pot (the same bar as the BB price: at 1% the worst value miss is 0.2 pot, run6-price-test); otherwise "Balanced (early solve)", with rounds, distance and "later streets guessed" in the Why panel. Depth-limited flops are never measured, so they always read early.
- B-215 (decided: sizes named + how often, not "(mostly)"): the chip's Balanced line reads "Bet 2/3 pot 84% of the time · Bet 1/3 pot 16%", "Fold every time", "Raise to 3x 58% of the time · Call 42%". Status-line mixes are unchanged (stage gating is W2-CLIMB).
### HEAL W1-LEDGER: one ledger (2026-12-09, built)

- **R1 / B-126 / B-150 (built):** `js/ledger.js` is the one read model.
  - Every count on home, Progress, Analysis Stats and Leaks, Report and the end-of-table line comes from `summary({scope, window})`. Windows: all, last N hands, day, session, last N days. Every window carries a label.
  - Hands leaving the 400-hand store are retired into per-day totals (pc-ledger-v1), so lifetime totals never fall.
  - Hands lost before the ledger existed are counted from hand numbers and labelled.
- **B-097 a+b, B-195 (built):** a postflop spot's leak type comes from the situation, not his pick.
  - Flop/turn bets are one pair of types: light-call (table says fold, he calls or raises) and over-fold (table says call or raise, he folds). For the one-button gate the pair is judged as one family.
- **B-099 c (built):** every graded postflop spot is booked to a type or to "other spots".
- **B-198 (built):** at ClubWPT, preflop leaks are graded on the table answer when it coloured the chip. Balanced preflop leaks are kept apart and labelled.
- **B-210 (built):** ClubWPT Balanced postflop is "not measured", never 0.
- **B-100 a, B-103, B-209, B-230 (built):** close rule in `leakstate.judge`. The before window is frozen at the first 20 chances. Two paths:
  - **Gain** (first window under 55%): latest 20 at least 80%, +15 points, 99% Wilson intervals apart.
  - **Absolute:** (first pick 58 of the latest 60; replaced below).

  Both need the latest window to beat the best one-button policy (always check or fold, check or call, bet or raise) by 10 points on the same spots. "Not a leak" needs the same.
  - **Re-picked after the overseer send-back** (2026-12-09):
    - Both paths use one statistic over every chance after the first window (the latest 100): at least 82% right and a 95% Wilson lower bound of at least 0.71.
    - The absolute path closes from 40 chances, the gain path from 35 with a real gain (+15 points, 95% bounds apart). The 58-of-60 pick is replaced.
    - Fast route: 37 of the latest 40.
    - Measured, 10000 runs: true 85% closes within 60 in 79-80%, true 80% within 80 in 53%, true 70% within 100 in 5%, one-button players 0.
    - One bar object per leak is shown on every screen (B-209).
  - One finish line text with the distance to it.
  - Old closes the new rule refuses are revoked.
  - Gate test: `tools/heal/constant-policy-test.js`. Constant players never close or read "better"; a learner does.
- **B-136 (built, data):**
  - Reopen = last 15 chances under 65% right, recorded as an event.
  - Retention check = 5 chances starting 7 days after a close.
  - Closed leaks are listed apart, in past tense.
- **B-129 a, B-132 (built):**
  - Ranking uses BB per 100 hands played, with the per-spot rate steadied toward his pooled rate (10 pseudo-spots). The number shown is the ranking number.
  - Per 100 spots is a labelled second number.
  - Hands behind an open leak's price are pinned past the cap (max 60).
- **B-246 (built, data):** win rate per 100 hands with a 95% range, also in buy-ins.
- **B-162 (built):** ClubWPT decisions are booked into the records when the hand is saved, not when he acts.
- **B-112 (partial):** Progress and Stats say "postflop answers without a mistake, Close counts". The warm-up end screen still counts Best only.
### "vs this table" pool model and trust gate (HEAL/W1-POOL, 2026-12-09)

- B-096 (decision a, built): The pool has written targets. `tools/score/pool-targets.json` holds fold-to-bet bands per archetype × street × heads-up/multiway, by bet size (a third / two thirds / a pot), plus VPIP/PFR/WTSD/AF. Each band carries a source (pokermda, GG NL10-50 research, the frozen v8 gauge) or an ASSUMPTION label. Rules:
  - a station's turn fold ≤ its flop fold + 5 points;
  - folds rise with bet size;
  - only a big river bet makes stations fold notably more;
  - model and bots within 6 points.

  Bots (`js/bots.js` CLUB_PERSONAS postflop fields, `mwk` multiway call softening, river `bluffR`, river bluff-raise 0.25×) and the model (`poolbr.modelDist`) are retuned to land in band. CLUB_MODEL_VERSION 6. Gate: `node tools/heal/pool-target-test.js`. Preflop persona fields are unchanged; the preflop pool file is built from them.
- B-098 (decision a, built): The trust gate is two-sided. These are withheld (not graded):
  - "care" bet-bluffs into a station;
  - river call/raise picks facing a bet;
  - every multiway bet/raise pick, on any street.

  `trustGate.gradeWithheld` grades a withheld turn/river facing-bet spot on equity vs the price (±10 points). A fold well above the price is a miss, the same as a call well below it. The answer carries `price {eq, need}`. The ledger (club-post-leaks.js) still has to read it.
- B-238 (decision a, gate half): Bluff picks into a station read stay withheld after the retune (3 of 36 seeded answers still pick one).
- B-256 (decision a, data half): Each table answer carries `readSensitive` and `sensitivity.flipsIf` ('foldMore' / 'foldLess' / both). Villain fold rates are re-priced ±10 points; a flip means another kind of play wins by more than 0.1 BB. The screen sentence is for the text lane.
- B-223 / B-260 (data half): Every answer has `provenance`: 'solved' (pool preflop solve), 'model' (table model), or 'rule' (ranges.js price-vs-chance rule of thumb, used for multiway estimates).
- B-259 (b, partial): The playout continuation is equity-based. Later villain bets narrow his range. A draw semi-bluffs when checked to; calls follow equity vs price. No check-raises yet.

### HEAL W1-WIRE: Wave 1 merged and wired (2026-12-09)
- Decision: one hand classifier everywhere. `club-post-leaks.handClassOf` is `handclass.legacyClassOf` (the leak types keep their 4-word thresholds; only the W1-HAND fixes move tags). Records carry `strength` (7 words). The ClubWPT migration re-reads every stored hand's class. B-110, B-145.
- Decision: the leak record grades on the pot, like the chip (`isMistake` and the one-button baselines pass `br.pot ?? rec.pot` to `tierOf`). W1-GRADE hand-off.
- Decision (B-255): a Balanced decision files a leak only when `grade.balancedIsMistake` says Mistake (priced by EV loss when values exist, else outside the mix under 3%). The vs-this-table preflop leak keeps the 15% frequency rule.
- Decision (B-098): a withheld table answer facing a turn or river bet is graded on its price two-sided (trust-gate `gradeWithheld`, ±10 points) and booked as an equity-vs-price record, never a table grade: turn spots on light-call (fold right) or over-fold (call right), river spots on "other spots". Inside the margin: not graded.
- Decision (B-085): the live preflop path calls `pool-answer.outOfLine`; an out-of-line table row is not shown green. The spot falls back to the Balanced answer, labelled, as an estimate (not graded) until the overnight re-solve.
- Decision: rake cap is a setting by stake (Settings > Stakes at the ClubWPT table): 8 BB at 0.01/0.02, 6 BB at 0.02/0.05-0.10/0.20 (default), 4 BB at 0.20/0.50+. CLUBWPT.md "Rake caps". Baked data priced at 6 BB.
- Decision (B-197): baked data is re-priced on the merged engine with invariants (tools/heal/data-invariant-test.js). Drill ids are kept; drills whose pick is now a withheld kind (bluff into a station, multiway bet, river call) or that no longer fit a drill leak are dropped and listed in `dropped`; the gap is refilled by a fresh harvest (`--merge`, new ids after the old ones). Items whose pick is withheld keep their id and carry `withheld` (never served).
- Names (B-168, B-206): the preflop Why names hands in words ("pocket kings", "ace-king suited") and says rank among 169 near the top; the hero box preflop shows "Pocket 4s" / "K-8 offsuit" (letters when the name is over 15 characters).
- Decision (B-229 ladder half, B-111, HEAL W1-LADDER): each ClubWPT Ladder rung's checkpoint and drill pools come from its built items, its harvested library spots (postflop-club-drills.json) and contrast borrowed from a same-shape rung; about half of each answer group goes to the checkpoint, held out of the drills. No constant answer reaches 6 of 8 in a checkpoint or a drill set; drill sets hold >= 30% non-dominant and >= 30% bet/call/raise answers (tools/heal/ladder-constant-test.js).
- Decision (B-116 / B-243 a, HEAL W1-LADDER): a rung with too few honest (not withheld) items leaves the path (`OFF_PATH` in js/club-post-ladder.js): not a step, not graded, not in "every rung"; its card says "Off the path for now. Coming back after more spots are priced." Now off: mw-cbet (the trust gate withholds every multiway bet, so always-check would pass).
- Decision (B-243 / B-116 a, overseer 2026-12-09, HEAL W1-LADDER): call-maniac is off the path because its simulated value does not clear 0 (-524 ±586 BB per 100 spots after the W1 re-price): same "Coming back after more spots are priced" card, not graded (`OFF_PATH`, `OFF_WHY` = 'value'). An on-path rung whose 95% range reaches 0 (now pot-control, +15 ±249) stays but its card and rung screen say "Unproven: our simulation can't yet show it wins." **Reversed 2026-12-25 (v177):** re-priced on pool v9 it clears 0 (+644.8 +-339.2); back on the path with 16 counted contrast pairs.
- Decision (B-125 a, HEAL W1-LADDER): no constant answer reaches bar - 1: the best constant on every on-path checkpoint and drill set is at most 4 of 8 (`CONST_BAR`); items where two families grade Right are never checkpoint items and give way first in drill sets.

## HEAL W2-SESSIONS (daily set: honest, short, rewarding)
- Decision (B-130 a): a ClubWPT set serves due reviews first, up to REVIEW_CAP = 20 a day (one count across the day's sets). Order: yesterday's misses, then the costliest, then the oldest. New spots take the leftover slots, and no more than 25% of the set while the backlog is over the cap. Home and end card say "38 reviews waiting, about 2 days to catch up". Built: club-post-drills `planDay`, `dueItems`, `dueCounts`, `backlogLine`. The old top-leak share rule holds for the new slots only.
- Decision (B-219): a cross-day review is a sibling (same leak, same kind of decision, same answer class, other cards); the exact hand is redealt only when no sibling exists. A spot answered right on two different days since its last miss is retired (no longer due). `twinOf`, `record` (streak, retired).
- Decision (B-190): "Fixed it (+X BB)" fires when a returned miss (in-session return or cross-day review) is answered right with a different answer class than the one that missed (action, and size when both name one). Constant-answer players cannot trigger it. The end card counts returns fixed.
- Decision (B-106): "item N of M" counts scored items, M fixed when the set starts; a practice return says "Practice return, not scored" and is not numbered. Returns are counted on the end card on their own.
- Decision (B-137): leaving (Stop, back arrow, close) shows the end card with what was done, saved as a partial set; the set is saved after every answer (pc-club-run-v1, one per kind and day) and Start / "Keep going" resumes on the same item. One record per set in the ladder store (runId), so "Last set" includes partial sets.
- Decision (B-144): a new spot is never a scheduled spot or one shown in the last 7 days; the set is shorter instead (`o.shown`).
- Decision (B-148): set size = TODAY_SEC / pace, floored at 15 s per item (measured from items that took 4 s or more), clamped to 8-20 items; minutes include the returns he will probably get (25%). 6-max Today floors the measured pace at 12 s.
- Decision (B-159, B-169): one due function (`dueCounts`) for the home line, the end card and the Drills tile; "12 still due today, 15 more come back tomorrow". The Drills tile repaints on panel close.
- Decision (B-191): "Quick 2 minutes" on the home line = the next 4 items of today's set, then the end card with Play. The daily set persists, so bursts consume it. Clean right answers auto-advance after 2 s in a quick visit (B-075).
- Decision (B-163): hint fade is per leak, on answers given without opening the hint; hint-assisted answers are counted apart (leaks[id].hint). B-143: the miss list shows the board and his cards. B-112: end card headline = "N of M without a miss" (postflop-miss rule as Progress), preflop on its own line. B-082: the preflop lesson slot is dropped from a set when that lesson is easy (4+ answers, 90%+), and a priced lesson shows its BB. B-086: optional "how sure?" row (stage 3+; stand-in 150 drill answers until the home lane supplies ctx.stageOf), stored apart (o.cal).
- Decision: "Better than last time" = first-sight spots only, both sets 6+ spots, a 15-point step up, and only while he beats the best one-button play (ledger `beatsBaseline`). Otherwise the line is plain numbers. The end card always shows the skill line ("You: 9 of 13 · one button (always fold): 6 of 13").

### HEAL W2-CLIMB: stages, home, words (2026-12-09, built)
- **B-231 a (decided, built): a stage model from his own play, no quiz.** 0 New (no hands); 1 Learning (under 300 hands, or clearly losing: the 95% win-rate range wholly below 0); 2 Steadying (300+ hands, not clearly losing); 3 Beating the loose table (+ 1 leak fixed and a positive skill line vs one button on 2 leak families, closed families count); 4 Crushing it (+ 3 fixed and the whole range above 0); 5 Aiming higher (opt-in from 4). Thresholds in `js/stage.js` `T`. The skill line and closes are measured at ClubWPT; 6-max alone tops out at 2. Gates (`stageGates`): 0-1 no Balanced mix, no Orbit math or calibration, Concepts at the basics, plain glossary; 2 Orbit card + calibration; 3+ both answers with BB per option, sizes, range views, deeper glossary; 4-5 thinking players. A hidden test override.
- **B-248 a (built):** Orbit review and Calibration default to Auto (follow the stage). An orbit review is offered as a dismissible card on home, never a panel over Next.
- **B-105 a / B-157 (built on home):** the daily set is "Today's practice" on every surface this lane owns; once done, the big button is "Play at the ClubWPT table" with practice as a small link; the Play tile carries a table recap.
- **B-246 a / B-230 a (UI built):** the win rate reads "Losing about 4 buy-ins per 100 hands" with "could be anywhere from X to Y" and BB per 100 (optional dollars); the skill line reads "You: 4 of 12 · one button: 8 of 12" beside the goal.
- **B-225 / B-115 a (built):** "Why you're losing" only while losing; at ClubWPT the postflop leak leads on the card and the panel.
- **B-077 / B-236 a / B-226 (built on this lane's surfaces):** `js/glossary.js` is the one meaning per word; every glossary word on home and the Leaks panel is a dotted, tappable word; types say how to spot them and the default when unsure.
- **B-240 a (UI built):** practice on the goal ("Practice: 6 of 8 right · only table hands fix it") and a "fixed it" line; the data contract is in heal/W2-CLIMB/NOTES.md (W2-SESSIONS).
- **B-121 / B-122 / B-136 a (UI built):** leak-fixed card in the past tense with BB, tag, windows, tally and next up, tappable; the reopen card is as big; the closed list shows the week check-up; the equity-vs-price line moved to the Leaks panel under light-call.
### HEAL W2-CURRICULUM (2026-12-09): the curriculum teaches the floor first
- Decision (B-247 a, B-232 a): the ClubWPT Ladder runs in dependency order, not by simulated BB: floor (hand class, position, hands to play, outs, who's who, light-call, stop-loss pledge), then the exploit rungs (fold-river, no-bluff-station, thin-value, pot-control), then upper rungs (sizing, multiway). Built: js/club-post-ladder.js PATH/TIER, data/floor-items.json.
- Decision (B-247 a): hands to play teaches the Balanced 8-handed chart, labelled Balanced; the seat lists name every raise (no "and more").
- Decision (B-229 a+b): every set (drill, checkpoint, test-out, leak set) is at least 40% contrast pairs, and the best constant answer scores at most half (4 of 8). Pair halves have opposite answers and carry the cue shown on the reveal.
- Decision (R4: B-127, B-147, B-030, B-238, B-250, B-242): a rung's text matches its items (a per-rung FITS filter drops items the text would answer wrong); one bluffing rule ("bluff only players who have shown they fold"), one sizing rule ("a hand a little ahead bets small, a strong hand bets big"); every rule carries worksWhen / stopsWhen / nextLayer.
- Decision (B-214, B-133): "pot" is everything in the middle now, his bet included; a bet's size is measured against the pot before it.
- Decision (B-243, B-116): home's #1 leak is never an unproven rung; call-maniac is off the path (sim value below 0); pot-control stays on the path because its items are counted (equity), marked "Unproven". **Reversed 2026-12-25 (v177):** re-priced on pool v9 it clears 0 (+644.8 +-339.2); back on the path with 16 counted contrast pairs.
- Decision (B-241): placement by test-out (6 spots, pass 5) on floor rungs and on any rung his record shows he plays well; stage ≥ 3 makes the floor optional.
- Decision (B-131 a, B-235): the light-call rule at stage 1 is "outs x 2, plus 3 outs for each of your cards above the board, against call / (pot + call)" (teach-back: x 2 alone folded 12 of 21 calling draws).
- Decision (B-233, B-084, B-253, B-251): Concepts teach in stage order (2 new per session), a new idea opens taught before its question, "Don't remember" does not double the queue; every card has inputs, a use-it step, an example and a next-idea door.
- Rejected here: B-095 typed answers (optional; not built).

### HEAL W2-DECIDER: one Decider, one reason source (2026-12-09)
- Decision (overseer sendback 2026-12-09/10): a next-time boundary is taught only when it is true as a rule for a stage-1 player (`teachableFlip` in decider.js). A read-type boundary is taught for any type the read seriously considered, or for any type when the change is what that type is known for: vs a maniac, check instead of betting, call instead of raising or folding (with a pair or a real draw), raise only two pair+; vs a calling station, fold to his bet, call instead of raising, no bluffs, value-bet one decent pair+. Never 'vs regulars' unless a read has a regular. Audit: heal/W2-DECIDER/dropped-sample.md.
- Decision (B-228): every reason, next-time and verdict line comes from one Decider object per graded decision (`js/decider.js`): his hand class (handclass), his win chance vs the hands that act this way (the engine posterior), the price, the read and how sure (the bettor named by seat in multiway, B-218), the players, the deciding factor and the flip factor. `js/reason.js` writes the words; poolbr, the Why sheet, replay, the orbit review, the drill and Ladder reveals and the 6-max drill reveals all call it. The canned per-pick templates are gone from poolbr.
- Decision (B-228 / B-244): the flip factor is re-asked by the engine where it can be: the read swapped to the opposite type (station/big fish/casual -> maniac, maniac/regular -> station), or folds shifted ±10 points when the sensitivity pass flags a flip; it only counts when the other action wins by `flipBar` = max(0.5 BB, 3% of the pot). Else a rule: the price break-even size, the class where calling starts (by street and bet size: big river bets need top pair with a good kicker), or the player count. `D.flip.source` says which. Preflop: the nearest hand of the same family whose answer differs, read from the same solved node.
- Decision (B-244): every graded decision carries one "Next time" line: under a Mistake chip, on the Why sheet (tap: the rule's works-when / stops-when / proof), on reveals, on each replay row, and on the orbit review's worst decision.
- Decision (B-234): Why sheet order is verdict + BB -> reason line -> next-time line -> which answer to follow; the rows, bands, facts and grids sit under "More", collapsed at stage <= 2 (`reason.getStage`, a stub returning 1 until W2-CLIMB's `js/stage.js` lands).
- Decision (B-245): preflop reasons name the hand group, the seat and the table ("Ace-6 offsuit is a weak offsuit ace: from the button against a raise in Balanced play, fold."); the preflop chip carries "hand: group from seat -> act". No BB price for preflop yet (said once in the verdict).
- Decision (B-207/B-208/B-203): a verdict names his move and the right one with the BB edge "on average"; a right answer also carries its edge. Every BB in a reason line equals its row (gate).
- Decision (B-204): "Both answers agree here." only when the action AND the size agree; a size or mix difference is stated; differences are stated, not blamed on the pool by default.
- Decision (B-205): a withheld table answer says what to do instead (by the price when facing a bet, check otherwise) and the status line never shows a bet when he faces one.
- Decision (B-201): ClubWPT Whys show one strength number (the win %); the own-hands rank and hands-vs-hands lines are words, the board-read bar is gone at the club table.
- Decision (B-224): action colour for bets/raises is violet (#b48cff); red is only Mistake (and losses).
- Decision (B-260): one provenance tag on each reason: solved / early solve / table model / rule of thumb.
- Decision (B-237): one line on every club Why: which answer to follow ('vs this table' at ClubWPT games; Balanced vs unknown or tough players).
- Decision: `data/rules.json` is the rules registry. Each rule: id, says (<= 15 words), worksWhen, stopsWhen, nextLayer, proof {kind, basis, value?, ci95?, proven}, stage; plus a glossary. DECIDER owns the schema; CURRICULUM adds rung rules.

### HEAL W2-WIRE: Wave 2 wired (2026-12-11)
- Decision: one rules registry file at runtime (`data/rules.json`, read by `js/rules.js`); `data/rules-curriculum.json` is a build input folded in by `tools/heal/rebuild-all-data.js`. W2-CURRICULUM's `js/rulebook.js` was removed.
- Decision: every baked table-model reason is the Decider's line (`tools/heal/bake-reasons.js`, gated by `--check`); counted items keep their counted sentence (they are priced by counting, not the model).
- Decision: the Why links to Concepts in two places: the rule tap's next-layer card, and the bottom of More (rangeadv, shape, combos postflop; combos preflop). Links stack the card on the sheet.
- Decision: at ClubWPT the leak tile hides while there is no leak (open or fixed); the climb card owns the "No leak yet" line.

### HEAL A-RIVER (2026-12-10)
- Decision (ROADMAP A2, AUDIT 5/6/13/14): the river pool model follows sources. Bluffs carry no size tell on the river (R7), maniacs bluff their river bets at least as often as equilibrium (R5/R6), passive river raises stay value-heavy (R8, ASSUMPTION), and stations call medium hands. Built in `js/bots.js` + `js/postflop/poolbr.js` (one predicate), with bands in `tools/score/pool-targets.json` `river`. The trust gate shows heads-up river calls (claims C3/C4/C7 pass) and keeps river raises, multiway river calls and multiway bets withheld. Claims went from 4 to 6 of 8; C6 (it would need a river overbet option) and C8 (multiway one pair) are left to decide.


### HEAL A-SHIP2 (2026-12-11)
- Decision (ROADMAP A2/A3, B-085): the river model (A-RIVER) and the limp-locked pool preflop re-solve (A-POOLSOLVE) ship together; every baked table-model price is re-derived on the new model before shipping (items full build, drills --reprice + a top-up harvest), so no stamp claims a model its prices weren't made on.
- Decision (R7-D14 lifted per seat): the ClubWPT first-in table answer is shown again at the seats where `tools/heal/poolsolve-firstin-test.js` passes on the shipped pool file (`js/app.js POOL_FIRSTIN_OK`; 2026-12-11: all 7 pass, shown at UTG..CO). BTN and SB stay withheld, and so does the BB in an unraised pot (limps / SB complete): the re-solve raises any two there, which reads like the pool's blinds over-folding; un-withhold only with a sourced blind-defend check. A withheld seat falls back to the labelled Balanced answer.
- Decision (B-243): thin value stays on the Ladder path (+261.4 ±82.8 BB/100 spots on the river model); call-down vs maniacs stays off (-194.8 ±640).
- Decision: a drill reveal names the habit the spot tests from its own answer (`spotHabit`): the contrast half of a leak type (a right river call, a right thin-value check, a right fold to a maniac) names the opposite fault, never the right answer.
### Trust gate: multiway value bets (2026-12-15, gauge v10-mw)
- Decision (ROADMAP A, "open the gate wherever a claim passes"): a multiway bet is shown and graded when there is no bet to face and the hand is very strong (two pair with both cards, a set, trips with a good kicker, a straight or better). Claims M1-M6 frozen in `tools/score/v10-mw/claims.md` before measuring; all pass.
- Kept withheld: multiway bets with one pair or nothing (C5, C8), every multiway raise, river raises, multiway river calls, bluffs into a station.
- Rejected design: also requiring the engine's tougher pool to bet (38 of 48 shown, under the frozen 90%). The cost against that pool is reported by the test instead (1.38 BB mean, 3.32 max).
- 2026-12-16 (gauge v11-mwr): a multiway raise on the flop or turn with a very strong hand facing a bet is shown and graded too (R1-R5 pass). River raises, and raises with one pair or nothing, stay withheld.

### A fuller leak list: habits and two new leaks (2026-12-16, gauge v11-leaks, lane TYPES)
Verdicts delegated by Levi (/your-call, 2026-12-15); approved scope items 1 (split the big type) and 2 (name the "other" spots and let them rank). Claims L1-L7, B1, B2 frozen in `tools/score/v11-leaks/claims.md` before the build.
- Decision: existing leak ids, counts, closes, drill tags, stage numbers and exams do not change. Habits are a layer under an id; a habit is read from the situation only, never from the answer or his pick.
- Decision: a "big bet" for a habit is half pot or more (price 0.25). The older `BIG_NEED` (a pot-size bet) is unchanged.
- Decision: a habit is judged by the leak judge on its own sequence, from 10 chances and 3 mistakes; under 40 chances it is open only when he is under 80% right. A leak closes only when no judged habit under it is open. A leak already closed is not reopened by the migration.
- Decision: the row names a habit when the habit holds more than half of the leak's lost BB (3+ mistakes); the row keeps the whole leak's count and cost. When the leak itself reads fine and a habit under it is open, the row is the habit's: its own count, cost and sentence.
- Decision: two new record ids, `club-post-big-hand-check` and `club-post-river-call`, typed last so no existing id loses a decision. They rank for top leak, have no drills yet and stay out of the stage count until they do.
- Decision: checking-a-big-hand reads "not a leak" at 80%+ right over 40+ chances without beating one button, because betting is right 99% of the time there. It still cannot close through one button.
- Open (overseer to rule): claim L2 player (d) cannot be named honestly; the engine grades his top-pair calls as right. Measured 12 of 15.
- Not built: habits for the other ids beyond the calling-station street split. (Drill spots for the two new leaks: built 2026-12-16, gauge v12-drills below.)

### Drill spots for the two new leaks (2026-12-16, gauge v12-drills, builder lane leaks3/drills)
Claims D1-D10 frozen in `tools/score/v12-drills/claims.md` (checker `tools/score/v12-drills/check.js`) before the build. Phase A (Truth: the drills cover every leak he can have).
- **v12-drills stage decision (2026-12-16, builder; the overseer may overrule): exits: old seven.** `club-post-big-hand-check` and `club-post-river-call` are drill-backed (`LEAK_IDS`, ten ids) and the drills, Today and the warm-up aim at them when one is his top leak. The stage count and exits (`stage.js` FAMILIES, "fixed N of 7", `js/exams.js`) stay on `STAGE_IDS`, the old eight ids = seven families, because `CLOSED_3` / `CLOSED_4` and the exam marks were frozen against seven. Rule from the handoff: move exits to nine only after `node tools/score/v9/climb.js --runs 30 --balanced` is re-run with the nine-leak pool and still passes. Re-run 2026-12-16 on the new pool (688 spots) against the old pool (381): the improver passes exam 2 / exam 3 at the same rate (87% / 60%), no one-button player or the stagnant learner passes more often, so nine would not break the climb gauge; moving the exits is still a separate step because the thresholds are tuned on seven.
- Decision: every Today set (12 to 30 items) for a player whose top leak is one of the two holds more than half spots of it (planDay, checked on 160 seeded runs each); neither side of the answer is under 30% (B-036): big-hand-check bet / check, river-call call / fold.
- Decision: river-call spots are heads-up river bets only (the trust gate withholds multiway river calls); big-hand-check spots have no bet to face and a very strong hand, and include multiway ones (a multiway very-strong value bet is shown, gauge v10-mw).
- Decision: the builder passes `hclass` to the trust gate, as serve time does (`keepSpot`), so a multiway very-strong value bet is no longer dropped at build; `tools/heal/data-invariant-test.js` passes `hclass` the same way.

### The why tag (2026-12-16, gauge v12-why, builder lane leaks3/why; ROADMAP phase C: what the app prescribes for a leak)
Levi delegated the verdict (/your-call, 2026-12-15). Claims P F O T L R W C B1 B2 frozen in `tools/score/v12-why/claims.md` (checker `tools/score/v12-why/check.js`, planted players through the real recorder and the real answer engine) before the build. The card already says "vs this table", so the new lines do not repeat it and never mix a Balanced number in.
- Decision: the top leak card gets one block under the numbers: a drill-versus-table line, a verdict and one next step, different for each kind. `unknown` (under 80% in drills and under 80% at the table): "do the lesson on it first, then the drills". `knows` (80% or more in drills and clearly worse at the table): "play it at the table. More drills will not fix it." When the second kind has a "when" read, the next step is that one: after a big loss "stop for a few minutes", late in a sitting "play shorter sessions", on fast decisions "take a few more seconds on this spot".
- Decision: floors. Drills 12 or more, table 20 or more counted decisions of that one leak; under either floor nothing shows and the card is as it was (byte-identical, claim C). "Clearly worse" is a 15-point gap with the two 95% Wilson ranges apart (`js/noise.js`, the same rule as leak-closed). A "when" read needs 20 decisions in the condition, 40 outside it, and 3 separate big-loss events for the tilt read.
- Decision: the condition is judged against his own baseline for spots of the same difficulty, not against a flat rate. His baseline is fitted to one spot rating (`js/why.js fitRating`, bisection on `expect()` in `js/rating.js`); a condition shows only when he is worse than that rating predicts by 15 points or more and the ranges are apart. `liveRating` rebuilds a spot's rating from the stored options and pick and matches all 688 stored drill ratings. A decision with no rating is left out of the "when" reads (Anderson 2016: difficulty matters more than speed). The largest gap wins; at most one "when" shows.
- Decision: fields, ClubWPT only, going forward. A hand gets `sit` (the time its sitting began: a new sitting starts after a 30 minute gap) and a decision gets `ms` (time from the hero's turn to the answer, capped at 120 s, none for auto actions). Hands and decisions saved before this have neither and are never filled in: they count in the drill-versus-table kind (it needs only counts) and give no "when" read. A sitting that began before the field existed stays unstamped; the next sitting is stamped. 6-max is unchanged.
- Decision: the big loss is 50 BB, the window is the 12 hands after it (Smith, Levere and Kurtzman 2009 look at the hands after a large pot); "late" is 90 minutes into a sitting; "fast" is the quickest third of his own decisions by `ms` (the cut is his own, not a fixed seconds figure).
- **Speculative: the tilt and fade reads, and the fast read.** Each shows with "Early read." on the card. The evidence is thin: the after-a-big-pot effect (Smith, Levere and Kurtzman 2009, R6; abstract and a news report read, not the full paper) is a population average over a large online sample, and loss sensitivity differs a lot between players (R8b); the fade-after-90-minutes line is a convention, not a measured threshold for him; fast-play errors are easily explained by easy spots being quick (Anderson 2016), which is why difficulty is controlled; the sample needed to see a personal effect is probably well over a thousand hands (R31) while the store keeps 400. In practice a real store will rarely reach 20 condition and 40 baseline decisions of one leak, so the "when" reads will often not show; the kind line (drills versus table) is the part that is solid.
- Decision (beyond the brief): a third "when", fast decisions, was added because the same machinery and a planted player (rushes: 25% right on the quickest third, 85% otherwise) gauge it, and `ms` is stored anyway. A hard-and-fast player (quick only on hard spots) is in the gauge as the difficulty trap: a flat fast-versus-slow split would flag him, the difficulty-adjusted read does not.
- Ship note: `js/why.js` and `js/why-text.js` are new files and must be added to the `FILES` list in `sw.js` when `CACHE` is bumped; the lane did not touch `sw.js`.
- Not built: tilt or fade advice that changes the drills or Today (the card only names the next step); a "when" read for the clean case of several leaks at once; a stack-swing field (the 50 BB loss is read from the recorded results of the hands before).

### Diagnostic questions behind the leaks (2026-12-16, gauge v12-diag, builder lane leaks3/diag; ROADMAP phase C: what the app prescribes for a leak)
Levi delegated the verdict (/your-call, 2026-12-15). Claims B N P G S W R U X B1 frozen in `tools/score/v12-diag/claims.md` (checker `tools/score/v12-diag/check.js`) before the build. Method: hinge questions (Dylan Wiliam, "Designing great hinge questions", R20 in `research/leak-library-2026-12-15.md`): every wrong option is the answer one named wrong rule gives. The number it moves: one cause behind several leaks gets named and linked to its Concept card instead of each leak being drilled on its own.
- Decision: a hinge card is a new Concepts card type, not a new room (`CONCEPTS.md` "The hinge card"). It reuses the card screen and lives in the Concepts store under `diag`; answering one never touches the memory items, meters or schedule.
- Decision: six gaps, three named wrong rules each, ten bank questions each, five served: `price` (a call's price as a chance to win), `outs` (cards that finish a draw), `multiway` (a hand against more players), `bluff` (how often a bluff must work), `range` (counting his hands), `plan` (how big the pot grows by the river). Every number is computed by code (the engine's hand evaluator and chance estimate, the Concepts bet formulas); the checker recomputes each one with its own copy of every rule. Question bank: `data/diag-bank.json`, built by `tools/build-diag-bank.js`.
- Decision: a gap is named when one wrong rule is picked 4 of 5 times; 4 or more right is "clear"; the rest is "mixed". Random guessing is named falsely about 4.7 percent of the time per gap (checked at least 93 percent clean over 2000 runs). A "Not sure" button is no option, so it never builds a diagnosis.
- Decision: serve when two of a gap's surface leaks or habits are open (a habit under a leak already counted is not a second symptom) and the gap was not answered in 14 days; the biggest count first, then table order. One block, one button, on the ClubWPT leaks screen under the top leak card. The result names the gap in one sentence, says which wrong rule he followed, gives one "Next:" step and a button to the Concept card. Abandoning a set mid-way saves nothing.
- **Left out, with reasons (the rest of the ten in research 3b):** ignoring cards that help him and beat him anyway (needs a chance to win against his range on two boards; no range engine that is not model-dependent, so any figure would be invented); "can't fold or he can bluff me" and misreading what a bet size means (both ask how often a passive player's big river bet is a bluff, unmeasured folk wisdom in `CLUBWPT.md` B6 and behind the trust gate, TODO C6 and C8; the break-even half is the `bluff` and `price` arithmetic); prefers winning small pots (a measurement on his own pots, already the shape block's "wins small, loses big").
- Speculative: the diagnosis threshold, the five-question set and the 14-day wait are design choices checked on planted answerers, not on a real learner; whether a diagnosed gap makes the linked leaks shrink is the transfer check still to do (CONCEPTS.md future iteration 3).
- Ship note: `js/diag.js` and `data/diag-bank.json` are new files and must be added to the `FILES` list in `sw.js` when `CACHE` is bumped; the lane did not touch `sw.js`.
- Not built: serving a gap from Today or the Concepts screen; changing the drills or Today to follow a diagnosed gap (the result only names it and links to the card); the three left-out gaps.

### Whole-game shape numbers and the sizing habit (2026-12-15, gauge v11-leaks, lane SHAPE)
Verdicts delegated by Levi (/your-call, 2026-12-15); approved scope items 3 (sizing as its own leak) and 4 (whole-game shape numbers). Claims S1-S4, B1, B2 frozen in `tools/score/v11-leaks/claims.md` before the build.
- Decision: one block, "How you play overall", on the ClubWPT leaks screen under the leak list. One source: `js/shape.js` (pure, stored ClubWPT hands in). Hands and results are the same stored hands the ledger counts; shape.js adds only what the ledger does not count.
- Decision: a published "healthy range" is never a grade. It shows as small "most winning players: X to Y" text with no colour; the sources disagree and none is for 8-max (research section 4).
- Decision: every number has a floor and reads "too few hands" under it; every flag has a higher floor and shows nothing under it. A flag also needs its 95% bound clear of the winners' range where it is a rate, so noise alone cannot fire it.
- Decision: "pots won" and the average win / loss are over hands he did not fold before the flop (a walk counts as a small pot won); the averages are his own result in BB, not the pot size (the pot size is kept in the data as `pot`).
- Decision: his choices never read assisted, auto or withheld decisions; a hand with any assisted decision is left out of how-hands-ended numbers. The per-100 money split counts every hand, like the ledger's win rate.
- Decision: an old hand whose fold street is not in the record is "unknown", never guessed. New hands store `foldStreet`.
- Sizing habit rule: Spearman rank correlation between hand class (weak pair .. monster) and bet size as % of pot, over his own postflop bets and raises with a pair or better; flagged at rho >= 0.3 with a one-sided permutation p <= 0.01 (1,000 seeded shuffles); nothing under 40 such bets. Measured: planted 10/10 and 200/200 seeds, random 0/10 and 0/200.
- Decision (overseer sendback, 2026-12-16): at most three flags show, in a fixed order with the money-backed ones first (value bets too small, small pots, calls down too weak, folds too easily, size gives the hand away, calls more than he bets); every flag carries a "Next time:" line of 12 words or fewer; numbers under their floor are one card naming the nearest one, not a row each; the two results are per 100 of all his hands with a "Together" row that adds them up.
- Built as well: "bets too small with strong hands against callers" (row 38), only from graded vs-this-table bets where the answer was also a bet and a likely calling station was in the hand.
- Not built: the opposite sizing habit (big with weak hands), a scared small bet multiway (row 44), a "losing without showdown" flag (row 51: the number is shown, no flag; no source gives a threshold).
- Decision (leaks3 B1, 2026-12-16): the three "next time" lines that had never been seen on screen were shot at 390x844 (`shape-shots.js` cases folds-easily, size-tells, low-aggression, classic and paper, 0 breaks). Two read badly and were reworded: size-tells next line is now "Bet about the same size with strong and weak hands." (was "Against players who watch, bet the same size strong or weak."); folds-easily detail now ends "Some of those folds were probably too early." (it claimed the folded hands "would have won", which the record cannot know).
- Decision (leaks3 B2, 2026-12-16): when the "numbers show after N hands" card is on screen and hands were left out because the coach was on, the block adds one line under it in the Home notice's own words (v63): "N of your last M hands didn't count: the coach's pick was on screen." (`data-shape-helped`, `js/shape-ui.js`). The small note line drops its own "played with the coach on are left out" clause when this line shows. No card, no line.
- Decision (leaks3 B3, 2026-12-16): the showdown flag bars were measured from the ClubWPT bot pool's own winners, gauge v12-shape (`tools/score/v12-shape/claims.md` frozen before measuring, `measure.js`, `result.json`). Winners (pooled net above 0 after rake, 95% interval clear of 0): reg, nit, casual; 800000 hands, 6400 stints of 1000 hands. Their stints show WTSD p10 / p90 = 21.9 / 33.3 and W$SD p10 = 45.5; the other three types show WTSD 32.8 to 43.0 and W$SD 34.7 to 51.8. Measured bars 33 / 22 / 45 against the current 32 / 22 / 46: within 2 points, so the current bars (`wtsdHigh` .32, `wtsdEdgeLo` .22, `wsdLow` .46) stay, with this source noted in `js/shape.js`. Caveat: the bots' parameters are assumptions tuned to the real preflop cards, so this is the pool model's winners, not the real site's.
- Decision (leaks3 overseer fixes, 2026-12-16): (1) the "You have N so far" count on the too-few card counts only hands that count: the three money-per-100 rows (which add every hand with a known result, so the ledger's win rate adds up) never name the card, and the note line now prints "N counted", so on one screen counted + the coach-on hands + older unknown-ending hands = the hands in the block (8 + 41 + 2 = 51 in the shot). `counts.counted` in `js/shape.js`. (2) The "most winning players" text under went-to-showdown and won-at-showdown is derived from the flag bars in `RULES` (`RANGES` in `js/shape.js`, one source): went to showdown "22 to 32%", won at showdown "46% or more"; the source is the B3 pool measurement above (winners' p10 to p90 33.3 / 21.9, W$SD p10 45.5, kept at the current bars). A number outside a shown edge is the flag's first condition: calls-down-light also needs the other number out (more than 32% to showdown AND under 46% won there) and both flags keep their noise test, so a small sample stays quiet. The top edge is now strict (more than 32%), so exactly 32.0% is inside as the text says. Bets per call (2 to 3.5) and won after the flop (44 to 48%) keep the published ranges; no flag uses them as a bar. Test: `shape-test.js` "one source" (just inside and outside each edge, 20000 flops).
- Decision (leaks3 B4, B5, B6, 2026-12-16): B4 (a habit is named only at half the parent's lost BB) and B5 (big-hand-check reads "not a leak" for an always-bet player) stay as decided. B6 skipped: `js/bots.js` and `js/engine.js` have not changed since v95, so the pool's turn betting is the same as when gauge player d was run.

## The high score: Table Rating (Feature Swipe, 2026-12-14, ROADMAP phase B) (Y, all 10 + 1)
Levi: "I love it. Implement it all." Claude orders the work (PHASE-B.md).
1. Table Rating on Home: one Glicko-2 number with its ± band and a trend line; graded first-sight decisions on trusted spots, coach off.
2. Balanced Rating: a second number vs the solver's equilibrium, shown under Table Rating, never mixed with it.
3. Weekly check-up: ~20 fixed loose-game postflop spots a week, never served in drills (held out), ~6 min; result in BB per 100 decisions vs last week.
4. Every spot has its own rating (difficulty from how often players miss it); shown after answering: "this spot 1350, you 1240".
5. Spots served at his edge: Today aims for 70-85% right from spot ratings just above his.
6. Stage exams: each stage ends with a short exam; pass marks frozen from simulated players (climb gauge v9) before he takes one.
7. Placement test: a first ~15-spot test seeds the starting rating.
8. Rating moments after a set: "+18 -> 1258" and the decision that moved it most.
9. "Am I winning?": estimated BB/100 vs the pool from decision costs (with a range), labelled as a model estimate.
10. Rating history: Progress chart over time, exam flags, check-up dots; tap a dot for that week's misses.
11. (Levi's own) **Pre-session warm-up:** a short mental warm-up before sitting at ClubWPT Gold (and a normal-table version): he fills in the table he's about to play (stake, players, what they look like), and it serves a few minutes of only the hands and spots that matter, chosen intelligently by the app. Levi: "don't ask me how to implement it or what it should be based on".
Maybe later: none. Rejected: none.

## Home design (Levi's pick, 2026-12-17, ROADMAP F.2)
From round 2 (`research/home-mockups-2026-12-17/round2.png`): **Home = D's Table Road + G's path, with F's after-session moment.** E (rank card) not picked as a screen; its "what the number means" survives as the one-tap meanings.
- Rivals on the road are gauge v9's simulated learners (names ours): Bet-Every-Hand Bea 921, Calling Cal 1235, Stuck Sam 1347, Check-Fold Carl 1503, Climbing Kim 1683.
- Arenas are the stages the exams open: the loose table at 1450 (exam 2), Crushing it at 1575 (exam 3), then Climbing Kim.
- The old home stays whole as the "Everything" view (nothing removed).
- Steals and what was not taken: `research/home-build-2026-12-17/STEALS.md`.

## Home direction reset (Levi, 2026-12-17, ROADMAP F.2; research/home-diagnosis-2026-12-17/PLAN.md)
- v115's Home "doesn't look like the home page of an app I want to use". Diagnosis: the Linear design system (a calm office-tool look), mockups translated instead of copied, a gauge that measured reading and not wanting, nothing new between visits, no senses.
- Decision: **game look on Home**, copied from mockups D/G (Duolingo-style chunky buttons, Clash Royale arena and jewel colors). Linear stays on the dense tool screens.
- Decision (reverses the 2026-12-14 rejection, earned form only): **solving streak** (a day counts with at least one new spot right), **learning quests** (acts like "fix 2 of yesterday's misses"), **day pips** (the first 5 new spots right). Still rejected: leagues, loss-framed nags, energy gates, paid or gambled multipliers.
- Decision (Claude's call, delegated): no scheduled 1-hour review step and no "spot of the hour" clock (engagement without a learning case; the daily spacing stays). A single daily reminder is parked until a push sender exists.
- Decision: Home's design target is gauge v14-pull (Levi's 1–10, a blind rank against real game homes, measured opens per day); v13 rows and P1 become guards.
- Decision (Levi, 2026-12-17): rivals must never feel random. **One cast:** the road's rivals are the table types he plays (station, maniac, nit, casual, reg), shown as his own returning regulars with a face, a 'plays like' line and a place he met them. Each rating is that type's own `decide()` scored on the rated spots (measured before it ships). The v9 student ghosts (Bea, Cal, Sam, Carl, Kim) retire from Home. Gauge v14 guard: blind readers must say who the next rival is and why passing them matters.

## Rivals with faces (v117, Levi 2026-12-17: "prioritize the faces, close the gap")
- Decision: **the five rivals keep their names and get faces.** PLAN §8b showed the real table types' own `decide()` don't separate (1389–1574, overlapping), so the road keeps the measured v9 learner ratings (921 / 1235 / 1347 / 1503 / 1683) and **each rival is cast as one table type**: Bea the maniac, Cal the station, Sam the casual, Carl the nit, Kim the regular. Honest about it: the card says how the type plays and that people like him sit at Levi's tables; it never claims the number is that type's own score.
- Decision: **Chess.com bot cards, copied.** Tapping a rival opens a card: a big bust, name, type badge, rating, "N to pass", a first-person bio, one line on how to beat him, and up to 3 player names from his own roster who play like him ("Like him at your tables", read from `pc-roster-v1`, never created by it). Passing a rival shows his beaten face, a "Passed" ribbon, his defeat line, and what passing means ("You beat casuals now.").
- Decision: **meet, don't interrupt.** No modal on Home (it would break v13 H1/H4). The next rival carries a pulsing "New" tag until his card is opened (`pc-rivals-met-v1`, a never-play store).
- Decision: **rivals above you stay hidden.** Silhouette with a lock, "???", no bio, like gym leaders you haven't reached. The arena (tap) lists all of them in order with You placed among them.
  - **Changed 2026-12-21 (Levi: "Passed Carl. He's still locked. Fix to your liking"):** passing a rival unlocks him for good, on rating alone; a later drop never re-locks him. The next rival always shows his face, even past the arena mark. Only rivals beyond that stay "???", and the row says who to pass to unlock them. The weekly test opens arenas, not faces.
- Decision: faces are drawn locally (ComfyUI, Z-Image Turbo), 240px webp, about 10 KB each. No licensed or celebrity likeness, no runtime AI.
- Decision (earned form, enforced): the solving streak counts a day only when at least one answer is right (`notePractice` sits behind a right answer; `run6-reward-test` now guards that instead of "no streak at all").

## One app, one look (v120, Levi 2026-12-17, /backtrack then /your-call; ROADMAP F.6)
- **Decision:** the navy jewel of Home is the whole app. DESIGN.md is rewritten around it (the Linear base is gone). Supersedes
  "Look contest, 2026-12-03" (Classic + four opt-in Looks) and v117's "the dense tool screens stay Linear".
- **Removed:** the five Looks (`css/look-*.css`, their fonts) and the Look and felt settings. A saved `look` or `felt` is ignored.
  - **Changed 2026-12-25 (Levi: "My chosen table themes aren't reflected"):** the table colour is back (Blue, Green, Red, Dark; v175), cloth only, and a saved `green` applies again. The five Looks stay retired.
- **The table:** a blue felt oval on a dark rail with a gold rim; each seat is the player's face with the position as a tag;
  card backs on the seats are gone on the phone (a face in colour is in the hand, a grey face has folded); empty board slots are
  faint outlines; the hero's box shows his own face.
- **Faces for every player** (Levi: "every player at the table should receive a picture, if they're cheap to make"): 78 drawn
  locally (Z-Image Turbo, the rivals' style): the 50 regular names, the 16 strangers, 12 spares for any other name (hashed, so a
  name always has the same face). One 212 KB sprite. Usernames stay off the seat (2026-11-28); the face is the identity.
- **Bet chips show the amount and the size** (Levi: "every bet … a big blind number and a percentage number"): the % is the bet
  as a share of the pot before it (a raise: raise-by over the pot after calling), the solver standard (GTO Wizard and the
  desktop solvers label sizes this way; PokerStars-style clients show amounts only). Calls and blinds show the amount only (a
  call has no size of its own). The number he needs to call ("To call you need 20%") is a different one and stays in the coach.
- **Rejected:** a 3D table rendered in Blender (a CSS felt keeps exact seat geometry for the table rules and costs nothing);
  type-coloured rings on table seats (they would give away a player's type before he has read it).

## Table names, turn-order highlight, faces that stay (v123, Levi 2026-12-17)
- Settings "Game" → "Table": **Loose table** (ClubWPT 8-max, left, the default for new installs) and **Tight table** (6-max). A line under the picker says what each one is. Not "Pro table": the 6-max bots are normies with one leak each, not pros (TODO Later: the tight table grows up).
- The turn-order highlight is off by default and turned off once on phones that saved the old default. It stays one tap away in Settings.
- Seat faces keep their element across renders (no flash on every action). `tools/face-keep-test.mjs`.
- Session spots: the cards come first (under the spot line), so a set opens at the top and never auto-scrolls. The chase strip has its own row and never runs off the right edge.

## Taste-Team round 1 (2026-12-17; taste-team/rounds/round-01/)
Levi: "I approve the full menu in order." Build order as the head judge set it; each names its ROADMAP phase.
1. **I-100 Every simple rule wears its truth rate** (A): each one-line Ladder rule shows "matches in X of Y spots here" against the vs-this-table answer; exceptions open at Stage 3; a rule under ~8 in 10 is rewritten before it is printed. First: rungs 11 and 13.
2. **I-045 Cards Took, You Took** (F): end-of-hand bars split what the cards took from what his decisions took; the "good call" stamp only on a trusted grade.
3. **I-044 The Caller Line** (D): in review, the solver re-asked at 2, 3 and 4 callers ("4 callers: check · 3: bet"), only where the multiway trust gate passes; otherwise "not trusted at 4 yet". **Measured and dropped, 2026-12-27:** built, then asked on 24 multiway spots: in 0 did the firm answer change with one caller fewer or more, so there was nothing to teach. Pitch again only with new evidence.
4. **I-029 Your rating, spot type by spot type** (B): performance ratings per leak type and player count from the rating log, under the one Table Rating, with a rival's face and a Train button.
5. **I-058 Mail From the Solver** (A): "not trusted here yet" decisions queue for the overnight solve and are graded late with an "arrived overnight" mark (with I-108's queue).
6. **I-025 Cracked walls in old hands** (C): stored decisions whose trusted answer is a move his stage doesn't teach yet carry a crack; passing that rung deals them as a set.
7. **I-133 The apprentice tastes first** (wildcard, C/E): the coach fades as he climbs; he grades himself before the reveal, stored beside the engine grade and never changing it.
Direction questions, judge's leans standing (Levi approved the menu with them as defaults): (1) rules deepen and old hands reopen now, the fading coach as the Stage 4–5 gate, no per-stage world change; (2) a late overnight answer moves the Table Rating, marked "arrived overnight", exams stay frozen; (3) a rule's truth rate counts against vs this table through Stage 3, Balanced from Stage 4.
Rejected: none. The other 122 ideas sit in the cellar with "ripens when" notes (taste-team/ledger.md); first pull: I-081 Flip Line.

## Taste-Team round 2 (2026-12-17; taste-team/rounds/round-02/)
Focus: top pair, four callers, at every stage. Levi: "I approve all. You answer the questions." Build order as the head judge set it; each names the round-1 yes it builds on.
1. **I-181 Freeze Before The Call** (F, on I-045): end-of-hand "Back to the flop" when "your call took" is over 1 BB; reopens that decision, grades a "second try" stamp that never changes the first record.
2. **I-164 Three Telegraphs** (C, on I-100): every multiway decision tagged telegraph 1 (a passive caller raises), 2 (a lead into the field), 3 (the quiet player bets big on the river) or none; "3 telegraphs, 2 read" on the session line; telegraph 1's counter card shown once on the reveal, after he acts.
3. **I-157 The Price, Turned Around** (C, on I-100/I-044): on multiway value-bet reveals, one Need/Win bar per caller from the range peek; grades unchanged.
4. **I-197 Two Boards, One Stone** (C, on I-044): 10 library flop pairs that differ by one thing, answered both before either reveal, changed card ringed; practice, not scored.
5. **I-194 Cast The Pot** (D, on I-044/I-058): one stored flop, casts of callers he picks; only solved casts offered, the rest "solving tonight".
6. **I-138 The solo endorsement** (C, on I-133): one top-pair four-caller hand with no chips or hints, graded at the end, dated entry on Progress; unlocks after I-133 self-grading passes on three sessions.
7. **I-169 How Sticky, Not How Many** (wildcard, C/A): Stage 3 concept card from E013 (stickiness changed 28 answers, caller count 4); the Caller Line's Stage 3 layer adds stickiness.
Direction answers (Levi delegated; the judge's leans): danger shows only after he acts (I-158's pre-action flash stays in the cellar); regulars show "what you've seen from Cal" as a plain hand count with no answer change until they get real personal habits (I-172, I-207 wait); Stage 1 keeps every table button and simplifies only the coach's words (I-163 stays cellared).
Rejected: none. 71 others in the cellar with notes (taste-team/ledger.md).

## Taste-Team round 3 (2026-12-17; taste-team/rounds/round-03/)
Focus: the morning after a losing ClubWPT night. Levi: "I approve all." Build order as the head judge set it.
1. **I-251 Which Pot Hurt** (C, on I-100/I-045): after "Lost", optional eight pot pictures mapped to the eight leak ids; each shows his stored rate vs the trusted right rate ("not trusted here yet" otherwise), then a 3-spot drill. The tap earns nothing.
2. **I-257 One Threat For Today** (C, on I-100/I-029): one Home card naming the tapped pot type (or top leak) and its rule; set end counts "met N, handled M, +BB". Never marked when dealt; the count shows after he acts.
3. **I-289 The Loss Didn't Follow** (B): the same eight postflop spot shapes each morning, fresh cards; the after-Lost vs other-mornings line hidden until 5 of each and noise-guarded.
4. **I-253 Tell The Night Shift** (D, on I-058): the tapped pot type weights the PC's overnight solve plan; new spots arrive through the Mail From the Solver tray.
5. **I-247 The Mimic Plays All Night** (B #9): a copy of his game fit from ledger frequencies plays 10,000 hands overnight vs the loose-table bots; "vs this table", never in the rating; shows only what one fix is worth until the copy matches his ledger.
6. **I-292 Lose the Least** (wildcard, C): spots where every play loses get a header and reworded reveal; EV counted from the start of the hand so fold shows chips already in. Grades unchanged.
Direction answers (judge's leans, Levi approved the page with them as defaults): the pot pictures are optional after "Lost"; the Mimic shows the fix's worth before any raw BB per 100.
Rejected: none. 67 others in the cellar (taste-team/ledger.md).

## Taste-Team round 4 (2026-12-18; taste-team/rounds/round-04/)
Focus: what only we know, worth more than the priciest solver. Levi: "I approve all." Build order as the head judge set it.
1. **I-360 Too Close To Call** (A): on library-backed reveals, after he acts, two overlapping EV bars and "too close to call", sized from that file's own stamped % of pot; no stamp, no band.
2. **I-376 Win If Right, Cost If Wrong** (A, vs this table): on the 40 "depends on the table" Ladder spots, one after-act line with two BB numbers from E013 (pool as modelled vs tightest pool tested); never compared with the Balanced answer.
3. **I-406 Write It, Then Get It Signed** (A, C): three-dropdown rule writer at set end, checked nightly across the 24 pool versions; outcomes include "Not enough solved spots to sign"; "My signed rules" on Progress; out of the Table Rating.
4. **I-378 The Doubt Has An Address** (A, F): the Why card re-cut into five fixed rows (board, betting, who's in, Balanced, this table), each with a sure / lean / unsure dot; Balanced and vs-this-table never share a dot.
5. **I-341 The Engine Pays Its Fines** (A): version stamp on every ledger row ships first (time-critical); later a monthly page listing answers that changed after he was graded, priced through noise.js.
6. **I-402 Played Out To The River** (D, A): spare nights re-solve 30 stamped BTN-BB-SRP flops at full depth; "Played out: held / changed"; changes go through accept.js, old version kept.
7. **I-395 The Last Stage Has No Key** (wildcard, E): top-stage exam on 12 frozen spots nobody has solved yet, graded next morning out of the spots that settled.
Direction answers (judge's leans): near-ties inside the engine's error count as Fine for live grades; frozen exams unchanged until their next freeze. Wrong old answers are listed and priced; old grades and the rating stand.
Rejected: none. Others in the cellar (taste-team/ledger.md).

## Taste-Team round 5 (2026-12-18; taste-team/rounds/round-05/)
Focus: thumb-only, one-handed table feel (Phase F; no grade changes). Levi: "I approve all." Build order as the head judge set it.
1. **I-422 The Hand Tray Never Moves** (F): every study screen's answer row in one bottom tray at the same y, above the safe area; Stop moves to a bottom corner; table row only with 0 table-shots breaks.
2. **I-445 The Park Notch** (F): pull down past 120 px on the felt (Space-hold on desktop) parks the hand face down; pull up resumes; ledger writes unchanged.
3. **I-478 The Turn Knocks Its Price** (F): a knock / light clicks / stack drop keyed to the call price, only when his buttons light; edge glow + one tick in silent mode (with I-440).
4. **I-439 Snap Deal** (F): after a swipe-fold the next hand deals at once; the old hand plays out in memory and stays as a one-line ghost at the top that opens the same review panel.
5. **I-424 Drag The Bet Onto The Felt** (F, with I-430): **Levi: press any size chip (2.5BB or any preset, and Raise itself) and drag it onto the felt; release commits that size in one motion, no second tap.** Drag back cancels; one tick per size stop; ghost chip obeys table rules T2–T4; plain tap keeps today's raise sheet; 0 table-shots breaks. **Built v187** (`js/bet-drag.js`).
6. **I-427 Four Keys, Every Room** (F): keys 1–4 and gamepad face buttons map to the tray's four slots everywhere; "more" opens sizes as four slots so Min and All-in stay reachable. Ships after I-422.
7. **I-450 Same Chairs When You Come Back** (wildcard, F): the same faces in the same chairs on return.
Direction answers (judge's leans): Snap Deal's old hand is a one-line ghost at the top, a tap opens the same review panel. Back arrow and backgrounding auto-park the hand; the next Play the same day opens it Parked; it never times out into a fold.
Rejected: none. Others in the cellar (taste-team/ledger.md).

## Taste-Team round 6 (2026-12-18; taste-team/rounds/round-06/)
Focus: Levi's "Your account, your face, your friends". Decided before the round: an account before the first hand, no guest play (Levi: "it's a risk to play any amount and log progress and then not create a login and not get it saved"); progress lives with the account, with an optional device backup file and the same account on other devices, working offline; a profile face picked or built in the bots' painted style; friends who compete on poker progress. Levi: "Yes I approve all." Build order as the head judge set it.
1. **I-531 The Locker Has Your Name** (F; COMPARISON "Sync across devices"): first screen "What do they call you?", one name field and one button; the app hands you a recovery phrase (5 words, or rate-limited guesses) shown once on a card; account works offline and registers with the server at the first reveal. Passkeys only over HTTPS.
2. **I-509 Pick The Closest Regular** (F): the face builder is a walk over pre-painted faces: pick the closest, then one trait per tap (gender, skin, hair style, hair colour, glasses/hat, shirt). About 12 bases x 6 one-trait neighbours painted overnight (tools/faces/draw.py) into a player sheet; no photo upload.
3. **I-516 The Save Log** (F): Gear → Your data → History lists every kept save (time, device, what changed via backup.js summarize()); server returns summaries only, never stores; restore later.
4. **I-556 Tape On The Frame** (F/B): 0–7 white tape bars on your face ring, one per closed leak (existing closing rule), off again if a leak reopens; drawn in code over any painted face.
5. **I-525 The Visit Card** (F/B): tap a friend's face to see his Table Road read-only with a "since you last looked" strip (passed a rival, closed a leak, passed a checkpoint); he chooses what's shared.
6. **I-515 Ties Inside the Band** (B): friends whose rating bands (2 x RD) overlap share one step, "too close to call"; RD > 110 shows "?" beside the board; Table and Balanced are separate boards.
7. **I-564 Last Month's You** (B/C): one seat at the loose table plays your shape from 30 days ago (nearest bot card), graded vs this table only, with a "You, <date>" ring and the leak it carries.
8. **I-521 Merge, Don't Choose** (wildcard, F): two devices that played offline merge (hands by id, rating rows replayed in time order through rateOne()) instead of "which copy do you keep?".
Direction answers (judge's leans): a friend sees your face, stage ring and tape by default; rating and leaks only if you switch them on. ~~Accounts on the PC server through the Funnel come by invite link only.~~ **Overruled by Levi 2026-12-18:** "everyone who uses this should be able to just set their own password like a normal human" and "you have my okay to do what it takes": a username plus their own password (the five-word key is gone), open sign-up, server public through Tailscale Funnel with limits (sign-ups per IP and per hour, 300-account cap, request rate, 300 MB per profile, free-disk guard, 20 devices). No email until password reset is real (needs a mail service). Player faces come from their own painted sheet, never a bot's face.
Rejected: none. Others in the cellar (taste-team/ledger.md).

## Taste-Team round 7 (2026-12-18; taste-team/rounds/round-07/)
Focus: Levi's desktop backtrack: "a new fresh take on a Management console/dashboard ... frictionless legibility and have more available than what we currently see ... They should feel like a hustler and an expert strategist or optimizer. It should be dopamine maxxed." Backtrack point (taste-team/rounds/round-07/BACKTRACK.md): the desktop concept "phone app + side panes" (desk.js, fd57457c) is thrown out; old state at tag pre-console-backtrack-2026-12-18. Levi: backtrack go, and "I approve all, I'm in support of ambition here." Build order as the head judge set it.
1. **I-683 Grid, Flag, Debrief** (F): the console frame. One fixed grid at >=1000x600 (4x3 at 1920, 3x2 + hero at 1366) with a hero slot top-centre; the phase comes from the last graded decision's time plus the clock: GRID (before a session), FLAG (within an hour after), DEBRIEF (first open after 5 a.m.). Only the hero swaps; every tile keeps its own cell. No "during" phase. I-682 (the table slides in, console folds to a strip, numbers fly home on Esc) is its second slice.
2. **I-608 The Ticker Tape** (F/C): a strip of the 8 leak types across the top, each priced in BB per 100 of that leak's decisions, with the last visit's value stored beside it; cheaper = gold ▼, pricier = red ▲; labelled "vs this table".
3. **I-663 The Undercut Call** (C): under the next rival: sessions to pass, and the same with the priciest leak closed; "too close to call" when the band blurs it; one click starts that drill.
4. **I-639 The Neta Case** (F/D): last night's accepted flops (tools/solve9 accept.js), each with his graded decisions on that flop family and their BB cost; a flop with no hands says so; one click deals a hand on it.
5. **I-641 Pick Your Table First** (C/B): the Mimic run overnight against three line-ups (station-heavy, mixed, reg-heavy); three BB/100 ranges on a Grid-phase card; overlapping ranges say "no clear edge between these".
6. **I-602 Giant Kills** (F): five framed cards from the rating log: right on first sight, ranked by spot rating minus his rating; a newcomer enters only by beating the fifth; each opens the replay.
7. **I-629 Make The Book** (B): he drags a marker under a regular's face to call one pool number (first: the station's river fold rate); stored with its date; graded when the next profile-card batch arrives.
8. **I-671 Leak Chains** (wildcard, C): "after A, B follows at N x your normal rate" pairs from the ledger, shown only when the pattern clears its band; a single arrow card in the Debrief phase.
Direction answers (judge's leans): the frame is Grid / Flag / Debrief; Make The Book asks only when a new profile-card batch is due.
Console colours: up = gold, down = red; green stays the coach's pick only.
Rejected: none. Others in the cellar (taste-team/ledger.md); I-682 Box Box ripens as the frame's second slice.

## Learning aids audit (Levi playtest, 2026-12-17)
All optional aids now sit together in Settings under "Learning aids (optional)". Verdicts:
- Coach answer (Always / After I act / Off): KEEP. The core feedback loop (immediate, specific feedback).
- Orbit review: KEEP, FIXED. It never fired at the loose table (closeOrbitIfDue skipped ClubWPT hands). On = opens between hands after his BB hand; Auto = a home card from stage 2.
- Calibration: KEEP, inside the orbit review only (calibration training); no table interruption.
- Read the table: OPT-IN, Off by default. A modal every 3 orbits interrupted play to train a side skill; his priority is postflop decisions. Comes back on only by his choice.
- Auto-fold, Turn-order highlight: KEEP as convenience aids, unchanged.

## Swarm round 5 verdicts (Levi 2026-12-22; ROADMAP F + A; shipped v171)
- Decision (Levi): **practice spots play as a hand at a table**, with a back button through the earlier action and the important information visible from the start. Rivals sit in the seats their type fits.
- Decision (Levi: "must fix"): **the coach says one thing.** One sentence about his play against the best play; no second line may argue with it.
- Decision (Levi): **old screens out, or converted.** Four doors. Do not add a tile to Home or More: add a row inside a door.
- Decision (Levi: "maybe we could have a quote from the better rival"): **the rival he is chasing says his leak** above the gold button; the button itself stays short.
- Decision (Levi: "it lets you off when it shouldn't"): never say "the cards" unless every choice was graded; judge by the price when the full answer is withheld, labelled and outside his record.
- KEEP: sign-up stays first (I-531). The swarm asked for it later; Levi did not take that up.

## Harder exams and rivals on the way up (Levi's go 2026-12-25; ROADMAP B + C; shipped v176)
- Decision (Levi: "you sure can"): **the stage exams are harder.** Exam 2: two weekly tests in a row at 4 BB lost per decision or less (was 6.5). Exam 3: 2.5 or less (was 5). Both weeks must also beat every one-button play, graded by the same rule as his answers. The rating marks (1450, 1575) stay, because the arenas hang on them. Gauge `tools/score/v22-exams`.
- Decision: **Kim's past weeks are targets.** Between Carl (1503) and Kim (1683) there was nothing to pass. "Week-6 Kim" (1553) and "week-7 Kim" (1643) stand where a simulated improving player is after that many weeks. A nearer goal pulls harder (goal gradient: Kivetz, Urminsky & Zheng 2006). Passing one is a small card; the big moment stays for real rivals.
- Decision (D21 on his own hands): **a table Mistake that isn't one at a slightly tighter or looser table reads "Depends on the table"** and leaves his leaks.

## Game design proposals, first verdicts (2026-12-26; ROADMAP B + F; shipped v180)
Claude decided these: Levi handed over the call with /your-call. He can veto any line.
- **GD-71/72 pillar sheet: YES.** At the top of `ROADMAP.md`. The blind-reviewer check runs with the next swarm.
- **GD-25/26/27 streak: YES.** Two missed days per Monday-to-Sunday week don't break it, and add nothing to it. Under the flame: "N this week", or "New week" after a gap. Never "0". No copy about losing it, and nothing is sold or announced about the free days.
- **GD-49 finished day: YES, small.** Today's set done and no weekly test open: Home says "Done for today" and names tomorrow's focus. More hands stay one tap away on a quiet button.
- **GD-37 rivals remember: NOT YET.** His record holds 74 judged postflop decisions from about one week, 1 to 10 per opponent type. A rival quoting that would be quoting noise. Reopen when one type has enough in two separate periods to clear its own noise band.
- **GD-18 odds before the cards: MEASURE FIRST.** Gauge v25 row S3 decides it. Building it now would spoil the baseline.
Audits, checked in the running app:
- **GD-19, GD-21, GD-83: FIX.** The hand ended on the pot: gold "+5.5 BB" with a bounce, over a small plain "Mistake" line. Now the verdict on his play is first and biggest, the same on a hand he won as on one he lost. Pot and net are plain. Gold and bounce are gone from the pot, and the falling sound when the rating drops is gone. A right-answer sound plays only when every choice was graded right and one was after the flop. A preflop fold gets no cheer.
- **GD-20: KEEP.** Nothing shows what a fold would have won.
- **GD-13: KEEP.** Levi picked the single number on Home; how it moved is one tap away.
- **GD-80: NOT MEASURED.** Timing needs a quiet machine (load was about 40).

## Phone notes 2, 3 and 4 of 2026-12-18: Levi's picks (2026-12-26; ROADMAP F)
Mockups: branch `design/notes-1218`, `research/mockups-2026-12-19/`.
- **Bars, option A: YES (Levi). Shipped v183.** Everywhere a bar compares moves, the best move is the full bar and the gap in another is what it gives up.
- **Road, option R3, the standings: YES (Levi). Shipped v183.** All five rivals and him in one ranked list: ahead greyed with the points to go, the next one lit, passed ones checked.
- **Tournaments, and one road and rating per table type: swipe the ten pitches next session (Levi).** No feature verdicts yet.

## Dropped work picked back up (2026-12-26; Claude's call under /your-call; ROADMAP F and C)
- **Play it again (I-045, I-181, GD-91, GD-99, GD-109): built.** His costliest table hands, played again before the answer. It takes the gold step on Home only after today's hands and the weekly test, one set a day, so GD-49's "Done for today" still comes. GD-109's "plus the best decision" was cut: there is nothing to retry in it.
- **One live tab, undo a restore, ask before a table switch drops the hand: built.**
- **D26 (a small-pot loss shows as a mistake): KEEP today's bar (2026-12-26; Levi: "You decide", so Claude's ruling).** Gauge v28-smallpots, 160 flop and turn spots in pots under 15 BB: no stricter bar turned a single extra option red, because every small loss is inside the answer's own range (+-2 to 3 BB) and D24 calls that "Too close to call". At 5% of the pot it would only turn 63 to 78 green options amber, and a deeper answer agrees with that 65 to 71% of the time. Look again when the live answer's ranges are narrower.
- **Skip to the flop (I-041, T04-5): built, v186, off by default.** Its open rule is settled: choices from the flop on count as usual, the coach's preflop plays never do, and skipped hands still count as hands played and in BB won. Switching it on mid-hand hands him over to the coach; only the loose table has it.
- **Chase match: still held.** A large build, and tournaments are the next swipe; it goes in that swipe.
