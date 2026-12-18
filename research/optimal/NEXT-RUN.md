# PROOF run 4: build the lock, then measure the missing river (planned 2026-12-17, not started)

For a fresh agent with no memory of runs 1–3. ROADMAP phase A (Truth). Numbers it moves: the proof table (`README.md` §3) and the MEASURE FIRST rows in `DECISIONS.md` (D7, D8, D28 first).

**Before this run:** the top unbuilt FIX rows go first (`DECISIONS.md`, "Build order after run 3"): a build session ships D18, D25, D19 and the wording batch. A FIX outranks this run.

## 0. Read first
1. `CLAUDE.md`, `ROADMAP.md`, `TODO.md` (the PROOF block).
2. `research/optimal/README.md`, `ASSUMPTIONS.md`, `DECISIONS.md` (all of it: run 3 added D12–D32), `LEDGER.md` (E002, E002b, S01–S07).
3. Run 3's plan is kept in git history (`git log -- research/optimal/NEXT-RUN.md`).

State at the start: E001 and E002 passed: river, turn and the depth-limited flop each match an independent oracle to about 1e-14, raked and unraked, with and without the suit shortcut; turn values match an exact LP (E002b). So the solver solves the game it's given. What's unproven is whether it's given the right game: the missing river (A5), one bet size (A6), ranges (A7), the pool's rule (X1c).

## 1. Part A: the per-combo node lock (a build step this run is allowed)
E004 can't run today. The solver's lock (`input.locks`, `js/postflop/solver.js:278`) is one fixed mix per street for every hand. E004 needs a strategy locked per hand at every flop and turn node, inside a full tree (`depthLimited: false`).
- Add `input.lockStrategy = { [pathKey]: Float32Array(combos × actions) }` to `solver.js`: a locked node keeps that strategy (as `node.lock` does today, but per combo), and its regrets aren't updated. Path keys are the `walk()` paths (action indices and dealt cards), mapped through the suit permutation like `strategyAt`.
- Test it the run-1 way, before using it: (1) lock a solved river's full strategy and re-solve: values unchanged to 1e-12; (2) lock one player on a small turn; the other player's best response from the solver equals the E002 oracle's best response against the same locked strategy (extend `experiments/e002-turn-flop/oracle.py`: it already takes any strategy from the dump).
- Ship it as a solver change: wasm parity test, `tools/postflop-test.js`, CACHE bump (the change is opt-in, so answers don't move).

## 2. Part B: experiments (freeze each ledger row and commit before running)
1. **E004, what the missing river costs (decides D7).** Small ranges (60–100 combos) so `depthLimited: false` fits; check `estimateSolve` and cap each job (`systemd-run --user -p MemoryMax=6G -p Nice=19`). Solve the flop depth-limited as the library does; lock its flop and turn strategy into the full tree with the new lock; let the other player best-respond with river betting open, the locked player's river play solved inside the full tree (state it). Each player's gain in % of pot, at least 12 flops across textures, two lines (BTN-BB single-raised, one limp line). Bar (D7): ≤ 0.5% KEEP, over FIX.
2. **E005, bet sizes (decides D8)**, same spots: one player gets 33/66/125% and the other stays locked at 66%.
3. **E017, the pool's rule (decides D28).** One range-aware rule variant (`research/bot-plans-2026-12-15.md` §2: weight tables by line, multiway bluff shrink), 114 Ladder spots re-priced, run the E013 way (`experiments/e013-model-risk/run.mjs`, one model per process). Bar in D28.
4. **E011 (decides D10 and D20)** if time remains.

## 3. Lessons from run 3
- **Bars are stated as theorems say them.** E001 and E002 wrote "solver EV within its own exploitability of the LP value"; the theorem bound is NashConv, twice the reported figure. E002b re-froze it correctly. Check every bar's maths before freezing.
- **LP size:** a 16-combo turn with a 30 BB stack (4,497 nodes) ran over 40 minutes in HiGHS under load 18. Keep turn LPs at stack 15 and under 20 combos; the best-response check has no such limit.
- **Load:** the machine sat at load 17–23 most of the night (ComfyUI holds 13 GB). Long jobs in `systemd-run --user`, Nice 19, MemoryMax; wait with `systemctl --user is-active`.
- Python: `~/.cache/proof-venv` exists now (SciPy 1.18).
- Another session ships to `main`: `git pull --rebase --autostash`, commit named paths only. `js/rating.js` and `tools/rate-spots.js` are its lane (D23 needs a message first).
- Words: Levi is new to solvers; every finding says what the app does, what's right and what it costs him.
