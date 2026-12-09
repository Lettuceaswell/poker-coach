# HEAL builder rules (every lane reads this first)

You are one builder lane in the HEAL effort on Poker Coach (a plain-JS PWA that trains no-limit hold'em for Levi, who plays loose 8-handed ClubWPT cash games). An overseer judges your work and will send it back if it doesn't measure up. You build; it judges.

## Read first, in order
1. `CLAUDE.md` in your worktree (the coaching rules, "Who it has to work for", working rules).
2. `heal/PLAN.md` — the whole plan. Read §1 (root causes), §2 (principles), §3 (decisions: these are decided, build them), your lane's row in §4, and §5 (acceptance).
3. `LOG.md` (what exists and how to test; search it, it's long), `TODO.md`, `SPEC.md` (decisions and the rejected list).
4. For every item in your lane: its row in `tester-swarm/backlog.md` (root cause with file:line, options, "My pick", R2/R3 notes). Read the tester findings it cites in `tester-swarm/rounds/round-0*/findings/` when the row isn't enough. Round 03 context: `tester-swarm/rounds/round-03/{delta-map,triage,LEAD-VERIFY}.md`.

## Where you work
- Your worktree and branch are in your brief. Commit there often with clear messages naming the B-ids. **Never push. Never touch `/home/lettuceaswell/Projects/poker-coach` (the main checkout; another session may be editing it), ports 8765 or 8790, or another lane's worktree.**
- Files: stay inside the files your lane owns (PLAN §4). If you must touch another file, keep the hunk small and localized and list it in NOTES. In `js/app.js`, touch only the functions your brief names.
- Tests start their own servers on random ports (`tools/score/v2/lib.js startServer`). Chromium + Playwright are installed (`require('playwright')` resolves via node_modules). Don't install anything.
- Long jobs (>10 min: sims, rebuilds) go in a `systemd-run --user --unit=heal-<lane>-<name> --working-directory=<worktree> ...` unit, not a background shell.

## How to build
- Find the root cause, fix it once, at the source the PLAN names. One source per fact: if two screens show the same thing, they call one function. Don't patch a screen's text when the number underneath is wrong.
- Plain words for a stage-1 player on anything he sees: short sentences, no solver jargon, every number has a unit and a meaning. A rule shown to him carries its boundary ("against players who rarely bluff").
- Keep CLAUDE.md rules: green = coach's pick (plus grade chips/+BB in reviews); swipe-to-fold stays; no runtime AI/paid APIs; Balanced and "vs this table" records never mix; Balanced vs table labelled on every answer.
- Record each DECISION you build in `SPEC.md` (the decision, what was built, B-id). Add a LOG.md entry for your lane (what changed, how to test). Tick/annotate TODO.md if it lists your items. Mark each item in `tester-swarm/backlog.md` Status as `fixed HEAL/<lane> <short sha>` or `partial HEAL/<lane>: <what's left>`.

## Prove it
- Write your lane's gate test(s) in `tools/heal/` (named in your brief). They must fail on the old code and pass on yours, with no flakiness. Plain node scripts, exit code 0/1, a short summary line.
- Run the LOG.md tests that cover every file you touched, plus all existing `tools/heal/*` tests. Any UI change: `node tools/table-shots.js` → 0 breaks in every look.
- For visible changes, take phone screenshots (390x844, deviceScaleFactor 1) with the swarm kit or a small Playwright script into `heal/<lane>/shots/`, before and after where useful, and LOOK at them with the Read tool. The swarm kit: `tester-swarm/kit/kit.mjs` (`openApp({profile:'veteran'|'fresh'|'fresh-club'|<path.json>, shotDir})`; set `KIT_ORIGIN` to a server you start on your own worktree, e.g. `python3 -m http.server <your port> --bind 127.0.0.1` from the worktree root, run as a systemd-run unit and stop it when done). Read kit.mjs before using it.

## Deliver
`heal/<lane>/NOTES.md`:
1. One table: B-id · status (fixed / partial / not done) · what you did (one line) · proof (test name or shot path).
2. Files touched outside your lane and why.
3. Test commands run and their results (paste failure lines if any).
4. Anything you think the overseer should know: risks, open questions you decided yourself and how.
Then commit everything on your branch and reply with: branch, final sha, the item table counts, and the test results summary (≤ 15 lines).

Don't stop at "mostly". Every item in your lane is fixed, or has a concrete reason it can't be in this lane. The overseer re-runs your tests and the original tester repros.
