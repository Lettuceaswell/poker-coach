# Poker Coach vs the top tools

What we're measured against, row by row. Each row names a lever (what would move us) and a gauge (how we'd know). This is a living scoreboard, not a sales sheet.

**How to keep it true**
- When a ship moves a row, update that row's "Us" cell, its date and its gauge reading in the same commit.
- Competitor cells are a snapshot (late 2026). Sourced facts carry their source in `CLUBWPT.md` §C. A cell marked *(unverified)* comes from general knowledge, so check it before planning around it, then drop the mark.
- Rating per row: **Ahead**, **Even**, **Behind**, **Far behind**, **n/a** (we chose not to compete).
- Priorities follow `CLAUDE.md`: ClubWPT Gold 8-max first, postflop in loose games first.

Columns: **GTO Wizard** (library + AI solves, subscription) · **Desktop solvers** (PioSolver, GTO+; one-time license) · **Other** (MonkerSolver, DeepSolver, trainer apps).

## 1. Game coverage

| Category | Us (2026-12-14) | GTO Wizard | Desktop solvers | Other | Rating | Lever | Gauge |
|---|---|---|---|---|---|---|---|
| Heads-up (2 players) | preflop solve file exists (2-player tree) | library | Pio/GTO+ core use case | — | Behind | HU postflop library | library coverage % |
| 6-max cash | preflop solved (5 h MCCFR, ~5 mbb HU check); live postflop | huge library | per-spot solves | Monker preflop *(unverified)* | Behind | flop library for 6-max lines | exploitability per spot |
| 8-max cash (ClubWPT) | preflop Balanced + "vs this table" files; flop library started 2026-12-09 | 9-max library covers 8-handed only approximately *(unverified)* | not a preflop product (Pio 3 preflop is HU-oriented *(unverified)*) | Monker multiway preflop *(unverified)* | **Even → Ahead for his game** | limp-aware 8-max re-solve; full flop library | mapcheck exact share at the ClubWPT table |
| 9-max / full ring | none | library *(unverified)* | — | Monker *(unverified)* | n/a for now | add only if he plays it | — |
| 3–5 handed | preflop files 3, 4, 5 | partly *(unverified)* | — | — | Even | — | — |
| Stack depths | 100 BB only | many depths | any | any | Far behind | 50 BB and 200 BB preflop solves (ClubWPT buy-ins 50–200 BB) | depths covered |
| Rake structures | 5% cap 4 BB (6-max), 5% cap 8/6 BB (ClubWPT); postflop solver rake-aware (live ClubWPT solves + library v2, 2026-12-14) | a few standard sites *(unverified)* | any (user sets) | — | **Ahead for ClubWPT** | stamp the rake in every file (SOLVE-SPEC.md) | stamp present |
| Antes / straddles | none | some formats *(unverified)* | any | — | Unknown | confirm ClubWPT lobby rules | — |
| Tournaments / ICM | none | yes | via add-ons | ICMIZER etc. | n/a | — | — |
| PLO / other games | none | PLO | — | Monker PLO | n/a | — | — |

## 2. Solver strength

| Category | Us | GTO Wizard | Desktop solvers | Other | Rating | Lever | Gauge |
|---|---|---|---|---|---|---|---|
| Preflop accuracy | MCCFR, flat postflop guess (realization factors) | full solves with postflop played out | HU only, user-supplied ranges | Monker abstracted multiway | Behind | calibrated realization from real flop solves (refused so far; needs a redesign) | NashConv per file |
| Postflop accuracy (live) | phone, ~1–3 s, 8%+ of pot from GTO at 60 s; at ClubWPT solves the real 5% rake (2026-12-14) | ~0.3% of pot pre-solved; AI solves in seconds | ~0.3–0.5% of pot after minutes | — | Far behind | pre-solved library (started), warm-started turn/river re-solves | % of pot per answer, shown in app |
| Postflop accuracy (pre-solved) | ClubWPT flop library v2 (2026-12-14, shipped; raked 5% cap 6 BB): 3,915 flops over 60 lines incl. 23 limp lines, median 0.28% of pot; exact hits 3.5% of his heads-up ClubWPT flops vs v1 2.4% (same frequencies). Both depth-limited (river not played out) | full-tree solves, huge library | full tree | — | Behind | full-depth or deeper trees (2.4–6.6 GB/flop, ~100x slower); more flops per line; limp lines | accepted files; hit rate in play |
| Bet sizes per street | flop 33/75/all-in, turn 66, river limited | many | as many as set | — | Behind | SOLVE-SPEC §3: wide for opponents, narrow for coached | sizes in tree |
| Off-tree bets | exact-size re-solve or pseudo-harmonic mapping, labelled | re-solve *(unverified)* | manual | — | Even | — | offtree-test |
| Multiway postflop | 3-way river CFR+, solver-narrowed ranges, pool best response any width | up to 3-way | none (HU only) | DeepSolver multiway *(unverified)* | **Ahead vs a model**, Behind on equilibrium | 3-way flop solves of common loose spots | multiway-narrow-test, paired sim |
| Solve speed on the PC (full-depth flop, river betting, real ranges, to 0.5% of pot) | 2026-12-25: native core on 8 cores, byte-equal to the JS solver: single-raised 157 s (4.8 GB), limped 9.9 min (9.1 GB); was 22 min and about 2 h | n/a (cloud) | minutes per spot on similar hardware *(unverified)* | — | Even *(unverified)*, was Far behind | 16-bit storage (half the memory traffic) | gauge v21-native N2, N3 |
| Speed (answer latency) | flop ~1.3 s on desktop; phone unmeasured | instant (library) / seconds (AI) | minutes per spot | — | Behind | library lookup = instant | bench/ T1/F1 on a real iPhone |
| Node-locking | Lab per-street lock | yes (paid tier) | yes, full | — | Even (basic) | lock to pool profiles automatically | lock-test |
| Solver numbers checked by outside code | river, turn and depth-limited flop each match an independent oracle to 1e-14 (best response, raked and unraked, suit shortcut on); river and turn values match an exact linear program (PROOF E001, E002, 2026-12-17); flop still solved without river betting | benchmarks against other solvers (vendor blog); no exact-LP check found published | none published | — | **Ahead** (method); the game itself (no river betting on the flop, one bet size) is unmeasured | E004 (per-combo lock), E005 | rungs in research/optimal/README.md §3 |
| Accuracy shown to the user | trust gate + "not trusted here yet" + estimate labels | exploitability shown | exploitability shown | — | **Ahead** (honesty) | % of pot on every answer | — |

## 3. Exploiting the real pool

| Category | Us | GTO Wizard | Desktop solvers | Other | Rating | Lever | Gauge |
|---|---|---|---|---|---|---|---|
| Pool model | 5 archetypes, sourced where possible (research/micro-pool-2026-12-09.md) | player profiles (Ultra) | manual node-locks | APT 112 hand-made personas, no solver | **Ahead for ClubWPT** | source the unsourced rec postflop bands | v8 pool bands, C1–C8 claims |
| "vs this table" answer | preflop + postflop best response, labelled, trust-gated; heads-up river calls and ClubWPT first-in answers UTG..CO shown again (2026-12-11); multiway value bets with very strong hands shown (2026-12-15); a live flop answer deals every turn card, typical miss 4.3 -> 3.0 BB (gauge v26-turncards, 2026-12-27); about 13 times as many hands in less time, typical flop miss 3.5 -> 2.2 BB on fresh spots, turns 2.5 -> 1.2 (gauge v30-fastdeal, v187, 2026-12-27); heads-up turns worked out in full against the model, no sampling error left (gauge v31-exactturn, v188, 2026-12-27) | profiles *(unverified depth)* | manual | — | Ahead | open the trust gate as claims pass (C6 needs a river overbet; C8 multiway one pair) | claims passing (6/8 on 2026-12-11) |
| Proof the exploit wins | gauge v8 paired sim +25.3 BB/100, 95% CI [11.1, 39.5] (16,000 paired hands, river model + re-solved pool file, 2026-12-11); one-pair later-street fix worth a further +11.5 +-8.9 BB/100 (30,000 hands, gauge v24, 2026-12-26); Ladder rungs priced by paired sim | none published | none | — | Ahead in method; proven in the model, not on real hands | longer sims, real-hand checks | paired-sim CI lower bound > 0 (met in the model 2026-12-11) |
| Reading opponents | "read the table" quiz with confidence | — | — | — | Ahead | — | calibration hit rate |

## 4. Learning and coaching

| Category | Us | GTO Wizard | Desktop solvers | Other | Rating | Lever | Gauge |
|---|---|---|---|---|---|---|---|
| Play vs bots with feedback | yes, graded per decision, Balanced and vs-table kept apart | trainer vs GTO | none | trainer apps | Even | — | — |
| Drills | preflop + 1,116 flop + turn/river + ClubWPT drills | big trainer | none | many | Behind on breadth | drills from the flop library | drills per line |
| Spaced repetition on his own misses | yes (Leitner-lite, cross-day) | no *(unverified)* | no | no | **Ahead** | — | retention in v6 gauge |
| Leaks priced in BB, top-leak focus | yes | GTO score per hand *(unverified detail)* | no | some | Ahead | — | leak closed count |
| Proof a leak is closed | yes (Wilson bound) | no | no | no | **Ahead** | — | — |
| Concepts recall (EV, MDF, blockers…) | yes | articles/courses | no | courses | Even | — | concepts-test |
| Daily session ("Today"), Ladder | yes; every spot replays as a hand at the table, step back through the action (v171, 2026-12-22) | ranked play *(different aim)* | no | — | Ahead | — | — |
| Hand history import / review | none (ClubWPT has no export; manual entry ruled out) | yes | yes | trackers | Far behind (by constraint) | — | — |
| Sizing lessons | per-decision sizing lesson in review | partial *(unverified)* | no | — | Ahead | — | — |

## 5. Product

| Category | Us | GTO Wizard | Desktop solvers | Other | Rating | Lever | Gauge |
|---|---|---|---|---|---|---|---|
| Phone | PWA, offline | iOS app | desktop only | mixed | Even | real-iPhone checks | bench on iPhone |
| Offline | yes | no *(unverified)* | yes (desktop) | — | Ahead | library cached on first use | offline test |
| Cost | $0 | ~$40–$279 a month | $75–$1,100 one-time *(unverified ranges)* | varies | **Ahead** | keep $0 (PC solves overnight) | — |
| Sync across devices | account before the first hand (name + five-word key, 2026-12-18), synced via his PC over Tailscale | cloud | no | — | Even | — | sync-test |
| Library breadth | small, growing nightly | huge | n/a (solve yourself) | — | Far behind | nightly solves by frequency of use | spots covered |
| Polish | one game look on every screen (v120, 2026-12-17): navy jewel, a blue felt table, a cartoon face for every player, BB and % on every bet; table layout rules | high | low | mixed | Closer (blind reviewers: screens that match Home, gauge v15-one) | Levi's own 1–10 on his phone; sound on iPhone | v15-one O4 |

## Where we can be best (the levers that matter most)
1. **ClubWPT 8-max as a first-class game**: rake, seats, pool, all stamped. Nobody sells this.
2. **Multiway vs a modelled pool**: an exact best response against the model at any table width. Equilibrium tools stop at 3-way.
3. **Closed learning loop**: spaced misses, BB-priced leaks, proof of closing. Others show answers and stop there.
4. **Honest answers**: every answer says how solved it is and whether to trust it.
5. **$0 with your own compute**: the library grows every night.

## Change log
- 2026-12-25: PC solve-speed row added (native core, gauge v21-native). The pre-solved accuracy row does not move until v3 files ship.
- 2026-12-09: flop library v1 shipped (v54); pre-solved row updated.
- 2026-12-09: created from the backend comparison; expanded with table sizes, stacks, rake, pool, learning and product rows.
