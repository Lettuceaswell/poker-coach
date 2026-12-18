# Branch: While he slept

# next

## I-242 · While he slept
**The Shipping Bin Count** (next)
Pitch: Every right decision he made in last night's practice goes into a bin, and the next morning the bin is counted out loud by kind of decision, each priced in BB against his next-best option, before one total lands.
The moment: He opens the app with coffee. The screen reads "Shipped last night" and ticks up one row at a time: "Good folds ×9 · +31.4 BB", "Value bets ×3 · +6.2 BB", "Calls that were right ×4 · +5.0 BB", then a fourth row slides in late, "Arrived overnight ×2 · +3.8 BB", the decisions the solver only graded while he slept. The total stops at +46.4 BB and he can see that most of his night's value came from folding.
Grows from: the reveal's "+8.3 BB vs calling" figure (EV gap to the next-best action) already stored per decision in the ledger, grouped by action, plus the approved late grades from Mail From the Solver dropping into the same bin; the number is already computed, only the counting is moved to the morning (ROADMAP F: next-morning return rate; C: share of BB earned by folds in loose multiway pots)
Borrowed from: Stardew Valley, the overnight shipping screen that pays nothing at drop-off and counts the bin by category (Farming, Foraging, Fishing, Mining, Other) before the total
First slice: A morning card with three rows (folds, bets, calls) and a total, built from yesterday's ledger, counted up with the existing earned-beat sound.

## I-293 · While he slept
**What You Took to the Table** (next)
Pitch: The morning after, the warm-up he played before last night's session is graded again with the overnight solves, and the app tells him which leak he carried to the table and which he left behind.
The moment: Levi opens the app, taps "Lost", and the first card says "Last night's warm-up, re-read overnight: 4 of 5 clean. You took one thing to the table: calling turn bets with no pair (−2.6 BB)." The one spot is ready to answer again right there. The good mornings say "You went in clean", and he can only get that by playing the warm-up right.
Grows from: Warm-up (pre-session, fills in the table he's about to play) plus overnight-solve arrivals, which upgrade any warm-up spot that was behind the trust gate (ROADMAP C: warm-up misses answered right the next morning)
Borrowed from: own
First slice: Store the warm-up's spot IDs with a timestamp. The next morning show its grades, including any that became trusted overnight, and offer one replay of the costliest miss.

## I-305 · While he slept
**The Fog Forecast** (next)
Pitch: When a night's practice ends with decisions still waiting on the overnight solve, the coach writes down how many of them it expects to hold up, and the morning shows how many actually did, against that forecast.
The moment: At 11:40 pm the set-end card reads "5 calls made in fog. The coach expects 2.1 to hold." At 7 am, after a real ClubWPT night that went badly, Levi opens the app and the five arrive one by one from Mail From the Solver: held, held, missed, held, held. The line counts up to "4 held, +1.9 over the forecast", and the river call the forecast gave him 30% on gets a gold tick, because he read a spot the coach didn't think he could.
Grows from: js/rating.js expect(p, spot) summed over the decisions sitting in the approved Mail From the Solver "awaiting" tray (I-058), written to the set-end card at the moment the tray fills; the morning count is the late grades he would get anyway, set against a forecast fixed the night before. Grades and the rating are untouched; the reward is held minus expected, so a night of easy fog earns nothing and a hard read that holds earns gold. (ROADMAP B: share of rated decisions graded against a deep answer, shown against the expected share)
Borrowed from: I-249 + I-248
First slice: one line on the set-end card when the awaiting tray is non-empty (sum of expect() over its spots, one decimal), and one line on the first morning open after the tray empties (held minus that stored sum), with the gold tick on held spots under 40%.

## I-309 · While he slept
**The Slept-On Tick** (next)
Pitch: This week's version of a rating that the solver sleeps on: no record is held back, but the first morning open says how many of last night's rated decisions sat on spots the PC re-solved deeper overnight, and whether those deeper answers still agree with the grades he got.
The moment: Levi opens the app at 7 am feeling bad about a real ClubWPT night the app never saw. The rating chip reads 1093 with a small tick and "slept on: 11 of 14 decisions re-checked, 10 still agree." The one that didn't agree is already the first spot in Today: "Your turn check here was graded fine. Deeper, it's a bet." He plays it, and the tick goes solid.
Grows from: I-248's soul (the number he wakes to has been checked by the solver while he slept), shrunk to what tools/solve9 already produces each night: the overnight flop library and pool solves are matched to last night's ledger entries by spot, and agreement is counted. Grades and rating are not rewritten (face only; any real re-grade stays with the approved Mail From the Solver). The reward is the solid tick, which only comes from playing the dissenting spot right. (ROADMAP A: share of rated decisions graded against a deep answer)
Borrowed from: I-248
First slice: a morning script that joins the night's ledger rows to that night's solve9 outputs by spot key, counts re-checked and agreeing, and writes one line under the rating chip; disagreements go into Today's first slot.

# stretch

## I-244 · While he slept
**The Night Level-Up Pick** (stretch)
Pitch: When one of his spot types crosses into a new stage during the day, nothing dings; the next morning opens on that news and asks him to pick which of two harder next layers opens first, each priced in what it costs him now.
The moment: Yesterday his "one pair, small bet, 3 players" rating went past 1450 in the middle of a set and he never noticed. This morning, before Home, the screen says "One pair vs small bets: Stage 2" and shows two cards: "Raise it when the callers are sticky · costs you 9 BB per 100" and "Fold it to a raise behind · costs you 22 BB per 100". He takes the 22, and that layer is his rung for the week.
Grows from: the approved rating per spot type (I-029) and the Ladder's rung list with "Wins +x BB per 100" lines; the crossing is already computed, it just waits for the morning screen, and the choice only orders which rung opens first (ROADMAP C: time from a spot type's stage-up to the next layer started)
Borrowed from: Stardew Valley, skill level-ups shown on the night screen rather than when earned, and the forced profession pick at levels 5 and 10 before the morning can begin
First slice: Store spot-type stage crossings with a "shown" flag; the first open of the next day shows one crossing and two rung cards with their BB per 100 from the leak prices; the pick sets the Ladder's next open rung.

## I-245 · While he slept
**Reads That Survive The Night** (stretch)
Pitch: The seat reads he locked in at the practice table last night are checked overnight against what those bots really are, priced in BB, and only the right ones stay pinned to those regulars when they sit down again in the morning.
The moment: Last night he used "Read the table" to call Sam a calling station and Cal a maniac. This morning the table is full again, same regulars, but over Sam's chair is a crossed-out tag: "You read station. He's a casual: that read cost you 3.2 BB on two river calls." Over Cal, his own "station" read is still pinned, now gold, "kept: +4.0 BB".
Grows from: the "Read the table" popup with "Lock in my read", the 40-name roster with per-player history (js/roster.js, pc-roster-v1) and each bot's true type from the ClubWPT profile cards; the PC prices each read overnight as the BB difference between his best response to his read and to the true type, a vs-this-table number only (ROADMAP C: read accuracy on the regulars, and BB per 100 his reads cost)
Borrowed from: Elden Ring, resting at a Site of Grace respawns every enemy but keeps your map markers and what you have learned of the world
First slice: Keep the locked reads per roster name; next open, compare each to that bot's true type and show right/wrong tags on the seats with the hands where the read mattered; right tags stay on the seat.

## I-246 · While he slept
**The Card Room Bundles** (stretch)
Pitch: A run-down card room on Home has rooms that each need a bundle of five specific right decisions, and when the last one goes in at night, the room is restored overnight and the morning opens on it.
The moment: The rail room needs "five folds of one decent pair to a raise in a 4-way pot"; he put in the fifth at 11:40 pm. At 7 am the app opens on a short scene: the dusty rail room lights up, a new felt is on the table, and Cal now sits in it with a card, "This room teaches raises from the sticky callers."
Grows from: the Table Road's arenas-as-stages and the Ladder's rung skills, with each bundle slot being a ledger decision of a named kind graded right at the loose table; nothing is restored for playing, only for the right decision in that slot (ROADMAP C: rungs passed per week; F: next-morning return rate)
Borrowed from: Stardew Valley, Community Center bundles filled item by item and the room restored overnight by Junimos, shown as a morning cutscene
First slice: One room, one bundle of five decision kinds from the top leak, a greyed room picture on Home that turns full color on the next morning's first open.

## I-253 · While he slept · reached independently by 2 people
**Tell The Night Shift** (stretch)
Pitch: The pot type he taps as last night's hurt becomes the next solve night's plan, so the PC spends tonight on the spots that cost him at the real table and they arrive as tomorrow's set.
The moment: Tuesday morning he taps "Lost · my top pair lost a big pot with three players in." On Wednesday morning Home reads "Solved overnight: 140 three-way flops where top pair met three callers." The first one is dealt, he checks where Tuesday-him would have bet, and the reveal prices the check at +3.1 BB.
Grows from: tools/solve9/plan.json (the runners solve whatever lines and flops it lists, write-once) and morning.sh (accept, test, ship at 06:00). The tap picks the plan's lines by mapping the pot picture to leak types and then to lines8.js lines. Arrival builds on the approved Mail From the Solver. The reward is right answers on the new spots, never the solve count. (ROADMAP D: library coverage of the spots he actually loses in)
Borrowed from: own
First slice: the morning tap writes one family name to a file the PC's nightly plan.js reads to reorder its weighted-random job list. Nothing else changes in the runners.

## I-268 · While he slept
**Who Stopped By** (stretch)
Pitch: Each leak he closed brings back one of the 40 returning regulars to the lobby overnight, and the morning shows who visited and which of his old habits they used to eat.
The moment: Levi opens Home after a bad night and, beside the road, a small card says: "Dot stopped by. She is a station. You used to pay her off on rivers 16 times in 28. This week you folded 11 of 14." A paw-print-sized new face sits on the card. He taps it and the warm-up opens preset to a table with Dot in seat 3. He did nothing but fix a habit and a person showed up for it.
Grows from: Roster of 40 regulars with types and per-player history (js/roster.js), leak-closed moment, Warm-up table chooser (ROADMAP C: leaks fixed count)
Borrowed from: Neko Atsume: visitors come because of what you put out, and the joy is seeing who came while you were away | Clash Royale rival cards for the face and one-line tip
First slice: When a leak closes, pick the roster regular whose type best matches that leak, show one visit card at next open with a Warm-up preset; visits only come from closed leaks, never from showing up.

## I-270 · While he slept
**Ripe Overnight** (stretch)
Pitch: Concept cards and Ladder rungs whose memory fades past a line overnight show up in the morning as "ripe", the way fruit is ripe on an Animal Crossing tree, each with its BB tie to his leaks.
The moment: He opens the app on the couch and the Concepts door has a small shine. Inside, three ideas are ripe: "pot odds", "outs x2 x4", "one bet, four numbers", each tagged with the leak it protects ("protects 127.6 BB/100 leak"). He picks one, answers, and the meter jumps; the shine goes out. The shelf is different tomorrow because the memory meters aged, not because of a clock.
Grows from: Concepts memory meters ("Memory is estimated from your answers and fades with time") and Quiz spacing, Ladder rung checkpoints (ROADMAP C: leaks fixed count)
Borrowed from: Animal Crossing shop and tree restock: the world is slightly different on open, and picking is the fun | Neko Atsume: it changed while you were away
First slice: Compute which memory meters crossed the "due" mark overnight; show only those on Concepts with the leak they protect.

## I-286 · While he slept
**Throw The Flag** (stretch)
Pitch: The morning after, he can challenge one grade he thinks is wrong; the PC re-solves that spot overnight and a friend can second the flag.
The moment: He reads "calling loses 8.3 BB, fold" and disagrees. He picks the reason from three plain choices ("he bluffs more than the table model says") and throws the flag. At 6 AM the card says "Flag upheld: the deeper solve moved your call to -1.1 BB." The old grade changes and he gains the BB back, and every flag he throws that is upheld makes his next challenge tell the engine something real.
Grows from: the trust gate ("not trusted here yet"), the "Next best call" reveal line, overnight solves from tools/solve9 (ROADMAP A: answers he can trust)
Borrowed from: NFL coach's challenge flag and replay booth; Hawk-Eye line calls in tennis
First slice: Only on spots already marked less trusted; one flag per spot; overnight deeper solve of that single node; the stored grade changes only if the new solve moves it past a set cutoff, and the change is logged. Never mixes Balanced and vs this table.

## I-290 · While he slept
**The Card Stamps the Night** (stretch)
Pitch: A stamp card where each square is a night, not a morning, and a square gets its stamp only when the overnight solver grades a decision he made that night as right, sometimes days later.
The moment: Thursday morning Levi opens the app and the square for Monday, his worst night of the month, has just been stamped in vermilion: a river call he made in the warm-up before that session, with no trusted answer at the time, came back from the PC as Right, +3.2 BB. The losing night now has a mark on the card, and it was earned by a decision, not by opening the app. Nights with nothing waiting stay blank, so the card can't be filled by attendance.
Grows from: the approved Mail From the Solver tray (late overnight grades) and the overnight solve arrival times in tools/solve9 (ROADMAP F: late grades he sees within a day of arriving)
Borrowed from: Rajio taisō summer attendance card, stamped square by square by the neighbourhood adult; here the solver holds the stamp and stamps the night the decision was made
First slice: A 6-week grid of nights on Home. When a late grade lands Right, its night's square gets a stamp with the hand under it. A late Miss gets a plain outline that links to the spot.

## I-308 · While he slept
**The Empty Crate** (stretch)
Pitch: The overnight bin count gets a crate for every kind of right decision the stage expects, and the crate that came back empty (value bets he never made where they were right) picks the morning's set, so tomorrow's count shows that crate's first shipment.
The moment: Morning after a losing night. "Shipped last night" ticks up: Good folds ×9 +31.4 BB, Calls ×4 +5.0 BB, and then a row that doesn't tick at all: "Value bets ×0 · 6 were there · 0 BB." Today opens on thin value bets against stations. The next morning the bin counts again and the value crate ships for the first time, "×2 · +3.9 BB", and that row gets the earned-beat sound, not the total.
Grows from: I-242's bin, counted from the per-decision ledger's EV gap to the next-best action (js/ledger.js), taken two steps on: first the crates that stayed empty are shown with how many right chances there were (the ledger already stores the best action on every decision he got wrong), then the empty crate steers Today's edge serving the way the top leak does, and the payoff is the first shipment into it. Showing up fills nothing; only the missing kind of right decision does. (ROADMAP C: share of BB earned by value bets in loose multiway pots, next to the share earned by folds)
Borrowed from: I-242
First slice: add the empty-crate row to the three-row morning bin (count of decisions where the best action was a bet and he checked or called, and the BB left), and serve three of those spots first in Today; the crate's sound plays only when it goes from zero to one.

# leap

## I-248 · While he slept
**Sleep Is The Save** (leap)
Pitch: The night's rating changes show as a preview, and they are only written to his record in the morning, after the PC has checked every decision of the night with a deeper solve, so the morning number is the one he can trust.
The moment: Last night ended "+16 (saves tonight)". At 7 am the rating counts from 1078, stops at 1101, and a line reads "+23: two calls you made in fog were checked overnight and were right." On a bad night it might say "+9: one fold we called right was a small mistake at depth." Either way he knows the number he wakes to has been slept on by the solver.
Grows from: the Today set-end "+16 / 1078 → 1093" moment, the Glicko-2 Table Rating, the trust gate ("not trusted here yet") and the overnight-solve arrivals (tools/solve9); this changes when the record is written, so it is an A/B change, not a face change (ROADMAP A: share of rated decisions graded against a deep answer; B: rating band width)
Borrowed from: Stardew Valley, the game saves only when you go to sleep, and the day's totals are settled on the overnight screen
First slice: Mark each night's rating change "pending"; at 4 am re-grade only the night's decisions whose phone answer was below the trust line with the PC solve, commit, and show the before/after on the first morning open.
