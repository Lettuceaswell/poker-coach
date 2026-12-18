# Branch: Where the answer comes from

# next

## I-343 · Where the answer comes from
**Hands Seen Under Every Answer** (next)
Pitch: Every preflop "vs this table" answer prints how many times the overnight solve actually played that exact spot, the way Lichess prints kilonodes under an eval.
The moment: A GTO Wizard reg sits UTG+1 facing a limp and a raise, opens the reveal, and under the answer reads "played about 4 million times overnight". Two spots later, a four-way limped pot: "played about 900 times: thin, treat as a sketch". He has never seen a solver admit which of its own rows it barely visited.
Grows from: data/preflop-8-pool.vis (visit count per tree node, quantised log2×4, loaded by js/pool-answer.js) and the RARE_VIS = 64 cut, which today only flips one flag ("few hands seen here"); the stamp's quality.decisionNodesReached 193,892 of 247,096 nodes (ROADMAP A: share of preflop answers shown with their visit count) · COMPARISON "Accuracy shown to the user" and "Preflop accuracy"
Borrowed from: Lichess cloud eval: "Depth 42 · 3,120 kN" printed in small type under every evaluation.
First slice: On the preflop reveal at the ClubWPT table, turn the existing vis byte into one rounded line ("played about N times overnight"), shown after he acts.

## I-377 · Where the answer comes from
**Worth A Stop, Worth A Detour** (next)
Pitch: Every leak and spot family carries one of three plain study grades, "worth a stop", "worth a detour", "worth the trip", set by the BB at stake, how often ClubWPT deals it, and how sure the engine is about the answer.
The moment: Priya opens Leaks after a rough week and sees her 4-way turn leak marked only "worth a stop" although it costs 9 BB per 100: the line under it says "the engine is unsure here, so drilling it may teach you something it will change". Her river-call leak, smaller but answered with full trust, says "worth the trip". She drills the river and the app was right to send her there.
Grows from: "Why you're losing" (TOP LEAK … costs you about 127.6 BB per 100 hands) and the trust gate; the grade is BB × frequency discounted by the answer's trust, so an unsure answer can never earn the top grade no matter how big (ROADMAP C: rating climb per study minute; COMPARISON: Leaks priced in BB, top-leak focus)
Borrowed from: Michelin Guide stars: one = worth a stop, two = worth a detour, three = worth a special journey; the guide tells you how far to travel, not just how good it is.
First slice: A small grade chip on each leak card on "Why you're losing", computed from cost per 100 and whether its spots sit behind the trust gate or the "depends on the table" mark.

# stretch

## I-339 · Where the answer comes from
**The Unfinished Book** (stretch)
Pitch: The first screen a solver user can open shows a running count of what the engine knows for his game, settled answers out of all the spots that exist, and tells him straight which rooms are still unsettled.
The moment: A $200-a-month subscriber taps the trophy and sees a page like a ship's ledger: "ClubWPT 8-max flops: 1,180 settled of 1,755. Three-way rivers: settled. Four-way turns: 0 of 600. Not trusted yet." The blank count is what earns his trust. His solver's catalogue has never listed what it lacks.
Grows from: the pool-aware ClubWPT flop library v2, the overnight solve outputs in tools/solve9 (invisible today), and the trust gate's "not trusted here yet" (ROADMAP A: coverage shown to the user, from hidden to one page)
Borrowed from: Return of the Obra Dinn. The book keeps a plain running count of how many of the sixty fates are settled, and the empty count is what keeps you working.
First slice: A static page built from the flop library's index: settled, pencil and missing counts for each spot family, updated each morning from the solve9 output folder.

## I-348 · Where the answer comes from · reached independently by 2 people
**Every Pot Type Graded** (stretch)
Pitch: Every kind of pot in the app wears a public quality grade from Stub to Featured, built only from what the engine has already proved there, with the checklist for the next grade written underneath.
The moment: The reg opens the Library page and scrolls. "BTN vs BB single-raised: Featured: solved overnight on 182 flops, median 0.27% off, survives a wrong table model, claims sourced." "SB vs BB limped: Start: 196 flops thrown out, live phone answer only. Needs: flops under the 1% bar." He has never seen a solver grade itself pot by pot, and he trusts the Featured grade more because the Start grade is there too.
Grows from: per-line stats already in data/club-flop-lib/manifest.json (files per line, exploitPct per file), rejects.json per line, E013 summary.json by_spot_type and by_rung (never_flip, joint_flip_pct), trust-gate.js rules and which claims C1–C8 pass, grade.js provenance kinds (ROADMAP A: pot types with a grade and its checklist) · COMPARISON "Accuracy shown to the user", "Library breadth"
Borrowed from: Wikipedia's article quality scale (Stub, Start, C, B, GA, A, Featured) with the written criteria for each step.
First slice: A build script that writes one grade per library line from the manifest and rejects (Stub/Start/B/Featured only), shown as a list in the Solver section.

## I-349 · Where the answer comes from
**The Table Model Cites Its Sources** (stretch)
Pitch: The "vs this table" answer links to its own sources: each habit of the pool model shows the real number it is matched to, and each one with no source wears "citation needed".
The moment: The reg doubts the exploit answer (call wider vs the maniac) and taps the label. He sees: "Plays 35.6% of hands. Real ClubWPT: 32–40% [source]. In range." "Calls down wide vs a maniac: CLUBWPT B4 + GTO Wizard blog [claim C4, passes]." "Folds to a river raise when passive: folk wisdom, unquantified [citation needed]." He can see exactly which part of the table answer is measured and which is believed.
Grows from: data/pool-check.json (each pool stat with its band, per-seed value, n = 160,000, inBand), tools/score/v8/claims.md (C1–C8 with sources such as "CLUBWPT B6 (folk wisdom, unquantified)" and "URL UNVERIFIED"), research/micro-pool-2026-12-09.md, and the trust gate's withheld-claim notes in js/trust-gate.js (ROADMAP A: pool habits shown with a source or "citation needed") · COMPARISON "Pool model" (lever: source the unsourced rec postflop bands) and "vs this table answer"
Borrowed from: Wikipedia's "citation needed", plus the numbered footnote that takes you to the source.
First slice: A static "Where the table model comes from" sheet generated from pool-check.json and claims.md, reached from the "vs this table" label after he acts.

## I-378 · Where the answer comes from
**The Doubt Has An Address** (stretch)
Pitch: The reveal is laid out as the engine's own reasoning in fixed steps (the board, the betting, who's in the pot, the Balanced answer, the answer for this table), each step with its own "how sure", so he sees exactly which step the doubt lives in.
The moment: Theo, a $200-a-month subscriber in his old life, misses a river and opens the reveal. Steps one, two and four are solid green; step three, "Who bet: calling station, 4 in 10 sure", is amber, and the final answer is amber only because of it. He says: "My solver gave me one number. This told me the maths was fine and the read was the weak link."
Grows from: the "OUR READ: MP (the bettor) calling station 4 in 10 / A guess: play him as the table average" line on the check-up, the Why card built from numbers, and the Balanced vs vs-this-table pair on the reveal (ROADMAP A: no answer shown that the engine doesn't believe; COMPARISON: Accuracy shown to the user)
Borrowed from: Court of Master Sommeliers deductive grid: sight, nose, palate, initial conclusion, final conclusion, written in order so an examiner can point to the step where a wrong call went wrong.
First slice: Re-cut the existing Why card into five fixed rows in that order, each with a sure/lean/unsure dot from data the reveal already has (trust gate, read confidence, accuracy % of pot); no new grades, no new numbers.

# leap

## I-357 · Where the answer comes from
**The Closed Book** (leap)
Pitch: Where overnight solves reach a proven answer for a whole family of ClubWPT spots, the app stamps them "closed" and stops drilling them as unknowns.
The moment: A year in, a "Closed" shelf shows river nodes the PC has solved to exactness against the pool, each with a date, and each simply an answer he either has or doesn't. The $200 reg sees a shelf that never changes for a spot, only grows, and the app says "nothing more to learn about the engine here, only about you."
Grows from: The nightly solve loop, the library coverage gauge and the trust gate's "trusted / not trusted" states (ROADMAP D: depth; COMPARISON row "Postflop accuracy (pre-solved)")
Borrowed from: Syzygy endgame tablebases: positions solved completely, the answer is proven and stays proven; the base only grows by whole piece-count layers.
First slice: Mark library nodes whose solve error is under a tight bar as "closed" in the data, show a count on the Leaks page and skip them from the "engine unsure" lists.
