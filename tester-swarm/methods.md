# Tester Swarm — Methods

**Interaction mode:** live · **Last updated:** Round 04 retro (2026-12-20)

## Setup checklist (lead, every test round, in this order)
1. Start the server once: `python3 -m http.server 8765 --bind 127.0.0.1` from the project root, in the background. Check `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8765/` returns 200.
2. Rebuild profiles if the app changed since they were built: `node tester-swarm/kit/build-profile.mjs --minutes 45` (background). It writes `kit/profiles/veteran.json` and `veteran-closing.json`; check `kit/profiles/build.log` shows mostly `ready` waits, not `estimate`. River call-down chances are rare (about 1 in 10+ hands), so if `veteran-closing.json` is missing when time runs out, rerun with `--minutes 120`. Smoke-check: open `veteran` and confirm the home ClubWPT top-leak card shows a graded postflop leak.
3. Regenerate known issues: `node tester-swarm/kit/known-issues.mjs` (from backlog.md: open items score 0, fixed items get re-tested).
4. Copy `BRIEF-TEMPLATE.md` to `rounds/round-NN/BRIEF.md`.
5. Make each run's work dir under `tester-swarm/work/<run-id>/` (gitignored), with findings in `rounds/round-NN/findings/<run-id>.md`.
6. Dispatch by **browser slots, at most 12 at once**: send the next run as each one returns (R2: faster than two fixed waves, same cap). Runs that need a special profile go when it exists.
6b. **Check every fact you put in the brief against the code first** (R2: the brief wrongly said orbit review fires at ClubWPT).
6c. Need the leak-closed moment? Run `node tester-swarm/kit/extend-closed.mjs --minutes 60` (background) after the profile build; it writes `kit/profiles/veteran-closed.json` (R2: ~20 hands).
7. One **idle-timing run** goes first, alone: answer-ready time per street and pot size (HU / 3-way / 4+), 30 decisions. Only its timings count.

## Drive commands
Kit: `tester-swarm/kit/kit.mjs`. `openApp({ profile, viewport, insets, shotDir, offline, slowNet, startDays })` returns `{ page, shot, seen, act, fold, waitAnswer, travel, errors, close }`.
- `act(type)` waits for the coach's answer (`window.__poker.br.job().state` leaves "working") before acting, like a human. `{ fast: true }` is only for deliberate speed tests.
- `travel(days)` moves the page clock and reloads (Playwright page.clock).
- Profiles: `fresh` (true first launch, app defaults), `fresh-club`, `veteran`, or a path such as `kit/profiles/veteran-closing.json`.
Screen map: `node tester-swarm/kit/map.mjs <dir>`.

## Methods in use
| Method | For rungs | Description | Yield (rounds) |
|---|---|---|---|
| Launch-first walk | all | Every run starts at the launch page and reaches its zone by tapping | R1: used by all 24 |
| Zone sweep | all | Open every control in the zone, in both states given | R1: ~300 findings |
| Core-loop walk | all | Play → grade → leak → train → see change, noting every hesitation | R1: most pinned items |
| Cold start / 3-second test | Imbecile, Novice | First 60 s with zero knowledge | R1: jargon and onboarding, mostly parked |
| Cross-screen consistency | Competent, Power, Veteran | Same number, grade or leak on two screens must agree | R1: B-003, B-009, B-017 |
| Abuse | Destructive | Double taps, back mid-animation, junk input, reload mid-hand, offline | R1: best yield per finding (B-002, B-008) |
| Accessibility pass | Accessibility | 360x740, text size, contrast, targets, colour-only meaning, slow net | R1: B-074, targets |
| Expert audit | Field veteran, domain roles | Judge advice and design against the field's best practice | R1: T09 fed 6 of 9 pinned items |
| **Clock travel** (promoted R1) | Learning, returning player | `travel(1/3/7/16)` between visits; check due counts, spacing, leak-closed | R1: only T11-D, found missed drills never return |
| **Always-X baseline** (promoted R1) | Learning, skeptic | Answer Fold/Check to every item; compare with the real score | R1: Ladder always-fold pass, Today 11/13 |
| **Graded-profile build** (new R1) | lead | Profiles built by `act()`-ing, never faster than the answer | — |
| **Idle timing check** (new R1) | one run | Alone on the machine; the only source of timing claims | — |
| **Read the made hand** (new R1) | anyone claiming wrong poker | Write the made hand from the board before claiming an error | R1: would have saved 3 false positives · R2: 0 board-misread drops |
| **Bot simulation** (promoted R2) | ClubWPT grinder, pool-data persona | Run the app's own bots for 10k+ hands and measure fold/call/raise by street × archetype; compare to real pool numbers | R2: T10-P found the turn fold wall (B-096, pinned) |
| **Carry state across openApp** (promoted R2) | clock travel | Dump localStorage to a JSON in the work dir and pass its path as `profile` to the next openApp | R2: T13-R's 16-day trajectory on one phone |
| **Blanket-strategy profile** (new R2) | lead | Build a profile by one blanket rule (fold every bet) and ask whether the app rewards it | R2: exposed B-097 from three angles |
| **Write as you go** (new R2) | all | Findings file created early, appended per finding, STATUS at the end | R2: no run lost findings |
| **Teach-back + transfer** (new R3) | all live runs | After every coach/Why/reveal: restate it in persona words, say what you'll do next time, then check the next similar spot | R3: exposed 24 formed rules, 0 fully true (Okafor catalogue) |
| **Question-first** (new R3) | low stages | Write the question in your head before reading the screen; record whether the screen answered it | R3: Bea's question-coverage table |
| **Wave-2 log mining** (new R3) | analysts (opus, no browser) | Experts read every wave-1 think-aloud log + screenshots for wrong takeaways and unanswered questions | R3: T16 8 and T11 root causes; highest unique counts |
| **Frozen snapshot on own port** (new R3) | lead | `git worktree add --detach ../poker-swarmN <live sha>`, copy data/*.bin *.vis, serve on its own port via systemd-run, `KIT_ORIGIN=` in every command | R3: no clash with a live editing session |
| **Pre-declared headline gaps** (new R3) | lead | Name the known headline gaps in the brief so testers file moments, not the headline | R3: 1 repeat in 212 |
| **Real-profile copy** (new R4) | all live | Copy Levi's synced profile (`~/.local/share/poker-sync/profiles/<user>/current.json` → its `stores`, values stringified, minus debug keys) into each tester's work dir; `startDays: 1` for a fresh Today | R4: every finding was on his own drills |
| **Reason log + rule transfer** (new R4) | live | Verbatim reason per spot, teach-back, inputs ledger; predict the next spot from collected rules only | R4: Jess 16/21 held, 3 silent breaks |
| **Corpus via the app's own code** (new R4) | analysts | Dump the baked drill pool to corpus.jsonl and re-run the app's reason code on every spot; count contradiction classes | R4: T18 RC table, root cause in one pass |

## Dropped
| Method | Dropped | Why |
|---|---|---|
| Fast scripted seeding (act in 0.12 s) | R1 | Every postflop decision became "estimate"; 24 findings dropped and the end of the critical path hidden |

## Notes
- Service workers are blocked in the kit, so offline-reload and install can't be tested live. Test them as read-through, or on the real phone.
- Two browsers can't share a profile: each `openApp` is a new phone.
- Orbit review is switched off at ClubWPT in code (js/history.js:119; B-128 DECISION). It fires at 6-max.
- Timing: only the idle run counts. R2 baseline: ready answers <= 1.1 s; 8 of 45 multiway turn/river spots ended "estimate" (trust gate, B-098).
