# L1 notes: engine facts (Reasons v2)

Code: `factsFor(spot, { options, pick, seed })` in `js/postflop/poolbr.js` (build-time only; the live table never calls it).
Stored by `tools/build-club-drills.js` on every spot (fresh, `--reprice`, `--merge`; `--facts [missing]` fills stored spots without re-pricing).
Sample: `research/reasons-v2/sample-facts.json` (30 drill spots as stored + `facts` + B-276 reads), built by `tools/reasons-v2/sample-facts.mjs`.

## How the numbers are made
- `win`: `winInfo` (400 posterior worlds, the spot's seed). `need`: toCall / (pot + toCall), facing only.
- `edgeBB`, `close`: from the STORED (multi-seed) options: pick minus the rival (best option of another kind); close = edge < 1, or the
  rival's `hi` reaches the pick's `lo` and edge < 2.
- Every counterfactual is a `core()` re-ask with one change, the spot's own seed and a fixed 256 worlds (rivers enumerate when they
  can), compared with a base re-ask on the same seed and worlds. So `swingBB` measures the change, not seed noise.
- margin = best option of the pick's kind (fold / check-call / bet-raise) minus the best option of any other kind. `swingBB` = margin
  now minus margin in the counterfactual. `flips` = the counterfactual's best option is another kind AND beats the pick's kind by
  `flipBar(pot)` = max(0.5 BB, 3% of pot) (the same bar as the old `flips.read`). `dir`: 'pick' if swing > flipBar/2, 'other' if
  < -flipBar/2, else 'none'.

## Contract changes / readings L2 should know
1. `vsCall` carries an extra key `bet` (the bet option it was measured for: the pick when it's a bet, else the one nearest 2/3 pot).
   Each opponent is asked as if he faces that bet first; continue = call or raise; "beats" = at showdown on the sampled runout.
2. `tipped` (matches the frozen v18-reasons A3 check): null when close; else the first flipping row in `players > board > stack >
   size > read > fold > hand` (then `reg`, not in the SPEC list); with no flip, the row with the largest |swingBB| (street excluded),
   whatever its direction. **So `tipped` != null does not mean a flip: read the row's `flips`.** No flipping row = the "nothing nearby
   changes this" case. A row's `pickCF` is of another kind exactly when `flips` is true (another kind ahead by less than the bar is
   noise; then `pickCF` is the pick). Rules live in `factsRules()` (poolbr), re-applied to stored facts by
   `tools/reasons-v2/apply-facts-rules.mjs`.
3. `street` row: `pickCF: null, swingBB: null, dir: 'none'`, `cf: ''`.
4. `players` on a checked-to multiway spot (no bettor): kept seat = the Decider's focus read (`focusRead`, the loosest player).
   Removed opponents' posterior is unchanged for the kept seat (the posterior is read from the full spot; `opts.postSpot`).
5. `size`: the amount hero must call x0.5 / x1.5 (bettor's bet moves by the difference, capped by his stack; seats that called the
   bet this street call the new size; the pot before the bet is unchanged). The `%` in now/cf is of the pot before the bet (calls of
   the bet not counted as pot, so C9 can't recur from these words).
6. `board`: flush first (3+ of a suit, hero holds none of it): the latest-dealt card of that suit becomes the same rank in another
   suit. Else four to a straight: the latest card whose removal breaks it becomes the nearest rank that leaves no four-straight and
   pairs nothing. Words name the street the card came on (a flop card on a turn spot says "the flop").
7. `hand`: up and down one step on `STRENGTH_KEYS` (nothing, draw, weak, medium, strong, veryStrong, monster): the closest combo
   (keeps one of his cards when it can, then nearest ranks). The kept row is the side that flips, else the larger |swing|.
8. `stack`: every stack x2 / x0.5 (hero's never below the call). `fold`: everyone facing a bet folds 10 in 100 more / less often.
   `reg`: the whole table as regulars (pool 'reg'). `read`: the focus seat as `ALT_READ` with conf 1.
9. B-276: `reads[].why` never names the bet being answered (the last raise this street, facing). When only that bet moved the read,
   `why` is absent and `reads[].whyOnly = 'this bet'` (new field; render it as "only from this bet").
10. `deciderInput` and `reasonFromStored` now pass `facts` to the Decider (`res.facts`); bake-reasons already passes the whole spot.
