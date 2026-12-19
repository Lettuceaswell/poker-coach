# ClubWPT Gold: propositions, tests, decisions (2026-12-02 night)

Levi's ask: how the app feels now compared with the top products; where we can beat them on "best experience x proven solver"; and whether to train for his real game, ClubWPT Gold, played 8-handed with loose, dynamic action. Each proposition below has a verdict and its evidence: a URL, or a measurement made tonight. UNVERIFIED marks claims a single review or vendor makes that I could not confirm.

## A. His game, ClubWPT Gold

| # | Proposition | Verdict | Evidence |
|---|---|---|---|
| A1 | ClubWPT Gold cash NLHE is 8-handed. | **True.** 8-max is the standard table; there are also heads-up and 6-max tables, and no 9-max. | sweepskings.com/reviews/clubwpt ("each room seats up to eight"); worldpokerdeals.com ClubWPT review (updated 2026-11-13) |
| A2 | The pool is loose and recreational. | **Likely true, but no published stats.** Pokerfuse rated it the softest sweepstakes site, "filled with recreational players". No VPIP numbers exist for this site. | pokerfuse.com 2025/9 "what softest sweepstakes poker site" |
| A3 | Our rake model (5%, capped at 4 BB) fits. | **False at low stakes.** The rake is 5% up to 0.50/1, with caps of 0.40 at 0.01/0.02 (20 BB), 0.60 at 0.05/0.10 (6 BB) and 4 at 0.50/1 (4 BB). Sources disagree between 4% and 5%. The 8- and 7-max solves now use 5% capped at 8 BB, a middle setting. | WPD review; pokerfuse 221960 (says 4%) |
| A4 | He can use the app during a session. | **No.** WPD's summary of the terms bans real-time assistance, reference charts and range matrices while the client is open. The sister site WPT Global banned a streamer for showing charts on screen. Everything we build is for before or after a session. | pokernews 2025/05 WPT Global ban; WPD terms summary (UNVERIFIED against the terms themselves) |
| A5 | No HUDs or notes, so in-game reads come from his own eyes. | **True.** HUDs, auto-notes and colour tags are banned, and the client has no chat, notes or tags. | WPD; pokerfuse |
| A6 | His own site's hand review grades him against GTO. | **True.** ClubWPT bought Upswing in August 2025. Its paid Hand Analysis, built on Lucid Trainer, grades every hand you play against GTO. It will call profitable exploits "mistakes". | pokerlistings "from sweepstakes poker to poker solver" |
| A8 | His real hands can be imported. | **False.** There's no export and no tracker support. Entering hands by hand is the only route. | pokertracker.com forum t=104895; americanhandconverter.com ClubWPT page |
| A7 | Stacks are 100 BB. | **Mostly.** Buy-ins run 50–200 BB (single source); auto top-up exists. 100 BB stays the default. | WPD (UNVERIFIED) |
| A9 | Tables play with antes. | **No per-hand ante (Levi, 2026-12-09).** A new player posts 1 BB once when joining a table (a post-to-play), then hands are blinds only. Solves stay blinds-only. Straddles not reported. Tip: join just before the big blind reaches your seat. | Levi |

## B. The app today against that game (measured tonight)

| # | Proposition | Verdict | Evidence |
|---|---|---|---|
| B1 | The app's table is tighter than his. | **True.** Over 20k simulated hands of today's bots: 6 seats give VPIP 21.6%, PFR 9.3%, limp 10.7%, 13% of flops multiway; 8 seats give VPIP 24.5% and 28% multiway. Pool proxies: NL10 VPIP 28.2% (pokermda), Vegas 1/2 average 37% (pokernews "donkey poker"), fish 36/20, big fish 55/19. | /tmp/pc-probe/botstats.mjs; pokermda.com/mass-data-analysis-nlh |
| B2 | The app can't seat 8. | **True.** The preflop tree covers 3–6 players. `engine.positions()` names seats only up to 6, Settings offers 3–6, and the seat layout `SPOTS` stops at 5 opponents. | code |
| B3 | An 8-handed solve fits our machines. | **Yes for the PC, probably for the phone.** The 8-player tree has 152k nodes (6-max: 19k). The solver runs about 7k iterations per second per core, and RFI settled into sane ranges within 2 minutes. A tree with limps from every seat is too big (1.42M nodes for two limpers, 524k for one). Phone file size gets measured once the interim solve is packed. | tonight's probe solve; buildTree sizes |
| B4 | Grading him against equilibrium alone misprices his real decisions. | **Partly true.** Exploits help in specific spots: thin value against a station is worth about 1.4 BB against 0.4 for the GTO check-call (deepfold.co); GTO Wizard's calling-station study changes bet frequency and sizes a lot (blog.gtowizard.com "exploiting profiles episode I"). No rigorous whole-pool number exists. A pure best response is brittle when the read is wrong, and robust partial exploits keep most of the gain (Johanson et al., Restricted Nash Response, NeurIPS 2007). | as cited |
| B5 | "The population overfolds to 3-bets." | **False for this pool.** Only regs overfold. Fish fold to a 3-bet 42% of the time and big fish 29%, so against them 3-bet for value, not as a bluff. | pokermda (vendor data, NL10+ 6-max) |
| B6 | "Micro-stakes players under-bluff rivers." | **Folk wisdom, unquantified.** It's repeated everywhere but has no published rec-pool number. Treat it as a tunable assumption, labelled in the app. | PokerStrategy, Hand2Note (UNVERIFIED) |

## C. Against the top products (snapshot, late 2026)

| # | Proposition | Verdict | Evidence |
|---|---|---|---|
| C1 | Top products beat us on breadth and instant answers. | **True.** GTO Wizard has huge pre-solved libraries (cash postflop about 50x bigger since March 2026), a 9-max library, hand-history upload with a GTO score, ranked play and an iOS app. | pokernews 2026/03 GTO Wizard plans |
| C2 | Someone already trains you for loose 8-handed rec tables with a solver. | **Not well.** GTO Wizard Ultra ($229–279 a month) has a multiway preflop solver up to 9 players and player profiles, but its postflop multiway stops at 3 players, with over-limps still "next". APT has 112 hand-made personas with no solver behind them. Live Poker Trainer offers Fish, Nit and Maniac at 6-max only. No product targets sweepstakes pools. | pokernews 2026/02 multiway; pokertraining.com; App Store id6760467336 |
| C3 | Nobody closes the learning loop (spaced repetition on your own misses, proof a leak is closed, transfer to real play). | **Mostly true (absence UNVERIFIED).** None advertise forgetting-curve scheduling of your own misses, or measure whether drill gains show up at the table. "Memorize charts" fatigue is the main complaint. | pokerchipforum 2026 thread; pokerlistings GTO Wizard review |
| C4 | We're uniquely placed to beat them for Levi. | **True on a narrow, real axis.** We own the solver, so we can node-lock it to *this* pool, at 8 seats, for free, offline on his phone. And we already have the loop no one else sells: Today, top-leak drills, spaced reviews, an earned "leak closed". We lose on breadth, polish and library size, and should not chase those. | above |

### How it feels now (from tonight's phone tour, shots/tour-snap and tools/score/v6/tour)
- **Better than the market:** one-tap Today; drills aimed at your costliest leak in BB; the earned "leak closed"; Concepts recall; no paywall, ads or login; the coach's Why card built from solver numbers.
- **Worse than the market:**
  - The table is tighter than his game, with 6 seats.
  - Drill answers open as a wall of text, and the reveal scrolls under the pinned Next button. A drill doesn't show the action that led to the spot.
  - Today's card says "44 drills · about 8 min".
  - Home is a long stack of cards.
  - No rating that moves, and no hand import from his real play.
  - Answers come from one solver for one rake, 100 BB and 6-max.
  - It has never been checked on his iPhone for speed.

## D. Decisions (made for Levi, 2026-12-02 23:50)
1. **Build a ClubWPT table, opt-in, and keep 6-max as the default.** The table seats 8, with the UTG, UTG1, MP, HJ, CO, BTN, SB and BB positions, 5% rake capped at 8 BB, and 100 BB stacks. (HEAL W1-WIRE, 2026-12-09: the cap is now a setting by stake, default 6 BB; see "Rake caps" below.) New 8- and 7-max preflop solves are running tonight. Opt-in keeps every existing answer and score unchanged.
2. **Seat a pool, not five cartoons.** The persona mix is retuned to sourced targets with tolerances (tools/score/v7/POOL.md). The bots must hit those numbers, measured by simulation, before anything is graded against them. The targets are assumptions to re-tune from his real hands later.
3. **Two answers, labelled.** "Balanced" (the solver's equilibrium) and "vs this table" (a best response to the locked pool model, softened toward balanced so a wrong read costs little, per the RNR idea). At the ClubWPT table the coach's pick, the green one, is the "vs this table" answer, and Balanced is shown beside it in white. Decisions, leaks and chances carry the table mode, so exploit grades never mix into his 6-max record.
4. **Read the table.** No HUD is allowed, so reading seats is a trainable skill. Each bot has a hidden archetype; after a few orbits a quick question asks "which seat is the calling station?" with a confidence slider, scored like the calibration questions.
5. **Exploit lessons ranked by what they're worth against this pool:**
   - iso-raise sizing against limpers (3 BB + 1 per limper in position, bigger from the blinds);
   - value 3-bets against fish;
   - multiway c-bet restraint;
   - thin river value;
   - folding to passive players' big river bets and raises;
   - fewer bluffs against stations.

   They go in as Ladder rungs and drills in ClubWPT mode.
6. **Before or after a session only.** No in-session overlay of any kind, per A4. A short "warm-up before ClubWPT" version of Today is fine.
7. **Later, not tonight:** log a real ClubWPT hand by hand in about 20 seconds after a session, then re-fit the pool targets from those hands. The site has no hand-history export and no tracker support: a PokerTracker moderator said it "does not save local hand histories" (pokertracker.com forum t=104895, 2025-10-20). The only record is the in-app replayer, so scraping it is out (banned).


## Rake caps (HEAL W1-WIRE, 2026-12-09)
The table's rake cap is a setting keyed by stake (Settings > Stakes, shown at the ClubWPT table). 5% of pots that see a flop, capped for 5+ players at:

| Stakes | Cap | Setting |
|---|---|---|
| 0.01/0.02 | 20 BB (0.40; was 8 BB until 2026-12-18, DECISIONS D12) | `micro` |
| 0.02/0.05 to 0.10/0.20 | 6 BB | `low` (default) |
| 0.20/0.50 and up | 4 BB | `mid` |

`js/app.js` `RAKE_CAP_BB` / `rakeCapBB()`; the table engine and poolbr read the cap from the game (`spot.rake`), so every live "vs this table" answer follows it. The baked drills, items and lessons are priced at the default 6 BB (`tools/build-club-drills.js`, `build-club-post-items.js`, `club-post-lessons.js`, `club-lessons.js`). The preflop pool solves and the pool gauges (`tools/score/v7/pool-config.js`, `pool-sim.js`) still use 8 BB: the cap only touches pots past 120 BB, and those solves are not rebuilt in this lane.

## His stake (Levi, 2026-12-19)
He plays **0.01/0.02** on ClubWPT for now. The app's `micro` stake (Settings > Stakes) is this game: rake cap 20 BB, and the console shows dollars at $0.02 a big blind unless Settings > My big blind says otherwise.
