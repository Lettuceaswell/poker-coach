# Heat 1

## M01

### A
**The Table Model Cites Its Sources** (stretch)
Pitch: The "vs this table" answer links to its own sources: each habit of the pool model shows the real number it is matched to, and each one with no source wears "citation needed".
The moment: The reg doubts the exploit answer (call wider vs the maniac) and taps the label. He sees: "Plays 35.6% of hands. Real ClubWPT: 32–40% [source]. In range." "Calls down wide vs a maniac: CLUBWPT B4 + GTO Wizard blog [claim C4, passes]." "Folds to a river raise when passive: folk wisdom, unquantified [citation needed]." He can see exactly which part of the table answer is measured and which is believed.
Grows from: data/pool-check.json (each pool stat with its band, per-seed value, n = 160,000, inBand), tools/score/v8/claims.md (C1–C8 with sources such as "CLUBWPT B6 (folk wisdom, unquantified)" and "URL UNVERIFIED"), research/micro-pool-2026-12-09.md, and the trust gate's withheld-claim notes in js/trust-gate.js (ROADMAP A: pool habits shown with a source or "citation needed") · COMPARISON "Pool model" (lever: source the unsourced rec postflop bands) and "vs this table answer"
Borrowed from: Wikipedia's "citation needed", plus the numbered footnote that takes you to the source.
First slice: A static "Where the table model comes from" sheet generated from pool-check.json and claims.md, reached from the "vs this table" label after he acts.

### B
**Win If Right, Cost If Wrong** (next)
Pitch: Every "vs this table" answer shows two prices side by side: what it earns if the table is what the app thinks, and what it costs if the table is tighter than that.
The moment: Marcus, who owned PioSolver for six years, sees "Raise: +3.1 BB if they call like we think. −0.4 BB if they don't." on a four-way flop, and next hand "Bet: +1.2 if right, −2.8 if wrong." He folds the second exploit back to the Balanced line in his head and finally understands why some exploits are free and some are a bet on the pool.
Grows from: E013 sturdy vs fragile (35% of Ladder spots hinge on how lightly the pool calls) and the existing pool-wrong runs behind it, plus the "DEPENDS ON THE TABLE" box on the Ladder reveal; the downside number is the regret of the exploit under the tighter pool setting already computed (ROADMAP A: answers he can trust, the fragile 35%; COMPARISON: "vs this table" answer)
Borrowed from: own
First slice: On the 40 marked "depends on the table" Ladder spots, add one line under the answer with the two BB numbers from the E013 runs (as-modelled pool vs the tightest tested pool); no new solves.

## M02

### A
**Run It Yourself** (leap)
Pitch: Any library answer can be re-solved by the reg on his own PC with one command, and it comes out byte-for-byte identical, so he never has to take the answer on trust.
The moment: A doubting Pio owner reads "BTN vs BB limped, 5-2-2: check 54%". He copies a line off the answer, runs it on his own desktop overnight, and in the morning his file's fingerprint matches the app's. Now he believes every other answer too, and he tells his study group.
Grows from: every library stamp already says seed "deterministic (no RNG; fixed leaf-sample rotation)", pins the sha256 of every input (SOLVE-SPEC.md, solver.js, kernels.wasm, preflop-8.bin.gz...), the commit, backend and host; the manifest holds each file's sha256; tools/solve9/run.js and accept.js already re-check stamps against HEAD (ROADMAP A: answers anyone can reproduce) · COMPARISON "Accuracy shown to the user" and "Cost" ($0 with your own compute)
Borrowed from: Lichess's open analysis: the engine and its settings are public, so anyone can re-run a cloud eval and get the same number.
First slice: One documented command that re-solves a single (line, flop) with tools/solve9/run.js, and a proof that a second machine gives the same sha256 on 10 library files.

### B
**Sure, Lean, Toss-up** (next)
Pitch: Every answer wears one of three words, and each word is scored publicly against what deeper solves later said, so "Sure" has to earn being true 9 times in 10.
The moment: He sees "SURE" on a call and below it, in small type, "Our Sure answers held up 94 of 100 times." On a "Toss-up" spot the line says "Either play is fine here; I won't grade it."
Grows from: Progress screen's "Fine counts as right" rule and the "Closes at..." lines on Leaks (ROADMAP B: the rating, so the rating counts only sure spots)
Borrowed from: Brier score and reliability diagrams: "70%" means rain 7 times in 10, and the forecaster is graded on that, not on being right once.
First slice: Add the three words from existing gap-to-second-best and recompute the hold rate against the PC re-solves already on disk.

## M03

### A
**Write It, Then Get It Signed** (next)
Pitch: After a set he can write a rule from a fixed menu ("In [spot family], [action], at [any table / loose tables only]"), and overnight the engine checks it across every table it models and signs it, signs it with a limit, or refuses it.
The moment: Priya writes "Top pair, 4-way turn: check, at any table." In the morning the card has a red line through "any table": "Signed for loose tables only. At tight tables, betting is 1.6 BB better." Her other rule, "River call vs a station with second pair: call, any table", comes back with a signature and a date. Three years on, her sash of signed rules is what she rereads before a session.
Grows from: the spot families on the Spot library and Leaks pages, the 24 pool-model versions behind E013 and the table-proof rulebook result (55% of loose-multiway spots held under all 24), and the overnight solve queue (ROADMAP A: answers he can trust; COMPARISON: Proof a leak is closed, Accuracy shown to the user). The app's rulebook is the engine's; this one is his, written before he knows which half his rule falls in.
Borrowed from: the Scouts' merit badge sash: the Scout does the work, a counsellor who checked it signs the card, and nothing is sewn on unsigned.
First slice: A three-dropdown rule writer on the set-end screen, with families and actions taken from the library. Each night checks each rule against the stamped library under all 24 pool versions and writes Signed / Signed with a limit / Refused, with the BB at the limit. A "My signed rules" list on Progress.

### B
**Two Win Rates** (stretch)
Pitch: His results line and his decisions line are drawn together with a widening cone, so he sees how many hands it takes before results mean anything.
The moment: After a brutal 187-hand night showing -759 BB, he opens Progress. The results line is a wide fog that includes plus and minus; the decisions line, priced in BB against the answers, is a narrow band sitting above zero. The caption: "Results need about 9,000 more hands to say anything. Your decisions already do."
Grows from: the per-decision ledger with cost (js/ledger.js) and the session Net line on Home and the paired-sim CI in gauge v8 (ROADMAP B: rating confidence; COMPARISON row "Proof the exploit wins")
Borrowed from: 538 fan charts, and poker's all-in-EV graph, with the band drawn from sample size.
First slice: Draw both lines for the last 20 sessions from the ledger with a plain standard-error cone on the results line only.

## M04

### A
**One Library Per Stake** (stretch)
Pitch: The PC solves the flop library again at each ClubWPT stake's rake cap, so the answer he sees is the one for the stake he plays, and moving up shows him which spots change.
The moment: Levi has played 0.05/0.10 for two months and is eyeing 0.20/0.50. He flips the stake in the Spot library and a short list appears: "At 0.20/0.50 the house takes at most 4 BB, not 6. 11 of your Ladder spots change: in the big blind you call the 66% bet with more hands." His $200 tool has one rake setting per site; this one tells him what moving up changes before he sits down.
Grows from: RAKE_CAP_BB = { micro: 8, low: 6, mid: 4 } and settings.stake in js/app.js (the live table already changes its cap with the stake, app.js line 996), while every v2 flop file's stamp.rake.capBB is 6 and data/preflop-8-pool.stamp.json says stake "0.05/0.10"; tools/solve9/rake-compare.js already diffs two library dirs by (line, flop) (ROADMAP D: stakes with their own flop library, of 3) · COMPARISON "Rake structures"
Borrowed from: own
First slice: One night re-solves one line (BTN-BB-SRP) at capBB 4 and capBB 8 into their own spec dirs; run rake-compare.js across the three caps; show "spots that change at this stake" in the Spot library for that line only.

### B
**The Engine Pays Its Fines** (leap)
Pitch: Once a month the app checks its own old answers against its newer solves and lists every answer it taught wrong, priced in the BB it cost him, the way Obra Dinn's final report pays or fines each fate.
The moment: On the first of the month a page opens: "We taught you wrong on 3 spot families in November. Overcalling flush draws four-way was really a fold: it cost you about 2.1 BB per 100 over 64 hands. Fixed overnight on Nov 19." A reg who has watched his solver change versions without a word sees an engine that owns its mistakes in his own currency.
Grows from: the per-decision ledger with cost (js/ledger.js) and the flop library being re-solved overnight. Old grades stay untouched; this only reports the gap, so no record changes (ROADMAP A: answers changed after he was graded on them, from silent to listed with their cost)
Borrowed from: Return of the Obra Dinn. The closing insurance assessment lists every crew member's fate with a payout or a fine, so every judgement is settled out in the open.
First slice: Store a version stamp on every ledger row. When a re-solve changes a library answer, find the rows graded on the old version, add up the BB gap, and show a one-page monthly list.

## M05

### A
**Raked Out** (next)
Pitch: A spot where the solver line wins before rake and loses after it gets its own stamp and the answer "fold: the rake eats it."
The moment: He calls a flop bet with a hand the $200 solver would happily continue. The reveal says "Wins 0.6 BB before rake. The 5% rake takes 0.9. Fold." He had never seen that on a solver, because theirs ignore ClubWPT's cap. He tells his home-game friend this one.
Grows from: The rake-aware ClubWPT flop library (5% cap, stamped overnight solves) and its raked/unraked solves (ROADMAP A: answers he can trust; COMPARISON row "Rake structures")
Borrowed from: Syzygy's "cursed win": a position that wins on paper and is drawn by the rules of the room.
First slice: Flag library nodes where the best action's EV flips sign between rake=0 and rake=5%, and show the one-line stamp on the reveal for those.

### B
**A Setup Sheet For Your Solver** (next)
Pitch: Every library answer gets a "check it yourself" sheet: the exact board, pot, stacks, rake, bet sizes and ranges, plus our numbers, laid out so a reg can rebuild it in his own solver in five minutes.
The moment: A reg at his desk opens a flop answer in the app, taps "Check it", and sees a plain sheet: 100 BB, 5% rake capped at 6 BB, bet sizes 33/75/all-in, both ranges as pasteable text, and "we say bet 33% 61% of the time, 0.28% of the pot exploitable". He rebuilds it in his own solver while the coffee is hot, and either gets the same frequencies or knows exactly which line to argue with.
Grows from: the ClubWPT flop library v2 stamped overnight solves (the rake/size stamp in SOLVE-SPEC.md) and the answer card on the coach reveal (ROADMAP A: share of library answers whose setup can be rebuilt from the sheet; COMPARISON row "Postflop accuracy (pre-solved)")
Borrowed from: Two Plus Two solver threads: a claim is only taken seriously once the poster gives the exact setup so someone else can rerun it.
First slice: One "Check it" button on the flop reveal that opens a text sheet built from the fields already stamped in the library file; no new solve.

## M06

### A
**The Engine's Own Calibration** (stretch)
Pitch: The engine publishes its own track record: when it predicted +X BB for a play, how close the overnight simulation came.
The moment: A skeptical reg opens an "engine record" page. A scatter shows predicted vs simulated BB for 2,000 spots hugging a diagonal, with a red patch where the vs-this-table model overpromised: "multiway river bluff-catches: predicted +3.1, simulated +1.4". He trusts it more for having been shown the miss.
Grows from: gauge v8 paired sim (+25.3 BB/100, 95% CI [11.1, 39.5]) and the trust gate claims C1-C8 (6/8 passing) (ROADMAP A: claims passing; COMPARISON row "Proof the exploit wins")
Borrowed from: 538 reliability diagrams scoring forecasts against outcomes; Morningstar publishing its rating's own hit record.
First slice: Plot predicted vs paired-sim BB for the spots the C1-C8 claims already test.

### B
**The Answer Rides On Seat One** (stretch)
Pitch: On a multiway "vs this table" reveal, the seat whose habit flips the answer first also shows whether that habit is measured or only believed, so he sees what his money really rides on.
The moment: Levi folds the turn in a four-way pot and is graded right. The cutoff station wears a "1", and under it, in small grey type: "This fold rides on him calling 4 in 10 to a bet. Source: citation needed." The button maniac wears a "2" with a green "measured, ClubWPT profile cards, n = 160,000 sim hands". He realises the grade he just earned is only as solid as the shakiest number on seat 1.
Grows from: the OUR READ chips, the per-seat sensitivity rerun of the 40 multiway "depends on the table" Ladder spots, and data/pool-check.json with tools/score/v8/claims.md (C1 to C8, "folk wisdom, unquantified") (ROADMAP A: pool habits shown with a source or "citation needed") · COMPARISON "vs this table answer", "Pool model"
Borrowed from: I-338 × I-349, CROSS (numbered seats of doubt + the table model's citations)
First slice: For the 40 multiway Ladder spots, find the seat ranked 1 and look up the claim its moved habit maps to in claims.md; show "measured" or "citation needed" under the 1 on the reveal only, after he acts.

## M07

### A
**Played Out To The River** (leap)
Pitch: On spare nights the PC re-solves stamped flops again without the shortcut that estimates the turn and river, and each answer that holds when everything is played out earns a permanent mark; over a season the library turns from estimates into proof.
The moment: A GTO Wizard subscriber opens a library flop and sees "Played out to the river Dec 20: held". The next flop says "Estimated; not played out yet". On Home a single line reads "1,204 of 3,915 answers played out; 1,171 held, 33 changed", and he realises he is watching a library being checked in public, one night at a time.
Grows from: depthLimited: true on every v2 stamp (and in js/narrow-solved.js and js/grade.js's depthLimited flag), js/postflop/worker.js's cost model (depth-limited x5), mean 72 s per flop on 14 cores that idle after the 06:00 deadline in tools/solve9/STATUS.md (ROADMAP D: answers played out to the river, of 3,915) · COMPARISON "Postflop accuracy (pre-solved)"
Borrowed from: chess endgame tablebases (Thompson, Nalimov, Syzygy): position by position, an engine's estimate was replaced by a proven result, and the GUI shows "TB win" instead of a score.
First slice: One night re-solves 30 stamped BTN-BB-SRP flops full depth; compare the top action at each stored node; write held/changed per flop and show "Played out: held" on those 30 only.

### B
**The Last Stage Has No Key** (leap)
Pitch: The top stage of the Table Rating is passed only on the Unaided dial: spots no machine has solved yet, played by his read, graded the next morning when the PC is done.
The moment: Levi sits the Stage 6 exam and the screen says plainly "Nobody knows these answers yet, including us." He plays twelve spots on his reads alone. The next morning nine have been solved overnight and graded, three are still running, and his badge reads "Stage 6: 7 of 9 so far." He has passed the point where the coach can tell him the answer first, and it says so.
Grows from: the Unaided dial on the Table Rating card, the frozen exams in js/exams.js, and tools/solve9/plan.json, which can deal flops not yet on disk (ROADMAP E: stages 4-5, a top exam graded only after the fact) · COMPARISON "Accuracy shown to the user"
Borrowed from: I-390, PUSH (from a second dial for unaided spots, past an unaided check-up, to a top stage that has no answer key when he sits it)
First slice: Freeze 12 exam spots drawn from plan.json flops with no solve on disk, collect his answers, queue them for the overnight run, and show "N of M graded so far" under All tools.

## M08

### A
**Did The House Decide It** (stretch)
Pitch: The Sturdiness Flight gets a fourth verdict besides "holds anywhere", "depends on who's there" and "too close to call": "the rake decides it", which a player trained on a rake-free solver will keep missing.
The moment: A three-year GTO Wizard regular sits the Flight on a Sunday night and gets every action right. Two spots fail him anyway: he called them "holds anywhere", and the results card says "Both are calls before rake and folds after it. Your solver never showed you these." It's the one question in the Flight his old tool could not have prepared him for.
Grows from: the frozen 12-spot Sturdiness Flight (E013's sturdy/fragile record) and the raked/unraked library solves that flag nodes where the best action's EV flips sign between rake 0 and rake 5% (ROADMAP E: a Stage 4 exam a solver owner can't pass by memory) · COMPARISON "Rake structures"
Borrowed from: I-381 × I-353, CROSS (judging how far to trust the answer + the answer the rake turns over)
First slice: Swap 2 of the Flight's 12 spots for rake-flipped library nodes and add the fourth tap; score the classification separately from the action, outside the Table Rating.

### B
**Lend The Night Shift Your PC** (leap)
Pitch: A reg who owns a desktop lends it to the library overnight, his machine solves ClubWPT flops, and every answer it adds names the machine that solved it and the second machine that checked it.
The moment: A Pio owner leaves his PC running one Friday night. Saturday morning the app says "your PC added 212 flops to the ClubWPT book; 209 passed the check, 3 were thrown out", and later at the practice table an answer reads "solved by a reader's PC, confirmed on BigOma". He stops being a customer of the library and becomes one of the people who build it, and the library grows faster than one PC ever could.
Grows from: the library's checking chain, already built: tools/solve9/run.js writes deterministic files whose stamp pins every input's sha256 plus host and runner ("host": "BigOma", "runner": 8), tools/solve9/accept.js re-checks stamps, range rebuild, row sums and the nut-fold sanity, and the manifest stores each file's sha256; tools/solve9/plan.json already hands out (line, flop) jobs that runners skip when they are on disk; STATUS.md's measured ceiling (3.54% exact-hit share, 1,755 canonical flops per line, a full library ~710 MB) is a compute problem (ROADMAP D: library files accepted per week) · COMPARISON "Library breadth" (Far behind) and "Cost" ($0 with your own compute)
Borrowed from: Lichess fishnet: volunteers' machines run the analysis, the server hands out jobs and checks what comes back, and the analysis credits nobody's wallet.
First slice: Two of Levi's own machines (BigOma and the Pi or a laptop) run the same plan.json slice; accept.js takes files from the second machine only when a re-solve of a random 1 in 20 on BigOma matches its sha256.

## M09

### A
**Hands Seen Under Every Answer** (next)
Pitch: Every preflop "vs this table" answer prints how many times the overnight solve actually played that exact spot, the way Lichess prints kilonodes under an eval.
The moment: A GTO Wizard reg sits UTG+1 facing a limp and a raise, opens the reveal, and under the answer reads "played about 4 million times overnight". Two spots later, a four-way limped pot: "played about 900 times: thin, treat as a sketch". He has never seen a solver admit which of its own rows it barely visited.
Grows from: data/preflop-8-pool.vis (visit count per tree node, quantised log2×4, loaded by js/pool-answer.js) and the RARE_VIS = 64 cut, which today only flips one flag ("few hands seen here"); the stamp's quality.decisionNodesReached 193,892 of 247,096 nodes (ROADMAP A: share of preflop answers shown with their visit count) · COMPARISON "Accuracy shown to the user" and "Preflop accuracy"
Borrowed from: Lichess cloud eval: "Depth 42 · 3,120 kN" printed in small type under every evaluation.
First slice: On the preflop reveal at the ClubWPT table, turn the existing vis byte into one rounded line ("played about N times overnight"), shown after he acts.

### B
**The Book of Dead Heats** (leap)
Pitch: When two plays come out too close, the PC spends nights solving that spot deeper until it either separates them or proves them tied, and the proven ties become a growing book no solver sells.
The moment: A Pio owner opens the app's "Dead heats" book and finds BTN vs BB on 8-7-5 two-tone, bet vs check with middle pair: "Tied. Solved three nights, played out to the river: 0.02 BB apart, smaller than the solve's own error at every check. Stop studying this one." He has burned his own CPU on that spot for years and it never once said "tied".
Grows from: every v2 stamp's checks curve [seconds, iterations, exploitPct] (MP-SB-SRP/6c4c2d: 1.50% of pot at 435 iterations down to 0.24% at 2,540, still falling at the stop), its nashConvPct and depthLimited: true, plus the per-option BB the reveal already prices; the overnight runner tools/solve9/run.js fed by plan.json (ROADMAP D: proven ties in the book) · COMPARISON "Accuracy shown to the user", "Postflop accuracy (pre-solved)"
Borrowed from: the racing photo finish: the stewards study the print, and when it can't separate them they declare a dead heat and both horses are paid as winners.
First slice: Pick the 20 library nodes whose best-vs-second gap is smallest against their own exploitPct; one night re-solves them without the depth limit at 4x the iterations; the morning writes "separated" or "still tied" with the new gap and the new error.

## M10

### A
**The Doubt Has An Address** (stretch)
Pitch: The reveal is laid out as the engine's own reasoning in fixed steps (the board, the betting, who's in the pot, the Balanced answer, the answer for this table), each step with its own "how sure", so he sees exactly which step the doubt lives in.
The moment: Theo, a $200-a-month subscriber in his old life, misses a river and opens the reveal. Steps one, two and four are solid green; step three, "Who bet: calling station, 4 in 10 sure", is amber, and the final answer is amber only because of it. He says: "My solver gave me one number. This told me the maths was fine and the read was the weak link."
Grows from: the "OUR READ: MP (the bettor) calling station 4 in 10 / A guess: play him as the table average" line on the check-up, the Why card built from numbers, and the Balanced vs vs-this-table pair on the reveal (ROADMAP A: no answer shown that the engine doesn't believe; COMPARISON: Accuracy shown to the user)
Borrowed from: Court of Master Sommeliers deductive grid: sight, nose, palate, initial conclusion, final conclusion, written in order so an examiner can point to the step where a wrong call went wrong.
First slice: Re-cut the existing Why card into five fixed rows in that order, each with a sure/lean/unsure dot from data the reveal already has (trust gate, read confidence, accuracy % of pot); no new grades, no new numbers.

### B
**Thrown Out Overnight** (next)
Pitch: When he plays a flop the PC solved and then rejected, the app says so: "solved this one last night, threw it out, 1.86% off, over our 1% bar".
The moment: Levi checks back in the BB on 6-4-2 after a button limp, and the reveal falls back to the live phone solve as usual, but one quiet line sits under it: "The PC solved this flop on Dec 14 and refused it: not settled enough to sell you." A $200 subscriber reads that twice; his library has never shown him a failed solve.
Grows from: tools/solve9/rejects.json (per file: "why", e.g. "exploitability 1.8567% > bar 1%", plus the nut-fold sanity rejects) and the manifest's own count, accepted 11,976 / rejected 1,014; today these sit untracked and the app never sees them (ROADMAP A: rejected files a player can see, of 1,014) · COMPARISON "Accuracy shown to the user" and "Postflop accuracy (pre-solved)"
Borrowed from: Wikipedia's "citation needed": the claim is still printed, but it wears a mark that it failed the bar.
First slice: Ship a tiny rejects index (line, flop, reason, percent) next to manifest.json, and on a flop-lib miss that matches a rejected file, show the one line after he acts.

## M11

### A
**Inspected Unannounced, Then Starred** (stretch)
Pitch: Overnight, the PC quietly re-solves library answers it already stamped, with a different seed, tree and pool draw and without seeing the old answer, and a spot only earns a trust star after it has been checked twice and agreed with itself; stars can be lost.
The moment: Sam the reg sees a flop answer he drilled last month wearing a small grey star outline and the line "re-inspected 3 times, agreed twice: 1 star". A week later the same spot shows "lost its star last night: a new check at a tighter pool flipped the bet to a check". He says it was the first time a tool told him an answer was being watched, not just printed.
Grows from: the ClubWPT flop library v2 (3,915 stamped flops over 60 lines, median 0.28% of pot) and the overnight PC solve queue in tools/solve9; re-inspection runs on spare nights after the main solve (ROADMAP A and D: accepted files, answers he can trust; COMPARISON: Postflop accuracy (pre-solved), Accuracy shown to the user)
Borrowed from: Michelin inspectors: anonymous, pay their own bill, return more than once before awarding a star, and a star can be withdrawn the next year.
First slice: One night re-solves 50 already-stamped flops blind; the morning writes a plain list "agreed / disagreed" with the BB gap, and the agreed ones get a star outline in the Spot library.

### B
**Wizard Against The Pool** (leap)
Pitch: He pastes a solver's strategy for a spot and the app prices it against the loose pool, in BB per 100.
The moment: A reg pastes the GTO Wizard frequencies for a 3-bet pot. The app runs it as hero against the 40-regular pool model overnight and reports in the morning: "Balanced here earns +2.1 BB/100 at ClubWPT. The vs-this-table line earns +9.4. The gap is how light the pool calls." He now has a number for what his $200 does not know, in his own spot.
Grows from: the node-lock Lab and the best-response engine (Lab screen, paired sim) and the Balanced vs vs-this-table separation (ROADMAP D: solver depth; COMPARISON rows "Node-locking", "vs this table answer")
Borrowed from: closing-line-value backtests, where a bettor's historical picks are re-priced at the closing line; here an outside strategy is re-priced against the pool.
First slice: Accept a strategy as a frequency table for one flop spot, run the existing best-response comparison, and print the BB gap.

## M12

### A
**Too Close To Call** (next)
Pitch: When two actions sit inside the solve's own error, the reveal says "too close to call" instead of picking a winner.
The moment: He checks a flop that the app says is worth 0.1 BB less than betting. Beside the grade chip a thin band shows both actions' EVs as overlapping bars and the words "within the engine's error: either is fine". A reg who has been told "mistake" by other tools for 0.05 BB gaps feels, for the first time, respected.
Grows from: the grade chip and EV per action on the coach reveal, and the %-of-pot accuracy each solve already carries (ROADMAP A: grades that are only called past the error; COMPARISON row "Postflop accuracy")
Borrowed from: Lichess/Stockfish only labels inaccuracy/mistake/blunder past a centipawn loss threshold; 538's bands that refuse to name a favorite inside the margin.
First slice: On library-backed reveals, show the band as a display only beside the existing grade, sized from the stamped % of pot, and tag gaps smaller than it.

### B
**Two Machines Or No Grade** (stretch)
Pitch: A close call sealed as "too close to call alone" is re-solved overnight on a second machine, and it only ever gets a grade if both machines pick the same best play.
The moment: At 7 a.m. a GTO Wizard user opens last night's three sealed slips. Two read "BigOma and the laptop agree: call, 0.12 BB ahead. You called." The third reads "The two machines split on this one. It will never be graded." He has never seen a solver admit that a second run of itself disagrees, and he trusts the two graded slips more because of the one that wasn't.
Grows from: the sealed close-call slip (best-vs-chosen gap below the solve's reported error), tools/solve9/plan.json handing out (line, flop) jobs, and the run.js stamp that already pins "host" and "runner"; the overnight PC solve picks up only the sealed spots (ROADMAP A: share of grades issued inside solve error, to 0) · COMPARISON "Accuracy shown to the user"
Borrowed from: I-335 × I-346, CROSS (sealed close calls + a second machine that checks the first)
First slice: Each night, the day's sealed Today spots go into a small plan.json slice that runs on BigOma and one other runner count; the morning slip shows "agree" (graded) or "split" (stays sealed, never graded), and the ledger stores which.
