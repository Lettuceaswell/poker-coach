# Round 04 retro: reason clarity on Levi's real Today drills

## Shape
- Focus round, Levi's brief: not "are answers right" but "is the reason clear, does it contradict or mislead", plus a long list. Experienced players only, at his ask (no low rungs). All 7 on opus (his call: "strongest model should be opus").
- Ground: frozen snapshot 396585d3 on port 8794; **every live tester played a copy of Levi's synced profile** (`~/.local/share/poker-sync/profiles/<user>/current.json` → `stores` stringified, minus debug keys). This is new and should stay: "my drills" really meant his drills.
- Wave 1: 5 live (T09, T10, T14, T19, T20), 111 spots. Wave 2: 2 analysts (T18, T17) over the logs plus a 679-spot corpus (`corpus.jsonl`, made from data/postflop-club-drills.json).

## Tester scores
| Tester | Findings | Survived triage (fed an item) | Top | False pos | In character | Tool calls | Note |
|---|---|---|---|---|---|---|---|
| T09 Vic | 16 | 12 | major | 0 | yes | 44 | Cleanest contradiction hunter; stack depth flip |
| T10 Nate | 19 | 14 | major | 0 | yes | 63 | Only one to reach day +8; unique "Fixed it on a non-twin" (B-268); broke the 3-min script rule (one long-lived browser) |
| T14 Ray | 23 | 16 | major | 1 partial (T14-10 "backwards") | yes | 61 | Back-solved win % from BB; read-number never used |
| T19 Jess (new) | 20 | 15 | major | 0 | yes | 46 | Rule-transfer scorecard (16/21 held, 3 silent breaks); best direct evidence for Levi's "vibes" pain |
| T20 Hal (new) | 23 | 17 | major | 0 | yes | 51 | 0–5 rebuildability grade (mean 1.8); factor ledger per spot |
| T18 Dmitri | 12 | 12 | major | 0 | yes | 29 | Root causes RC1–RC6 with file:line, corpus counts by running the app's own code. Highest leverage of the round |
| T17 Ortiz | 17 | 13 | major | 0 | yes | 22 | Takeaway catalogue, opposite-rule pairs, deciding-input map |
Actions per confirmed item: 316 tool calls / 21 items ≈ 15 (R3 ≈ 6 per item, but R3 items were narrower; this round's items are root-cause sized).

## What worked
- **Real profile:** findings are about the spots Levi actually gets, so no "is this what I see?" doubt.
- **Mandatory reason log + teach-back:** gave the analysts verbatim material; Jess's rulebook scorecard is the round's best single exhibit.
- **Corpus + run the app's own code (T18):** turned five testers' anecdotes into counts over 679 spots and found the one root cause.
- **Pre-declared headline:** no tester filed "reasons don't name the decider" as a lone finding; all filed moments.

## What went wrong
- Five live testers converged on the same four contradictions; three would have found them. Unique yield per live tester was lower than the analysts'.
- Reload re-deals the first unanswered item, so short scripts can't show and then answer one spot (T10 worked around it with one long browser). Brief should give a single-browser driver.
- T14-10 called an engine result "backwards" (poker interpretation, not a reason defect).

## Roster changes
- Added: **T19 Jess** (solver-vibes learner, Levi's mirror) and **T20 Hal** (strategy author, factor ledger). Both keep their spots.
- Sharpen: T18 → "after any reason rebuild, re-run the corpus counts (RC table) as the before/after gauge". T17 → "re-score the takeaway catalogue after a reason rebuild".
- Rest next reason round: T14 (overlap with T09 on contradictions).
- Active roster now 20 (above the band). Retire at the next retro anyone with two straight repeat-only rounds.

## Next round should…
1. Show Levi the plan and wait for go; log only.
2. Re-run this exact round after B-261/B-263/B-264 ship (if he picks them): same real-profile setup, Jess's rule-transfer test and Hal's 0–5 grade as the before/after numbers (now 16/21 held with 3 silent breaks; 1.8/5), and T18's RC count table on the corpus.
3. Give live testers a single long-lived browser driver (command file) in the kit, since reload re-deals spots.
4. Lineup: T19, T20, T09, T18, T17 (+ T15 Duane if Levi wants a low-rung read of the new reasons).
