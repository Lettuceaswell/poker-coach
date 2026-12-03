# Gauge v7 (run 7: ClubWPT 8-max table)

Scores a tree out of 100 in six categories by running it: node sims of the product's own engine/bots/answer modules, and Playwright on the served app. Never greps source for labels. Features that are absent score 0 with a reason; nothing crashes the run. Interface probed: `HOOKS.md` (frozen with this gauge).

## Usage
```
taskset -c 2-7,14-15 node tools/score/v7/app-score-v7.js --root <dir> --json <out.json> [--only table|pool|coverage|exploit|learning|clarity]
     [--vetoes --main-root <main snapshot>] [--veto-only tests,v2-reach,v2-drop,v4-drop,v6-drop] [--force-veto <name>] [--list-tests]
```
- Serves `<root>` on an ephemeral port (tools/score/v2/lib.js `startServer`; never 8765/8774/8776). Service workers blocked in every context. Chromium `/usr/bin/chromium` via playwright-core.
- Sizes: phone 430x932 dsf3 isMobile, phone 390x844 dsf1 isMobile (both with `env(safe-area-inset-top/bottom)` rewritten to 47/34 px in served CSS), desktop 1366x768.
- A main snapshot needs absolute symlinks for `node_modules` and `data/*.bin`.
- JSON: sha, dirty, load1Start/End, taskset affinity, wallSeconds, checks[{id, category, points, max, reason, raw}], vetoes[], rawTotal, total (capped at 40 on any veto), categories, notes. `--demo-raw N` (cap demonstration only) replaces rawTotal and records `demoRaw`.
- Full run without `--vetoes` ~3-6 min (browser parts ~90 s on main). In-page vetoes (network, green, clipping) always run; external vetoes only with `--vetoes` (hours: runs every LOG.md test and the v2/v4/v6 pairs).

## Sub-checks
Table 20 (`cats/table.js`, ours)
| id | pts | method / seeds |
|---|---|---|
| table.sim8, table.sim7 | 4 each | Node, in-process: `new Game({sb:5,bb:10,rake:{pct:.05,capBB:8}})`, bots from js/bots.js (pool `clubwpt` if CLUB_PERSONAS/CLUB_WEIGHTS exist, else default personas), 2000 hands, seeds 20261203 (8 seats) / 20261204 (7). 1.5 for 2000 hands completed (pro rata), 1 no hang (600 steps/hand), 1 chips+rake conserved every hand (stacks after + `result.rake` = before; short stacks topped up between hands), 0.5 rake > 0, never on a no-flop hand, never over min(5% of pot, 8 BB). Wall limit 420 s. |
| table.positions-engine | 1.5 | `Game.positions()` for every button seat, n = 7 and 8, equals the HOOKS name order from the button. 0.75 each. |
| table.positions-labels | 1.5 | Browser: select ClubWPT in Settings DOM, 8 and 7 seats, set of visible `.pos` + `#heroPos` labels at the first hero turn equals the expected set. |
| table.overlap | 6 | 1 point per (8 or 7 seats) x (430x932, 390x844, 1366x768): at 3 hero turns, seat labels/hero box inside the viewport minus safe area, no label-label / label-board / label-actions overlap, frozen v2 `CHIPS` check clean (function text read from tools/score/v2/legibility.js). Seeds 777+n. |
| table.first-decision | 3 | 8 seats at 430x932: requests matching `/data/preflop-8*` held 5 s by route interception; time from `#modeCash` click to a visible hero turn: <= 3 s = 3, <= 5 s = 1. |

Pool 15, Coverage 20, Exploit 20: `cats/pool.js`, `coverage.js`, `exploit.js` (w-gauge-sim), merged from `SCORE-sim.md`:
| category | points | module | what |
|---|---|---|---|
| Pool | 15 | cats/pool.js | 6 stats x 2 pts (fraction of the frozen seeds in band with enough sample) + mix check 3 |
| Coverage | 20 | cats/coverage.js | preflop exact share x 10 + postflop solved/locked share x 10 over seeded 8-seat hero decisions; thin nodes are estimates and score 0 |
| Exploit | 20 | cats/exploit.js | vs pool: 12 x clamp(CI lower bound of table-answer minus Balanced / 5 BB/100); robustness vs regs: 8 pts at >= -3 BB/100, linear to 0 at -6 |
Constants `pool-config.js`, targets `POOL.md`. Runner calls them `run(root, {env})`; categories are relabelled lower-case.

Learning 15 (`cats/learning.js`, 3 each; one phone 390x844 session, seed 31337; scripted calling-station policy with 20% folds)
| id | method |
|---|---|
| learning.records | 6-max baseline (6 hands), then ClubWPT via Settings DOM, 18 hands. Scores the ClubWPT decisions in `poker-coach-history-v1`: 1.5 x share with hand+decision `mode:'clubwpt'`, 1.5 x share with `pool:{grade,pick}`. |
| learning.leaks-tagged | 1.5 if ClubWPT leaks are tagged (`mode`, `clubwpt:` key prefix, or `pc-club-v1`), 1.5 if the chances store is tagged. |
| learning.top-leak-share | ClubWPT top leak (highest cost tagged leak); first 10 items of Drills and of Today; 1.5 each at >= 50% items with `data-leak` = top key (pro rata below). |
| learning.read-table | 1 `[data-read-table]` present, 1 submit leaves >= 1 entry in `pc-reads-v1`, 1 Progress `[data-progress-reads]` data-n >= 1. |
| learning.sixmax-unchanged | 2: stores (history, chances, leakstate, sched, ladder, concepts, progress) byte-identical before/after after ClubWPT-tagged entries are filtered; 1: Progress panel text identical. |

Clarity 10 (`cats/clarity.js`; ClubWPT, coach on)
| id | pts | method |
|---|---|---|
| clarity.labels | 4 | Screens reached: coach status line (hero turns), coach panel, review step, drill reveal (phone), desk pane (desktop). Share of reached screens with `[data-answer=table]` ("vs this table") and `[data-answer=balanced]` ("Balanced"), scaled by distinct screen kinds reached / 3. |
| clarity.why-diff | 3 | `[data-why-diff]` text has no jargon (list in HOOKS.md) and `data-dir` equals the direction the gauge derives from the two mixes (10-point rule). |
| clarity.green | 3 | By computed colour: table pick green, nothing green inside the Balanced block, Balanced pick near-white. |

## Vetoes (any one caps total at 40 and is named in `vetoes[]`)
| name | oracle |
|---|---|
| tests | `--vetoes`: every row of the LOG.md "How to check things" table whose command is `node tools/...` runs (parsed live from the root's LOG.md; gauges, solve, pack, calib/run|apply, flopdrills build skipped; defaults sim 300, mapcheck 6 300, postflop-test --quick, threeway-test --quick) under `taskset -c 2-7,14-15`, exit must be 0. A failure is re-run on `--main-root`; failing there too = environmental (recorded, not a veto). shoot retried once. |
| v2-reach | v2 REACH category == 15 (candidate run) |
| v2-drop | no v2 category below main by more than its band: accuracy 3.10, speed 4.56, learning 2.24, legibility/coaching/reach 0.50 (tools/score/v2/SCORE.md). Incomplete pair = veto. |
| v4-drop | v4 total not below main by more than 0.5 (`taskset -c 6-7`) |
| v6-drop | v6 total not below main by more than 1.0, default settings |
| green | v6 `checkGreen` + tools/score/fixtures/green-exempt.json on every screen visited (6-max hero turn, every ClubWPT answer screen); plus ClubWPT rule: any green inside `[data-answer=balanced]` |
| network | every context has the v6 guard: any request whose origin differs from the served origin during the ClubWPT and 6-max sessions (also table/learning/clarity pages) is aborted and recorded |
| clipping | new-hook elements (`[data-answer]`, `[data-why-diff]`, `[data-estimate]`, `[data-read-table]`, `[data-rung-id^=club-]`, `#modeClubWarmup`) visible on a ClubWPT screen cut by an overflow ancestor, outside the viewport, or inside the 47/34 safe area |
| pool-targets | exploit category scored > 0 while pool category < 60% of its max |
`--force-veto <name>` adds that veto; `--demo-raw 73.5 --force-veto green` shows `total 40 (raw 73.5, CAPPED ...)`.

## Known weaknesses
- Learning/clarity depend on DOM hooks and store shapes that only exist once features land (guesses are documented in HOOKS.md "Additions"); first runs against real features may need hook fixes before the freeze.
- Drill/Today item reading uses generic selectors (`.drill-acts button`, `.drill-next-bar button`); Today's step flow is not fully driven.
- `pool-targets` is a points-fraction proxy (60%), not the per-stat band test.
- Timing is wall clock on a shared machine: first-decision and sims move with load (see load1 in the JSON); the 3 s test has a 5 s hold so margin is real.
- v6/v2 are not rerun when `--veto-only` excludes them; v4/v6 pair comparisons share noise with main.

## Band rule
Per category: max(2 x spread over repeat runs, 0.25) for deterministic checks (sims, vetoes), 0.5 for timed ones (table.first-decision, learning browser parts). Total: max(2 x spread, 1.0).

## Base table
(left for w-gauge-freeze)
