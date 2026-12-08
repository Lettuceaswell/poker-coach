# Round 01 — Triage

Testers dispatched: 24 · Reported: 24 · Blocked: 0
Raw findings: 501 · Group clusters: 134 · After cross-merge: 95 · Dropped: 24

Buckets: AUTO 50 · DECISION 24 · PARK 21. Severity after re-rating: blocker 2, major 25, minor 61, idea 7.
Rule for split raw IDs: a raw finding that the analysts placed in two clusters (e.g. T09-C-1, T07-C-10, T09-C-4) is counted once in the raw total and maps to each item it informs.

## Dedupe map (B-ID → group cluster IDs)

| B-ID | Bucket | Group clusters | Raw IDs | #testers | ROI | Title |
|---|---|---|---|---|---|---|
| B-001 | AUTO | G2-09 | T05-F1-1, T06-F-1 | 2 | 6.0 | Restore overwrites ClubWPT play without asking (data loss); sync uses the same check |
| B-002 | AUTO | G2-21 | T06-F-2, T05-F1-15 | 2 | 3.0 | A damaged or partial backup is accepted and can leave the app permanently blank |
| B-003 | AUTO | G1-01, G2-04, G3-08 | T04-B-1, T04-B-2, T10B-1, T10B-2, T10B-15, T02-A-5, T03-A-14, T12-A-20, T09-C-4, T09-C-6, T12E-16 | 7 | 7.5 | "Close" is decided for the whole spot, so a clearly worse choice is graded Good / "either is fine" |
| B-004 | DECISION | (split from B-003: G2-04/G3-08 layer 2) | T11-D-6, T11-D-11, T09-C-4 | 2 | 6.0 | After B-003, an option whose 95% band still overlaps the pick passes however many BB it loses (Ladder AJ: Call |
| B-005 | DECISION | G1-02, G2-02, G3-06 | T04-B-9, T04-B-10, T04-B-17, T10B-6, T07-C-4, T09-C-1, T09-E-22, T10E-8, T11-E-7, T12E-1 | 8 | 7.5 | Fast or multiway decisions go ungraded (stored as Estimate) with no warning, so live play barely feeds the lea |
| B-006 | DECISION | G1-06, G2-12 | T04-B-3, T04-B-4, T12-A-19, T09-C-5 | 3 | 9.0 | The green "vs this table" pick is not the highest-BB row (softenPick swaps to a safer, cheaper option), and th |
| B-007 | AUTO | G3-07 | T09-E-5, T09-E-10, T10E-1 | 2 | 3.0 | The postflop leak sentence blames him for bluffing or betting one pair too big when he only called |
| B-008 | AUTO | G1-16 | T06-B-1, T06-B-2, T06-B-3, T06-B-4 | 1 | 2.0 | Double-tapping Call/Check/Next arms a pre-action that later acts for him and is logged as his own decision |
| B-009 | AUTO | G1-09, G2-01, G3-01, G1-10, G3-26 | T03-A-17, T10B-18, T03-C-1, T03-C-2, T03-C-3, T07-C-2, T07-C-9, T07-C-10, T07-C-11, T07-C-13, T08-C-2, T08-C-3, T08-C-4, T08-C-16, T09-C-2, T05-F1-2, T05-F1-3, T05-F1-7, T05-F2-10, T05-F2-11, T05-F2-8, T04-D-14, T09-E-9, T09-E-11, T09-E-12, T09-E-13, T10E-4, T10E-9, T10E-10, T10E-11, T10E-12, T11-E-1, T11-E-2, T11-E-3, T11-E-4, T11-E-10, T11-E-20, T12E-3, T12E-8, T12E-9, T12E-20, T12-A-3, T03-A-7, T01-A-23, T12-A-4, T02-A-1, T02-A-2, T12-A-18, T12-A-5, T04-D-17, T08-D-12, T09-E-18, T10E-19, T11-D-19, T11-E-16, T12E-11 | 18 | 3.75 | Screens that ignore ClubWPT play: Review, Report, Progress, Analysis Leaks/Stats/Range, Today tile, settings f |
| B-010 | DECISION | G1-04, G2-20, G3-11, G1-15 | T02-A-4, T01-A-3, T12-A-22, T01-A-5, T03-A-15, T09-C-22, T02-D-9, T02-D-20, T10E-17, T11-D-1, T11-D-5, T11-E-11, T12E-14, T12E-15, T02-A-8, T03-A-8, T12-A-21 | 10 | 15.0 | Drill items print the leak sentence (and the Hint states the play) before he answers, often for leaks he doesn |
| B-011 | AUTO | G2-06, G3-04 | T09-C-21, T05-F2-9, T04-D-1, T09-E-16, T09-E-17, T10E-6, T11-E-21, T12E-4, T03-A-16, T12-A-17 | 9 | 15.0 | "Drill this leak" ignores the leak (preflop leak opens postflop drills); Drills tile "that leak" names nothing |
| B-012 | AUTO | G1-17, G2-07, G3-03 | T10B-8, T09-C-20, T09-E-6, T09-E-7, T10E-2, T10E-3, T11-E-6, T11-E-22, T12E-2, T12E-24 | 6 | 15.0 | Top-leak card prices a leak, shows before → now, or calls him clean from 1-3 spots |
| B-013 | DECISION | G1-03, G2-08, G3-10 | T01-A-14, T01-B-6, T01-A-13, T02-A-17, T07-C-1, T11-E-8 | 5 | 15.0 | Coach defaults to "Always" (app.js:50), so a new player's hands all count as Assisted and no leak appears. Kno |
| B-014 | AUTO | G1-14, G3-15 | T04-B-6, T10B-4, T02-A-8, T02-D-10, T04-D-9, T11-D-3, T11-D-4 | 6 | 10.0 | Why text contradicts itself ("A maniac rarely bluffs", station "raises the river" after a plain bet, gap vs a  |
| B-015 | AUTO | G1-12, G2-29 | T01-B-4, T04-B-12, T06-B-6, T10B-12, T06-F-3, T05-F1-5, T05-F1-9 | 6 | 10.0 | Last hand's or street's grade stays over the new cards; game switch leaves stale coach line, home tile and sla |
| B-016 | AUTO | G1-20, G3-14 | T10B-7, T10E-13, T11-E-13, T12E-19, T12E-22, T12E-25 | 4 | 8.0 | Progress postflop rows: one red for better/flat/worse, unlabeled "100% → 100%", no n or spots-to-verdict |
| B-017 | DECISION | G1-11, G2-05, G3-02 | T03-A-2, T12-A-2, T12-A-23, T10B-17, T09-C-3, T05-F1-4, T09-E-1, T09-E-8, T09-E-14, T09-E-15, T09-E-21, T10E-5, T11-E-5, T11-E-14, T12E-5, T12E-6 | 9 | 7.5 | Home shows two "top leak" cards that disagree (count-ranked preflop "costliest, not yet priced" vs ClubWPT pos |
| B-018 | AUTO | G1-07, G3-12 | T02-A-3, T03-A-4, T12-A-6, T02-D-7, T02-D-8, T04-D-3, T10E-16, T11-D-7, T11-D-8, T11-D-14, T11-E-9 | 8 | 7.5 | Missed spot returns 2-4 times in one session, unchanged and scored; missed postflop drills don't come back on  |
| B-019 | DECISION | G2-03, G3-17 | T03-C-5, T03-C-6, T03-C-10, T07-C-3, T08-C-5, T09-C-1, T09-C-19, T09-E-2, T09-E-3, T09-E-4, T09-E-20 | 5 | 7.5 | Ungraded Estimate rows give no verdict even when Balanced says Fold 100% and his equity is 0-8% (40-100 BB cal |
| B-020 | AUTO | G1-08 | T04-B-8, T10B-10 | 2 | 6.0 | In "After I act" mode he can't open the Why for the decision he just made |
| B-021 | AUTO | G2-11 | T09-C-10, T05-F2-6, T05-F2-18, T07F2-8, T07F2-17 | 3 | 6.0 | Unreached spots show a flat 33/33/33 mix as if solved, and review grades against it |
| B-022 | AUTO | G2-16, G2-17 | T09-C-15, T03-C-8, T08-C-8, T09-C-13, T09-C-14, T09-C-16 | 3 | 6.0 | Why bullets that don't fit the spot ("Price: need 40%" when nobody bet, limper bullet in 3-bet pots) |
| B-023 | AUTO | G2-18 | T03-C-9, T07-C-6, T07-C-7, T08-C-7 | 3 | 6.0 | "vs this table: none yet, showing Balanced" repeats the same bar twice plus "nothing to compare" on every step |
| B-024 | DECISION | G3-19 | T02-D-15, T04-D-11, T11-D-2 | 3 | 6.0 | The "worth a small bet" lesson says bet small, but the pick is a pot-size bet and the small bet earns the same |
| B-025 | AUTO | G1-13, G3-13 | T02-A-11, T03-A-10, T12-A-8, T02-D-16, T04-D-15, T08-D-4, T08-D-15, T10E-18, T11-D-16, T11-E-12, T12E-7 | 10 | 5.0 | Drill, Warm-up and Today end screens are dead ends: no misses, no BB, nothing due tomorrow, cryptic "...: 1" l |
| B-026 | AUTO | G2-15, G3-32, G1-40 | T09-C-18, T07-C-12, T03-C-14, T08-C-18, T10E-15, T11-E-15, T12E-10, T04-B-11 | 8 | 5.0 | Hands list stops at 80, lumps every ClubWPT hand into "Orbit 1 · in progress", and its totals match neither ho |
| B-027 | DECISION | G1-22 | T01-A-2, T02-A-13, T03-A-5, T03-A-6, T12-A-10, T01-B-19, T12-A-15, T01-A-24, T03-A-19, T12-A-24 | 5 | 5.0 | Home has three doors to nearly the same warm-up (hero button, Today, Warm-up) and two equal primary buttons. M |
| B-028 | AUTO | G1-24, G3-33 | T02-A-10, T03-A-9, T12-A-9, T02-A-12, T12-A-11, T01-A-10, T11-D-20, T11-E-19, T12E-13 | 7 | 5.0 | Warm-up promises don't match what is served (4 vs 5 min, 13 vs "12 postflop", preflop items, missing read-the- |
| B-029 | AUTO | G1-23, G3-28 | T02-A-20, T12-A-16, T02-D-5, T02-D-6, T04-D-16, T11-D-18, T12E-12 | 6 | 5.0 | Home Ladder tile shows the old 6-max ladder ("Turn basics, rung 1 of 13") and never updates |
| B-030 | DECISION | G3-05, G3-16, G3-22 | T02-D-1, T04-D-4, T04-D-5, T11-D-9, T11-D-10, T02-D-2, T04-D-10 | 3 | 4.5 | Ladder rungs don't teach their lesson: rung 1 text says "fold one pair that is not top pair" then folds top pa |
| B-031 | AUTO | G3-18 | T04-D-12, T08-D-2, T08-D-7 | 2 | 4.0 | Coach says "the green option" but no answer turns green in Drills, Quiz or Concepts |
| B-032 | AUTO | G2-24 | T03-C-12, T08-C-11, T08-C-12 | 2 | 4.0 | History filter block takes half the screen; 37-48 px buttons; sort labels wrap |
| B-033 | AUTO | G2-25 | T07-C-14, T08-C-13 | 2 | 4.0 | Red/green dot on hand rows has no legend and can disagree with the result |
| B-034 | DECISION | G1-19 | T01-A-8, T03-A-13, T01-A-9 | 2 | 4.0 | Warm-up answer screen is a wall of numbers with an empty "Balanced" block every time. Trim? |
| B-035 | DECISION | G1-21 | T10B-13, T04-B-14 | 2 | 4.0 | The equity line ("34% vs 31% needed") points one way while the pick goes the other. Keep it? |
| B-036 | DECISION | G1-18, G3-21 | T12-A-7, T11-E-17 | 2 | 4.0 | Always tapping Fold/Check scores 6/8 in Warm-up and 11/13 in Today. Add a baseline or rebalance? |
| B-037 | DECISION | G2-22 | T09-C-11, T07-C-17 | 2 | 4.0 | Estimate answers look certain ("Raise 63, 100%" in green). Style them differently? |
| B-038 | DECISION | G2-23 | T03-C-11, T08-C-17 | 2 | 4.0 | Hands has no filters or sort; the useful ones live only in Analysis > History (two lists). Merge? |
| B-039 | AUTO | G3-30, G1-36, G2-37 | T11-E-18, T12E-18, T12E-26, T04-B-19, T05-F1-13 | 4 | 4.0 | Read-the-table sheet: slider starts at 75% with a 50% floor, question repeats, buttons touch, auto-fold toast  |
| B-040 | AUTO | G3-27 | T02-D-3, T04-D-18, T08-D-3, T11-D-12, T11-D-13 | 4 | 4.0 | Quiz shows the method and a "worked example" with the same answer before he answers |
| B-041 | DECISION | G3-31, G1-41 | T09-E-24, T10E-14, T12E-17, T12-A-13 | 4 | 4.0 | A new table wipes the long-run result from home and Stats, and the biggest home number is an unframed −880 BB. |
| B-042 | AUTO | G2-27 | T05-F2-3, T05-F2-4, T07F2-2, T06-F-12 | 3 | 3.0 | Export downloads only the 10-hand preview, no sizes, stack, rake or spot header |
| B-043 | AUTO | G1-35, G3-24 | T02-A-19, T02-D-23, T08-D-1, T08-D-9, T08-D-10, T08-D-11, T08-D-13, T08-D-14, T08-D-16, T08-D-17 | 3 | 3.0 | Drill answer pills overflow ("Raise to 41.3 BB" wraps to 4 lines) |
| B-044 | AUTO | G1-31, G2-38 | T02-A-18, T02-A-16, T01-A-20, T05-F1-19 | 3 | 3.0 | Settings labels mislead ("6-max (default)", "NLHE 5/10") and the sheet has no Done button (half hidden on 375x |
| B-045 | AUTO | G3-34 | T02-D-17, T08-D-8, T10E-20 | 3 | 3.0 | Small copy bugs: doubled full stop, "Nothing due today" twice, Ladder "Mistakes cost 103.6 BB in total" |
| B-046 | DECISION | G2-14 | T03-C-7, T07-C-8, T03-C-13 | 2 | 2.0 | Graded rows and the Mistakes list show no BB cost (preflop club rows have no EV). How to price? |
| B-047 | AUTO | G2-10 | T09-C-9 | 1 | 2.0 | A red MISTAKE chip doesn't say which answer it was graded against (Balanced vs this table) |
| B-048 | AUTO | G1-28 | T04-B-15, T10B-11, T06-B-7, T06-B-13, T06-B-14, T01-B-15 | 4 | 2.0 | Table text collisions ("close" under size chips, hand name on the position circle, showdown cards cut at the l |
| B-049 | AUTO | G1-25, G3-37 | T12-A-12, T04-D-21 | 2 | 2.0 | "Play at the ClubWPT table" after a warm-up resumes the old table instead of a fresh one |
| B-050 | AUTO | G1-26 | T10B-16, T01-B-18 | 2 | 2.0 | Top-up count rises on every small loss ("11 top-ups" while down 20 BB) |
| B-051 | AUTO | G1-30 | T01-A-6, T03-A-11 | 2 | 2.0 | Stop on item 1 shows "Warm-up done, 0 of 0 right" |
| B-052 | AUTO | G2-30 | T05-F2-17, T07F2-4 | 2 | 2.0 | Lab flop board sits on "Solving..." 5-15 s with no progress or cancel |
| B-053 | AUTO | G2-31 | T05-F1-14, T06-F-15, T05-F1-21 | 2 | 2.0 | Restore and backup give no summary (counts, time) |
| B-054 | AUTO | G2-32 | T05-F1-17, T06-F-10 | 2 | 2.0 | Your data shows a red sync error and Tailscale jargon before any sign-in |
| B-055 | AUTO | G2-35 | T08-C-9, T07-C-18 | 2 | 2.0 | Analysis opens on an empty Range tab outside a hand |
| B-056 | DECISION | G1-27 | T01-A-19, T01-B-2, T01-B-3 | 2 | 2.0 | End of hand names the winner and the gross pot, not what he won or lost. Add a net line? |
| B-057 | DECISION | G1-05 | T04-B-5, T10B-5, T10B-3, T04-B-7 | 2 | 1.5 | "vs this table" values look impossible against the pot (+69 BB bluff in a 78 BB pot) and the picks follow them |
| B-058 | DECISION | G3-09 | T09-E-19, T09-E-25 | 1 | 1.5 | The postflop leak list has no slot for a calling station's main leak: calling flop/turn bets too light. Add on |
| B-059 | AUTO | G2-28 | T05-F2-12, T05-F2-13, T05-F2-14, T05-F2-15, T05-F2-20, T06-F-4, T06-F-5, T06-F-6, T06-F-7, T06-F-8, T06-F-9, T07F2-15, T07F2-16, T07F2-18 | 3 | 1.5 | Lab accepts nonsense input and answers confidently (bet 0/-50, pot <= 0, NaN on 3-way AA) |
| B-060 | AUTO | G2-13 | T07-C-5, T07-C-16 | 1 | 1.0 | Replay rows don't show what villains did (no bet sizes, pot, "facing a bet") |
| B-061 | AUTO | G2-19 | T09-C-8, T09-C-12 | 1 | 1.0 | The table's exploit reasons are canned and contradict themselves |
| B-062 | DECISION | G2-26 | T05-F2-1, T05-F2-2, T07F2-1 | 2 | 1.0 | Library is 6-max only while Export says "8-handed UTG", and their UTG answers differ. Add 8-handed? |
| B-063 | AUTO | G2-36 | T05-F1-18 | 1 | 1.0 | "New table" in the gear sheet drops the live hand with no confirm |
| B-064 | AUTO | G2-39 | T08-C-10 | 1 | 1.0 | Analysis Board tab shows another tab's text on slow net |
| B-065 | AUTO | G2-40 | T08-C-15 | 1 | 1.0 | Replay street rows wrap at 360 px |
| B-066 | AUTO | G2-33 | T05-F1-10, T05-F1-11, T05-F1-12 | 1 | 1.0 | Looks polish: felt row does nothing in Paper, TV tile wraps "8-/MAX", hand tag wraps |
| B-067 | AUTO | G1-29 | T06-B-10, T06-B-11, T06-B-12 | 1 | 1.0 | Typed raise box keeps junk/9999 and silently rounds or caps |
| B-068 | AUTO | G1-32 | T04-B-13 | 1 | 1.0 | "Not trusted here yet" answer still lights a button green |
| B-069 | AUTO | G1-33 | T10B-14 | 1 | 1.0 | Replay and coach text contradict the hand ("pair of nines" then "no pair") |
| B-070 | AUTO | G1-34 | T06-B-5 | 1 | 1.0 | One tap on the board after a hand skips the result and replay |
| B-071 | AUTO | G3-36 | T02-D-19 | 1 | 1.0 | Drills where every option is within 0.2 BB are scored and teach nothing |
| B-072 | DECISION | G1-37 | T10B-9 | 1 | 1.0 | Read-the-table gives a free RIGHT (same lineup, 4 of 7 seats are the asked type). Change the question? |
| B-073 | DECISION | G1-38 | T04-B-18 | 1 | 1.0 | The raise sheet covers hole cards and pot while sizing. Show them? |
| B-074 | DECISION | G2-34 | T08-C-1, T08-C-14, T08-C-20 | 1 | 1.0 | No way to enlarge text (index.html:5 user-scalable=no, 12.5-13 px review text). Allow zoom? |
| B-075 | PARK | G1-44 | T03-A-12, T02-A-9, T06-B-15 | 3 | 3.0 | Two taps per drill item; zero-width "−24.5 to −24.5" range; landscape hides the action row |
| B-076 | PARK | G2-50 | T05-F1-8, T05-F1-16, T06-F-11, T06-F-13, T07-C-15, T07-C-10 | 3 | 3.0 | Small misc: Players 7 forgotten, Chips unit only at the table, backup mashing saves 3 files, phone Back leaves |
| B-077 | PARK | G1-46, G3-25 | T01-B-5, T01-B-9, T02-A-7, T01-A-12, T01-B-8, T01-A-15, T02-A-21, T01-A-16, T01-B-11, T01-A-18, T01-B-13, T01-B-10, T01-B-12, T01-B-7, T01-B-14, T01-B-17, T01-B-20, T02-D-11, T02-D-12, T02-D-13, T02-D-14, T02-D-21, T02-D-22, T04-D-13, T04-D-22 | 5 | 2.5 | Newcomer jargon and unlabeled controls on the table and in drills (BB, positions, "Balanced", opponent labels, |
| B-078 | PARK | G2-47 | T03-C-16, T08-C-19, T03-C-15 | 2 | 2.0 | Review shortcuts: "last night's 3 worst" card, next/previous hand in replay |
| B-079 | PARK | G2-48 | T09-C-23, T07-C-19 | 2 | 2.0 | Loose-game review buckets and per-step exploit-vs-Balanced BB diff |
| B-080 | PARK | G3-20 | T10E-21, T10E-22, T12E-23 | 2 | 2.0 | One postflop scorecard plus a before → now recap when leaving the table |
| B-081 | PARK | G2-49 | T05-F1-20, T05-F2-21 | 2 | 2.0 | Export my own hands as CSV |
| B-082 | PARK | G3-35 | T04-D-20, T11-D-21 | 2 | 2.0 | Easy preflop items take postflop slots; preflop reveal shows no BB |
| B-083 | PARK | G1-45 | T01-A-1, T02-A-14, T02-A-15, T12-A-14, T01-A-11 | 3 | 1.5 | No first-run orientation; home opens on an empty leak card; Play drops you mid-hand |
| B-084 | PARK | G3-29 | T02-D-4, T02-D-18, T04-D-19, T11-D-15 | 3 | 1.5 | Concepts quiz ideas before teaching them; one lucky guess pushes an idea a week out |
| B-085 | PARK | G2-41 | T09-C-7 | 1 | 1.0 | "vs this table" tells him to cold-call JTo/KJo/A6o vs early opens |
| B-086 | PARK | G3-23 | T11-D-22 | 1 | 1.0 | Ask "how sure?" before drill reveals; calibration curve for drills |
| B-087 | PARK | G1-42 | T10B-19, T01-B-16, T10B-20 | 2 | 1.0 | Opponent profile should show postflop tendencies and the assumed villain type on the grade line |
| B-088 | PARK | G2-43 | T05-F2-5, T07F2-11, T05-F2-7, T05-F2-22, T07F2-12, T07F2-10 | 2 | 1.0 | Library ergonomics: no 13x13 grid, odd order, forgets selection, unlabeled sizes |
| B-089 | PARK | G2-44 | T05-F2-23, T07F2-7, T07F2-9 | 2 | 1.0 | Library ranges look off (BB 3-bets 77/JTs ~100%, SB limps AA 77%) |
| B-090 | PARK | G2-46 | T09-C-17 | 1 | 1.0 | Limped hands with money in show "No decisions logged" |
| B-091 | PARK | G2-42 | T05-F2-16, T07F2-3, T07F2-5, T07F2-6, T07F2-14, T07F2-19, T07F2-20, T05-F2-24, T07F2-21, T05-F2-19 | 2 | 0.5 | Lab is a one-line answer (no per-hand mix, EV, size tree, rake label); node-lock board box not linked, river f |
| B-092 | PARK | G1-39 | T06-B-8, T06-B-9, T06-B-16 | 1 | 0.5 | Back, reload or browser Back mid-hand throws the hand away silently |
| B-093 | PARK | G1-43 | T04-B-16 | 1 | 0.5 | Preflop 100% squeeze with A8s graded Mistake, no BB price |
| B-094 | PARK | G2-45 | T07F2-13 | 1 | 0.5 | Lab bet frequency doesn't fall with size |
| B-095 | PARK | G3-38 | T11-D-23 | 1 | 0.5 | Typed answers for Quiz/Concepts math |

Cross-group merges (same root cause found by more than one analyst): B-003 ← G1-01 + G2-04 + G3-08; B-005 ← G1-02 + G2-02 + G3-06; B-006 ← G1-06 + G2-12; B-009 ← G1-09 + G2-01 + G3-01 + G1-10 + G3-26; B-010 ← G1-04 + G2-20 + G3-11 + G1-15; B-011 ← G2-06 + G3-04; B-012 ← G1-17 + G2-07 + G3-03; B-013 ← G1-03 + G2-08 + G3-10; B-014 ← G1-14 + G3-15; B-015 ← G1-12 + G2-29; B-016 ← G1-20 + G3-14; B-017 ← G1-11 + G2-05 + G3-02; B-018 ← G1-07 + G3-12; B-019 ← G2-03 + G3-17; B-025 ← G1-13 + G3-13; B-026 ← G2-15 + G3-32 + G1-40; B-028 ← G1-24 + G3-33; B-029 ← G1-23 + G3-28; B-036 ← G1-18 + G3-21; B-039 ← G3-30 + G1-36 + G2-37; B-041 ← G3-31 + G1-41; B-043 ← G1-35 + G3-24; B-044 ← G1-31 + G2-38; B-049 ← G1-25 + G3-37; B-077 ← G1-46 + G3-25.

## Verification

Checked in code by the lead, the analysts or this merge (nothing modified):

- **Restore wipes ClubWPT (B-001): confirmed.** backup.js:15-22 hasPlayData reads only poker-coach-history-v1, pc-sched-v1, pc-today-v1, pc-ladder-v1, pc-leakstate-v1; pc-club-v1 is absent, so the confirm is skipped. sync.js:127 uses the same check (lead).
- **Bad backup bricks the app (B-002): confirmed.** backup.js:31-40 only checks each store is a string (G2).
- **Close grading (B-003 / B-004): confirmed, with a correction to the lead ruling.** The spot-level veto is real: poolbr.js:1130-1135 `close: !clear` where clear = pick.lo > max hi of every other option; app.js:1354 `bad = brG.mistake && !brG.close`; club-post-leaks.js:65 isMistake returns false on `b.close`. But br-view.js:36 gradeBr and club-post-ladder.js:76 judge already compare the chosen option to the pick (chosen.hi < pick.lo). So the Ladder AJ case (T11-D-11: call hi 20.4 ≥ raise lo 9.6, 23 BB gap) is graded Right by the per-option rule itself and would survive the B-003 fix. **I kept the ruled item as one AUTO (B-003, the veto, across table, review, warm-up, leak record) and split the remaining question into a linked DECISION (B-004, a point-gap rule / third tier), because it changes a written rule and needs a threshold.** T09-C-4 informs both. T09-C-6 and T12E-16 were not checked against the per-option rule; they may belong to B-004 rather than B-003 (dual-mapped in spirit; order unchanged).
- **"Drill this leak" ignores the leak (B-011): confirmed real (lead ruling, overrides G1).** app.js:1922 `if (e.target.closest('[data-go="drills"]')) { $('modeDrills').click(); }` passes no focus; postflop-drills.js:146 accepts opts.focus. T03-A-16 and T12-A-17 moved from G1-11 into this item.
- **ClubWPT-store blindness (B-009): confirmed (lead #3, G2, G3).** review.js:25, progress.js:18/79, analysis.js:206/220, app.js:1885, today.js:54-56 and 377-387 all read the 6-max store. The Ladder tile (B-029) reads a different store (data/ladder.json) and stays separate.
- **Ungraded estimates (B-005): confirmed by the lead** in live play (T10-B, T10-E, T11-E, T12-E): acting before the table answer is ready stores answerKind "estimate" (app.js:1346). Multiway timing may be inflated by 24 browsers sharing the PC.
- **Coach default (B-013): confirmed** app.js:50 settings0 coach:"always" (lead #2; AUDIT #1, still open). Bucket set to DECISION: G1 and G2 said DECISION, G3 said AUTO; it changes a default, so Levi decides.
- **Other bucket conflicts:** B-018 (G1-07 AUTO vs G3-12 DECISION) set AUTO with only the unambiguous parts (cap returns, sibling spot, write misses to the queue the tiles read); whether repeats count in the score was left out. B-025 (G1-13 DECISION vs G3-13 AUTO) set AUTO: both analysts proposed the same content (misses, BB, due tomorrow, next buttons).
- **softenPick (B-006): confirmed** poolbr.js:1093-1100 has no cap on the point-estimate gap (G1). G2-12 (br-view.js:19 pickOption = br.pick) is the same cause, merged.
- **Leak sentence blame (B-007): confirmed** club-post-leaks.js:2-3, 89, 93-96 and LEAK_WORDS :18 (G3).
- **Why text maniac/station (B-014): confirmed** poolbr.js:1062-1074 (G1 and G3 independently).
- **Pre-action logged as his own (B-008): confirmed** app.js:971-987 (G1).
- **Top-leak min sample (B-012): confirmed** club-post.js:121-130, club-home.js:10,22-23 (G1, G3). Threshold set at 10 spots to show a price and 20 to call it clean (G1 said 10, G2 15, G3 8/20).
- **Hands orbits (B-026): confirmed** app.js:1907 slice(-80), app.js:1913 uses the 6-max orbit counter (G2).
- **Why bullets (B-022): confirmed** explain.js:91-104 (G2). **Today tile placement: confirmed** today.js:54-56. **Top-up count: confirmed** app.js:91. **Warm-up exit: confirmed** app.js:1931/1940 vs 2008-2009. **Ladder tile: confirmed** ladder.js:31. **Text zoom: confirmed** index.html:5.
- **Ladder fold-only (B-030): confirmed** trust-gate.js:10 drops river call/raise picks, leaving rung 1 all Fold; checkpoint contrast rule club-post-ladder.js:83-89 has nothing to pick. **"Folds two pair / QQJJ" (T04-D-6/7/8): false positive** (board-pair one pair; G3 checked club-post-items.json). Real item = rung text contradicting its items (fr5, fr12 are top pair folded) + the trust gate.
- **Postflop misses never return on later days (part of B-018): partly verified.** Drills records misses through schedule.js "post" (postflop-drills.js:93); the ClubWPT warm-up keeps its own 1/3/7/16-day store pc-club-post-sched-v1 (club-post-drills.js:7,14). The tester saw 0 due at +1/+3/+7; which store the tiles read in ClubWPT mode was not traced. Treat the cause as unverified; the symptom was seen on screen.
- **Not verified:** B-057 impossible EV values (continuation model suspected), B-085 cold-call ranges, B-089 Library ranges, B-094 Lab frequency, B-093 A8s squeeze, B-090 limp logging. Parked or DECISION with "investigate first".
- **Profile artifact (lead #1):** every finding that said "all stored postflop decisions are Estimate" on the veteran profile is dropped as an app bug; the real issue lives in B-005.

## Buckets

- **AUTO (50):** B-001, B-002, B-003, B-007, B-008, B-009, B-011, B-012, B-014, B-015, B-016, B-018, B-020, B-021, B-022, B-023, B-025, B-026, B-028, B-029, B-031, B-032, B-033, B-039, B-040, B-042, B-043, B-044, B-045, B-047, B-048, B-049, B-050, B-051, B-052, B-053, B-054, B-055, B-059, B-060, B-061, B-063, B-064, B-065, B-066, B-067, B-068, B-069, B-070, B-071
- **DECISION (24):** B-004, B-005, B-006, B-010, B-013, B-017, B-019, B-024, B-027, B-030, B-034, B-035, B-036, B-037, B-038, B-041, B-046, B-056, B-057, B-058, B-062, B-072, B-073, B-074
- **PARK (21):** B-075, B-076, B-077, B-078, B-079, B-080, B-081, B-082, B-083, B-084, B-085, B-086, B-087, B-088, B-089, B-090, B-091, B-092, B-093, B-094, B-095

## Rejected

- T03-A-1, T03-A-3, T03-C-4, T04-D-2, T05-F1-6, T10E-7, T11-D-17, T12-A-1: profile artifact (LEAD #1: seeded veteran decisions are all Estimate); real issue kept in the ungraded-estimate item
- T01-A-7, T02-A-6, T08-D-5, T08-D-6: known issue (drill answer scrolls under the pinned Next button)
- T01-A-4: known issue (Concepts: no tap-a-word-to-open-card)
- T01-A-17, T01-B-1: known/decided (swipe-to-fold stays, CLAUDE.md); T01-B-1 short-swipe feedback noted under the jargon park item
- T01-A-21, T01-A-22, T03-A-18: known issue (feature sprawl / many menus)
- T08-C-6: false positive: "Equity 0%" on that river call is accurate vs the shown hand; wording preference only
- T06-F-14: no repro: harness blocks the service worker, so the offline messages may not occur in the real cached app (tester says so)
- T09-E-23: false positive: a -211 BB hand is possible once the stack grows past 100 BB; tester flagged it as a profile build
- T04-D-6, T04-D-7, T04-D-8: false positive (lead ruling, G3 verified): the "two pair" is one pair on a paired board and the folds are defensible exploits; the real issue is the rung text, kept in the ladder item

Total dropped: 24. Every other raw ID (477) maps to at least one B-item; T05-F2-19 (Lab node-lock board box), which no analyst clustered, went to B-091.
