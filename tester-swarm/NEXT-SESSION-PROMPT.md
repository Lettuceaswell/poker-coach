# Fix session launch prompt, Round 02 backlog (paste everything inside the fence)

Before pasting: answer the 27 DECISIONs in `tester-swarm/rounds/round-02/report.html` (section 1), then edit the override line below.

```
Fix/build session for the Tester Swarm Round 02 backlog. Use a workflow: fan out subagents in parallel lanes by file ownership. Up to 12 agents is fine.

READ FIRST, in order:
1. CLAUDE.md (auto-loaded), LOG.md, TODO.md, SPEC.md (feature decisions + the rejected list).
2. tester-swarm/backlog.md: items B-096…B-194 (Round 02), plus rows marked "regressed R2" (B-007, B-014) and "partial R2" (B-004, B-030, B-035, B-061). Root causes with file:line.
3. tester-swarm/rounds/round-02/triage.md and triage-parts/LEAD-VERIFY.md (V1-V6, verified in code).
4. Skim tester-swarm/rounds/round-02/report.html for the why behind each item.

SCOPE
- Every open AUTO item from Round 02 and the regressed/partial rows.
- Every Round 02 DECISION item: I approve "My pick" for all of them, except: [none: edit this line, e.g. "B-096 b, B-123 c"]. Record each decision and what was built in SPEC.md (the reopened ones update their old SPEC entry).
- Not PARK items.
- Pinned first, in order: B-007, B-014, B-096 (bot + pool-model turn folds: per-archetype fold targets in a config the tests check), B-097 (over-fold mirror leak + close guard + call-right light-call drill items), B-098, B-099, B-100 (second close path), B-101, B-102, B-103. If anything runs out of room, those ship first.

RULES THAT BITE HERE
- B-096 changes the bots AND poolbr.js: re-run the pool/bot gauges in tools/score (never edit FROZEN files or what they hash) and state the before/after fold-to-bet by street × archetype in LOG.md.
- Balanced vs "vs this table" stay separate in every record. Green = the coach's pick. Swipe-to-fold stays (B-123 keeps it). No runtime AI or paid APIs.
- Any table or sizing change: node tools/table-shots.js in every look, ship only with 0 breaks.
- Before calling it done, run the LOG.md tests covering every file touched; at minimum rules-test, coach-test, run8-grade-test, run8-drills-test, run8-ladder-test, run8-proof-test, run7-mode-test, run6-backup-test, run6-today-test, table-shots. Paste failures.

FINISH
- Mark each item in tester-swarm/backlog.md (Status "fixed R2-fix <commit>") and tick TODO.md. Update LOG.md.
- Bump CACHE in sw.js once, commit, push to main.
- Rebuild swarm profiles: node tester-swarm/kit/build-profile.mjs --minutes 120 (background), then node tester-swarm/kit/extend-closed.mjs --minutes 60, then node tester-swarm/kit/known-issues.mjs.
- Report: items fixed by lane, decisions applied, tests run with results, anything left open, and the Round 03 launch line.
```

## Round 03 launch (after the fix session ships)
```
/tester-swarm:tester-swarm test. Round 03: follow the "Next round should…" in tester-swarm/rounds/round-02/retro.md and the setup checklist in tester-swarm/methods.md.
```
