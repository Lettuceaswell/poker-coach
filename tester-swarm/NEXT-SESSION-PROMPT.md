# Fix session launch prompt (paste everything inside the fence)

```
Fix/build session for the Tester Swarm Round 01 backlog. Use a workflow: fan out subagents in parallel lanes and fix everything at once. Up to 12 agents is fine.

READ FIRST, in order (you start with no context):
1. CLAUDE.md (auto-loaded), LOG.md, TODO.md, SPEC.md (feature decisions + the rejected list).
2. tester-swarm/backlog.md: 95 items with root causes (file:line), testers, effort. This is the work list.
3. tester-swarm/rounds/round-01/triage.md (what was verified in code, what was rejected) and tester-swarm/rounds/round-01/triage-parts/LEAD-NOTES.md.
4. Skim tester-swarm/rounds/round-01/report.html for the why behind each item.

SCOPE
- Every AUTO item (50).
- Every DECISION item (24): I approve "My pick" for all of them, except: [none: edit this line to override, e.g. "B-013 c, B-027 b"]. Record each decision and what was built in SPEC.md.
- Not PARK items. Not the harness items, except H-006 at the end.
- Pinned first: B-001…B-009 (data loss, wrong or missing grades, ClubWPT-blind screens). If anything runs out of room, those ship first.

HOW TO PARALLELIZE
- Plan lanes by FILE OWNERSHIP so no two agents edit the same file at once. Suggested lanes (adjust after reading the code):
  1 Data safety: B-001, B-002 (js/backup.js, js/sync.js).
  2 Grading core: B-003, B-004, B-006, B-014, B-019, B-021, B-035, B-037, B-057 (js/postflop/poolbr.js, js/br-view.js, js/club-post-ladder.js, js/club-post-leaks.js, explain.js).
  3 ClubWPT-blind screens: B-009, B-026, B-038, B-041, B-046 (js/review.js, report.js, progress.js, analysis.js, today.js tile).
  4 Leaks & measurement: B-007, B-012, B-016, B-017, B-058 (js/club-post.js, club-home.js, leak-words.js, club-post-leaks.js after lane 2).
  5 Training: B-010, B-011, B-018, B-024, B-025, B-028, B-029, B-030, B-034, B-036 (js/club-post-drills.js, ladder and lessons files, today.js flows).
  6 Table & defaults: B-005, B-008, B-013, B-015, B-020, B-056, B-073 (the table parts of js/app.js, css).
  7 Tools & access: Library/Lab/Export items, B-062, B-074 and the accessibility items.
  Put each remaining AUTO minor in the lane that owns its file.
- js/app.js is shared by several lanes: give it to one lane at a time, or have lanes return small patches the lead applies in order. Agents work in isolated git worktrees; the lead merges lane by lane and re-runs tests after each merge.
- Each agent's acceptance test is the item's repro in backlog.md plus the raw finding it cites (tester-swarm/rounds/round-01/findings/<run>.md), reproduced with the swarm kit when it's a screen behaviour: tester-swarm/kit/kit.mjs (act() waits for the coach's answer, travel(days) moves the clock). Server for the kit: python3 -m http.server 8765 --bind 127.0.0.1 from the project root.

RULES THAT BITE HERE
- Some tests encode the old behaviour that a DECISION deliberately changes (e.g. tools/run8-grade-test.js "close never a mistake" vs B-003/B-004). Update such a test only where the backlog item intends the change, and say so in LOG.md. Never edit frozen gauge files (tools/score/**/FROZEN.sha256 and what they hash).
- Balanced vs "vs this table" stay separate in every record (CLAUDE.md). Green = the coach's pick. Swipe-to-fold stays. No runtime AI or paid APIs.
- Any table or sizing change: node tools/table-shots.js in every look, ship only with 0 breaks.
- Before calling it done, run the LOG.md tests that cover every file touched. At minimum: rules-test, coach-test, run8-grade-test, run8-drills-test, run8-ladder-test, run8-proof-test, run7-mode-test, run6-backup-test, sync-test, run6-today-test, table-shots. Paste failures; don't hide them.

FINISH
- Mark each backlog item fixed in tester-swarm/backlog.md (Status: "fixed R1-fix <commit>") or note why not. Tick the matching lines in TODO.md. Update LOG.md (what changed, how to test).
- Bump CACHE in sw.js once, commit, and push to main (ships to GitHub Pages).
- H-006: rebuild the swarm profiles (node tester-swarm/kit/build-profile.mjs --minutes 120, in the background; check kit/profiles/build.log for "saved veteran-closing.json"), then node tester-swarm/kit/known-issues.mjs, so Round 02 can start (plan: tester-swarm/ROUND-02-PLAN.md).
- Report: items fixed by lane, decisions applied, tests run with results, anything left open and why, and the one-line command to launch Round 02.
```

## Round 02 launch (after the fix session ships)
```
/tester-swarm:tester-swarm test. Round 02: follow tester-swarm/ROUND-02-PLAN.md and the setup checklist in tester-swarm/methods.md.
```
