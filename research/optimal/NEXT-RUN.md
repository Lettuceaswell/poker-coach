# PROOF run 3: the gap hunt (planned 2026-12-17, not started)

For a fresh agent with no memory of runs 1 and 2. Goal, in Levi's words: "looking for more gaps for a more bullet proof app." ROADMAP phase A (Truth). The number it moves: rows in `DECISIONS.md` (gaps found and ruled on) and rungs in the proof table (`README.md` section 3).

## 0. Read first, in this order
1. `CLAUDE.md`, `ROADMAP.md`, `TODO.md` (the "third lane: PROOF" block).
2. `research/optimal/README.md` (what "optimal" can mean, the ladder, the loop), then `ASSUMPTIONS.md`, `DECISIONS.md`, `LEDGER.md`. `SOURCES.md` when you need a citation.
3. `LOG.md` only for the test commands you need.

State when you start: E001 passed (river solver proven against an exact LP). E013 failed its first bar (40 of 114 Ladder spots depend on how lightly the pool calls). D1's marks shipped in v125 by another session; D1's wider robustness check, D3, D4, D5 wording and D6 are decided and unbuilt. Solve nights on the v2 library are frozen until E004 (D7).

## 1. What this run is, and isn't
- **Is:** finding gaps. Two ways: sweeps (read the code against best practice and the real game's rules) and experiments (measure). Every gap ends as a row in `DECISIONS.md` with a verdict, in this session.
- **Isn't:** building fixes. Don't change `js/`, `data/`, `css/` or `sw.js`. Exception: a wording-only truth fix if it is one line and the rule "say the truth at once" calls for it; otherwise leave FIX rows for a build run.
- A sweep that finds nothing is a real result. Record it as a KEEP row with the evidence. Don't invent gaps to fill a table.
- Part A before Part B. If time runs short, finish Part A and E002; say plainly what was skipped.

## 2. Part A: seven sweeps (cheap, broad; about an hour each at most)

For each: read the named code, compare with the stated standard, write what you checked and found into `LEDGER.md` as `S01`–`S07` (same columns; "prediction" = what the app should do), then add `DECISIONS.md` rows.

| # | Sweep | Read | Compare against | The question |
|---|---|---|---|---|
| S01 | **The rules of his real game** | `js/engine.js`, `js/app.js` (rake, stakes, top-ups), `CLUBWPT.md` | ClubWPT Gold's real rules (web search; `CLUBWPT.md` sources) | Rake per stake (the micro cap conflict: 8 BB in code, 20 BB in CLUBWPT A3), no-flop-no-drop, min-raise and re-raise rules, side pots, split pots and odd chips, buy-in range and stack carry-over, straddles or antes. Any rule the engine plays differently changes every answer under it. |
| S02 | **Stale baked answers** | every file in `data/` that holds priced answers (`club-post-items.json`, `postflop-club-drills.json`, `postflop-drills.json`, `checkup-spots.json`, `diag-bank.json`, `ladder.json`, `club-lessons.json`, `data/flopdrills/`), their build tools, `js/postflop/poolbr.js` `MODEL` / `PERSONA_HASH`, `CLUB_MODEL_VERSION`, library spec hash | A baked answer must carry the hash of the model or spec that priced it, and the app must refuse or re-price a mismatch (`SOLVE-SPEC.md` §4–5 already demands this for solves) | Which shipped answers were priced under an older pool model, rake or solver than the app now runs? List file, count, stamped version, current version. |
| S03 | **What reaches his eyes ungated** | `js/trust-gate.js`, `js/decider.js`, `js/answers.js`, `js/grade.js`, where `est` / `provenance` are set and read | README §1: each answer type may claim only its row | Trace every answer path (Balanced live, library, pool river, pool flop/turn, multiway, preflop file, baked drill) to the screen. For each: can it grade him, move the rating, or be shown without its estimate label when it is an estimate? Thin preflop nodes (`.vis` < 64) included. |
| S04 | **The grade itself** (E010 as a read-through first) | `js/grade.js`, `js/rating.js` (read only: another session owns it; message them before any edit), `js/ledger.js`, `tools/rate-spots.js` | EV-loss grading as GTO Wizard's trainer does it; Glicko-2 as specified (glicko.net) | Is a zero-cost mixed play ever marked wrong? Is the BB cost priced against the same opponent the answer assumed? Do Balanced and Table grades ever share a record? Does the Glicko update match the paper (τ, RD floor, rating periods)? |
| S05 | **The pool's decision rule** (X1c) | `js/bots.js` `decide()`, `research/micro-pool-2026-12-09.md`, `research/clubwpt-profiles.md` | Published population data and opponent-modelling practice (web search: micro-stakes pool stats by street — fold to c-bet, WTSD, river bluff rates, bet sizing tells; Poki / Billings weight tables; data-biased response) | The bots decide from equity against *random* hands plus thresholds. Real players react to board texture, bet size, position and the line. Which real, sourced regularities can this rule not produce at all, whatever the numbers? Those are gaps E013 could not see. Also list which postflop numbers have a source and which are fitted to intuition. |
| S06 | **Ranges into the postflop solve** | `js/ranges.js` `preflopRanges`, `js/postflop/offtree.js`, `js/narrow-solved.js`, `js/multiway.js`, `js/prior-action.js` | A postflop solve is exact only for its input ranges (README §1) | Weights under 0.02 dropped; off-tree lines mapped to the nearest line; limp lines; how ranges are narrowed street to street outside the solver. Where does a range reach the solver that no solve produced? |
| S07 | **Small things that are exactly checkable** | `js/cards.js` `evalHand`, `js/postflop/eval7.js`, `data/eq169.bin`, `js/chances.js`, `js/concepts.js` `M.*`, outs rules | Independent recomputation | Run them: evaluator against the oracle's `rank7` on 200,000 random 7-card hands; `eq169` against exact enumeration for 50 class pairs (it was built from 3,000 samples: how big is the error, and does it matter preflop?); outs ×2/×4 against exact odds for 1–20 outs; each `M.*` formula against a closed form. This doubles as E009 step 1. |

## 3. Part B: experiments (freeze the ledger row and commit it *before* running)

In this order. Each is described in `README.md` section 5.

1. **E002: turn and depth-limited flop against the oracle.** Extend `experiments/e001-lp-oracle/` (copy to `e002-…`): add chance nodes to `export.mjs` (the path takes dealt cards; `nodeInfo(path).cards` lists them) and to `oracle.py`. The independent best response is the main check and scales; use the LP only at ≤ 40 combos a side on the turn. Include boards with two and three of a suit and ranges that are *not* suit-symmetric, to stress the isomorphism. For the flop: the oracle must build the same shortened game (no river betting) and say so. Pass bar: exploitability agrees to 1e-6% of pot; LP value inside the solver's exploitability.
2. **E004: what the missing river costs (decides D7).** Small ranges (about 60–100 combos a side) so `depthLimited: false` fits in memory. Solve the flop depth-limited as the library does; lock that flop-and-turn strategy; in the full tree let each player best-respond with river betting open (the opponent's river play = a full-depth solve's, or re-solved per river from the locked ranges: state which). Report each player's gain in % of pot, on at least 12 flops across textures and two lines (BTN-BB single-raised, one limp line). Bar is already in D7: ≤ 0.5% KEEP, over it FIX. Memory: the machine has 31 GB shared with other agents; check `estimateSolve` first and cap each job (`systemd-run --user -p MemoryMax=6G`).
3. **E005: bet sizes (decides D8)**, on the same spots as E004 so the two costs can be added.
4. **E011: flop/turn table answers against brute force (decides D10)**, if time remains.

Not this run: E006 (preflop; D6 is already FIX, the build run does it), E008, E012, E014 (needs Levi's screenshots).

## 4. How to end
1. Every sweep and experiment has a ledger row with a verdict.
2. Every gap has a `DECISIONS.md` row: best practice with its source, what the app does with file and line, verdict, the decision. Re-rank the build order by cost to Levi's answers at a loose table.
3. Update the proof table and `ASSUMPTIONS.md` statuses. Update the PROOF block in `TODO.md`.
4. Report to Levi in plain words: gaps found, verdicts, the top three by what they cost him, and anything you could not check.

## 5. Things runs 1 and 2 learned the hard way
- **Python:** the oracle needs SciPy, which isn't in the repo. `python3 -m venv ~/.cache/proof-venv && ~/.cache/proof-venv/bin/pip install scipy`.
- **LP size:** 300 combos a side with deep stacks ran over five minutes in HiGHS. Keep LPs at 120 combos or fewer; the best-response check has no such limit.
- **`brAnswer` slows after the first model in one process** (42 s, then about 250 s per 114 spots). Run one model per process.
- **Never `pkill -f` or `pgrep -f` a pattern that appears in your own command** (it killed the shell twice). Kill by pid.
- **Another session ships to `main`.** `git pull --rebase --autostash` before every commit, commit named paths only (`git commit -- <paths>`), never `git add -A`. Its lanes: `js/rating.js`, the Home/Face files, anything it has uncommitted (check `git status` first; `ROADMAP.md` was dirty in run 1).
- **The oracle takes the tree's shape from the solver.** A wrong bet-size rule in the tree builder is invisible to E001/E002; S01 (min-raise rules) is the check for that.
- **Machine:** 16 cores, 31 GB RAM (often 28 used), RTX 3060 12 GB. Long jobs in `systemd-run --user`, Nice 19, wait with `systemctl --user is-active`.
- **Words:** Levi is new to solvers. Every finding is written so he can follow it: what the app does, what's right, what it costs him.
