# Reasons v2 climb (lane L4: integration + climb), gauge v18-reasons

Branch `worktree-agent-a6586deafaf1e092b`. Gauge frozen (FROZEN.sha256 untouched; row X 0 on every run). One cause per swing; every run
is a full `score.mjs` in a systemd-run unit with the 80-screen anti-gaming capture (AG 80/80 on every run). Run files:
`tools/score/v18-reasons/runs/l4-*.json`.

## Swing ledger

| # | Run | What changed (one cause) | Before -> after |
|---|---|---|---|
| 0 | l4-s0-merged | Merge L0+L1+L2+L3 (LOG.md conflict only), copy the untracked .bin/.vis, re-bake (`add-drill-reads`, `bake-reasons` 788 of 797 rewritten, `rebuild-all-data --check` PASS) | baseline main: A1 0, C1 0, C2 0, C4 0, D 0, B 37/41/176/300/19/84/316/141 -> A1 100, A2 100, A3 100, every B 0, C1 99.0 (304/307), C2 100, C3 0, C4 100, D 51.0, G1 0 |
| 1 | l4-s1-ledger-words | C1: a win under 0.5% printed as "you win under 1%" (no number for the reader to check) -> "you win 0% (under 1 in 100)". D: the More ledger said each flip as "If X: call (the answer flips)", which names a real stored flip but in no claim form; each row is now one plain line, and a real flip on a non-close spot reads "now: fold, unless X (then call)" with `data-but-if data-input` (A1 checks it is backed). Close spots keep "(the answer flips)", no rule (C3). Table words per input (rowWords) | C1 99.0 -> 100 (307/307); A1 claims 761 -> 1156, all backed; D 51.0 -> 55.7; everything else held |
| 2 | l4-s2-ladder | Engine: the read and hand counterfactuals climb one more rung when the near change holds (read: the read's own second guess, then every other type; hand: two classes up/down). Facts re-filled with `build-club-drills --facts all` (147 s; picks untouched, so G1 still 3 logged re-price changes) and the check-up pool | D 55.7 -> 68.7; flipping rows: read 96 -> 293, hand 224 -> 425 (of 679); non-close spots with no flip ("nothing nearby") 237 -> about 130; A/B/C held |
| - | (dropped, not shipped) | Engine probe: a quiet board made scary (a third card of a two-flush suit he holds none of) | 246 new board rows, 8 flips: D +0.0 in the pair model; reverted (more ledger lines for nothing) |
| - | (probe, not shipped) | Stack x4 / x0.25 and size x0.25 / x2.5 ladders | +1.5 D in the pair model, and they would outrank the read/hand flips as "Decides it" (SPEC priority players > board > stack > size > read): a 4x-deep stack named as the decider over a real read flip. Not shipped |
| 3 | l4-s3-words | Lead's screenshot review: Decides row says WHY in table words ("Three hearts, none yours: a flush beats you.", "A maniac bets and raises lots of worse hands.", "One decent pair is too weak to bet here.", "3-way, someone more often has you beat."), the BUT IF under it carries the change (no repeat), read row moved behind More, one-line odds ("Win 17% · need 30%"), shorter More label | see the table below |

## D: the bar is not reachable honestly (case for the lead; family D stopped here)

D counts twin pairs (same street, facing or not, hand class within one step, opposite kinds of play) where a reveal makes a **backed**
claim on an input whose value differs. Split of the 10,939 pairs by what the two spots are allowed to say (l4-s2-ladder export,
using the frozen gauge's own `decides` / `butIfs` / `claimBacked`; script `/tmp/l4/dsplit.mjs`, reproduces 68.7%):

| Pair kind | Pairs | Separated | |
|---|---|---|---|
| flip + flip | 4,693 | 4,114 | 87.7% |
| flip + nothing nearby | 1,798 | 1,359 | 75.6% |
| close + flip | 2,816 | 2,044 | 72.6% |
| close + close | 475 | 0 | no claim allowed on either |
| close + nothing nearby | 1,044 | 0 | no claim allowed on either |
| nothing + nothing | 113 | 0 | no claim allowed on either |
| **all** | 10,939 | 7,517 | **68.7%** |
| both non-close | 6,604 | 5,473 | 82.9% |

- **1,632 pairs (14.9%) can never be separated without breaking another bar.** On a close spot SPEC rule 4 and C3 forbid a DO / BUT IF,
  and A3 forces `tipped = null` (so no "decides it" line can be backed). On a "nothing nearby" spot SPEC rule 3 forbids a BUT IF (no
  input flips). So D's ceiling under the SPEC is 85.1%, below the 90% bar, even if every other pair separated.
- 40% of all pairs (4,335) have a close spot in them: close spots sit on the line between two plays, so they are exactly the spots that
  have opposite-play twins. A pair where one side is "either is fine (0.4 BB)" is not a contradiction a student has to resolve.
- What would be honest instead (for the lead to rule on, not done here): count D over pairs where neither spot is close (82.9% now), or
  credit a close spot's "either is fine" as separating its pair. Neither is a change I can make (frozen gauge).
- Engine routes tried: the read/hand ladder (+13.0, shipped), a scary-board counterfactual (+0.0, dropped), farther stack/size rungs
  (+1.5 in the pair model, would make a 4x-deep stack the "decider" over real read flips; not shipped).

## Final table
(filled after the last run)
