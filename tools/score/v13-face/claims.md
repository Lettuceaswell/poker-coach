# Gauge v13-face: a frictionless Home and Settings (frozen 2026-12-17, before any F build past F.1)

ROADMAP Phase F, steps 2 and 5 (Home, Settings). Source: PLAYTEST.md 2026-12-16 notes 3, 5, 6 and the North Star's "frictionless
without losing any content or value". Levi delegated the verdict (/your-call, 2026-12-17). Never edit a claim or a constant below:
append a ruling at the bottom. Ladder, Quiz, Lessons and the review screens get their own gauge (v14) when F reaches them; they are
not scored here.

Run: `node tools/score/v13-face/check.js [--root dir] [--shots dir]` (exit 0 when every claim passes; about 1 minute). It scores the
**returning player** (`returning-store.json`: the store after one full `tools/reading-atlas.js` run on v112, seed 20261215: placement,
44 ClubWPT hands, drills, a check-up) at ClubWPT 8-max, and a **fresh install**, at 390x844 (iPhone 17e) and 430x932, classic look
unless a claim says otherwise.

## What "Home" is
Home = `#menu` while it is on (`#menu.on`). A **start point** is a visible, enabled `button` or `a` inside it whose box is at least
24x24 px, other than the Settings button. "Above the fold" = the whole box inside the viewport with `#menu` scrolled to the top.

## Mechanical claims (the checker)
| id | claim | bar |
|---|---|---|
| H1 | start points on Home, all of the page (scrolled through) | at most **5** |
| H2 | exactly one start point carries `[data-next-step]` (today's one step), and it is above the fold | 1, above the fold |
| H3 | Home's height: `#menu.scrollHeight / clientHeight` | at most **1.15** |
| H4 | one tap on `[data-next-step]` reaches a decision he answers (a hero action button on the table, or an answer button in a panel: `#actions button[data-a]`, `[data-ans]`, `.drill-acts button`, `.quiz-acts button`) within 6 s | 1 tap |
| H5 | unexplained terms: each visible case-insensitive match on Home of a term in TERMS below that is not inside an element with `[data-meaning]` (a tap shows its one-line meaning) | **0** |
| H6 | grade-style counts on Home: matches of `/\b\d+ of \d+\b/` in visible text | **0** |
| H7 | visible text on Home (innerText, whitespace collapsed), characters | at most **350** |
| H8 | Home has its own face: `#menu`'s computed background-color, color and font-family are identical in all five Looks (classic, lounge, arcade, paper, tv) | identical |
| S1 | Settings (`#settingsSheet`) has at least **4** labelled groups (`[data-set-group]` each with a visible heading) | at least 4 |
| S2 | each group fits in one 390x844 screen (group height at most 844 - 47 - 34 px) | all fit |
| S3 | the Stage test row (`#stageRow`) is not visible on a normal install | hidden |
| S4 | every setting that exists in v112 still exists (each `[data-key]` in v112's sheet is present; "without losing content") | none lost |

TERMS (frozen): `Table Rating`, `rating`, `±`, `stage`, `exam`, `check-up`, `checkup`, `leak`, `Balanced`, `vs this table`, `due`,
`rung`, `one button`, `orbit`, `BB/100`, `placement`, `steadying`, `test-out`.

V112_KEYS (frozen; S4): every `data-key` value found in `#settingsSheet` on v112, written by the checker's first run to
`v112-keys.json` and never rewritten.

## Persona claim (reviewers)
| id | claim | bar |
|---|---|---|
| P1 | new-player read: median of 3 independent reviewers | at least **8 / 10** |

How P1 is scored: three reviewer agents each get only the returning player's Home shots at 390x844 (the checker writes them as
`home-390-*.png`) and this prompt, never earlier scores or each other:
> You have never played poker seriously and never seen this app. Read this screen once. Answer in your own words: (1) How am I doing?
> (2) What should I do today? (3) Why will doing it make my number go up? (4) What does each word or number on the screen mean?
> (5) From 1 to 10, how much do you want to tap something right now, and which thing?

A fourth agent grades each reviewer's answers against the app state (`state.json`, written by the checker: rating, band, stage, top
leak, today's plan): Q1-Q4 each 0 (wrong or "don't know"), 1 (partly), 2 (right); Q5 adds its number / 5. Score = (Q1+Q2+Q3+Q4) * 10 / 8,
then averaged with Q5 x 2: `score = 0.8 * qa + 0.2 * (Q5)`. P1 = median of the three scores.

## Done when
Every mechanical claim passes on both sizes and P1 is at least 8, and Levi picked Home's design from compared mockups
(`research/home-mockups-*/`). Ratchet: no ship may raise H1, H5, H6 or H7 once they pass.

## Rulings
- **Ruling (2026-12-17, v120):** S4 ("no setting lost") now reports `look` and `felt`. Both were removed on purpose: Levi asked for one look ("we don't need multiple looks anymore"), gauge v15-one row K1. S4 passes when its only losses are these two keys.
