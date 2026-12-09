# Tester Swarm — Context

**Project:** Poker Coach
**Type:** pwa (plain-JS, phone-first, no build step)
**Interaction mode:** live (local copy on http://127.0.0.1:8765, Playwright Chromium at iPhone 17e size 390x844 with notch/home-bar insets)
**Bootstrapped:** 2026-12-07 · **Last revised:** 2026-12-09 (Round 03: vision-gap round on snapshot d4221bb, port 8790; vision clause added from CLAUDE.md "Who it has to work for")

## What it is
A no-limit hold'em trainer that runs entirely on the phone. You play hands at a simulated table against bots modelled on the ClubWPT Gold pool (8-handed, loose, recreational, 5% rake), a coach grades each decision two ways (Balanced = solver equilibrium, vs this table = best response to the pool model), the app finds your costliest leaks in BB, and then trains them with drills, lessons, a ladder, concept cards and spaced repetition. Used before or after a real session, never during one (the site bans tools while its client is open).

## Who it's for
- Levi: plays NLHE cash on ClubWPT Gold, 8-handed loose rec games. Weakest and most valuable area: **postflop play in loose games**.
- Players like him who want to beat soft online cash games and study on a phone in short sessions.

## The vision (Levi, 2026-12-08; CLAUDE.md "Who it has to work for")
A low-IQ player climbs from losing, to crushing a loose 8-handed table, to one day beating pros. Every screen must be legible to him and answer his real, unspoken questions. Concepts are legible at the bottom and have substance to the top; the simple version stays true. Open idea: the app advances with him through stages (epochs). Round 03 measured the gap: rounds/round-03/delta-map.md.

## Critical path (every tester is judged against this)
Levi gets **measurably better at postflop play in loose 8-handed ClubWPT games**, and can see it inside the app. Loop: play hands at the ClubWPT table → each decision is graded (Balanced / vs this table) → the costliest leak shows in BB → drills, lessons and reviews aim at that leak → the leak's cost drops and the app shows the before → now.

## Core loop
1. Open the app (launch page = home menu) and pick what to do (Today, Warm-up, Play).
2. Play hands at the ClubWPT 8-Max table (swipe up to fold, Check/Call, Raise, raise sheet).
3. Read the coach after acting: grade, Balanced vs "vs this table" answers, Why panel.
4. Review: hand replay, Hands list, Analysis, Hand review, Report.
5. See the leak: "Why you're losing", ClubWPT top postflop leak card, Progress.
6. Train the leak: Today, Warm-up, Drills, Quiz, Ladder, Concepts.
7. Come back another day: due reviews, leak closed moments, before → now.

## Surfaces (zones used for the swarm)
- **A · Launch & daily:** launch page/home menu, ClubWPT top-leak card (#clubHome), Today (#modeToday), Warm-up (#modeClubWarmup), top bar (back, blinds, unit, gear), Play tile.
- **B · Table:** ClubWPT 8-Max table (#modeCash): seats, profiles (tap stack), board, coach line, swipe-to-fold, Check/Call/Raise, raise sheet (presets, slider, typed box), end-of-hand result, replay, Read-the-table question, auto top-up, new table.
- **C · Review:** Hands (#menuHands, filters/sort), hand replay + review, Hand review (#menuReview), Analysis (#menuAnalysis: Range, History, Opponents, Board, Odds, Leaks, Stats, Tools), orbit review, Report (#menuReport).
- **D · Training:** Drills (#modeDrills), Quiz (#modeQuiz), Ladder (#modeLadder), Concepts (#modeConcepts), Warm-up items, hints/reveals/Next.
- **E · Measurement:** Why you're losing (#menuLeaks), Progress (#menuProgress), Trend, leak closed moments, ClubWPT top-leak card numbers, calibration/read-the-table stats.
- **F · Settings, data & tools:** Settings (gear: coach mode, table, Looks x5, speed, ripple, auto-fold), Your data (backup/restore/sync), Library (#menuLibrary), Lab (#menuLab), Export (#menuExport).

## How to run and drive
Server: `python3 -m http.server 8765 --bind 127.0.0.1` from the project root (the lead starts it once per round).
Kit: `tester-swarm/kit/kit.mjs`; full setup checklist and drive commands are in `methods.md`.
Profiles: `fresh` (true first launch: the app's own defaults, currently 6-max and coach "After I act" since R1-fix), `fresh-club`, `veteran` (graded ClubWPT history, flop/turn light-call leak; rebuilt R1-fix), `kit/profiles/veteran-closing.json` (same player after improving; 16/20 latest, can't close on its own), `kit/profiles/veteran-closed.json` (closing + 20 hands folding every flop/turn bet: light-call leak closed 45% → 100%, moment unseen). Build with `kit/build-profile.mjs`, then `kit/extend-closed.mjs`.

## Known risks
- Nothing measured on the real iPhone; insets are simulated.
- River "vs this table" answers are withheld/thin (pool model misses on rivers).
- Feature sprawl (63 modules, many menus) vs a player who opens the app to play a few hands.
- Already-known issues are generated from backlog.md by `kit/known-issues.mjs` into `known-issues.md`.
- Acting before the coach's answer is ready records an ungraded estimate (B-005); multiway turns may never be ready.
- Screens that ignore the ClubWPT store (B-009) until fixed.

## Out of scope
- Solver internals and test tools under tools/ (unless a number on screen is visibly wrong).
- The sync server (server/) and anything on the live GitHub Pages site.
- Desktop layout (phone first).
