# Branch: Too close to call

# next

## I-335 · Too close to call
**Close Calls Confirm In Threes** (next)
Pitch: When two options are so close that the engine's own error could flip them, it won't grade that decision alone. It holds three such close calls and then tells him how many of the three he got right, never which ones.
The moment: A GTO Wizard user calls a turn bet in Today. Instead of a green chip he gets a grey "sealed: too close to call alone (0.1 BB apart, inside the solve's error)" slip. Two spots later the third slip lands and the panel turns over: "2 of these 3 close calls right." He realizes his $200 tool has been grading him to two decimals on noise for a year.
Grows from: the Today reveal's "+8.3 BB vs calling" chip and the per-option BB bars ("0 lost … 20+ BB lost") in js/ledger.js. Close options currently get the same Right/Mistake chip as clear ones (ROADMAP A: share of grades issued inside solve error, to 0)
Borrowed from: Return of the Obra Dinn. A fate is confirmed only when three are correct together, so the game never says a single guess is right.
First slice: In Today only, any decision whose best-vs-chosen gap is below the solve's reported error gets a sealed slip. Every third slip opens as "N of 3". The ledger records the grade unchanged; only the display waits.

## I-351 · Too close to call
**The Answer Label** (next)
Pitch: Every answer carries the same fixed four-row panel, like a nutrition label, and nothing else is allowed to sit beside it.
The moment: A reg who pays for a solver finishes a hand and the reveal opens on a small boxed panel, identical to the last one: ANSWER (fold), COST IF WRONG (8.3 BB), HOLDS AT ANY TABLE (no, depends), HOW SURE (solved to 0.3%). He flips two hands back and forth and reads both panels in one glance, because the rows never move. The rest of the reveal sits below the fold.
Grows from: The Today reveal top block (the Right/+BB card, "NEXT TIME ... table model" chip) and the trust gate's "not trusted here yet" state, which become the fourth row of the panel (ROADMAP A: answers he can trust; COMPARISON row "Accuracy shown to the user")
Borrowed from: FDA Nutrition Facts label: fixed rows, fixed order, same on every package, so comparison needs no reading.
First slice: Render the four rows on the Today reveal from fields the reveal already has, with "n/a" shown rather than a row ever being dropped.

## I-360 · Too close to call · reached independently by 3 people
**Too Close To Call** (next)
Pitch: When two actions sit inside the solve's own error, the reveal says "too close to call" instead of picking a winner.
The moment: He checks a flop that the app says is worth 0.1 BB less than betting. Beside the grade chip a thin band shows both actions' EVs as overlapping bars and the words "within the engine's error: either is fine". A reg who has been told "mistake" by other tools for 0.05 BB gaps feels, for the first time, respected.
Grows from: the grade chip and EV per action on the coach reveal, and the %-of-pot accuracy each solve already carries (ROADMAP A: grades that are only called past the error; COMPARISON row "Postflop accuracy")
Borrowed from: Lichess/Stockfish only labels inaccuracy/mistake/blunder past a centipawn loss threshold; 538's bands that refuse to name a favorite inside the margin.
First slice: On library-backed reveals, show the band as a display only beside the existing grade, sized from the stamped % of pot, and tag gaps smaller than it.

## I-368 · Too close to call
**One Honest Number Per Answer** (next)
Pitch: Every answer carries a single "solve figure", built from a frozen published formula, that combines how much of the pot is still exploitable, whether the river was played out, and how much the answer leans on the pool model.
The moment: Two regs in a chat argue about a spot, and one types "that's a 91 on the app, the other one's a 64". The 91 means the engine is sure and the setup was complete; the 64 means it is depth-limited and pool-dependent. They stop arguing about adjectives and start arguing about the 64's reason line.
Grows from: the trust gate ("not trusted here yet") and the % of pot shown on live and library answers, plus E013 sturdy/fragile marks (ROADMAP A: the number of answers that carry a figure; COMPARISON row "Accuracy shown to the user")
Borrowed from: Daily Racing Form Beyer Speed Figures: one number from a formula everyone can read, adjusted by a published daily variant, then argued from.
First slice: Define the formula on one page, compute the figure for the existing 3,915-flop library from fields already on file, and show it as a small chip on the reveal.

## I-375 · Too close to call
**Too Close To Matter** (next)
Pitch: When two plays are within a few tenths of a BB of each other, the app says "too close to matter" and grades him right for saying so, so he learns which spots aren't worth his study time.
The moment: Dana, three years in, a reg who used to spend Sunday nights staring at 52/48 splits in her old solver, gets a turn spot and taps the new third button, "Too close to call", instead of Bet or Check. The reveal agrees: "Right. Check and bet are 0.2 BB apart here; either is fine. Spend your study on the river." She says it's the first tool that told her which answers to stop memorising.
Grows from: the "EV per action" lines on the coach reveal and the "Right +8.3 BB vs calling / 0 lost … 20+ BB lost" bar on Today, which already price every option; a spot whose best and next-best sit under a fixed gap gets the "too close" answer (ROADMAP A: no answer shown that the engine doesn't believe; COMPARISON: Accuracy shown to the user)
Borrowed from: Court of Master Sommeliers deductive tasting: a confident "I can't tell between these two" is a sound conclusion, and calling only what the glass supports is the skill being tested.
First slice: On Today and drills only, add "Too close" as an answer on spots where the top two options are under 0.3 BB apart (and under the % of pot the answer's own accuracy allows); grade it right there, and wrong everywhere else.

# stretch

## I-391 · Too close to call
**Two Machines Or No Grade** (stretch)
Pitch: A close call sealed as "too close to call alone" is re-solved overnight on a second machine, and it only ever gets a grade if both machines pick the same best play.
The moment: At 7 a.m. a GTO Wizard user opens last night's three sealed slips. Two read "BigOma and the laptop agree: call, 0.12 BB ahead. You called." The third reads "The two machines split on this one. It will never be graded." He has never seen a solver admit that a second run of itself disagrees, and he trusts the two graded slips more because of the one that wasn't.
Grows from: the sealed close-call slip (best-vs-chosen gap below the solve's reported error), tools/solve9/plan.json handing out (line, flop) jobs, and the run.js stamp that already pins "host" and "runner"; the overnight PC solve picks up only the sealed spots (ROADMAP A: share of grades issued inside solve error, to 0) · COMPARISON "Accuracy shown to the user"
Borrowed from: I-335 × I-346, CROSS (sealed close calls + a second machine that checks the first)
First slice: Each night, the day's sealed Today spots go into a small plan.json slice that runs on BigOma and one other runner count; the morning slip shows "agree" (graded) or "split" (stays sealed, never graded), and the ledger stores which.

## I-399 · Too close to call
**Mixed Means Tied** (stretch)
Pitch: When the solver plays his exact hand both ways (bet 55%, check 45%), the reveal says both are right for that hand, and his mix is graded only across many such hands, the way the solver means it.
The moment: Levi checks A-J on a K-7-2 flop and the stored answer for that exact hand is check 45, bet 55. The reveal reads: "This hand is played both ways; either is right. Your mix over 14 hands like this: check 80%. The answer: about half." For the first time the leak is his habit across hands, not one click he got told off for.
Grows from: the per-combo mix bytes in every library node (js/flop-lib.js: q, k values per combo summing to 255, read as probs at line 126), which the reveal reads for one hand but the ledger never tallies across hands; the five node kinds tools/solve9/rake-compare.js already names ("IP after a check", "IP facing a 66% lead"...) give the families to tally by (ROADMAP A: single-hand grades given on hands the answer plays both ways, to 0) · COMPARISON "Accuracy shown to the user"
Borrowed from: Lichess puzzle dashboard: weakness is read from a theme's results over many puzzles, ranked, never from one puzzle.
First slice: Library-backed flop reveals only: when his hand's top action is under 70% in q, show the "played both ways" line; tally his picks per node kind and show one frequency row once he has 10 hands in a kind.

# leap

## I-400 · Too close to call
**The Book of Dead Heats** (leap)
Pitch: When two plays come out too close, the PC spends nights solving that spot deeper until it either separates them or proves them tied, and the proven ties become a growing book no solver sells.
The moment: A Pio owner opens the app's "Dead heats" book and finds BTN vs BB on 8-7-5 two-tone, bet vs check with middle pair: "Tied. Solved three nights, played out to the river: 0.02 BB apart, smaller than the solve's own error at every check. Stop studying this one." He has burned his own CPU on that spot for years and it never once said "tied".
Grows from: every v2 stamp's checks curve [seconds, iterations, exploitPct] (MP-SB-SRP/6c4c2d: 1.50% of pot at 435 iterations down to 0.24% at 2,540, still falling at the stop), its nashConvPct and depthLimited: true, plus the per-option BB the reveal already prices; the overnight runner tools/solve9/run.js fed by plan.json (ROADMAP D: proven ties in the book) · COMPARISON "Accuracy shown to the user", "Postflop accuracy (pre-solved)"
Borrowed from: the racing photo finish: the stewards study the print, and when it can't separate them they declare a dead heat and both horses are paid as winners.
First slice: Pick the 20 library nodes whose best-vs-second gap is smallest against their own exploitPct; one night re-solves them without the depth limit at 4x the iterations; the morning writes "separated" or "still tied" with the new gap and the new error.

## I-407 · Too close to call
**Your Smallest Winning Game** (leap)
Pitch: Overnight the PC builds him the simplest strategy that still beats ClubWPT, folding every too-close-to-call spot into one fixed habit, and the app becomes a place to learn that small game instead of the solver's whole tree.
The moment: Three years on, Dev, who has never understood a mixed strategy, opens "My game" and sees 31 rules on one page, plus a line: "Your game gives up 0.8 BB per 100 to the full answer. Everywhere else the difference was too close to matter, so we picked one play and kept it." He plays the same few lines every night. A serious reg who reads the page over his shoulder says it's the first time software showed him how much of his solver was noise.
Grows from: the per-option BB bars on Today and the stamped library's % of pot error (median 0.28%), which together mark every spot where the options sit inside the noise; the overnight PC solves and the paired sim (+25.3 BB/100) to prove the simple game still wins; and the low-IQ player in the brief who wants to climb without learning mixes (ROADMAP E: stages 4-5, BB/100 given up by the simplified game, measured; COMPARISON: Accuracy shown to the user, Proof the exploit wins). Grades stay against the engine's real answer. "My game" is a separate study page, not a new grade.
Borrowed from: Marcelo Garcia's BJJ: he won at the top level with a small set (arm drag, butterfly guard, guillotine, back take) he hit every time, and taught that a narrow game drilled deep beats a wide one.
First slice: One night: for one spot family in the library, collapse every node where the top two options are within the solve's error to its larger action, re-run the paired sim, and print one page with the rule count and the BB/100 given up.

## I-408 · Too close to call
**Where The Rice Is** (leap)
Pitch: The app becomes a map of ClubWPT 8-max that shows, for each kind of spot, how much of it is too close to matter and where the money actually is, so a regular plans his study hours from it instead of from what the solver is able to compute.
The moment: A GTO Wizard veteran, three years after switching, opens the map on a Sunday night. Most of the 3-way-flop region is pale: "82% of decisions here are inside 0.3 BB. Don't study this." A thin dark band runs through four-way turn decisions facing a check-raise: "11% of hands, 46% of the BB at stake." He has spent two years on flop textures and none on that band. He moves his study there and his Table Rating moves in a month.
Grows from: the stamped ClubWPT flop library (3,915 flops, 60 lines, % of pot error on each), the per-option BB prices, the dealt-frequency counts from the sim table, and "Why you're losing", which ranks only his own leaks today (ROADMAP C: rating climb per study minute; ROADMAP D: library breadth with its share of close decisions; COMPARISON: Library breadth, Multiway postflop, Accuracy shown to the user). It changes what the library is for: from looking up answers to deciding where answers are worth learning.
Borrowed from: sushi apprenticeship: years on rice before the knife, because the rice is where good and great actually differ. The map shows each player where his rice is.
First slice: A read-only page listing the library's spot families with two numbers each: the share of decisions within the solve's error of a tie, and the share of total BB at stake. Sort by the second.
