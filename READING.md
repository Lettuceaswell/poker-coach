# READING: how every coaching text looks (the reading rules)

Levi, 2026-12-15: the spots and teachable moments work, but reading them is a chore. Keep every piece of information and make it land
at a glance. Before he acts he doesn't know what matters, so the coach picks for him. After he acts: **wrong → what was right, how far
off, why. Right → that he was right, then why.** Steal anything that makes it even slightly better.

ROADMAP phase: **C (Climb)**. A rule he reads in two seconds gets learned; a paragraph he skims doesn't. Number it moves: the v8 clarity
gauge (`tools/score/v8/cats/clarity.js`) must not drop, and the new reading gate (`tools/text-rules.js` + `tools/text-shots.js`) goes to 0 breaks.

## The rules (R1–R12). `tools/text-rules.js` checks the ones a machine can.
| # | Rule | Stolen from |
|---|---|---|
| R1 | **Same slots, same place, every time.** Verdict → you vs best → why rows → next-time rule → collapsed extras. The eye learns where to land. | Duolingo's answer sheet; aviation primary flight display ("basic T": instruments never move) |
| R2 | **Bottom line first.** The first thing on any panel is the verdict (after) or the one thing to look at (before). | Army BLUF (AR 25-50); inverted pyramid (NN/g) |
| R3 | **Colour means one thing, app-wide, and never works alone.** Green = right / the coach's pick / +BB. Amber = close enough. Red = mistake / −BB. Gold = earned. Every colour comes with an icon and a word. | FAA AC 25.1322 alert colours (red warning, amber caution, green normal); WCAG 1.4.1 "use of colour" |
| R4 | **Tiers by cost, with an icon.** ✓ Right · ≈ Close enough · ✗ Mistake · ✗✗ Big mistake (≥ 3 BB). Display only; the record's tiers don't change. | Chess.com Game Review move classes |
| R5 | **Show his answer next to the right one** when he's wrong: "You: call · Best: fold · −4.7 BB". | Duolingo "Correct solution"; GTO Wizard trainer EV-loss row |
| R6 | **Why = short labelled rows, not a paragraph.** Label on the left (Hand, Bet, Price, Because, So), value on the right, ≤ 2 lines each. | Mayer signalling (26/28 tests) + segmenting; nutrition-label / spec-sheet layout |
| R7 | **Numbers are bold, tabular, and pictured when they decide.** Win % vs need % is a bar with a tick: past the tick = enough. | Tufte (show the data); game health bars; GTO Wizard equity bars |
| R8 | **The rule is IF → DO, UNLESS.** Three parts, always in that order, the action in caps. | Implementation intentions (Gollwitzer & Sheeran 2006, d ≈ 0.65); Magic: The Gathering rules templating |
| R9 | **The rule shows even when he's right.** "Where to next" is the part learners miss most when it's missing. | Hattie & Timperley 2007 (feed up / back / forward) |
| R10 | **Say it once.** No number or sentence twice on one screen. | Mayer coherence (18/19 tests) |
| R11 | **Everything else one tap away**, never deleted: which answer to follow, the grade state, every option in BB, the method. | Progressive disclosure (NN/g) |
| R12 | **Fixed words get a fixed look.** Hand strength, actions, player types and the price always wear the same style, and tap to explain. | Slay the Spire / Hearthstone keywords; our own `js/glossary.js` |

Type: body ≥ 15 px, line-height ≥ 1.4, lines ≤ 60 characters on a phone, numbers `tabular-nums`, one bold run per row
(Butterick's *Practical Typography*; Material type scale: one display, one title, one body, one label size per panel).

## The steal ledger (everything worth taking; waves below say when)
1. **Chess.com Game Review**: tier icons and colours, "best move" shown beside yours, **Retry** on a mistake (answer it again before the reveal: retrieval practice), key-moments list per hand, a per-session accuracy score.
2. **Duolingo**: the bottom verdict sheet in one fixed place, a sound + haptic per verdict, "Explain my answer", the correct answer next to his.
3. **GTO Wizard trainer**: EV loss per decision in BB, the strategy bar with one colour per action.
4. **Lichess puzzles**: "Find the best move for White" one-line prompt before the move; the solution played on the board.
5. **Anki / SuperMemo (Wozniak's 20 rules)**: one fact per card, minimum information principle, cloze deletions for the rule card.
6. **Brilliant.org**: one idea per screen, a visual first and words second.
7. **Slay the Spire / Hearthstone**: keyword styling with tap-to-explain.
8. **Aviation PFD + FAA colour rules**: fixed positions and colour semantics (R1, R3).
9. **Road signs (Vienna Convention)**: shape carries the meaning before the words do: tier icons, the IF/DO/UNLESS shapes.
10. **GOV.UK content design**: front-loaded headings, sentences ≤ 25 words, plain words.
11. **Hemingway-style reading grade**: the gate flags any coaching sentence over grade 8.
12. **Tufte**: data-ink, sparklines for "am I getting better" beside each leak.
13. **Apple Fitness rings / Strava**: one visible progress mark per session.
14. **Mayer's multimedia principles**: signalling, segmenting, coherence, spatial contiguity (the meter sits next to the words it pictures).
15. **Hattie & Timperley**: every reveal answers where am I going, how am I doing, where to next.
16. **Implementation intentions**: the IF → DO rule card, drilled as a cloze later.
17. **WCAG 2.2**: contrast ≥ 4.5:1, never colour alone, tap targets ≥ 44 px.

## Waves
- **Wave 1 (now): the Why sheet becomes the spot card.** `js/spotcard.js`: verdict bar (R3, R4) → you vs best (R5) → why rows + win/need
  meter (R6, R7) → IF/DO/UNLESS rule card (R8, R9) → grade state and "which answer to follow" folded (R11). Every screen that calls
  `headHTML` gets it (table Why panel, desktop pane, preflop coach). Keeps the `data-*` hooks the gauges read.
- **Wave 2: drill, lesson and ladder reveals** use the same card (`club-post-ui.js`, `club-lessons-ui.js`, `drill-coach.js`).
- **Wave 3: before the decision.** One "Look at" line of 2–3 chips the coach picks (hand class, price, who bet), Lichess-style one-line
  prompt; the method paragraph moves behind Hint.
- **Wave 4: keyword styling + tap-to-explain everywhere** (R12, through `glossary.js`).
- **Wave 5: Retry on a mistake** (Chess.com retry; retrieval practice) and a verdict sound/haptic (Duolingo).
- **Wave 6: the reading gate across every coaching screen** in all five Looks, plus the reading-grade check.
