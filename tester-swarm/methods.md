# Tester Swarm — Methods

**Interaction mode:** live · **Last updated:** Round 01 retro (2026-12-07)

## Setup checklist (lead, every test round, in this order)
1. Start the server once: `python3 -m http.server 8765 --bind 127.0.0.1` from the project root, in the background. Check `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8765/` returns 200.
2. Rebuild profiles if the app changed since they were built: `node tester-swarm/kit/build-profile.mjs --minutes 45` (background). It writes `kit/profiles/veteran.json` and `veteran-closing.json`; check `kit/profiles/build.log` shows mostly `ready` waits, not `estimate`. River call-down chances are rare (about 1 in 10+ hands), so if `veteran-closing.json` is missing when time runs out, rerun with `--minutes 120`. Smoke-check: open `veteran` and confirm the home ClubWPT top-leak card shows a graded postflop leak.
3. Regenerate known issues: `node tester-swarm/kit/known-issues.mjs` (from backlog.md: open items score 0, fixed items get re-tested).
4. Copy `BRIEF-TEMPLATE.md` to `rounds/round-NN/BRIEF.md`.
5. Make each run's work dir under `tester-swarm/work/<run-id>/` (gitignored), with findings in `rounds/round-NN/findings/<run-id>.md`.
6. Dispatch in **two waves of at most 12 browsers**. 24 at once in Round 01 inflated timings.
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
| **Read the made hand** (new R1) | anyone claiming wrong poker | Write the made hand from the board before claiming an error | R1: would have saved 3 false positives |

## Dropped
| Method | Dropped | Why |
|---|---|---|
| Fast scripted seeding (act in 0.12 s) | R1 | Every postflop decision became "estimate"; 24 findings dropped and the end of the critical path hidden |

## Notes
- Service workers are blocked in the kit, so offline-reload and install can't be tested live. Test them as read-through, or on the real phone.
- Two browsers can't share a profile: each `openApp` is a new phone.
- Orbit review never fired in Round 01 at the ClubWPT table. Check whether it exists there before a run spends turns hunting for it.
