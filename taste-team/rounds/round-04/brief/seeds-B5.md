## I-346 · Check it yourself
**Lend The Night Shift Your PC** (leap)
Pitch: A reg who owns a desktop lends it to the library overnight, his machine solves ClubWPT flops, and every answer it adds names the machine that solved it and the second machine that checked it.
The moment: A Pio owner leaves his PC running one Friday night. Saturday morning the app says "your PC added 212 flops to the ClubWPT book; 209 passed the check, 3 were thrown out", and later at the practice table an answer reads "solved by a reader's PC, confirmed on BigOma". He stops being a customer of the library and becomes one of the people who build it, and the library grows faster than one PC ever could.
Grows from: the library's checking chain, already built: tools/solve9/run.js writes deterministic files whose stamp pins every input's sha256 plus host and runner ("host": "BigOma", "runner": 8), tools/solve9/accept.js re-checks stamps, range rebuild, row sums and the nut-fold sanity, and the manifest stores each file's sha256; tools/solve9/plan.json already hands out (line, flop) jobs that runners skip when they are on disk; STATUS.md's measured ceiling (3.54% exact-hit share, 1,755 canonical flops per line, a full library ~710 MB) is a compute problem (ROADMAP D: library files accepted per week) · COMPARISON "Library breadth" (Far behind) and "Cost" ($0 with your own compute)
Borrowed from: Lichess fishnet: volunteers' machines run the analysis, the server hands out jobs and checks what comes back, and the analysis credits nobody's wallet.
First slice: Two of Levi's own machines (BigOma and the Pi or a laptop) run the same plan.json slice; accept.js takes files from the second machine only when a re-solve of a random 1 in 20 on BigOma matches its sha256.

## I-338 · Depends on who's there
**Numbered Seats Of Doubt** (stretch)
Pitch: On the reveal of a multiway "vs this table" answer, each opponent's seat gets a small number for how soon a wrong read on that player would flip the answer: 1 flips it first, 3 hardly matters.
The moment: In a four-way flop pot, Levi's call is graded right. The reveal shows a "1" on the station in the cutoff, a "2" on the button maniac and a "3" on the nit. Tapping 1 reads: "If this player folds more than 4 in 10 to a bet, fold." He learns whose habits his money rides on, which no two-player solver can tell him.
Grows from: the OUR READ chips ("UTG+1 maniac 3 in 10"), the 3-player river solve, the trust gate and E013 sturdy-vs-fragile. Today the fragility is one mark for the whole spot, not split by seat (ROADMAP D: multiway answers with per-seat sensitivity, 0 to all fragile multiway Ladder spots)
Borrowed from: Into the Breach. Each enemy carries a small number for the order it will attack in, so you can see which threat comes first before you sort out the rest.
First slice: For the 40 "depends on the table" Ladder spots that are multiway, rerun the answer with each seat's model moved one notch. Rank the seats by how far each move shifts it, and show the numbers on the reveal only, after he acts.

## I-381 · Judging the trust yourself
**The Sturdiness Flight** (leap)
Pitch: The top exam stops asking only "what is the play" and asks "how much would you trust the play": for each of twelve spots he says "holds at any table", "depends on who's there" or "too close to call", and is graded against the engine's own sturdy/fragile/close record.
The moment: A regular from a serious study group, three years on, sits the Flight at 11 p.m. on a Sunday. He gets the actions mostly right, as he always did with his old solver, and still fails: he called four fragile spots "holds anywhere". The results card says "You know the answers. You don't yet know which ones to bet your bankroll on." He retakes it a month later and passes, and that badge is the one his group asks each other about.
Grows from: E013 sturdy vs fragile (65% hold, 35% hinge), the frozen exams in js/exams.js and the weekly held-out check-up (~20 spots, no hints); this becomes the Stage 4-5 exam for players who already know solver answers (ROADMAP E: stages 4-5, a Stage 4 exam that a solver owner can't pass by memory; COMPARISON: Accuracy shown to the user, Proof a leak is closed)
Borrowed from: Court of Master Sommeliers blind tasting exam: the candidate is graded on the soundness of each deduction and on committing only as far as the evidence supports, not only on naming the wine.
First slice: A 12-spot frozen flight drawn from the 114 E013 spots (6 sturdy, 6 fragile), one extra tap per spot to classify it, scored separately from the action; shown under All tools, outside the Table Rating.

## I-390 · Judging the trust yourself
**The Unaided Dial** (leap)
Pitch: Table Rating grows a second dial, "Unaided", scored only on spots where the engine withheld its answer and he went by the read, and graded when the overnight solve arrives.
The moment: After a month his rating card shows 1210 with a small "Unaided 1050, rising." A withheld-answer spot, played by his read, gets its grade the next morning and moves only the Unaided dial.
Grows from: Table Rating card on Home and the check-up's "A guess: play him as the table average" line (ROADMAP B: the rating)
Borrowed from: partial-panel instrument training, where pilots practice with GPS covered so the fallback is a skill, and top-rope to lead climbing.
First slice: Tag check-up spots with no trusted answer, collect his answers, grade late, show one number.
# Branch: Solved again overnight

# next

## I-382 · The engine's track record
**The Yearly Red Book** (leap)
Pitch: Once a year the app publishes a dated, frozen edition of every ClubWPT 8-max answer the engine stands behind, each with its trust stars, and keeps every past edition so anyone can see which answers gained, kept or lost their stars as the pool changed.
The moment: January 2029, and the regulars in a Discord count down to the new edition the way chefs wait for the guide. Ellis opens it and goes straight to the "dropped" page: "BB vs BTN, check-raise on low boards: two stars in 2028, one in 2029, because the pool started folding more." He says no solver ever told him its own answer had a history.
Grows from: COMPARISON.md's own rule ("when a ship moves a row, update that row's Us cell, its date and its gauge reading in the same commit") applied to answers instead of rows, plus the stamped library files (rake, pool model version, solve date) and the pool model built from real ClubWPT profile cards; this turns the app into a dated publication with editions, not a lookup (ROADMAP A and D: answers he can trust, library breadth; COMPARISON: Library breadth, Accuracy shown to the user)
Borrowed from: Michelin Guide's yearly dated edition, where a restaurant's star history across editions is itself the record people read.
First slice: Freeze today's library and its trust marks as "Edition 2026-12" inside the app, read-only; the first time any answer changes after that, the Spot library shows "changed since Edition 2026-12" with old and new side by side.
# Branch: The rake's own answer

# next

## I-353 · The rake's own answer · reached independently by 2 people
**Raked Out** (next)
Pitch: A spot where the solver line wins before rake and loses after it gets its own stamp and the answer "fold: the rake eats it."
The moment: He calls a flop bet with a hand the $200 solver would happily continue. The reveal says "Wins 0.6 BB before rake. The 5% rake takes 0.9. Fold." He had never seen that on a solver, because theirs ignore ClubWPT's cap. He tells his home-game friend this one.
Grows from: The rake-aware ClubWPT flop library (5% cap, stamped overnight solves) and its raked/unraked solves (ROADMAP A: answers he can trust; COMPARISON row "Rake structures")
Borrowed from: Syzygy's "cursed win": a position that wins on paper and is drawn by the rules of the room.
First slice: Flag library nodes where the best action's EV flips sign between rake=0 and rake=5%, and show the one-line stamp on the reveal for those.

# stretch

(none)

# leap

(none)
# Branch: Too close to call

# next

## I-335 · Too close to call
**Close Calls Confirm In Threes** (next)
Pitch: When two options are so close that the engine's own error could flip them, it won't grade that decision alone. It holds three such close calls and then tells him how many of the three he got right, never which ones.
The moment: A GTO Wizard user calls a turn bet in Today. Instead of a green chip he gets a grey "sealed: too close to call alone (0.1 BB apart, inside the solve's error)" slip. Two spots later the third slip lands and the panel turns over: "2 of these 3 close calls right." He realizes his $200 tool has been grading him to two decimals on noise for a year.
Grows from: the Today reveal's "+8.3 BB vs calling" chip and the per-option BB bars ("0 lost … 20+ BB lost") in js/ledger.js. Close options currently get the same Right/Mistake chip as clear ones (ROADMAP A: share of grades issued inside solve error, to 0)
Borrowed from: Return of the Obra Dinn. A fate is confirmed only when three are correct together, so the game never says a single guess is right.
First slice: In Today only, any decision whose best-vs-chosen gap is below the solve's reported error gets a sealed slip. Every third slip opens as "N of 3". The ledger records the grade unchanged; only the display waits.

## I-349 · Where the answer comes from
**The Table Model Cites Its Sources** (stretch)
Pitch: The "vs this table" answer links to its own sources: each habit of the pool model shows the real number it is matched to, and each one with no source wears "citation needed".
The moment: The reg doubts the exploit answer (call wider vs the maniac) and taps the label. He sees: "Plays 35.6% of hands. Real ClubWPT: 32–40% [source]. In range." "Calls down wide vs a maniac: CLUBWPT B4 + GTO Wizard blog [claim C4, passes]." "Folds to a river raise when passive: folk wisdom, unquantified [citation needed]." He can see exactly which part of the table answer is measured and which is believed.
Grows from: data/pool-check.json (each pool stat with its band, per-seed value, n = 160,000, inBand), tools/score/v8/claims.md (C1–C8 with sources such as "CLUBWPT B6 (folk wisdom, unquantified)" and "URL UNVERIFIED"), research/micro-pool-2026-12-09.md, and the trust gate's withheld-claim notes in js/trust-gate.js (ROADMAP A: pool habits shown with a source or "citation needed") · COMPARISON "Pool model" (lever: source the unsourced rec postflop bands) and "vs this table answer"
Borrowed from: Wikipedia's "citation needed", plus the numbered footnote that takes you to the source.
First slice: A static "Where the table model comes from" sheet generated from pool-check.json and claims.md, reached from the "vs this table" label after he acts.
