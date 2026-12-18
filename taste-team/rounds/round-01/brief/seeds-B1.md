## I-093 · Deeper readings
**Eight forms, five readings** (leap)
Pitch: The whole climb is eight fixed loose-multiway situations, the forms, and each stage doesn't add new material: it teaches a deeper reading of the same eight.
The moment: Three years on, a Stage 4 player opens Form 3 ("one decent pair, a big flop bet, someone still behind you") and it's the same 8♦6♥ on 8♥K♠4♠ she was handed on her second day. At white belt the reading was "fold: one decent pair facing a big bet, 3 players". Now the same cards say: "the HJ is still behind you, so you don't close the action and the job of defending is split. Here's the Balanced share that's yours." People who climbed it say they can't picture learning poker any other way, because nothing they learned on day two was ever thrown away.
Grows from: The Ladder's one-line short forms ("One pair: call small, fold big.", "More players: bluff less, value more.", "Passive player, big river bet: fold one pair.") and the six-stage table in ROADMAP section 1, where each stage becomes a reading of the same forms instead of a new room (ROADMAP C: stages reachable on the frozen climb gauge; ROADMAP E: Balanced readings for Stages 4–5)
Borrowed from: Karate kata and bunkai. The Heian Shodan opening is a "block" at white belt and the same motion becomes a grab escape at black belt; the form is never edited, only re-read.
First slice: One form. Fix the 8♥K♠4♠ three-way spot as Form 1, write its Stage 1, 3 and 5 readings (the Stage 5 one from the 3-player solve that's already built), and serve the same exact spot at each stage exit with the reading for that stage underneath.

## I-058 · The morning after
**Mail From the Solver** (leap)
Pitch: A decision he made when the app had no trusted answer goes into an "awaiting" tray, and when the overnight solve produces that answer, it is graded late and moves the rating with a visible "arrived overnight" mark.
The moment: Levi opens the app and the trophy ticks up by 7 before he touches anything: "3 old decisions got their answer overnight: 2 right, 1 wrong (-3.4 BB)". The 121 decisions that were never graded stop being a dead number and become a slow stream of mail, each one a tiny earned reward or a precise correction.
Grows from: the "121 decisions were not graded" line on Progress, the trust gate ("not trusted here yet") and the overnight flop library (ROADMAP A: ungraded decisions, 121 today)
Borrowed from: Clash Royale chest timers: something you earned waits in a slot until a clock you do not control finishes.
First slice: Count first-sight decisions that were ungraded for lack of an answer and show "awaiting an answer: N" on Progress; later grade them when a matching solve lands.

## I-035 · The table decides
**What Kim would take from you** (leap)
Pitch: The app builds a bot from his own measured habits and uses the Lab's best-response engine to show how many BB a thinking player would win from him per 100 hands, and how. Stage 5 then becomes a fight against his own reflection.
The moment: Levi reaches stage 4 and Kim's card no longer says "Studies every day". It says "Against the way you play, I'd make 14 BB per 100. I'd bet small into you on 3-way flops, because you fold 61% there." He fixes it. A month later Kim's number against him is 6, and that number is now his ceiling score.
Grows from: The shape.js numbers (aggression, went to showdown, won at showdown, the sizing habit) and the per-leak policy tallies in ledger.js (T.pol fold/call/bet) describe how he plays. bots.js lifeStats and js/lab-core.js node lock + bestResponseGain() already compute how much a player gains by exploiting a locked strategy. Lock him, solve for Kim. (ROADMAP E: the stage 4-5 ceiling, BB/100 a best response takes from him)
Borrowed from: own
First slice: For one spot type (3-way flop facing a bet), lock the hero's fold/call/raise frequencies to his ledger policy tallies in the Lab, run best response, and print the BB the bettor gains against him versus against the Balanced answer.

## I-075 · Table feel
**The table you feel with eyes shut** (leap)
Pitch: Each opponent has a signature tap rhythm so a whole hand can be played by feel, with the screen dimmed.
The moment: Levi lies back on the couch with the phone on his chest. A short double tap is Bea betting. A slow heavy tap is Carl. A rising three-tap is a raise. Fold, call and raise confirm with the OS success, warning and error buzz types and nothing else. He plays six hands to the pattern and only then looks at the screen.
Grows from: the per-seat bot types (station, maniac, nit, casual, reg) and the sound and haptics on earned beats (ROADMAP F: the Face number)
Borrowed from: Apple HIG haptics: impact, selection and notification as a vocabulary, one job each
First slice: A settings toggle that maps three rhythms to Bea, Cal and Carl actions, in a simulated hand only, never during a live hand on the real site.

## I-092 · A second person
**Mo's Table** (leap)
Pitch: The "vs this table" opponent model is fitted from a group of friends' own in-app play, so the practice table is the actual Thursday game.
The moment: A week before the home game Levi opens a table called "Thursday", with seven faces that are his friends' photos-in-the-app style avatars, each acting from the shape numbers their own phones produced in the app. Dave calls too much, Mo never bluffs the river, and Levi sees "Dave: station-like, 71%" before he sits down. On Thursday, the card reads like a form line he already studied.
Grows from: the shape numbers in js/shape.js ("you play like the station"), the bots made from 51+ ClubWPT cards, the pool-aware flop library and node-lock Lab (ROADMAP D: depth, vs-this-table answers fitted to a pool that is real, and A: truth about who is at the table). Second people are real, with each friend's consent exported as shape numbers only, never hands, never accounts.
Borrowed from: the home-game Thursday itself: twelve friends who already know each other's tendencies by name, and PokerStars Home Games, where the table is the friend group
First slice: Import a friend's exported shape numbers as a new bot type and seat it at the existing loose table, with one named face.
## I-041 · The multiway lesson
**Flop-First Table** (leap)
Pitch: A table mode in which every hand begins on the flop, in a pot the app has already built with four callers, and the game is only the postflop pot.
The moment: He taps play and the cards are already dealt, the flop is on the felt, and the pot is 13.5 BB with five faces. No fold-fold-fold, no waiting for the one hand in seven that matters. Twenty minutes later he has played 40 multiway postflop pots, the thing he is weakest at, and the Home road shows how many BB he earned against Cal's callers.
Grows from: the ClubWPT 8-max table with swipe-to-fold, the bot types from real profile cards (station, maniac, casual), and the flop library v2 (ROADMAP B: the Table Rating, with spot ratings kept separate so the number stays honest)
Borrowed from: own
First slice: One launch button that deals from existing flop-library spots with 3 to 5 players, reuses the table, and records results in the existing hand store with a "flop-first" tag.
## I-024 · Proof of the climb
**The map inks in overnight** (stretch)
Pitch: Each stage comes with a faint outline map of every kind of spot it covers, and the spots you played today are drawn in pencil and only inked in after you come back the next day and get one right.
The moment: Levi reaches "Not losing", and a new outline appears: a dozen faint rooms named "multiway turn, facing half pot", "river, checked to you, 3 players". Tonight he plays five of them and they show as pencil sketches. Next morning, the first Today spot he gets right sets off a quiet scratch of ink, and three rooms go solid. The map now shows what he has actually learned, not just what he did yesterday.
Grows from: The ledger's per-spot records and spot ratings (difficulty from miss rates, now shown only as one line on reveal), the Today set's "19 come back tomorrow", and the six stages. The ink is set by the first right answer on a later day (ROADMAP C: right-lately score on the stage goal, through spaced next-day retrieval)
Borrowed from: Hollow Knight, Cornifer sells only a rough outline of an area, and the rooms you walked are inked onto your map only when you rest at a bench with the Quill
First slice: Stage 1's spot families drawn as an outline grid on Progress, with pencil and ink states driven by next-day first-try results. No new grading.

## I-052 · The lost-pot debrief
**Run It Back Twenty** (leap)
Pitch: After a lost pot, one tap re-deals the same flop decision against twenty new runouts so he sees what that call actually averages.
The moment: He taps Run it back. Twenty small boards flip past, he "called" each time, and the total settles: "Won 7, lost 13, average -1.6 BB. Same as the app said." The 8 BB he lost becomes one sample out of twenty, and for the first time he feels that one result is not the decision.
Grows from: The "-1.6 BB avg" wording on the end-of-hand block, the live phone solver, and "EV per action" on the coach reveal (ROADMAP A: Truth, the avg shown as a lived average)
Borrowed from: GTO Wizard trainer: each decision shows EV loss in bb per action, so he sees a number rather than pass/fail; own twist: make the number sampled
First slice: Sample 20 runouts from the real board and the table's range model, count outcomes for the call, show won/lost/average on the end-of-hand screen as a flip-card animation.
