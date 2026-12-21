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
| 3 | l4-s3-words | Lead's screenshot review: Decides row says WHY in table words ("Three hearts, none yours: a flush beats you.", "A maniac bets and raises lots of worse hands.", "One decent pair is too weak to bet here.", "3-way, someone more often has you beat."), the BUT IF under it carries the change (no repeat), read row moved behind More, one-line odds ("Win 17% · need 30%"), shorter More label | D 68.7 -> 68.7 (words only), A1 claims 1531, every other row held; first screen at 390x844 vs main on 6 spots: +53/+62/+54/+26/+53/+53 px (was up to +208 before this swing) |
| 4 | l4-s4-cls | Hand rows read their class from the label after the last colon ("a strong hand"), not from the hand's name ("... (two pair): a strong hand" read as very strong), so the backwards-hand filter judges the right class; one BB number per reason line (the swing's BB lives in the ledger) | D 68.7 -> 69.2; A1 claims 1569 all backed |
| 5 | l4-s5-final | Size BUT IF fits one phone line ("BB bets 11.5 BB instead"); re-bake; final run | all held: D 69.2 |
| - | (probe after the D ruling, not shipped) | Far pass on the ~130 "nothing nearby" spots: stack x4/x0.25, size x0.25/x2.5, a scary board on spots where hero has nothing | converted 5 of 130 spots to a flip; D on non-close pairs +0.1 in the pair model (83.6 stays); reverted, not worth a gauge swing |
| 6 | l4-s6-later | E item 1 (price vs pick contradictions): factsRules stores `later` (the pick's BB minus what the bare price says, from the option table) and the Odds row says it in words when price and pick disagree ("Win 22% · need 30%, but the money you win on later streets makes the call worth it"; fold side: "but later bets cost you more than you win", river multiway "raises behind you cost more than you win") | all held: A1 1569, A2 5280, A3 7966, C 100/100/0/100, D 69.2 (83.6 non-close), AG 80/80 |
| 7 | l4-s7-close | Reveal words only (js/reason.js), the lead's E/F notes: (E5, top) a close spot says what tips it, from its first real stored flip in SPEC order ("Close: either is fine (1.5 BB): calling and raising are about even. It tips to raise if CO were a casual player (a casual player calls with fair hands, so betting gets paid).", or "Nothing nearby tips it either way."), no rule form; (F c) a read flip gives its direction's reason (READ_WHY: "a nit only continues with strong hands, so you are behind when he does" vs "a nit folds everything but strong hands, so a bet takes the pot"); (F b) a checked-to "nothing nearby" names the separator ("you beat 84% of the hands that call your bet" / "a bet gets called by hands that beat you 49% of the time"); (E4) ledger rows say the change in plain words ("still fold, by about 3 BB" / "Calling then wins, by about 10.7 BB" / "about even"), the hook keeps only the direction arrow, swingBB stays in the data. After the run: a board tip with no reason in it drops the restated board fact | all held: A1 1569, A3 7966, C 100/100/0/100, D 69.2, AG 80/80; A2 100% on 1274 numbers (was 5280: the ledger hooks no longer print a swing BB, by the lead's item 4) |

## D: the bar is not reachable honestly (case for the lead; family D stopped here)

D counts twin pairs (same street, facing or not, hand class within one step, opposite kinds of play) where a reveal makes a **backed**
claim on an input whose value differs. Split of the 10,939 pairs by what the two spots are allowed to say (l4-s5-final export,
using the frozen gauge's own `decides` / `butIfs` / `claimBacked`; `node tools/reasons-v2/d-split.mjs`, reproduces 69.2%):

| Pair kind | Pairs | Separated | |
|---|---|---|---|
| flip + flip | 4,693 | 4,135 | 88.1% |
| flip + nothing nearby | 1,798 | 1,383 | 76.9% |
| close + flip | 2,816 | 2,053 | 72.9% |
| close + close | 475 | 0 | no claim allowed on either |
| close + nothing nearby | 1,044 | 0 | no claim allowed on either |
| nothing + nothing | 113 | 0 | no claim allowed on either |
| **all** | 10,939 | 7,571 | **69.2%** |
| both non-close | 6,604 | 5,518 | 83.6% |

- **1,632 pairs (14.9%) can never be separated without breaking another bar.** On a close spot SPEC rule 4 and C3 forbid a DO / BUT IF,
  and A3 forces `tipped = null` (so no "decides it" line can be backed). On a "nothing nearby" spot SPEC rule 3 forbids a BUT IF (no
  input flips). So D's ceiling under the SPEC is 85.1%, below the 90% bar, even if every other pair separated.
- 40% of all pairs (4,335) have a close spot in them: close spots sit on the line between two plays, so they are exactly the spots that
  have opposite-play twins. A pair where one side is "either is fine (0.4 BB)" is not a contradiction a student has to resolve.
- What would be honest instead (for the lead to rule on, not done here): count D over pairs where neither spot is close (83.6% now), or
  credit a close spot's "either is fine" as separating its pair. Neither is a change I can make (frozen gauge).
- Engine routes tried: the read/hand ladder (+13.0, shipped), a scary-board counterfactual (+0.0, dropped), farther stack/size rungs
  (+1.5 in the pair model, would make a 4x-deep stack the "decider" over real read flips; not shipped).

## Final table (l4-s5-final vs bars)
| Row | Baseline main | Final | Bar | |
|---|---|---|---|---|
| AG | 80/80 | 80/80 | 80/80 | PASS |
| X | 0 | 0 | 0 | PASS |
| A1 backed claims | 0% | 100% (1569/1569) | 100% | PASS |
| A2 numbers | 100% | 100% (5280/5280) | 100% | PASS |
| A3 facts sane | 0% | 100% (660/660 spots) | 100% | PASS |
| B1-B8 | 37/41/176/300/19/84/316/141 | 0 each | 0 | PASS |
| C1 win+need facing | 0% | 100% (307/307) | 100% | PASS |
| C2 tipped / nothing nearby | 0% | 100% (507/507) | 100% | PASS |
| C3 close spots with a rule | 153 | 0 of 153 | 0 | PASS |
| C4 ledger | 0% | 100% | 100% | PASS |
| D twin separation | 0% | 69.2% (83.6% of non-close pairs) | >= 90% | FAIL: ceiling 85.1% under the SPEC, see above |
| G1 picks | 0 | 0 unlogged (3 logged re-price) | 0 | PASS |
| E, F | pending | packets in runs/l4-s5-final/packets | 4.0 / 90%+0 | lead runs reviewers |
