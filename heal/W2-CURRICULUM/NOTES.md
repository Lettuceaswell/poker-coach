# HEAL W2-CURRICULUM: notes

Branch `heal/W2-CURRICULUM`, base 93d7014. The goal: teach the floor first, let no single button pass, and never let two rules argue.

## 1. Items

| B-id | Status | What | Proof |
|---|---|---|---|
| B-247 (a) | fixed | The Ladder runs in dependency order, not BB order. Floor (7) → exploit (4) → upper (2). Tier headings. Value is shown in plain words. | curriculum-test "path order"; run8-ladder-test; shots/x05-ladder-tiers.png |
| B-232 (a) | fixed | Seven floor rungs: hand class, position, hands to play (Balanced 8-max chart), outs x2/x4, who's who, light-call, and the stop-loss pledge. Built from `data/floor-items.json` (256 items) by `tools/build-floor-items.js`. | curriculum-test; teachback-test; shots/02,04,07,10,13-card-*.png, x02-card-floor-stop-loss.png |
| B-131 (a) | fixed | Light-call rung ("Price your flop and turn calls"): counted equity against the price, call AND fold sides. Teach-back added the layer of 3 outs per card above the board. | curriculum-test; teachback-test "next rung"; shots/x01-card-post-light-call.png |
| B-229 (a+b) | fixed | Contrast pairs (`pair`, `pairCue`): 31 in club-post-items and more in floor-items. A pair is at least 40% of every set. The best constant answer is at most half of every set (4 of 8). The cue shows on the reveal. | curriculum-test "constant"/"pairs"; ladder-constant-test 164/164; shots/11-reveal-floor-outs.png |
| B-241 | fixed | Placement: `canTestOut` covers floor rungs, and any rung his record shows he plays well (n ≥ 10). Test-out is 6 spots with a pass at 5. Stage gating comes through the `stage.js` shim. | curriculum-test "test-out"; run8-ladder-test |
| B-222 | fixed (text) | Maniac rung: call one decent pair, raise two pair or better. The rung stays off the path because it is unproven (B-116). | curriculum-test rule/items match |
| B-127 / B-147 / B-030 | fixed | Every graded rung's text matches its items (`FITS` filter per rung). Fold-river names top pair with a good kicker as the close one, and says straights and flushes call. Pot-control raises only two pair or better. | curriculum-test "rung text matches items" |
| B-238 | fixed (items + text) | One bluffing rule, with its condition: "bluff only players who have shown they fold". No station bluffs are served. | curriculum-test; rules-test |
| B-250 | fixed (curriculum side) | One sizing rule (`size.by-strength`): a hand a little ahead bets small, a strong hand bets big. It is the same text in the rung, the lesson and the rules. | curriculum-test |
| B-243 | fixed | `js/rung-value.js` (built): home's #1 leak is never an unproven rung. `rankedLeaks` sorts unproven leaks last. | curriculum-test |
| B-116 | fixed (decided) | Call-maniac is off the path (sim −524±586). Pot-control stays on the path: its items are counted (equity) pairs, not sim-graded. It is shown "Unproven" and is never home's #1 leak. | curriculum-test; shots/x05-ladder-tiers.png |
| B-242 | fixed | Every curriculum rule has `worksWhen` / `stopsWhen` / `nextLayer`, shown under "Where it works, where it stops". | rules-test; curriculum-test "boundary + next layer" |
| B-214 / B-133 | fixed | One meaning of pot: everything in the middle now, his bet included. A bet's size is measured against the pot before it. `neutralPrompt` takes callers out. The Concepts pot-odds card uses the same convention. | curriculum-test "pot"; concepts-test |
| B-146 / B-160 | fixed | No item is shared across rungs (`CONTRAST_FROM={}`). Drill and checkpoint never hold the same spot (spotKey dedupe; a pair goes whole to one pool). | curriculum-test "no shared items / no drill-cp overlap" |
| B-113 | fixed | The drill, checkpoint and test-out end screens list each miss: his pick, the answer, the BB cost and the cue. | run8-ladder-test; curriculum-test |
| B-138 (a) | fixed | A retry needs a new drill set first (`cpReady`). The retry checkpoint swaps in unseen siblings (`seen`). | run8-ladder-test; curriculum-test "retry" |
| B-108 | partial | Ladder: no answer, cue or why before he answers, and the worked example is kept out of the drill and checkpoint pools. Left: orbit calibration (`calib-coach.js`) and `drill-coach.js` "Worked here" belong to W2-DECIDER's files. | curriculum-test "pre-answer leaks 0" |
| B-221 | fixed | Rung value in plain words (`valueWords`), with the statistics behind a "More" fold. | curriculum-test; shots/x05-ladder-tiers.png |
| B-233 | fixed | Concepts are taught in stage order (`ORDER`/`stageOf`, at most 2 new per session). A new idea opens taught before any question. "Don't remember" does not re-queue that run. | concepts-test; shots/concepts-first.png, concepts-teach.png |
| B-253 | fixed | Every card (21) has inputs, a use-it step, a worked example and a "next idea" door. | concepts-test; shots/concepts-new-card.png |
| B-251 / B-239 | fixed | New cards: equity, outs, position, playertypes, handaction, texture, multiway. The hand-class card names the seven classes from `handclass.js`. | concepts-test |
| B-084 | fixed | Concepts never quiz before teaching (the learn screen comes first, then one question). | concepts-test |
| B-235 | fixed | The light-call rule can be run at stage 1: outs x2, plus 3 per card above the board, against the price. It has a worked example on the rung and the numbers in every why. | teachback-test; curriculum-test |
| B-236 (definitions) | fixed | The who's-who rung (five types with hand counts) and the playertypes card. Reads mark "(the bettor)". A read at 4 in 10 or weaker means: play him as the table average. | teachback-test; reads in drill-reads.js |
| B-111 / B-125 | kept (fixed by W1-LADDER) | The new compose keeps the best constant at ≤ 4 of 8 on every drill set and checkpoint. | ladder-constant-test 164/164 |
| B-197 | n/a here (fixed W1-WIRE) | Untouched: `postflop-club-drills.json` is not rebuilt by this lane. data-invariant-test still passes. | data-invariant-test PASS 1036 |
| B-095 | not done | Typed answers are optional in the brief; skipped. | — |

Counts:
- 24 fixed (3 of them "kept" or "decided")
- 1 partial (B-108)
- 1 not done (B-095, optional)
- 1 n/a (B-197)

## Teach-back (stage-1 player, fresh-club profile, first five rungs)

How it was walked:
- In the browser (`/tmp/w2c/walk2.mjs`, kit `openApp({profile:'fresh-club'})` on this worktree's server).
- He answers every drill and checkpoint item using only the rung's literal rule. The followers are in `tools/heal/teachback-test.js`.
- Result: all five rungs passed 8/8 on drills and on the checkpoint, and the next rung opened each time. The record is in `teachback-walk.json`.
- The gate is `node tools/heal/teachback-test.js`, which `rebuild-all-data.js --check` also runs. It checks attempts 1 and 2 of each checkpoint, the whole pool, and the next rung.

| Rung | The rule he takes away | Holds on its checkpoint? | Holds on the next rung? |
|---|---|---|---|
| 1 Know what you have | "Name your best five cards made with your own cards: nothing, draw, weak pair, decent pair, strong (top pair good kicker / overpair), very strong (two pair with both cards / set), monster (straight, flush+)." | Yes, 16/16 (pool 34/34) | Position has no hand, so it does not apply. On its first use (outs), "a draw" = has outs: 16/16. |
| 2 Know who acts last | "After the flop: small blind first, then big blind, around to the button last. Last is worth chips." | Yes, 16/16 (24/24) | Hands to play: no hand that an earlier seat raises is folded by a later seat, 52/52. |
| 3 Which hands to play | "Folded to me: raise what my seat's list says, fold the rest." | **Failed at first:** 9/16. The CO/BTN lists ended "plus suited connectors and more", so J-10s, Q-Jo and J-9s were unreadable. **Fixed:** the lists now name every raise (`chartWords`). Now 16/16 (52/52). | Outs has no preflop spot, so it does not apply. |
| 4 Count your outs | "Flush draw 9, open-ended 8, gutshot 4, flush + open-ended 15; x2 one card, x4 all-in on the flop." | **Failed at first:** a flush draw + gutshot is 12, not "about 15". **Fixed:** the idea and rule now say 12, and "count each card once". Now 16/16 (32/32). | Who's who has no draw, so it does not apply. On its first use, light-call draws: **failed at first** 9/21. x2 alone folds A♥5♥ on K♥8♥3♣ against a 20% price, but the counted answer is call (25%). **Fixed:** light-call adds the next layer, "+3 outs per card of yours above the board", in the rung, the rule and every why. Now 21/21. |
| 5 Who's who | "Hands played + bets or calls = the type; a read of 4 in 10 or less = table average." | Yes on the checkpoint, 16/16. **The drill pool failed:** "4 hands in 10, raises" = regular, while the text said regulars play "few" hands. **Fixed:** the text gives hand counts (many = 6+ in 10; casual = 3 to 5, calls; regular = few or some, raises instead of calling). This matches the rules registry, TYPE_WHY and the Concepts card. Now 28/28. | Light-call: every bettor is named with a who's-who type, 28/28. |

Also fixed from the walk:
- The sizing example read "Our read: Station calling station 7 in 10". The seat label is now "The other player".
- `card.position` now carries pre.seat's rule ("Play fewer hands from early seats and more from the button..."), so there is one wording.

## Send-back (overseer, legibility) — done

| Ask | What changed | Proof |
|---|---|---|
| 1. One rule box per rung; intro ≤ 2 sentences; method as ≤ 4 short steps; then the worked example | Each rung in `RUNGS` now has `rule` (one id), `intro`, an optional `key` (short definitions, e.g. the 7 hand classes, the outs counts, the 5 player types), and `steps` (≤ 4, ≤ 70 chars), shown as "How to work it out". The steps fold at stage ≤ 1 only past 240 characters; none are that long now. `cardBodyHTML` renders exactly one `ruleBoxHTML`. `idea` (the hint coach's definition) is built from intro + key, so there is one source. Light-call's box is now `price.call`. Pot-control has a new `rung.pot-control` rule (49 rules now). | curriculum-test: one rule box per rung, intro ≤ 2 sentences, ≤ 4 short steps, short key lines; run8-ladder-test now requires exactly 1 rule box; shots/x01-card-post-light-call.png, 02-card-floor-hand-class.png |
| 2. Floor note said once; each row's second line is its rule in ≤ 8 words | The floor header reads "The basics: every rung above needs them. Not priced on their own." Each row shows `short` (≤ 8 words), plus a value line only where there is one. | curriculum-test (≤ 8 words, floor note said once); shots/16-ladder-after.png |
| 3. Ladder intro is one line | "The basics first, then the rungs that win money." | shots/16-ladder-after.png |
| 4. ≥ 4 more sizing items | A seeded harvest of 120 more river boards (no flush possible) adds up to 4 pairs per board with distinct hands. Sizing went from 18 to 28 items, and its checkpoint pool from 8 to 14. A retry now brings 6 unseen spots. The floor build takes about 150 s (was 70 s). | curriculum-test: sizing retry ≥ 4 unseen |

## 2. Files touched outside the lane

| File | Why |
|---|---|
| `js/club-post-ui.js` | The Ladder screens: tiers, preview, rule boxes, pledge, misses, pre-answer screen. It is the Ladder UI, but PLAN lists `ladder-ui.js`. |
| `js/club-post.js` | Small hunk: `rankedLeaks`/`topLeak`/`drillTop` skip unproven rungs (B-243). |
| `js/rulebook.js` | New. It reads `data/rules.json` (W2-DECIDER) when present, else `data/rules-curriculum.json`, and DECIDER wins on shared ids. |
| `js/rung-value.js` | New, generated by `tools/build-rung-value.js`. |
| `css/style.css` | Appended panel-only classes (`.rung-tier`, `.rule-box`, `.pair-cue`, `.misses`, `.pledge*`, `.rung-chart`). No table layout. |
| `sw.js` | Added the 4 new files to FILES. **CACHE is not bumped:** the overseer bumps it at ship. |
| `tools/run8-ladder-test.js`, `tools/run7-lessons-test.js`, `tools/concepts-test.js`, `tools/heal/ladder-constant-test.js` | Updated to the dependency-ordered ladder (floor/upper rungs, merged items, choice items, previews). |

## 3. Tests

| Command | Result |
|---|---|
| `node tools/heal/curriculum-test.js` | PASS 239/239 |
| `node tools/heal/teachback-test.js` | PASS (15 groups) |
| `node tools/heal/rebuild-all-data.js --check` | ok: rules 48, floor 256, club-post 182, rung values; both gates pass |
| `tools/heal/` tests: constant-policy, data-invariant (1036), grade (80/80), hand (286/286), ladder-constant (164/164), ledger, pool-gate, pool-target (138/138) | all PASS |
| `node tools/run8-ladder-test.js` | ALL PASS |
| `node tools/run8-drills-test.js` | FAILED 2: only the 2 known strict re-price failures ("10 random spots re-priced ... strict", "24 random spots (fresh seed), strict"); spot 152 deviates 17.6 BB, a pre-existing W3-DEPTH/pool item |
| `node tools/run7-lessons-test.js` | OK |
| `node tools/rules-test.js` | 109 passed, 0 failed |
| `node tools/concepts-test.js` | 88098 checks, 0 fails |
| `tools/table-shots.js` | not run: no table or sizing layout changed (panel screens only) |

## 4. Risks and decisions

- Sizing pool: fixed in the send-back (checkpoint pool 14, a retry brings 6 unseen).
- **Hands to play uses the Balanced 8-max chart.** The pool's vs-this-table preflop answer is implausible (W3-DEPTH should look at it). The rung says "Balanced" on every answer.
- **The rules registry has two homes.** `data/rules-curriculum.json` carries 20 copies of W2-DECIDER rules, so the curriculum runs without DECIDER. When DECIDER's `data/rules.json` lands, `rebuild-all-data.js` folds the curriculum rules into it, and DECIDER wins on shared ids. Check after merge that the DECIDER versions of `rung.*`/`price.*` still match the rung texts: curriculum-test covers this.
- **Stage shim.** The app imports `./stage.js` (W2-CLIMB) dynamically. It is absent in this tree, so the request 404s and there is no gating. The same goes for `data/rules.json`. These are the only console 404s in the walk.
- **Hand-off to W2-SESSIONS:** `P.leakSet(items, drills, leakId, seed, n)` composes a leak set under the same constant/pair rules.
- **Hand-off to W2-DECIDER:** the card ids for range and nut advantage are `rangeadv`, `shape`, `combos` (plus `texture`, `handaction`).
- **Light-call's +3 outs per overcard is a heuristic.** It is checked against the counted answers on all 21 light-call draw items. A board where the overcard pair is not best (a paired or flush-complete board) could break it. Its `stopsWhen` boundary names calling stations and later streets, not this case.
- **Teach-back followers are literal parsers of the item text** (tools/heal/teachback-test.js). A new item wording may need its follower extended. A follower miss is a test failure to read, not proof the rule broke.
- B-095 (typed answers) was skipped: optional in the brief.
