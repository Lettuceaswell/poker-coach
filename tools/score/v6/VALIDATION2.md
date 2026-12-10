# Gauge v6 re-validation (v-gauge2) after re-freeze 9678c20
Checkout zenith-run6 @e057758. Evidence: <zenith evidence>/v2/ (base-{1,2,3}.json, tamper*.json, stub.json, serve.json, probes.txt).

| target | verdict |
|---|---|
| VAL-GAUGE-003 (revised) | PASS |
| VAL-GAUGE-004 | PASS (caveat: the re-freeze commit lands after four feature commits; the first freeze 9528728 preceded all of them) |

## Fresh evidence
- `cd tools/score/v6 && sha256sum -c FROZEN.sha256`: 18/18 OK. FREEZE_COMMIT=9678c20 (unhashed, tracked). Nothing under tools/score/v6 changed after 9678c20 except FREEZE_COMMIT.
- Scorer diff `git diff 9528728 9678c20 -- tools/score/v6`: cats/datasafety.js (+scoreScreen call), cats/ladder.js (import only), learners.js (+scoreAnswerRow call), lib.js (scoreScreen split, desktop rescore, answer-row), vetoes.js (isNew scope, text reward regex), app-score-v6.js (notes/JSON fields). No learner, seed, scenario, threshold, weight or check definition changed.
- Base re-run 3x on /tmp/run6-base (42544f5), taskset 2-15: raw 28.92 x3, check-for-check identical, 66 s each, load1 0.38->0.51, 0.51->0.82, 0.82->0.39, vetoes [], 8 Lab clipping hits in preexistingClipping (note), 0 page errors, 14 answer-row items. Equal to committed runs/base-{1,2,3}.json (28.92, load recorded, 66-67 s). Bands in SCORE.md follow the rule (spread 0 -> 0.25 det / 0.5 friction / total 1.0).
- `--only serve` on /tmp/run6-base: 9.92/25 = base.
- probes.js: 13/13 OK (network, green, green-exempt, 4 clipping variants, new-vs-old clipping scope, reward detection incl. text-only, L-old, pageerror capture).
- Tamper through the full runner (copies of main with an injected script; page.clock freezes timers so MutationObserver was used):
  - clipped button inside a `[data-today]` block in the open panel: vetoes clipping with isNew=true (#newclip x380 w120 on 430 wide), total capped 40. Because the whole panel then counts as new, the Lab hits veto too. Untouched main: Lab clipping stays notes only, no veto.
  - visible text "Accuracy up 12 points!" (no data-earned) in the stagnant run: veto stagnant-reward, kind text, total 0/capped.
  - uncaught exception: 14 page errors in notes with per-screen counts, no veto, total unchanged.
  - external fetch: veto network, capped 40.
- Coverage (read code + stub run, /tmp/run6-stub, no git): scoreScreen labels reached: plan, drill, summary, leaks, placement, ladder, rung-idea/example/drill/checkpoint, backup (datasafety), menuData; each phone label is re-scored at 1366x768 once (desktopScreens lists all). Answer row scored at 430x800 on the first 14 drill items. The stub run vetoes clipping on new-screen labels at desktop (e.g. desktop ladder), proving the desktop pass can veto.

## Weaknesses (not failures)
- detectRewards text regex ignores text inside `.fb, #feedback, .drill-explain, [data-judgment] .drill-fb`; a feature that puts a claim in those containers escapes the text net (data-earned still caught).
- The leak-closed moment and "Why you're losing closed section" are scored only as part of the summary/leaks screens; only `[data-leak-state="closed"]` counts as new on the leaks panel, open rows there are notes.
- Desktop rescore only on the first occurrence of each label; answer row only on the first 14 items.
- Re-freeze after feature commits: base numbers unchanged and scorer diff has no scoring change, but the process ordering in VAL-GAUGE-004 holds only for the first freeze.
- --vetoes external set was not run here (not required for base).
