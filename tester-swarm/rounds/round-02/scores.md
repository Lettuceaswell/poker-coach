# Round 02 — Tester scores

Unique = backlog items (new, reopened or extended) no other run hit; "non-park" in brackets. Items fed counts every B-ID the run's raw findings map to. Top severity is the highest severity among those items. In character: yes unless an analyst flagged otherwise (none did). Verdict (judgement): promote = surfaced a pinned item, a regression/partial, or the root cause behind one; keep = useful yield; reshape = mostly polish, repeats or false positives.

## Per run

| Run | Raw | Items fed | Unique items (non-park) | Unique IDs | Top sev | Dropped: FP / repeat (reason) | In character | Verdict | Note |
|---|---|---|---|---|---|---|---|---|---|
| T00-T | 2 | 2 | 1 (1) | B-166 | major | 0 / 0 | yes | keep | idle-timing run: ready answers <= 1.1 s; 8 of 45 ended estimate, all matching the trust gate (B-098); 6-way 11.9 s (B-166) |
| T00-R | 2 | 3 | 0 (0) | - | major | 0 / 0 | yes | keep | sweep: 61 pass, 3 fail; caught B-014 stale drill data and the B-035 clause; its B-040 fail is the B-108 surface |
| T01-A2 | 9 | 5 | 2 (1) | B-083, B-167 | major | 2 / 1 (T01-A2-6: repeat; T01-A2-7: false positive; T01-A2-8: false positive) | yes | keep | best: fold grade never shows (B-107), Today placement shows the worked answer (B-108) |
| T02-L | 13 | 11 | 2 (2) | B-146, B-147 | major | 0 / 2 (T02-L-11: repeat; T02-L-12: repeat) | yes | promote | best: rung 3 always-Check 8/8 (B-111), rung 2 title vs Raise answers (B-030 partial) |
| T03-W | 8 | 6 | 1 (0) | B-191 | major | 1 / 0 (T03-W-5: false positive) | yes | reshape | best: home hero keeps saying Start after the warm-up (B-105) |
| T04-B2 | 8 | 8 | 1 (1) | B-101 | major | 0 / 1 (T04-B2-idea-1: repeat) | yes | promote | best: 1 BB min-bet priced as a 38 BB all-in (B-101, pinned, only this run) |
| T04-L | 16 | 10 | 2 (1) | B-160, B-192 | major | 0 / 0 | yes | promote | best: Ladder items contradict their rung text (B-127), 45 BB engine split on one rung-6 spot (B-160) |
| T05-D | 8 | 6 | 5 (5) | B-152, B-153, B-180, B-186, B-187 | minor | 0 / 0 | yes | keep | best: restore drops a whole game with a calm question (B-153); B-001/B-002 re-tests held |
| T05-S | 6 | 7 | 5 (4) | B-181, B-182, B-183, B-184, B-193 | major | 0 / 0 | yes | reshape | best: orbit/calibration switches dead at ClubWPT (B-128); otherwise settings polish |
| T06-B2 | 5 | 5 | 3 (3) | B-155, B-162, B-165 | major | 0 / 0 | yes | keep | best: reload keeps a graded mistake with no hand (B-162), swipe folds a free check (B-123) |
| T06-D | 6 | 5 | 1 (1) | B-148 | major | 0 / 0 | yes | keep | best: Next bar covers the verdict (B-104), leaving early loses the set (B-137) |
| T07-C2 | 14 | 10 | 5 (5) | B-149, B-150, B-151, B-176, B-177 | major | 0 / 0 | yes | keep | best: four BB/100 units (B-132), KK fold "not graded" in rows (B-119) |
| T07-F3 | 11 | 6 | 4 (3) | B-091, B-178, B-179, B-188 | major | 0 / 1 (T07-F3-4: repeat) | yes | reshape | low yield: 8-max preflop charts (B-188) and Library/Lab polish; 1 repeat dropped |
| T08-B | 11 | 5 | 3 (2) | B-154, B-164, B-189 | minor | 0 / 0 | yes | keep | best: no Fold button facing a bet, silent short swipe (B-123, V3) |
| T08-D2 | 11 | 9 | 4 (4) | B-133, B-173, B-174, B-175 | major | 0 / 0 | yes | keep | best: bet-size % ignores callers (B-133, V4, only this run) |
| T09-E2 | 16 | 12 | 1 (0) | B-082 | major | 0 / 0 | yes | promote | strongest: light-call closes by folding (B-097), close unreachable (B-100), before window moves (B-103) |
| T09-O | 15 | 12 | 4 (4) | B-061, B-139, B-161, B-168 | major | 0 / 0 | yes | promote | best: orbit review absent at ClubWPT (B-128), river folds never wrong (B-098), turn stab vs stations (B-096) |
| T10-P | 10 | 8 | 4 (4) | B-134, B-140, B-141, B-185 | major | 0 / 0 | yes | promote | best: turn fold wall reproduced by the lead (B-096), after-act Why swaps answers (B-134) |
| T10-W | 8 | 7 | 1 (1) | B-099 | major | 0 / 0 | yes | promote | best: Progress headline is last day (B-102), uncounted mistakes (B-099, only this run) |
| T11-D2 | 15 | 13 | 4 (4) | B-135, B-144, B-145, B-163 | major | 0 / 0 | yes | promote | best: light-call drills all Fold (B-097), review pile (B-130), no light-call rung (B-131) |
| T11-E2 | 15 | 10 | 1 (1) | B-142 | major | 0 / 0 | yes | keep | best: close unreachable (B-100), counts fall under the 400 cap (B-126) |
| T12-A2 | 16 | 13 | 3 (2) | B-143, B-172, B-190 | major | 0 / 0 | yes | keep | best: Why you're losing leads with preflop (B-115), stale "maniac rarely bluffs" (B-014) |
| T12-E2 | 16 | 13 | 0 (0) | - | major | 0 / 0 | yes | promote | best: B-007 tie regression, close unreachable (B-100), closed moment wording (B-121) |
| T13-R | 16 | 14 | 4 (3) | B-080, B-169, B-170, B-171 | major | 0 / 0 | yes | keep | best: review pile over 16 days (B-130), Progress vs Stats mismatch (B-102) |

## Per persona

| Persona | Rung | Runs | Raw | Items fed | Unique items (persona-only) | Pinned/regressed fed | Top sev | FP / repeat | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| T00 | Probe / sweep (not personas) | T00-T, T00-R | 4 | 5 | 1 (1 non-park) | B-014, B-096, B-098 | major | 0 / 0 | keep (sweep + idle timing are infrastructure) |
| T01 | Imbecile | T01-A2 | 9 | 5 | 2 (1 non-park) | - | major | 2 / 1 | keep |
| T02 | Novice | T02-L | 13 | 11 | 2 (2 non-park) | - | major | 0 / 2 | keep |
| T03 | Casual | T03-W | 8 | 6 | 1 (0 non-park) | - | major | 1 / 0 | reshape |
| T04 | Competent | T04-B2, T04-L | 24 | 17 | 3 (2 non-park) | B-101 | major | 0 / 1 | promote |
| T05 | Power user | T05-D, T05-S | 14 | 12 | 10 (9 non-park) | - | major | 0 / 0 | keep |
| T06 | Casual (destructive) | T06-B2, T06-D | 11 | 10 | 4 (4 non-park) | - | major | 0 / 0 | keep |
| T07 | Power user (skeptic) | T07-C2, T07-F3 | 25 | 14 | 10 (9 non-park) | - | major | 0 / 1 | reshape |
| T08 | Competent (accessibility) | T08-B, T08-D2 | 22 | 14 | 7 (6 non-park) | - | major | 0 / 0 | keep |
| T09 | Field veteran | T09-E2, T09-O | 31 | 24 | 5 (4 non-park) | B-007, B-096, B-097, B-098, B-100, B-102, B-103 | major | 0 / 0 | promote |
| T10 | Competent (ClubWPT grinder) | T10-P, T10-W | 18 | 13 | 5 (5 non-park) | B-014, B-096, B-098, B-099, B-102, B-103 | major | 0 / 0 | promote |
| T11 | Competent (learning scientist) | T11-D2, T11-E2 | 30 | 22 | 5 (5 non-park) | B-097, B-100, B-102 | major | 0 / 0 | promote |
| T12 | Power user (game designer) | T12-A2, T12-E2 | 32 | 21 | 3 (2 non-park) | B-007, B-014, B-097, B-100, B-102, B-103 | major | 0 / 0 | promote |
| T13 | Competent (returning player, clock travel) | T13-R | 16 | 14 | 4 (3 non-park) | B-100, B-102, B-103 | major | 0 / 0 | keep |

## Notes

- **The critical path's end was reached for the first time.** T09-E2, T11-E2, T12-E2 and T13-R reached the leak-closed moment, before → now on a real sample, and the Trend chart. What they found was measurement defects, not polish:
  - light-call closes by folding (B-097);
  - the close rule is unreachable (B-100);
  - the "before" window drifts (B-103);
  - the headline is the latest day only (B-102).

  Each of these four runs fed 2 or more pinned items.
- **Domain personas carried the grading finds.** The field veteran (T09), the ClubWPT grinder (T10) and the learning scientist (T11) fed 7 of the 8 new pinned items between them. T10-P's bot simulation turned a suspicion into the confirmed turn fold wall (V1).
- **Narrow, single-surface missions paid off.**
  - T04-B2 alone found the min-bet snap (B-101).
  - T08-D2 alone found the bet-size label bug (B-133).
  - T04-L and T02-L, the Ladder probes, found rung/text contradictions that no Round 01 run reached.
- **Low yield.** T07-F3 (Library/Lab, mostly polish plus one repeat), T05-S (settings × looks: polish, with one real cross-link to B-128) and T03-W (stopwatch: one real DECISION, B-105, plus one false positive).
- **Drops fell from 24 of 501 in Round 01 to 8 here (7 of the 257 numbered findings plus 1 idea): 3 false positives and 5 repeats.** The rule to read the made hand held up: no wrong-board drops, and G3 wrote out every Ladder hand. The one bad hand read (T00-R's "aces full" aside) didn't cost the finding.
- **Still unreached:**
  - real sync, offline and real-iPhone testing (H-007, H-008, H-010);
  - drill → table transfer;
  - the ClubWPT orbit review, which is off by design (B-128).

