# W1-HAND: one source of truth for "what does he hold"

New module `js/handclass.js` (classify / handWords / shortPhrase / preflopName / rangeStrengthWords / STRENGTHS / legacyClass). The 7-class list (nothing, draw, weak, medium, strong, veryStrong, monster) is documented in its header.

| B-id | status | what I did | proof |
|---|---|---|---|
| B-196 | fixed | table box, chip, Why/size-lesson all name the best five-card hand with the board: "a pair of sixes, plus the kings on the board (two pair)"; old `catAll <= 2` guard gone | hand-test (4 named repros + V1), shots/before vs after |
| B-110 | fixed (classifier) | board-made flush/straight/boat/pair he adds nothing to = `plays:true`, strength `nothing`; ace of the suit = flush | hand-test board-plays cases + fuzz invariant vs evalHand(board). Leak tagging still uses the old handClassOf: wire it (below) |
| B-145 | partial | classifier half: board-paired two pair is rated by his own pair among the unpaired board cards (weak/medium/strong) with a `fragile` flag; noun for the fold reveal comes from `strengthLabel()` | hand-test. poolbr.js:1179 still hard-codes "medium hands" (not my file) |
| B-141 | fixed | made hand + draw in one name: "second pair + nut flush draw"; chip shows "top pair + nut flush draw" / box keeps the draw | hand-test |
| B-168 | partial | `rangeStrengthWords(cls, share, name)`: "Pocket kings is the 2nd-best of all 169 starting hands." / "...among the strongest 40% of the hands that play here." The text is produced in explain.js:86 (not my file) | hand-test |
| B-227 | fixed | `shortPhrase`: "pocket 4s", "two pair, K & 6", box <= 15 | hand-test short forms, shot |
| B-206 | partial | hand-naming half: `preflopName` ("8-3 suited", "5-2 offsuit", "pocket 4s") and `preflopNameOfClass(cls)`; callers not mine | hand-test |
| B-239 | partial | the single class list + `legacyClass` bridge. The teaching card ("strength depends on who bets and how many") is W2 | hand-test |
| B-226 | partial | "medium" is reserved for hands in the list; drill size copy is W2 | n/a |

## Wiring for the next lanes (do NOT done here; other lanes own these files)
- `js/club-post-leaks.js:71` `handClassOf`: replace the body with `return legacyClassOf(hero, board)` from handclass.js (same 4 words; fuzz shows the only differences are the known fixes: board-paired two pair medium->strong, board-made hands -> air, weak-kicker trips monster->strong). Better: store `strength` (new 7 words) on records at `js/club-post.js:78` (`rec.hclass = ...`) and in `tools/build-club-drills.js:60` (`handClassOf`). Then drills/lessons that say "medium" at club-post-leaks.js:16,20,29,41 and tools/build-club-drills.js:65-66 can use `strengthLabel`.
- `js/postflop/poolbr.js:1179`: "medium hands are behind" -> noun from `strengthLabel(classify(hero,board).strength)` ("one decent pair", "a weak pair", ...).
- `js/explain.js:86-91` (B-168): use `rangeStrengthWords(cls, top, name)` instead of "near the top of that range (top X% by strength)"; `className(cls)` (explain.js:82, 91, 120) -> `preflopNameOfClass(cls)` for B-206.
- `js/app.js` `ownHand` (l.~427): preflop falls back to `describe(cards)` ("Pair of Fours", "King High"); use `preflopName(cards)` there. I did not touch it (outside the two named functions).
- Why bullets / drill builders that need a hand name: `import { classify } from './handclass.js'`; `.name` (full), `.short`/`.box`, `.strength`, `.draws`, `.plays`, `.fragile`.

## Files touched outside the lane
`SPEC.md`, `LOG.md`, `tester-swarm/backlog.md` (status, per BUILDER.md). `js/size-lesson.js` (handWords now delegates; `boardWords` untouched). `js/app.js`: only import line, `boxHand`, `lineHand`. `tools/replay-explain-test.js`: no old expectation encoded a wrong name (A-T on 9-6-9 etc. still hold); I added two assertions for B-196.

## Tests
- `node tools/heal/hand-test.js`: 286/286 (70 hand-derived corpus rows with every made hand written out from the 7 cards, 20k-deal fuzz: category = evalHand, plays = board eval on river, no medium two pair).
- `node tools/replay-explain-test.js`: 0 failed (1327). `node tools/coach-test.js`: 1015 passed, 0 failed. `node tools/rules-test.js`: 109/0.
- table-shots: see result line appended below.

## Decisions I made
- Two pair with a board pair: rated by HIS pair among the unpaired board cards (6s2h on K K Q 9 6 = bottom pair = weak, fragile; KQ on K 7 7 2 = strong; second pair + board pair = medium; overpair + board pair = strong). Both-hole two pair, sets, and trips with a ten+ kicker = very strong. Chip/box show "6s + board pair" / "pair of kings", never "two pair, K & 6". Weak-kicker trips = strong (old list: monster).
- "Good kicker" = ten or better everywhere (size-lesson used jack, leaks used ten).
- Names of pocket pairs between board cards: "pocket nines (second pair)"; under the whole board keeps "pocket fours under the board". Chip form is "pocket 4s".
- Shots: heal/W1-HAND/shots/{before,after}: hero box 6s2h on 6d Qd Kd Kc: "A pair of sixes" -> "6s + board pair". The coach chip does not render on the forced hand in the harness (no coach job for a hand I injected), so the chip is covered by the shortPhrase tests, not a shot.

Also: sw.js precache list gains js/handclass.js (no CACHE bump; the ship lane bumps). table-shots: TOTAL broken rules 0 in all five looks (8p/6p).
