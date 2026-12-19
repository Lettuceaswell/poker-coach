# Taste-Team — Essence

**Project:** Poker Coach
**Type:** app (plain-JS PWA, phone-first, no build step)
**Interaction mode:** live (static server; pack in rounds/round-NN/pack/)
**Bootstrapped:** 2026-12-17 · **Last revised:** 2026-12-18 (R07)

## What it is
A no-limit hold'em coach and solver that runs on the phone. You play hands at a simulated ClubWPT Gold table (8-handed, loose, recreational, 5% rake), every first-sight decision is graded in BB against the app's answer (two kinds, never mixed: **Balanced** = solver equilibrium, **vs this table** = best response to a stated pool model), and a Glicko-2 **Table Rating** climbs through six stages with frozen exams. Leaks are priced in BB and trained with drills, a Ladder (the stage path), concept cards with spaced repetition and a weekly held-out check-up. The PC runs overnight solves; the phone solves live. Everything is for before or after a real session, never during one.

## Who it's for
- Levi: plays NLHE cash on ClubWPT Gold; weakest and most valuable area is postflop play in loose multiway pots. Won't type in real hands.
- A low-IQ player who wants to climb: losing → crushing a loose table (Stage 3, the goal for now) → one day beating pros (Stages 4–5).
- Every screen must answer his unspoken questions: Am I winning? What did I do wrong? What do I do next time? What should I do today? Am I getting better?

## North Star
Improve a poker coach/solver app to reach entirely "game theory optimal", teach better than Duolingo, feel better to play than PokerStars on mobile and desktop, be worth more money than the most expensive solvers available, be entirely dopamine maxed to ensure users return often, and be perfectly **frictionless** without losing any content or value. (Levi, 2026-12-16)

## The grain
**At its best it is:** an honest coach with a game's face: every reward is earned by a better decision, priced in BB, against an answer the engine actually believes.
**It would stop being itself if:** it rewarded showing up instead of deciding better, mixed exploit and equilibrium grades, faked a number, or became something to use during a live hand.
**Best ten seconds:** Today's set end: "+16, 1078 → 1093" over "Fixed it: 2 returns you missed before, now right (+7.2 BB)" — a number that moved because of decisions he can name (8 of 13 tasters, Round 1). Round 2: the Today reveal, "Right +8.3 BB", the Need 29% / Win 5% bar, then NEXT TIME DO FOLD, BUT IF you hold a pair or stronger — one rule, one price, one exception (4 of 7 tasters). Round 4 (seen by solver-owning regs): the gold "DEPENDS ON THE TABLE / Watch for…" box on the Ladder reveal, the engine saying out loud what its answer leans on (4 of 7). Round 5 (one thumb, live app): swipe-to-fold, the cards following the thumb and flying off (3 tasters). Round 7 (desktop at 1920/1440): the docked coach beside the felt ("Coach's pick: Bet a third of the pot, +0.2 BB vs checking" over IF / DO / UNLESS) and the hand result ("You lost 17 BB" + NEXT TIME), 4 + 4 of 8: the only desktop states where the width earns its place.

## Rules every idea lives under (from CLAUDE.md / ROADMAP)
- Nothing for use during a live hand (the site bans it). No runtime AI, no paid services; phone solves live, PC solves overnight.
- Balanced and vs this table never mix. Only trusted answers grade him.
- Phase F (the face) never changes a grade, a number or a store.
- Green = the coach's pick. Swipe-to-fold stays. Reward wording counts up, never grades.
- No manual hand entry, ever. Plain words, no solver jargon on his screens.
- Every idea names the ROADMAP phase (A Truth, B Measure, C Climb, D Depth, E Ceiling, F Face) and the number it moves.

## What exists
- Home (v114–v120): navy jewel game look; Table Road (Clash-Royale style) with the Table Rating ± band, five rivals with faces (Bea maniac 921, Cal station 1235, Sam casual 1347, Carl nit 1503, Kim reg 1683), rivals above you hidden, rival cards (Chess.com-bot style), arenas = stages; the path; the after-session moment; "Everything" view with the old home.
- Table Rating + Balanced Rating (Glicko-2), spot ratings shown on reveal ("this spot 1350, you 1240"), rating history chart, rating moments after a set ("+18 → 1258").
- Six stages (New, Floor, Not losing, Crushing the loose table, Solid vs good players, Beats thinking players), exams frozen in js/exams.js; placement test; weekly held-out check-up (~20 spots).
- ClubWPT 8-max table ("Loose table") and 6-max "Tight table": blue felt, faces for every player (78), bet chips with BB and %, swipe-to-fold, raise sheet, sound + haptics on earned beats (v118, v121), turn-order highlight (off by default).
- Coach reveal: grade chip, Balanced vs vs-this-table answers, Why card (built from numbers), range grid, opponent range peek, hand-strength-in-range, board read, EV per action, trust gate ("not trusted here yet").
- Hand replay, Hands list, Analysis (8 tabs), Hand review, Report, orbit review with 90% calibration questions.
- Leaks: 8 drill-backed leak types priced in BB + habits (shape.js), "Why you're losing", leak-closed moment, the why tag, diagnostic questions (built, not all shipped).
- Training: Today (edge-served at 70–85%), Warm-up (pre-session, fills in the table he's about to play), Drills, Quiz (5 kinds, 1/3/7/16-day schedule), Ladder (13+ rungs, idea → worked example → fading drills → 6-of-8 checkpoint, test-outs), Concepts (formulas, honest memory meters), Lessons.
- Earned loop: solving streak (day counts only with one right), learning quests, day pips (first 5 right), chase strip with Sam riding along, one hero + one button at set end.
- "Depends on the table" marks (v125): 40 fragile Ladder spots carry a mark and a watch-for line, kept out of checkpoints/test-outs, graded amber.
- Solver: river CFR+ (verified vs exact LP), 3-player river solve, node-lock Lab, rake-aware postflop, pool-aware ClubWPT flop library v2 (overnight solves), preflop pool solves, multiway value-bet trust gate.
- Bots from 51+ real ClubWPT profile cards (station, maniac, nit, casual, reg, fish types), a 40-name returning-regular roster.
- Backup/restore/sync, export JSON/CSV. Accounts today: server/sync-server.js on Levi's PC (one account only, user + password, device tokens, revision guard, old copies kept; reachable only on his Tailscale network), signed in from Gear → Your data (js/sync.js); backup files named with date and hand count (js/backup.js). Faces: painted clay-style portraits drawn once on the PC (tools/faces/draw.py) into img/faces/table.webp; img/faces/you.webp exists, Settings (Table / Coach / speed / auto-fold).

## What's stored or built but barely used
- Per-decision ledger with cost, assisted flag, coach text (js/ledger.js) — feeds rating and leaks, rarely shown as a story.
- Spot ratings for every spot (difficulty from miss rates) — shown only as one line on reveal.
- E013 sturdy-vs-fragile robustness for 114 Ladder spots (research/optimal/experiments/e013-model-risk) — only a mark on 40.
- Shape numbers (js/shape.js): whole-game shape vs pool types ("you play like the station") — mostly behind Leaks.
- Roster of 40 regulars with types and per-player history (js/roster.js, pc-roster-v1).
- Overnight solve outputs and their arrival times (tools/solve9) — invisible to him.
- Lab node-lock and best-response checks — a power-user room only.
- Calibration hit rate (orbit review) — buried.
- Rating history per week, exam flags, check-up dots.

## How to run and look
Start: `python3 -m http.server 8792 --bind 127.0.0.1` from the repo root (round 1: systemd unit taste-pc-8792).
Smoke test: `curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8792/index.html` → 200
Pack: tester-swarm/kit/kit.mjs driven by a scout → rounds/round-NN/pack/walkthrough.md + images.
