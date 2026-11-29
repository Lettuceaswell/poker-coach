# Ship-1 status (ship1-prep, VAL-SHIP-101)

- Candidate sha: see `/tmp/z5-evidence/ship1-prep/candidate-sha` and `git log -1`. The checks below ran on code sha **88e97f3fa98092938209e91666e7c3227f70c696** (`ship1-prep: CACHE v30`); the one later commit (`ship1-prep: status`) only adds files under tools/score/v5/.
- Branch `ship5-1`, worktree /tmp/ship5-1. Base = d3214da (zenith-run5 head; both limp validators bound to it). `git log --format=%s 56d757e..d3214da` = only `limp-fix:` and `orchestrator:` commits.
- Times (America/Chicago, 2026-11-29): build 23:57; v4 veto phase began 23:57 (before 00:15); v4+vetoes done 00:29 (wall 31 min, queued behind other lanes' poker-score.lock); v2 pair rerun 00:37-00:45; browser tests 00:45-01:01.

## Merge / CACHE
- `git fetch origin`: origin/main = f1b7b9e411a2 (unchanged at 01:07). `git merge-base --is-ancestor origin/main 88e97f3` = yes (ancestor).
- `git show origin/main:sw.js`: `const CACHE = 'poker-coach-v29'`. Candidate sw.js: `const CACHE = 'poker-coach-v30'`. Merge conflicts: LOG.md (kept both sides, origin/main entries first) and sw.js (limp FILES list + CACHE); no limp-file conflict.
- `git log origin/main..88e97f3`: 88e97f3 ship1-prep: CACHE v30; 428a811 Merge origin/main; d3214da, f79b58b (limp-fix LOG), 4558e2c (orchestrator), a78b067, 58e1eb9, 60e26f8, 830dfce, ae60024 (limp-fix). No experiment commits.

## Before the veto phase
- Stopped own http.server PID 1382029 (port 8765, cwd /tmp/z5v-limps-main, validator snapshot). After: `ss -ltnp | grep -E ':(8765|8774|8776) '` empty. During the veto run solver-score started its own 8765 server for the main snapshot and left it; stopped by PID 1552572 afterwards (ss empty again).
- `systemctl --user list-units 'poker5-*'`: none exist (nothing to pause). Only failed old `poker-x-calib6-*` units (not mine, untouched) and poker-zenith5.service (supervisor, untouched). No CONT needed.

## v4 (cores 6-7, flock /tmp/poker-timing.lock; load1 0.90 -> 5.00): tools/score/v5/ship1-v4.json
total 65.71: preflop 18.413 (exact share 95.711%), postflop 19.009, speed 18.288 (T1 790 ms, F1 3215 ms), calib 0, offtree 10. Base (main 56d757e, v5-base) 58.57.
vetoStatus = `vetoed` (v2-drop: reach 15 -> 0), inconclusive list empty. Frozen checks v1/v2/v4 ok. The REACH 0 was the known "module timeout 150 s" under load (veto v2 ran at 8-9,14-15 while other lanes ran browsers; wall 594 s). Per D-101 it was rerun at low load paired with main (below): REACH 15/15 on both.
Veto-phase tests (all exit 0): rules, sim 300, coach-test, postflop-test --quick, mapcheck, postflop-regress, threeway --quick, calib-verdict, shoot, coach-shots, orbit-nav, legib-chips, ripple-shots, pt-assist-test. pt-table-check exit 1 on candidate AND on fresh origin/main f1b7b9e (same run, D-002: environmental, not a veto; the logs show 0 chip/back violations in the tail).

## v2 comparison vs fresh origin/main f1b7b9e (rerun, quiet, cores 8-13, flock poker-score.lock; JSON tools/score/v5/ship1-v2-main.json / ship1-v2-cand.json)
| | main | cand | MDE |
|---|---|---|---|
| accuracy | 12.93 | 12.94 | 3.10 |
| speed | 7.57 | 7.57 | 4.56 |
| learning | 14.45 | 15.56 | 2.24 |
| legibility | 19.75 | 19.58 | 0.50 (drop 0.17 < MDE) |
| coaching | 11.07 | 11.07 | 0.50 |
| REACH | 15/15 | 15/15 | 0.50 |
(The 40 cap on both v2 totals is the pt-table-check failure on main too.) Logs: /tmp/z5-evidence/ship1-prep/v2-{main,cand}.log.

## LOG.md tests on the candidate code sha (logs /tmp/z5-evidence/ship1-prep/t/)
Exit 0: wasm-parity-test, calib/nashconv-test, offtree-test, multiway-narrow-test, limp-lock-test, coach-test-limp, limp-compat-test, limp-browser-test (ok), limp-hands-test.js (VAL-LIMP-003 30-hand script: ok, no pageerrors, no unhandled rejections), wasm-browser-test, keys-test, pt-hud-test (ALL PASS, 12.5 min). Plus the veto-phase list above. Only failure: pt-table-check, equally on main (D-002).

## Fence
No fenced or frozen path touched by this task (merge brought origin/main's own versions of UI files).

## Push result (ship1-push-b, 2026-11-29 02:20:25)
- Validated sha: 9abde1770616e410c7a76500b604f69f37a28217 (= /tmp/z5-evidence/v-ship1/validated-sha = ship5-1 HEAD).
- Fetch log: `git fetch origin` printed nothing; origin/main = f1b7b9e411a2 (unchanged since merge, ancestor of the sha).
- Push: `f1b7b9e..9abde17  9abde1770616e410c7a76500b604f69f37a28217 -> main` (no force).
- ls-remote: `9abde1770616e410c7a76500b604f69f37a28217	refs/heads/main` equals the validated sha.
- Units: no own poker5-* units existed/paused, so no CONT needed. Only failed old poker-x-calib6-* (not mine) and poker-zenith5.service.
- ship5-1 merged into zenith-run5 via git merge (fast-forward, no conflicts); /tmp/ship5-1 worktree removed, branch kept.
