# Ship-2 status (ship2-prep-c, VAL-SHIP-201) — RESULT: **FAIL / do not push** (pt-hud-test)

- Branch `ship5-2`, worktree /tmp/ship5-2. Code sha checked: **795bd607fb32c34d4bb8b519a25b185418fc3398** (`ship2-prep: CACHE v31`); the later `ship2-prep: status` commit is docs-only (tools/score/v5/). Final sha in /tmp/z5-evidence/ship2-prep/candidate-sha.
- Base 2f7370b (v-menu validated) + `ship2-prep: merge limp-defer` cf37290 + CACHE v31 795bd60. Allowlist: `git log --format=%s origin/main..HEAD` = only ship2-prep:, speed-menu:, ship1-push:, limp-defer:, exp-speed-1:, exp-speed-2: commits.
- Merge ancestry: origin/main = 9abde17 (re-fetched 03:57, = ship 1's pushed sha); `git merge-base --is-ancestor origin/main HEAD` = yes.
- CACHE: origin/main `poker-coach-v30` -> candidate `poker-coach-v31`.
- Units: none (no poker5-* units existed). Servers: `ss -ltnp | grep -E ':(8765|8774|8776|8793) '` empty; only foreign python http.server :8770 (not mine). Own worktree /tmp/ship2-main-snap removed.
- Fence: no fenced/frozen path touched by this task.

## v4 (cores 6-7, flock poker-timing.lock, /tmp/z5-evidence/ship2-prep/v4.log, tools/score/v5/ship2-v4.json)
total 72.23 (cappedTotal 72.23): preflop 18.413 (exact share 95.711%), postflop 21.624, speed 22.189 (T1 831 ms, F1 1280 ms), calib 0, offtree 10. Base (ship 1) 65.71. **vetoStatus = clean**, inconclusive [], checks frozen/tests/v2 all ok; no substitution (VAL-LIMP-010 satisfied, reach did not drop). uptime 02:47 load 1.62 -> 03:17 load 5.30; wall 1806 s; git dirty false.
v2 (in-gauge veto, the gauge's own v2 check): ok (frozen v1/v2/v4 ok; no drop).

## Tests on 795bd60 (logs /tmp/z5-evidence/ship2-prep/t/)
Exit 0: rules-test, coach-test, coach-test-limp, limp-compat-test, limp-lock-test, wasm-parity-test, offtree-test, calib/nashconv-test, multiway-narrow-test; limp-browser-test; limp-hands-test --mode online/abort/404/offline (limp paths changed via limp-defer, so re-run); keys-test; wasm-browser-test; tools/menu-flop-browser.js. Veto-phase list (rules, sim, coach-test, postflop-test --quick, mapcheck, postflop-regress, threeway, calib-verdict, shoot, coach-shots, ...) all exit 0 inside the gauge.
**FAIL: pt-hud-test** — run 1 (03:2x, load low) exit 1: `FAIL after: 51 decisions, 19 with the live solve landing during the decision (need >= 20 landed)`. Rerun alone (load1 0.63) reproduced the identical FAIL (19 landed of 51), so not a flake (two in a row). Same test on fresh origin/main 9abde17 (snapshot, same load): `ok after: 46 decisions, 20 landed` (run cut by my 590 s timeout before the end; no FAIL printed before then; only the 'after' check is the failing one). Candidate misses the >=20 threshold by 1; main meets it by 0. Not yet a full D-002 back-to-back (main passed once, to completion unconfirmed). Suspect: menu/exp-speed changes in js/coach.js, js/postflop/solver.js (cadence, flop beta) shift solve landing timing.
Not run: pt-table-check (only if failing in veto run; it did not fail there).

## Recommendation
Do NOT push ship 2 as is. Options: (a) rerun pt-hud-test on main and candidate to completion back to back (≈12.5 min each) to see if 19 vs 20 is noise; (b) if real, find which of exp-speed-2 cadence / menu change reduces "landed during decision" and revert it.
