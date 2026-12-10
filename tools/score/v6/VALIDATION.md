# Gauge v6 scrutiny validation (v-gauge)
Checkout zenith-run6 @49d1149 (freeze 9528728). Evidence dir: /home/lettuceaswell/.zenith/projects/20261201T045004Z-zenith-run-6-overnight-2026-11-30-2026-12-01-fully-autonomous-le/.zenith/missions/mission-001/evidence

| target | verdict |
|---|---|
| VAL-GAUGE-001 | PASS |
| VAL-GAUGE-002 | PASS (weakness: leak-closed minimum-chances only checked as >=20 chances at day 8, no low-chance probe) |
| VAL-GAUGE-003 | FAIL |
| VAL-GAUGE-004 | PASS (notes) |
| VAL-GAUGE-006 | PASS (notes) |

## Fresh evidence
- `sha256sum -c FROZEN.sha256`: all 18 entries OK. FREEZE_COMMIT=9528728 (unhashed); git log: 73b8ab2 (main playtest) < 015ef5c/507d276 gauge < 9528728 freeze < 49d1149; no feature commits yet.
- Base runs base-{1,2,3}.json: sha 42544f5, load1 recorded, 59 s, raw 28.92 x3, categories identical; band table in SCORE.md follows max(2*spread, 0.25/0.5), total 1.0. Veto on base: 4 Lab clipping hits, stagnant-reward does not fire; documented.
- Fresh rerun `--only serve --root /tmp/run6-base`: 9.92/25 = base (val-serve.json), inside band.
- Category weights in cats/*.js sum 25/15/25/15/10/10 and match the brief; learners, seeds, leaks, UI-vs-module steps in runs/base-1.json learners section match the brief (L-stagnant 24 live/leak/day vs 12).
- Tamper (copy /tmp/val-tamper of base with injected external fetch + visible [data-earned=leak-closed]): `--only proof` -> vetoes network + stagnant-reward fire, total capped 40 (val-tamper-proof.json). Direct vetoes.js probe: off-screen button -> clipping fires, green div -> green fires, clean page 0/0.
- HOOKS.md covers the interface in the w-gauge-core task body (nothing removed); scorer queries them (dataset/getAttribute forms) and lib.js visCount/isVis/tap require >1px, display, visibility, opacity.

## VAL-GAUGE-003 failures
1. Uncaught exceptions/pageerrors are NOT a veto. app-score-v6.js:27 only pushes a note. Tamper: uncaught throw injected in index.html -> "15 page errors, e.g. val-uncaught" in notes, vetoes only network, total not affected by it (val-tamper-pageerr.json). probes.js only proves capture, not a veto.
2. Clipping coverage short of the contract: no 430x800 drill-answer-row check anywhere; backup screen (cats/datasafety.js, no scoreScreen call) never checked; desktop 1366x768 pass covers only home and first drills/Today screen, not summary/ladder/rung/leak-closed/backup.
3. Stagnant reward detector (detectRewards) only sees [data-earned], [data-reward], .pg-best; a text-only "accuracy up" claim is not caught (HOOKS.md obliges data-earned, but the veto relies on feature compliance).
Gauge is frozen, so fixing needs an explicit re-freeze (and base re-run).

## Other notes
- Gauge imports ../v2/lib.js and ../fixtures/green-exempt.json, outside FROZEN.sha256; probes.js, stub/, tour/ also unhashed.
- HOOKS.md lists data-dismiss and chances recordLive/accuracy which no scorer code reads (additions-only, harmless).
