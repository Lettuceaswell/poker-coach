# Mockup round 2026-12-19: PLAYTEST 2026-12-18 notes 1, 2, 3 (waits for Levi's pick)

ROADMAP Phase F (Face). Moves the v13-face persona read (one-glance legibility on Home and the Why/review sheets). Nothing in the app changed. js/, css/ and PLAYTEST.md are untouched.

- **Compare images:** `compare-chase.png`, `compare-bars.png`, `compare-road.png` (this folder).
- **Each phone alone:** `phones/<note>-<option>.png` at 430x932, deviceScaleFactor 2. One desktop shot (1366x768) per note, of my pick: `phones/chase-C1-home-desktop.png`, `phones/bars-A-desktop.png`, `phones/road-R3-desktop.png`.
- **What he saw (reproduced in the real app):** `phones/now-*.png`, from `repro/home.mjs` and `repro/bars.mjs`.
- **How it's built:** `chase.html`, `bars.html` and `road.html` load with `<base href="../../">`. They draw from the app's own `js/road.js` and faces, plus `app-style.css`, a snapshot of `css/style.css` at v149. Run `node research/mockups-2026-12-19/shoot.mjs` to redraw every shot.
- **Scores:** each option got three cold reads, scored out of 10 (the median is the score):
  - **R-new:** a brand-new low-IQ player looking for 2 seconds.
  - **R-design:** a critic checking it against DESIGN.md and the colour rule.
  - **R-Levi:** Levi's literal question for that note.

  I did all three reads myself, one after another. No subagents. Each read asks one thing: does a new player know what it means in one glance?

## What reproducing it showed (before any design)
1. **Note 1: he almost certainly tapped the Home button.**
   - At his state (rating 1420, weekly test 2 not passed), Carl (1503) is above the 1450 loose-table mark.
   - That makes Carl a locked silhouette in the arena, and a disabled "???" row in the regulars list.
   - Carl's own card, with its "Chase Carl" button, can't be opened. The only Chase button he could reach is Home's "CHASE CARL · about 6 min" (`phones/now-home-1420.png`).
   - The same screen also shows Carl's **face** on the gold button while the arena shows Carl as a **locked silhouette**.
   - It gives two different targets: "83 to pass Carl" on the road and "30 to go" to 1450 in the arena.
2. **Note 2: the bars he described are the verdict's You / Best loss bars.**
   - They come from `js/reason.js` `vsBarsHTML`, "swing 7".
   - Fill = BB **lost**, so the best move is an empty bar with a dot. The axis reads "0 lost … 20+ BB lost ▸", word for word his "out to a loss of about 20 BB" (`phones/now-why-vsbars-1.png`).
   - They sit on the Why sheet and on every hand-review step.
   - The same review step then shows "Every size, scored" (`size-lesson.js` `.sl-bar`), where fuller = **better** (`phones/now-review-vsbars-0.png`).
   - The Why sheet's "More" list (`br-view.js` `evBar`) is also fuller = better, but its scale starts at the lowest move, not zero, and a range band runs behind it (`phones/now-why-evbars-1.png`).
   - The Report's leak bars (`rp-bar`) are fuller = more lost.
   - **So one screen mixes the two directions.** That mix is the root cause, not any one bar.
3. **Side finding (a content bug, not part of this round):** a preflop Mistake can draw both You/Best bars empty, with no BB at all (`phones/now-why-vsbars-0.png`: AQs in the BB, call vs re-raise). The verdict says Mistake, but the picture says nothing was lost.
4. **Note 3:**
   - The road draws no one ahead (Carl is hidden above the 1450 mark).
   - It draws only the two nearest passed rivals (`slice(0, 2)`), so Bea, the maniac he sits with, is cut (`phones/now-home-1420.png`).

## Note 1: what the Chase button says

The tap starts today's practice: about 12 new spots on his top leak, about 6 minutes. New spots he gets right raise his rating toward Carl.

Each option shows both buttons: Home's step button and Carl's card.

| Option | Home button: title / subline | Carl's card button | R-new | R-design | R-Levi | Score |
|---|---|---|---|---|---|---|
| Now | CHASE CARL / about 6 min | CHASE CARL (no subline) | 2 | 3 | 3 | **3** |
| **C1. The drill is the title** | PRACTICE 12 SPOTS / Call less with weak hands · 6 min / Right answers chase Carl down | PRACTICE 12 SPOTS / 6 min · right answers close the 83 | 8 | 8 | 8 | **8** |
| C2. Chase, explained | CHASE CARL / Practice 12 spots · 6 min. Each right one closes the 83. | same | 7 | 7 | 8 | **7** |
| C3. Today's drills | (kicker: Call less with weak hands) START TODAY'S DRILLS / 12 spots · 6 min · to catch Carl (83 to go) | START TODAY'S DRILLS / …that's how you catch Carl | 7 | 6 | 7 | **7** |
| C4. The gap on the button | CLOSE THE GAP / Practice 12 spots · 6 min, plus a You→Carl mini bar and "83" on Carl's face | same | 5 | 6 | 6 | **6** |
| C5. Carl talks, button acts | Bubble above: "Catch me: 83 to go"; button: PRACTICE · 6 MIN / 12 spots: call less with weak hands | PRACTICE · 6 MIN / right answers move you toward Carl | 7 | 6 | 6 | **6** |

What the reads said:
- **C1.** The title is the thing he'll do. Carl's face still explains the chase, and "right answers chase Carl down" says what chasing means. It loses some of Chase's game flavour, and the button holds three lines.
- **C2.** This is closest to Levi's own example ("Chase Carl: do today's drills"), but the big word still doesn't say what happens.
- **C3.** The kicker, the two-line title and the subline crowd the button.
- **C4.** "Close the gap" needs the bar read first.
- **C5.** The bubble floats away from the button, and the card can't have it.

**My pick: C1.** In one glance, the biggest word on the button is the action he's signing up for, and the subline tells him why that's chasing. It follows the app's own rule that the gold button is "the next step". It also stays true when Carl is locked, because nothing promises a Carl screen.

**Question for Levi:** Should the big word on the gold button be the thing you'll do ("PRACTICE 12 SPOTS", with "right answers chase Carl down" under it), or should "CHASE CARL" stay big with the drill spelled out underneath (C2)?

## Note 2: the move bars

All options use the same river spot: ten high, he checked, and the coach's pick was Bet 20. Checking cost him 10.7 BB.

Each phone has two parts:
- **Top:** the mistake, with the You/Best line and every move here.
- **Bottom:** the same screen when he plays it right. Only green.

| Option | One line | R-new | R-design | R-Levi | Score |
|---|---|---|---|---|---|
| Now | Loss bars where the best move is an empty bar, then sizes below where fuller = better. Two directions on one screen. | 2 | 3 | 3 | **3** |
| **A. Levi's seed A: best = full bar** | The best move is a full green bar. Every other move is shorter by what it gives up, on one fixed 20 BB scale. The missing piece is outlined and labelled "−10.7"; it's red only on his own miss, grey on moves he didn't make. | 9 | 8 | 8 | **8** |
| B. Levi's seed B: your move in the middle | His move is the centre line. Every other move is a dot left (worse) or right (better) by its BB. The best is the green dot furthest right. | 5 | 6 | 7 | **6** |
| C. Cost ladder (mine) | Moves stacked best-first. The top rung ★ "gives up nothing", and every lower rung shows its BB lost as a row of chips. His miss is red chips. | 7 | 7 | 7 | **7** |
| D. Chess.com words, no bars (mine) | No bars: every move gets a grade word and icon (★ Best, ? Mistake, ?? Big mistake) and its BB. | 7 | 6 | 5 | **6** |

What the reads said:
- **A.** "Fuller = better" is what every game health bar and progress bar has already taught his brain, so it needs no legend. The cost is still there, as the visible missing chunk with its number. It runs the same way as the sizes list, so the review step stops contradicting itself.
  - Risk: on the fixed 20 BB scale, a 0.5 BB miss looks almost full. That's fine, because the verdict word and the number carry small misses.
- **B.** It answers "what would have been better" well. But the brain has to learn "centre = me" first, and a right move puts every dot on the left, which can look like a loss at first glance.
- **C.** Top = best and chips = lost both read with no help. Counting chips is slower than reading a bar length, and there's no picture of "how close was I".
- **D.** It's the clearest for words, but there's no picture to weigh misses against each other. A grey "Mistake" on a move he didn't make reads as an accusation.

**My pick: A.** It's Levi's own seed, and it was the strongest on the one-glance test. I'd apply it everywhere a bar compares moves: the You/Best line, the Why sheet's "More" list, "Every size, scored" and the review steps. Then the whole app uses one direction: more bar = better move.

The colour rule holds:
- green on the best move;
- red only on the missing piece of *his* move when it's a mistake;
- a right move shows only green, with other moves in grey.

**Question for Levi:** With the best move as the full green bar and every other move shorter by the BB it gives up, the missing piece labelled like "−10.7" (option A), do you know which move was best, which was yours and what yours cost, without reading anything else? If yes, it goes on every bar that compares moves.

## Note 3: every rival on the road

In every option:
- all five rivals and Levi are on the road;
- rivals ahead are greyed (the way a folded seat greys at the table), with a lock and their "N to go";
- the next one is lit gold;
- passed rivals are in colour with a check.

The gold button is left as shipped, so only the road changes.

| Option | One line | R-new | R-design | R-Levi | Score |
|---|---|---|---|---|---|
| Now | No one ahead, two passed, Bea cut | 2 | 3 | 3 | **3** |
| R1. Trophy Road | One vertical road on a true rating scale. The gates (1450 The loose table, 1575 Crushing it) are banners on the road. Rivals sit on alternating sides, and the road is gold up to him. | 7 | 7 | 7 | **7** |
| R2. The path | One winding path with a stop per rival and per gate, in order. He is the big node; above is grey, below is gold and checked. Carl carries the "Catch me: 83" bubble. | 8 | 7 | 7 | **7** |
| **R3. The standings** | Keeps the arena card (now with greyed faces, not silhouettes). The road becomes a ranked list of all six with ratings and gaps, with gold dashed promotion lines at 1450 and 1575. His row is gold. | 8 | 8 | 9 | **8** |
| R4. The table is the road | The arena becomes his table: every rival in a seat with their gap, plus a number line below with true distances and the two marks. | 6 | 5 | 6 | **6** |

What the reads said:
- **R3.** "Who's above me, by how much, and who have I passed" is answered with numbers in one look. It's the format players already know from Duolingo leagues.
  - It's less of a "road" and more of a list.
  - At 1366x768 the gold button falls below the fold (`phones/road-R3-desktop.png`), so desktop needs the rows tighter.
- **R2.** It's the most game-like and "intentional", but the order has to be traced along the curve, and the gaps sit in small pills.
- **R1.** The true scale is honest but leaves big empty stretches, and the gates sit to one side.
- **R4.** It ties the road to the table, which is his complaint. But seat positions don't mean rank, so the number line has to do the work, and it's busy.

**My pick: R3,** on the one-glance test. **If Levi wants the road to stay a road, R2 is the runner-up,** and it could take R3's numbers and promotion line.

**Questions for Levi:**
1. Which feels like *your* climb: a ranked list with everyone's number and gap (R3), or a winding path with one stop per player (R2)?
2. Should players ahead show their real faces greyed out, as at the table, instead of today's locked silhouettes? DESIGN.md §3 says a locked rival is a silhouette and never a face, so this would change that rule.

## Stolen from (and what we took)

All of this is from memory of the products, mechanism only, no art or logos:

- **Clash Royale Trophy Road (R1):**
  - the rating is a vertical road;
  - arenas are gates across it at fixed trophy counts;
  - the road fills behind you;
  - what's next is visible but not yet yours.
- **Duolingo's 2022 path (R2, C5):**
  - one winding path, one node per stop;
  - done nodes in colour, locked ones grey;
  - the current step marked with a speech bubble (their START bubble);
  - the path colour fills behind you.
- **Duolingo leagues / Chess.com leaderboards (R3):**
  - a ranked list with your row highlighted;
  - a promotion line you can see across the table;
  - the gap to the person above you as the motivating number.
- **Lichess (R4):** the rating as a number line (its rating distribution chart), so true distances show.
- **Chess.com Game Review (note 2 D):** every move named with a word and an icon (Best ★, Mistake ?, Blunder ??).
- **Game health bars / progress bars (note 2 A):** fuller = better is learned everywhere, so it needs no legend. Levi's seed A rests on this.
- **The table itself (R4, and greyed faces ahead in every option):** a folded seat greys out but keeps its face. Levi asked for rivals ahead to look "greyed out the way they are at the table".
