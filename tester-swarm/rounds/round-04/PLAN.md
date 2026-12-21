# Round 04 plan — "Are the reasons clear?" (Today drills, Levi's own)

Status: GO given 2026-12-20 ("strongest model should be opus": all 7 testers run on opus). Wave 1 dispatched; snapshot 396585d3 on port 8794 (systemd unit poker-swarm4).

## Question this round answers
Not "is the answer right". For every Today drill Levi gets:
1. Is the reason always there and clear enough to act on next time?
2. Do reasons ever contradict each other (across spots, across the reveal vs the Why, across days) or mislead (true sentence, wrong takeaway)?
3. Which inputs a strong player would weigh does the reason name, which does it skip, and which one actually tipped the decision?
4. Everything else an experienced player notices along the way (long list wanted).

Testers do not fix or propose the fix. They log.

## Ground
- Frozen snapshot of the live commit (396585d3) in its own worktree + port, per methods.md.
- **"My drills" = Levi's real data.** A copy of his synced profile (sync server, updated tonight 20:22) loaded into each tester's browser, so Today serves what it serves *him*: his top leak, his Table Rating band, his due reviews. Each tester gets their own copy; his file is never touched. Fallback if the format won't load: kit veteran profile, and the report says so.
- Clock travel so testers see days 1, 2, 4, 8: returning review spots must not contradict their own earlier reason.
- Side corpus: the 679 drill spots' baked reasons pulled into one file, so analysts can hunt contradictions across the whole pool, not just what got served.

## Lineup (7 testers, all experienced players — no beginner rungs this round, at your ask)

Wave 1 — live, play real Today sessions, log every reason verbatim + a teach-back:
| Tester | Model | Mission |
|---|---|---|
| T10 Nate — ClubWPT Gold grinder | sonnet | Full Today sessions on 4 days. Do returning spots get the same reason? Does the reason match what he sees at Gold tables? |
| T14 Ray — HUD/pool-data grinder | sonnet | Every reason that claims something about the pool ("loose players bet weak hands") — does it square with the numbers shown, and with other spots' claims? |
| **T19 Jess (new)** — 50NL reg who studies with solvers and "learns by vibes" (your mirror) | sonnet | After each reveal, write the rule she'd take away, then predict the next spot with it. Log every time the rule breaks and the app never said why. |
| **T20 Hal (new)** — ex-pro turned strategy author | opus | Factor ledger per spot: the 8–10 inputs he'd weigh (position, SPR, range/nut edge, texture, villain type, draws, blockers, price, # players, stack depth). Mark which the reason names, which way each pushes, and whether the reason says which one decided it. |
| T09 Vic — skeptical field veteran | sonnet | Hunt contradictions and misleading reasons on purpose: similar spots with opposite answers, reasons that would talk him into a mistake elsewhere. |

Wave 2 — analysts, no browser, read every wave-1 log + screenshots + the 679-spot corpus:
| Tester | Model | Mission |
|---|---|---|
| T18 Dmitri — ex-solver engineer turned product lead | opus | Where does the reason text diverge from what the engine actually decided on? Which inputs does the engine use that the reason never surfaces? Cross-spot contradictions in the corpus. |
| T17 Coach Ortiz — takes recs to high stakes | opus | Which reasons build a true, transferable rule and which build a false one? Catalogue the takeaways a student would form, and where two reasons teach opposite rules. |

## Every finding carries
Spot (board, hand, line), the reason verbatim, the problem class (missing / unclear / contradicts X / misleading / jargon / input not named / other), evidence (screenshot or `inferred`), and the persona's own words. Plus a free "other observations" list with no cap.

## Budget
20 actions per live tester, ~5 live in parallel, then 2 analysts. About 1–1.5 h wall time. 3 opus, 4 sonnet.

## Output
Triage into backlog (DECISION / AUTO / PARK), a reason-contradiction catalogue, and the round report via html-for-humans. Logged only; no fix mode.
