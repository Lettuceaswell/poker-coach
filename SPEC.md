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
