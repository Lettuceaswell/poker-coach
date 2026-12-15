# READING-SCORE: how the screens compare to the apps they copy

Independent review, 2026-12-15, of `shots/atlas-after/` (102 screens, 191 PNGs, 390x844, classic look).
Scores are 1–10. 10 = as good as the standard. The standard is scored on the same scale from what those apps ship today.

Dimensions: **G** glance test · **H** hierarchy and consistency · **S** scannability / text load · **N** numbers shown as pictures ·
**C** visual craft · **F** feedback completeness · **R** reward and motivation.

## Score table

| Screen family | Standard | G | H | S | N | C | F | R | Overall (ours / standard) | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| A. Spot-card reveals (Why sheet, drills, today, warm-up, check-up, placement) | Chess.com Game Review + Duolingo answer sheet + GTO Wizard trainer | 4 | 6 | 4 | 5 | 6 | 7 | 3 | **5.0 / 9.0** | The right slots exist, but on a wrong answer the verdict starts off screen and the reveal runs 3–4 screens long. |
| B. Ladder, lesson, quiz and concepts reveals | Same | 6 | 3 | 6 | 2 | 5 | 5 | 3 | **4.3 / 9.0** | Short, but five different reveal formats; his wrong pick isn't marked and there's no cost. |
| C. Hand replay step + orbit review | Chess.com Game Review | 5 | 5 | 4 | 5 | 5 | 7 | 2 | **4.7 / 9.0** | Good content (option bars, IF/DO rule), but no accuracy score, no eval graph, no key-moments strip. |
| D. Prompts before a decision, ClubWPT style (drill/today/warm-up/check-up items, placement item) | Lichess/Chess.com puzzles + GTO Wizard trainer | 6 | 6 | 5 | 3 | 6 | 7 | 4 | **5.3 / 9.0** | The "Look at" chips are a real step forward; the cards still sit below an action log and two reads. |
| E. Prompts before a decision, 6-max style (6-max drills, 6-max ladder drills) | Same | 2 | 3 | 2 | 2 | 2 | 5 | 3 | **2.7 / 9.0** | A method paragraph comes before the cards, and the action buttons sit on top of the cards. |
| F. Table coach line/panel, status chip, read-the-table | GTO Wizard trainer + Lichess puzzle | 6 | 6 | 5 | 5 | 6 | 6 | 4 | **5.4 / 8.5** | Table is clean; coach line and chips speak engine jargon ("BEST ?", "NO BB PRICE ?", "not solved for 3 players"). |
| G. Analysis & stats (leaks, hands list, review, report, analysis tabs, progress stats) | GTO Wizard analyzer + Chess.com Insights + Strava | 4 | 3 | 2 | 3 | 5 | 5 | 2 | **3.4 / 8.7** | Lists and paragraphs where the standard has charts; the same "BB per 100" number has four different values. |
| H. Lab, spot library, seat profile/range | GTO Wizard analyzer / solutions browser | 3 | 5 | 3 | 3 | 4 | 5 | n/a | **3.8 / 8.5** | The library is a 169-line text list; the standard is a colored 13x13 grid. The seat range grid is the one bright spot. |
| I. Learning content (rung idea, worked example, lesson idea, concept cards) | Brilliant + Anki | 5 | 6 | 4 | 3 | 5 | 6 | 3 | **4.6 / 8.6** | Well organized text, but text first and visual never; one idea spread over 2–3 scrolls. |
| J. Home / progress (home, today card, ladder list, progress, session-end screens) | Duolingo path/home + Lichess rating | 4 | 4 | 3 | 3 | 5 | 5 | 2 | **3.7 / 9.0** | Three screens of equal-weight cards; session ends lead with misses and BB lost; the rating chart is one dot. |

**Overall app: 4.3 / 8.8, about 49% of the standard.** Weighted toward A, D and J (what a beginner touches every day), it is about 4.4.
The best things in the app (the spot card's IF/DO/UNLESS rule, the "Look at" chips, the read-the-table seat map, the 6-max range-grid reveal,
the concepts strength bars) are each about a 7. They are held down by layout bugs, contradictions and walls of text around them.

## Family by family

### A. Spot-card reveals (score 5.0 vs 9.0)
When the spot card is fully on screen it is close to what READING.md promised. `14-why-wrong.png` is the best screen in the set: a red
"✗✗ Big mistake −16.4 BB" bar, "You raise to 29.8 BB → Best fold" right under it, labelled rows, a win-vs-need bar and an IF/DO/UNLESS card.
That is the Duolingo + GTO Wizard pattern. The problem is that a beginner mostly doesn't see it that way. In the trainers the reveal opens
scrolled to the question, so the first view after a wrong answer looks like the question again: in `57-club-drills-reveal-wrong.png`,
`62-today-club-reveal-wrong.png`, `70-warmup-reveal-wrong.png` and `03-placement-reveal-wrong.png` the verdict bar peeks out *under* the sticky
Next button, and in `65-club-warmup-reveal-right.png` and `69-warmup-reveal-right.png` the Next button covers his own hole cards and no verdict
is visible at all. Duolingo's sheet slides up from the bottom with the verdict, the correct answer and the Continue button in one fixed box.
Here he has to scroll to learn whether he was right. That breaks rule R2 ("bottom line first") on the screens he sees most.

Below the card the reveal keeps going for two more screens: "This spot: 1145 · You: 1216" (unexplained ratings), two "Why we read X that way"
lines, a "vs this table (our model of the pool)" line, "Fold +0.0 BB", a "Show numbers" button and a bold "habit this spot tests" box whose
second sentence repeats the first (`57-club-drills-reveal-wrong-2.png`, `03-placement-reveal-wrong-3.png`). The same result is stated twice with
different numbers: "Right +5.7 BB vs calling" at the top and "Fold +0.0 BB" at the bottom (`56-club-drills-reveal-right-2/-3.png`), which breaks
R10 ("say it once"). GTO Wizard shows one EV-loss number and one colored strategy bar. Chess.com shows one icon. Nothing here moves, sounds or
celebrates. A right answer gets the same flat green box every time, so the reward score is low.

### B. Ladder, lesson, quiz and concepts reveals (4.3 vs 9.0)
These screens never got the spot card. Each uses its own format: the ladder lists all four options again with "the answer" on the right and
a small "NOT THIS ONE" label (`43-ladder-club-drill-reveal-wrong.png`); the lesson uses a red "NOT THIS TABLE" tag and prose (`52-lesson-reveal-wrong.png`);
the quiz uses an orange "Not quite" bar (`85-quiz-reveal-wrong.png`); concepts use a small red "NOT QUITE" chip and a grey "CORRECT" chip
(`92`, `93-concepts-q-reveal-*.png`); the 6-max checkpoint uses a brown "GOOD" chip with "Turn mix: Call 59% Raise 41%" (`83-ladder-6max-drill-reveal-right.png`).
That makes five ways to say right or wrong. In the ladder and lesson reveals, the option he tapped by mistake keeps a plain white outline with no ✗,
so the "You: X · Best: Y" comparison (R5) is missing. No cost in BB is shown. Duolingo uses one sheet for every exercise type in the app. That
consistency is what teaches the eye where to land.

### C. Hand replay and orbit review (4.7 vs 9.0)
`27-hand-replay-step-2.png` has useful pieces: a verdict box, the spot rows, a rule card and the option list with small bars ("Fold +0.0 BB pick ·
you / Call 56 −36.7 / All-in −46.3"). But the hand itself is a stack of text boxes ("vs this table Flop / you bet 8 (100%)"). There is no board
picture, no step-through, and the replay opens on a paragraph ("The choices that cost you: flop bet (about 8.0 BB on average)…", `26-hand-replay.png`).
Chess.com Game Review opens on an accuracy score, a graph of the game, and a row of colored move icons you tap to jump to. `28-orbit-review.png`
is closer (cost badge at the top, rule card, "Replay this hand"), but its content contradicts itself (see Bugs).

### D. Prompts before a decision, ClubWPT style (5.3 vs 9.0)
`55-club-drills-item.png` and `60-today-club-item.png` show the Wave 3 work: a "LOOK AT" row of chips ("You have **no pair (ten high)**", "To call
you need **21%**", "3 players: someone often has it"). That is the right idea, and closer to the GTO Wizard trainer than anything else in the app.
But before the cards he still reads a title line, a two- or three-row action log, an "OUR READ" chip for each player, a grey "A guess: play him
as the table average" line, the chips, then a bold sentence ("A medium bet: 57% of the pot before the bet. Your play?"). The cards end up in the
bottom third of the screen, partly behind the Next button. The price is a number in a chip, not a picture. Lichess puts the board first and one
line ("Find the best move for white") under it. Progress is a grey "Drill 1 of 12" label with no bar.

### E. Prompts before a decision, 6-max style (2.7 vs 9.0)
This is the weakest family. `97-drills-6max-post-item.png` and `81-ladder-6max-drill-item.png` open with a bold instruction, a restated spot line,
then a boxed "method" of three numbered paragraphs ("1. Price: call 16.8 BB into the 25.5 BB pot plus their 16.8 bet: 16.8 / 59.1 = 28 percent…")
before he has even seen his cards. Then the action buttons sit *on top of* the board and hole cards: in `97-drills-6max-post-item.png`,
`99-drills-6max-pre-item.png` and `81-ladder-6max-drill-item.png` the cards show through or under the Fold/Call/Raise row. This is the opposite of
Wave 3 in READING.md ("the method paragraph moves behind Hint"). The ClubWPT drills got that fix and the 6-max drills did not.

### F. Table coach line, status chip, read-the-table (5.4 vs 8.5)
The table (`06-table-coach-line-postflop.png`, `15-table-coach-line-preflop.png`) is clean: big pot number, readable seats, large cards. The coach
line under it reads "vs this table (our model) **Check** near tie / Balanced: not solved for 3 players". A beginner won't understand that. The
grade chips after acting say "BEST ?" (`08-table-status-postflop.png`) and "MISTAKE · NO BB PRICE ?" (`19-table-status-preflop.png`); the question
marks look like errors. The read-the-table seat map (`20`, `21-read-table-*.png`) is the best-designed screen in the app: one question, a picture of
the table, a confidence slider. Its result (`21`) is decent, but the seat labels inside the circles ("Casual / your pick") are cramped.

### G. Analysis and stats (3.4 vs 8.7)
GTO Wizard's analyzer, Chess.com Insights and Strava all lead with a chart and one big number. Here, `32-analysis-stats.png` is a two-column table
of prose labels ("Postflop graded spots this table (vs this table) | 68% right of 68"). `31-analysis-leaks.png` and `24-leaks.png` show leaks as
sentences with a red number, no trend line or sparkline (which READING.md item 12 asks for). `39-progress.png` and `76-progress-after-drills-2.png`
are long walls of grey 13-px text, including "Brier score 0.49 (0 is perfect, lower is better). Skill vs a blind guess −22.96". The Report (`35-report.png`)
has the only bars in this family, and they are thin underlines. The Hands list (`25-hands-list.png`) is the best screen here: cards in suit color,
position, a green or red result, and a red "mistake −19.9 BB" line. Worst of all, the headline number keeps changing: −946 BB/100 on home, 888.7
per 100 for one leak, 1630.5 per 100 in Stats, 947.4 per 100 graded decisions in Report. A beginner can't trust any of them.

### H. Lab, spot library, seat profile (3.8 vs 8.5)
`36-library.png` lists hands as text ("AKs Raise 100%", "JTs Fold 100%"…) under dropdowns. The GTO Wizard solutions browser shows a 13x13 grid
colored by action. The app already draws that grid elsewhere (`18-seat-range.png`, `101-drills-6max-pre-reveal-right-2.png`), so it isn't being
reused here. The Lab (`37-lab.png` to `38-lab-solved.png`) is a form with range strings typed into text boxes, and the output is plain text
("OOP: Check 65% Bet 35% AllIn 0%"). It's an engineer's tool, not a learner's. The seat profile (`17-seat-profile.png`) has clean stat tiles
(VPIP / PFR / Hands), but its numbers contradict the range screen.

### I. Learning content (4.6 vs 8.6)
The concept card (`89-concepts-card.png`) has a solid, repeated structure (WHAT IT IS / WHAT YOU NEED FIRST / USE IT AT THE TABLE / WHY IT MATTERS /
WHERE IT COMES FROM / WHEN IT LIES), and the rung idea pages follow a fixed pattern (idea → worked example → drills → checkpoint). Anki would
approve of the one-fact recall questions (`91-concepts-q-item.png`). But Brilliant's rule is "a visual first, words second", one idea per screen,
and here every page is text, sometimes in a monospace formula block. "The rule" box repeats "WHAT IT IS" almost word for word. The "Next idea"
button sits in the middle of the page between sections (`89-concepts-card.png`). The rung page `41-ladder-club-rung.png` packs a seven-row
definition table into small 14-px type, then two worked spots that list all four answers as plain text. The worked example `80-ladder-6max-example.png`
is the best page here (real cards, a small Play/Mix/Value/vs-best table), but it ends with a footnote that names a data file (`data/preflop-6.bin`).

### J. Home and progress (3.7 vs 9.0)
Duolingo's home is one path with one glowing "start" node, plus a streak, XP and a daily goal at the top. `23-home-club.png` is three screens of
same-sized bordered cards (Play, Warm up, Why you're losing, Drills, Quiz, Ladder, Concepts, nine tool buttons). The play card's subtitle reads
"Losing about 9 buy-ins per 100 hands / −946 BB per 100 · could be anywhere from 28 down to 9 up / Last table: 43 hands · −406.8 BB · 22 mistakes".
That is a discouraging, hard-to-read headline. There is no streak, XP or daily ring anywhere. Session ends lead with failure: "5 of 13 right,
8 missed … Cost of misses: 155.7 BB" and a list of red MISS badges (`63-today-club-done.png`), "Warmed up: 3 of 12" (`71-warmup-end.png`),
"Drills done 1 of 8 right" plus a seven-paragraph misses list (`45-ladder-club-drills-done.png`). The one celebration ("Fixed it: 1 return you
missed before, now right (+29.5 BB)") is a small boxed sentence. The rating chart (`76-progress-after-drills.png`) is an empty plot with a single
dot labelled "Exam 1". The ladder list (`40-ladder-club-list.png`) is a numbered list of grey locked rows, not a path. The concepts done screen
(`94-concepts-session-done.png`) with Weak/Strong bars is the only progress screen that matches the standard.

## Biggest five gaps (ranked by how much fixing each would help a beginner learn)

1. **The verdict isn't on screen when the answer lands.** In every trainer reveal the first view is the question again, with the verdict hidden
   under the Next button (`57`, `62`, `65`, `69`, `70`, `03`). Then the reveal runs 3–4 screens. *Duolingo:* one fixed bottom sheet holds the verdict,
   the correct answer, one line of why and the Continue button, all in view, every time. Fixing this one thing makes every other improvement visible.
2. **The coaching contradicts itself.** The answer and the rule disagree ("SO: Go all-in" / "NEXT TIME DO: BET SMALL", `73-checkup-reveal-wrong.png`),
   cues are attached to the wrong spot (`45`, `48`, `49`), a hand is called "a very strong hand" and "three sevens" when the cards are 4-8 with no pair
   (`28`, `34`), and the same stat has four values. A beginner can't tell which line to believe, so he learns none of them. *Chess.com / GTO Wizard:*
   one engine number drives the icon, the "best move" and the explanation, so they can't disagree.
3. **Decisions are explained in words, not pictures.** EV per option is a list of "−5.5 BB / between −12.5 and +1.5" lines (`09-why-right-2.png`);
   the price is a chip with a number; the 6-max prompt shows a three-step arithmetic paragraph before the cards. *GTO Wizard:* one colored strategy bar
   plus an EV-loss bar per action. *Lichess:* the board first, a one-line prompt under it. The app has the pieces (the win/need bar, the range grid),
   but only on some screens.
4. **There's no sense of getting better.** No streak, XP, session accuracy score or rating line. Sessions end on misses and BB lost, and Progress is a text
   wall with a one-dot chart. *Duolingo* ends every lesson on XP, accuracy % and the streak flame. *Chess.com* shows one accuracy number per game.
   *Lichess* shows a rating graph from day one. For a beginner who is losing money in practice, the only feedback loop the app offers is a loss total.
5. **Same job, different screen.** There are five reveal formats (spot card, ladder list, lesson tag, quiz bar, concepts chip, 6-max "GOOD"), two
   prompt formats (ClubWPT chips vs 6-max method wall), and the colors drift ("Mistake" in amber, which R3 reserves for "close enough"; "GOOD" in brown;
   "CORRECT" in grey). *Duolingo / an aviation display (R1):* information sits in the same place every time, so the eye stops searching. This is R1,
   and the app breaks it in its own learning paths.

## Bugs and broken layouts

**Overlaps and clipping**
- Verdict bar hidden behind the sticky Next button on the first view of wrong reveals: `03-placement-reveal-wrong.png`, `57-club-drills-reveal-wrong.png`,
  `62-today-club-reveal-wrong.png`, `66-club-warmup-reveal-wrong.png`, `70-warmup-reveal-wrong.png`, `73-checkup-reveal-wrong.png` (and the same on right reveals
  `04`, `61`, `65`, `69`, `74`).
- Next button covers his own hole cards: `56-club-drills-reveal-right.png`, `65-club-warmup-reveal-right.png`, `69-warmup-reveal-right.png`, `100-drills-6max-pre-reveal-wrong.png`.
- Table bet chips ("8.5", "8.5", "29.8") show through the Why sheet on top of its text: `14-why-wrong-2.png`, `14-why-wrong-3.png`.
- Action buttons drawn over the board and hole cards before he decides: `97-drills-6max-post-item.png`, `99-drills-6max-pre-item.png`, `99-drills-6max-pre-item-2.png`, `81-ladder-6max-drill-item.png`.
- "3 more drills until the checkpoint opens" overlaps the Hint button and the NEXT TIME rows: `82-ladder-6max-drill-reveal-wrong.png`, `82-…-2.png`.
- "Solve 3-way" label touches the button edges: `37-lab-3.png`.
- "swipe up to fold" overlaps the bottom of the Call button: `15-table-coach-line-preflop.png`.

**Contradictions in content**
- `73-checkup-reveal-wrong.png` / `74-checkup-reveal-right-2.png`: SO "Go all-in" (All-in 2 BB) but NEXT TIME DO "BET SMALL". The rule says IF "a very strong
  hand" … UNLESS "you hold only a weak pair", which can't both be true.
- `28-orbit-review.png`: the −104.2 BB mistake is 4♥8♦ on 7♠K♣2♦A♠ (no pair), but the rule says "a very strong hand … RAISE", and `34-review.png` lists the
  same 104.2 BB mistake as "MP turn three sevens (a set)".
- `48-ladder-club-checkpoint-reveal-right.png`: answer "A draw" (J♠8♥ on Q♦9♣5♥3♠) but the cue explains pairing the top card.
- `45-ladder-club-drills-done.png`, `49-ladder-club-checkpoint-result.png`: cues in the misses list don't match their answers (e.g., "answer is Nothing yet.
  Cue: two hearts in your hand: one more heart makes a flush").
- `09-why-right.png`: "Right +3.0 BB vs betting a third" but `09-why-right-2.png` lists Check at −2.5 BB.
- `57-club-drills-reveal-wrong.png`: "Mistake −2.9 BB" next to a "near tie" tag.
- `17-seat-profile.png`: BTN VPIP 0% / PFR 0%, but `18-seat-range.png` says "BTN plays about 92% of all starting hands".
- One stat with four values: −946 BB/100 (`23-home-club.png`), 888.7 per 100 for a single leak (`24-leaks.png`), 1630.5 per 100 (`32-analysis-stats.png`),
  947.4 per 100 graded decisions (`35-report.png`). Also "Mistakes … 8" (`34-review.png`) vs "26 mistakes" (`35-report.png`).
- `75-checkup-result.png`: "Exam 1 passed: Beat every button" next to "You lost 13.0 BB per decision on average".
- `85-quiz-reveal-wrong.png`: "Holding only 18 percent equity…": the 18% isn't from the question.
- `40-ladder-club-list-3.png`: the header says 13 rungs, but numbering restarts at 1 under "Before the flop".

**Internal text leaking to the user**
- "BEST ?" (`08`), "MISTAKE · NO BB PRICE ?" (`19`), "This spot: 1145 · You: 1216" on every reveal, "Brier score 0.49 … Skill vs a blind guess −22.96"
  (`39-progress-2.png`), "The habit this spot tests: Mistakes in other spots: none of the leak types above" (`74-checkup-reveal-right-3.png`),
  "(data/preflop-6.bin)" (`80-ladder-6max-example.png`).

**Empty or near-empty screens**
- `30-analysis-history-hand.png` (one step), `96-leaks-6max.png` (one sentence), `11`/`12`/`13-analysis-*.png` (content behind "counts as assisted" buttons),
  `76-progress-after-drills.png` (a chart with one dot), `10-analysis-range.png` ("Only 0 of your hands… T7o: not enough hands").
- The leak cards in `39-progress-2.png` / `76-progress-after-drills-3.png` have an empty ~40 px left gutter, which looks like a missing icon or sparkline slot.
