# PROOF run 4: build the lock, then measure the missing river (planned 2026-12-17; started 2026-12-18, branch `proof/run4`)

## Status (2026-12-26): **E017 done: KEEP** (D28), E020 fixed the flop draw (v185). **E011 done 2026-12-27: FIX** (D10, D20), next build is the exact heads-up turn; then E012 (D9).

## Status (2026-12-18, 10:30): Part A done, **E004 done: FIX** (D7). Next: E005 sizes (D8), E017 the bots' rule (D28), E011; the library re-solve with river betting waits on E005 so it happens once.

## Status (2026-12-19, 02:30, branch `proof/riverlite`): E005 relaunched, E018 frozen and running
- **E005 crashed 2026-12-18 19:55** after 10 of 24 jobs: one child hit Node's default heap (~2 GB) and the scheduler's `unref`'d interval let the event loop drain (exit 13). Fixed (children get `--max-old-space-size=12288`, interval not unref'd) and relaunched 02:17 as `proof-e005` (MemoryMax 12G, budget 10 GB); it skips the 10 done rows. Partial read at 10 rows: IP gains 1.25% of pot with a 3-size flop menu (3 spots, interval [1.20, 1.31]), OOP 0.01%: heading for FIX. Rule only on `complete: true`.
- **The re-solve D7 asks for can't run** (`experiments/resolve-cost/README.md`): full trees on real ranges are 2.6-20 GB per flop and overflow the solver's Int32 offsets. New row **D34** (MEASURE FIRST) and **E018** (frozen in LEDGER before the run): is a lite river (one 66% bet, no raise; `sizes.byBoard`, opt-in) enough? Unit `proof-e018`, 36 jobs (12 lite solves, then 24 full-game locks), `~/.cache/proof-e018`. Relaunch the same way if it dies (`node run.mjs sched ~/.cache/proof-e018 8 5` in `experiments/e018-river-lite`, skips done jobs).
- **Morning:** `systemctl --user is-active proof-e005 proof-e018`; `node run.mjs analyse` in each folder; rule D8 (E005) and D34 (E018) in LEDGER Result/Verdict cells, DECISIONS, README proof table, TODO. If both FIX/PASS: the next library spec = lite river + IP flop 33/66/125 + D4's 0.5% bar, solved on the top-share lines first (about 5 GB a flop on BTN-BB-SRP, so 2-3 at a time: a night covers hundreds of flops, not thousands). `js/postflop/solver.js` changed on this branch (`sizes.byBoard`, opt-in, no answer moves): merge to main only with the wasm parity test and `tools/postflop-test.js`, and don't run `tools/solve9/accept.js` in between.

### E005 (one flop bet size, decides D8): running since 2026-12-18 15:54 as unit `proof-e005`
- Frozen row: LEDGER E005. 24 jobs (12 spots x F = OOP/IP with a 33/66/125% flop menu); baselines are E004's `full` rows. Memory-gated against the shared machine (ComfyUI ~15 GB), so expect overnight.
- Morning: `systemctl --user is-active proof-e005` (never trust a done-file); log `journalctl --user -u proof-e005 --no-pager | tail`. Relaunch if it died: same command (`systemd-run --user --unit=proof-e005 -p MemoryMax=7G -p Nice=19 --working-directory=research/optimal/experiments/e005-sizes node run.mjs sched ~/.cache/proof-e005 8 5`), it skips finished jobs.
- Rule: `node research/optimal/experiments/e005-sizes/run.mjs analyse` -> `summary.decision` (KEEP / FIX / UNCLEAR; check `complete`). Write LEDGER E005 Result/Verdict (never the frozen cell), D8 in DECISIONS, README proof table, TODO. Name spots over 1.5%.
- Then the library re-solve spec (D7 + D4 + D8 together): river betting in (D7 FIX), the 0.5% bar (D4), and the flop menu E005 decides. This session owns it (agreed with the other session 2026-12-18).

### Was (00:51): Part A done, E004 running overnight
- **Part A shipped on branch `proof/run4`** (not on main; the main session folds it in). `input.lockStrategy` in `js/postflop/solver.js`; tests in the LEDGER notes for E004. **Warning for the fold-in:** `solver.js` is a FROZEN/PINNED library file (`tools/solve9/accept.js`, `run.js`). Once it changes on main, the next `node tools/solve9/accept.js` rejects every v2 library file ("solve files changed since the stamped commit") and empties the manifest. That fits D4 and D7 (both re-solve the library under a new spec), but don't run accept.js between the fold-in and the re-solve.
- **E004 is frozen** (LEDGER row E004, committed before the run) and runs as `systemd-run --user --unit=proof-e004 -p MemoryMax=6G -p Nice=19`: 72 jobs (12 spots x dl, full, flop0, flop1, then lock0, lock1), memory-gated against the shared machine. Expected: phase 1 (decides D7) by about 05:30-06:30, phase 2 by about 08:00-09:00 (rough: it shares the machine with ComfyUI and `reprice-v9`).

### Reading E004 in the morning
1. `systemctl --user is-active proof-e004` (`active` = still running; `inactive`/`failed` = finished or died). Log: `journalctl --user -u proof-e004 --no-pager | tail -30` (every start/done/FAILED line). Never trust a done-file.
2. Rows: `research/optimal/experiments/e004-missing-river/results.jsonl`, one per job. Summary any time (also when partial): `node research/optimal/experiments/e004-missing-river/run.mjs analyse` writes `summary.json` next to it and prints `summary.flop.decision` (decides D7) and `summary.lock` (NEXT-RUN's flop+turn lock, reported only).
3. If it died or was stopped: relaunch the same `systemd-run` command (working directory `research/optimal/experiments/e004-missing-river`, `node run.mjs sched ~/.cache/proof-e004 8 4.5`); it skips every job already in `results.jsonl`. The dl lock tables live in `~/.cache/proof-e004/`.
4. Verdict per the frozen row: `decision.verdict` is KEEP / FIX / UNCLEAR. UNCLEAR = solve longer (raise FULL_CAP in run.mjs, delete those rows, re-run), no verdict. Check `decision.complete` is true (all 12 spots, both players) before ruling.
5. Same session: write the Result and Verdict cells of E004 in LEDGER.md (never edit the frozen cell), D7's verdict in DECISIONS.md (FIX: the library is re-solved with river betting or a better leaf under a new spec hash, D4 joins it; KEEP: lift "no solve nights on v2"), README.md section 3 row "Heads-up flop" and the E004 row, TODO.md's PROOF line. Name any spot over 2% (frozen row says so).
6. Control (added during the run, decides nothing; `experiments/e004-missing-river/control.mjs`, unit `proof-e004-ctrl`, row in `control.jsonl`): OOP's flop locked at the FULL solve's own flop strategy on SRP Kh9h4c; IP's gain must be about 0 (inside its interval). If it isn't, the lock or the tree mapping is wrong and E004 can't be ruled on. Put it in the E004 notes. **Result (01:41): IP gains -0.003% of pot, interval [-0.035, 0.078]: passes** (against 1.65% for the depth-limited lock on the same spot), so the lock and the tree mapping are sound.
7. First rows seen before handing off (01:46; 2 of 12 spots, no verdict from them): SRP Kh9h4c, OOP's flop locked to the depth-limited strategy: IP gains 1.65% of pot [1.61, 1.72]; IP locked: OOP gains 0.00% [-0.05, 0.07]. SRP Qs8s3s: 1.58% [1.54, 1.65] and 0.09% [0.04, 0.15]. Full solves stop at 500 passes, 0.026%; the depth-limited solves sit at 0.04-0.06% of their own game. So far it is OOP's (the BB's) depth-limited flop that leaks.
8. Words for Levi: what the app does (flop answers assume nobody bets the river), what's right, what it costs him in % of pot and BB at these pots (SRP pot 5.5 BB, limped pot 2.5 BB).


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
