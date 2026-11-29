# Ship-2 status (ship2-prep-d, VAL-SHIP-201) — candidate WITHOUT the flop menu (D-108) — RESULT: **PASS / ready to push (not pushed)**

- Branch `ship5-2`, worktree /tmp/ship5-2. Code sha = the `ship2-prep: revert flop menu (D-108)` commit; the later `ship2-prep: status (no menu)` commit is docs-only (tools/score/v5/). Final sha in /tmp/z5-evidence/ship2-prep/candidate-sha.
- Revert of 5459b21 (flop menu back to the old flop sizes); tools/menu-flop-browser.js kept as an unused tool. `git diff --stat 795bd60 HEAD` = js/postflop-coach.js + tools/score/v5 docs/JSON only.
- Merge ancestry: origin/main = 9abde17 (fetched 04:00, still), ancestor of HEAD. CACHE: origin/main `poker-coach-v30` -> candidate `poker-coach-v31` (main did not move).
- Fence: no fenced/frozen path touched. Frozen manifests `sha256sum -c` x3 (root from repo root, v2 and v4 from their dirs): 0 failures each.
- Servers/units started by this task: none left.

## Tests (logs /tmp/z5-evidence/ship2-prep-d/)
Exit 0 on candidate: rules-test, coach-test, postflop-test --quick, coach-test-limp, wasm-parity-test, limp-browser-test, shoot, keys-test.
**pt-hud-test D-002 back to back (cores 8-13, load1 ~0.4-0.6): candidate exit 0 (03:59-04:12), fresh origin/main 9abde17 snapshot exit 0 (04:12-04:24).** The earlier 19-landed FAIL on 795bd60 (menu build) did not recur without the menu.

## v4 (cores 6-7, no --vetoes; tools/score/v5/ship2-v4-nomenu.json)
total 72.20: preflop 18.413 (exact 95.711%), postflop 21.367, speed 22.423 (T1 ~790 ms, F1 ~1300 ms), calib 0, offtree 10. wall 65 s, load 0.35 -> 5.43 (other v2/browser lanes ran on 8-13 meanwhile; not a quiet run). Context: the full --vetoes run on 795bd60 (ship2-v4.json) was clean, 72.23.

## v2 paired (cores 8-13, back to back, main first; load1 1.7 at main start, 3.3 at candidate start)
main 9abde17 81.67 vs candidate 82.07; accuracy 12.97 both. **REACH 15/15 on both**; reach wall_s candidate 136.00 vs main 138.79 (candidate <= main + 1.0 s). No v1 veto.

## Recommendation
accept: ship 2 candidate (no menu); the closeout must say the flop menu does not ship. Not pushed.
