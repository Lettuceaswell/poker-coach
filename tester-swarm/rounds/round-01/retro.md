# Round 01 — Retro

24 runs (12 personas × 2 zones), live, 390x844 with iPhone insets. 501 raw findings → 134 group clusters → **95 backlog items** (50 AUTO · 24 DECISION · 21 PARK), 24 dropped. Full per-run scores: `scores.md`.

## Tester scores (per persona; unique = backlog items only that persona hit)
| ID | Unique | Top sev | False pos | In char | Verdict |
|---|---|---|---|---|---|
| T09 Vic (field veteran) | 5 | major | 1 | yes | promote: end of the critical path |
| T06 Rook (destructive) | 4 | blocker | 1 | yes | promote: best yield per raw finding |
| T05 Theo (power user) | 3 | blocker | 0 | yes | promote: data paths |
| T10 Nate (ClubWPT grinder) | 2 | major | 0 | yes | promote: multi-day ClubWPT week |
| T04 Jen (competent) | 3 | major | 3 | yes | keep, reshape the "wrong poker" lens (read the board first) |
| T08 Ana (accessibility) | 3 | major | 1 | yes | keep |
| T07 Sam (skeptic) | 2 | major | 0 | yes | keep |
| T11 Okafor (learning scientist) | 2 | major | 0 | yes | keep |
| T02 Priya (novice) | 1 | major | 0 | yes | keep |
| T01 Dale (imbecile) | 1 | major | 0 | yes | reshape: one run per round, not two |
| T03 Marcus (casual) | 0 | major | 3 dropped | yes | reshape: rebuilt profile + stopwatch |
| T12 Kim (reward designer) | 0 | major | 0 | yes | keep (high-impact shared items) |

## Coverage
Touched: every launch-page menu, the table, review, all training modes, settings, data, Library/Lab/Export.
Untouched or barely: leak-closed moment, before → now on a real sample, Trend, orbit review, cross-day spacing (only T11-D), Ladder rungs 3-6, drills → table transfer, calibration stats, offline/install, real iPhone keyboard.
Rungs with findings: all. Blockers came only from the destructive and power-user rungs.

## What went wrong in the harness
- **Veteran profile artifact.** The build script acted within 0.12 s, so every stored postflop decision was an ungraded "estimate". 24 findings were dropped for it, and it hid the end of the critical path from every veteran run. It also turned up a real bug: acting before the answer is ready silently skips grading (B-005).
- **Load.** 24 Chromiums shared one PC, so "multiway turn answer never ready" timings may be inflated.
- **known-issues.md** wrongly listed coach-default as fixed (it's AUDIT #1, still open). Five testers spent findings on it.

## Roster changes
- Promoted: T09, T06, T05, T10 (sharper Round 02 missions in roster.md).
- Reshaped: T01 (one run), T03 (rebuilt profile, stopwatch), T04 (must read the made hand off the board before claiming wrong poker).
- Added: T13 · Lena · returning player with clock travel. Fills the cross-day gap (spacing, due reviews, leak-closed).
- Retired: none (first round).

## Method changes
- Promote: **clock travel** (T11-D improvised +1/+3/+7 days; the only run that found the missed-drills-never-return bug).
- Promote: **always-X baseline** (tap Fold/Check on every item to see the naive score; found the Ladder always-fold pass and Today 11/13).
- Add: **graded-profile build**. The profile script waits for `[data-answer=table]` before acting and plants 40+ graded chances on one postflop leak.
- Add: **idle timing check**. One run alone on the machine measures answer-ready time before any timing claim counts.

## Next round should…
1. Run `fix` mode first on B-001…B-012 (data loss, grading, ClubWPT-blind screens), then send Wave 2 at the changed areas.
2. Rebuild the veteran profile with graded answers and a leak near closing, and give every veteran run that profile.
3. Aim Wave 2 at the end of the critical path: leak-closed, before → now, Trend, orbit review, Ladder 3-6, drills → table, cross-day (T09, T10, T13).
4. Cap concurrency at 12 browsers; do timing claims only from the idle check.
5. Regenerate known-issues.md from backlog.md, plus AUDIT items still open, so repeats score zero automatically.
