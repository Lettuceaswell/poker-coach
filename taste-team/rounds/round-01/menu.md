# Round 01 — Menu

## In one paragraph
This round says Poker Coach wants to become a coach that grows up with him and never lies to him on the way. Every simple rule tells him how often it holds. Old hands and old rules open again with a deeper layer once he has earned the move. Every lost pot is split into what the cards took and what he took. Decisions the app couldn't answer yet come back answered the next morning. The tasters kept returning to one shape: the same thing, seen again later, truer. So Epochs isn't a separate feature. It is how the multiway lessons, the debrief and the morning mail should all behave.

## Picks

### 1. I-100 · Every simple rule wears its truth rate · Deeper readings · leap
Why this: This is the most direct answer to "the simple version stays true." Each beginner rule shows a measured number, like "true in 94 of 100 spots here." The spots where it breaks are the deeper layer, and they open later by stage. That gives every Epoch one rule: nothing he learned is false, only incomplete, and the app can prove it.
Opens up: A stage map built from rules and their exceptions. Cracked old hands (pick 6) know which hands to crack. Rules that score badly get caught and rewritten before they teach him something wrong.
First slice: Take rung 11 ("one pair: call small bets, fold big ones") and rung 13 ("more players: bluff less"). Over the loose-table spots in the spot bank that have trusted answers, count how often the one-line rule picks the same action as the vs-this-table answer. Print "matches in X of Y spots here" under the rule. List the exceptions behind a tap that unlocks at Stage 3. If a rule matches fewer than about 8 in 10, don't print it. Rewrite the rule first.
Phase: A Truth: rules carrying a measured truth rate (rung 13 goes from "not priced yet" to priced).

### 2. I-045 · Cards Took, You Took · The lost-pot debrief · next
Why this: It won all four heats. It costs almost nothing and draws from two numbers already on the end-of-hand block. It hits the exact moment of "top pair, four callers": the angry second after the pot is gone. It answers "why am I losing" without him having to stare at data.
Opens up: A tap on the red sliver can lead to the Caller Line (pick 3), and later to the whole family of spots like it (I-127).
First slice: Two stacked bars on the end-of-hand block, "Cards took" and "Your call took". On hands with several decisions, add up the cost of each street. Show the green "Good call, the pot just didn't go your way" stamp only when the decision was graded with a trusted answer. If it wasn't graded, show no stamp.
Phase: F Face: the face/feel score. No grade or stored number changes.

### 3. I-044 · The Caller Line · The multiway lesson · stretch
Why this: The lesson is one idea per hand: how many callers it takes before betting your pair stops being right. That idea is true at Stage 1 and still true at Stage 5. Only the map behind it gets finer as he climbs, so it is an Epoch in miniature. Picked over Beat All Four (I-037) because it tells him what to do, backed by the solver. A bare "you beat all four: 31%" can teach him to check top pair at a table full of callers where betting is right.
Opens up: A personal map of pair strength against number of callers. It also prices multiway leaks, and it sends the spots the solver can't answer yet into the overnight queue (pick 5).
First slice: One review screen for a flop value-bet mistake. It asks the existing solver again at 2, 3 and 4 callers, but only where the multiway trust gate passes, and prints "4 callers: check · 3: bet · 2: bet". Where the gate refuses, it says "not trusted at 4 yet" and does not guess.
Phase: D Depth: the number of multiway spots the solver trusts. It also feeds leak pricing.

### 4. I-029 · Your rating, spot type by spot type · Proof of the climb · next
Why this: It gives his multiway weakness a real number and a rival's face ("4-way flops: 1010, at Bea's level") plus a Train button. The data is already stored: every rated decision in the rating log. It is also how the app knows which deeper layer he is ready for, which makes it the measuring stick for Epochs and for the multiway lesson.
Opens up: Stage layers that open per spot type instead of all at once. A plain check on whether the Caller Line is working: the 4-way flop number should climb.
First slice: A script that reads a veteran profile's rating log and prints a rating with its count and band for each leak type and player count that has 10 or more rated spots. The Table Rating stays the one headline number. These ratings sit under it and never replace it.
Phase: B Measure: the Table Rating, read per spot type.

### 5. I-058 · Mail From the Solver · The morning after · leap
Why this: The bracket's only other 4-for-4. It turns a number the engine already keeps, the 121 ungraded decisions, into an earned morning event. Every piece of mail is one of his own decisions getting a real answer, so the reward points straight at the learning. Build it together with the solve queue from I-108 (Fog that your hands clear): his own play decides what the PC solves tonight.
Opens up: A morning open with a reason behind it. Ungraded decisions head toward 0. The overnight solver studies the spots he actually reaches. Later, the fog map from I-108 can be drawn on top.
First slice: Log every "not trusted here yet" decision with its spot key into a queue file that the overnight solve reads first. Show "awaiting an answer: N" on Progress. When a stamped solve matches, grade the stored decision late with an "arrived overnight" mark, keeping Balanced and vs-this-table separate. Depends on the overnight solve pipeline (tools/solve9) running each night.
Phase: A Truth: ungraded decisions, 121 toward 0.

### 6. I-025 · Cracked walls in old hands · The stage changes the world · stretch
Why this: It is the Epoch he can see in his own history. Hands where the best line was a move he hadn't learned carry a crack. When a stage teaches that move, they open as a short set made of his own old spots. The bracket marked it down for needing tagging. With the exception lists from pick 1, the tagging mostly already exists.
Opens up: Every new stage arrives with a set of his own hands waiting for it. "What Stage 3 Levi sees" becomes concrete: the same Hands list, with doors in it.
First slice: Tag stored decisions whose trusted table answer is a move from a spot family that Stage 1 doesn't teach, starting with raising for value into callers. Use pick 1's exception list for rung 11. Show the crack mark in the Hands list. When that rung is passed, deal those hands as a short set.
Phase: C Climb: leaks fixed of 7, the fix proven on his own old hands.

**Better as one idea:** Picks 1 and 6 are one move from two sides: a rule's exceptions open at a stage, and the old hands where those exceptions applied crack open at the same moment. Build them in that order. Picks 2 and 3 also pair up: the red sliver is the door into the Caller Line.

**Why this order:** Epochs first because it decides how everything else looks at each stage, and pick 1 is its cheapest, most honest foundation. Picks 2 and 3 are his stated #1 area: the debrief is near-free, and the Caller Line is the lesson itself. Pick 4 measures whether those lessons work before anything else stacks on them. Pick 5 waits on the overnight pipeline, so it slots in once solves run nightly. Pick 6 comes last because it needs pick 1's exception lists and a rung that teaches the new move.

## Wildcard

### I-133 · The apprentice tastes first
What the bracket missed: The cleanest Epoch rule in the whole pool, and no heat judged it as one. The coach itself fades as he climbs: always on at Stage 1, he grades himself first later, and at Stage 5 he plays with the coach off, and "my eye matched the coach on 46 of 50" becomes the second number he's proudest of. It is the one skill that comes with him to the real site, where the app is banned. No new engine work: the orbit review's calibration score and the Coach setting exist. The self-grade is stored beside the engine's grade and never changes it. It answers "what does Stage 1 Levi see that Stage 3 Levi stops seeing" with "the answer, before he's tried."

## Cellar notes (every finalist not above)
I-022 Press B: not yet: a lovely moment, but there's little to hold off until stages change what he sees · ripens when picks 1 and 6 make stage changes real.
I-023 Opened from the other side: the felt half of pick 1 (a locked "but if" line that opens later and sends him back to the old hand) · ripens right after pick 1 ships, as its reveal face.
I-027 Two stones at stage four: real Stage 4–5 content, but the goal for now is Stage 3 · ripens when he passes exam 3 or gets close.
I-037 Beat All Four: on its own, the joint number can teach "check top pair" where betting is right · ripens as the "why" line inside the Caller Line, shown only next to the solver's answer.
I-041 Flop-First Table: the best reps idea for multiway, but needs a rule for how its hands count toward the rating · ripens after pick 4, when spot-type ratings can absorb its hands honestly.
I-052 Run It Back Twenty: strong, but pick 2 delivers most of the feeling for a tenth of the work · ripens if the debrief bars don't land.
I-061 The Cut-Up Reel: good morning content, overlaps the mail and the Family Page · ripens after pick 5, as a second item in the morning open.
I-075 The table you feel with eyes shut: table feel can wait, mostly haptics · ripens if Phase F turns to touch.
I-077 Survival Bar: needs a pool-looseness solve sweep; the flop library waits on a solver experiment · ripens after that experiment (E004).
I-081 Flip Line: the cheapest "what only we know" item, pairs with pick 1 · ripens next time the "depends on the table" spots get attention. First item to pull forward.
I-087 Spotter: a second person isn't the focus this round · ripens if he wants someone else to see the decision score.
I-092 Mo's Table: needs friends' data and consent · ripens if a home game becomes a real target.
I-097 Your tamagoyaki: a quieter version of tracking the top leak · ripens after pick 4 shows which spot type is his signature.
I-107 Sit in Kim's chair: a true Stage 5 reading · ripens with I-027 and the Stage 4–5 content.
I-108 Fog that your hands clear: its solve queue folds into pick 5's first slice · the fog map ripens once mail has run a few weeks.
I-121 Cal's Growing Dossier: one rival's deeper reading while the rules come first · ripens after pick 1, using the same "opens after rung N" rule.
I-127 The Family Page: the natural second tap after pick 2 · ripens once the debrief bars ship and spot-family tags are trusted.

## Direction questions for Levi
1. **What should change as he climbs?** (a) Rules gain deeper layers and old hands reopen, screens stay the same (picks 1 and 6). (b) The coach fades: always on at Stage 1, after-I-act at Stage 3, off with a self-grade at Stage 5 (the wildcard). (c) The whole world changes per stage: Home, rivals and look (I-022, I-027). **Lean: (a) now, (b) as the Stage 4–5 gate, not (c)** — it would hide tools he uses and break the one-look rule.
2. **Should a late answer move the Table Rating?** (a) Yes, with an "arrived overnight" mark. (b) No, mail only. **Lean: (a).** Exams stay frozen either way.
3. **Which answer does a rule's truth rate count against?** (a) vs this table through Stage 3, Balanced opening at Stage 4. (b) Both from day one, side by side, never mixed. **Lean: (a).**
