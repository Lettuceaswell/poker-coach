# TODO: toward a top-quality NLHE solver

> **2026-12-05 audit:** `AUDIT-2026-12-05.md` lists 25 shortfalls vs CLAUDE.md and the top 5 by ROI (river model, no unbelieved answers, pull losing lessons, held-out check of Levi, phone check). Read it before picking work.

Ranked by leverage. The goal: answers you can trust like GTO Wizard's, computed on Levi's own machines at no cost, and fast on his phone.

## HEAL (paused 2026-12-09): resume from heal/HANDOFF.md
Wave 1 is live (v55). Steps 1-5 below are in order; detail in heal/HANDOFF.md, plan and decisions in heal/PLAN.md, builder rules in heal/BUILDER.md.
1. Finish W2-DECIDER (branch heal/W2-DECIDER; its NOTES.md lists where it stopped).
2. [x] W2-WIRE: merge W2-SESSIONS 9679e78, W2-CLIMB 5505447, W2-CURRICULUM 340fa79 and W2-DECIDER; swap the stubs; run tools/heal/rebuild-all-data.js (Phase B done 2026-12-11, heal/W2-WIRE/NOTES.md; A-RIVER still to merge).
3. Ship Wave 2 after the tools/heal gates, the solve9 accept/lib-test, LOG tests and table-shots at 0 breaks. Message the solve9 session before pushing.
4. Wave 3: W3-TABLE, W3-SAFE, W3-DEPTH (PLAN section 4). DEPTH must respect tools/solve9/accept.js protections.
5. Final verify pass, then rebuild swarm profiles and known-issues and write the Round 04 launch line.
Open partials: see tester-swarm/backlog.md rows "partial HEAL/..." and heal/HANDOFF.md "Known open points".
## HEAL W2-CURRICULUM follow-ups (2026-12-09)
- [ ] W3-DEPTH: the vs-this-table preflop answer for "folded to you" spots is implausible; hands-to-play teaches the Balanced chart until it is fixed.
- [x] After W2-DECIDER merges: run `node tools/heal/rebuild-all-data.js --check` (W2-WIRE 2026-12-11: 50 rules in data/rules.json, curriculum-test 319/319, bake-reasons 367/367).
- [ ] B-108 rest: orbit calibration (calib-coach.js) and drill-coach "Worked here" show the answer's numbers before he answers (W2-DECIDER files).
- [x] sw.js at ship: bump CACHE (W2-WIRE: v56).
- [ ] Light-call "+3 per overcard" can mislead on paired or flush-complete boards; add a boundary item if one turns up.
## HEAL W2-DECIDER follow-ups (2026-12-09)
- W2-CURRICULUM: rebuild baked drills/items so they store `win`, `price`, `flips` (W2-WIRE baked the reason/next/rules from `reasonFor`: tools/heal/bake-reasons.js; `win`/`price`/`flips` still need a model run). Until then the reveals compute the line at reveal time without a win % (strength proxy) and the baked `reason` strings (some still "bet thinner") are no longer shown.
- [x] W2-CLIMB: replace the `getStage` stub in `js/reason.js` with `js/stage.js` (W2-WIRE: stage.js registers itself via setStageSource).
- Preflop BB price: verdicts say "No BB price for preflop yet" until preflop option values exist.
- 6-max postflop Why (non-club) keeps its old layout; only the club sheet has the head + More.

## HEAL W1-LEDGER follow-ups (2026-12-09)
- Over-fold (`club-post-over-fold`) has no drill spots. Drills aim at the first ranked leak that has drills, and the home button says "top drillable". Build over-fold drill spots: flop/turn bets where the table answer is call.
- B-112 rest: the warm-up end screen (club-lessons-ui.js finish) should count "postflop without a mistake (K best)" like Progress and Stats, with preflop on its own line.
- [x] W2-CLIMB: home wording and layout on top of the ledger (`LEDGER.summary`, `barText`, `skillOf`): built (climb strip, one line per question).
## HEAL W2-CLIMB follow-ups (2026-12-09)
- W2-SESSIONS: write `fixed: [{id, leak, day}]` (last 30) into pc-club-post-sched-v1 when a scored right answer follows a miss on the same item, and optionally export `practiceOf(leak)` -> {n, ok, base:{policy,k,n}} (first-sight answers with one-button counts). Home already renders both (B-240).
- W2-CURRICULUM: concepts.js reads `stageGates().concepts` ('basics' at stages 0-1: start at hand strength, position, the price; MDF later); the 6-max Ladder tile (ladder-ui.js refreshHome) still says "0 done · checkpoint: 6 of 8" (B-172 there); placement in `CPL.state()` (B-241: closed leak passes its rung; the home tile already unions it).
- W2-DECIDER / W3: read `stageGates()` for Balanced mix lines (stage 2+), both answers with BB per option and sizes (3+), and use `defineTerms(html)` on Why/answer text.
- W3-TABLE: B-128 real ClubWPT orbit counter (ClubWPT has no auto orbit review yet), whose turn / which seat on the table itself (B-077 table half).
- Glossary: a phone check of how many dotted words a stage-1 reader tolerates on one card (speculative: underline every occurrence vs the first per card).

## ClubWPT flop library (solve9, 2026-12-09)
- [x] sw.js at ship: add `js/flop-lib.js` to FILES (in FILES; CACHE v56 at W2-WIRE) (app.js imports it at boot); the library files themselves are runtime-cached by the existing network-first handler, no precache needed (manifest optional).
- [ ] Rake-aware postflop solver (5% cap 6 BB at terminals; JS + WASM kernels + parity tests); then re-solve the library under a new spec hash.
- [ ] More flops per line: one night covers ~5-8% of each line's flops; exact hits are a few % of hero heads-up flops. Keep running nights on the same plan (runners skip finished files), or solve the top lines to 100% first.
- [ ] Re-solve rejected files (mostly SB-BB limped pots: wide ranges, 100 s is not enough) with a longer budget under a new runner flag; write-once means a new spec or a side directory.
- [ ] Library answers for turn/river: the live turn solve narrows from the live flop solve; with a library hit the flop answer and the live flop solve can differ slightly (both converge to the same game).
- [ ] Preflop-8 oddity seen in the library: BTN flatting UTG1 has almost no 99-TT/suited connectors, so on T92 UTG1 leads all-in 28% (a correct answer to a strange range). Check the 8-max flat ranges (audit thin coverage, solve-audit item 4).
- [ ] app.js ClubWPT game rake is { 5%, cap 8 BB }; the spec now says cap 6 BB at 0.05/0.10.

## Drill reads (2026-12-08, Levi playtest)
- [x] v52: drills show the table model's read before he answers.
- [x] v53: one read per opponent from the engine (poolbr readsFor: type, odds, a sure group, the action that moved it most), shown in drills (compact, one line, before the answer; "Why we read X that way" after) and in the live table's Why panel. Reasons name the seat with "probably" when the named type is under 6 in 10, a group ("a passive player") when only the group is sure, and each type's own trait. Drill reasons rebuilt from stored prices + stored close flag (tools/add-drill-reads.mjs). Ladder reasons use the line's words ("a loose player"). Cards shrink / panel nudges so hole cards never start under the answer row. Test: `node tools/reads-test.mjs`.
- [ ] Read-the-table quiz vs shown reads: the Why panel now names a seat's likely type, which can give away a later quiz question about that seat and skew `pc-reads-v1` hit rate / Brier. Fix idea: the quiz skips seats whose read was shown in the current orbit window.
- [ ] Some "mostly from" actions read odd to a player ("calling station ... mostly from raising preflop"): that is the model's real update (fish raise more than the prior expects); revisit when the pool model's preflop is re-tuned.
- [ ] Pre-existing: run8-drills-test re-price fails on spot 125 (call vs raise ~26 BB off the stored value; fails on unchanged main too). Re-price or drop spot 125.

## Tester swarm Round 02 (2026-12-08): 99 new items from 24 runs

Full detail: `tester-swarm/backlog.md` (B-096…B-194). Report: `tester-swarm/rounds/round-02/report.html`. 27 DECISIONs wait for Levi. Fix first, in order:
- [ ] B-007 (regressed, S) leak sentence tie case and drill habit line fall back to "bet or raise one pair too big"
- [ ] B-014 (regressed, S) data/postflop-club-drills.json still holds 9 "A maniac rarely bluffs" reasons; fallback wording
- [x] B-096 (DECISION, L) bots and the "vs this table" model fold the turn 74-90% (bots.js:18-19,101; poolbr.js:350)
- [ ] B-097 (DECISION) light-call leak counts only fold-is-right spots: blanket folding closes it; over-folds book nowhere
- [x] B-098 (DECISION) trust gate one-sided (trust-gate.js:9-10) · HEAL/W1-POOL (ledger hook for gradeWithheld still to wire, see heal/W1-POOL/NOTES.md)
- [ ] B-099 (DECISION) mistakes outside the 7 leak types count as right in Progress (progress.js:24)
- [ ] B-100 (DECISION) close rule unreachable when the first 20 were ~50%+ right (leakstate.js:29)
- [ ] B-101 (AUTO) a 1 BB bet is graded as the nearest size, up to all-in (no distance limit)
- [ ] B-102 (AUTO) Progress headline is the latest day only, captioned as all-time (progress.js:136,151)
- [ ] B-103 (AUTO) the "before" window re-splits until 40 chances (club-post.js:121-125)

## Tester swarm Round 01 (2026-12-07): 95 items from 24 tester runs

Full detail (root cause with file:line, testers, effort): `tester-swarm/backlog.md`. Report: `tester-swarm/rounds/round-01/report.html`. Ranked by ROI; B-001…B-009 pinned (data loss, wrong grades, ClubWPT-blind screens). Mark items fixed in backlog.md with the commit.

### AUTO: fix without asking (50)
- [x] B-001 (blocker, S) Restore overwrites ClubWPT play without asking (data loss); sync uses the same check · fixed R1-fix d680ba4
- [x] B-002 (blocker, M) A damaged or partial backup is accepted and can leave the app permanently blank · fixed R1-fix be20bff
- [x] B-003 (major, M) "Close" is decided for the whole spot, so a clearly worse choice is graded Good / "either is fine" · fixed R1-fix 300a920
- [x] B-007 (major, M) The postflop leak sentence blames him for bluffing or betting one pair too big when he only called · fixed R1-fix 0894dbc
- [x] B-008 (major, S) Double-tapping Call/Check/Next arms a pre-action that later acts for him and is logged as his own decision · fixed R1-fix 8c1de1a
- [x] B-009 (major, L) Screens that ignore ClubWPT play: Review, Report, Progress, Analysis Leaks/Stats/Range, Today tile, settings footer, leak "Where it happened" · fixed R1-fix 62a26fe
- [x] B-011 (major, S) "Drill this leak" ignores the leak (preflop leak opens postflop drills); Drills tile "that leak" names nothing · fixed R1-fix 03033ce
- [x] B-012 (major, S) Top-leak card prices a leak, shows before → now, or calls him clean from 1-3 spots · fixed R1-fix 1cf4734
- [x] B-014 (major, S) Why text contradicts itself ("A maniac rarely bluffs", station "raises the river" after a plain bet, gap vs a different option) · fixed R1-fix 528ae5e
- [x] B-015 (major, S) Last hand's or street's grade stays over the new cards; game switch leaves stale coach line, home tile and slams the sheet · fixed R1-fix 2f3287a
- [x] B-016 (minor, S) Progress postflop rows: one red for better/flat/worse, unlabeled "100% → 100%", no n or spots-to-verdict · fixed R1-fix 940d196
- [x] B-018 (major, M) Missed spot returns 2-4 times in one session, unchanged and scored; missed postflop drills don't come back on later days · fixed R1-fix 1a0d7f8
- [x] B-020 (major, S) In "After I act" mode he can't open the Why for the decision he just made · fixed R1-fix 925e1f8
- [x] B-021 (major, S) Unreached spots show a flat 33/33/33 mix as if solved, and review grades against it · fixed R1-fix d8083f2
- [x] B-022 (minor, S) Why bullets that don't fit the spot ("Price: need 40%" when nobody bet, limper bullet in 3-bet pots) · fixed R1-fix 1982d27
- [x] B-023 (minor, S) "vs this table: none yet, showing Balanced" repeats the same bar twice plus "nothing to compare" on every step · fixed R1-fix 0f7bee4
- [~] B-025 (minor, M) Drill, Warm-up and Today end screens are dead ends: no misses, no BB, nothing due tomorrow, cryptic "...: 1" line · partial R1-fix a9ef9bb (6-max Drills have no end-of-set screen)
- [x] B-026 (minor, M) Hands list stops at 80, lumps every ClubWPT hand into "Orbit 1 · in progress", and its totals match neither home nor Stats · fixed R1-fix 262ceac
- [x] B-028 (minor, S) Warm-up promises don't match what is served (4 vs 5 min, 13 vs "12 postflop", preflop items, missing read-the-table refresher) · fixed R1-fix a9ef9bb
- [x] B-029 (minor, S) Home Ladder tile shows the old 6-max ladder ("Turn basics, rung 1 of 13") and never updates · fixed R1-fix 361cc79
- [x] B-031 (minor, S) Coach says "the green option" but no answer turns green in Drills, Quiz or Concepts · fixed R1-fix 3fa278c
- [x] B-032 (minor, S) History filter block takes half the screen; 37-48 px buttons; sort labels wrap · fixed R1-fix a1d5669
- [x] B-033 (minor, S) Red/green dot on hand rows has no legend and can disagree with the result · fixed R1-fix e68ce4b
- [x] B-039 (minor, S) Read-the-table sheet: slider starts at 75% with a 50% floor, question repeats, buttons touch, auto-fold toast covers it · fixed R1-fix 8d70fdb
- [x] B-040 (minor, S) Quiz shows the method and a "worked example" with the same answer before he answers · fixed R1-fix cc9eb98
- [x] B-042 (minor, S) Export downloads only the 10-hand preview, no sizes, stack, rake or spot header · fixed R1-fix d8083f2
- [x] B-043 (minor, S) Drill answer pills overflow ("Raise to 41.3 BB" wraps to 4 lines) · fixed R1-fix a9ef9bb
- [x] B-044 (minor, S) Settings labels mislead ("6-max (default)", "NLHE 5/10") and the sheet has no Done button (half hidden on 375x667) · fixed R1-fix 4f7452e
- [x] B-045 (minor, S) Small copy bugs: doubled full stop, "Nothing due today" twice, Ladder "Mistakes cost 103.6 BB in total" · fixed R1-fix 1efe014
- [x] B-047 (major, S) A red MISTAKE chip doesn't say which answer it was graded against (Balanced vs this table) · fixed R1-fix 0671bea
- [x] B-048 (minor, M) Table text collisions ("close" under size chips, hand name on the position circle, showdown cards cut at the left edge) · fixed R1-fix c0db2f5
- [x] B-049 (minor, S) "Play at the ClubWPT table" after a warm-up resumes the old table instead of a fresh one · fixed R1-fix 8518d17
- [x] B-050 (minor, S) Top-up count rises on every small loss ("11 top-ups" while down 20 BB) · fixed R1-fix 691f68b
- [x] B-051 (minor, S) Stop on item 1 shows "Warm-up done, 0 of 0 right" · fixed R1-fix a9ef9bb
- [x] B-052 (minor, S) Lab flop board sits on "Solving..." 5-15 s with no progress or cancel · fixed R1-fix 8fcf3ad
- [x] B-053 (minor, S) Restore and backup give no summary (counts, time) · fixed R1-fix dfa50b4
- [x] B-054 (minor, S) Your data shows a red sync error and Tailscale jargon before any sign-in · fixed R1-fix ffb112a
- [x] B-055 (minor, S) Analysis opens on an empty Range tab outside a hand · fixed R1-fix 18020f0
- [x] B-059 (minor, M) Lab accepts nonsense input and answers confidently (bet 0/-50, pot <= 0, NaN on 3-way AA) · fixed R1-fix 8fcf3ad
- [x] B-060 (major, M) Replay rows don't show what villains did (no bet sizes, pot, "facing a bet") · fixed R1-fix 9fc3541
- [x] B-061 (minor, M) The table's exploit reasons are canned and contradict themselves · fixed R1-fix e2f1097
- [x] B-063 (minor, S) "New table" in the gear sheet drops the live hand with no confirm · fixed R1-fix ab258aa
- [x] B-064 (minor, S) Analysis Board tab shows another tab's text on slow net · fixed R1-fix 3289f46
- [x] B-065 (minor, S) Replay street rows wrap at 360 px · fixed R1-fix 191eba4
- [x] B-066 (minor, S) Looks polish: felt row does nothing in Paper, TV tile wraps "8-/MAX", hand tag wraps · fixed R1-fix e208262
- [x] B-067 (minor, S) Typed raise box keeps junk/9999 and silently rounds or caps · fixed R1-fix 52e9114
- [x] B-068 (minor, S) "Not trusted here yet" answer still lights a button green · fixed R1-fix 4774c22
- [x] B-069 (minor, S) Replay and coach text contradict the hand ("pair of nines" then "no pair") · fixed R1-fix 3461eb9
- [x] B-070 (minor, S) One tap on the board after a hand skips the result and replay · fixed R1-fix 6e6d23a
- [x] B-071 (minor, S) Drills where every option is within 0.2 BB are scored and teach nothing · fixed R1-fix 3572fe8

### DECISION: Levi decides; "My pick" in backlog.md (24)
- [x] B-004 (major) After B-003, an option whose 95% band still overlaps the pick passes however many BB it loses (Ladder AJ: Call "Right" while Raise is worth 23 BB more). Add a gap rule? → pick: a · fixed R1-fix 9df9478
- [x] B-005 (major) Fast or multiway decisions go ungraded (stored as Estimate) with no warning, so live play barely feeds the leak record. How to handle? → pick: b + c · fixed R1-fix 048b9d0
- [x] B-006 (major) The green "vs this table" pick is not the highest-BB row (softenPick swaps to a safer, cheaper option), and the higher row is graded "not the top choice". Keep softening? → pick: a + b · fixed R1-fix c681cd8
- [x] B-010 (major) Drill items print the leak sentence (and the Hint states the play) before he answers, often for leaks he doesn't have or that don't fit the spot. Change the prompt? → pick: a · fixed R1-fix a9ef9bb
- [x] B-013 (major) Coach defaults to "Always" (app.js:50), so a new player's hands all count as Assisted and no leak appears. Known in AUDIT #1, confirmed open. Change the default? → pick: a · fixed R1-fix bfd6458
- [x] B-017 (major) Home shows two "top leak" cards that disagree (count-ranked preflop "costliest, not yet priced" vs ClubWPT postflop). One list or two? → pick: b now · fixed R1-fix a9f5c4d
- [x] B-019 (major) Ungraded Estimate rows give no verdict even when Balanced says Fold 100% and his equity is 0-8% (40-100 BB call-downs look harmless; Mistakes filter hides them). Flag them? → pick: b · fixed R1-fix 2766e6f
- [x] B-024 (minor) The "worth a small bet" lesson says bet small, but the pick is a pot-size bet and the small bet earns the same as checking. Which wins? → pick: a · fixed R1-fix 1b59336
- [x] B-027 (minor) Home has three doors to nearly the same warm-up (hero button, Today, Warm-up) and two equal primary buttons. Merge? → pick: a (ties to the feature-sprawl item in SPEC) · fixed R1-fix 341593d
- [x] B-030 (major) Ladder rungs don't teach their lesson: rung 1 text says "fold one pair that is not top pair" then folds top pair, and after the trust gate its items are all Fold (8/8 by tapping Fold; checkpoint reuses 7 of 8); rung 2 mostly rewards raising. Fix how? → pick: b + reword ("one pair · fixed R1-fix 78968af
- [x] B-034 (minor) Warm-up answer screen is a wall of numbers with an empty "Balanced" block every time. Trim? → pick: a · fixed R1-fix a9ef9bb
- [x] B-035 (minor) The equity line ("34% vs 31% needed") points one way while the pick goes the other. Keep it? → pick: a · fixed R1-fix 347bcc0
- [x] B-036 (minor) Always tapping Fold/Check scores 6/8 in Warm-up and 11/13 in Today. Add a baseline or rebalance? → pick: a + b · fixed R1-fix a9ef9bb
- [x] B-037 (minor) Estimate answers look certain ("Raise 63, 100%" in green). Style them differently? → pick: b · fixed R1-fix 3a26ad1
- [x] B-038 (minor) Hands has no filters or sort; the useful ones live only in Analysis > History (two lists). Merge? → pick: a (fewer menus) · fixed R1-fix 64c39fb
- [x] B-041 (minor) A new table wipes the long-run result from home and Stats, and the biggest home number is an unframed −880 BB. Add a lifetime/skill line? → pick: a · fixed R1-fix b718aa9
- [x] B-046 (major) Graded rows and the Mistakes list show no BB cost (preflop club rows have no EV). How to price? → pick: c now · fixed R1-fix 48f0522
- [x] B-056 (minor) End of hand names the winner and the gross pot, not what he won or lost. Add a net line? → pick: a · fixed R1-fix 50304a7
- [x] B-057 (major) "vs this table" values look impossible against the pot (+69 BB bluff in a 78 BB pot) and the picks follow them. What first? → pick: a then b (unverified; numbers visibly wrong on screen drive  · fixed R1-fix 14fbdef
- [x] B-058 (major) The postflop leak list has no slot for a calling station's main leak: calling flop/turn bets too light. Add one? → pick: a · fixed R1-fix dab9e32
- [x] B-062 (minor) Library is 6-max only while Export says "8-handed UTG", and their UTG answers differ. Add 8-handed? → pick: a · fixed R1-fix d8083f2
- [x] B-072 (minor) Read-the-table gives a free RIGHT (same lineup, 4 of 7 seats are the asked type). Change the question? → pick: a + b (calibration training needs a base rate) · fixed R1-fix 3f2175d
- [x] B-073 (minor) The raise sheet covers hole cards and pot while sizing. Show them? → pick: a (keeps the "sheet above the keyboard" rule) · fixed R1-fix ddb6cc8
- [x] B-074 (minor) No way to enlarge text (index.html:5 user-scalable=no, 12.5-13 px review text). Allow zoom? → pick: a now · fixed R1-fix f5e9b64

### PARK: real, not now (21)
- B-075 (minor) Two taps per drill item; zero-width "−24.5 to −24.5" range; landscape hides the action row
- B-076 (minor) Small misc: Players 7 forgotten, Chips unit only at the table, backup mashing saves 3 files, phone Back leaves the app, VPIP/PFR missing
- B-077 (minor) Newcomer jargon and unlabeled controls on the table and in drills (BB, positions, "Balanced", opponent labels, gross vs net EV)
- B-078 (idea) Review shortcuts: "last night's 3 worst" card, next/previous hand in replay
- B-079 (idea) Loose-game review buckets and per-step exploit-vs-Balanced BB diff
- B-080 (idea) One postflop scorecard plus a before → now recap when leaving the table
- B-081 (idea) Export my own hands as CSV
- B-082 (minor) Easy preflop items take postflop slots; preflop reveal shows no BB
- B-083 (minor) No first-run orientation; home opens on an empty leak card; Play drops you mid-hand
- B-084 (minor) Concepts quiz ideas before teaching them; one lucky guess pushes an idea a week out
- B-085 (major) "vs this table" tells him to cold-call JTo/KJo/A6o vs early opens · partial HEAL/W1-POOL: flagged out of line in pool-answer.js; needs the pool preflop re-solve
- B-086 (idea) Ask "how sure?" before drill reveals; calibration curve for drills
- B-087 (idea) Opponent profile should show postflop tendencies and the assumed villain type on the grade line
- B-088 (minor) Library ergonomics: no 13x13 grid, odd order, forgets selection, unlabeled sizes
- B-089 (minor) Library ranges look off (BB 3-bets 77/JTs ~100%, SB limps AA 77%)
- B-090 (minor) Limped hands with money in show "No decisions logged"
- B-091 (minor) Lab is a one-line answer (no per-hand mix, EV, size tree, rake label); node-lock board box not linked, river fixed
- B-092 (minor) Back, reload or browser Back mid-hand throws the hand away silently
- B-093 (minor) Preflop 100% squeeze with A8s graded Mistake, no BB price · HEAL W1-GRADE: wording on the one scale ("Mistake · no BB price"); a real price needs preflop option values from an overnight solve (open)
- B-094 (minor) Lab bet frequency doesn't fall with size
- B-095 (idea) Typed answers for Quiz/Concepts math

### R1-fix follow-ups (2026-12-08, from the fix lanes)
- [ ] run6-today-test fails 5 since R1-fix (passed at baseline): seed-sensitive, the learner's one day-1 miss is repaired in-session so nothing is due tomorrow; schedule.js is right. Make the test plant several misses or assert on a planted one.
- [ ] run8-drills-test 2 strict re-pricing checks fail (pre-existing at baseline): spots 125/202 move up to 26 BB on a fresh seed. Re-price those items with a longer budget.
- [ ] B-025 rest: 6-max Drills and postflop drills are an endless stream with no end-of-set screen (a new feature; pitch via Feature Swipe).
- [ ] B-058 rest: no Ladder rung or priced lesson for club-post-light-call (needs tools/club-post-lessons.js --only club-post-light-call); Review/Report/replay don't read rec.eqGrade yet; tools/build-club-drills.js SHARE has no entry for it; an early decision whose late answer never lands is never equity-graded.
- [ ] B-030: Levi to confirm or veto the maniac call-down Ladder items (beyond the approved pick; claim C4). Drop: delete the mn(...) lines in tools/build-club-post-items.js, run it with --equity-only.
- [ ] ClubWPT Progress shows a "Personal best" line the review lane added unasked (gated by noise.bestGain); pitch it via Feature Swipe or remove.
- [x] Pool model (B-057 b) · HEAL/W1-POOL retune + equity continuation: villains call as equity vs random hands, so "station" seats fold most turn bets and turn bluffs price at 0.8-1.0x pot; hero continuation never narrows on later aggression. Needs a pool-model change (pool-stats/gauges are frozen).
- [ ] Pool model (B-061): pool openers fold more to a 3-bet than Balanced (UTG1 49% vs 39%), against the calling-station story.
- [ ] Frozen v2 reach "report" check expects one Total per report; Report now has one per table and answer kind, so that gauge may score lower (not edited).
- [ ] tools/orbit-nav.js binds a fixed port (8776): parallel runs collide.
- [ ] mw-cbet has only 8 clear checkpoint items (a retry shows the same 8).

### Swarm harness: open items H-006…H-011 in `tester-swarm/backlog.md` (rebuild profiles after fixes, local sync server run, offline run, orbit review check, real-iPhone checklist, 12-browser cap)

## Table v2 follow-ups (2026-12-06)
- Check on the real iPhone 17e: the keyboard opens on the up arrow, the sheet sits above it, typing 7.5 then Go raises. Only simulated so far.
- Short phones (375x667): left/right seat pairs overlap by a few px; fine on 390x844 and bigger.

## Sync follow-ups (2026-12-05)
- Merge instead of ask when both devices changed (union of hands by id, newest settings) once real conflicts show up in server history.
- "Older copies" list in Your data to restore any of the last 30 server copies.
- Optional: Tailscale Funnel so the phone syncs without the Tailscale VPN on (needs internet-grade auth review first).

## Ladder follow-ups (run 8, w-ladder)
- Thin value and call-down-vs-maniac lost in the paired sim while the BR engine picks bet / call for the hands shown. Find why (the sim spot filter uses equity vs a random hand; the BR uses the posterior): re-define the sim spots from the BR posterior and re-price, or reword the rungs.
- No-bluff-station is only 132 spots in 200k hands; make spots denser (start the sim from the river) to tighten the CI.
- Rungs have 12-16 hand-built items each; grow them from live club records once postflop drills carry real spots.

## Concepts follow-ups (ranked; detail in CONCEPTS.md)
- Tap a concept word on the coach's Why card, board read or grid to open its card.
- A personal "why" from his own leaks on the back of a card (MDF card: "you folded here Tuesday, 4.5 BB").
- Measure transfer: does the leak tied to an idea get cheaper after its meter turns Strong?
- Grow the judgment banks (range advantage, shapes, mixes) before adding ideas; then geometric sizing, thin value, protection, overbets.
- "When it lies" cards: the right choice is usually the longest one (a tell). Rewrite fakes to match its length, or trim the lies lines.
- Concept meters on Progress and the desktop overview; fit the schedule to his own hit rates after a few hundred reviews.

## Desktop follow-ups
- Multi-core live solving: split one DCFR solve across N workers (by hand chunks per iteration, SharedArrayBuffer needs COOP/COEP headers, which GitHub Pages cannot set, so use message passing) or run flop/turn variants in parallel. This is what would make the EliteBook/BigOma clearly stronger than the phone.
- A speed stat for drills (median seconds per answer, per spot type) next to accuracy.

## UI follow-ups (from the 2026-11-28 UI pass)
- Confirm on his iPhone 17e that the table now ends above the home bar. If his web view is shorter than the screen (the black strip in his 10:08 screenshot), a band may show at the bottom; a screenshot settles it.
- The pot-flying chip still shows the full pot (it can read 101.5) while the winner label shows the amount won (+2.5); make them agree.
- 6-max seat spots (`SPOTS[5]` in js/app.js) bunch SB/BB/UTG at the top; with names gone there is room to spread them.
- Keep the home DOM order (tools, lessons, then top/Play/leak) unless the frozen reach crawl changes; see LOG.

## Next step (highest leverage)

**1. Replace the preflop shortcut with real postflop values ("calibrated preflop").**

*Status 2026-11-27: pipeline built and validated; running overnight as `poker-calib` (6-max 4 rounds, then 5/4/3) and `poker-flopdrills`. Morning: follow `tools/score/v2/MORNING.md` (check, `apply.js` gate, re-score with gauge v2). Nothing is applied to `data/preflop-*.bin` until the gate passes.*

*Why first:* every preflop answer, every flop range, and every grade built on them inherits the realization guess, a flat 1.14 / 0.83 adjusted by hand shape. It is the known cause of the SB's 56% limping, the BTN at 46% (vs ~42%) and the BB defending 62%. Pio does it properly by attaching real postflop trees to preflop.

*Plan* (runs overnight on BigOma as `systemd-run` jobs, Node, multicore):
1. Take the most common preflop endings: single-raised pots by opener vs caller (each seat vs BB, BTN vs SB/BB, blind vs blind, limped SB), plus 3-bet pots in and out of position.
2. For each, take the two players' ranges from the current preflop solution and solve heads-up postflop over a weighted flop subset. Use ~30–50 strategically distinct flops (isomorphism-weighted; the standard subset approach) with full turn and river trees on the PC, where memory isn't a problem.
3. Read each hand class's EV share and turn it into a realization table: class × spot × in/out of position.
4. Re-run the preflop MCCFR with that table instead of the flat factors. Repeat 2–3 rounds until the ranges stop moving (fixed-point).
5. Gauges, frozen before climbing:
   - RFI and BB defense against the reference table in LOG.md;
   - SB limp share;
   - heads-up exploitability (it must not get worse);
   - the drift between rounds.

*Cost:* about a day of building, then 1–3 overnight runs. No phone changes: the app just loads new `preflop-*.bin`.

## Status 2026-11-28 (Zenith run 3, ship 1 = CACHE v20)
- Playtest notes (PLAYTEST.md): 1 built (run C identity check not fully proven), 2 built, 3 built, 4 built, 5 built, 6 built, 7 built (Analysis, 8 tabs), 8 built, 9 built, 10 built. Open: confirm 2/3/5 on the real iPhone (430x932, safe-area insets).
- Calibrated preflop: r3n6 rounds 1 and 2 REFUSED by apply.js (numbers in tools/score/v3-calib.md); round 3 MCCFR finishes ~05:11, gate it in the morning (`node tools/calib/apply.js --dir data/calib/r3n6 --round 3`). Flop re-solve night300 MERGED: 125 jobs, 102 solved with exploit <= 3, 23 still skipped (min exploit 3.02), 0 unfinished; 306 spots merged, 1047 spots total (891 flopdrills).
- Three-player river solver built (js/postflop/solver3.js), not yet in the app.

## Next steps after Zenith run 2
- Morning: check the units, apply if the gate passes, re-score (MORNING.md).
- Quiz prompt type (coaching quiz 0/2.25); calibration coaching is 1.35/2.25; reward 2/3.
- Learning gauge: deliberate practice and desirable difficulty sub-scores are 0.
- Library lacks postflop spots by board; node-lock is all-or-nothing; multiway is a labelled estimate; preflop is one stack depth (stacks are postflop only).

## Then

0. **Gauge follow-ups.** Dopamine and desirable-difficulty sub-scores are 0; deliberate practice regressed (leak-spot share in drills); cross-day spaced repetition not built; BB cost in preflop drills is a frequency estimate, not EV.

2. **Measure on a real iPhone.** (Needs Levi: play heads-up flop/turn spots and send the meter readings, or open a hidden `?bench` page I'd add.) This decides whether 4 is urgent.
3. **Limp-aware tree with locked normie ranges.** Add limp branches. Lock the limpers' ranges to the bots' actual limp strategies (node locking) so iso-raise ranges are solved, not approximated. Right now about 47% of 6-max spots are "≈ limper". Gauge: the `mapcheck` exact share rises from ~47–51% toward 90%+.
4. **Phone speed.**
   - Port the solver's hot loops to WebAssembly with SIMD, or compile b-inary/postflop-solver to WASM. Its license is AGPL; our repo is public, so that's compatible if we license to match.
   - Target: depth-limited flop within 1% of the pot in under 5 s, turn in under 2 s.
   - Then bring back the full flop/turn size menu (33/75/all-in).
5. **Pseudo-harmonic action translation and re-solving.** Map off-tree bot bets the standard way (Ganzfried–Sandholm), and re-solve from the actual bet size when it's far off-tree instead of snapping to the nearest size.
6. **Solver-based range narrowing for multiway pots.** Replace the heuristic `narrow()` (bet keeps strong plus some air) with ranges from solved or blueprint strategies.
7. **Three-way postflop.** Move multiway spots from "estimate" to a 3-player CFR solve, flagged with a "no guarantee" label (as GTO Wizard benchmarks it: lock one player, best-respond).
8. **More preflop sizes.** Multiple open and 3-bet sizes, plus 4-bet all-ins, once 1 is in place.
9. **Postflop drills.** *Partly done 2026-11-27: 108 river/turn spots shipped with approximate ranges; flop spots and solve-derived ranges remain.* A library of pre-solved spots (common flops for each preflop line) built on the PC, served like `preflop-*.bin`.
10. **Benchmarks and CI.** A fixed spot set with known published answers. Run it on every solver change and keep the history in `bench/`.
11. **A GTO bot table mode.** Opponents play the solver's strategy, so Levi can test himself against balanced play as well as normies.

## Small, open
- Bundle `data/eq169.bin` or document rebuilding it (`tools/solve.js` rebuilds it if missing, ~45 s).
- The hero's first-hand preflop decision isn't logged while the strategy file is still loading.
- `tools/coach-shots.js` can still flake on timing; harden its waits.

- (x-wasm2) Flop 33/75/all-in menu needs ~1.8x more speed (9.1-9.6 s vs 5.15 s budget): fuse nodeValue+regretUpdate+regretTotals into one WASM node kernel, SIMD-friendly showdown (28% of T1 now), move chance/matvec loops into WASM.

- (ship1b) Ship 1 not on main: re-run the full browser list + `solver-score.js --vetoes` + v2 pair on a quiet machine from ec8a527 (needs ~45 min and free ports 8765/8774; a stale python http.server on 8765 serves this worktree), then `git push origin ec8a527:main`.

- (x-limp2) Limp extension follow-ups: (1) a `.vis` for the extension (visits per new node) so the app can mark thin limp spots as estimates; (2) a third open-limper (LIMPS=3 is 241k nodes, 41 MB raw) or collapse symmetric limp histories; (3) villain-range view for a limper from the locked limp rule (js/ranges.js still uses the rough chen cutoff); (4) re-solve the extension after any calibrated preflop-6 apply (it freezes the base bin); (5) limp spots for 3/4/5-max.

## Zenith run 4 (solver), 2026-11-28: ship 1c
- Shipped to main at 9adee72+docs: gauge v4, WASM SIMD kernels, off-tree re-solve, bench.html, NashConv calib gate (nothing applied: r3n6, 5/4/3 all refused), flop drills 1116 spots.
- Next: x-limp (SB limp extension) and the SB limp share the calib candidates keep inflating; merge back/ship 2.
## Zenith run 4 (solver), 2026-11-28: closeout, ranked next steps
1. Levi: open bench.html on the iPhone, send T1/F1 ms (append to bench/history.jsonl).
2. Retry the open-limp extension (commit 0f1457d, /tmp/xlimp2-salvage) with a worker-side tree build; it hung the app (v2 REACH 15 -> 0).
3. Decide AGPL (b-inary/postflop-solver); until then WASM kernels stay the path.
4. Other session: run js/narrow-solved.js in a worker, then wire multiway narrowing.
5. Calibration: change the realization table (SB limp share rises ~5 pts every round); more minutes alone will not pass the NashConv gate. Also open: more preflop sizes, 33/75/all-in flop menu (9.1-9.6 s vs 5.15 s).
See tools/score/v4-CLOSEOUT.md.

## Zenith run 5, 2026-11-29
- Turn 33/75/all-in menu: T1 menu 2145 ms vs 1782 ms bar. Needs the flop beta/cadence ideas applied to the turn (beta hurt T1 in run 5) or a cheaper turn tree.
- Flop menu 33/75/all-in: validated but not shipped (pt-hud note 6 landing count 19 < 20); next: make the landing count robust or speed the menu flop further, then re-ship.

## Desktop layout follow-ups (2026-11-29)
- Hero row at 1920x1080 is plain, empty space between oval and size chips. Upper side seat labels sit ~7 px from the board at 1366x680.
- "Assisted" tag touches the dot in the docked Hands panel; wide postflop drill grids not checked on desktop.
- Possible: C's gold winner banner and seat ring (branch desk-c, js/desk-table.js) if B's result state feels flat.

## Ship notes (run 6)
- UTG 6-max JTs answer-trust note: the preflop answer for JTs from UTG in 6-max (open vs fold edge) should be checked against the solver chart before he trusts it; not verified in this run.
- v6 serve.session-length (14.9 min vs 8-12) and the leak-share edge (84% vs 85% cap) are Today/drill-plan tuning; the gauge's seeded drill count drives them.

## After run 6 (2026-12-01 morning, shipped as CACHE v35)
- Today's first session is long: default drill pace 9 s makes ~44 drills (~15 min) until his pace is measured. Changing DEF_SEC_DRILL to 15 in js/today.js made gauge v6 serve/return/proof time out (240 s category timeout, reproducible; base scores 83.05). Find why before changing it (the v6 learners likely assume an item count).
- Gauge v6 improving learner never reaches "leak closed" (proof 13/25); unit sim closes in 308/500 runs. Check the learner's live-chance volume vs N=20 windows.
- Ladder "River: facing a bet" claims a typical mistake costs 37.8 BB (assumed occurrence × EV gap); verify before trusting the order.
- Why you're losing: "Where it happened" rows show "+0.0" in green; zero should not be green.
- v1 tools/score/FROZEN.sha256 lists missing files.

## After run 7 (2026-12-03, live as v37)
1. Rebuild the vs-this-table pool solve longer, on the final balanced 8-max base. Then re-check the five sourced directions (tools/pool-spots.js) and un-withhold first-in spots only where they pass.
2. Add the postflop vs-table answer (node-lock to the pool profile).
3. Prove the edge: the paired sim CI must clear 0 before the app calls the table answer "better".
4. Fix the 7/8-seat long tasks (up to 97 ms) and the status line crowding POT at 430x932.
5. Coach line when there's no table answer: it says it twice ("vs this table: none yet, showing Balanced" plus "Balanced — no table answer here yet"). Use one line.
6. Price the lessons with more hands. "Raise bigger against limpers" reads -0.42 BB/spot: re-check it before teaching it.
7. Look follow-ups (SPEC "Look contest"): gold on neutral Progress/Leaks stats, the leftover chip on the winner's cards, and the reveal text under Next.

## ClubWPT drills follow-ups (w-drills)
- Heads-up drill reveals have no stored Balanced number: solve the 100-odd heads-up spots with the Balanced solver overnight and store the mix next to the table answer.
- Harvest more fold-river and call-maniac multiway spots (5 and 4 now) so the top leak's multiway share does not repeat spots; a natural source needs a bot that bets big rivers into stations.
- Move the planner's top/multiway quotas to the live card too: the Today card could name the leak's BB cost once the home card (#clubHome) lands.

## After run 8 (2026-12-04, live as v43)
1. Fix the pool model's river behaviour from sources, so the 5 failing direction claims (C3, C4, C6, C7, C8) can pass and the trust gate can open up:
   - passive river raises value-heavy;
   - maniacs barrel bluffs;
   - stations value-bet into.
2. Old Why bullets vs the new engine: on ClubWPT postflop the "wins X%" bullets use the old range estimate and can contradict the table pick. Drive them from the engine's posterior.
3. Flop intervals cover only sampling noise; about 1 drill spot in 4 moves outside its range on re-price (run8-drills-test strict checks fail). Widen them to cover posterior variation.
4. Drill reveal still scrolls under the pinned Next button.
5. Gauge v6 reads 33.5 on main and candidate (83 on 2026-12-01): find the timeout or seed issue.
6. The v8 veto sweep needs more than 3500 s: give the ship lane a 2.5 h slot, or split the sweep.
