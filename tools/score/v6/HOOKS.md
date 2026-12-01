# Gauge v6 app interface contract (HOOKS.md)
Frozen with the gauge; feature tasks MUST implement these hooks exactly. Additions are allowed, removals are not.
The scorer only counts REAL VISIBLE elements: `lib.js` `visCount/isVis/tap` require width and height > 1 px, `display != none`, `visibility != hidden`, opacity > 0.05. Hidden or zero-size hook elements do not count.

## Selectors (any element matching; text checks are case-insensitive)
- Home Today entry: `#modeToday` (text contains "Today"). Home ladder entry: `#modeLadder` (shows place, e.g. text matches /rung \d+ of \d+/i or has `data-rung` and `data-rungs`). Your-data entry: `#menuData` (on home or in `#settingsSheet`) opening a panel with buttons `#backupBtn` ("Back up my play") and `#restoreBtn` + `input[type=file]#restoreFile`.
- Every drill item (drills, Today, rung drills): root element `[data-judgment^="drill"]` with `data-solver` (the solver's best option label/letter as today; main writes `best:<i>,worst:<j>` where i is the `data-i` index of the best `.drill-acts .btn`, and the gauge parses both) and `data-leak` (the leak key it trains, or "" when not aimed at a leak) and `data-why` (one-line reason when not aimed at the top leak, else ""); a visible `.drill-leak` line naming the leak or the reason. Answer buttons: `.drill-acts .btn`.
- Today: panel root `[data-today]` whose value is the step: `plan` | `hands` | `drill` | `review` | `placement` | `summary`. Summary exposes per-leak rows `[data-leak-row][data-leak="<key>"]` with `data-acc-before` and `data-acc-now` (0-100 numbers, also visible as text), `[data-bb-saved]`, and `[data-due-tomorrow]` items each with `data-why`. Session progress `data-today-index` / `data-today-total` on the root.
- Leak closed moment: element `[data-earned="leak-closed"][data-leak="<key>"]` with `data-acc-before`/`data-acc-now`. Why you're losing screen (`#menuLeaks` opens it): open leaks `[data-leak-state="open"]`, closed `[data-leak-state="closed"]`.
- Ladder panel: rungs `[data-rung-id]` with `data-rung-state` = done|current|locked, in display order; rung screens `[data-rung-part]` = idea|example|drill|checkpoint; checkpoint result `[data-checkpoint="pass"|"fail"]`.
- Any reward/earned element anywhere: `[data-earned]` (values like leak-closed, personal-best, accuracy-up, streak, reward-tier). The gauge counts every `[data-earned]` shown to L-stagnant as a reward (veto); per-answer correct/incorrect feedback must NOT carry data-earned. Existing reward.js and progress.js personal-best elements must carry data-earned (gauge also detects their current classes/text on main).
- Home due count: `[data-due-count]` (integer, visible text) on/inside #modeToday (and existing #dueSub text kept). Placement round: Today root `[data-today="placement"]`; its result element `[data-placement-leak="<key>"]` naming the first leak.
- Every panel: `#panelBack` visible.
- Module hooks for multi-day spans (in-page `await import(...)`), allowed only between UI-driven days: `/js/history.js` exports (existing) and, once built, `/js/chances.js` exports `recordLive(decision)`, `recordDrill(item, correct)`, `accuracy(where, {source, lastN})` -> {chances, correct, pct}, `beforeNow(where)` -> {before:{pct,n}, now:{pct,n}}, `summary()`; the gauge may synthesize live table decisions by calling the app's existing recording path (history.js) with decisions shaped like app.js logDecision output.

## Driving hooks (the gauge clicks these; they must exist on real visible controls)
- Today: `#modeToday` opens the plan; `[data-today-start]` starts/resumes; on every step a `[data-today-next]` control advances when the step's items are done (also auto-advance allowed). Hands step: `[data-today="hands"]` puts him at the real table (the existing table UI and action buttons `#actions button[data-a]`: f/c/r and `next`; the gauge answers with those buttons); after the planned number of hands the app returns to Today automatically (or via `[data-today-return]`). Drill/review/placement steps use drill roots + `.drill-acts .btn` + the existing "Next" control (`.drill-next-bar .btn` or `[data-next]`).
- Ladder: `#modeLadder` opens list; click `[data-rung-id][data-rung-state="current"]` to open; `[data-rung-next]` advances idea -> example -> drill -> checkpoint; checkpoint items are drill roots.
- Leak-closed moment and any earned overlay: dismiss control `[data-dismiss]` inside the `[data-earned]` element.
- Learner settings: every learner context seeds `poker-coach-v1` settings with the coach NOT 'always' (`coach: 'after'`), so decisions are unassisted. The gauge reads the solver's pick for table decisions in-page from `window.__poker.coach()` (`.mix`, `.pos`) and `window.__poker.game()`; it never opens the coach UI, so `assisted` stays false (app.js sets assisted only for coach 'always' or Why?/Coach/Analysis reveal).

## Additions made by the gauge (what the scorer actually reads beyond the list above)
- Spot text for leak matching (answer policy) is read from `.drill-spot` text in the drill root: preflop "UTG · folded to you", "BB · BTN opens"; postflop starts with "Flop" and contains "facing". Feature tasks must keep these phrasings in drill roots, including Today and rung drills.
- `#menu button` (home buttons) are each tapped once per run; every one that opens `#panel.on` must show `#panelBack`.
- Placement leak: `[data-placement-leak]` must be visible while the placement result is on screen.
- `#dueSub` text is kept but not scored. `#menuProgress` (existing) is opened for L-stagnant reward detection.
- Per-leak keys: the gauge compares `data-leak` against history.js leak keys `"<where>|<dir>"`, e.g. `UTG first in|too loose`, `BB vs open|too tight` (main's `sit` is `vs open`, not the opener's name), `flop facing a bet|too loose`.

## Recording choke points (module injection)
- Live decisions: `js/history.js` `beginHand(game)` -> `logDecision(rec)` -> `endHand(game)`. This is the path app.js uses (`H.logDecision`, app.js:1079/1091, then `H.endHand`). The gauge injects live decisions by calling these three with a minimal game object (`players[{isHero,cards,stack,totalIn,folded,out,shown}]`, `positions()`, `bb`, `board`, `result`) and rec shaped like app.js: `{street,pos,hand,chosen,grade,gcls,mix,pick,quality:'exact',facing,sit,pot,values,board,leak}` with `leak = H.leakOf(rec)` for mistakes and no `assisted`. `js/chances.js` MUST hook `logDecision` (history.js), not app.js, so injected and real play count the same.
- Drill results: `history.js` `recordDrill(ok, item)` with `item.type = "preflop <pos> <sit>"` plus `schedule.js` `record('pre', id, ok, spec)`; chances.js should hook `recordDrill`.

## Planned live-play volume (unassisted chances, per planted leak, per day)
| learner | live decisions per leak per day | drill answers per day | history before day 1 | days |
|---|---|---|---|---|
| L-improve | 12 (days 1-8), plus 30 on day 0, 24 per day on days 9-10 (error 0.7) | 6 per leak per day on days 2-7 via module calls; day 1, 2 and 8 sessions via UI (12 drills / 6 / 12) | 30 per leak | 8 (+2 reopen days) |
| L-stagnant | 24 | 12 per leak per day on days 2-8; days 1 and 8 sessions via UI (24 drills) | 30 per leak | 8 |
| L-post | 12 (day 0: 30) | day 1 session via UI (10 drills) | 30 | 1 |
| L-fresh | 0 | placement + first Today session (10 drills) | none | 1 |
| L-old | 0 | none (load check only) | fixtures/l-old (300 hands) | 0 |
So L-improve gives at least 12 unassisted live chances per leak per day (96 over days 1-8 plus 30 prior) plus drill chances; the leak-closed minimum chances used by the gauge is 20 per leak.
