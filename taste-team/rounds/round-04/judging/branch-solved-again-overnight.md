# Branch: Solved again overnight

# next

## I-344 · Solved again overnight
**Thrown Out Overnight** (next)
Pitch: When he plays a flop the PC solved and then rejected, the app says so: "solved this one last night, threw it out, 1.86% off, over our 1% bar".
The moment: Levi checks back in the BB on 6-4-2 after a button limp, and the reveal falls back to the live phone solve as usual, but one quiet line sits under it: "The PC solved this flop on Dec 14 and refused it: not settled enough to sell you." A $200 subscriber reads that twice; his library has never shown him a failed solve.
Grows from: tools/solve9/rejects.json (per file: "why", e.g. "exploitability 1.8567% > bar 1%", plus the nut-fold sanity rejects) and the manifest's own count, accepted 11,976 / rejected 1,014; today these sit untracked and the app never sees them (ROADMAP A: rejected files a player can see, of 1,014) · COMPARISON "Accuracy shown to the user" and "Postflop accuracy (pre-solved)"
Borrowed from: Wikipedia's "citation needed": the claim is still printed, but it wears a mark that it failed the bar.
First slice: Ship a tiny rejects index (line, flop, reason, percent) next to manifest.json, and on a flop-lib miss that matches a rejected file, show the one line after he acts.

## I-359 · Solved again overnight
**Line Movement** (next)
Pitch: Every library answer shows how it moved as the overnight solves deepened, so a reg sees which answers have settled and which are still drifting.
The moment: A reg opens a flop spot he argues about with his own solver. Under the answer a thin strip reads "Check 61% (first solve) -> 48% (deeper) -> 47% (rake added)" with a flat tail. He thinks: this one has closed. Next spot the strip is still jumping, and the line says "still moving, treat as a lean".
Grows from: ClubWPT flop library v1 and v2 stamped solves (tools/solve9, SOLVE-SPEC.md stamps) and the trust gate "not trusted here yet" (ROADMAP A: share of answers marked settled; COMPARISON row "Accuracy shown to the user")
Borrowed from: Pinnacle opening vs closing line: the move between the two is the information; a line that stopped moving is the sharp one.
First slice: For the flops that exist in both v1 and v2, store both frequency vectors and show a one-line strip with the gap in percentage points on the reveal.

## I-396 · Solved again overnight
**Checked Twice, On The Ticket** (next)
Pitch: Each night BigOma re-solves one in twenty library answers from scratch, and the Answer Ticket says "checked twice: matched" or "not checked yet" for the answer he just played.
The moment: A reg taps the answer line after a flop call and reads, under the solve date and rake, "Checked twice on BigOma, Dec 16: same file." On the next spot it reads "Not checked yet (1 in 20 are each night)." He has never been told which of his solver's answers anyone ever looked at twice.
Grows from: the Answer Ticket (pool model version, solve date, rake used), tools/solve9/accept.js re-checking stamps and row sums, and the manifest's per-file sha256 (ROADMAP A: library answers re-checked by a second solve) · COMPARISON "Accuracy shown to the user"
Borrowed from: I-346, SHRINK (from volunteers' machines to one PC re-solving its own work, keeping the soul: every answer names who checked it)
First slice: A nightly job re-solves a random 1 in 20 accepted files, compares sha256 with the manifest, writes "checked" or "mismatch" into the manifest, and the Answer Ticket shows that one line.

# stretch

## I-347 · Solved again overnight · reached independently by 2 people
**Five Seeds, One Verdict** (stretch)
Pitch: Every baked drill and Ladder spot is priced by five independent table-model runs, and the reveal says whether they agreed or split.
The moment: The reg answers a turn call in a Ladder drill. The reveal says "5 of 5 runs say call, worth +7.8 to +8.8 BB". On the next drill: "3 of 5 say call, 2 say fold: the engine can't separate these yet". He has paid for years for answers that never told him when two runs of the same solver disagree.
Grows from: tools/multiseed-price.js (SEEDS_K = 5, seed-spread interval; it found drill 70 at +4.09 on one seed and +7.8 to +8.8 on three others, each wearing a false ±0.7 "95%"), poolbr's per-option lo/hi, and the preflop pool stamp's six seeds 201–206 with tools/merge-seeds-deviation.js (ROADMAP A: baked spots carrying a seed-agreement count) · COMPARISON "Accuracy shown to the user", "Proof the exploit wins"
Borrowed from: own
First slice: Run multiseed-price over the baked ClubWPT postflop drills one night, store picks-per-seed in the drill data, and show "N of 5 agree" on the reveal.

## I-380 · Solved again overnight
**Inspected Unannounced, Then Starred** (stretch)
Pitch: Overnight, the PC quietly re-solves library answers it already stamped, with a different seed, tree and pool draw and without seeing the old answer, and a spot only earns a trust star after it has been checked twice and agreed with itself; stars can be lost.
The moment: Sam the reg sees a flop answer he drilled last month wearing a small grey star outline and the line "re-inspected 3 times, agreed twice: 1 star". A week later the same spot shows "lost its star last night: a new check at a tighter pool flipped the bet to a check". He says it was the first time a tool told him an answer was being watched, not just printed.
Grows from: the ClubWPT flop library v2 (3,915 stamped flops over 60 lines, median 0.28% of pot) and the overnight PC solve queue in tools/solve9; re-inspection runs on spare nights after the main solve (ROADMAP A and D: accepted files, answers he can trust; COMPARISON: Postflop accuracy (pre-solved), Accuracy shown to the user)
Borrowed from: Michelin inspectors: anonymous, pay their own bill, return more than once before awarding a star, and a star can be withdrawn the next year.
First slice: One night re-solves 50 already-stamped flops blind; the morning writes a plain list "agreed / disagreed" with the BB gap, and the agreed ones get a star outline in the Spot library.

# leap

## I-401 · Solved again overnight
**Why This Answer Moved** (leap)
Pitch: Every answer keeps its own history of solves, and when it changes the app names the cause: the solver changed, the table model changed, the rake changed, or the solve went deeper.
The moment: Levi drilled "fold to the turn barrel" in March. In May the same spot reads call, and under it: "Changed May 3. Cause: the table model now has the loose regulars bluffing more on turns. Your March answers were right for the table we knew then." He doesn't feel lied to; he feels he is watching the engine learn, and his March grades stand as they were.
Grows from: stamp.inputs in every library file (18 file hashes: js/postflop/solver.js, js/bots.js, data/preflop-8-pool.bin.gz, tools/pool-lock.js, SOLVE-SPEC.md ...) plus stamp.rake and stamp.commit; accept.js already forces a re-solve into a new spec8 dir when a FROZEN input changes, and two such dirs (3053ff41, c314e0b2) already sit side by side (ROADMAP A: answers carrying a named cause for every change) · COMPARISON "Accuracy shown to the user"
Borrowed from: git blame: every line shows the commit that last changed it, who made it and why.
First slice: For the ~430 (line, flop) pairs in both 3053ff41 and c314e0b2, diff stamp.inputs and stamp.rake into a one-line cause per pair ("rake added; solver changed") in a side file, and show it under the answer when the top action differs between the two.

## I-402 · Solved again overnight
**Played Out To The River** (leap)
Pitch: On spare nights the PC re-solves stamped flops again without the shortcut that estimates the turn and river, and each answer that holds when everything is played out earns a permanent mark; over a season the library turns from estimates into proof.
The moment: A GTO Wizard subscriber opens a library flop and sees "Played out to the river Dec 20: held". The next flop says "Estimated; not played out yet". On Home a single line reads "1,204 of 3,915 answers played out; 1,171 held, 33 changed", and he realises he is watching a library being checked in public, one night at a time.
Grows from: depthLimited: true on every v2 stamp (and in js/narrow-solved.js and js/grade.js's depthLimited flag), js/postflop/worker.js's cost model (depth-limited x5), mean 72 s per flop on 14 cores that idle after the 06:00 deadline in tools/solve9/STATUS.md (ROADMAP D: answers played out to the river, of 3,915) · COMPARISON "Postflop accuracy (pre-solved)"
Borrowed from: chess endgame tablebases (Thompson, Nalimov, Syzygy): position by position, an engine's estimate was replaced by a proven result, and the GUI shows "TB win" instead of a score.
First slice: One night re-solves 30 stamped BTN-BB-SRP flops full depth; compare the top action at each stored node; write held/changed per flop and show "Played out: held" on those 30 only.
