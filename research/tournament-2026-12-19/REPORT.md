# Tournaments and one road per table type: research report

Research only, 2026-12-19. No app code was changed. The pitch list is in `PITCH.md` next to this file. Levi gives the verdicts; none are recorded here.

## 1. Plain words first (for Levi)

**What a tournament changes.** In a cash game a chip is a dollar. In a tournament it isn't. You can't buy more chips, you only get paid when you bust out (by your finishing place), and the blinds keep going up, so stacks get shorter as the night goes on. Three things follow:

1. **Losing chips hurts more than winning them helps.** If you go broke you get nothing, while doubling up doesn't double your prize. So near the money, and at a final table, you need *more* than fair odds to call an all-in. GTO Wizard measured this: at the start of a 1,000-player tournament the extra is tiny, but right on the money bubble an average player needs about 13.5% more equity than pot odds say to call an all-in.
2. **Short stacks play shove-or-fold.** Under about 15 big blinds, the right play is mostly "go all-in or fold" before the flop. That small game can be solved *exactly*. It's the one place in poker where a phone can give a perfect answer in under a second.
3. **Where you sit and who covers whom matters.** The big stack can push the short stacks around, because they can't afford to call. The usual maths (called ICM) misses some of this. Newer methods do better, at a much higher compute cost.

**What we could build first.** A **shove-or-fold trainer** for sit-and-go final tables: 3 to 6 players, 15 BB or less, real payout splits. The app works out the exact best shove and call ranges *with* the payout maths, grades each decision, and says what a mistake cost in **buy-ins lost**, not BB. It reuses the drill screen, the grading and the rating code that already exist. It's small, it's exact, and nothing about it is a guess.

**How long.** The first slice is about **3 to 4 sessions plus one overnight run** on the PC. A full tournament mode (play a whole sit-and-go at the table, rising blinds, payout-aware answers after the flop too) is a different size: roughly **20 to 30 sessions and 6 to 10 solve nights** over several weeks, and it would compete with the loose-cash postflop work that is still the priority.

**One road per table type.** Yes, and it's cheaper than it sounds. The rating code already keeps separate "tracks". Today only one is fed, and everything feeding it is loose-table (ClubWPT) content, so your current number is already your **Loose** rating. Hands at the tight 6-max table move no rating at all. Splitting into Loose / Tight / Tournament roads is about **1 session of plumbing**; each new road then needs its own check-up set and its own exam marks, frozen by a gauge first (about **2 to 3 sessions and one night each**). The numbers won't compare across roads, just as a chess.com blitz rating doesn't compare to a rapid one.

**One thing only you can give.** Nothing public lists ClubWPT Gold's tournament structures (starting stacks, blind levels, payout tables). Three lobby screenshots of the sit-and-go or tournament you'd actually play would let the trainer use your site's real payouts instead of a standard guess.

## 2. How tournament play differs (the research)

### 2.1 ICM: turning chips into prize money
- **Malmuth-Harville ICM.** Each player's chance of finishing 1st is his share of the chips. 2nd place is worked out the same way among those left, and so on; a player's prize equity is the payout-weighted sum over every finishing order. First published by Harville (1973, horse racing, *JASA*) and rediscovered for poker by Malmuth (1987). Cost grows as n! over finishing orders (about n·2^n with the usual subset recursion), trivial for a 9-handed final table, a problem for large fields. Source: [Wikipedia, Independent Chip Model](https://en.wikipedia.org/wiki/Independent_Chip_Model); Chen & Ankenman, *The Mathematics of Poker* (2006).
- **How accurate it is.** It assumes equal skill and ignores the blinds, position and who covers whom. Diaconis & Ethier (2020–21, cited in the Wikipedia article) show its per-place probabilities can mislead with 3+ players, though expected prizes come out close; for 3–4 players, exact gambler's-ruin solutions differ from ICM by about 1% of equity.
- **Large fields.** DE-ICM (Inariba, [arXiv 2610.06028](https://arxiv.org/abs/2610.06028), Oct 2026) computes near-exact ICM for 1,000 players in 0.2 s on one core (O(M·n²), errors ~1e-14 up to 4,000 players). Before that, tools used Monte Carlo over finishing orders or undisclosed approximations (HoldemResources' method is not public, per that paper). So MTT-sized ICM is now cheap enough for a phone. *Single recent preprint: treat the speed claim as unverified until reproduced.*
- **Alternatives.** "Weitzman" and FGS are listed as equity models in HoldemResources Calculator ([PokerStrategy HRC page](https://www.pokerstrategy.com/poker-software-tools/holdem-resources-calculator/)); no primary description of Weitzman was found, so it isn't relied on here.

### 2.2 Bubble factor and risk premium
- **Bubble factor** = the prize equity you lose by busting ÷ the equity you gain by doubling up against the same player. Equity needed to call an all-in = BF / (BF + 1) where chip-EV would say 50% ([PokerStrategy, ICMIZER guide](https://www.pokerstrategy.com/?p=37589): 3.08 / 4.08 = 75%).
- **Risk premium** = the extra equity over chip-EV needed to call. GTO Wizard numbers via PokerNews: average bubble factor 1.07 at the start of a 1,000-runner MTT, 1.74 at the money bubble, about 13.5% extra equity to call an all-in ([PokerNews / GTO Wizard, late registration](https://www.pokernews.com/strategy/how-significant-is-icm-during-late-registration-gto-wizard-49592.htm); [PokerNews / GTO Wizard, risk premium](https://www.pokernews.com/strategy/icm-boosts-tournament-equity-minimizes-risk-46536.htm)). Medium and short stacks can face 15–20% on a PKO bubble, dropping by up to 15 points once it bursts ([PokerListings, ICM vs bounties](https://www.pokerlistings.com/poker-strategies/icm-vs-bounties-two-opposite-forces-in-pko-strategy)).
- **Winner-take-all is the exception.** With one prize, ICM's chance of winning = chip share, so prize EV is linear in chips and chip-EV play is already right. ICM only bites when several places pay (direct consequence of the formula above).

### 2.3 Push/fold equilibria
- **Heads-up jam/fold** was solved and tabulated by Chen & Ankenman (*Mathematics of Poker*, 2006; fictitious play). Miltersen & Sørensen computed an optimal jam/fold strategy for a fixed-blind heads-up tournament and showed it is near-optimal in the full game ([paper, ITU](https://www.itu.dk/~trbj/papers/poker.pdf)). Open-source regret-matching solvers exist ([rt500/Heads-Up-Push-or-Fold](https://www.github.com/rt500/Heads-Up-Push-or-Fold)).
- **3-player jam/fold with ICM:** Ganzfried & Sandholm, AAMAS 2008 ([PDF](https://aamas.csc.liv.ac.uk/Proceedings/aamas08/proceedings/pdf/paper/AAMAS08_0313.pdf)), extended fictitious play with suit symmetries. Their IJCAI 2009 follow-up ([abstract](https://ijcai.org/Abstract/09/034)) found the algorithm can converge to a non-equilibrium, proved the 2008 strategies are still an ε-equilibrium (ε = 0.5% of the buy-in), and gave algorithms that can't fail that way. **Lesson for us:** multiway ICM isn't zero-sum (one player's loss isn't just the other's gain), so "converged" must be checked by each player's best-response gain, never assumed.
- **Commercial tools:** HoldemResources Calculator (push/fold and raise/re-raise Nash, ICM / Weitzman / FGS models, Monte Carlo mode) and ICMIZER are the standard Nash-chart tools ([PokerStrategy push/fold Nash ranges](https://www.pokerstrategy.com/strategy/sit-and-go/1779/) uses HRC numbers).

### 2.4 Beyond ICM: FGS and computed continuations
- **FGS (Future Game Simulation, ICMIZER/HRC).** For each outcome of this hand, rotate the stacks one seat, solve the *next* hand's push/fold Nash with the blinds in their new places, and value the outcome by the EV after that hand. It fixes ICM's blindness to position and blinds, at the cost of one Nash solve per outcome; it assumes everyone plays Nash next hand. In ICMIZER's example a UTG range moved from 6% to 45% ([ICMIZER, how FGS works](https://icmizer.com/en/blog/how-fgs-future-game-simulation-calculator-works); [ICMIZER, ICM to FGS](https://icmizer.com/en/blog/icm-to-fgs-future-game-simulations)). HRC's developer reports FGS beats ICM by about +0.3% ROI in his own simulations (via the PokerStrategy HRC page; *self-reported, speculative*).
- **Strategic-Continuation Optimization** (Li & Huang, [arXiv 2608.09586](https://arxiv.org/abs/2608.09586), Aug 2026): price each successor state by continuation values from a finite tournament model instead of ICM. In a 3-player jam/fold tournament, jam frequency shifts 14% on average and the policy beats fixed-ICM by $214 per hand on a $1M pool. *Single preprint, abstract only: speculative.* For a short sit-and-go with a known blind schedule this is computable by us, which could make answers **better than ICM-based commercial charts**. A later bet, not slice 1.

### 2.5 How the commercial solvers handle tournaments
- **GTO Wizard:** preflop ICM solving ([PokerListings](https://www.pokerlistings.com/news/gto-wizard-introduces-preflop-icm-solving)); a final-table library grown from 553 to 53,000+ ICM sims for 200-player MTTs, 3- to 8-handed, 10–70 BB, Oct 2025 ([PokerNews](https://www.pokernews.com/news/2025/09/icm-sims-available-at-gto-wizard-49733.htm)); heads-up ICM postflop with node locking ([PokerStrategy](https://www.pokerstrategy.com/?p=37591)); 3-way postflop solving aware of ICM and bounties (PKO, TKO), fields up to 4,000, Aug 2026 ([pokerfuse](https://pokerfuse.com/latest-news/2026/8/gtowizard-launches-multiway-icm-postflop-solving/)). Method not published. No evidence found that GTO Wizard models future games (FGS).
- **PioSolver / GTO+ / MonkerSolver:** the docs pages reached don't mention ICM ([Pio docs](https://piosolver.com/docs/), [Pio FAQ](https://piosolver.com/docs/faq/)). The reported workflow is to solve in chip-EV and compare, or take preflop ranges from an ICM tool ([notpropoker, solvers part 5](https://notpropoker.substack.com/p/poker-solvers-for-dummies-part-5)). Whether Monker or GTO+ take a payout table natively is *unverified*. ICMIZER's Postflopizer advertises full ICM and PKO postflop support ([PokerStrategy](https://www.pokerstrategy.com/news/content/Is-Postflopizer-worth-it_129287/)).
- **How ICM postflop works in principle** (standard construction, our derivation, not a vendor quote): each terminal of the betting tree leaves a stack vector, valued for each player at his ICM equity. At a showdown the outcomes are only win / lose / split, so the value stays linear in win probability: three ICM numbers per terminal instead of one pot. The game is no longer zero-sum (others at the table gain when either player busts), so CFR loses its convergence guarantee and must report each side's best-response gain.
- **Depth-specific solves:** tournament libraries are indexed by stack depth, stack *distribution* and payout shape (GTO Wizard: 10–70 BB per seat), which is why spot counts explode (53,000 for one field size).

### 2.6 ClubWPT Gold's tournaments (thin evidence)
All from reviews, none from ClubWPT:
- Formats listed: WPT events, PKO/bounty (15 chips of each buy-in as bounty), satellites, freezeouts, turbos, sit-and-gos, Mystery Bounty, NLHE and PLO; a 33-chip daily Mystery Bounty at 5 PM PT with a 110,000 guarantee; daily freerolls ([SweepsKings, updated Oct 27 2026](https://sweepskings.com/reviews/clubwpt)).
- Sit-and-go rooms seat **up to 24**; Sit & Go Steps run from 0.5 chips up to a 218-chip Gold Million ticket; "jackpot sit-and-gos" with preset prizes exist; a festival had ~250 events from 11 to 2,500 chips ([pokerfuse](https://pokerfuse.com/latest-news/2026/2/clubwpt-gold-million-1-million-tournament/), search snippet; the page didn't load).
- **Not found:** starting stacks, blind level lengths, antes, payout tables, field sizes per event. *Speculative* until Levi sends lobby screenshots. If the jackpot sit-and-gos are short-stacked hyper-turbos like Spin-style games elsewhere, they're mostly push/fold from the first hand, making slice 1 directly useful. That's a guess.

## 3. Mapping it onto this codebase

### 3.1 What is reusable
| Piece | What it gives a tournament mode | What it lacks |
|---|---|---|
| `js/preflop-tree.js` | positions for 2–8 players, raise sizing, postflop order | `STACK = 100` is a constant, one stack for all, no antes, no jam-only tree |
| `tools/solve.js` (preflop MCCFR) | overnight solver pattern, a 169x169 equity matrix | terminals are cash (equity × realization factor, rake); the matrix is sampled (3,000 boards per class pair) and class-level (no card removal), fine for cash, not for an "exact" push/fold claim |
| `js/postflop/solver.js` (DCFR) | proven heads-up solver (E001/E002 match an exact LP to 1e-14) | zero-sum by construction ("each player owns half the starting pot"); ICM needs per-terminal win/lose/split values and a non-zero-sum exploitability report. The O(n) showdown trick still works with two accumulators: a refactor, not a rewrite |
| `js/rating.js` | Glicko-2 with named tracks (`TRACKS = ['table','balanced']`), per-track log, idle-day RD growth | only `table` is fed (two call sites: `club-post-drills.js:427`, check-up in `app.js:2702`), both ClubWPT content |
| `js/exams.js` | three frozen exams from weekly check-ups | marks (1450 / 1575; 6.5 / 5 BB per decision) frozen for the loose road by gauge v9; meaningless elsewhere |
| `settings.table` (`'6max'`/`'clubwpt'`, `isClub()`) | the existing mode switch (PLAYTEST 2026-12-16 note 11 wants it on top of home) | a third value touches every `isClub()` branch |
| Drill / check-up / review screens | answer-first drills, spaced misses, per-step grade rows (PLAYTEST 2026-12-17/18 note 4, shipped v128) | unit is BB; tournaments need buy-ins (or dollars, now that the stake setting exists, 2026-12-19) |
| `tools/solve9/` | overnight plan → launch → morning accept, stamped specs | nothing tournament-specific |

### 3.2 The smallest real slice: "Shove or fold"
- **Game:** sit-and-go final table, 2–6 players left, every stack 15 BB or less, blinds plus optional ante, a payout table (default a standard 3-paid or 2-paid split; replaced by ClubWPT's once Levi sends it). First-in action is shove or fold; later players call or fold, overcalls allowed.
- **Maths:** exact Malmuth-Harville ICM (n ≤ 6, subset recursion is instant). Each all-in's value = ICM equity of the resulting stacks, weighted by the hands' all-in equities.
- **Solver:** fictitious play or CFR over the jam/fold tree at 169-class level with combo-weighted card removal. Heads-up chip-EV is zero-sum, so it gets an **exact LP oracle check** (the E001/E002 standard). Multiway ICM isn't zero-sum, so it reports each player's best-response gain in buy-ins (target under 0.1% of the pool) and claims nothing more (Ganzfried & Sandholm 2009).
- **Equity tables:** exact heads-up 169x169 (full board enumeration) and large-sample 3-way class equities. This is the one overnight job; ships as a small data file.
- **Grading:** prize-EV lost per decision, shown as **% of a buy-in** (dollars at his stake if set). Answer kind is **Balanced** (ICM Nash); no ClubWPT tournament pool model yet, so no "vs this table" answer. The CLAUDE.md two-answers rule holds.
- **Where it lives:** a new drill set behind its own road; no loose-cash screen changes.
- **Gauge, frozen first:** (1) LP match on heads-up chip-EV jam/fold to 1e-9; (2) best-response gain under 0.1% of the pool on every shipped spot; (3) Chen & Ankenman heads-up jam/fold thresholds as an outside check; (4) a winner-take-all spot must equal its chip-EV answer exactly.
- **Cost: about 3–4 sessions + 1 night.** Session 1 ICM module, solver, LP check; night 1 equity tables and a spot set (a few thousand stack/payout combos); session 2 drill set, buy-in grading, review rows; session 3 tournament track in rating.js, its check-up, gauge freeze; likely session 4 fixes from a tester-swarm pass.

### 3.3 Later slices and what each costs (honest ranges)
| Slice | What | Cost | Risk |
|---|---|---|---|
| 2. Bubble lesson | risk premium next to pot odds; a Concepts card and a drill set from slice 1 spots | 1 session | low |
| 3. Raise / jam / fold at 15–40 BB, ICM, preflop | per-seat stacks and antes in `preflop-tree.js`; MCCFR with ICM terminals. The realization shortcut averages chips, but ICM is non-linear in chips, so non-all-in terminals need a win/lose split | 3–5 sessions + 2–4 nights per family of stack distributions | realization is already the weakest part of cash preflop (COMPARISON "Preflop accuracy: Behind"); ICM makes it worse |
| 4. Sit-and-go at the table | rising blinds, antes, unequal stacks, eliminations, payouts, bots that play the slice 1/3 answers; table rules + `table-shots.js` with short stacks | 4–8 sessions | biggest UI change; competes with phase F |
| 5. ICM postflop, heads-up | non-zero-sum terminals in `solver.js`, a new oracle check, a small bubble/final-table library | 3–6 sessions + 1–3 nights | convergence not guaranteed; measured per spot |
| 6. "vs this table" shoves | how loose ClubWPT players call all-ins (pool data, like `research/clubwpt-profiles.*`) | 2–3 sessions + Levi's screenshots | no data today |
| 7. FGS / computed continuations | value outcomes by the next hands; computable for short sit-and-gos with a known structure; could beat ICM charts | 3–5 sessions + 2+ nights | research-grade, single preprint |
| 8. MTT (big fields, PKO) | DE-ICM, bounty terms, depth- and distribution-indexed library | 8+ sessions + many nights | out of scope until he plays them |

**Total to a real tournament mode** (slices 1–5): roughly **15–25 sessions and 5–9 nights**; with 6–7, **20–30 sessions and 6–10 nights**. These are estimates from how long the cash equivalents took (HEAL, solve9 nights), not measurements.

### 3.4 Priority, stated plainly
CLAUDE.md puts loose-cash postflop first, and phase A's river model is still the critical path. Slice 1 is small and self-contained and can sit beside that work; slices 3–5 would take weeks from it. ROADMAP has no tournament phase: this needs a new **phase G, Tournament road**, and COMPARISON's "Tournaments / ICM" row would move **n/a → Behind**.

## 4. One road and one rating per table type

### 4.1 What the code has
- `js/rating.js`: `TRACKS = ['table','balanced']`, one Glicko-2 state per track in `pc-rating-v1`, each log row stamped with its track. The two tracks separate *answer kinds* (vs this table / Balanced), not table types.
- Only `table` is fed, from ClubWPT postflop drills (Today, placement) and the weekly check-up. **Today's Table Rating is already, in practice, the Loose rating.** Tight 6-max hands and drills move no rating.
- Readers: `rating-ui.js`, `road.js` (rivals = v9 learners' final ratings 921 / 1235 / 1347 / 1503 / 1683), `console.js`, `club-lessons-ui.js`, `app.js` home and Progress, `exams.js` via check-up stamps. About a dozen `RT.get('table')` sites.
- The mode switch is `settings.table`; PLAYTEST 2026-12-16 note 11 asks for a visible Loose / Regular toggle on top of home with every lesson, drill, leak and rating following it. TODO's E line says the tight table is still undecided (step up from ClubWPT, or real pro play) and should be locked behind progression.

### 4.2 What it would take
- **Track keys become road × answer kind:** `loose:table`, `loose:balanced`, `tight:table`, `tight:balanced`, later `tourney:balanced`. One-time migration: existing `table` state and log rows → `loose:table` (all came from ClubWPT content, so this is exact). `rateDecision` refuses a decision whose road doesn't match its spot set.
- **Readers use the current road** from the toggle instead of literal `'table'`. Home shows one number; Progress shows all roads side by side, chess.com style.
- **Each road needs its own** spot ratings (seeded from simulated learners on that road's spots, the v9 method), held-out weekly check-up set, exam marks and rivals. v9's marks and rivals stay frozen for Loose; a new road gets its own frozen gauge before anything climbs it (the Zenith rule).
- **Glicko:** separate states mean separate deviations, so an idle road's band widens on its own (correct). Numbers aren't comparable across roads (spot ratings are calibrated per pool); say so plainly ("Loose 1420 · Tight 1290, different roads, different scales"). Placement runs once per road. Each road's `balanced` half stays unfed until a Balanced check-up set exists (phase E).
- **Stage exams:** the stage model (`js/stage.js`) and exams describe the climb to Stage 3, "crushing the loose table." Per-road exams fit: Loose keeps exams 1–3; Tight's exams become the Stage 4 gate ("solid vs good players"), which is the progression lock TODO E asks for; a Tournament road gets its own three exams in buy-ins lost per decision.
- **Cost:** plumbing, migration, readers, tests (`rating-test.js`, `exams-test.js`, `rating-ui-test.js`): **1 session**. A Tight road with real content: **2–3 sessions + 1 night**, after the TODO E decision. The Tournament road comes with slice 1.
- **Coordination:** CLAUDE.md says to message any other session working in `rating.js` before changing it.

## 5. Evidence quality
ICM maths, bubble factor and the jam/fold literature are well established. Vendor feature claims are from press coverage, not vendor docs. ClubWPT structure details are reviews only and incomplete. The two 2026 arXiv preprints are single sources, read at abstract level.
