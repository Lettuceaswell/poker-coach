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

Base = origin/main dd84551 (detached snapshot `/tmp/r7-main`, absolute symlinks for `node_modules` and `data/*.bin`), scorer run from the branch with `--root /tmp/r7-main`, `taskset -c 2-7,14-15`, 3 runs (`runs/base-1..3.json`, sha dd84551, dirty false, load1 at start 32.8 / 51.2 / 67.7 on a busy shared machine, wall 99-106 s). No vetoes fired in-page.

Main has no ClubWPT, pool or answer module, so almost everything scores 0 with a reason. The seeded categories (table sims, pool, coverage, exploit) are deterministic and gave zero spread; the browser parts that could vary all stop at 'ClubWPT not selectable'. Bands therefore come from the floor of the Band rule, not from measured spread.

| category | max | run1 | run2 | run3 | spread (max-min) | kind | band |
|---|---|---|---|---|---|---|---|
| table | 20 | 7 | 7 | 7 | 0 | timed (floor 0.5) | 0.5 |
| pool | 15 | 0 | 0 | 0 | 0 | deterministic (floor 0.25) | 0.25 |
| coverage | 20 | 0 | 0 | 0 | 0 | deterministic (floor 0.25) | 0.25 |
| exploit | 20 | 0 | 0 | 0 | 0 | deterministic (floor 0.25) | 0.25 |
| learning | 15 | 0 | 0 | 0 | 0 | timed (floor 0.5) | 0.5 |
| clarity | 10 | 0 | 0 | 0 | 0 | deterministic (floor 0.25) | 0.25 |
| **total** | 100 | 7 | 7 | 7 | 0 | total | 1 |

Table 7/20 is 3.5 + 3.5 from the two node sims (2000 hands each; no hang, chips conserved; each loses the 0.5 for rake > 0 because main's engine takes no rake). Everything else is 0.

### Per-check base values

| check | max | run1 | run2 | run3 | reason at base |
|---|---|---|---|---|---|
| table.sim8 | 4 | 3.5 | 3.5 | 3.5 | 8-seat node sim (seed 20261203, Game with rake 5% cap 8 BB): 2000 hands, hang=false, chips+rake drift hands=0, |
| table.sim7 | 4 | 3.5 | 3.5 | 3.5 | 7-seat node sim (seed 20261204, Game with rake 5% cap 8 BB): 2000 hands, hang=false, chips+rake drift hands=0, |
| table.positions-engine | 1.5 | 0 | 0 | 0 | engine positions() per button seat vs HOOKS names: 7 seats bad Cannot read properties of undefined (reading '0 |
| table.positions-labels | 1.5 | 0 | 0 | 0 | 8 seats visible labels: not reached; 7 seats visible labels: not reached (expected BTN/SB/BB/UTG/UTG1/MP/HJ/CO |
| table.overlap | 6 | 0 | 0 | 0 | 0/6 table-size combos clean (seat labels/chips inside the safe area, no overlap, 3 hero turns each, frozen v2  |
| table.first-decision | 3 | 0 | 0 | 0 | ClubWPT not selectable: no [data-key="table"][data-v="clubwpt"] in Settings |
| pool.vpip | 2 | 0 | 0 | 0 | pool unsupported: js/bots.js has no CLUB_PERSONAS |
| pool.pfr | 2 | 0 | 0 | 0 | pool unsupported: js/bots.js has no CLUB_PERSONAS |
| pool.openLimp | 2 | 0 | 0 | 0 | pool unsupported: js/bots.js has no CLUB_PERSONAS |
| pool.multiway | 2 | 0 | 0 | 0 | pool unsupported: js/bots.js has no CLUB_PERSONAS |
| pool.fishFoldTo3bet | 2 | 0 | 0 | 0 | pool unsupported: js/bots.js has no CLUB_PERSONAS |
| pool.passiveRiverAggr | 2 | 0 | 0 | 0 | pool unsupported: js/bots.js has no CLUB_PERSONAS |
| pool.mix | 3 | 0 | 0 | 0 | pool unsupported: js/bots.js has no CLUB_PERSONAS |
| coverage.preflop | 10 | 0 | 0 | 0 | js/pool-answer.js API missing |
| coverage.postflop | 10 | 0 | 0 | 0 | js/pool-answer.js API missing |
| exploit.pool | 12 | 0 | 0 | 0 | js/pool-answer.js API missing |
| exploit.robust | 8 | 0 | 0 | 0 | js/pool-answer.js API missing |
| learning.records | 3 | 0 | 0 | 0 | ClubWPT not selectable: no [data-key="table"][data-v="clubwpt"] in Settings |
| learning.leaks-tagged | 3 | 0 | 0 | 0 | ClubWPT not selectable: no [data-key="table"][data-v="clubwpt"] in Settings |
| learning.top-leak-share | 3 | 0 | 0 | 0 | ClubWPT not selectable: no [data-key="table"][data-v="clubwpt"] in Settings |
| learning.read-table | 3 | 0 | 0 | 0 | ClubWPT not selectable: no [data-key="table"][data-v="clubwpt"] in Settings |
| learning.sixmax-unchanged | 3 | 0 | 0 | 0 | ClubWPT not selectable: no [data-key="table"][data-v="clubwpt"] in Settings |
| clarity.labels | 4 | 0 | 0 | 0 | ClubWPT not selectable: no [data-key="table"][data-v="clubwpt"] in Settings |
| clarity.why-diff | 3 | 0 | 0 | 0 | ClubWPT not selectable: no [data-key="table"][data-v="clubwpt"] in Settings |
| clarity.green | 3 | 0 | 0 | 0 | ClubWPT not selectable: no [data-key="table"][data-v="clubwpt"] in Settings |

### Main against itself with vetoes
`taskset -c 2-7,14-15 node tools/score/v7/app-score-v7.js --root /tmp/r7-main --vetoes --main-root /tmp/r7-main --json tools/score/v7/runs/base-vetoes.json` was started at 00:29 and had not finished at freeze time (01:23; the machine load was 30-70 because of overnight solves and other lanes, and this mode runs every LOG.md test plus the v2/v4/v6 pairs). Its result is recorded after the freeze in `runs/VETOES-BASE.md` (not a ruler file, not in FROZEN.sha256). The three base runs above carry no vetoes from the always-on in-page checks.

### Notes
- Integration glue: none needed. The w-gauge-sim and w-gauge-ui files merged cleanly (SCORE.md already contains both sections); no check's measurement was changed.
- Freeze: `FROZEN.sha256` lists every file in `tools/score/v7` (including the base run JSONs `runs/base-1..3.json` and the earlier demo runs; excluding `runs/base-vetoes.json` and `runs/VETOES-BASE.md`, written after the freeze) plus `tools/pool-stats.js`; `FREEZE_COMMIT` holds the commit that added it. Check: `cd tools/score/v7 && sha256sum -c FROZEN.sha256`.
- Use the bands above as the keep rule: a category gain counts only if it is at least its band, and the total only if at least 1.0.
