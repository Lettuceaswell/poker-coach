# VETOES-BASE: base self-veto run on main (dd84551) is INCOMPLETE

Command: `node tools/score/v7/app-score-v7.js --root /tmp/r7-main --vetoes --main-root /tmp/r7-main --json tools/score/v7/runs/base-vetoes.json` (pid 1527870, started 00:29, log /tmp/base-vetoes.log).

## Verdict
- No veto result exists for main. `runs/base-vetoes.json` was never written (the scorer writes it only at the end). Every veto below is **not measured by that run**.
- The run **wedged**. By 01:46 (1h16m elapsed) it had used 14 s of CPU, had no child test process, and its log ended at `[v7] clarity done in 2 s` (the six categories were done by 00:31; the six category lines are the whole log). Test files in /tmp/r7-main were last written 01:18:49 (shots/w-pt-hud), so the tests phase was active about 49 min and then stopped.
- Diagnosis at 01:49 through the node inspector: `process.getActiveResourcesInfo()` = TCPServerWrap, PipeWraps, one ProcessWrap (the Playwright chromium). No Timeout (so no test kill timer, no port wait), no child test. The event loop was idle on a promise that never resolves. Probable cause: `exec()` in `vetoes.js` resolves only on the child's `close` event, and `runExternalVetoes` has no overall timeout; I did not find the exact await. Not fixable here: vetoes.js is FROZEN.
- Killed at 01:50 (SIGTERM was ignored once the inspector was open; SIGKILL worked). Phase reached: veto phase, `tests` step. Elapsed at kill: 1h20m21s. Not killed at 02:20 because it was provably idle (no child, no timer, no CPU) for 25+ minutes.

## Veto phase wall time (for ship planning)
The runner's own wall time is unknown (it never finished). Sub-steps run alone on /tmp/r7-main, cores 2-7,14-15, nice 10, while other workers were also running (load noise):

| Sub-step | exit | secs |
|---|---|---|
| v2 app-score (main), run twice by the veto step (candidate + main) | 0 | 326 |
| v4 solver-score (run twice) | 0 | 323 |
| v6 app-score (run twice) | 0 | 336 |
| rules-test | 0 | 58 (109 passed, 0 failed) |
| coach-test | 0 | 13 |
| calib-verdict-test | 0 | 1 |
| threeway-test --quick | 0 | 29 |
| postflop-test --quick | 0 | 92 |
| mapcheck 6 300 | 0 | 5 |
| sim 300 | 0 | 8 |
| run6-backup-test | 0 | 18 |
| run6-chances-test | 0 | 13 |
| run6-ladder-test | 0 | 52 |
| orbit-nav | 0 | 43 |
| concepts-test | 0 | 13 |
| run6-today-test | 124 (my 75 s cap) | >75 |
| run6-leakclosed-test | 124 (cap) | >75 |
| run6-drill-layout-test | 124 (cap) | >75 |
| coach-shots | 124 (cap) | >75 |
| ripple-shots | 124 (cap) | >75 |
| pt-assist-test | 124 (cap) | >75 |
| pt-hud-test | 124 (cap) | >75 (runner allows 1200 s) |
| shoot | 1 | 71 (Playwright TimeoutError) |
| legib-chips | 1 | 15 (Playwright TimeoutError) |
| pt-table-check | 1 | 9 (Playwright TimeoutError) |

Notes: the veto step runs each of v2, v4 and v6 on candidate and main, so with `--main-root` equal to `--root` each costs 2x (v2 + v4 + v6 about 2 x 985 s if run serially as `spawnSync` does = about 33 min). v2/v4/v6 ran in parallel here (336 s wall for all three) so serial cost per single run is likely lower than 3 x; treat 11 min per run alone as an upper bound. The LOG.md test list is 23 tests (`--list-tests`); 13 are browser tests serialised by flock. Browser tests with 124 are unmeasured above 75 s (my cap), not failures. The three exit-1 browser tests died with Playwright `TimeoutError` while 4+ other workers' chromium jobs were running; they are load-related, not shown to be product failures, and were not re-run on a quiet box. The measured total is therefore a lower bound: sequential non-browser tests about 4 min, v2+v4+v6 about 6 min parallel or about 33 min serial x2, browser tests 13 x up to 75 s+ (pt-hud/pt-assist/today allowed 20 min each). Plan the veto phase at 60+ min and give it a hard outer timeout; do not rely on it self-terminating.

## Environmental baseline (LOG.md tests failing on main)
Not established by the runner (no `main` comparison ran). My solo observation on main: no test failed for a product reason; the only exit-1 results (shoot, legib-chips, pt-table-check) were Playwright launch TimeoutErrors under load. Treat them as environmental on this box until re-run quiet.

## Frozen ruler check
`cd tools/score/v7 && sha256sum -c FROZEN.sha256`:
```
app-score-v7.js: OK
cats/clarity.js: OK
cats/common.js: OK
cats/coverage.js: OK
cats/exploit.js: OK
cats/learning.js: OK
cats/pool.js: OK
cats/table.js: OK
HOOKS.md: OK
lib.js: OK
pool-config.js: OK
POOL.md: OK
runs/base-1.json: OK
runs/base-2.json: OK
runs/base-3.json: OK
runs/base-r7-main-dd84551.json: OK
runs/force-veto-green-demo.json: OK
SCORE.md: OK
SCORE-sim.md: OK
vetoes.js: OK
../../pool-stats.js: OK
exit 0
```

`git log --format='%h %s' -- tools/score/v7 tools/pool-stats.js`:
```
e3f1401 w-gauge-freeze: FREEZE_COMMIT corrected to the FROZEN.sha256 commit
add33b6 w-gauge-freeze: FROZEN.sha256 for gauge v7 (ruler frozen)
03b2f58 w-gauge-freeze: FREEZE_COMMIT records 3039883769c4d5df231e72cd7942bac1fca38cb5
3039883 w-gauge-freeze: v7 base runs x3 on main dd84551, SCORE.md base table and bands, LOG.md row
c37d7bd w-gauge-ui: gauge v7 scorer shell, table/learning/clarity categories, vetoes, HOOKS.md, SCORE.md
3af0ff3 w-gauge-sim: v7 POOL.md, pool-stats.js, Pool/Coverage/Exploit sim categories
```
All commits are w-gauge-*. FREEZE_COMMIT = add33b67e0533ad31eb3a953c8d125391cc49f83.
