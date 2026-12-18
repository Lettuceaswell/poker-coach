# Branch: The engine's track record

# next

## I-385 · The engine's track record
**Sure, Lean, Toss-up** (next)
Pitch: Every answer wears one of three words, and each word is scored publicly against what deeper solves later said, so "Sure" has to earn being true 9 times in 10.
The moment: He sees "SURE" on a call and below it, in small type, "Our Sure answers held up 94 of 100 times." On a "Toss-up" spot the line says "Either play is fine here; I won't grade it."
Grows from: Progress screen's "Fine counts as right" rule and the "Closes at..." lines on Leaks (ROADMAP B: the rating, so the rating counts only sure spots)
Borrowed from: Brier score and reliability diagrams: "70%" means rain 7 times in 10, and the forecaster is graded on that, not on being right once.
First slice: Add the three words from existing gap-to-second-best and recompute the hold rate against the PC re-solves already on disk.

# stretch

## I-364 · The engine's track record · reached independently by 2 people
**The Engine's Own Calibration** (stretch)
Pitch: The engine publishes its own track record: when it predicted +X BB for a play, how close the overnight simulation came.
The moment: A skeptical reg opens an "engine record" page. A scatter shows predicted vs simulated BB for 2,000 spots hugging a diagonal, with a red patch where the vs-this-table model overpromised: "multiway river bluff-catches: predicted +3.1, simulated +1.4". He trusts it more for having been shown the miss.
Grows from: gauge v8 paired sim (+25.3 BB/100, 95% CI [11.1, 39.5]) and the trust gate claims C1-C8 (6/8 passing) (ROADMAP A: claims passing; COMPARISON row "Proof the exploit wins")
Borrowed from: 538 reliability diagrams scoring forecasts against outcomes; Morningstar publishing its rating's own hit record.
First slice: Plot predicted vs paired-sim BB for the spots the C1-C8 claims already test.

## I-372 · The engine's track record
**The Pick Sheet** (stretch)
Pitch: Before the overnight sims run, the app publishes dated, sealed predictions ("vs this table beats Balanced against Kim-type by 6 to 12 BB/100"), then prints the result next to the prediction and keeps the hit rate.
The moment: A reg opens the page on Friday and sees Thursday's prediction, its seal date, and the result: "Predicted 6 to 12, came in at 9.4." Three weeks in, the page says the engine's forecasts landed in range 11 of 13 times, and he treats a miss as information instead of an insult.
Grows from: the gauge v8 paired-sim +25.3 BB/100 [11.1, 39.5] and the overnight PC runs; claims list C1 to C8 in research/micro-pool-2026-12-09.md (ROADMAP A: share of engine forecasts that land in their stated range; COMPARISON row "Proof the exploit wins")
Borrowed from: the handicapper's published pick sheet: picks are posted before the race, the track record is public, and nobody argues with a record.
First slice: Write predictions for the next three overnight sims into a dated, hashed text file, run them, and print each next to its prediction.

# leap

## I-341 · The engine's track record · reached independently by 2 people
**The Engine Pays Its Fines** (leap)
Pitch: Once a month the app checks its own old answers against its newer solves and lists every answer it taught wrong, priced in the BB it cost him, the way Obra Dinn's final report pays or fines each fate.
The moment: On the first of the month a page opens: "We taught you wrong on 3 spot families in November. Overcalling flush draws four-way was really a fold: it cost you about 2.1 BB per 100 over 64 hands. Fixed overnight on Nov 19." A reg who has watched his solver change versions without a word sees an engine that owns its mistakes in his own currency.
Grows from: the per-decision ledger with cost (js/ledger.js) and the flop library being re-solved overnight. Old grades stay untouched; this only reports the gap, so no record changes (ROADMAP A: answers changed after he was graded on them, from silent to listed with their cost)
Borrowed from: Return of the Obra Dinn. The closing insurance assessment lists every crew member's fate with a payout or a fine, so every judgement is settled out in the open.
First slice: Store a version stamp on every ledger row. When a re-solve changes a library answer, find the rows graded on the old version, add up the BB gap, and show a one-page monthly list.

## I-382 · The engine's track record
**The Yearly Red Book** (leap)
Pitch: Once a year the app publishes a dated, frozen edition of every ClubWPT 8-max answer the engine stands behind, each with its trust stars, and keeps every past edition so anyone can see which answers gained, kept or lost their stars as the pool changed.
The moment: January 2029, and the regulars in a Discord count down to the new edition the way chefs wait for the guide. Ellis opens it and goes straight to the "dropped" page: "BB vs BTN, check-raise on low boards: two stars in 2028, one in 2029, because the pool started folding more." He says no solver ever told him its own answer had a history.
Grows from: COMPARISON.md's own rule ("when a ship moves a row, update that row's Us cell, its date and its gauge reading in the same commit") applied to answers instead of rows, plus the stamped library files (rake, pool model version, solve date) and the pool model built from real ClubWPT profile cards; this turns the app into a dated publication with editions, not a lookup (ROADMAP A and D: answers he can trust, library breadth; COMPARISON: Library breadth, Accuracy shown to the user)
Borrowed from: Michelin Guide's yearly dated edition, where a restaurant's star history across editions is itself the record people read.
First slice: Freeze today's library and its trust marks as "Edition 2026-12" inside the app, read-only; the first time any answer changes after that, the Spot library shows "changed since Edition 2026-12" with old and new side by side.

## I-393 · The engine's track record
**The Edition Opens On What We Don't Know** (leap)
Pitch: Every yearly edition of the answer book opens with a priced page of the pool habits the engine has no source for, and the next edition shows which ones got measured and which answers moved because of it.
The moment: January, and a Pio owner opens Edition 2027 to its first page: "Unknown 1: do loose ClubWPT players fold the river to a raise? 37 answers in this book ride on it. Unknown 2: ..." Turning to Edition 2028, the same line now reads "Measured. 11 of the 37 answers changed; 26 held." He has never owned a tool that publishes its own ignorance and then shows the receipts a year later.
Grows from: Edition 2026-12 (the frozen read-only library with trust marks), claims.md's "citation needed" and "URL UNVERIFIED" claims, and the trust gate's withheld-claim notes in js/trust-gate.js (ROADMAP D: library answers with a sourced pool model) · COMPARISON "Pool model", "Library breadth"
Borrowed from: I-382 × I-349, CROSS (the dated yearly edition + "citation needed" on the table model)
First slice: In Edition 2026-12, add one page listing each unsourced claim in claims.md with the count of library answers whose best play changes when that habit moves one notch.
