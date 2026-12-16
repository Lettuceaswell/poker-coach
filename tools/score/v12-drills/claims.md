# Gauge v12-drills: drill spots for the two new leaks (frozen 2026-12-16, before any build)

ROADMAP phase A (Truth: the drills cover every leak he can have). Source: `tools/score/v11-leaks/HANDOFF.md` item A.
The number it moves: how many of his open leaks the Drills tile and Today can aim at. Today, when `club-post-big-hand-check`
or `club-post-river-call` is his top leak, the drills fall through to an older leak.
Run the data / plan / meta checks with `node tools/score/v12-drills/check.js [--part data|plan|meta]` (exit 0/1).
Never edit a claim below: append a ruling at the bottom.

## Claims (all must pass)
- **D1 drill target.** With a planted store where `club-post-big-hand-check` (30 checks of a very strong hand) is the top leak,
  `CP.drillTop()` returns it; the same with `club-post-river-call` (30 calls of a river bet with one pair). Both ids are in
  `LEAK_IDS` (drill-backed). Checked through the real recorder, same as tools/score/v11-leaks/migrate-test.js.
- **D2 count.** `data/postflop-club-drills.json` holds at least 30 priced spots tagged `club-post-big-hand-check` and at least
  30 tagged `club-post-river-call`, not counting flat spots (every option within 0.5 BB; scored sets leave them out).
- **D3 no button wins.** Counted on those non-flat spots: each side of the answer is at least 30%: big-hand-check bet (>= 30%)
  and check (>= 30%); river-call call (>= 30%) and fold (>= 30%) (SPEC B-036).
- **D4 river-call shape.** Every river-call spot is on the river, facing a bet, with exactly two players (heads-up only; the
  trust gate withholds multiway river calls). Every big-hand-check spot has no bet to face and a very strong hand
  (`handClassOf` = monster). Every new spot passes `untrustedPick` (nothing withheld is served graded).
- **D5 spot data.** Each new spot has a line, at least two options with BB and interval, a pick that is a best row of its
  options, a reason, a model hash equal to the live model, and `tools/heal/data-invariant-test.js` passes.
- **D6 hints.** `HINTS` has an entry (idea, 3 steps, brief, min) for both ids; every sentence is plain (at most 15 words, none
  of EV / equity / MDF / node / range advantage / solver / GTO) and reward wording counts up.
- **D7 Today.** A planted slowplayer (big-hand-check top leak) gets a Today set (planDay at the sizes Today serves, 12 to 30
  items, 40 seeded runs each) whose scored spots are more than half of that leak; the same for a planted river-caller
  (river-call). Checked on every run, not on average.
- **D8 stage exits.** The decision is written in SPEC.md under a line starting `v12-drills stage decision`. Decision rule from
  the handoff: stage exits (`stage.js` FAMILIES, "fixed N of 7") keep the old seven until `tools/score/v9/climb.js` is re-run
  with nine and still passes. Claim: `ST.FAMILIES.length === 7` and a closed new id does not change "fixed N of 7", unless
  SPEC.md records a passing nine-leak climb run (then the FAMILIES length must be 9).
- **D9 tests.** `node tools/run8-drills-test.js`, `node tools/heal/stage-test.js`, `node tools/heal/ledger-test.js` and
  `node tools/score/v11-leaks/migrate-test.js` pass. Any other failing test must also fail on a clean worktree of
  origin/main under the same load (the handoff's known list) and is not fixed here.
- **D10 untouched.** `js/exams.js` has no diff against origin/main; `sw.js` CACHE is not bumped.

## Rulings (appended after measurement; the claims above are unchanged)
- **D8 reading (2026-12-16).** D8 as written forces nine families whenever a nine-leak climb passes. The handoff only recommends it, and
  the thresholds `CLOSED_3` / `CLOSED_4` are frozen against seven families. Ruling: the SPEC line states `exits: old seven` or
  `exits: nine` and the code must follow that word; the climb re-run is recorded beside it. `check.js` reads that word.

- **Ruling (overseer, 2026-12-16, v111 ship):** D10's "sw.js CACHE unchanged" was a guard for the v12-drills lane. Every later ship bumps CACHE, so the checker now prints the CACHE line instead of failing on it. The exams.js part of D10 still fails on any diff.
