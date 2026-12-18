# Branch: Check it yourself

# next

## I-367 · Check it yourself
**A Setup Sheet For Your Solver** (next)
Pitch: Every library answer gets a "check it yourself" sheet: the exact board, pot, stacks, rake, bet sizes and ranges, plus our numbers, laid out so a reg can rebuild it in his own solver in five minutes.
The moment: A reg at his desk opens a flop answer in the app, taps "Check it", and sees a plain sheet: 100 BB, 5% rake capped at 6 BB, bet sizes 33/75/all-in, both ranges as pasteable text, and "we say bet 33% 61% of the time, 0.28% of the pot exploitable". He rebuilds it in his own solver while the coffee is hot, and either gets the same frequencies or knows exactly which line to argue with.
Grows from: the ClubWPT flop library v2 stamped overnight solves (the rake/size stamp in SOLVE-SPEC.md) and the answer card on the coach reveal (ROADMAP A: share of library answers whose setup can be rebuilt from the sheet; COMPARISON row "Postflop accuracy (pre-solved)")
Borrowed from: Two Plus Two solver threads: a claim is only taken seriously once the poster gives the exact setup so someone else can rerun it.
First slice: One "Check it" button on the flop reveal that opens a text sheet built from the fields already stamped in the library file; no new solve.

# stretch

## I-370 · Check it yourself
**Bought And Tested** (stretch)
Pitch: Overnight the PC runs a sample of library spots through a second, open-source solver the app did not write, and the app prints how often the two agree and shows the spots where they don't.
The moment: A reg opens the "Tested" page and reads: "400 flops re-solved by a different engine: 94% within 1% of pot, 6% not, here are the 24". He taps one of the 24 and sees both answers side by side, and thinks "okay, they showed me where they're wrong."
Grows from: the overnight solve harness in tools/solve9 and the library's per-spot exploitability stamp (ROADMAP A: share of sampled library spots that an outside engine reproduces; COMPARISON rows "Postflop accuracy (pre-solved)" and "Accuracy shown to the user")
Borrowed from: Consumer Reports buys the product at retail and tests it in its own lab, never on the maker's word.
First slice: Pick one free open-source solver, run 50 library flops through it, and write one page with the agreement rate and the disagreements.

# leap

## I-346 · Check it yourself
**Lend The Night Shift Your PC** (leap)
Pitch: A reg who owns a desktop lends it to the library overnight, his machine solves ClubWPT flops, and every answer it adds names the machine that solved it and the second machine that checked it.
The moment: A Pio owner leaves his PC running one Friday night. Saturday morning the app says "your PC added 212 flops to the ClubWPT book; 209 passed the check, 3 were thrown out", and later at the practice table an answer reads "solved by a reader's PC, confirmed on BigOma". He stops being a customer of the library and becomes one of the people who build it, and the library grows faster than one PC ever could.
Grows from: the library's checking chain, already built: tools/solve9/run.js writes deterministic files whose stamp pins every input's sha256 plus host and runner ("host": "BigOma", "runner": 8), tools/solve9/accept.js re-checks stamps, range rebuild, row sums and the nut-fold sanity, and the manifest stores each file's sha256; tools/solve9/plan.json already hands out (line, flop) jobs that runners skip when they are on disk; STATUS.md's measured ceiling (3.54% exact-hit share, 1,755 canonical flops per line, a full library ~710 MB) is a compute problem (ROADMAP D: library files accepted per week) · COMPARISON "Library breadth" (Far behind) and "Cost" ($0 with your own compute)
Borrowed from: Lichess fishnet: volunteers' machines run the analysis, the server hands out jobs and checks what comes back, and the analysis credits nobody's wallet.
First slice: Two of Levi's own machines (BigOma and the Pi or a laptop) run the same plan.json slice; accept.js takes files from the second machine only when a re-solve of a random 1 in 20 on BigOma matches its sha256.

## I-350 · Check it yourself
**Run It Yourself** (leap)
Pitch: Any library answer can be re-solved by the reg on his own PC with one command, and it comes out byte-for-byte identical, so he never has to take the answer on trust.
The moment: A doubting Pio owner reads "BTN vs BB limped, 5-2-2: check 54%". He copies a line off the answer, runs it on his own desktop overnight, and in the morning his file's fingerprint matches the app's. Now he believes every other answer too, and he tells his study group.
Grows from: every library stamp already says seed "deterministic (no RNG; fixed leaf-sample rotation)", pins the sha256 of every input (SOLVE-SPEC.md, solver.js, kernels.wasm, preflop-8.bin.gz...), the commit, backend and host; the manifest holds each file's sha256; tools/solve9/run.js and accept.js already re-check stamps against HEAD (ROADMAP A: answers anyone can reproduce) · COMPARISON "Accuracy shown to the user" and "Cost" ($0 with your own compute)
Borrowed from: Lichess's open analysis: the engine and its settings are public, so anyone can re-run a cloud eval and get the same number.
First slice: One documented command that re-solves a single (line, flop) with tools/solve9/run.js, and a proof that a second machine gives the same sha256 on 10 library files.

## I-365 · Check it yourself · reached independently by 2 people
**Open Library** (leap)
Pitch: The stamped ClubWPT library ships as plain files with its solve logs, so any reg can audit it or load it in his own tools.
The moment: A reg downloads one flop file and opens the log: rake, tree, iterations, % of pot, date, the pool model hash. He cross-checks one line against Pio, finds it within 0.4% of pot, and posts it in a forum. A hundred regs arrive from that post, each wanting the hands the library doesn't cover yet.
Grows from: library v2 files, SOLVE-SPEC.md stamping rules and the Library screen (ROADMAP D: spots covered; COMPARISON rows "Library breadth", "Cost")
Borrowed from: Pinnacle's openness about its lines being bet into; open data sets in chess (Lichess publishes every game).
First slice: One zip of 20 flops with a plain readme and the stamp fields; no accounts, nothing paid.
