## I-100 · Deeper readings
**Every simple rule wears its truth rate** (leap)
Pitch: Every white-belt rule is written backward from the deep answer and carries a measured number, "matches the full answer in 91 of 100 spots like this at your table", and at black belt you finally get shown the other 9.
The moment: Three years on, this is what poker players mention when they explain why they trust the app. A Stage 1 player reads "More players: bluff less, value more. True in 94 of 100 spots here." She believes it because it gave her a number. At Stage 5 a door opens under that same line: "The 6 where it isn't". There are six real multiway spots where the solver bluffs anyway, and they're the six she's ready for now.
Grows from: The "Where it works, where it stops" fold-out under every rule, rung 13 "With more players, bluff less" ("Not priced yet"), and the E013 sturdy-vs-fragile robustness data for 114 Ladder spots that today shows up only as a mark on 40 (ROADMAP A: rules shown with an answer the engine believes, a measured truth rate per rule)
Borrowed from: Itosu Ankō's 1901 Pinan kata for Okinawan schoolchildren. A safe, simplified reading was taught to beginners inside motions that already held the full applications, so nothing the children learned was false, only incomplete.
First slice: For rung 11 and rung 13, compute the share of graded loose-table spots in the spot bank where the one-line rule picks the same action as the table answer. Print it under the rule, and list the exceptions behind a Stage-gated tap.
## I-022 · The stage changes the world
**Press B: not yet** (next)
Pitch: When you earn the next stage, the app plays the moment your coach grows up, and you can hold it with one button and stay in the stage you know a while longer.
The moment: Levi passes exam 1. His "You" face on the road starts to glow and change, and the stage-2 card rises: "Opens Balanced answers and orbit reviews." He has a session tonight and doesn't want new screens, so he taps "Not yet". The glow stops: "You stayed at Learning. Stage 2 waits for you; your rating keeps counting." He feels in charge of his own climb, and tomorrow he taps "Grow" because he chose to.
Grows from: The All-tools rating card line "Stage 2 next: 113 more hands, not losing big and pass exam 1 on a weekly check-up. Opens Balanced answers and orbit reviews", and the "You" avatar on the Table Road. Holding changes only what is shown, never the rating, a grade or the stored record (ROADMAP F: days in a row, by taking away the dread of a forced change)
Borrowed from: Pokémon, the evolution cutscene you can stop with B ("Huh? Eevee stopped evolving!"), after which the game asks again at the next level-up
First slice: One stage threshold (1 to 2) with a "Grow / Not yet" pair and a stored "held" flag. While held, Home keeps the stage-1 look and "Grow" stays one tap away on the rating card.

## I-097 · Proof of the climb
**Your tamagoyaki** (stretch)
Pitch: The app names one multiway spot as your signature dish and keeps serving it for months, with one long tally of every try, until it finally says one sentence.
The moment: Three years on, every player can tell you their tamagoyaki. His was "one decent pair facing a big flop bet, 3 players", the exact chip from his first table hand. The tally reached 211 tries over five months, mostly at the table and some in Today. On try 212, the 20th unseen version in a row graded right at the table, the screen didn't throw confetti. It said "That's how it's made." and he screenshotted it.
Grows from: The top leak on Why you're losing ("You call flop and turn bets with no pair and no draw … Mistake in 16 of 28 spots like this") and the per-decision ledger (js/ledger.js), which already holds every try with its cost but never shows them as one long line (ROADMAP C: transfer, the top leak's cost per 100 at the table)
Borrowed from: Jiro Dreams of Sushi. Nakazawa made about 200 tamagoyaki before the first "this is how it's made", and it was one dish, one judge, one sentence.
First slice: A tally strip under the top leak showing every graded try at that spot family as a dot (green or red, with its BB), plus the one-sentence moment when the leak's existing "closes at 31 of 35" bar is met by table decisions alone.

## I-036 · The multiway lesson
**Learn the lineup, not the spot** (leap)
Pitch: The teaching unit changes from "a spot" to "who's in the pot": each multiway lesson is filed by its lineup (two stations and a maniac, or a nit and a casual), built from the regulars he keeps meeting.
The moment: Before a session the warm-up shows "Tonight's likely table: riverrat (station), tilted_tina (maniac), mr_fold (nit)". The three lessons it serves are the three-way pots with those exact types in them: "Station and maniac in, you have second pair: the maniac's bet is not the station's bet." Multiway poker stops being one scary blob and becomes a set of named lineups, each with its own rule.
Grows from: js/roster.js (40 regulars in pc-roster-v1, each with a fixed persona and seen count), the opponent model stored on each ClubWPT decision (rec.br.posterior per seat, rec.br.bettor, rec.br.live in club-post.js), and e013 summary.json by_spot_type (flop 3-way n 50, flop 4-way n 12). Lessons and drills are indexed by the sorted persona set of the live seats instead of by leak id alone. (ROADMAP C: BB lost per graded multiway spot)
Borrowed from: own
First slice: Re-tally his stored ClubWPT multiway decisions by the sorted persona set of the live seats and show the three lineups that cost him the most BB, each with its count.

## I-077 · The table decides
**Survival Bar** (stretch)
Pitch: Next to every "vs this table" answer, a thin bar shows how loose or tight the pool could be and still keep this answer best.
The moment: A reg reviewing a bluff-catch sees the bar half green. A marker says "you are here, Cal-heavy table" and the green stops where callers drop under 3 in 10. He sees the answer is right for this table and wrong for a nit table, and he sees where the line sits, in one glance, like an eval bar.
Grows from: "Depends on the table" amber marks on 40 Ladder spots (v125), E013 sturdy/fragile, the node-lock Lab, the Coach reveal's Balanced vs vs-this-table pair (ROADMAP A: share of answers that carry a trust range)
Borrowed from: Stockfish/Lichess eval bar: one horizontal shape carries the whole judgment; here the axis is the pool, not the position.
First slice: Overnight, re-solve the 60 ClubWPT flop-library lines at five pool looseness settings; store the answer at each; draw the bar for the flop answers only.

## I-086 · A second person
**The Rail** (stretch)
Pitch: A friend or three simulated rail-birds vote on Levi's decision in a short window before he acts at the practice table, and he sees the bar fill, then the coach's answer.
The moment: Levi is on the couch, flop, three players, facing 10.5 BB. A bar labelled "The rail" starts at 0 and fills over a few seconds with Mo's tap on Call and two cartoon regulars on Fold; he decides, taps, and the reveal shows which side the coach picked and what the rail would have cost. Cal, whose type is Station, always votes Call, so Levi learns what the loose pool believes.
Grows from: the table's decision screen with the "After I act" toggle and the existing Cal/Bea/Carl rival types and decide() functions (Home rival cards, js/roster.js) (ROADMAP F: feel of play, and A: graded results he sees per decision). Second person is real (friend on a phone via the optional self-hosted sync server, vote only) or simulated (the rival characters' own type decisions); the vote never changes his grade, it is face only, and the live site is never involved.
Borrowed from: Twitch poker streams where chat votes: a timed window and a bar that fills as votes come in, revealed after the streamer commits
First slice: Simulated only: three rail characters whose votes come from their type, shown as a fill bar after he commits, with no new grade.

## I-061 · The morning after
**The Cut-Up Reel** (next)
Pitch: Opening the app the morning after plays his own in-app decisions regrouped by situation, as short clips in a row.
The moment: Levi opens it at 8 a.m. and sees "Facing a flop bet, 3 players: 5 clips." Each clip is just the board, the bet and his choice, trimmed to the decision, and it auto-advances. By the third one he says out loud that he keeps calling with a pair of eights, and the pattern is the lesson.
Grows from: the per-decision ledger (js/ledger.js) and the "WHAT YOU MISSED" rows on the Today set-end screen (ROADMAP F: first-minute value, Friction score)
Borrowed from: NFL Monday film cut-ups by situation, clips trimmed snap-to-whistle
First slice: One reel for his single costliest situation type from the last session, 4 to 6 clips, no grades shown until the reel ends.

## I-072 · Table feel
**Poke a face** (stretch)
Pitch: Tap a seat's face and that character does a small move, such as Cal tipping his cap or Bea spinning her goggles.
The moment: Levi taps Cal during a quiet preflop. Cal squints, grins and the mustache wiggles for a second. Cal's face never says anything about his hand or his type beyond what the table already shows. Levi taps Bea next to see what she does.
Grows from: the 78 faces on every seat and the rival-card quotes ("I didn't drive here to fold") (ROADMAP F: the Face number)
Borrowed from: Balatro: jokers that wobble when touched; own
First slice: One idle loop and one tap reaction per face on the four rival characters, as short sprite or CSS animations; tap the tap-to-open profile after it.

