# Solve audit, 2026-12-09 (ClubWPT files first)

Question: were the shipped preflop solves "poisoned" (built from wrong or mixed inputs), and what has to be true before the big ClubWPT solve program starts.

## Checks run

| # | Check | Result |
|---|---|---|
| 1 | Re-merge `../poker-solve8/out/preflop-8-s1..s4` with today's `tools/merge-seeds.js`, compare to the decoded shipped `data/preflop-8.{bin,vis}.gz` | **MATCH** byte for byte (bin e85f38d2…, vis 944b75cd…) |
| 2 | Same for 7-max (s1, s2) | **MATCH** (bin 932def50…, vis a311306e…) |
| 3 | Equity table used by the 8/7-max solves vs main `data/eq169.bin` | identical (ab31fab4…) |
| 4 | Solver code used (`../poker-solve8/tools/solve.js`, a plain copy, not a git checkout) vs main `tools/solve.js` | identical **except the rake line**: the copy reads `SOLVE_RAKE` / `SOLVE_RAKE_CAP` from the environment; main hard-codes 5% cap 4 BB |
| 5 | Pool ("vs this table") preflop file: persona hash in its log vs today's bots (`tools/pool-lock.js`) | **MATCH** (56d2a2e0a1e0d8a6). Postflop bot tuning since then did not touch the preflop personas |
| 6 | Sanity in the seed logs (RFI by seat, BB defence, AA never folds) | sane: UTG 10.2%, UTG1 11.8%, MP 14.5%, HJ 19.1%, CO 26.3%, BTN 45.9%, SB 7.1% + 54% limp, BB defends 61% vs BTN, AA fold 0% |
| 7 | `node tools/mapcheck.js 8 3000` (default bots, not the ClubWPT pool bots) | exact 65.3%, approx 32.0%, off 2.8%; top cause "limper" (919 of 3020) |

## Verdict

**Not poisoned, as far as can be checked.** The shipped files come from the recorded seeds, with the same code and equity table as main.

**But two things can't be proven, and three are real limits:**

1. **Rake is unrecorded.** The 8/7-max seed logs don't say which rake they used. Notes (LOG.md, CLAUDE.md, run-8 transcript) say 5% cap 8 BB, but the launch command isn't kept anywhere. If the units ran without the env vars, the files are 5% cap 4 BB. Either way, neither matches ClubWPT's real caps at micro stakes (CLUBWPT.md A3: 20 BB cap at 0.01/0.02, 6 BB at 0.05/0.10). **Fix: re-solve under a stamped spec. Don't try to recover the old setting.**
2. **The 6-max files (2026-11-27) record players, nodes, minutes and seed only.** Their rake comes from hard-coded main (5% cap 4 BB), which is consistent, but code version isn't stamped. Lower priority now that ClubWPT is the focus.
3. **Limps are mostly off the Balanced 8-max tree.** Only the SB can limp. About a third of hero decisions against the *default* bots are "approx" because someone limped. The ClubWPT pool limps more (band 12–25%), so the share there is likely higher. The pool file has a one-limper extension; the Balanced 8-max file does not.
4. **Thin coverage.** 70,589 of 72,036 decision nodes in the merged 8-max file have few visits (vis < 64) and are estimates. That's mostly deep, rare lines, and the app labels estimates. But it means 8-max needs a longer solve or a smaller, smarter tree.
5. **Postflop inside the preflop solve is a guess.** `tools/solve.js` scores every flop as equity × a flat realization factor (IP 1.14 / OOP 0.83 heads-up, a linear ramp multiway). One cold-caller per raise level (`MAX_COLD_CALLS = 1`) and one size per raise level. The calibration that would replace the flat factors with real postflop solves was refused every round (needs a redesign).

## What must be in place before the big run (status)

| Prerequisite | Status |
|---|---|
| Frozen spec file (stake, rake, cap, stacks, seats, tree sizes) in git, hashed | to write, after Levi names his stake (cap depends on it) |
| Stamp in every output: spec hash, solver git commit, input hashes (eq169, base file), seed, iterations, quality numbers | missing in solve.js logs; solve-pool.js already logs base sha + persona hash + rake (the pattern to copy) |
| Solves run from a git commit, never a loose copy | `poker-solve8` was a plain copy; next solves run from a worktree at a recorded commit |
| Independent accept check before a file ships | partial: rules/mapcheck/poolsolve tests exist; add a best-response quality number per file and published-chart comparison |
| Write-once versioned output + manifest the app reads; rollback = repoint | missing (app reads `data/preflop-N.*` directly) |
| Pilot before full program | planned |
