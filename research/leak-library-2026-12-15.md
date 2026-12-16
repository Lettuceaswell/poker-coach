# Leak library: what the app recognises, what it misses, and the sources for a fuller one

Written 2026-12-15 after Levi's question: "I've had one leak for a while, and I'm not convinced it's my most common or most costly. Not sure there isn't a deeper or different reason for some of my leaks." Research only. Nothing in the app changed. Anything built from this goes through a Feature Swipe and names its ROADMAP phase first.

How to read the tables: a source key (S1–S59, R1–R30) points at section 6. Web pages were read through a fetch tool that summarises, so quoted numbers are as that reader reported them. "Unverified" means the claim was not confirmed on a fetched page. "(derived)" marks a recognition rule that is our own, not the source's.

## 1. What the app recognises today

- **Preflop:** seat × situation (first in, vs limpers, vs open, vs 3-bet, vs 4-bet+) × direction (too loose, too tight, too passive, too aggressive). `js/history.js leakOf`.
- **Postflop at the ClubWPT table:** eight spot types plus an "other spots" bucket. `js/club-post-leaks.js leakOfPost`, first match wins:
  1. a big river bet from a passive player into a medium hand
  2. a maniac bets into his pair
  3. one pair heads-up, no bet to face (thin value)
  4. any flop or turn bet he faces: split by the answer into light-call and over-fold
  5. no pair, no bet to face, a calling station in the hand
  6. the flop multiway, no bet to face, no strong hand
  7. one pair multiway
- **What a type can see:** street, bet or no bet, the price, player count, a 4-word hand class (air / medium / strong / monster) and the read on the bettor. It cannot see: draws, bet size chosen, position, who raised preflop, board texture, pot type (limped / raised / 3-bet), stack-to-pot ratio, raise-versus-call as its own habit, or anything about when the mistake happened (after a loss, late in a session, fast).

### Measured: where decisions get filed
Scratch simulation, 20,000 hands at the ClubWPT 8-max bot table (14,765 hero postflop decisions). Caveats: a bot sat in hero's seat, and the bots' true types stood in for the app's reads, so the maniac and station rows are upper bounds. "By pot" weights each decision by the BB in the middle.

| Type | Share of decisions | Share by pot |
|---|---|---|
| Flop/turn facing a bet (light-call + over-fold) | 51.6% | 49.7% |
| Other spots (no type) | 15.2% | 19.6% |
| A maniac bets into his pair | 12.8% | 18.7% |
| One pair heads-up, no bet | 8.3% | 4.7% |
| One pair multiway | 3.0% | 4.4% |
| No pair, station in the hand | 6.8% | 2.4% |
| Multiway flop, no bet | 2.2% | 0.5% |
| Big river bet from a passive player | ~0% | ~0% |

Inside "other spots", by pot: river facing a bet with a monster (heads-up 4.1%, multiway 3.0%), river facing a bet with a medium hand (3.4%), with air (2.2% + 1.1%), with a strong hand (1.5%); river no bet with a monster (1.5% + 0.5%).

### What that means for Levi's worry
1. **One type holds half of everything.** Every flop or turn bet he faces is the same "leak", whatever the hand, the draw, the bet size, the bettor or his position. A leak that wide stays open a long time and hides several different habits (chasing draws without the price, calling second pair with no plan for the turn, paying off raises with one pair, calling with players still to act behind him).
2. **"Other spots" can never be the top leak.** `club-post.js rankedLeaks` ranks only the eight types. About a fifth of the money sits in a bucket that is never named, and most of it is river play: raising strong hands for value, betting strong hands when checked to, river calls against bettors who aren't "passive".
3. **The trust gate removes more river grading.** River raises and multiway river calls are withheld, so the costliest street is the least graded.
4. **Ranking is by expected BB, which is right, but only among types that exist.** A habit with no type costs nothing on screen.
5. **No "why" layer.** The app says what he did, never whether he didn't know, knew and misjudged, or knew and didn't do it (tilt, speed, fatigue).

## 2. The library: leaks the app has no type for
"Sees it today?" = whether the fields already on a decision record are enough. Priority is for his game (loose 8-max, postflop first): A = likely big and detectable soon, B = worth having, C = later or needs data the app doesn't keep.

### Preflop
| # | Leak | How to recognise it | Sees it today? | Pri | Src |
|---|---|---|---|---|---|
| 1 | Open-limping | Any first-in call of the big blind; limp then call a raise | Yes (first in, too passive), but not named as limping | B | S35, S31, S44 |
| 2 | Cold-calling too much | Calls of a raise above ~15% of chances (winners 4–11%); raise share of played hands under half | Partly (vs open, too loose) | B | S46, S24, S18 |
| 3 | Speculative calls from early/middle seats | Calls of a raise by seat with players behind; these lose 40–70 BB/100 in databases | Yes | B | S41, S31 |
| 4 | Junk-hand calls | Calls grouped by hand type (small pairs, suited connectors, junk); a group that loses is the leak | Needs hand-group rollup | C | S46 |
| 5 | Same range in every seat | Early-seat play should be about half of overall; same open % UTG and button | Yes | B | S29, S24, S18 |
| 6 | Not raising limpers | Checking or limping behind with playable hands; raise too small (guide: 4 BB + 1 per limper in position, 5 BB + 1 out) | Yes (vs limpers), size no | A | S35, S42, S53 |
| 7 | Open size too small for a loose table | Same open size whether or not the players behind call everything | Size is recorded; no type | B | S38, S42 |
| 8 | Big-blind junk calls "for the price", multiway | Calls like 56o vs a raise and three callers lose more than the 1 BB a fold costs | Yes (BB vs open, too loose), multiway not split out | A | S41, S45, S9 |
| 9 | Over-folding the blinds | Blind loss worse than always folding (−100 BB/100 in the BB, −50 in the SB) | Yes, as a ledger number | B | S46, S24 |
| 10 | Calling where a 3-bet is better (blinds) | Blind 3-bet near zero; calls with AQ/AJ/KQ | Yes (too passive) | C | S53, S46 |
| 11 | 3-betting only premiums | 3-bet under ~4% against a 6–9% target | Yes | C | S35, S31, S2 |
| 12 | Calling 3-bets out of position | "Raise, then call a 3-bet out of position": often the worst line in a database | Yes (vs 3-bet, too loose) | B | S24, S23, S42 |
| 13 | Stacking off too light deep / ignoring stack depth | Same stack-off range at 40, 100 and 200 BB | No (stack depth not in the leak key) | C | S37, S44 |
| 14 | Stack-to-pot ratio mistakes | Small pairs and suited connectors called when the stacks behind are small; one pair stacked off when stacks are deep | No | C | S47 |
| 15 | Not adjusting to who is behind | Same range whoever opened and whoever is left to act | Partly (table answer does adjust) | C | S21, S32 |

### Flop
| # | Leak | How to recognise it | Sees it today? | Pri | Src |
|---|---|---|---|---|---|
| 16 | Bet the flop, give up the turn | Flop bet rate high, turn bet rate low; many flop bets with no pair and no draw | Needs a hand-level line (flop + turn together) | A | S50, S28, S30 |
| 17 | Bet rate ignores the board | Flop bet % barely moves between dry and wet boards | No board-texture field | B | S24, S6 |
| 18 | Betting too often out of position into a caller with position | Forcing a bet with everything costs 2–40 BB/100 by board and size | No position field | B | S35, S6 |
| 19 | Not betting enough against very loose callers on dry boards | Checks with weak pairs and good high cards where a bet is right against a wide caller | Partly (thin value is one-pair only) | B | S11 |
| 20 | Slowplaying strong hands | Strong hand, no bet to face, he checks; worst against passive players and multiway | **Yes**: strong/monster + no bet + check. Today it lands in "other" | **A** | S43, S40, S39, S1, S22 |
| 21 | Calling where a raise is better | Strong hand facing a bet, he calls; flop check-raise under ~4% | **Yes**: the over-fold type already has a "just call" sentence, but it's buried | **A** | S52, S5, S25 |
| 22 | Paying off raises from passive players (flop and turn) | Calls or re-raises one pair against a passive player's raise | Needs "facing a raise" (he bet, they raised) split from "facing a bet" | **A** | S41, S20, S1 |
| 23 | Draws played passively, or chased without the price | Call flop, call turn, fold river with draws; draw calls when the price is under the odds | **Yes**: handclass.js knows draws; the leak type doesn't use them | **A** | S28, S29, S1, R23 |
| 24 | Raising as a bluff with nothing into players who don't fold | Raises with no pair and no draw against a station | Yes (air + raise + station), no type | B | S1 |
| 25 | Leading into the raiser with a weak pair | Bets out with top or second pair on low boards before the raiser acts (~10 BB/100 in that spot) | Needs "who raised preflop" | C | S7, S5 |
| 26 | Flop call with no turn plan | Calls the flop with a weak pair or backdoor draw, then folds every turn bet | Needs a hand-level line | **A** | S31, S28, S36 |
| 27 | Calling as if heads-up with players still to act | Calls small bets as wide three-way as heads-up (solver calls drop from 73% to 39%) | Needs "players left to act behind" | **A** | S10, S9 |
| 28 | Overvaluing non-nut draws and hands multiway | Calling down low flush draws, top pair weak kicker, against several players | Partly (one pair multiway exists; draws don't) | B | S9, S40, S43 |
| 29 | Not raising to protect a good pair multiway | Flat-calls top pair on wet boards with players behind | Yes in principle | C | S10 |

### Turn
| # | Leak | How to recognise it | Sees it today? | Pri | Src |
|---|---|---|---|---|---|
| 30 | Firing the turn with nothing into players who don't fold | Second bet with air against a station or several players | **Yes**: the station type covers it but isn't split by street | A | S23, S20, S21 |
| 31 | Checking back value on scary turn cards | Overpair or top pair checked when an ace, king or flush card falls | Needs a "scare card" flag | B | S32 |
| 32 | Calling weak top pair against big turn bets | Calls with top pair weak kicker against pot-size-plus turn bets | **Yes**: bet size + hand class; it's inside the half-of-everything type | **A** | S32, R24 |
| 33 | Stabbing a checked-around multiway pot with nothing | Bets with no pair, no draw after the flop checks through | Needs "flop checked through" | B | S41, S12 |
| 34 | Folding the second bet but calling the third | Should be the reverse against players who rarely bluff three streets | Needs a hand-level line | B | S35 |
| 35 | Never betting the turn after checking the flop | Missed thin value against a weakened range | Needs a hand-level line | C | S8 |

### River
| # | Leak | How to recognise it | Sees it today? | Pri | Src |
|---|---|---|---|---|---|
| 36 | Missed value when checked to (strong hands) | Two pair or better checked on the river. One missed 20 BB bet per 1,000 hands = 2 BB/100 | **Yes**: strong/monster + no bet + check on the river. In "other" today | **A** | S24, S22, S21 |
| 37 | Calling instead of raising a strong river hand | Sets and straights just called | Recorded, but the trust gate withholds river raises | A (needs the gate) | S3, S32 |
| 38 | River value bets too small | Always a small or medium size against players who call anything; under 75% pot against recreational players | **Yes**: the "size" mistake family exists per type, never ranked on its own | **A** | S52, S22, S45 |
| 39 | Calling a passive player's river raise | Any bluff-catcher call there (the exploit answer folds ~98%) | Withheld by the gate | A (needs the gate) | S1 |
| 40 | Hero-calling one pair | One-pair river calls lose as a group; win rate at showdown after a river call is low | Partly: only vs "passive" bettors and "big" bets; the rest is in "other" | **A** | S31, S24, S17 |
| 41 | Over-folding rivers in small pots | Folds to river bets above ~55–60% | Yes (fold-river has a fold sentence), same narrow trigger | B | S25, S4 |
| 42 | No river bluffs at all | Can't name a hand he'd bluff in a line. Not a leak against stations | Low value at his table | C | S37, S32 |

### Sizing, reading, whole-game shape
| # | Leak | How to recognise it | Sees it today? | Pri | Src |
|---|---|---|---|---|---|
| 43 | Bet size follows hand strength | His size correlates with his hand class (big only with monsters) | **Yes**: chosen size + hand class on every record | **A** | S2, S54, S33, S34 |
| 44 | Small "scared" bet with a medium hand multiway | Under-sized bet into 3–4 players on a draw board | Yes | B | S33, S34 |
| 45 | Wrong size for the spot | Right action, wrong size. A flop size error triples in cost on the turn | Yes ("size" family) | B | S13 |
| 46 | Plays his hand, not their range | Decisions don't change with bettor type or bet size when hand strength is held equal | **Yes**, as a cross-spot test (derived) | **A** | S32, S22, R22 |
| 47 | Treats all opponents the same | Same spot, two player types, same answer | Yes (derived, same test) | A | S21, S47, R22 |
| 48 | Low aggression overall | Bets + raises ÷ calls under ~1.5–2; raises nearly absent | **Yes**, a ledger number | **A** | S25, S27, S17 |
| 49 | Calls down too light / folds too easily (showdown shape) | Went to showdown over ~32% with showdown wins under ~46% = too light; under 22% = folds too much; won-when-saw-flop under 40% = losing postflop | Yes, a ledger number | A | S25, S28, S56 |
| 50 | Wins many small pots, loses the big ones | Share of pots won is high while the win rate is negative; average lost pot far bigger than average won pot. Strongest at small stakes (27 million hands) | Yes, a ledger number | **A** | R9 |
| 51 | Losing without showdown | Non-showdown line falling steeply: bet-then-fold, passive draws, calling then folding | Yes, a ledger number | B | S4, S28, S29 |

Rule of thumb for ranking them once measured: calling mistakes cost more than betting mistakes, and later streets cost more than earlier ones (S13). That matches putting river and turn calling types ahead of flop betting types.

## 3. The "why" layer: deeper causes behind surface leaks

### 3a. Didn't know, knew but misjudged, knew but didn't do it
The cleanest split in the sources (Reason's error types R17–R18; Tendler's learning model R2):

| Cause | What it looks like in data the app has or could keep | Fix |
|---|---|---|
| **Doesn't know** (no rule) | Wrong in drills and at the table, calm and slow, answers inconsistent on the same spot type | Teach it (lesson, rung) |
| **Wrong rule** ("top pair is always a call") | Consistent, confident, same wrong answer across a spot family; the wrong answers fit one rule | Name the rule and replace it |
| **Knows it, can't hold it under pressure** (Tendler: consciously competent) | Right in drills, wrong at the table; errors cluster after losses, late in a session, or on fast decisions | Conditions and reps, not more content |
| **Knows it, chooses otherwise** (curiosity call, fancy play, revenge) | Right when asked "what's the right play?", different action taken | Name the urge; it's a habit, not a gap |

The drill-versus-table gap per leak type is the single most useful new number here: the app already keeps both (`chances.js` splits live and drill). "Slips can't be trained away; mistakes can" (R18).

Caution from chess data (R21): the difficulty of the spot predicts errors far better than skill or time taken. Judge him against each spot's own difficulty (the spot ratings already do this) before blaming speed or tilt.

### 3b. One misunderstanding that produces many leaks
Each row is testable with a short quiz question whose wrong answers each point at one misunderstanding (hinge questions, R20; "bug libraries", R19).

| Underlying gap | Surface leaks it explains | Question that isolates it | Src |
|---|---|---|---|
| Can't work out the price (pot odds) | Chasing draws, light flop/turn calls, folding good prices | Give pot and bet, ask the % needed | R23 |
| Miscounts outs | Same, even when the price maths is right | Ask outs and % separately from the price | R23 |
| Ignores cards that help him and beat him anyway | Calls that have the raw odds but lose more later | Two hands with the same pair, one with worse future cards: which is the better call? | R24 |
| "I can't fold or he can bluff me" | Calling down players who never bluff | How often must he be bluffing for a call to pay, and how often does this type bluff here? | R25 |
| Hand strength doesn't shrink multiway | Top-pair stack-offs, thin bets and bluffs into several players | Same hand and board, heads-up vs three-way: does the answer change? | R26, S9 |
| Puts them on one hand, not a range | Hero calls and hero folds alike | Which hands can he hold after this line, and which would he have raised earlier? | R27 |
| Misreads what a bet size means | Calling big turn and river bets with one pair; not betting big himself | What does a typical small-stakes player hold for a big river raise? ("Big bets on later streets are the truth") | R28, R15 |
| Doesn't know when a bluff pays | Never bluffs, or bluffs stations | How often must a bet of this size work? | R25 |
| No plan for later streets | Small early bets with strong hands; big pots with one pair | On the flop: how many bets go in by the river, and with which hands do you want that? | R29 |
| Prefers winning small pots | Under-bets when ahead, calls big when behind | The pots-won vs win-rate check (row 50) | R9 |

### 3c. Tilt and bias, with a behaviour signature for each
| Cause | What it does | Signature an app could watch | Src |
|---|---|---|---|
| Chasing after a big loss | Looser and more aggressive right after | Hands played and aggression over the next 12 hands after a big pot lost vs after one won | R6, R7 |
| Injustice tilt | Errors after bad beats | Errors after losing as a big favourite, not after losing as an underdog | R1 |
| Hate-losing tilt | Errors track the session result | Error rate vs session net, however the money went | R1 |
| Mistake tilt | One known error, then a burst | A graded mistake followed by more in the next hands, whatever the money | R1 |
| Revenge tilt | Aims at one player | Looser and more aggressive against one seat only | R1 |
| Desperation tilt | Forcing action, long sessions, moving up while stuck | Session far longer than normal while losing; play rate spikes | R1, R3 |
| Runs of small losses, tiredness | Tilt without a big pot | Shorter decision times ("I click faster"); errors in the last part of long sessions | R8, S24 |
| Falls back to timid play under pressure | Checks and calls replace bets and raises | Aggression drops after losses or deep in a session | R5 |
| Judging by results | Changes a good play after it loses | His choice on a spot type flips after the last one lost, with nothing else new | R10 |
| Money already in ("pot committed") | Calls rise with what he's put in | River call rate after calling flop and turn, at the same price | R11, R12 |
| Curiosity ("I have to see it") | River calls with hands that only beat a bluff | Fast river calls; call rate far above what the price supports | R13, R14 |
| Busted-draw attachment | Calls the river more with a missed big draw than with an equal hand that never had one | River call rate split by "had a strong draw earlier" | R16 |
| Fear of being bluffed | Calls big late bets | Estimates of "how often is this a bluff" run too high (guess 30% where it is ~10%) | R15 |
| One shown bluff remembered | Over-adjusts to a single showdown | Call rate against a seat jumps after it shows one bluff, and stays up | R15, R12 |
| Overconfidence | Plays above himself after winning | Confidence on answers above accuracy (calibration, which the app already trains) | R1, R4 |
| Fancy play | Tricky lines where the plain one is better | Slowplays and bluff-raises above baseline, plain line known in drills | R30 |

Sample-size note: skill only clearly separates from luck after ~1,500 hands (R31), and loss sensitivity differs a lot per player (R8b). Any tilt read needs his own baseline and a noise test, the same rule the leak-closed check uses.

## 4. Numbers worth keeping
- **Costs measured in solver studies** (per spot, if repeated every time; not weighted by how often the spot comes up): BB leading weak pairs in limped pots ~10 BB/100 (S7); forcing a bet out of position with everything, 2–40 BB/100 by board and size (S6); a loose flop call 77 BB/100, a wrong turn size 87 BB/100, one hand too loose cold-called 18–49 BB/100 (S13).
- **One analysed database** (12,743 hands): accuracy 88% preflop falling to 59% on the river; the worst hands were mostly 3-bet pots and blind play (S14).
- **No source ranks leak types by BB/100 across a population.** The app pricing his own leaks in BB is already ahead of the published material; the gap is the list of types, not the pricing.
- **Healthy ranges** (no source gives 8-max; full ring and 6-max bracket it; sources disagree, so use them as flags, not targets): played 15–27%, raised at least half of that; 3-bet 6–9%; flop bet 55–70% and it should move with the board; went to showdown 22–28% with over 50% won there; won-when-saw-flop 44–48%; bets + raises ÷ calls 2–3.5; calls of a raise 4–11% (S19, S25, S27, S46, S56). Live loose-game winners run looser: 31/20, flops seen four-handed or more 31% of the time (S57).
- **Tracker leak finders** check stats against winners' ranges: PokerTracker 4 (27 stats; ranges are in the app, not published, S17), Poker Copilot (five detectors with stated thresholds, S18), GTO Wizard Analyzer (grades each move by EV lost and how often the solver takes it, S15–S16), Leak Buster ("465+ leaks", list not public, S58).

## 5. What I'd pitch (not built; needs Feature Swipe verdicts)
All phase A (the rating's truth: a leak with no type costs nothing on screen) unless marked.
1. **Split the half-of-everything type.** Flop/turn facing a bet becomes several: with a draw (price vs odds), with a weak pair, with top pair against a big bet, facing a raise after he bet, with players still to act behind. Uses fields already recorded except the last.
2. **Give "other spots" names.** Slowplaying strong hands (rows 20, 36), calling where a raise is better (21), strong-hand river value. Then let a named part of "other" be the top leak.
3. **Sizing as its own leak**, ranked on its own: size follows hand strength (43), value bets too small (38).
4. **Whole-game shape numbers on the ledger** (48–51): aggression, showdown shape, small-pots-won vs big-pots-lost. Cheap, and they answer "is it one leak or my whole style?"
5. **The why tag per leak**: drill-vs-table gap (knows it or not), plus after-a-loss, late-session and fast-decision splits. Needs decision time and session position stored per decision; check what's kept before building. (Phase C: it changes what the app prescribes.)
6. **Diagnostic questions** for section 3b, one per underlying gap, served when two or more of its surface leaks are open. (Phase C.)
7. **River truth** stays the blocker for rows 37, 39 and part of 40 (trust gate; TODO items C6, C8 and the bots-read-the-bettor plan).

Measure first: run the section 1 tally on Levi's real hands once his phone data is backed up or synced, so the split follows where his money actually goes.

## 6. Sources

### Leak lists and detection (S)
| Key | URL |
|---|---|
| S1 | https://blog.gtowizard.com/the_3_biggest_leaks_killing_your_winrate/ |
| S2 | https://blog.gtowizard.com/punish-the-unstudied-preflop-mistakes-sizing-tells/ |
| S3 | https://blog.gtowizard.com/are_you_leaving_value_on_the_river/ |
| S4 | https://blog.gtowizard.com/calling-down-the-over-bluffed-lines-in-lower-limits/ |
| S5 | https://blog.gtowizard.com/exploiting-excessive-c-betting-by-ip/ |
| S6 | https://blog.gtowizard.com/exploiting-excessive-c-betting-by-oop/ |
| S7 | https://blog.gtowizard.com/disciplining-big-blind-in-limped-pots/ |
| S8 | https://blog.gtowizard.com/delayed-c-betting/ |
| S9 | https://blog.gtowizard.com/10-tips-multiway-pots-in-poker/ |
| S10 | https://blog.gtowizard.com/monkey-in-the-middle-3-way-pot-heuristics/ |
| S11 | https://blog.gtowizard.com/oop-c-betting-vs-loose-cold-callers/ |
| S12 | https://blog.gtowizard.com/probing-out-of-position-in-3-way-pots/ |
| S13 | https://blog.gtowizard.com/understanding-which-mistakes-cost-you-the-most-money/ |
| S14 | https://blog.gtowizard.com/fixing-a-poker-leak-part-1-spotting-and-correcting-errors/ |
| S15 | https://help.gtowizard.com/measure-performance/ |
| S16 | https://blog.gtowizard.com/redesigned_analyzer_and_upgraded_gto_reports/ |
| S17 | https://docs.pokertracker.com/pt4/tutorials/hand-analysis-and-tools/leaktracker/ ; https://www.pokertracker.com/videos/PT4/leaktracker ; https://forums.pokertracker.com/viewtopic.php?f=58&t=92580 |
| S18 | https://pokercopilot.com/userguide/6/en/topic/leak-detector (and its pre-flop-aggression, positional-awareness, blind-stealing, pocket-pairs, suited-connectors topics) |
| S19 | https://www.blackrain79.com/2017/10/what-are-the-best-poker-hud-stats.html |
| S20 | https://www.blackrain79.com/2017/11/study-your-poker-hands-find-leaks.html |
| S21 | https://www.blackrain79.com/2017/06/10-fatal-micro-limit-mistakes-standing.html |
| S22 | https://www.blackrain79.com/2014/12/how-to-value-bet-effectively-at-micros.html |
| S23 | https://www.blackrain79.com/2014/03/how-to-conduct-poker-database-review.html |
| S24 | https://www.deucescracked.com/blog/poker-leak-finding-database-review-guide (method thin; the filter designs are the useful part) |
| S25 | https://www.deucescracked.com/poker/strategy/hud-stats |
| S26 | https://www.deucescracked.com/research/online-poker-win-rates (self-submitted data; low confidence) |
| S27 | https://www.pokerstrategy.com/strategy/bss/evaluion-exploition-stats/ |
| S28 | https://www.pokerlistings.com/strategy/the-redline-article |
| S29 | https://www.pokerlistings.com/strategy/leak-finding-using-holdem-manager |
| S30 | https://www.pokerlistings.com/strategy/fixing-your-redline-making-better-cbets |
| S31 | https://www.cardplayer.com/cardplayer-poker-magazines/66520-bestbet-36-16/articles/24876-the-most-common-leaks-in-poker |
| S32 | https://cardplayer.com/cardplayer-poker-magazines/66552-resorts-world-las-vegas-37-22/articles/25215-fixing-common-cash-game-leaks-with-kevin-rabichow-jon-van-fleet-peter-cross-and-brian-hastings |
| S33 | https://www.cardplayer.com/poker-news/20644-poker-strategy-with-ed-miller-three-bet-sizing-tells |
| S34 | https://www.cardplayer.com/poker-news/13796-poker-strategy-with-ed-miller-bet-sizing-tells |
| S35 | https://upswingpoker.com/exploit-poker-leaks/ |
| S36 | https://upswingpoker.com/common-poker-mistakes-biggest-leaks/ |
| S37 | https://upswingpoker.com/cash-game-poker-mistakes/ |
| S38 | https://upswingpoker.com/golden-rule-for-low-stakes-cash/ |
| S39 | https://upswingpoker.com/micro-stakes-poker-strategy/ |
| S40 | https://pokercoaching.com/blog/poker-leaks-that-kill-your-winrate-without-you-realizing-it/ |
| S41 | https://pokercoaching.com/blog/how-to-beat-the-microstakes-poker-online-low-stakes-guide/ |
| S42 | https://pokercoaching.com/blog/most-profitable-preflop-adjustments-for-small-stakes-poker/ |
| S43 | https://pokercoaching.com/blog/slow-playing-in-poker/ |
| S44 | https://pokercoaching.com/blog/3-unprofitable-preflop-mistakes-you-are-making/ |
| S45 | https://pokercoaching.com/blog/5-tips-to-beat-small-stakes-cash-games-in-2026/ |
| S46 | https://www.splitsuit.com/calling-in-poker-a-simple-preflop-guide |
| S47 | https://www.splitsuit.com/spr-poker-strategy |
| S48 | https://www.splitsuit.com/leakfinder |
| S49 | https://redchippoker.com/learn-to-beat-yourself-in-poker/ |
| S50 | https://redchippoker.com/plug-100-c-betting-leak-podcast/ |
| S51 | https://redchippoker.com/basic-hud-stats/ |
| S52 | https://www.pokernews.com/strategy/gto-wizard-low-stakes-mistakes-47867.htm |
| S53 | https://www.pokernews.com/strategy/three-preflop-leaks-and-charts-that-fix-them-52559.htm |
| S54 | https://www.pokernews.com/strategy/how-to-exploit-non-gto-players-with-gto-wizard-49489.htm |
| S56 | https://www.pokertraining.com/poker/poker_statistics.php (uses its own stat definitions; handle with care) |
| S57 | Hand2Note blog, "online vs live poker insights" (read on a staging-domain copy; 242 players, ~500k live hands) |
| S58 | https://worldpokerdeals.com/soft/other/leak-buster (reseller page; Leak Buster's own category list not reached) |
| S59 | https://www.runitonce.com/nlhe/leak-finding-suggestions/ (thread; comments didn't load) |

### Root causes (R)
| Key | Source |
|---|---|
| R1 | Tendler, "Breaking down 7 tilt types": https://www.pokerstrategy.com/strategy/poker-psychology/breaking-down-7-tilt-types/1/ |
| R2 | Tendler, "Learning more efficiently" (the learning model): https://www.goodreads.com/author_blog_posts/23092173-learning-more-efficiently?tab=book |
| R3 | Mental Game of Poker excerpt, tilt profile: https://thehendonmob.com/?p=1927 |
| R4 | Tendler, the inchworm and C-game: https://www.goodreads.com/author_blog_posts/24402026-the-inchworm-concept ; https://www.goodreads.com/author_blog_posts/25500185-truly-understanding-c-game?tab=book |
| R5 | Tendler, "Common learning errors": https://www.pokerstrategy.com/strategy/poker-psychology/common-learning-errors/ |
| R6 | Smith, Levere & Kurtzman 2009, "Poker Player Behavior After Big Wins and Big Losses", Management Science 55(9). DOI 10.1287/mnsc.1090.1044 (abstract + PokerNews report read; publisher page blocked): https://www.pokernews.com/strategy/changing-strategy-big-win-loss-regression-to-mean-26808.htm |
| R7 | Eil & Lien 2014, "Staying ahead and getting even", Games and Economic Behavior 87. DOI 10.1016/j.geb.2014.04.008 (abstract only) |
| R8 | Moreau et al. 2020, tilt frequency, IJERPH 17(14):5013: https://pmc.ncbi.nlm.nih.gov/articles/PMC7400001 |
| R8b | Palomäki, Laakasuo & Salmela 2013 (tilt as a sequence, DOI 10.1080/14459795.2013.780631) and 2014 (sensitivity to losses, DOI 10.1007/s10899-012-9339-4); abstracts only |
| R9 | Siler 2010, "Social and psychological challenges of poker", J Gambling Studies 26. DOI 10.1007/s10899-009-9168-2 (read from an unofficial manuscript copy) |
| R10 | Annie Duke on resulting: https://nautil.us/the-resulting-fallacy-is-ruining-your-decisions-236901 |
| R11 | Carter on sunk cost: https://www.pokerstrategy.com/news/content/104893/ |
| R12 | Roy Cooke, "It's a Cognitive Thing" (eight biases, each with a poker mistake): https://cardplayer.com/cardplayer-poker-magazines/66207-antonio-esfandiari-25-15/articles/20738-it-s-a-cognitive-thing |
| R13 | "I had to call the river, I was priced in": https://www.pokerstrategy.com/news/content/I-had-to-call-the-river-I-was-priced-in_124171/ |
| R14 | Tommy Angelo, "You might be tilting if" and "Tilt" and "Reciprocality": https://www.pokernews.com/strategy/tommy-angelo-presents-you-might-be-tilting-if-1-20980.htm ; https://www.pokernews.com/strategy/tommy-angelo-presents-element-22-tilt-29225.htm ; https://www.pokernews.com/strategy/tommy-angelo-presents-reciprocality-cause-of-profit-at-poker-25979.htm |
| R15 | "They are not bluffing, so stop calling": https://www.pokernews.com/strategy/they-are-not-bluffing-so-stop-calling-33745.htm ; Kornuth on fear of being bluffed: https://www.pokerlistings.com/poker-strategies/pro-tips/chance-kornuths-advice-on-overcoming-the-fear-of-being-bluffed |
| R16 | "A theory about residual value": https://www.pokernews.com/strategy/a-theory-about-residual-value-in-poker-34237.htm |
| R17 | Reason's error types (slip, rule-based, knowledge-based): https://skybrary.aero/node/22932 |
| R18 | UK HSE, human failure types: https://www.hse.gov.uk/humanfactors/topics/humanfail.htm |
| R19 | Brown & Burton 1978, diagnostic models for procedural bugs, Cognitive Science 2. DOI 10.1207/s15516709cog0202_4 (abstract) |
| R20 | Dylan Wiliam, "Designing great hinge questions": https://ascd.org/el/articles/designing-great-hinge-questions |
| R21 | Anderson, Kleinberg & Mullainathan 2016, chess blunders, arXiv:1606.04956 |
| R22 | Level-one thinkers: https://www.pokernews.com/strategy/thoughts-about-first-level-thinkers-in-poker-30806.htm |
| R23 | Upswing, pot odds step by step: https://upswingpoker.com/pot-odds-step-by-step/ |
| R24 | Upswing, reverse implied odds: https://upswingpoker.com/reverse-implied-odds/ |
| R25 | GTO Wizard, MDF and alpha: https://blog.gtowizard.com/mdf-alpha/ ; https://upswingpoker.com/minimum-defense-frequency-vs-pot-odds/ |
| R26 | Multiway spew: https://www.pokernews.com/strategy/4-tips-to-stop-spewing-chips-in-multiway-pots-31131.htm |
| R27 | SplitSuit, reading ranges: https://www.splitsuit.com/poker-ranges-reading |
| R28 | Ed Miller, deep-stacked fear and opportunity: https://cardplayer.com/poker-news/14444-poker-strategy-with-ed-miller-fear-and-opportunity-in-deep-stacked-no-limit-hold-em |
| R29 | Stack-to-pot ratio: https://www.pokernews.com/strategy/building-big-pots-with-big-hands-stack-to-pot-ratio-24847.htm |
| R30 | Mike Caro, fancy play syndrome: https://www.poker1.com/archives/27530/mike-caro-poker-word-fancy?p1cat=8 |
| R31 | Potter van Loon, van den Assem & van Dolder 2015, "Beyond chance?", PLOS ONE: https://pmc.ncbi.nlm.nih.gov/articles/PMC4346402 |

### Not reached (worth getting by hand if wanted)
- Tendler's two books and Ed Miller's "The Course" and "Playing the Player": books, not read; only articles and excerpts.
- PokerTracker 4's LeakTracker ranges (in-app and video only) and Leak Buster's full category list.
- Full texts of the Smith, Eil & Lien, Palomäki and Siler papers (paywalled; abstracts, a news report and one unofficial copy were read).
- Run It Once material.

### The best ten to read first
1. GTO Wizard, 10 tips for multiway pots (S9): closest to his table.
2. GTO Wizard, Monkey in the Middle (S10): exact heads-up vs three-way shifts.
3. GTO Wizard, which mistakes cost the most (S13): the ranking rule.
4. PokerCoaching microstakes guide (S41): loose-game leaks from a database.
5. Card Player street-by-street roundtable (S32): strong on turn and river.
6. GTO Wizard, 3 biggest leaks, and leaving value on the river (S1, S3): the passivity leaks.
7. Tendler, 7 tilt types and the learning model (R1, R2): the why layer.
8. Siler 2010 (R9): small pots won, big pots lost.
9. Deuces Cracked database review guide (S24): twelve ready-made detectors.
10. Wiliam on hinge questions (R20): how to write the diagnostic questions.
