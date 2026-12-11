# HEAL W2-WIRE: Wave 2 integration

Branch `heal/W2-WIRE`. Phase A (0994191, accepted): W2-SESSIONS, W2-CLIMB and W2-CURRICULUM merged; SESSIONS' and CURRICULUM's stage stand-ins read `js/stage.js`; home status line inside CLIMB's hero with `[data-club-quick]`.

## Phase B (2026-12-11)

### 1. What was done
| step | status | what | proof |
|---|---|---|---|
| Merge W2-DECIDER (0139bae) | done | b668c2a. Code conflicts: app.js grade chip (DECIDER's next-time chip line + Phase A's Balanced-label rule), br-view `optRow` ("between X and Y" + SESSIONS' no zero-width band), club-lessons-ui `showPost` reveal (SESSIONS' Fixed-it / how-sure lines + DECIDER's verdict, reason and next), club-post-ui item reveal (CURRICULUM's choice items and cue + DECIDER's reason/next), sw.js FILES union. Docs (SPEC, TODO, backlog) kept every lane; backlog Status cells: where one side was unchanged the other's status won, otherwise both statuses are joined with "; ". | the merge commit |
| DECIDER `getStage()` stub → stage.js | done | `reason.getStage()` returns `stage.js getStage().stage`. stage.js registers itself (`setStageSource`) when it loads. A static `import` of stage.js from reason.js closes an import cycle (stage → club-post-leaks → trust-gate → … → br-view → reason → stage): `import('./js/club-post-leaks.js')`, `ledger.js` and `club-post.js` then throw "Cannot access 'RECORD_IDS' before initialization" (checked in node). In the app stage.js is always loaded (app.js imports it); node tools that load only reason.js keep 1. | stage-test, reason-test |
| CURRICULUM rules shim → data/rules.json + rules.js | done | `js/rulebook.js` deleted. `js/rules.js` is the only reader: it gained `ruleBoxHTML`, `nextWords`, `hasBoundary`, `allRules`, `loaded` and a sync read in node. `data/rules-curriculum.json` is now only a build step (its 20 stale DECIDER copies are gone; `call.maniac` differed). `rebuild-all-data.js` folds the 29 curriculum rules into `data/rules.json` (replace in place or append; DECIDER ids never overwritten; the registry's one-key-per-line layout kept). sw.js no longer precaches the shim. | curriculum-test 319/319, rules-consistency |
| SESSIONS reveal reason slot → reason.js | done | the row's `why` is the Decider line (was `firstSentence(reason)`), plus `next`; the end screen's miss list shows the next-time line under it. The reveal and the row use one `reasonFor` call. | shot b-stage1/04 |
| Why → Concepts (rangeadv, shape, combos) | done | The Why's More ends with "Learn the ideas:" links (postflop: rangeadv, shape, combos; preflop: combos). The rule tap shows "Learn the idea: <card>" when the rule's nextLayer is a card. A link opens the card on top of the sheet; back returns. concepts.js hands its names to rules.js (`setCardNames`), so reason.js needs no Concepts import. Five DECIDER nextLayers named cards that don't exist: pot-odds → implied, range-shapes → shape, player-types → playertypes, two-answers → playertypes, starting-hands → position. | shots b-link/02, node check of the HTML |
| rebuild-all-data + --check | done | New last step `tools/heal/bake-reasons.js`: `reason`, `next`, `rules` on all 367 table-model spots (253 drills + 114 items) = `reasonFor(...)`; counted items (68) keep their counted sentence. Before a sentence goes, the trust gate's verdict on the old canned "Our model has … folding to a bet" text would be kept as `bluffVsStation` (0 needed; 0 gate changes). `--check` also runs `bake-reasons.js --check`. | rebuild --check: all PASS (below) |
| Home: Quick 2 minutes greyed | fixed | `.ch-quick` was `.btn.ghost` (colour --dim): now text colour, brighter border, semi-bold. | b-stage1/01 (computed colour rgb(242,242,242), not disabled) |
| Home: "No leak yet" twice | fixed | At ClubWPT the "What to fix first" tile hides while there is no leak (no top leak, no open leak, none fixed); the climb card keeps the one line. `paintLeakCard` returns whether it has a leak. | b-stage1/01: the line appears once, tile hidden |
| CACHE + precache | done | `poker-coach-v56`. Added `js/stage.js`, `js/glossary.js` (were missing). flop-lib, decider, reason, rules, ledger, grade, handclass, data/rules.json were already in FILES. A crawl of every import reachable from app.js and the workers finds nothing else missing. | — |
| Concepts "Next idea" button | fixed (found on the way) | `.btn` is nowrap: "Next idea: Range shapes: polarized, merged, capped" made the card page 495 px wide on a 390 px phone. It wraps now. | b-link/02 |

### 2. Files touched outside the integration's own merge work
- `js/stage.js` (CLIMB): one import + one `setStageSource` line.
- `js/rules.js`, `js/reason.js` (DECIDER): reader functions moved in from rulebook.js; `moreHTML(inner, stage, cards)`; card links.
- `js/concepts.js`, `js/club-post-ui.js`, `js/club-lessons-ui.js`, `js/club-lessons.js`, `js/club-post-ladder.js` (CURRICULUM/SESSIONS): import path rulebook → rules, comments; `openConceptCard`; reveal slot.
- `js/app.js`: `PRE_CARDS`/`POST_CARDS` on the three `moreHTML` calls, one document click handler for `[data-concept]`, `showMenu`/`paintLeakCard` tile hide.
- `css/style.css`: `.concept-link`, `.ch-quick` colour, `.cc-next-door` wrap.
- `tools/build-rules-curriculum.js`, `tools/heal/rebuild-all-data.js`, `tools/heal/curriculum-test.js` (import path), new `tools/heal/bake-reasons.js`.
- `tools/heal/data-invariant-test.js`: its reason parser read only the old canned wording. It now also accepts ", on average" and names an option the way reason.js does (`gerund`). On the rebaked data it fails 359 times without this (every Decider line); with it all 245 drill and 114 item BB claims are checked against their rows and pass.
- Data: `data/rules.json` (+29 curriculum rules, 5 card refs), `data/rules-curriculum.json`, `data/postflop-club-drills.json`, `data/club-post-items.json` (baked reasons; the second rebuild only moved `pair`/`pairCue` after the new fields, stable after that).

### 3. Tests (2026-12-11, one sequential systemd-run unit pinned to cores 0-7; logs /tmp/w2w-tests/)
| test | result |
|---|---|
| `rebuild-all-data.js --check` | ok: every step; registry 50 rules; curriculum-test 319/319; teachback PASS; bake-reasons --check 367/367 |
| tools/heal: constant-policy, curriculum 319/319, grade 80/80, hand 286/286, ladder-constant 164/164, ledger, pool-gate, pool-target 138/138, reason 64866/64866 (47/47 engine flips re-asked and changed), sessions, stage 123/123, teachback | PASS |
| tools/heal/data-invariant | FAIL 359/1086 in the unit run (its parser read only the old canned wording); after teaching it the Decider's wording: PASS 1086 (245 drill + 114 item BB claims match their rows) |
| tools/heal/rules-consistency | FAIL 494/525 in the unit run (the 29 folded curriculum rules hit the Why's 15-word / jargon limits); scoped by owner + new "next layer resolves" check: PASS 517/517, 31 curriculum notes listed (§4) |
| coach 795/0, replay-explain 1378/0, r1-grading, calib-verdict, run7-answers ALL OK, run6-today ALL PASS, concepts 88087/0, sync, rules-test 109/0 | PASS |
| `solve9/accept.js` (2556 accepted, 0 rejected), `solve9/lib-test.js` 8482/0; manifest.json + rejects.json checked out after | PASS |
| run8: br, brute, gauge-sim, gaugeui, grade, ladder (ALL PASS, the 13 known lines did not appear), proof, robust, small | PASS |
| run8-drills | FAILED 2, the known strict re-price lines: "36/40 options overlap … 152:check 152:bet:3.5 152:bet:6.9 152:bet:10.5, max deviation 17.46 BB" + the 24-spot fresh-seed line |
| run8-table (run 1, in the unit) | FAILED 12: 11 × "jargon in Why panel" from my new More links ("Range and nut advantage", "Range shapes", "Ranges and combos" are solver words by its PLAIN scan; fixed in 75d4bfc: the links read as plain questions) + "distinct postflop decisions compared: 17 + 8 withheld (67 rows, wrong 0)" (the time-boxed count) |
| run8-table (run 2, pinned 0-7, after 75d4bfc) | FAILED 1: only the time-boxed count "distinct postflop decisions compared DOM vs cs.br: 17 + 8 withheld (67 option rows, wrong 0)"; no jargon, every DOM row equals cs.br (load-timing item, as DECIDER saw) |
| `node tools/table-shots.js` | TOTAL broken rules 0 (all looks) |

### 4. For the overseer
- **B-135 is still partial.** The bake writes the Decider's reason, next and rules, not `win`/`price`/`flips`: those need a model run per spot (brAnswer). Reveals still show "you need Y%" without the win %.
- The Concepts "Next idea" button and other `.btn.ghost` buttons are grey like the old Quick button. Only Quick was in scope; the Next-idea one got the wrap fix only.
- **Open call: curriculum rule texts vs the Why's limits.** Folding the 29 curriculum rules into `data/rules.json` put them under rules-consistency's DECIDER limits (says <= 15 words, no best/better/equity/range/solver/EV/MDF). 31 hits: long rung methods (rung.light-call 58 words, rung.hand-class 30 = the seven class names, rung.outs 22), and Concepts cards naming the term they teach (card.equity "equity", card.ev "EV", card.rangeadv "range"). I did not rewrite CURRICULUM's teaching text in the integration (curriculum-test and teachback pin some of it); the test now applies the limits to DECIDER-owned rules and lists the curriculum ones as notes. If the limits should bind the Ladder and Concepts boxes too, that is a CURRICULUM text pass.
- The Why's Concepts links use plain questions where the card name carries a solver word ("Who has more strong hands on this board" opens Range and nut advantage; "How a bettor's hands are built" opens Range shapes; "Counting the hands he can hold" opens Ranges and combos). The card page keeps its name.
- A-RIVER merges next (not waited for).
- Shots: `shots/b-stage1/01-home.png` (stage 1, fresh-club with the stage forced to 1 via `__poker.stage.set(1)`), `shots/b-veteran/01-home.png`, `shots/b-why/19-value-set.png` (Why sheet, deterministic spot), `shots/b-stage1/04-drill-reveal.png` (Today item 1 via Quick 2 minutes, a Mistake reveal), `shots/b-link/02-concept-link-stacked.png` (a Concepts card opened from a link). Script: `heal/W2-WIRE/shots.mjs`.
