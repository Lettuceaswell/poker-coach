# Gauge v8 noise bands (frozen with R8-FREEZE-bands)

Source: three full runs on a main (317823e) snapshot, `runs/base-{1,2,3}.json`. Rule: category band = max(3-run spread, 0.5); total band = max(spread, 1.0). A climb step counts only if it moves a category or the total by more than its band.

| category | max | run 1 | run 2 | run 3 | spread | band |
|---|---|---|---|---|---|---|
| coverage | 20 | 0 | 0 | 0 | 0 | 0.5 |
| soundness | 30 | 0 | 0 | 0 | 0 | 0.5 |
| pool | 10 | 4.21 | 4.21 | 4.21 | 0.0 | 0.5 |
| learning | 25 | 0 | 0 | 0 | 0 | 0.5 |
| clarity | 15 | 0 | 0 | 0 | 0 | 0.5 |
| **total** | 100 | 4.21 | 4.21 | 4.21 | 0.0 | 1.0 |

Main scores 4.21/100: only the pool category scores (8/19 targets in band); coverage, soundness, learning and clarity are 0 because main has none of the new hooks. The pool measure is seeded, so three runs agree exactly (spread 0): the floors (0.5 / 1.0) are the bands.

Root of the three runs: the dead freeze task recorded `/tmp/r8-main-freeze` (a non-git copy that cannot be proven to be 317823e). A fourth run on a fresh `git worktree` of 317823e gave the same 4.21 (coverage 0, soundness 0, pool 4.21, learning 0, clarity 0).

## The fix commit cannot change main's numbers
`R8-FREEZE-fix` changed only (1) the brute-force oracle's side-pot payoff and (2) the veto cap in the entry. On main, Soundness is 0 because js/postflop/poolbr.js does not exist (the scorer returns before the oracle is used: "engine not shipped"), and no veto can hit on main (no vetoes run without `--vetoes`; the cap only lowers a total that is already 4.21 < 40). Proof: `--only soundness` on the main snapshot after the fix gives 0/30 (`runs/main-soundness-after-fix.json`); the fresh-snapshot full run is `runs/base-confirm.json`.
