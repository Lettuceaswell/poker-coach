# Gauge v12-why: the why tag on a leak (frozen 2026-12-16, before any build)

ROADMAP phase C (changes what the app prescribes). Source: `tools/score/v11-leaks/HANDOFF.md` item C and
`research/leak-library-2026-12-15.md` section 3a. The number it moves: what the app tells him to do about a leak (a lesson, table
reps, or a change to when he plays), instead of one answer for every leak.
Levi delegated the verdict (/your-call, 2026-12-15). Run: `node tools/score/v12-why/check.js [--part plants|fields|old|tags|floors|rating|words|card]`
(exit 0/1; no browser except `--part card`; about 1 minute). Never edit a claim or a constant below: append a ruling at the bottom.

## The design the claims assume (decided; build this)
Two kinds, from research 3a (Reason's error types R17-R18; Tendler's learning model R2):
- **unknown** ("doesn't know it"): not right in drills and not right at the table.
- **knows** ("knows it, loses it at the table"): right in drills (80% or more) and clearly worse at the table.
For `knows` only, one optional **when**: **tilt** (right far less in the 12 hands after losing 50 BB or more; Smith, Levere & Kurtzman
2009, R6), **fade** (far less after 90 minutes into a sitting; R8, S24), or **fast** (far less on his own quickest third of decisions;
R8). A when is judged on his own baseline with spot difficulty controlled: each decision's chance of being right comes from the
spot rating the drills already use (`js/rating.js` `expect`, ratings from `data/spot-ratings.json`, the method of
`tools/rate-spots.js`), at the one rating that reproduces his accuracy on the decisions outside the condition (Anderson, Kleinberg &
Mullainathan 2016, R21: spot difficulty predicts errors better than speed or skill). The tilt, fade and fast reads are speculative
(thin evidence, individual loss sensitivity differs a lot: R8b); the card says "Early read." on them and SPEC.md says so.

**Constants (frozen):** `DRILL_MIN` 12 unhinted drill answers on the leak; `TABLE_MIN` 20 counted table decisions on the leak;
`KNOW` 0.8 (research: "right in drills, 80%+"); `GAP` 0.15 (`noise.js` `MIN_GAIN`); `Z` 1.96 (the 95% Wilson bounds `leakstate.js`
uses for its gain path; `noise.js` `wilson`); a gap is real when it is at least `GAP` and the two Wilson intervals do not overlap;
`COND_MIN` 20 decisions in the condition, `BASE_MIN` 40 outside it, `EVENTS_MIN` 3 distinct big losses (tilt only); `BIG_LOSS_BB` 50;
`WINDOW` 12 hands; `LATE_MIN` 90 minutes; `FAST_SHARE` one third; `SIT_GAP` 30 minutes; `MS_CAP` 120000 ms.
**Rules (frozen):** `unknown` = drill n >= DRILL_MIN, table n >= TABLE_MIN, drill right < KNOW and table right < KNOW. `knows` =
the same floors, drill right >= KNOW, and the table is lower than the drills by a real gap. Otherwise nothing shows. A when is
tested only for `knows`; it shows when its condition is worse than the difficulty-adjusted expectation by a real gap (the condition
against a baseline of `BASE_MIN`+ decisions fitted to its own accuracy); if several pass, the largest gap wins. A decision with no
spot rating (its options are not stored) is left out of the when reads. Counted decisions only: a ClubWPT postflop decision
that `counts()` and was booked (`cp = 1`): never assisted, auto or estimated.
**Fields (frozen):** at the save point (`js/history.js`), going forward and ClubWPT only: a hand gets `sit` (the time its sitting
began: a hand dealt less than `SIT_GAP` after the previous stored hand takes that hand's `sit`; one dealt later, or the first
ever, starts a new sitting at its own `t`; a hand dealt soon after a stored hand that has no `sit` gets none, so a sitting that
began before the field existed is never guessed). A decision of his own (not auto) gets `ms` = milliseconds from `H.turnStart()`
(called when his turn shows) to the decision being logged, capped at `MS_CAP`. Nothing is back-filled or guessed on old hands.
**Code contract:** `js/why.js` exports `liveRating(rec)` -> `{r, rd}` or null, `rowsOf(hands, id)`, `whyOf({drill, rows})` ->
null or `{kind, drill, table, when}`, `whyFor(id, hands)`, `whyText(w)` -> `{line, verdict, next}`; `js/club-home.js`
`leakPanelHTML(top, chances, eq, why)` renders `<div data-why="unknown|knows" data-why-when="tilt|fade|fast|">`.

## Planted players (real recorder, real answer engine)
Each is built through `history.beginHand / turnStart / logDecision / endHand` on the real priced drill spots of one leak
(`club-post-big-hand-check`, the usable spots of `data/postflop-club-drills.json`: not close, not flat, at least one option the
shared grade rule and the stored-record rule `isMistake` both call a mistake), 390 hands in three sittings of 130 hands (about 188 minutes each, 9 hours apart), about 60%
of the hands carrying a counted decision (60% on the target leak, the rest on the other leaks, those right 88% of the time), 40 drill
answers on the target leak recorded with `club-post-drills.record` (exactly the planted rate of them right, in random order). A right answer is the pick; a wrong one is an option the
shared grade rule (`br-view.gradeOptions`) grades as a mistake. Seeds 1 to 5 each.
| player | drills right | table right | what is planted |
|---|---|---|---|
| `knows-nothing` | 40% | 35% always | wrong in drills and at the table |
| `drills-only` | 90% | 40% always | right in drills, wrong at the table, calm |
| `tilts` | 90% | 85%, but 20% in the 12 hands after a loss of 50 BB or more | big losses in 3.5% of hands |
| `fades` | 90% | 85%, but 20% from 90 minutes into a sitting on | |
| `rushes` | 90% | 85%, but 25% on his quickest third of decisions (own `ms`) | |
| `hard-fast` | 90% | falls with the spot's rating (0.97 at 800, 0.10 at 1800), decisions on the harder half take 2-3.5 s, the easier half 7-12 s | the difficulty trap: errors come from hard spots, not from speed |
| `clean` | 92% on every id (20 answers each) | 92% always, a decision on every hand spread evenly over the ten leak ids | 10 seeds, all ten leak ids read |
Every player except `tilts` also has big losses in 1.2% of hands (no effect on his play), so a loss alone is not a pattern.

## Claims (all must pass; written before measurement)
- **P plants are real (checked before this file was frozen).** Read back from the STORED hands and decisions, graded by the answer
  engine (`club-post-leaks.isMistake` on the stored record, `gradeOptions` on the drill answers; a planted wrong option is a mistake by both rules), in all 5 seeds of each player
  (clean: all 10): `knows-nothing` drills right 25-55%, table right 25-45%; `drills-only` drills right >= 80%, table right 25-55%,
  and its right rate differs by under 20 points between early and late in a sitting, and between after-a-loss and other hands;
  `tilts` right >= 75% outside the post-loss windows and <= 35% inside them, with at least 8 big-loss hands; `fades` right >= 75%
  before 90 minutes and <= 35% after; `rushes` right <= 40% on its quickest third and >= 75% on the rest; `hard-fast` right
  >= 40% on spots rated <= 1345, <= 35% on spots rated >= 1480 and at least 20 points apart, at least 70% of its quickest third are the harder spots, and
  the NAIVE fast split (no difficulty control) shows a gap of at least 15 points (the trap is real); `clean` table >= 85%, drills
  >= 85% (all ten ids pooled). Every drill answer's `ok` equals what `gradeOptions` says for the option it planted.
- **F fields at the save point.** Through the real recorder: every new ClubWPT hand has `sit`; hands less than 30 minutes after the
  previous share its `sit` and a hand 30 minutes or more later starts a new one at its own `t`; every counted decision has an
  `ms` equal to the planted thinking time (cap 120000); an auto decision gets none; 6-max hands and decisions get neither field
  (their stores are byte-identical to before for the same play); the fields survive Back up / Restore (`js/backup.js`) and the
  400-hand store cap.
- **O old hands count as unknown.** On a store of hands recorded before the fields existed (`tools/score/v11-leaks/fixture-rules2.json`)
  and on a planted store with `sit` and `ms` deleted: `rowsOf` gives `ms`, `late` and `after` as `null` on every row, `whyOf` shows
  no when, and a planted fader / tilter / rusher stripped of the fields reads `knows` with no when (the kind still reads from the
  counts). Loading the app's stores never adds a field to an old hand (stored hands byte-identical before and after loading
  `club-post.js`, `history.js`, `ledger.js`). A sitting that began before the fields existed stays unstamped when new hands follow
  within 30 minutes.
- **T tags (planted players, seeds 1-5; the clean player 10 seeds x all ten ids).** `whyFor(target)` returns, in at least 4 of 5
  seeds each: `knows-nothing` -> `unknown`, no when; `drills-only` -> `knows`, no when; `tilts` -> `knows`, when `tilt`; `fades` ->
  `knows`, when `fade`; `rushes` -> `knows`, when `fast`; `hard-fast` -> `knows`, NO when (above all not `fast`). `clean` returns
  null on every id in every seed (0 tags in 100 reads).
- **L floors.** Nothing shows under a floor. For each planted player (not clean) in each of the 5 seeds: with the drill record cut to
  11 answers `whyOf` is null, and with the table decisions cut to 19 it is null. At the exact boundary, on synthetic rows (a strong
  planted gap, ratings equal): 12 drill answers and 20 table decisions show, 11 or 19 do not; for each of tilt / fade / fast, 20
  decisions in the condition and 40 outside it show the when, 19 in the condition or 39 outside keep the kind and show no when;
  3 big losses show a tilt, 2 do not. A table right 85% of the time shows no kind whatever the drills. On the card, no
  `[data-why]` renders when `whyOf` is null.
- **R difficulty rating.** `liveRating` of a stored decision built from a drill spot reproduces that spot's stored rating
  (`data/spot-ratings.json`, drills set) for at least 98% of the 688 spots, never off by more than 100 points, and null for a
  decision with no stored options. `expect` from `js/rating.js` is the only chance model used.
- **W words.** For every kind and when, over each sentence on the card: at most 15 words; none of the jargon list (the v8 and v11
  lists plus "tilt", "Balanced", "vs this table", "solver", "EV", "GTO"); each of the five next steps (unknown, knows, tilt, fade,
  fast) appears under exactly one kind and no two kinds share a sentence; the numbers read "right N of M" (the count first); the
  tilt, fade and fast lines say "Early read."; no ethics verdict words (cheating, lazy, undisciplined, bad player).
- **C card.** `leakPanelHTML` with a why shows one block with the comparison line, the verdict and the next step for every kind;
  with `why` null it is byte-identical to the card before this change. A phone screenshot (390x844) of the card for each of the five
  reads (unknown, knows, tilt, fade, fast) in two looks: text >= 11 px (body text >= 15 px), contrast >= 4.5, nothing wider than the
  screen. Shots stay untracked (`tools/score/v12-why/shots/`).
- **B1 tests.** `tools/score/v11-leaks/{shape-test,words-test,migrate-test,onebutton-test}.js`, `tools/heal/{stage-test,ledger-test,
  sessions-test,data-invariant-test}.js`, `tools/run8-drills-test.js`, `tools/score/v12-drills/check.js` and every test that
  covers a file this change touches pass; a failure must also fail on a clean worktree of origin/main under the same load before it
  is called pre-existing.
- **B2 untouched.** `js/exams.js` has no diff against origin/main; `sw.js` CACHE is not bumped; no push. Nothing Balanced mixes with
  vs-this-table (the why reads vs-this-table decisions only; the card already carries the "vs this table" label and the new block
  does not repeat it).

## Rulings (appended after measurement; the claims above are unchanged)

- **Result (2026-12-16):** every claim line passes: P, T 5 of 5 seeds for each of the six planted players, the clean player 10 of 10 seeds with 0 tags in 110 reads; L, O, F, R (688 of 688), W, C and B2 pass; `shots.mjs` 10 shots, 0 breaks. B1: shape-test, words-test, migrate-test, onebutton-test, stage-test, ledger-test, sessions-test, data-invariant-test, run8-drills-test, v12-drills/check.js, run7-mode-test, run8-grade-test, run6-backup-test, run8-small-test and shape-shots (classic, paper, no live) all exit 0.
- **The fast read is beyond the brief.** The brief named tilt and fade; the same machinery and the stored `ms` gauge a third read, so the rushes and hard-fast players were added before the freeze. The hard-fast player is the difficulty trap (a flat fast-versus-slow split flags him, the difficulty-adjusted read does not).
- **Shots:** the fade profile uses the first seed (1 to 5) whose top leak is the planted one, because on seed 1 the top leak was `club-post-river-call` and the card shows the top leak only. The shots checker asserts it.
- **Open:** a real store of 400 hands will seldom hold 20 condition and 40 baseline decisions of one leak, so the three "when" reads will often not show on his phone; the kind line is the solid part. `sw.js` FILES needs `js/why.js` and `js/why-text.js` at ship time.

- **Ruling (overseer, 2026-12-16, ship time):** B2's "sw.js CACHE is not bumped" held for the lane. At ship the overseer bumps CACHE and adds `js/why.js` and `js/why-text.js` to FILES, so the checker now passes a sw.js diff that changes only those. The frozen claim text is unchanged.
