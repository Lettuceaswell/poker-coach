# READING gauge (frozen 2026-12-15)

The ruler for READING's climb to the standard apps. It is frozen: the rubric, the screen families, the reviewer prompt and the
standards' scores don't change while we climb. If the ruler has to change, the change is logged here with the reason, and every
family is re-baselined under the new ruler.

## Strategy (Levi, 2026-12-15: "one big swing at a time")
- Climb **one family at a time** until it scores at or above its standard on this gauge. Then move to the next.
- **Ratchet:** a ship may not drop any other family's median by more than 0.5. If it does, fix that before shipping.
- **Order:** A, B, J, G, C, E, F, H, I. A is the core learning loop (the feedback after every decision); B should inherit A's
  template; J and G answer "Am I getting better?" and "What did I do wrong?".
- Mechanical gates run on every ship as well: `tools/text-shots.js` 0 breaks, plus the LOG.md tests for the screens touched.

## How a family is scored
1. Capture: `node tools/reading-atlas.js --out shots/atlas-<version>` (classic look, 390x844, seed 20261215).
2. Three independent reviewer agents get the family's screenshots, the rubric and the standard. None see earlier scores or each
   other. Each scores the 7 dimensions, 1-10, for ours.
3. The family's score is the **median of the three reviewers' means**. Dimensions marked n/a are left out of the mean.
4. The standard's score per family is fixed below (the median of the reviewers' scores for the standard in the baseline run).
   It isn't re-scored on each run, so it can't drift.
5. A reviewer's bug claims are leads, not facts: each is checked in a screenshot before anyone acts on it. The atlas swaps hole
   cards after a hand starts, so a hand's header cards may disagree with its decisions; that is a capture artifact.

## Rubric (1-10, 10 = as good as the standard)
1. Glance: the one thing that matters is readable in about 2 seconds.
2. Hierarchy and consistency: the same kind of information sits in the same place on every screen.
3. Scannability: how much reading it takes; walls of text score low.
4. Numbers made visual: bars, meters and charts instead of numbers in prose.
5. Craft: spacing, alignment, type, icons, polish.
6. Feedback completeness: the right answer, the cost, the why, what to do next.
7. Reward: it feels good to use and shows progress.

## Families (atlas slugs)
| Family | Screens (slug patterns) | Standard |
|---|---|---|
| A Spot-card reveals | why-right, why-wrong, placement-reveal-*, club-drills-reveal-*, today-club-reveal-*, club-warmup-reveal-*, warmup-reveal-*, checkup-reveal-* | Chess.com Game Review, Duolingo answer sheet, GTO Wizard trainer |
| B Ladder, lesson, quiz, concepts reveals | ladder-*-reveal-*, ladder-club-checkpoint-reveal-*, lesson-reveal-*, quiz-reveal-*, concepts-q-reveal-*, drills-6max-*-reveal-* | same as A |
| C Replay and orbit review | hand-replay*, orbit-review* | Chess.com Game Review |
| D ClubWPT prompts | placement-item, club-drills-item, today-club-item, club-warmup-item, warmup-item, checkup-item, ladder-club-*-item, lesson-item | Lichess / Chess.com puzzles, GTO Wizard trainer |
| E 6-max prompts | drills-6max-*-item, ladder-6max-drill-item, quiz-item, concepts-q-item | same as D |
| F Table coach and reads | table-*, coach-panel-*, read-table-* | GTO Wizard trainer, Lichess |
| G Analysis and stats | leaks*, hands-list, review, report, analysis-* | GTO Wizard analyzer, Chess.com Insights, Strava |
| H Lab, library, seats | lab*, library*, seat-* | GTO Wizard analyzer |
| I Learning content | ladder-*-rung, ladder-*-idea, ladder-*-example, lesson-idea, concepts-anchor, concepts-card, concepts-new-idea | Brilliant, Anki |
| J Home and progress | home-*, progress*, today-*-card, today-*-done, ladder-*-list, *-done, *-result, *-end, *-stopped | Duolingo, Lichess |

## Capture change A2 (2026-12-15, Levi: "Go", his call)
From v100 the family A capture runs `node tools/reading-atlas.js --folds-shut`: the table Why sheet is shot with its folds closed, the way he sees it. Before, the atlas opened every fold, so the Why pages always read as four screens of grey text no matter what was folded. Rubric, reviewer brief, standard and shot list are unchanged. Rows from v100 are marked A2. v100 is scored under both captures (A1 and A2) once, so the change the capture makes and the change the code makes are reported apart.

## Ledger
| Date | Version | Family | Reviewers (means) | Median | Standard | Note |
|---|---|---|---|---|---|---|
| 2026-12-15 | v79 | all | 1 reviewer | 4.3 overall | 8.8 | READING-SCORE.md, before this gauge |
| 2026-12-15 | v85 | all | 1 reviewer | 5.0 overall (A 6.0) | 8.7 (A 9.0) | READING-SCORE-2.md, before this gauge |
| 2026-12-15 | v87 | A | 5.1, 5.57, 5.71 | **5.57** | **9.0** (8.9, 9.14, 9.0) | baseline under this gauge; runs/v87-A-r*.json |
| 2026-12-15 | v88 | A | 6.71, 5.86, 6.86 | **6.71** | 9.0 | swing 1: you-vs-best bars, one More fold, rating move, combo |
| 2026-12-15 | v89 | A | 6.29, 5.71, 6.14 | **6.14** | 9.0 | swing 2 (cards on card, 20 BB axis, set progress, size wording): DOWN 0.57. All three: drill reveals show only "need X%", Best/So/DO says the play 3x, a right card looks like a tinted mistake, old buttons above the verdict, grey method paragraphs; bug: Win 20% = Need 20% with Need in green. Ratchet: no swing-2 piece reverted (none was named as a loss); swing 3 targets the five |
| 2026-12-15 | v90 | A | 6.43, 5.86, 5.86 | **5.86** | 9.0 | swing 3 (win % baked into 495 drill spots, So row dropped, solid right banner + Great + in-a-row, reveal room, method folds): DOWN 0.28. All three: no Because row on price-decided reveals (the row disappears screen to screen), bars carry no BB, Why pages long (atlas opens every fold). "Great fold" on easy ten-high folds criticised; red Need on right folds read as a loss; button edges peeking above the card. Swing 4 answers these |
| 2026-12-15 | v91 | A | 6.29, 6.43, 6.57 | **6.43** | 9.0 | swing 4 (Because on every reveal, Great off folds, neutral Need, buttons clear): UP 0.57, tight spread. All three: the Because explained calling when he raised (fixed v92), "Which is about the price" fragment (fixed v92), bars carry no scale, a right answer is flat, Next bar collides on 04. Swing 5 answers these |
| 2026-12-15 | v93 | A | 6.43, 6.14, 6.43 | **6.43** | 9.0 | swing 5 (+v93 axis one line): FLAT. Right reveals grew a row (tally + axis) and pushed the rule card under Next; "7 of 34 right today" read as a failing grade; Because still explained a call when he raised. Swing 6 (v95): run + count inside the verdict bar, "N right today", raise-aware Because, one label (Best) |
| 2026-12-15 | v95 | A | 6.29, 6.86, 6.57 | **6.57** | 9.0 | swing 6 (run + count in the verdict bar, raise-aware Because, one Best label): UP 0.14. All three: the you-vs-best bars read backwards (a 1.7 BB slip fills 90% of a red bar), the set progress row and the placement rating line hide under Next. Also: "Reading Balanced play" loading text left on finished Why pages, "N right today" beside an exam counter confuses. Swing 7: loss bars, progress in the Next bar |
| 2026-12-15 | v97 | A | 6.57, 6.86, 6.71 | **6.71** | 9.0 | swing 7 (loss bars, progress + rating in the Next bar; v96 uncaptured): UP 0.14, ties the best (v88). All three: the rule card's last line slips under the footer; reward still thin (rating move only where the mode has one); rows differ by mode (no ODDS on value spots); the "Reading Balanced play" line left on finished Why pages; two names for one read on 09. Swing 8: "rule in full" beside NEXT TIME + tighter rows, the stuck loading line cleared |
| 2026-12-15 | v98 | A | 6.71, 6.86, 6.1 | **6.71** | 9.0 | swing 8 (rule card fits, stuck loading line cleared): FLAT. Reward stays the gap (4-5 vs 10 from all three); the Because reads as one boilerplate sentence on eight reveals (57: 1 point short yet -5.1 BB, unexplained); Fine gets an outline where Right gets a fill. The Why pages read as walls because the atlas opens every fold. Swing 9: hand-specific Because (points short, later bets), BB found today beside the count, Fine filled |
| 2026-12-15 | v99 | A | 6.43, 6.71, 6.86 | **6.71** | 9.0 | swing 9 (hand-specific Because, BB found today, Fine filled): FLAT, third round at 6.71 (v97, v98, v99). PLATEAU. What is left is structural: Reward 5 vs 9-10 (a rating move shows only where the mode rates; animation never shows in a still), the Why pages read as walls because the atlas opens every fold (gauge method), craft 6-7 vs 10. Repeated content flags: "a weak pair" for a board-paired two pair (03), -41.9 BB for one half-pot call (70), "Great call" glow on an Assisted decision (13), no ODDS row on bet spots (73/74) |
| 2026-12-15 | v100 | A | 6.43, 6.43, 6.57 | **6.43** | 9.0 | A1 capture (folds open, the old method). Content flags fixed, win % on the check-up. Flat-to-down vs v99 inside reviewer noise |
| 2026-12-15 | v100 | A2 | 6.86, 7.14, 7.0 | **7.0** | 9.0 | first A2 row (folds shut, as he sees it): the capture change alone is worth +0.57 on the same code. All 3 flag: Rule IF repeats Hand+Spot, reward only where the mode rates, footer differs by mode, points-short off by 1 from the bar (70, 57) |
