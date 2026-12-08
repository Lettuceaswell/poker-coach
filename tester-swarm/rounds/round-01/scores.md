# Round 01 — Tester scores

Unique = backlog items no other tester run hit (all buckets; "non-park" in brackets). Top severity is the highest re-rated severity among the items the run fed. Dropped splits false positives from artifacts/known repeats.

## Per run

| Run | Raw | Items fed | Unique items (non-park) | Unique IDs | Top sev | Dropped: FP / artifact-known | In character | Verdict | Note |
|---|---|---|---|---|---|---|---|---|---|
| T01-A | 24 | 11 | 0 (0) | - | major | 0 (-) / 5 | yes | reshape | best: hint gives the answer away (B-010) |
| T01-B | 20 | 8 | 0 (0) | - | major | 0 (-) / 1 | yes | reshape | best: stale grade over new cards (B-015) |
| T02-A | 21 | 15 | 0 (0) | - | major | 0 (-) / 1 | yes | keep | best: leak header gives the answer (B-010), close "either is fine" (B-003) |
| T02-D | 23 | 13 | 1 (1) | B-071 | major | 0 (-) / 0 | yes | keep | best: all-Fold rung-1 checkpoint (B-030) |
| T03-A | 19 | 12 | 0 (0) | - | major | 0 (-) / 3 | yes | reshape | best: same hand 3x in one warm-up (B-018) |
| T03-C | 16 | 9 | 0 (0) | - | major | 0 (-) / 1 | yes | keep | best: call-downs hidden under Estimate (B-019) |
| T04-B | 19 | 14 | 3 (2) | B-068, B-073, B-093 | major | 0 (-) / 0 | yes | promote | best: Good on a -18.8 BB raise (B-003), no Why after acting (B-020) |
| T04-D | 22 | 14 | 0 (0) | - | major | 3 (T04-D-6, T04-D-7, T04-D-8) / 1 | yes | reshape | best: Drill this leak opens wrong drills (B-011) |
| T05-F1 | 21 | 13 | 2 (2) | B-063, B-066 | blocker | 0 (-) / 1 | yes | promote | best: restore wipes ClubWPT (B-001) |
| T05-F2 | 24 | 11 | 0 (0) | - | major | 0 (-) / 0 | yes | keep | best: placeholder 33/33/34 mixes graded (B-021) |
| T06-B | 16 | 7 | 4 (3) | B-008, B-067, B-070, B-092 | major | 0 (-) / 0 | partial | promote | best: double tap arms a pre-action logged as his (B-008) |
| T06-F | 15 | 8 | 0 (0) | - | blocker | 1 (T06-F-14) / 0 | yes | promote | best: bad backup bricks the app (B-002) |
| T07-C | 19 | 13 | 1 (1) | B-060 | major | 0 (-) / 0 | yes | keep | best: 29/29 live postflop ungraded (B-005), replay hides villain action (B-060) |
| T07-F2 | 21 | 9 | 1 (0) | B-094 | major | 0 (-) / 0 | yes | keep | best: unreached placeholder mixes (B-021), Library 6-max vs Export (B-062) |
| T08-C | 20 | 13 | 3 (3) | B-064, B-065, B-074 | major | 1 (T08-C-6) / 0 | yes | keep | best: no text zoom (B-074), tap targets (B-032) |
| T08-D | 17 | 6 | 0 (0) | - | major | 0 (-) / 2 | yes | reshape | best: green option not green (B-031) |
| T09-C | 23 | 19 | 4 (2) | B-047, B-061, B-085, B-090 | major | 0 (-) / 0 | yes | promote | best: grade ignores BB size (B-003/B-004), drill-this-leak (B-011) |
| T09-E | 25 | 9 | 1 (1) | B-058 | major | 1 (T09-E-23) / 0 | yes | promote | best: leak blames bets he never made (B-007), no light-call leak (B-058) |
| T10-B | 20 | 16 | 2 (2) | B-069, B-072 | major | 0 (-) / 0 | yes | promote | best: 8 BB-worse call graded Good (B-003), maniac/station text (B-014) |
| T10-E | 22 | 14 | 0 (0) | - | major | 0 (-) / 1 | yes | keep | best: a third of normal-pace decisions ungraded (B-005) |
| T11-D | 23 | 15 | 2 (0) | B-086, B-095 | major | 0 (-) / 1 | yes | promote | best: Call "Right" under a 23 BB Raise (B-004), no postflop spacing (B-018) |
| T11-E | 22 | 14 | 0 (0) | - | major | 0 (-) / 0 | yes | keep | best: passive baseline 11/13 (B-036), clean after 1 spot (B-012) |
| T12-A | 24 | 15 | 0 (0) | - | major | 0 (-) / 1 | yes | keep | best: Today tile stuck on Placement (B-009), warm-up Play lands on old table (B-049) |
| T12-E | 25 | 15 | 0 (0) | - | major | 0 (-) / 0 | yes | keep | best: three-pace grading test (B-005), 1003 BB/100 from 2 spots (B-012) |

## Per persona

| Persona | Rung | Runs | Raw | Items fed | Unique items (persona-only) | Top sev | FP | Verdict |
|---|---|---|---|---|---|---|---|---|
| T01 | Imbecile | T01-A, T01-B | 44 | 15 | 1 (1 non-park) | major | 0 | reshape |
| T02 | Novice | T02-A, T02-D | 44 | 21 | 1 (1 non-park) | major | 0 | keep |
| T03 | Casual | T03-A, T03-C | 35 | 20 | 0 (0 non-park) | major | 0 | reshape |
| T04 | Competent | T04-B, T04-D | 41 | 27 | 3 (2 non-park) | major | 3 | keep |
| T05 | Power user | T05-F1, T05-F2 | 45 | 22 | 3 (2 non-park) | blocker | 0 | promote |
| T06 | Casual (destructive) | T06-B, T06-F | 31 | 14 | 4 (3 non-park) | blocker | 1 | promote |
| T07 | Power user (skeptic) | T07-C, T07-F2 | 40 | 22 | 2 (1 non-park) | major | 0 | keep |
| T08 | Competent (accessibility) | T08-C, T08-D | 37 | 18 | 3 (3 non-park) | major | 1 | keep |
| T09 | Field veteran | T09-C, T09-E | 48 | 22 | 5 (3 non-park) | major | 1 | promote |
| T10 | Competent (ClubWPT grinder) | T10-B, T10-E | 42 | 25 | 2 (2 non-park) | major | 0 | promote |
| T11 | Competent (learning scientist) | T11-D, T11-E | 45 | 24 | 2 (0 non-park) | major | 0 | keep |
| T12 | Power user (game designer) | T12-A, T12-E | 49 | 21 | 0 (0 non-park) | major | 0 | keep |

## Coverage

Items by surface (zone of the item, not of the tester):

| Zone | AUTO | DECISION | PARK | Total | Pinned (B-001…B-009) |
|---|---|---|---|---|---|
| A · Launch & daily | 4 | 1 | 1 | 6 | - |
| B · Table | 9 | 8 | 4 | 21 | B-003, B-004, B-005, B-006, B-008 |
| C · Review | 14 | 4 | 4 | 22 | B-009 |
| D · Training | 9 | 5 | 5 | 19 | - |
| E · Measurement | 4 | 4 | 1 | 9 | B-007 |
| F · Settings, data & tools | 10 | 2 | 6 | 18 | B-001, B-002 |

The zone counts above use the item's own zone. Cross-zone roots were filed under one zone: B-009 under C though it covers E screens, and B-012 under A. So Measurement (E) looks small (9 items) even though its 4 runs filed 94 raw findings, the most of any zone. The thin spots below come from the testers' OPEN lines, not from item counts.

**Many items:** Review (C) and Table (B) have the most items, and the Table holds 5 of the 9 pinned items (grading). Training (D) has many items, but they are mostly copy and drill-design. Settings/data/tools (F) is mostly Lab/Library polish, but it holds both blockers.

**Thin or unreached (from OPEN lines):**
- **Leak-closed moment, before → now on a real sample, Trend sparkline:** no run reached them. They need 2×20 graded chances on one leak, which is more than one sitting gives (T09-E, T10-E, T11-E, T12-E). This is the last step of the critical path and is still unseen. B-005 makes it worse, because ungraded decisions don't count toward the 40.
- **Orbit review:** never fired in any run (header disabled; none in 15 live hands; T07-C, T08-C, T09-C). Only the B-026 orbit counter bug is known.
- **Cross-day spacing:** only T11-D moved the clock (+1/+3/+7). The other runs never checked whether reviews come back on a later day.
- **Ladder rungs 3-6 and the rung-2 checkpoint:** not reached (T02-D, T11-D).
- **Drill → table transfer:** nobody checked whether drill gains show at the table (known open in AUDIT).
- **Calibration stats** in Analysis > Stats and read-the-table results in Progress: barely touched.
- **Concepts end screen, Quiz Hint:** not run.
- **Offline / install / service worker, real iPhone keyboard, real sync:** outside the harness.

**Which rungs found what:**
- **Imbecile / Novice (T01, T02):** found jargon and onboarding issues, mostly parked (B-077, B-083). They also found the retrieval-practice break: the drill header gives the answer away (B-010). Each had only 1 persona-only item.
- **Casual (T03):** shared, high-value items (same-hand repeats B-018, estimate call-downs B-019) but 0 persona-only items. Its veteran runs leaned on the profile artifact (3 dropped: T03-A-1, T03-A-3, T03-C-4).
- **Casual destructive (T06):** best yield per raw finding. It found the pre-action logged as his own decision (B-008, pinned, persona-only), the backup brick (B-002), the stray tap and the typed raise box. Abuse testing pays.
- **Competent (T04, T08, T10, T11):** found grading consistency (B-003 close veto, B-004 gap rule, B-006 softenPick, B-014 Why text), item design (B-018 spacing) and accessibility (B-074 zoom, B-032 targets). T04-D had 3 false positives because it missed the board pair; a "wrong poker" lens needs a hand-strength check.
- **Power user (T05, T07, T12):** found the data loss (B-001), placeholder mixes (B-021) and Export/Library/Lab issues (mostly F polish and parks). T12 found the stale Today/Ladder tiles and the warm-up exit.
- **Field veteran (T09):** the strongest persona. It fed 6 of 9 pinned items and had 5 persona-only items (B-047 mistake label, B-058 light-call leak slot, B-061 canned reasons, plus two parks). Its one false positive was T09-E-23 (-211 BB hand).

