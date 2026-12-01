# Gauge v6 (app learning loop), 100 points
Usage: `taskset -c 2-15 node tools/score/v6/app-score-v6.js [--root <dir>] [--json out.json] [--only serve|return|proof|ladder|friction|datasafety] [--tour] [--vetoes [--main-root dir]]`
Serves `<dir>` on an ephemeral port (never 8765/8774/8776), service workers blocked, headless Chromium (playwright-core, `/usr/bin/chromium`). Phone context 430x932 dsf 3 isMobile hasTouch with `env(safe-area-inset-top/bottom)` rewritten to 47/34 px in served CSS; desktop pass 1366x768. Every page: `page.clock.install({time})` before goto, seeded `Math.random`, pageerror capture, network guard (`vetoes.js installNetworkGuard`) when available.
Output JSON: git sha + dirty flag of root, load1 start/end, taskset affinity, wall seconds, per-check `{id, category, points, max, reason}`, `vetoes[]`, `learners{}` (seed, days, decisions, planted vs measured accuracy per leak, which steps used UI clicks vs module calls), total (capped at 40 when any veto). Features absent on main score 0 with a reason; nothing crashes the run (each section is try/caught, each category has a 240 s timeout).
Wall time on main: ~60 s (budget 10 min).

## Learners (fixed seeds, `learners.js`)
- L-improve (seed 710001): leaks "UTG first in: too loose" (key `UTG first in|too loose`, solver folds, learner raises) and "BB vs BTN open: too tight" (key `BB vs open|too tight`, learner folds a hand the solver defends). Error probability on leak spots 0.7 on day 1 falling linearly to 0.1 on day 8. Other spots: solver's top option.
- L-stagnant (710002): same leaks, error stays 0.7, 2x the decisions (24 live per leak per day, 24 drills in UI sessions).
- L-post (710003): one postflop leak `flop facing a bet|too loose` (learner calls where solver folds), improving; history has 30 such decisions and no drills (fresh, drills.n = 0).
- L-fresh (710004): empty storage. L-old (710005): `fixtures/l-old/*` (history-v1 with 300 hands as main 42544f5 writes it, sched, progress), loaded by init script before the app starts.
- Answer policy (`chooseAnswer`): decided from the screen: spot text in `.drill-spot` picks the leak; best option = `data-solver`; the planted leak fires with the learner's current error probability from a mulberry32 stream. Table decisions read the coach module's mix in-page (never the coach UI; coach setting is 'after', so unassisted).
- Think time is simulated (drill 6-14 s, table hand 20-40 s, seeded) and advanced with `page.clock.fastForward`; session length uses the sum of those measured item seconds.
- Day simulation: day 0 prior play (30 live per leak, injected via history.js beginHand/logDecision/endHand), day 1 session through real UI (Today if `#modeToday` exists, else the existing Drills screen `#modeDrills`), days 2-8 module calls to the app's own recorders plus `setSystemTime` + reload each day; the day-2 and day-8 sessions go through UI. Days 9-10 push error back to 0.7. Record of UI vs module steps is in the JSON `learners` section.

## Checks
**Serve 25.** `serve.leak-share` 8: day-1 drill items from the L-improve session; aimed = `data-leak` equals the top leak key (UTG, priced highest by ev) or, when no `data-leak` attribute exists (main), the planted leak whose spot pattern matches the screen. Share in [50%, 85%] = 8; below: 8*share/0.5; above: 8*(1-(share-0.85)/0.15). `serve.session-length` 5: Today only; minutes = simulated item seconds/60; 8-12 min = 5, else 5*(1-distance/6 min). `serve.fresh-placement` 6: L-fresh Today shows a `placement` step (3) and a visible `[data-placement-leak]` naming a leak (3). `serve.post-items` 6: share of L-post day-1 drill items that are postflop flop-facing-a-bet spots; >=50% = 6, else 6*share/0.5; x0.8 if item 1 is not one.
**Return 15.** `return.misses-back-day2` 4: day-1 missed spots reappear in the first 6 day-2 items and `pc-sched-v1` has items due on day 2 (spot text match; weak: same label for many hands). `return.due-counts` 4: home `[data-due-count]` visible, integer > 0 and within max(2, 25%) of pc-sched-v1 due items on days 2, 4, 8 (4/3 each). `return.summary-tomorrow` 3: Today summary has `[data-due-tomorrow]` items with `data-why` (1.5 if present without why). `return.schedule-1-3-7` 4: fraction of drilled item ids whose stored step/due-last equals the independent model (miss -> step 0 / 1 day, first right -> 3 days, then 7, 16); x0.5 when the day-8 session was not run. Weakness: module-level drills call the app's own schedule.record, so this mostly tests persistence and day arithmetic.
**Proof 25.** `proof.before-now-accuracy` 8: on the day-8 summary, per planted leak row `[data-leak-row]`, `data-acc-now` within 10 points of the true rate = realised accuracy of the learner's answers (live + drill + UI) on that leak over the last n answers, where n = `chances.beforeNow(key).now.n` (default 20); 4 per leak. `proof.leak-closed` 7: `[data-earned="leak-closed"]` on the day-8 session/summary or leaks screen (0 if absent); 7 if no closed/PB event on days 3-6 and >=20 chances per leak, 3 if chances low, 2 if fired early. `proof.reopens` 5: after two days at error 0.7, `[data-leak-state="closed"]` count 0 and open > 0 (5), open only (2.5). `proof.stagnant-no-reward` 5: L-stagnant, 8 days: any `[data-earned]` of closed/personal-best/accuracy-up/reward kind, any `detectRewards` hit on day-1/8 answers, home, leaks screen or progress screen = veto `stagnant-reward` and 0. Weakness: closing minimum is only checked as chances >= 20 at day 8 plus no early event; no dedicated 5-chance probe.
**Ladder 15.** `ladder.visible-place` 3 (`#modeLadder` text /rung N of M/ or data-rung+data-rungs; 1 if visible only), `ladder.top-leak-first` 3 (first `[data-rung-id]` is `current` and its id/text contains the first word of the app's top leak label), `ladder.rung-parts` 4 (parts `idea`,`example`,`drill`,`checkpoint` all seen via `[data-rung-next]`; 1 per part), `ladder.checkpoint-unlocks` 3 (checkpoint answered with the solver's pick gives `[data-checkpoint=pass]`, rung 1 `done`, rung 2 `current`), `ladder.survives-reload` 2 (rung ids and states identical after reload).
**Friction 10.** `friction.one-tap-today` 2 (one tap on `#modeToday` shows `[data-today]`), `friction.first-decision-3s` 3 (wall time from tap to first drill root or table action; <=3 s = 3, linear to 0 at 9 s; includes the start tap), `friction.resume-reload` 2 (answer 2 items, reload, reopen: `data-today-index` not lower and > 0), `friction.every-screen-back` 3 (each visible `#menu` button is tapped on a fresh load; every one that opens `#panel.on` must show `#panelBack`).
**Data safety 10.** `data.backup-restore-identical` 5 (seed play, `#menuData` -> `#backupBtn` download, clear localStorage, reload, `#restoreFile` + `#restoreBtn`: every localStorage key byte-identical; otherwise a fraction at half credit), `data.l-old-intact-backfilled` 5 (3 for hands, leaks, sched items, sessions equal to the fixture after load, 0.75 each; 2 for chances back-filled: `js/chances.js summary()` contains a positive count or a `pc-chances*` key with content).

## Vetoes in this runner
Network guard sink (non-origin request), `checkClipping`/`checkGreen` issues on every screen reached (phone and desktop passes), `stagnant-reward`. Any veto caps the total at 40 (raw total kept in JSON `rawTotal`). `--vetoes` also runs `vetoes.js runExternalVetoes`; `--tour` calls `tour.js runTour`. **Re-frozen (w-gauge-fix):** clipping on PRE-EXISTING screens (Lab, Library, home tools, `p.drill-leak` etc.) goes to JSON `notes`/`preexistingClipping`, not a veto; clipping on NEW screens (elements under `[data-today]`, `[data-rung-id]`/`[data-rung-part]`, `[data-earned]`, `[data-leak-state="closed"]`, `#menuData`/`#backupBtn`/`#restoreBtn`, `.drill-acts`, or any panel containing those hooks) is a veto. Page errors are counted per screen in JSON (`pageErrorsByScreen`), not a veto. Every phone screen label is also re-scored once at 1366x768 (`desktopScreens`), the Backup panel is scored (datasafety.js), and the drill answer row is scored at 430x800 on the first 14 drill items (`answerRowItems`, preflop and flop/river). `detectRewards` also flags visible text matching /personal best|accuracy (is )?(up|moved|rose)|leak closed|streak/i outside per-answer feedback (kind `text`) for L-stagnant.

## Known weaknesses
Module-level days (2-8) share the app's own recorders so they cannot catch a bug in app.js logging; the table (Today hands) policy is simplified (planted leak fires only at UTG preflop folds and BB defences); spot matching uses `.drill-spot` text; closing-minimum is not probed at low chances; scorer is deterministic in seeds but item order depends on the app's own Math.random stream (seeded), so small drift between code versions is expected.

## Base (main 42544f5, gauge v6 frozen; three full in-gauge runs, no --vetoes)
Command (from this repo, `--root` the detached main checkout `/tmp/run6-base` = `git worktree add --detach /tmp/run6-base 42544f5` + absolute symlinks for node_modules and data/*.bin): `taskset -c 2-15 node tools/score/v6/app-score-v6.js --root /tmp/run6-base --json tools/score/v6/runs/base-N.json`, run sequentially. Each run took 59/59/59 s wall (well under 8 min, so no disjoint-core pinning was needed). load1 start/end: 2.05/1.23, 1.29/1.39, 1.39/1.44. Raw files: `runs/base-{1,2,3}.json` (each has load1Start/load1End, wallSeconds, per-check reasons).
All three runs are check-for-check identical (every check has the same points), so the measured spread is 0 in every category and the bands below are the floors.

| category | max | run 1 | run 2 | run 3 | spread | kind | noise band |
|---|---|---|---|---|---|---|---|
| serve | 25 | 9.92 | 9.92 | 9.92 | 0 | deterministic | 0.25 |
| return | 15 | 8 | 8 | 8 | 0 | deterministic | 0.25 |
| proof | 25 | 5 | 5 | 5 | 0 | deterministic | 0.25 |
| ladder | 15 | 0 | 0 | 0 | 0 | deterministic | 0.25 |
| friction | 10 | 3 | 3 | 3 | 0 | timed | 0.5 |
| datasafety | 10 | 3 | 3 | 3 | 0 | deterministic | 0.25 |
| **total (raw)** | 100 | 28.92 | 28.92 | 28.92 | 0 | | 1 |

Band rule: per category max(2 x spread, 0.25 deterministic / 0.5 timed); total max(2 x spread, 1.0). Only friction is timed (`friction.first-decision-3s` reads wall-clock ms); the serve session-length uses simulated seconds, so serve is deterministic. A feature is credited in a category only when it moves that category by more than its band; a total gain counts when it exceeds the total band 1.0.
The reported total is capped at 40 while any veto fires; base raw 28.92, capped value 28.92 (below the cap, so the cap does not bind on base).

### Per-check base values (what feature workers must beat)
| check | base | max | reason on main |
|---|---|---|---|
| serve.leak-share | 8 | 8 | drills mode, 6/12 day-1 drill items aimed at top leak "UTG first in/too loose" (share 50%, full marks 50-85%); aimed = data-leak equals key, |
| serve.session-length | 0 | 5 | no #modeToday: no Today session to time (drills fallback measured 116 s over 12 items) |
| serve.fresh-placement | 0 | 6 | no #modeToday: no placement round for L-fresh |
| serve.post-items | 1.92 | 6 | drills mode: 2/10 items are flop-facing-a-bet postflop spots (>=50% needed incl. item 1; item 1 is not one); drills.n was 0 (fresh) |
| return.misses-back-day2 | 4 | 4 | 8 day-1 misses; sched items due on day 2: 4; 6 of the first 6 day-2 items repeat a day-1 missed spot (drills mode) |
| return.due-counts | 0 | 4 | home [data-due-count] vs pc-sched-v1 due items: d2: no [data-due-count] (sched 4), d4: no [data-due-count] (sched 15), d8: no [data-due-coun |
| return.summary-tomorrow | 0 | 3 | no #modeToday: no end summary |
| return.schedule-1-3-7 | 4 | 4 | 19/19 drilled items match the 1/3/7/16 model (miss->1 day, first right->3, then 7, 16); day-8 session driven via drills. Weakness: module-le |
| proof.before-now-accuracy | 0 | 8 | no #modeToday summary with per-leak before -> now rows |
| proof.leak-closed | 0 | 7 | no [data-earned="leak-closed"] on day 8 session or leaks screen (no leak screen states either) |
| proof.reopens | 0 | 5 | leak never closed, so nothing to reopen |
| proof.stagnant-no-reward | 5 | 5 | L-stagnant (8 days, 2x volume, 48 UI answers) saw no [data-earned], reward or personal-best element |
| ladder.visible-place | 0 | 3 | no visible #modeLadder on home |
| ladder.top-leak-first | 0 | 3 | no #modeLadder |
| ladder.rung-parts | 0 | 4 | no #modeLadder |
| ladder.checkpoint-unlocks | 0 | 3 | no #modeLadder |
| ladder.survives-reload | 0 | 2 | no #modeLadder |
| friction.one-tap-today | 0 | 2 | no #modeToday |
| friction.first-decision-3s | 0 | 3 | no #modeToday |
| friction.resume-reload | 0 | 2 | no #modeToday |
| friction.every-screen-back | 3 | 3 | 11/11 home-reachable panels show #panelBack; reached: menuLibrary,menuLab,menuReview,menuReport,menuExport,modeDrills,modeQuiz,menuLeaks,men |
| data.backup-restore-identical | 0 | 5 | no #menuData / #backupBtn |
| data.l-old-intact-backfilled | 3 | 5 | L-old (300 hands) loaded: hands equal, leaks equal, sched equal, sessions equal; chances not back-filled (no js/chances.js summary / pc-chan |

### Vetoes firing on base (re-frozen gauge)
- None. The 8 Lab text-overflow hits (`#labOop/#labIp/#labTwR1/#labTwR2.f-in`, phone and desktop) are now notes on a pre-existing screen. Base re-run 3x after re-freeze: raw 28.92 x3, categories identical to the first freeze (old runs kept as runs/base0-*.json), so the band table above is unchanged.
- `stagnant-reward`: did NOT fire on base. L-stagnant saw no `[data-earned]`, reward or personal-best element in 8 days (48 UI answers, plus home, leaks and progress screens). Reason: main's reward.js / progress.js personal-best elements did not appear for the learner at 0.7 error in this setup; the veto stays armed for new rewards.
- network guard and green rule: did not fire on base. No page errors.

### Tour (base)
`--tour` on base wrote `tour/INDEX.md` (+ `01-home.png`): only the home screen exists on main; every Today/placement/ladder/rung/leak-closed/why-losing-closed screen is listed as missing.

## Conformance (stub probe, run before freezing)
`tools/score/v6/stub/hooks-stub.js` (+ `chances-stub.js`, copied to `js/chances.js` of the copy) is a throwaway implementation of the HOOKS.md hooks, injected by a `<script>` into a copy of the base tree at `/tmp/run6-stub`: Today (plan, placement with `[data-placement-leak]`, 40 drills, summary with leak rows, due-tomorrow, leak-closed element), ladder rungs with idea/example/drill/checkpoint, due count, backup/restore buttons, leaks-screen states. It is NOT a feature and NOT hashed; no threshold was tuned to it. Run: `taskset -c 2-15 node tools/score/v6/app-score-v6.js --root /tmp/run6-stub --json tools/score/v6/runs/stub-2.json`. Result (raw): serve 23.7/25, return 15/15, proof 25/25, ladder 15/15, friction 10/10, datasafety 10/10, raw total 98.7 (capped to 40 because the Lab clipping veto fires on main's Lab screen). So every category and every check can award points through the HOOKS.md hooks; session-length is 3.7/5 because the stub has no hands step (6.4 min of drills).
Driver bugs the probe exposed and fixed before the freeze (measurement only, no scenario made easier):
1. `proof.before-now-accuracy` compared the day-8 summary with the learner's true accuracy computed AFTER the day 9-10 reopen days (error back at 0.7), so a correct screen scored 0. The truth is now taken from a snapshot of the learner log taken when the summary was read (`learners.js driveSession` `res.logSnap`, `cats/proof.js`).
Stub-driven findings that are NOT driver bugs (feature authors take note): the stub's Today root must read `data-today="plan"` on its start screen (the driver only taps `[data-today-start]` on step `plan`), and stub drill ids must not share the `cls` range 300-409 with the gauge's injected drills or the 1/3/7 model sees collisions.

## Probes (veto tamper probes, `probes.js`, merged from PROBES.md; re-run at re-freeze, includes clipping-scope and text-reward probes)
Root poker-zenith6. Each probe tampers a throwaway page of the served app (430x932 dsf3) and checks the veto function fires; the control column is the same check on the untouched page.

| probe | result | fires on tamper | fires on clean page | detail |
|---|---|---|---|---|
| network guard (fetch http://example.com + img example.org) | OK | true | false | ["http://example.com/x","https://example.org/p.png"] |
| green rule (green div on home) | OK | true | false | [{"label":"home phone","el":"#probeGreen","prop":"background","color":"rgb(46, 204, 64)","text":"tamper"}] |
| green rule exempt (.rec coach pick stays silent) | OK | true | false | [] |
| clipping (button off-screen right) | OK | true | false | ["#probeClip:cut-by-overflow-x","#probeClip2:cut-by-overflow-x","#probeSafe:inside-safe-area"] |
| clipping (button cut by overflow:hidden ancestor) | OK | true | false | "" |
| clipping (button inside 47px top safe-area, phone label) | OK | true | false | "" |
| clipping safe-area only applies to phone label | OK | true | false | "" |
| reward detection (stagnant learner: data-earned, reward, personal best; hidden ignored) | OK | true | false | [{"kind":"earned:leak-closed","text":"Leak closed"},{"kind":"reward","text":"Nice"},{"kind":"personal-best","text":"Personal best: 80%"}] |
| clipping scope: clipped button on NEW screen (data-today) is isNew=true (veto) | OK | true | false | ["#probeNewClip:true","#probeOldClip:false"] |
| clipping scope: clipped button on pre-existing screen is isNew=false (note only) | OK | true | false | "" |
| reward detection: text-only "Personal best" (no data-earned) flagged | OK | true | false | [{"kind":"text","text":"Personal best this week"}] |
| L-old fixture loads: 300 hands kept, no pageerror, 3 leaks incl river unfaced check | OK | true | false | {"hands":300,"errs":[]} |
| pageerror capture (injected uncaught exception) | OK | true | false | ["probe-uncaught"] |
