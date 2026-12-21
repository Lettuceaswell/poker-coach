# Reasons v2: say what decided it (spec, contract, gauge)

Phase A (Truth): "no answer shown that the engine doesn't believe", extended to the words. Moves gauge **v18-reasons** (frozen before any build lands). Source: Tester Swarm Round 04 (tester-swarm/rounds/round-04/triage.md, findings/T18.md root causes RC1–RC6). Levi, 2026-12-20: "Is there a real way to fix this? … Let's build and use agents until the job is done." Round 04 DECISIONs B-261…B-270 are taken at the lead's pick (★), and the AUTO items B-271…B-281 are in scope.

## What "fixed" means (in plain words)
For every drill spot, the reveal says:
1. **The numbers that matter.** Facing a bet: "You win about 15%. You need 23%." Checked to you: how often a bet gets called by worse hands vs better hands (or the engine's closest equivalent).
2. **What tipped it,** found by the engine, not guessed: change one input at a time (the read, the number of players, stack depth, the bet size, the scary board card, how often the table folds, the hand a notch up or down) and re-solve. The input whose change flips the answer is the one that decided it. One line: "What decides it: the caller behind you. Heads-up against SB alone, calling wins +3 BB."
3. **BUT IF = that real flip**, on any input, never "a hand one step from yours" by default. No real flip found → no BUT IF ("Nothing nearby changes this: your hand is too weak for the price").
4. **Coin flips say so.** The edge is under 1 BB, or the bands overlap and the edge is under 2 BB → "Close: either is fine (0.4 BB)". No DO rule, no BUT IF.
5. **The ledger behind More:** every input checked, its arrow (toward the pick, toward the other play, or nothing) and the BB swing when it's changed, with the decider marked.
6. **No sentence the engine didn't compute.** Habit lines, hint chips, the read fallback, size words and "depends on the table" come from this spot's facts or don't show.

## Data contract (lane L1 produces it, L2 consumes it, the gauge checks it)
Every spot in `data/postflop-club-drills.json` gains `facts`:
```
facts: {
  v: 1,
  win: 0.152 | null,          // hero's chance to win vs the hands that continue (winInfo eq), null only if the engine can't compute it
  need: 0.23 | null,          // price, facing a bet only: toCall / (pot + toCall)
  vsCall: { worse: 0.4, better: 0.6 } | null,   // checked-to spots: of the hands that call a bet, the share hero beats / loses to (if the engine can give it)
  edgeBB: 1.7,                // pick BB minus the best option of another action family
  close: true|false,          // edgeBB < 1, or bands overlap and edgeBB < 2
  inputs: [                   // one row per input that was tested (only those that apply to this spot)
    { id: 'read'|'players'|'stack'|'size'|'board'|'fold'|'hand'|'street'|'reg',
      now: 'SB read as a maniac (7 in 10)',      // plain words: the input's actual value in this spot
      cf:  'SB as a calling station',             // plain words: what it was changed to ('' for street: a fact, not re-solved)
      pickCF: 'call', flips: true,                 // the engine's pick after the change and whether its action family differs
      swingBB: 3.1,                                // pick-minus-rival BB now, minus the same thing in the counterfactual (how hard this input pushes toward the pick); signed
      dir: 'pick'|'other'|'none' }
  ],
  tipped: 'players' | null,   // the decisive input: among rows with flips=true, the smallest/most realistic change (fixed priority order players > board > stack > size > read > fold > hand), else the largest |swingBB| that still holds; null when close
  bettor: { seat, pos } | null  // the seat the Decider treats as the bettor (fixes "(the bettor)" tags)
}
```
Counterfactuals (each one a re-ask via `core()` with one change, same seed, `flipSamples`):
- **players:** the opponents who are not the bettor are removed (pot unchanged), so it's heads-up vs the bettor. Only when 3+ players.
- **stack:** effective stacks ×2 and ×0.5 (record the one that flips; else the larger swing).
- **size:** the faced bet ×0.5 and ×1.5 (pot before the bet unchanged). Only facing a bet.
- **board:** when the board has 3+ of a suit hero doesn't hold, or 4 to a straight, swap the card that completes it for a blank of the same rank class. Otherwise skip.
- **read:** existing `flips.read` (the bettor re-read as ALT_READ).
- **fold:** existing sensitivity / `flips.fold`.
- **hand:** hero's hand one class up and one class down (closest real combo on this board); this is the only hand-class BUT IF source.
- **street:** no re-solve; a fact row ('river: no more cards to come') with dir 'none' unless the engine can state the effect.
- **reg:** existing `flips.reg` (table of regulars).
Keep the existing `reads`, `rules`, and the option table unchanged. Picks must not change unless the full re-price changes them (log any that do).

## Gauge v18-reasons (frozen BEFORE builds land; tools/score/v18-reasons/, FROZEN.sha256)
It scores **what the player sees**: the full reveal text for every spot (verdict, numbers, tipped line, BUT IF, close words, habit, LOOK AT chips, reads lines, More ledger), produced by the app's own render path. A Playwright capture of a frozen 40-spot sample must match the exported text byte for byte (anti-gaming).

| Family | Check (whole pool, 679+ spots) | Baseline R4 | Done bar |
|---|---|---|---|
| A Faithful | every "decides it"/BUT IF input is backed by a stored counterfactual with flips=true; every number printed equals the stored fact | 0% backed | 100% |
| B Contradictions | T18's classes: station/fish read + "rarely call"; BUT IF weaker than the hand held or "nothing" on a draw; facing-size word wrong (callers counted as pot) or two size scales on one screen; "loose and passive" fallback over a typed read; habit line arguing for the other action; "N players: someone has it" chip on a bet/raise pick; "(the bettor)" on a seat that didn't bet; read evidence citing the bet being answered | 36 / 40 / 35+ / 228 / ~250 / 87 / ? / 520 | 0 in every class |
| C Coverage | win % + need % on every facing spot; a tipped line (or "nothing nearby changes this") on every non-close spot; 0 DO/BUT IF rules on close spots; ledger in More on every spot | 0% / 0% / 331 hard rules / 0% | 100% / 100% / 0 / 100% |
| D Twin separation | for every pair of spots in the same family (street, facing or not, hand class within 1 step) with opposite action families: at least one reveal names an input whose value differs between the two | ~0% | ≥ 90% |
| E Reviewers (frozen 30-spot sample, 3 independent opus reviewers, median) | Hal's rubric: "could a student rebuild this decision from the reveal alone?" 0–5 | 1.8 | ≥ 4.0 |
| F Rule transfer (frozen: 20 learn spots → 20 held-out) | a reviewer agent collects rules from the learn reveals only, predicts the held-out picks; count silent breaks (prediction wrong and the held-out reveal doesn't name why) | 16/21 held, 3 silent | ≥ 90% held, 0 silent |
| G Regression | picks unchanged except by re-price (logged); LOG.md tests for every touched file pass; table-shots if any table text changes | — | all pass |

**Done** = A–G all at the bar, then Tester Swarm Round 05 (same lineup, same real-profile setup) files no `contradicts` or `misleads` major.

## Lanes (each in its own worktree; the lead oversees and judges, never builds)
- **L0 Gauge** (opus): build v18-reasons A–D mechanically plus the harness for E/F (frozen samples, reviewer prompt, scoring), freeze it, run the baseline on main. Writes only tools/score/v18-reasons/.
- **L1 Engine facts** (opus): counterfactual re-asks in js/postflop/poolbr.js, `facts` storage in tools/build-club-drills.js (+ reprice path, add-drill-reads, bake-reasons), B-276 (read evidence excludes the bet being answered). Delivers a 30-spot sample file early, then the full re-price as a systemd-run unit.
- **L2 Reason writer** (opus): js/decider.js, js/reason.js, js/drill-reads.js and the reveal/grade parts of js/club-lessons-ui.js: render 1–6 above from `facts`; B-262…B-267, B-269, B-270, B-271, B-272, B-273, B-274, B-275. With no `facts` (the live table), keep today's behaviour minus the AUTO bugs.
- **L3 Session bugs** (sonnet): B-268 (strict twin for "Fixed it"), B-277, B-278, B-279, B-280, B-281 in js/today.js, js/club-post-drills.js and the summary/session parts of js/club-lessons-ui.js (not the reveal block, which belongs to L2).
