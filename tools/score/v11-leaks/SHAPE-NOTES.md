# SHAPE lane notes (gauge v11-leaks, branch leaks2/shape)

## Claims
| Claim | Status | Measured | Proof |
|---|---|---|---|
| S1 numbers | pass | 9 numbers exact on the hand-built fixture (0.6 per call, 50%, 66.7%, 50%, 57.1%, 8.1 BB, 7.3 BB, +610 and -25 BB per 100); each has n and reads "too few" under its floor; same values at 10x with every floor met | `shape-test.js` |
| S2 sizing | pass | planted flagged 10/10 seeds (200/200 more), random 0/10 (0/200 more); 39 bets: nothing | `shape-test.js` |
| S3 small pots | pass | loser at 60% pots won flagged 10/10; winner at 60% flagged 0/10 | `shape-test.js` |
| S4 legible | pass | 15 screens (3 stores x 5 looks) at 390x844, 0 breaks on T1-T9; shots looked at | `shape-shots.js`, `shots/shape/` |
| B1 | pass | see the test list below | |
| B2 | pass | assisted, auto, withheld decisions, drills and 6-max hands change nothing (shape-test B2 block); the only graded input (value-bet flag) reads vs-this-table records only; nothing Balanced is read | `shape-test.js` |

## The rules I chose (one line each)
- **Wins small pots, loses the big ones:** 100+ hands he did not fold before the flop, won half or more of them, net result on those hands negative, average loss at least 1.5x average win.
- **Calls much more than he bets or raises:** 100+ own postflop bets/raises/calls, ratio under 1.5 and the 95% bound (Wilson, on the bet share) under 2.
- **Calls down too weak:** 100+ flops seen and 40+ showdowns, went to showdown 32% or more with the 95% lower bound over 28%, and won under 46% of them.
- **Folds too easily:** 100+ flops seen and the 95% upper bound of went-to-showdown under 22%.
- **Bet size gives the hand away:** 40+ own postflop bets/raises with a pair or better; Spearman rank correlation of hand class with size (% of pot) at least 0.3 and a one-sided permutation p of 0.01 or less (1,000 seeded shuffles).
- **Bets too small with strong hands against callers (row 38):** 20+ graded vs-this-table bets with a strong hand or better, a likely calling station in the hand (fish + big fish weight 0.5+), the answer also a bet; half or more were smaller than the answer and cost over 0.5 BB, with the 95% lower bound over one third.
- **Number floors:** 50 bets/raises/calls; 50 flops seen; 30 showdowns; 50 played hands; 10 hands won / 10 lost; 100 hands for the per-100 money split.

## Files touched outside js/shape.js, js/shape-ui.js and the tests
- `js/history.js` endHand: one line, `cur.foldStreet` (the street he folded on) so "saw the flop" is exact going forward.
- `js/app.js`: one import line and one call inside `openClubLeaks` (`${shapeBlockHTML(AH.hands({ mode: 'clubwpt', live: false }))}` after `preHTML`). Not in the decision-record code.
- `css/style.css`: one block of 10 rules appended at the end (`.shp-*`). No new colours: `var(--line)`, `var(--dim)`, the body colour.
- `sw.js`: CACHE +1 over origin/main (v105 -> v106 after the second rebase), `js/shape.js` and `js/shape-ui.js` added to the file list.
- `LOG.md` (two test rows + an entry), `SPEC.md` (one decision entry). `TODO.md` not touched (line 38 covers both lanes; left for the merge).

## Decided myself (risks)
1. **"Average pot won / lost" is his own result in the hand, not the pot size.** That is what makes "average loss bigger than average win" true to his money. The pot-size averages are in the data (`numbers.avgWon.pot`, `.avgLost.pot`) and tested, not shown.
2. **"Pots won" is over hands he did not fold before the flop**, not over every hand dealt (8-handed, that would read about 15% for everyone). A walk in the big blind counts as a small pot won.
3. **Hands with any assisted decision are left out of how-hands-ended numbers** (showdown, pots won, averages). With the coach set to "always", every hand is assisted and the block reads "too few hands"; the note under it says how many were left out. The per-100 money split counts every hand, as the ledger's win rate does.
4. **Withheld decisions are left out of his choice counts** (claim B2 as written). They are mostly very strong hands facing a river bet, so this can pull bets-per-call slightly down. Measured effect not known on his real data.
5. **Bets and raises per call reads logged decisions only.** A decision made while the coach data was still loading is not in the record (app.js `grade()` returns early), so it is not counted.
6. **Old hands:** a folded hand that reached a flop with no fold in its record is "unknown" (live check: 3 of 36 hands would be unknown without the new field, 0 wrong). Only stored hands are read (the newest 400); hands retired into the ledger's day totals carry no showdown data and are not counted.
7. **The showdown flags use thresholds from research row 49**, which come from 6-max and full-ring sources. In a loose 8-max game the real edges may sit elsewhere. They are flags with stated counts, and the ranges on screen are labelled "most winning players", never a grade.
8. **The sizing test mixes bets and raises** (a raise's % of pot is on a different scale) and all streets. Only "bigger with stronger" is flagged; the reverse habit is not.
9. **The block is on "Why you're losing" only**, not also on Analysis > Leaks (say it once). One call to add it there if wanted.
10. **tools/text-shots.js cannot be pointed at this block** (it drives the Why sheet and needs the spot card). `shape-shots.js` applies the same kinds of rule in the page (sizes, contrast, lines, no figure twice) plus the S4 ones.
11. With all five flags the block is about two screens long at phone size.

## Tests run (2026-12-15/16, machine load about 21 from other lanes)
- `node tools/score/v11-leaks/shape-test.js` -> `shape-test: all pass` (113 checks; `V=1` lists them).
- `node tools/score/v11-leaks/shape-shots.js --looks classic,paper,lounge,arcade,tv --no-live` -> `shape-shots: 15 screens, 0 breaks`.
- `node tools/score/v11-leaks/shape-shots.js --looks classic` (with the live walk) -> `live: 36 hands saved, 19 folded all with foldStreet, flops seen 25, unknown 0; old-hand derivation: 33 agree, 3 unknown, 0 wrong` and `shape-shots: 3 screens, 0 breaks`.
- All 18 `tools/heal/*-test.js` pass (constant-policy, curriculum, data-invariant, grade, hand, ladder-constant, ledger, mw-value-claims, pool-gate, poolsolve-firstin, pool-target 155/155, reason, river-claims, rules-consistency, sessions, stage 127/127, teachback), plus run7-mode, run8-grade, run6-backup, r1-sessions, r1-review, keys.
- `stage-test.js` needs the ignored swarm profiles copied into the worktree (`tester-swarm/kit/profiles/*.json`); without them it exits on a missing file.
- `tools/table-shots.js` not run: no table or sizing UI moved (the block is inside the leaks panel).

## Sendback 1 (overseer, S4), 2026-12-16
1. **Too few hands:** numbers under their floor are no longer rows. One card names the nearest one in its own unit ("Your numbers show here after 10 hands won at the ClubWPT table. You have 4 so far."; with some rows showing: "More numbers show after 50 flops seen. You have 18 so far."). I used the nearest number's own count, not "about 100 hands": floors are in flops, showdowns and hands won, and a hand count would be wrong for most of them.
2. **Next time + top three:** every flag carries `next` (12 words or fewer, tested). `shape().flags` is the top 3 by `FLAG_ORDER` (value-small, small-pots, calls-down-light, folds-easily, size-tells, low-aggression); `flagsAll` keeps every one that fired, for tests.
3. **Wording follows the ratio:** under 0.5 bets per call "You call much more than..."; under 1 "You call more than..."; 1 to 1.5 (still flagged) "You call almost as often as you bet or raise."
4. **The two results:** they were already per 100 of ALL his hands (the divisor is every hand with a known ending), so S1's hand-worked values did not change (+610 and -25 over the fixture's 10 hands). The all-flags fixture really is -258 and +235, summing to -23: its numbers are extreme, the unit was not wrong. What changed: the sub-line now says "per 100 of all your hands", the labels are "From hands played to the end" / "From hands that ended early", and a "Together" row shows the sum (`numbers.bb100`, S1 expects +585; the screen test checks the three add up).
- Rebased onto origin/main twice (CACHE v105 there, v106 here). SPEC.md and css/style.css conflicts kept both sides.
- Tests after the sendback: `shape-test: all pass`; `shape-shots` in five looks with the live walk; ledger, stage, hand, grade, sessions, constant-policy, run7-mode, run8-grade, run6-backup, keys re-run on the rebased tree (results in the reply).
- `tools/keys-test.js` timed out on the first rebase base (67b9ba6d, v104) and passes on the second (7ca3c017, v105: origin's replay crash fix). On the final tree: shape-test, shape-shots (classic), ledger-test and keys-test re-run and pass; the five-look shots, the live walk and the other nine tests were run one commit earlier (same lane code).
