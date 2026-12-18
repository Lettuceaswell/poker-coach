# Finalists

## I-022 · The stage changes the world
**Press B: not yet** (next)
Pitch: When you earn the next stage, the app plays the moment your coach grows up, and you can hold it with one button and stay in the stage you know a while longer.
The moment: Levi passes exam 1. His "You" face on the road starts to glow and change, and the stage-2 card rises: "Opens Balanced answers and orbit reviews." He has a session tonight and doesn't want new screens, so he taps "Not yet". The glow stops: "You stayed at Learning. Stage 2 waits for you; your rating keeps counting." He feels in charge of his own climb, and tomorrow he taps "Grow" because he chose to.
Grows from: The All-tools rating card line "Stage 2 next: 113 more hands, not losing big and pass exam 1 on a weekly check-up. Opens Balanced answers and orbit reviews", and the "You" avatar on the Table Road. Holding changes only what is shown, never the rating, a grade or the stored record (ROADMAP F: days in a row, by taking away the dread of a forced change)
Borrowed from: Pokémon, the evolution cutscene you can stop with B ("Huh? Eevee stopped evolving!"), after which the game asks again at the next level-up
First slice: One stage threshold (1 to 2) with a "Grow / Not yet" pair and a stored "held" flag. While held, Home keeps the stage-1 look and "Grow" stays one tap away on the rating card.

## I-023 · Deeper readings
**Opened from the other side** (next)
Pitch: Each "Next time" rule card shows one extra locked "but if" line, and it unlocks only when you pass a rung much higher up the Ladder, which then sends you back to the exact old hand where you first met that rule.
The moment: In week one, Levi's reveal says "DO: CALL / BUT IF the bet is bigger than twice the pot → fold". Under it is a dim third line: "BUT IF … opens from rung 11." Three weeks later he passes rung 11, and the app says "A door opened back onto Dec 17." He lands on that same old reveal of pocket tens and a small flop bet, with the third line now filled in: "BUT IF 3+ players and this table calls a lot → raise to 14 BB". The simple rule he learned was still true. It just had a back door all along.
Grows from: The reveal's "NEXT TIME / DO / BUT IF" block and "the rule in full ⓘ"; the "DEPENDS ON THE TABLE / Watch for" panel on rung 11 ("One pair: call small bets, fold big ones"); the Ladder's "Locked until the rung above is passed" (ROADMAP C: Ladder rungs done of 13)
Borrowed from: Dark Souls, the door marked locked from the other side, which you open much later from behind and find leads straight back into a place you already know
First slice: One rule family (one decent pair facing a flop bet). The locked third line appears on its reveals. Passing rung 11 fills it in and opens the first stored ledger decision that used the rule.

## I-025 · The stage changes the world
**Cracked walls in old hands** (stretch)
Pitch: Old hands where the best line was a move you hadn't learned yet carry a small crack mark in the Hands list, and when a new stage gives you that move, the cracked hands open up as a route made from your own history.
The moment: In December, Levi's Hands list shows a hairline crack on four rows. Tapping one says "There was a better line here you couldn't take yet." In February he reaches the stage that teaches raising for value into callers. The cracks split open on Home: "4 old hands opened." He plays his own old 9♠2♦ and 8♦6♥ spots again with the new move, and the dead ends become a path.
Grows from: The Hands list ("25 of 187 stored") and the ledger's per-decision cost and coach text; the stage-goal lines such as "Fold when you hold nothing"; the rung-11 reveal where "Raise to 14 BB +1.1" beat the call (ROADMAP C: leaks fixed of 7)
Borrowed from: Metroid, the bomb-able wall that looks exactly like every other wall until you carry bombs, after which a room you walked past ten times becomes a passage
First slice: Tag stored decisions whose top table answer is a raise in a spot family that stage 1 doesn't teach. Show the crack mark. When that rung is passed, deal those hands as a short set.

## I-027 · The stage changes the world
**Two stones at stage four** (leap)
Pitch: At "Crushing the loose table" the app evolves into one of two different coaches, depending on how he got there: a loose-table grinder that goes deeper into this pool, or a road to tough games built on Balanced answers.
The moment: The night Levi passes exam 3, the app doesn't just say "Stage 4". It reads the condition he met. He won by punishing stations, his vs-this-table rating is far ahead of his Balanced rating, and he plays after 9 pm on ClubWPT. It offers him the stone that fits: "You crush this room. Stay and own it?" The other stone, "Go learn the thinking players", sits in reach. Whichever he takes, Home, the rivals and the Ladder above rung 13 all change shape. It is the same climb, but now it is his own.
Grows from: The six stages (stage 4 "Crushing the loose table", 5 "Solid vs good players"), the two rating kinds (Table Rating vs this table, Balanced Rating), and shape.js ("you play like the station"). The branches never mix grades; each one only changes what is taught and shown (ROADMAP E: stage 4-5 content opened, per branch)
Borrowed from: Pokémon, Eevee's branching by condition: the same Eevee becomes Espeon or Umbreon depending on when its friendship evolution happens, so a hidden condition decides what it becomes
First slice: At the stage-4 threshold, read two conditions (Table vs Balanced rating gap, share of hands at the ClubWPT table) and offer two named paths, each opening a different set of three rungs above 13.

## I-029 · Proof of the climb
**Your rating, spot type by spot type** (next)
Pitch: Next to your one Table Rating, each kind of postflop spot (3-way flop, 4-way flop, river vs a station, facing a maniac's bet) gets its own rating, and each one is placed on the Table Road beside the rival who plays at that level.
The moment: Levi opens Progress after a session and sees "You 1240" with a row under it: "4-way flops: 1010, at Bea's level" in amber, "River calls vs a station: 1390, past Sam" in green. He had felt that multiway pots were his weak spot. Now it has a number and a rival's face, and the button next to it says "Train 4-way flops".
Grows from: The pc-rating-v1 log in js/rating.js already stores {id, ok, sr (spot rating), r0, r1} for every rated decision. Group those entries by club-post-leaks.js leak type and by player count (rec.players), then solve for each group's performance rating with rating.js expect(). Each group's number goes on road.js RIVALS (Bea 921 to Kim 1683). (ROADMAP B: the Table Rating, read per spot type)
Borrowed from: Lichess puzzle dashboard: one performance rating per theme, sorted against your overall rating, with a Train link next to the weakest themes.
First slice: A node script that reads a veteran profile's pc-rating-v1 log and prints a performance rating, with its count, for each leak type that has 10 or more rated spots.

## I-037 · The multiway lesson
**Beat All Four** (next)
Pitch: In a multiway pot with a pair, the reveal shows one thing: four small faces, "you beat him" next to each, and one big number underneath, "you beat all four".
The moment: Levi checks top pair on a flop with four callers, the reveal opens, and no range grid and no odds bar are in sight. Cal, Sam, Bea and a nit sit in a row, each tagged "you beat him 74%", and below them in plain white, "Beat all four: 31%". He says out loud, "that's why I keep getting run over", and it lands because the big number is so much smaller than any of the little ones.
Grows from: the reveal's hand-strength-in-range and opponent range peek, plus the existing "multiway value-bet trust gate" in the solver (every number comes from the engine, the joint figure is the engine's own multiway equity, never a product I typed) (ROADMAP C: the Stage-3 exam "win big pots... multiway too" and Table Rating)
Borrowed from: Brilliant, one thing manipulable per screen, everything else removed
First slice: One reveal variant for flop/turn spots with 3 or more live opponents showing per-opponent head-up equity and the joint equity, with the range grid, odds bar and EV table folded behind "More".

## I-041 · The multiway lesson
**Flop-First Table** (leap)
Pitch: A table mode in which every hand begins on the flop, in a pot the app has already built with four callers, and the game is only the postflop pot.
The moment: He taps play and the cards are already dealt, the flop is on the felt, and the pot is 13.5 BB with five faces. No fold-fold-fold, no waiting for the one hand in seven that matters. Twenty minutes later he has played 40 multiway postflop pots, the thing he is weakest at, and the Home road shows how many BB he earned against Cal's callers.
Grows from: the ClubWPT 8-max table with swipe-to-fold, the bot types from real profile cards (station, maniac, casual), and the flop library v2 (ROADMAP B: the Table Rating, with spot ratings kept separate so the number stays honest)
Borrowed from: own
First slice: One launch button that deals from existing flop-library spots with 3 to 5 players, reuses the table, and records results in the existing hand store with a "flop-first" tag.

## I-044 · The multiway lesson
**The Caller Line** (stretch)
Pitch: The app replays his multiway hand with the callers removed one at a time and shows exactly where bet turns into check.
The moment: In review, his top-pair check loses 6 BB and the screen draws a short bar: "4 callers: check. 3: bet. 2: bet." A marker sits at "4". He drags the callers off the table one by one with his thumb, and watches the verdict flip at the third. Over a month, a map fills in: for each pair strength, how many callers it takes before betting stops being right.
Grows from: the Analysis tabs and hand replay with grades, the multiway value-bet trust gate, and the overnight solves (ROADMAP D: the number of spots the solver trusts multiway; also moves leak pricing)
Borrowed from: own
First slice: One review screen for a flop value-bet mistake that re-asks the existing solver at 2, 3 and 4 callers (only where the gate trusts it) and prints the line, with no map yet.

## I-045 · The lost-pot debrief
**Cards Took, You Took** (next)
Pitch: Split the "You lost 8 BB" line into two stacked bars, what the cards took and what his decision took, with a plain stamp when the decision was fine.
The moment: He loses 8 BB with top pair in a five-way pot and his thumb is already moving to "Next hand" angry. For one second a wide grey bar reads "Cards took 6.4" and a thin red sliver reads "Your call took 1.6". If the call was right, the sliver is gone and a green stamp says "Good call. The pot just didn't go your way."
Grows from: End-of-hand block "You lost 8 BB / Mistake: flop call -1.6 BB avg" on the table screen (ROADMAP F: face/feel score, no grade or stored number changes)
Borrowed from: NTSB final report: probable cause is stated separately from the outcome, and some accidents list no pilot-action link at all
First slice: Draw two bars from the two numbers already printed on the end-of-hand block; add the "good call" stamp when the flop grade is not a mistake.

## I-052 · The lost-pot debrief
**Run It Back Twenty** (leap)
Pitch: After a lost pot, one tap re-deals the same flop decision against twenty new runouts so he sees what that call actually averages.
The moment: He taps Run it back. Twenty small boards flip past, he "called" each time, and the total settles: "Won 7, lost 13, average -1.6 BB. Same as the app said." The 8 BB he lost becomes one sample out of twenty, and for the first time he feels that one result is not the decision.
Grows from: The "-1.6 BB avg" wording on the end-of-hand block, the live phone solver, and "EV per action" on the coach reveal (ROADMAP A: Truth, the avg shown as a lived average)
Borrowed from: GTO Wizard trainer: each decision shows EV loss in bb per action, so he sees a number rather than pass/fail; own twist: make the number sampled
First slice: Sample 20 runouts from the real board and the table's range model, count outcomes for the call, show won/lost/average on the end-of-hand screen as a flip-card animation.

## I-058 · The morning after
**Mail From the Solver** (leap)
Pitch: A decision he made when the app had no trusted answer goes into an "awaiting" tray, and when the overnight solve produces that answer, it is graded late and moves the rating with a visible "arrived overnight" mark.
The moment: Levi opens the app and the trophy ticks up by 7 before he touches anything: "3 old decisions got their answer overnight: 2 right, 1 wrong (-3.4 BB)". The 121 decisions that were never graded stop being a dead number and become a slow stream of mail, each one a tiny earned reward or a precise correction.
Grows from: the "121 decisions were not graded" line on Progress, the trust gate ("not trusted here yet") and the overnight flop library (ROADMAP A: ungraded decisions, 121 today)
Borrowed from: Clash Royale chest timers: something you earned waits in a slot until a clock you do not control finishes.
First slice: Count first-sight decisions that were ungraded for lack of an answer and show "awaiting an answer: N" on Progress; later grade them when a matching solve lands.

## I-061 · The morning after
**The Cut-Up Reel** (next)
Pitch: Opening the app the morning after plays his own in-app decisions regrouped by situation, as short clips in a row.
The moment: Levi opens it at 8 a.m. and sees "Facing a flop bet, 3 players: 5 clips." Each clip is just the board, the bet and his choice, trimmed to the decision, and it auto-advances. By the third one he says out loud that he keeps calling with a pair of eights, and the pattern is the lesson.
Grows from: the per-decision ledger (js/ledger.js) and the "WHAT YOU MISSED" rows on the Today set-end screen (ROADMAP F: first-minute value, Friction score)
Borrowed from: NFL Monday film cut-ups by situation, clips trimmed snap-to-whistle
First slice: One reel for his single costliest situation type from the last session, 4 to 6 clips, no grades shown until the reel ends.

## I-075 · Table feel
**The table you feel with eyes shut** (leap)
Pitch: Each opponent has a signature tap rhythm so a whole hand can be played by feel, with the screen dimmed.
The moment: Levi lies back on the couch with the phone on his chest. A short double tap is Bea betting. A slow heavy tap is Carl. A rising three-tap is a raise. Fold, call and raise confirm with the OS success, warning and error buzz types and nothing else. He plays six hands to the pattern and only then looks at the screen.
Grows from: the per-seat bot types (station, maniac, nit, casual, reg) and the sound and haptics on earned beats (ROADMAP F: the Face number)
Borrowed from: Apple HIG haptics: impact, selection and notification as a vocabulary, one job each
First slice: A settings toggle that maps three rhythms to Bea, Cal and Carl actions, in a simulated hand only, never during a live hand on the real site.

## I-077 · The table decides
**Survival Bar** (stretch)
Pitch: Next to every "vs this table" answer, a thin bar shows how loose or tight the pool could be and still keep this answer best.
The moment: A reg reviewing a bluff-catch sees the bar half green. A marker says "you are here, Cal-heavy table" and the green stops where callers drop under 3 in 10. He sees the answer is right for this table and wrong for a nit table, and he sees where the line sits, in one glance, like an eval bar.
Grows from: "Depends on the table" amber marks on 40 Ladder spots (v125), E013 sturdy/fragile, the node-lock Lab, the Coach reveal's Balanced vs vs-this-table pair (ROADMAP A: share of answers that carry a trust range)
Borrowed from: Stockfish/Lichess eval bar: one horizontal shape carries the whole judgment; here the axis is the pool, not the position.
First slice: Overnight, re-solve the 60 ClubWPT flop-library lines at five pool looseness settings; store the answer at each; draw the bar for the flop answers only.

## I-081 · The table decides
**Flip Line** (next)
Pitch: Under a "depends on the table" answer, one plain sentence names the exact table habit at which the answer changes.
The moment: Levi folds the bluff-catch and sees: "Switches to a call if this table bluffs the river more than 1 time in 4." Then at the table, a bot he has watched is known to bluff more than that, and he knows exactly which fact decides. Before this he only saw "watch for: players who call more".
Grows from: Ladder amber line "Watch for: if players here call more than most..." (v125), node-lock Lab per-street lock, rival cards' tendencies (Cal station, Bea maniac) (ROADMAP A: fragile spots carrying a number, not a hint)
Borrowed from: Pinnacle: no-vig break-even price, the number at which a bet stops being worth it; here the break-even is a pool habit.
First slice: For 10 Ladder fragile spots, sweep the one pool knob in the node lock and store the crossing point; replace the watch-for sentence with the stored number.

## I-087 · A second person
**Spotter** (next)
Pitch: After a losing night the app sends one chosen person a single card with his decision score and no results, so a friend hears the true number instead of the bad-luck one.
The moment: Friday morning, Levi lost 40 BB at the table last night but made +6 BB of better decisions. He taps "Tell Mo", Mo's phone gets a card saying "decisions: +6 BB, 11 right", and Mo texts back "that was the cooler, not you." Levi shuts the app feeling the loss is smaller than the lie he told himself at 1am.
Grows from: the Progress screen, which already separates "Results: -406.3 BB per 100 hands" from "graded spots right 49%", and the orbit review (ROADMAP F: feedback that stays, return rate; also B: rating trend honesty). Second person is real: a person he names; sent as a plain image or text through his own share sheet, no account, no backend.
Borrowed from: handicapper community: tipsters post units and a pick record that people read for the process, not the one race; plus the fridge ledger, where someone else sees the number
First slice: One "share this card" button on the after-session screen that renders the decision score and right count as an image, never the results.

## I-092 · A second person
**Mo's Table** (leap)
Pitch: The "vs this table" opponent model is fitted from a group of friends' own in-app play, so the practice table is the actual Thursday game.
The moment: A week before the home game Levi opens a table called "Thursday", with seven faces that are his friends' photos-in-the-app style avatars, each acting from the shape numbers their own phones produced in the app. Dave calls too much, Mo never bluffs the river, and Levi sees "Dave: station-like, 71%" before he sits down. On Thursday, the card reads like a form line he already studied.
Grows from: the shape numbers in js/shape.js ("you play like the station"), the bots made from 51+ ClubWPT cards, the pool-aware flop library and node-lock Lab (ROADMAP D: depth, vs-this-table answers fitted to a pool that is real, and A: truth about who is at the table). Second people are real, with each friend's consent exported as shape numbers only, never hands, never accounts.
Borrowed from: the home-game Thursday itself: twelve friends who already know each other's tendencies by name, and PokerStars Home Games, where the table is the friend group
First slice: Import a friend's exported shape numbers as a new bot type and seat it at the existing loose table, with one named face.

## I-097 · Proof of the climb
**Your tamagoyaki** (stretch)
Pitch: The app names one multiway spot as your signature dish and keeps serving it for months, with one long tally of every try, until it finally says one sentence.
The moment: Three years on, every player can tell you their tamagoyaki. His was "one decent pair facing a big flop bet, 3 players", the exact chip from his first table hand. The tally reached 211 tries over five months, mostly at the table and some in Today. On try 212, the 20th unseen version in a row graded right at the table, the screen didn't throw confetti. It said "That's how it's made." and he screenshotted it.
Grows from: The top leak on Why you're losing ("You call flop and turn bets with no pair and no draw … Mistake in 16 of 28 spots like this") and the per-decision ledger (js/ledger.js), which already holds every try with its cost but never shows them as one long line (ROADMAP C: transfer, the top leak's cost per 100 at the table)
Borrowed from: Jiro Dreams of Sushi. Nakazawa made about 200 tamagoyaki before the first "this is how it's made", and it was one dish, one judge, one sentence.
First slice: A tally strip under the top leak showing every graded try at that spot family as a dot (green or red, with its BB), plus the one-sentence moment when the leak's existing "closes at 31 of 35" bar is met by table decisions alone.

## I-100 · Deeper readings
**Every simple rule wears its truth rate** (leap)
Pitch: Every white-belt rule is written backward from the deep answer and carries a measured number, "matches the full answer in 91 of 100 spots like this at your table", and at black belt you finally get shown the other 9.
The moment: Three years on, this is what poker players mention when they explain why they trust the app. A Stage 1 player reads "More players: bluff less, value more. True in 94 of 100 spots here." She believes it because it gave her a number. At Stage 5 a door opens under that same line: "The 6 where it isn't". There are six real multiway spots where the solver bluffs anyway, and they're the six she's ready for now.
Grows from: The "Where it works, where it stops" fold-out under every rule, rung 13 "With more players, bluff less" ("Not priced yet"), and the E013 sturdy-vs-fragile robustness data for 114 Ladder spots that today shows up only as a mark on 40 (ROADMAP A: rules shown with an answer the engine believes, a measured truth rate per rule)
Borrowed from: Itosu Ankō's 1901 Pinan kata for Okinawan schoolchildren. A safe, simplified reading was taught to beginners inside motions that already held the full applications, so nothing the children learned was false, only incomplete.
First slice: For rung 11 and rung 13, compute the share of graded loose-table spots in the spot bank where the one-line rule picks the same action as the table answer. Print it under the rule, and list the exceptions behind a Stage-gated tap.

## I-107 · The table decides
**Sit in Kim's chair** (leap)
Pitch: At each form's Stage 5 reading, Levi switches seats. He becomes the bettor on the same fixed form, and the player behind him is his own past self, locked to his ledger habits for that spot. The reading is no longer what to do. It is how to beat the player he used to be, and the grade is how close his attack gets to the engine's best response against that ghost.
The moment: Form 3 again: 8♥K♠4♠, three-way. This time Levi holds the bet and the caller wears last month's avatar. "Last-month Levi folds 61% here." He bets small with air three times and the reveal says: "You took 2.9 BB per try off your old self. Best possible: 3.4." Then the same form deals him back into his own seat, and folding 61% now feels like a hole he knows how to use.
Grows from: The forms that get re-read at each stage (I-093), the ledger policy tallies (T.pol) and the Lab's node lock plus bestResponseGain() (I-035), the Stage 4–5 rows in ROADMAP section 1 (ROADMAP E: BB/100 a best response takes from him, shown per form; ROADMAP C: Stage 5 exam as a reading of an old form)
Borrowed from: CROSS I-093 + I-035
First slice: On Form 1 only, lock the caller seat to his ledger fold/call/raise tallies for 3-way flop facing a bet, let him play the bettor for five tries, and grade each try in BB against the Lab's best response to that lock. The bettor seat is graded on its own track ("vs your old self") so it never mixes into Balanced or vs-this-table.

## I-108 · The morning after
**Fog that your hands clear** (stretch)
Pitch: The stage map has fog rooms: spot families the engine has no trusted answer for. Playing a hand in fog is never wasted. It puts that exact spot at the head of tonight's PC solve queue, so his own play decides what the solver studies while he sleeps. In the morning the solve lands, the room is drawn, and the decision he made in the dark gets graded late.
The moment: Tuesday night he plays a 4-way turn on a paired board, and the screen says "fog: no trusted answer yet, sent to tonight's solve." Wednesday morning, before he touches anything, one grey room on the Stage 2 map has walls and a name, "paired turn, 4 players, checked to you", and a card under it: "Your call from last night: right, +0.8 BB." The map grew because he went there.
Grows from: The "121 decisions were not graded" line and the trust gate (I-058), the pencil/ink stage outline map (I-024), the overnight flop library and its stamped solves (ROADMAP A: ungraded decisions, 121 toward 0; ROADMAP D: solved coverage of the spots he actually reaches)
Borrowed from: CROSS I-058 + I-024
First slice: Log each "not trusted here yet" decision with its spot key into a queue file the overnight solver reads first; when a matching solve is stamped, grade the stored decision and show "N old decisions answered overnight" on Progress. The fog grid comes later.

## I-121 · Deeper readings
**Cal's Growing Dossier** (stretch)
Pitch: A rival like Cal keeps his one-line tip ("Never bluff him. Bet your good hands big; he'll pay.") and gains dated dossier lines as the player learns to read pools, each written only when the player has beaten that kind of reading in the app.
The moment: Levi taps Cal on the road. The card still says STATION and the same quote, but under the tip is a stack of numbered notes: "1. Calls flop, folds river to big raises (seen in 31 spots of yours)." The line has a date, and one more note is greyed: "Opens after you pass rung 12." He finds himself wanting to pass the rung to read what Cal does when scared.
Grows from: The rival card (02-rival-card: "Cal / STATION / 1235", tip, "CHASE CAL"), the stage 2 "Who's who at the table" rung 5 ("Hands played + bets or calls = type"), the "Read the table" popup (ROADMAP C: Stage 3 reachability; a reason to read the pool)
Borrowed from: Monster Hunter research levels, where each monster entry in the notebook gains lines at higher research levels, only from hunts you actually did.
First slice: Cal only, 3 notes, each unlocked by clearing an existing rung or exam that already teaches it, numbers taken from the same "vs this table" model the grade uses, so no new claim is invented.

## I-127 · The lost-pot debrief
**The Family Page** (stretch)
Pitch: Tapping the debrief opens a page for the whole family of spots he just lost ("top pair, five-way, facing a bet") showing every time he has been here, his record, and the split of cards versus call across all of them.
The moment: He taps "Been here before?" after the loss. It reads "9 times. Lost 41 BB. Cards took 12, your calls took 29." Three of the nine rows glow red where he called and one green where he folded. For the first time one bad beat is one dot in a pattern, and the pattern is his.
Grows from: Hands (25 of 187 stored) and Leaks "WHERE IT HAPPENED" hand list with BB, and the spot-family tags Drills use (ROADMAP A: Truth, the split shown at family size not one hand)
Borrowed from: Upswing spot-family lessons: a lesson is about one recurring situation, with many examples, not a single hand
First slice: From the end-of-hand block, filter the stored hands by the same street/pair type/player-count tag, list them with each BB result, and sum the two numbers.

## I-133 · Proof of the climb
**The apprentice tastes first** (leap)
Pitch: Before the coach grades a decision, he grades it himself (sure, unsure, or I think that was wrong), and the higher stages are earned by how closely his own judgment matches the coach's.
The moment: Three years on, a Stage 5 player plays a whole session with the coach set to Off. After each hand she taps her own verdict on each decision, and the app only reveals the grades at the end: "Your eye: 46 of 50 match the coach. You called 3 of your 4 real mistakes yourself." That match rate sits under her Table Rating as a second number, and players say that's the one they're proudest of. It's the one that comes with them to the real site, where the app isn't allowed.
Grows from: The orbit review's 90% calibration questions and their buried hit rate, the Coach setting (Always / After I act / Off), and the ledger's per-decision grades. The self-grade is stored next to the engine's grade and never changes it. (ROADMAP C: self-grade match rate as a stage requirement for Stages 4-5; ROADMAP E: ceiling stages measured by judgment without the coach)
Borrowed from: Sushi apprenticeship. The apprentice learns to taste and judge his own rice before the master does, because one day the master won't be standing there.
First slice: In Hand review after a session, add a three-button self-grade on each decision before its grade is revealed. Show "your eye matched the coach on X of Y" and how many of his real mistakes he caught himself.
