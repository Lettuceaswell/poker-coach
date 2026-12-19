# v17-console measurement check: is C3 capped by the losing seed or by the design?

2026-12-18, build v148 (0191adeb). Not a ledger row and not a gauge change: the frozen files (claims.md, reviewer-prompt.md,
check.mjs, the v13-face store) are untouched. Everything here lives in this folder.

## Method
- `build-winning.py` makes `winning-store.json` from `tools/score/v13-face/returning-store.json` (same 22 keys, same structure).
- `capture.mjs` = check.mjs's own seeding, settings, clocks and GRID capture (open 07:00, reopen 15:00 Chicago; 1920x1080,
  1440x900, 1366x768; device scale 1), copied, with only the store path and output folder as arguments. Both stores were captured
  by the same script in the same run: `losing/` and `winning/` (shots + state.json + errors.json). Page errors: 0 and 0.
  The losing shots show the same numbers and tiles as `runs/v148-main/`.
- Reviewers: `reviewer-prompt.md` verbatim, 18 fresh sonnet agents (3 per size per store), all launched in one turn, foreground.
  Full answers in `reviews/<store>-r<k>-<size>.md`. No grader (FEEL only).

## What the winning store changes (everything else is byte-identical)
| key | change |
|---|---|
| `pc-club-v1` | Hand results (chips): #12 -150 -> +260, #18 -1000 -> -400, #22 -560 -> -180, #28 -1000 -> -30, #37 -178 -> +520, #38 -325 -> -85, #43 -945 -> -95. Session net -312.7 -> **+102.1 BB** over the same 43 hands (+237 BB/100, range -330..+804, "not yet" sure). Stacks re-chained with the store's own top-up rule. Three graded mistakes become the coach's pick (br.chosen = pick, lossBB 0, tier best, grade Best, chip g): #28 light-call all-in 65.3 BB -> fold (hand now folded on the flop), #37 over-fold 139.4 BB -> raise to 90 (hand no longer folded), #25 big-hand-check size 18.7 BB -> bet 4. |
| `pc-club-post-v1` | The same three spots taken off their leak records: m -1, loss, maxLoss, acts / actLoss, the habit (ft-nothing, ft-big-hand) and the right/wrong sequence code (+1 = the right bit) at that spot's position. Light-call 2 -> 1 mistake (94.9 -> 29.6 BB), over-fold 2 -> 1 (149.5 -> 10.1), big-hand-check 4 -> 3 (55.9 -> 37.2). Table record: 14 mistakes / 333.0 BB -> **11 / 109.6 BB**; top leak stays "Call less with weak hands" (195.5 -> 62.5 BB per 100 hands), so the console layout and the drill are the same. |
| `pc-rating-v1` | 16 right/wrong flags flipped (`RFLIP` in build-winning.py): placement 211 right -> wrong; placements 469, 544, 38, 669, 343, 342, "today" spots 43, 565 and check-ups 194, 215, 7, 202, 358, 231, 356 wrong -> right; then the whole log replayed with the app's own `js/rating.js` Glicko-2 and the real spot ratings (`replay-rating.mjs`, which reproduces the original 1270.87 exactly from the original flags). Rating 1271 -> **1653** (start 1500, peak 1653 = now, last 5 1631, 1634, 1637, 1648, 1653; 28 of 37 right). |
| `pc-checkup-v1` | The 7 flipped check-up answers set to the spot's pick, ok, lossBB 0; stamp k 9 -> 16, per100 1387.5 -> 488, r / rd from the replay. |
| `poker-coach-v1` | session.net -3127 -> +1021 chips, topups 3 -> 1, hero stack from the re-chained stacks. |

Not changed: practice stores (drill schedule, ladder, run, tally), the rivals, roster, days. The ledger-vs-raw cross-check in
state.json shows one mismatch (no-bluff-station 8/2/5 vs 8/3/6.3) in **both** stores: it is in the original seed, not introduced here.

## C3 (FEEL) medians
| store | 1920x1080 | 1440x900 | 1366x768 | mean of 9 |
|---|---|---|---|---|
| losing (the gauge's seed) | **6** (6, 6, 7) | **7** (7, 7, 7) | **7** (6, 7, 7) | 6.67 |
| winning (this check) | **7** (7, 7, 7) | **7** (7, 6, 7) | **7** (7, 6, 8) | 6.89 |

The official v148 run (swing3) scored 7 / 7 / 6 on the same build and store; this run's losing arm got 6 / 7 / 7, so one point at a
size is inside reviewer noise. The winning arm gains +0.22 on the 9-reviewer mean and no size reaches 8 at 1920 or 1440.

## FEEL lines
Losing:
- 1920 r1, 6: "the labels like 'not proven' and the many cards are cluttered for a casual player, so it reads more like a busy dashboard than a clear business view."
- 1920 r2, 6: "dense and the 'not proven' cards and 0.0s are noisy, so it feels more like a lot of data than a clear hustler's command center."
- 1920 r3, 7: "looks like a business dashboard ... though it's a lot of numbers and the Money Leaks row is dense for a casual player."
- 1440 r1, 7: "a lot of small numbers and words ('not proven', 'per 100 spots'), so it feels more like a busy panel than one clear hustler's ledger."
- 1440 r2, 7: "dense with small text and reads more like a game/coach than a hustler running a business."
- 1440 r3, 7: "the rival ladder and cartoon avatars lean game-like and the screen is busy."
- 1366 r1, 6: "dense and mostly a training scoreboard, not money/business numbers like a hustler's P&L."
- 1366 r2, 7: "busy, and the many small numbers read more like a game than an operator's report."
- 1366 r3, 7: "'not proven', and the dense small text and the 'Table Rating' and 'BB per 100 spots' jargon keep it from feeling like fully reading your own operation."

Winning:
- 1920 r1, 7: "the many small cards and the 'not proven' tags make it busier than a hustler's one-glance P&L."
- 1920 r2, 7: "the 8 small leak tiles and 'not proven' tags are a bit dense and confusing" (also: "Weird that mistakes cost -109.6 BB yet I'm up +102.1"; "'Goal 1450' and '0 to the goal', so I'm past the goal").
- 1920 r3, 7: "dense and has a lot of small text, so it reads a bit busy for a casual player."
- 1440 r1, 7: "dense and busy, and some labels are confusing ('not proven', 'Goal 1450' while you are at 1653)."
- 1440 r2, 6: "'not proven' tags, and the game-game wording keep it from feeling like a business I run (no real profit, hourly or bankroll figures)."
- 1440 r3, 7: "busy and mixes jargon like 'not proven' and 'Table Rating', so it reads more like a dense game dashboard than a calm business report."
- 1366 r1, 7: "a bit busy and playful (avatars, 'DRILL', 'PASSED') rather than a cold expert ledger."
- 1366 r2, 6: "more like a friendly game scoreboard than an operator's P&L. There is no bankroll, hourly rate or hand-history view, and the '+102.1 BB' over 43 hands is labelled too small to trust."
- 1366 r3, 8: "crowded with small numbers, and '62.5 BB lost' next to '+102.1 BB' muddies the story."

## Verdict
The 7 is a ceiling set by the design, not by the data. Turning the seed into a clear winner (+102.1 BB instead of -312.7, rating
1653 and rising instead of 1271 and falling, 11 cheaper mistakes instead of 14, every tile flipping from red "Not yet" to "Yes")
moved the medians from 6 / 7 / 7 to 7 / 7 / 7 and the mean by +0.22, which is within the one-point noise the same build shows
between runs. Not one of the 18 reviewers blamed the losses for the score. All 18 named the same design causes on both stores:
too dense, busy or crowded (15 of 18), jargon and "not proven" tags, a game look (avatars, rival ladder, "PASSED", "DRILL"), and no
business numbers (no P&L, hourly rate or bankroll). The winning data adds a small design debt of its own. Three of nine winning
reviewers were thrown by "BB lost" or "mistakes cost -109.6" sitting next to "+102.1", and four noted a goal of 1450 the player
had already passed ("0 to the goal"; two of them called it confusing). So a winning record does not lift C3 by itself; only a design change will (fewer, larger
numbers; a money view in BB per hour or session P&L; less game chrome; no "not proven" noise). Keep the losing seed for the gauge.
