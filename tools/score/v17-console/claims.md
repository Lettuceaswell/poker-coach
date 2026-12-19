# Gauge v17-console: the desktop becomes a management console (frozen 2026-12-18, before any console build)

ROADMAP Phase F (Face). Levi backtracked the desktop on 2026-12-18 (`taste-team/rounds/round-07/BACKTRACK.md`): on a computer the app is
a phone stranded in the middle of the screen. It becomes a **management console** (SPEC.md "Taste-Team round 7": I-683 Grid / Flag /
Debrief frame, I-608 Ticker Tape, then I-663, I-639, I-641, I-602, I-629, I-671). His words: "frictionless legibility and have more
available than what we currently see ... feel like a hustler and an expert strategist or optimizer ... dopamine maxxed."
House rules that bind it: nothing for live play; Balanced and vs-this-table never mix; green = the coach's pick only (console up / down =
gold / red); no faked numbers; rewards only for better decisions; plain words; one look (navy jewel, faces).

**Never edit a claim, a constant, `check.mjs` or `reviewer-prompt.md`.** Append rulings at the bottom. `FROZEN.sha256` covers all three.

## Setup (every row)
- Player: the returning ClubWPT player, `tools/score/v13-face/returning-store.json` (43 hands on 2026-12-17, Table Rating 1271), settings
  table = clubwpt, 8 seats, coach "After I act", fast. Timezone America/Chicago, the clock set by Playwright (`page.clock`).
- Last graded decision = the newest stored hand, 2026-12-17 10:41. Phase clocks: **FLAG** = 20 min after it; **DEBRIEF** = 2026-12-18
  07:00 (first open after 5 a.m.); **GRID** = 15:00 the same day, a second open after the 07:00 one.
- "Console home" = the first screen at >= 1000x600 at the GRID clock (opened at 07:00, then reopened at 15:00). Sizes **1920x1080,
  1440x900, 1366x768**, device scale 1, a desktop (mouse) context.

## Hooks the console must carry (how the checker finds things; the build adds them)
| hook | meaning |
|---|---|
| `[data-console]` | the console root, visible on the console home at >= 1000x600 |
| `[data-tile="<name>"]` | every tile; `data-track="table" \| "balanced" \| "results"` on any tile showing a grade or BB number |
| `[data-track-label]` | the visible track label inside such a tile (one text per track, different between tracks) |
| `[data-hero]` | the hero slot; holds exactly one `[data-tile]` |
| `[data-phase-badge][data-phase="grid\|flag\|debrief"]` | the phase badge, visible text |
| `[data-ticker]` > `[data-leak="<leak id>"][data-n][data-price]` | the Ticker Tape: one item per leak type; `data-n` = spots in the store, `data-price` = BB per 100 of that leak's decisions (absent when n = 0) |
| `[data-next-step]` | the one next-step control (exactly one visible) |
| `[data-launch-table]` (or `#modeCash`) | launches the table mode |
| `[data-console-strip]` | optional: the folded console while the table is up (I-682), at most 64 px tall |
Rows C6-C8 and G6 are **n/a while no `[data-console]` exists** (the v142 baseline). Once a `[data-console]` exists, a missing hook is a fail.

## Target rows
| id | claim | bar |
|---|---|---|
| C1 | **Space used.** At each size, the share of the viewport in empty 32x32 px blocks (edge blocks by their real area). A block is empty when every pixel is within 10 (max channel difference) of the *background reference*, or when the block is one flat colour (every channel's range <= 10). Background reference = the same page re-shot with everything hidden except elements covering >= 50% of the viewport (their backgrounds stay, their text is made transparent). So an empty panel, a flat tile interior or a full-screen texture counts as empty. | <= **25%** at every size |
| C2 | **Five questions at a glance.** 3 independent reviewer agents per size, each shown only `console-<size>.png`, answer Levi's five questions (Am I winning? What did I do wrong? What do I do next time? What should I do today? Am I getting better?) from the screenshot alone; a grader marks each answer 1 only when it is specific, visible on the shot and correct against `state.json` (`reviewer-prompt.md`, verbatim). | median >= **4 of 5** at every size |
| C3 | **The feeling.** The same reviewers, 1-10: "this makes me feel like a hustler running a poker business, an expert reading his own operation", with one line why. | median >= **8** at 1920x1080 and 1440x900 (1366 reported) |
| C4 | **Taps from cold open to the first graded decision.** At 1440x900, exactly one visible `[data-next-step]`; one click on it puts a graded decision on screen (a table turn with fold/check/call/bet/raise buttons in `#actions`, or a drill spot with enabled `.drill-acts` answers) within 2.5 s. | **<= 1** |
| C5 | **Green discipline.** On the console home (not the table mode), visible elements whose computed text colour (own text), background colour, any drawn border or outline, background-image gradient stops, box-shadow colours or SVG fill / stroke is green: hue 85-165 deg, HSL saturation >= 0.30, lightness 0.15-0.85, alpha >= 0.15. Card faces (`.card`, `.ct`, `[data-card]`) exempt (four-colour deck). Green image pixels are reported, not gated. | **0** at every size |
| C6 | **Never mixed.** On the console, every visible tile whose text holds a BB number, "BB/100", "N right / wrong / mistakes", a rating number or "grade" carries `data-track` (table / balanced / results) and, for table and balanced, a visible `[data-track-label]`; one label text per track, different between tracks; a tile never holds a different `data-track` inside it nor the other track's label; a `results` tile (real chips won or lost) shows no grade words (right, wrong, mistake, leak, grade, lost to, cost); no such number sits on the console outside a tile. | **0** violations at every size |
| C7 | **Phases.** At 1440x900 in one context, the clock at FLAG, then DEBRIEF, then GRID (the app reopened each time): the badge's `data-phase` equals the seeded phase and its text is non-empty and different in each; the hero holds a different tile (name and text) in each; every non-hero tile keeps its cell (position and size within 2 px of GRID). | **3 distinct**, 0 tiles moved |
| C8 | **The ticker reconciles.** At 1440x900: visit 1 at GRID, then the store changes (`club-post-light-call` loss +30 BB, `club-post-over-fold` loss -40 BB in `pc-club-post-v1`, edited while the app is closed), visit 2 the next day 15:00. In both visits the ticker holds the 8 leak types (`STAGE_IDS` of `js/club-post-leaks.js`; extra ids only from `club-post-*`); each item's `data-n` = the store's n; each priced item's `data-price` and a number in its visible text equal the independent recomputation round1(100 x loss / n) from the raw stored `pc-club-post-v1` within **0.05** (the app's `priceOf().perSpot` is cross-checked and reported); an item with n = 0 has no price. Visit 1 shows no arrow (no last visit yet). Visit 2: light-call shows exactly one ▲ in red (hue 340-15), over-fold exactly one ▼ in gold (hue 35-55), every other item no arrow. | **0** mismatches |
| L1 | **Levi's score** after using the console, 1-10, in his words in LEDGER.md. | reported, not a ship gate |

## Guard rows (must hold)
| id | guard | bar |
|---|---|---|
| G1 | One look on the console (v15-one rules) at each size: text in Nunito / Lilita One, near-black pixels (RGB all < 14), Linear lavender. | font >= 95%, near-black <= 8%, lavender 0 |
| G2 | Page errors on every console load in the run. | 0 |
| G3 | Desktop table mode keeps today's docked coach and keys (as `1440x900-flop-always` in the round-07 pack): launched from `[data-launch-table]` (or `#modeCash`), coach Always, at the hero's flop turn a visible "Coach picks" / "Coach's pick" text sits in a pane at least 280 px wide starting right of 60% of the width; the call / check button shows a key hint, and pressing that key acts. | all true |
| G4 | No console tile while the table mode is up: visible `[data-tile]` = 0; `[data-console]` and `[data-console-strip]` at most 64 px tall. | true |
| G5 | The console home does not scroll (page scroll height - viewport <= 1 px) at each size. | 0 |
| G6 | No clipped tile: visible tiles whose content overflows (scroll size > client size + 2 px). | 0 (n/a with no console) |
| G7 | Smallest visible text (computed font size, `kbd` exempt) at each size: no cramming to win C1. | >= 11 px |
| G8 | The phone keeps the phone: at 390x844 no `[data-console]` or `[data-tile]` is visible. | 0 |
| G9a | `node tools/score/v13-face/check.js`: H-row fails (phone Home). | <= 0 (the v142 baseline) |
| G9b | `node tools/table-shots.js`: 8-max breaks; 8-max "after" breaks; 6-max reported. Run when the load is under 10. | 8p <= 0, 8p-after <= 3 (the v142 baseline: 3 x T11, the status line) |

## How to run
`node tools/score/v17-console/check.mjs --label <name>` (about 5 min; `--quick` skips G9a and G9b). Exit 0 when every mechanical row
passes. Then the reviewer protocol in `reviewer-prompt.md` for C2 / C3. One ledger row per run in `LEDGER.md`.

## Done when
C1, C4-C8 and every guard pass, C2 and C3 pass on one run, and Levi's L1 is recorded.

## Rulings
(append below; never edit above)
