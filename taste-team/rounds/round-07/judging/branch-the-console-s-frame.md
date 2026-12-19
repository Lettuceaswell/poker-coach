# Branch: The console's frame

# next

## I-623 · The console's frame · reached independently by 2 people
**Colour-Linked Panels** (next)
Pitch: Every panel on the desktop console belongs to a colour group, and tapping a spot family, a regular or a leak in one panel instantly re-aims every panel in that colour.
The moment: He is at the console Sunday morning and clicks "Cal" in the roster panel. The leak list drops to what he lost against Cal, the hand strip shows only his hands against Cal, and the rating chart pins the dots where Cal beat him. One click, five panels move together, and he feels like a trader who just switched tickers. A second colour group stays on "river" so he can compare two things side by side.
Grows from: js/roster.js (40 regulars), js/ledger.js (per-decision cost), js/shape.js (leak types) and the Hands list, all of which exist and are shown nowhere together on the desktop. (ROADMAP F: the number of questions he can answer in one glance without leaving the console)
Borrowed from: Bloomberg Terminal colour-coded panel groups (red/green/yellow/blue): changing the security in one panel changes every panel in that group.
First slice: Two panels (Leaks and Hands), one colour group, click a leak type and the Hands panel filters to it with a count and the BB total in its header.

## I-681 · The console's frame
**Purple Is Rare** (next)
Pitch: One colour rule covers the whole console: at most one purple on the screen (an all-time personal best), at most three "improved" marks, one red for the single costliest leak, and everything else quiet navy, so his eye goes to what he earned before he reads a word.
The moment: Thursday after work Levi sits at the 1920 console. Out of 30 numbers, 29 are calm navy-white. One cell glows purple: "River calls vs stations: 0.9 BB per 100, your best ever." His eye lands there before he's found the Table Rating. Red appears once on the whole wall, on "Big bets with one pair −6.1 BB/100", so tonight's job is already decided. A purple screen happens maybe twice a month, so it feels like a fastest lap.
Grows from: the CLAUDE.md colour rule (green = the coach's pick, grade chips and +BB results, which stay as they are), the leaks priced in BB (js/club-post-leaks.js) and the per-decision ledger (js/ledger.js), which give the "your best ever" comparisons. Purple and red are counted across every tile on screen, so no tile can add its own (ROADMAP F: glance-to-first-fixation on an earned result, and highlight count per screen held at ≤5)
Borrowed from: the F1 pit-wall timing screen. Purple means overall best only, green a personal improvement, and almost everything else stays plain white, which is why purple carries so much.
First slice: a highlight counter run by every console tile. The single "best ever" comparison (lowest BB per 100 for any leak type over its trailing 200 decisions) gets the one purple, and a test fails if any screen shows more than 1 purple or more than 1 red.

## I-682 · The console's frame
**Box Box: Table Slides In** (next)
Pitch: Launching the in-app table doesn't leave the console: the console folds into a 260px pit-wall strip on the left, the table takes the rest of the screen, and when he ends the session the strip's numbers fly back into their home tiles.
The moment: At 1920 he presses P. The console slides left and narrows to a 260px column with four readouts: tonight's one target leak ("Big bets with one pair: 0 of 3 right tonight, cost 4.2 BB"), hands, net BB, and rating change. The table plus its docked coach fill the other 1660px, the same layout that already works. At 1366 the strip turns into a 44px bar across the top. When he presses Esc, the four numbers fly to their tiles on the console and that tile's "after" line lights up, so the walk from the table back to his books is one animation. The target-leak readout answers one question: is tonight's drilling sticking at the table, or should he stop playing and run five drill spots on it?
Grows from: the docked coach beside the table (BACKTRACK "What survives"), the THIS SESSION box (Hands / Net / Accuracy / Assisted) in today's left rail, rebindable keys in js/keys.js. This is only the practice table in the app, never ClubWPT. (ROADMAP F: screens he passes through between the console and his first graded decision, and back, 0 page loads)
Borrowed from: the Football Manager match-day screen. The pitch is the mode, the widgets you chose stay around its edge, and at full time the same screen turns into the match report without a page change.
First slice: one CSS state on the console root (console / table) with the 260px strip holding only the four readouts, plus the fly-home animation for the net BB number on Esc.

# stretch

## I-594 · The console's frame
**Hand Replay With Grade Overlay** (stretch)
Pitch: Play back any hand street by street with each decision graded on the screen as it happens.
The moment: You step through the hand and each action lands with its grade and BB cost in a small badge.
Grows from: the desktop home screen (ROADMAP F: desktop legibility)
Borrowed from: own
First slice: A step-through view of one saved hand with a grade badge on each action.

## I-644 · The console's frame
**Front Of House, Back Kitchen** (stretch)
Pitch: The console is split by a curtain: the front of house (vs this table: the money, the regulars, the BB/100) takes the wide side, and the back kitchen (Balanced: the craft, the Balanced rating, the Lab) is a narrower room behind it, and no tile ever spans both.
The moment: At 1920, two-thirds of the screen is the shop floor: winnings band, rivals, leaks in BB. Behind a thin navy curtain on the right sits the kitchen, quiet, with the Balanced rating and its ± band. At 1366 the curtain becomes two tabs. The day Levi passes into Stage 4, the curtain slides left and the kitchen gets as wide as the floor. Three years on, players say the split is why they never once confused "beating Cal" with "playing perfectly".
Grows from: the never-mix rule and the two ratings in js/rating.js (Table Rating, plus a Balanced Rating with no rated set yet), Stage 4's exam "Balanced rating ≥ Stage-4 bar" (ROADMAP F: tiles mixing Balanced and vs-this-table numbers, held at 0)
Borrowed from: Sushi apprenticeship: the counter facing the guests versus the back kitchen where the apprentice cooks rice for years before he's let out front
First slice: A console frame with two fixed regions and a divider. Every existing tile is assigned to exactly one side, with a test that fails if a tile reads from both tracks.

## I-665 · The console's frame
**Two Mastheads** (stretch)
Pitch: The Morning Edition prints two front pages split by the curtain, The Floor (vs this table) and The Kitchen (Balanced), each with its own headline, and no headline may ever quote the other paper.
The moment: Saturday at 7 the Floor reads "RIVER LEAK DOWN TO 29 BB" and, behind the curtain, the Kitchen reads quietly "Balanced: no change this week." He gets that pang of a man with two businesses, one booming and one he's been neglecting, and he books a Lab session. The day the Kitchen's headline is bigger than the Floor's, it lands like a promotion.
Grows from: the never-mix rule and the two ratings in js/rating.js, the Morning Edition headline rule over ledger changes, the front-of-house / back-kitchen frame; each paper reads only its own track and a test fails if one does not (ROADMAP F: tiles mixing Balanced and vs-this-table numbers, held at 0)
Borrowed from: I-644 + I-612 (CROSS)
First slice: Two headline strips on desktop Home, left from the vs-this-table ledger and right from Balanced grades, each picking its biggest change by one fixed rule, with "no change" printed honestly.

## I-683 · The console's frame
**Grid, Flag, Debrief** (stretch)
Pitch: The console keeps one fixed 12-cell grid but has three phases, "before a session" (the Grid), "just after" (the Flag) and "the morning after" (the Debrief), and each phase moves a different tile into the 2x2 hero slot top-centre, while every tile keeps its own home cell.
The moment: At 1920 the grid is 4 columns × 3 rows of 440×300 tiles, and the 2x2 hero slot is top-centre at 900×620. Before he plays (the Grid), the hero is the target leak plus the warm-up button. Rivals and the rating stay in their cells, at small size. Within an hour of his last graded decision (the Flag), the hero is the session tape for tonight, with the night's best decision pinned on it and the rating move "+18 → 1258". The next time he opens it after 5 a.m. (the Debrief), the hero is what the overnight solves changed: "Your PC solved 6 new flops; 2 of your old answers got re-priced." A thin phase badge sits in the corner like a race-control message: GRID / FLAG / DEBRIEF. At 1440 the grid drops to 3 columns and the third-row tiles become chips. At 1366 it's 3×2 plus the hero, and nothing else. Whichever tile is in the hero slot answers the question of that moment. Nothing on it is general.
Grows from: the after-session moment on Home (v114), Warm-up (pre-session), tools/solve9 morning arrivals, the per-decision ledger timestamps that tell the console which phase it's in. Tiles placed: Session Tape, Assistant's Pre-Session Report, The Sector Board from other cards (ROADMAP F: questions answered by the hero tile per phase, one each, and clicks to the phase's one action, ≤1)
Borrowed from: F1 race weekend's fixed phases (grid, chequered flag, parc fermé debrief) and FM's match-day screen changing from pre-match team talk to match to match report on the same frame.
First slice: phase detection from the ledger's last-decision time plus the clock, and only the hero slot swapping between three existing tiles. The other cells stay static.

## I-684 · The console's frame
**Drawers, Never Pages** (stretch)
Pitch: Nothing on the console ever navigates away. Clicking a tile pulls a full-height drawer in from the right over 60% of the screen, topped with one plain verdict sentence, and the tiles stay visible and dimmed on the left, so he never loses his place in his operation.
The moment: He clicks the leaks tile. A 1150px drawer slides in at 1920 (full width minus a 300px peek at 1366). Its first line, in big type, reads like an assistant: "You pay most when you bet big with one pair into 3+ players. It cost 6.1 BB per 100 decisions this week, down from 7.4." Below that sit what used to be the Analysis tabs, Hands, Progress and Report for that leak, as stacked sections. To his left, the console is dimmed but alive, and the leak tile he clicked has a bright edge pointing into the drawer. Esc closes it. He never sees "the Analysis screen" again, only his operation and a drawer on it.
Grows from: the 8 left-rail tools (Analysis with its 8 tabs, Hands, Progress, Review, Report, Library, Lab, Export) that today each replace the centre column, and AUDIT #24 (63 modules, 8 tabs). Each drawer's verdict line is built from ledger numbers, never written freehand. (ROADMAP F: page navigations from the console, held at 0, and the verdict line legible at the bottom of the stages)
Borrowed from: the Football Manager Data Hub. Each section opens with the analyst's one-line summary card above the charts, and you drill from a summary into detail inside the hub.
First slice: one drawer, Leaks, built from today's "Why you're losing" content plus the Hands list filtered to that leak, with the verdict sentence on top.

# leap

## I-598 · The console's frame
**Command Palette and Hotkeys** (leap)
Pitch: A keyboard command palette that jumps to any screen, drill, or opponent, so the console feels fast and expert.
The moment: You press a key, type three letters, and land on the exact drill you wanted without touching the mouse.
Grows from: the desktop home screen (ROADMAP F: desktop legibility)
Borrowed from: own
First slice: A single keypress that opens a search box listing the main screens and drills by name.

## I-685 · The console's frame
**The Production Line** (leap)
Pitch: The whole console becomes his poker operation drawn as a factory line running left to right: decisions in, leaks found and priced, leaks worked in drills, leaks closed, rating out. Each belt shows what it made and what it used this week, and the slow belt lights up as today's job.
The moment: At 1920 the screen holds five stations, each 340px wide, joined by belts: GRADED (412 decisions this week) → FOUND (3 leaks priced, 11.8 BB/100) → WORKED (38 drill spots on them) → CLOSED (1 leak, "0.9 BB/100 back") → RATING (1258 ±60, stage 2). Each belt carries two thin lines, made and used, Factorio-style. This week the FOUND → WORKED belt is backed up: 3 leaks found, only 38 spots drilled. That belt pulses amber, and the one big button under it says "Work the pile: 12 spots on Big bets with one pair." A fifth input feeds in from above: the overnight solves ("6 flops solved, 31 more spots can now be graded"). He looks at it like a man running a shop, sees where his own process stalls, and clears it. At 1366 the line wraps to two rows, and the stalled belt always stays on screen.
Grows from: the ledger (graded decisions), js/club-post-leaks.js and js/shape.js (leaks found and priced), drills and Ladder rungs (worked), the leak-closed moment (closed), js/rating.js (output), and tools/solve9 plus the trust gate (the input that adds gradable spots). Every number already exists, and only their arrangement as flows is new. (ROADMAP C: days a found leak sits undrilled, and leaks closed per week)
Borrowed from: Factorio's production statistics window. Each item has produced and consumed lines over switchable time windows, and the bottleneck is wherever consumption falls behind production.
First slice: three stations (GRADED → FOUND → WORKED) with this week's counts and one amber belt where drilled spots per found leak fall below a fixed bar. Its button starts that drill.

## I-686 · The console's frame
**The Director's Slots** (leap)
Pitch: The console stops being a fixed wall of tiles and becomes a broadcast of his operation: four graphic slots that never move (a tower down the left edge, a battle box top-right, a lower third, and one centre feature), and each slot fills only when his own numbers give it something worth showing.
The moment: At 1920 the tower is a 300px column down the left, ranking his five rivals and him by rating. Across the bottom runs a 120px lower third, and the top-right is a 420×220 battle box. The centre is the world feed: his Table Road and the one big button. Most days only the tower and the feed are on, and the screen is calm. On the day Carl's 1503 comes within 25 points of his rating, the battle box slides in: his face against Carl's, "25 points. Carl folds too much to river bets: 8 spots today could pass him." On the morning a leak closes, the lower third rolls "LEAK CLOSED: river calls vs stations, +2.3 BB per 100 back" and then clears. The slots never move, so the layout stays the same place every time. Only what's showing changes, and every graphic was set off by a decision he made better.
Grows from: the five rivals with faces on Table Road (js/road.js: Bea 921, Cal 1235, Sam 1347, Carl 1503, Kim 1683), rival cards, the leak-closed moment, rating moments ("+18 → 1258"), and Home's "same place every time" rule (ROADMAP F.2). Tiles from other cards (The Interval Column, Giant Kills, Dividends) become slot graphics, not permanent tiles. (ROADMAP F: on-screen items on a normal day, held at ≤6, with every graphic tied to a ledger event)
Borrowed from: the FOM F1 broadcast graphics package. Fixed slots (timing tower, battle graphic when the gap drops under a second, lower-third banners), filled by event triggers so the clean feed stays the default.
First slice: the tower plus one triggered slot, the battle box, set off when a rival's rating is within the rating ± band of his, with a plain line on what beats that rival.
