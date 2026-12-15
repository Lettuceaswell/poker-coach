# Reading score 2 — atlas v85 (2026-12-15)

Fresh, independent read of `shots/atlas-v85/` (161 shots, 101 screens). Earlier score files were not read. Hole-card swaps from the capture tool are not counted as bugs.

Dimensions: 1 Glance · 2 Hierarchy/consistency · 3 Scannability · 4 Numbers made visual · 5 Craft · 6 Feedback completeness · 7 Reward. Scores are ours / the standard's.

| Family | Standard | 1 | 2 | 3 | 4 | 5 | 6 | 7 | Overall (ours / std) | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| A Spot-card reveals | Chess.com Review + Duolingo + GTO Wizard | 7/9 | 6/9 | 5/9 | 6/9 | 6/9 | 8/9 | 4/9 | **6.0 / 9.0** | Best family. The top fold works; the numbers below it argue with it. |
| B Ladder/lesson/quiz/concepts reveals | same | 5/9 | 3/9 | 6/9 | 3/8 | 5/9 | 6/9 | 4/9 | **4.6 / 8.9** | Five reveal styles. Your wrong pick is never marked. |
| C Hand replay & orbit review | Chess.com Game Review | 5/9 | 5/9 | 5/8 | 3/9 | 5/9 | 6/9 | 3/9 | **4.6 / 8.9** | Text cards with no table, no timeline, and no grade icon per step. |
| D ClubWPT prompts | Lichess puzzles + GTO Wizard | 7/9 | 7/9 | 6/8 | 5/8 | 7/8 | n/a | n/a | **6.4 / 8.4** | "Look at" chips do the job. The decision history still fills the top half. |
| E 6-max prompts | same | 4/9 | 5/9 | 3/8 | 4/8 | 4/8 | n/a | n/a | **4.0 / 8.4** | A math essay sits under the buttons. Nothing has been picked for him. |
| F Table coach line, status chip, read-the-table | GTO Wizard trainer | 7/8 | 6/8 | 6/8 | 5/7 | 6/8 | 5/8 | 5/7 | **5.7 / 7.7** | Ring + BEST chip work at a glance. "Near tie" and "no BB price" confuse. |
| G Analysis & stats | GTO Wizard analyzer + Chess.com Insights + Strava | 4/9 | 4/9 | 3/8 | 4/9 | 5/9 | 6/8 | 3/8 | **4.1 / 8.6** | One leak has three BB prices. The stats are tables of sentences. |
| H Lab, library, seat profile | GTO Wizard | 4/9 | 5/8 | 4/8 | 4/9 | 4/9 | n/a | n/a | **4.2 / 8.6** | Form fields and text lines where a range grid belongs. |
| I Learning content | Brilliant + Anki | 6/9 | 6/8 | 6/8 | 6/9 | 6/9 | 6/8 | 4/9 | **5.7 / 8.6** | Plain and true, but static. The "four numbers" grid is the high point. |
| J Home & progress | Duolingo path + Lichess rating | 5/9 | 5/9 | 4/9 | 3/9 | 6/9 | 5/8 | 4/10 | **4.6 / 9.0** | No path and no curve. Progress is a wall of text. |

**Overall app: 5.0 / 10. The standards average about 8.7.** The app teaches the right things. The gap is in presentation and in numbers that agree with each other, not in content.

---

## A — Spot-card reveals (6.0 vs 9.0)
The top fold of every ClubWPT reveal is the strongest thing in the app. Look at `14-why-wrong.png`, `57-club-drills-reveal-wrong.png` and `03-placement-reveal-wrong.png`. A colored grade bar with the BB cost comes first. Then "You call → Best fold", then HAND / SPOT / PRICE / SO, then an IF / DO / OR IF rule. That order is exactly "what was right → how far off → why", and it is consistent across drills, today, warm-up, check-up and placement. Chess.com and Duolingo would recognise it. The gap starts just below. The bar under "vs this table" prints absolute values while the header prints a difference. For example, "Right +22.2 BB vs calling" sits above "Fold +0.0 BB" (`56`), and "Mistake −1.8 BB" sits above "All-in 2 +183.5 BB" (`73`). A beginner sees two numbers that disagree. The "near tie" badge appears where the options are 3 BB and 17.7 BB apart (`09-why-right-2`, `14-why-wrong-2`). The sticky Next button covers "Show numbers" (`04`, `57`, `70`).

The full Why sheet runs four screens (`09-why-right` to `-4`). It prints "Balanced: not solved for 3 players" twice. It has a 9-line grey paragraph on its assumptions and two strategy cards inside the rule box. Chess.com's review has one line of explanation and a "best move" arrow. Reward is thin. A right answer gets a green bar and nothing else: no sound or animation, no streak in the flow, no "3 in a row". The only rating feedback is a grey "Spot rating 1145 · Your rating 1216" line. Duolingo's answer sheet pays you off every time. The 6-max reveals use a different format again. `98` shows "Right" with no BB amount, and `83` shows only "BEST Turn mix: Check 44% Bet 56%". So the template is not truly one template.

## B — Ladder / lesson / quiz / concepts reveals (4.6 vs 8.9)
This family has at least five reveal styles:
- the ladder's "NOT THIS ONE" text, with the four options printed twice, once as chips and once as a list (`43`, `47`);
- the lesson's red "NOT THIS TABLE" chip (`52`);
- the quiz's orange "Not quite" box (`86`);
- the concepts' red "NOT QUITE" chip (`92`);
- a grey "CORRECT" chip where everything else uses green (`93`).

None of them marks the player's own wrong pick. The green ring and checkmark sit on the correct answer, and his choice gets only a plain white outline (`43`, `52`, `86`, `92`). Duolingo turns your choice red and the answer green. That two-color contrast is most of what "download to the brain" means. The ladder never gives a BB cost. In the quiz wrong reveal (`86`), the question has scrolled off the screen. The "twin-spot cue" in the misses list often describes the other hand, not the one he missed (`45`, `49`: "your second card pairs the board too" under a Q♥J♣ miss). The summary screens are honest: a percent, a progress bar and "1 day in a row". But `54` lists the K♠K♦ drill as a MISS after `53` showed it RIGHT, and "10 come back tomorrow" doesn't say 10 of what.

## C — Hand replay & orbit review (4.6 vs 8.9)
Chess.com Game Review shows the board, a move list where every move has a grade icon, an evaluation graph and "Best was…". `26-hand-replay.png` is two text cards, Flop and Turn, with no grade chip on either. The summary repeats itself: "The choices that cost you: turn call (about 23.5 BB)… The first mistake was the turn call. Together about 23.5 BB". `27-hand-replay-step` opens a full spot card, which is good. The orbit review (`28`) leads with "MISTAKE −104.1 BB" and a rule, but it never says what he did. "Raising was worth 104.1 more than folding" leaves the reader to infer that he folded. `30` gives J♥5♠ a green BEST chip, while the hands list (`25`, `29`) marks the same hand "not graded". There is no visual table, no street scrubber and no per-hand BB chart.

## D — ClubWPT prompts before a decision (6.4 vs 8.4)
`55-club-drills-item`, `60-today-club-item` and `64-club-warmup-item` are the closest thing in the app to "pick what to look at". The "OUR READ" pill and the three "LOOK AT" chips ("You have no pair (ten high)", "To call you need 35%", "3 players: someone often has it") are well chosen and short. Against Lichess puzzles, the gap is that the street-by-street action log takes the top third. Ten lines of blue-and-white text sit above the board and push the cards and buttons to the bottom. "A guess: play him as the table average" is a full grey line under a read pill that already says "regular 2 in 10". The price is text ("you need 35%"). It could be a small bar showing need against typical equity.

## E — 6-max prompts before a decision (4.0 vs 8.4)
`81-ladder-6max-drill-item`, `97-drills-6max-pre-item` and `99-drills-6max-post-item` put a boxed explainer between the cards and the buttons: "1. Price … 2. Range advantage … 3. Blockers", plus "Worked here: 16.8 / 42.3 = 40 percent". It runs under the fixed action buttons, and the text is visibly overlapped. This is the opposite of picking one thing to look at. GTO Wizard's trainer shows the table, the sizes and nothing else, and Lichess shows the board. The ClubWPT "Look at" chips already solve this and should replace the essay here.

## F — Table coach line, status chip, read-the-table (5.7 vs 7.7)
On the table (`06`, `15`), the green ring around the coach's button and "vs this table Check / Balanced Fold 100%" are fast to read. After acting, the BEST chip (`08`) is clear. The coach panel (`07`, `16`) reuses the spot card, which keeps things consistent. The problems are in the words. `06` says "Check near tie" while the panel says +3.0 BB in a 17 BB pot. `19` shows a red "MISTAKE · NO BB PRICE" chip above "Fold: a weak offsuit king…", so you can't tell whether Fold was his move or the answer. Read-the-table (`20`, `21`) is a real calibration drill and a feature the standard lacks. But the reveal crams "Casual / your pick" into one seat circle, and the slider has no visible thumb before he touches it.

## G — Analysis & stats (4.1 vs 8.6)
The leak card (`24-leaks`) is good coaching. It names the habit, gives the miss rate and the close bar, and offers "Drill it" with real hands. The rest doesn't add up for a beginner:
- The leak costs 919.6 BB/100 on `24`, 1669.6 "per 100 spots" in the same paragraph, 1649.5 on Stats (`32`), 1036.9 per 100 spots on Progress (`39`), and the Report total is 725.8 BB (`35`).
- The same leak is called "You raise flop and turn bets with too little" on Home, Leaks and Analysis (`23`, `24`, `31`). It is "You call flop and turn bets with too little" on Today, the drills and the warm-up (`59`, `57`, `70`).
- Stats says preflop accuracy is "17% of 6", and three rows later "2 right of 6" (`32`).

GTO Wizard's analyzer and Chess.com Insights show one headline number and a chart. Here Stats and Progress are two-column tables of sentences. The Report bars (`35`) are the only real chart. Hands, Analysis › History, Review and the orbit review are four lists of the same hands in slightly different formats. Four greyed-out tabs (Range, Opponents, Board, Odds) sit on every Analysis screen. Rows show a green "+0.0" even when the row says "mistake" (`25`).

## H — Lab, library, seat profile (4.2 vs 8.6)
The library (`36`) is a dropdown and a list of ten "AKs Raise 100%" lines. GTO Wizard's core view is a colored 13×13 grid, and this app already draws one (`18-seat-range`, `98`, `101`). The lab (`37`, `38`) is a developer console: raw range strings, "OOP: Check 65% Bet 35% AllIn 0%", "600 solver iterations", and node-lock forms. It has no grid, no per-hand view and no plain-words summary. The seat profile (`17`) reports VPIP 0% / PFR 0% over 2 hands, and the next screen (`18`) says the same seat "plays about 92% of all starting hands". The model and the observed numbers aren't told apart.

## I — Learning content (5.7 vs 8.6)
The concept card (`89`, `90`) has a good structure for its level: what it is, what you need first, use it at the table, the rule, where it comes from, when it lies. The "One bet, four numbers" grid (`88`) is the best-designed numbers screen in the app: tappable, self-testing and patterned. The worked solved spot (`80`) puts mix, value and "vs best" in one small table. Rung pages (`41`) open with a seven-row definition table, then "twin spots", which is good contrastive teaching. Against Brilliant, everything is static. Nothing is manipulated, and no picture shows, for example, a hand moving through the classes as the board changes. Against Anki, the concept memory bars (`87`, `94`) are the right idea, but before review they show "Not checked" on every row and give no due counts. Locked rungs (`40`, `78`) show long grey lists with no visual sense of a path.

## J — Home & progress (4.6 vs 9.0)
The home (`01`, `23`) is a column of eight equally weighted cards: rating, check-up, tour, stage, play, warm-up, leak, drills, quiz, ladder, concepts, then nine tool buttons. The leak card and "Today's practice" are strong, but nothing visually says "this one now". Duolingo's single path answers that at a glance. "Losing about 12 buy-ins per 100 hands · could be anywhere from 30 down to 7 up" is honest. It is still the first thing a learner reads, and nothing sits next to it to show improvement. Progress (`39`, `76`) has a "Table Rating over time" chart that is one dot on an empty axis, followed by about eight paragraphs of grey text. Lichess shows a rating curve and a puzzle streak. Strava shows a weekly bar. Reward is limited to "1 day in a row" tiles and a green "Exam 1 passed: Beat every button" chip (`75`). That chip appears at 9 of 20, while Progress says one button would have scored as well as he did (`39`).

---

## Five biggest gaps, ranked by learning value
1. **Numbers that contradict each other.** These include "near tie" on a 17.7 BB gap; a header delta sitting over an absolute bar value (+22.2 above +0.0); one leak with five BB prices and two names; "17% of 6" next to "2 right of 6"; and a drill shown right and then listed as a miss. A learner who catches the app disagreeing with itself stops trusting the grade, and the grade is the whole loop. Use one cost per leak, one name and one frame (difference from best) everywhere.
2. **One reveal template, with his wrong pick marked.** Ladder, lessons, quiz, concepts and 6-max should use the ClubWPT spot-card top fold. His pick should be red and the answer green, every time, with "You X → Best Y", the BB cost (or "no BB price" said plainly once) and one line of why.
3. **"Am I getting better?" needs a picture.** A real rating curve, a BB-lost-per-decision trend and one path on Home that marks "you are here, do this next". Today that answer is spread across paragraphs on Progress.
4. **Hand replay as a Chess.com review.** A small table or street scrubber, a grade icon on every decision, the costliest step opened by default, and "You did X" stated in the orbit review.
5. **6-max prompts should pick for him.** Replace the Price / Range / Blockers essay with the ClubWPT "Look at" chips. That also fixes the button overlap.

## Real bugs (each visible in a screenshot)
- **Ghost bet chips over the sheet:** "8.5", "8.5", "29.8" float over text in `14-why-wrong-3.png`, and a faint "29.8" in `14-why-wrong-4.png`.
- **Buttons over text:** the Check / Bet / All-in and Fold / Call / 4-bet buttons sit on top of the explainer text in `81-ladder-6max-drill-item.png`, `97-drills-6max-pre-item.png` and `99-drills-6max-post-item.png`.
- **Sticky Next hides "Show numbers":** partly in `04-placement-reveal-right.png` and `56-club-drills-reveal-right.png`; fully in `57-club-drills-reveal-wrong.png`, `70-warmup-reveal-wrong.png` and `14`-style reveals.
- **Internal file path leaks:** "(data/preflop-6.bin)" in `80-ladder-6max-example.png`.
- **"Near tie" contradicts the numbers:** `09-why-right-2.png` (Check −2.5 vs Bet −5.5); `14-why-wrong-2.png` (Fold 0 vs Raise −17.7); `06-table-coach-line-postflop.png` "Check near tie" vs `07` "+3.0 BB".
- **One leak, two names:** "You raise flop and turn bets with too little" (`23-home-club-2`, `24-leaks`, `31-analysis-leaks`) vs "You call flop and turn bets with too little" (`57`, `59-today-club-card`, `62`, `70`).
- **One leak, several costs:** 919.6 and 1669.6 (`24`), 1649.5 (`32-analysis-stats`), 1036.9 (`39-progress`), with a Report total of 725.8 (`35-report`).
- **Stats disagree:** "Preflop accuracy … 17% of 6" vs "Preflop graded vs this table 2 right of 6" (`32-analysis-stats.png`).
- **Graded state disagrees:** J♥5♠ is "not graded" in `25-hands-list` and `29-analysis-history` but has a BEST chip in `30-analysis-history-hand`.
- **Green rule broken:** a green "+0.0" on a "mistake · no BB price" row (Q♣A♠, `25-hands-list.png`, `29`).
- **Right, then listed as a miss:** K♠K♦ is RIGHT in `53-lesson-reveal-right.png` but listed MISS in `54-lesson-done.png`. Possible exception: the capture answered the same hand twice.
- **Header delta vs bar absolute:** "+22.2 BB vs calling" over "Fold +0.0" (`56`); "−1.8 BB" over "All-in 2 +183.5 BB" (`73`); "−1.3 BB" over "Bet 36.8 +96.5 BB" (`03`).
- **Because contradicts Do:** "BECAUSE Bet small…" then "DO GO ALL-IN" (`73-checkup-reveal-wrong.png`).
- **Wrong pick unmarked:** the player's wrong choice isn't marked, and the options are printed twice (`43`, `47`). Unmarked pick also in `52`, `86` and `92`.
- **Inconsistent "right" styling:** a grey "CORRECT" chip where green is used elsewhere (`93-concepts-q-reveal-right.png`); "Right" with no BB value (`98-drills-6max-pre-reveal-right.png`).
- **Text on a border:** "3 more drills until the checkpoint opens." sits on the rule box's bottom border (`82-ladder-6max-drill-reveal-wrong.png`).
- **Green sliver under the header:** a cut-off green ring shows just under the header in `70`, `73`, `98`, `100`, `101` and `102`.
- **Promised bar is missing:** "The bar is 6 of 8" with no bar drawn, and the retry sentence printed twice (`49-ladder-club-checkpoint-result.png`).
- **Unclear status chip:** "MISTAKE · NO BB PRICE" with no stated move, and the title breaks "MP · / K9o" (`19-table-status-preflop.png`).
- **Seat numbers disagree:** VPIP 0% (`17-seat-profile`) vs "plays about 92% of all starting hands" (`18-seat-range`).
- **Missing row numbers:** leak cards have an empty left column (`39-progress-2.png`); "·" is used as a row number (`31-analysis-leaks.png`).
- **Crammed seat label:** "Casual / your pick" is squeezed into one seat circle (`21-read-table-reveal.png`).
- **Solver internals in the UI:** "AllIn 0%" and "600 solver iterations" (`37-lab`, `38-lab-solved`).
