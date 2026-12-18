# Branch: Proof of the climb

# next

## I-015 · Proof of the climb
**Logbook of Endorsements** (next)
Pitch: Each exam he passes is signed into a plain "logbook" page, with the date, the spots he passed it on and the new thing he is now allowed to do.
The moment: Levi opens his logbook after passing Stage 2: "Not losing. Passed 14 Dec on a check-up that cost 41 BB per 100. You may now: open rungs 8 to 10, and see the Floor answer beside every Not-losing answer." One line, one date, his own number, signed "Coach". He shows it to nobody and rereads it twice.
Grows from: js/exams.js stage exams and the "Stage 2 next: 113 more hands ... pass exam 1 on a weekly check-up" line in the rating card, Progress screen's rating history (ROADMAP B: exam pass events recorded, stage thresholds)
Borrowed from: FAA pilot logbook endorsement: instrument rating is added to the private certificate, dated and signed by a named instructor, and says what you may now do.
First slice: A Logbook list inside Progress that shows one entry per passed exam with date, the check-up cost in BB per 100 decisions, and one "now you may" line.

## I-029 · Proof of the climb
**Your rating, spot type by spot type** (next)
Pitch: Next to your one Table Rating, each kind of postflop spot (3-way flop, 4-way flop, river vs a station, facing a maniac's bet) gets its own rating, and each one is placed on the Table Road beside the rival who plays at that level.
The moment: Levi opens Progress after a session and sees "You 1240" with a row under it: "4-way flops: 1010, at Bea's level" in amber, "River calls vs a station: 1390, past Sam" in green. He had felt that multiway pots were his weak spot. Now it has a number and a rival's face, and the button next to it says "Train 4-way flops".
Grows from: The pc-rating-v1 log in js/rating.js already stores {id, ok, sr (spot rating), r0, r1} for every rated decision. Group those entries by club-post-leaks.js leak type and by player count (rec.players), then solve for each group's performance rating with rating.js expect(). Each group's number goes on road.js RIVALS (Bea 921 to Kim 1683). (ROADMAP B: the Table Rating, read per spot type)
Borrowed from: Lichess puzzle dashboard: one performance rating per theme, sorted against your overall rating, with a Train link next to the weakest themes.
First slice: A node script that reads a veteran profile's pc-rating-v1 log and prints a performance rating, with its count, for each leak type that has 10 or more rated spots.

## I-055 · Proof of the climb
**Combo By Leak** (next)
Pitch: Each leak keeps a running "right in a row" bar that survives across sessions and days, and a new personal best on it is stamped the next time he opens the app.
The moment: At 7 a.m. the leak card for "calling flop bets with nothing" shows a bar at 9 of 12 with last night's 4 right in a row carried over; a miss in the morning empties only that bar, not his day. When it passes his old best of 8 a small "new best: 9 in a row" mark appears.
Grows from: the Leaks card ("Closes at 31 of your latest 35 right ... you are at 4 of 12") and the one-button baseline (ROADMAP C: leaks closed, 0 of 7 today)
Borrowed from: Lichess Puzzle Storm combo bar: consecutive correct answers fill it, a miss empties the bar and nothing else.
First slice: Compute the run-in-a-row per leak from the ledger and draw it on the existing leak card, with a stored best.

## I-060 · Proof of the climb
**The Sturdy Bank** (next)
Pitch: Spots whose answer stays right whatever the table does are counted in a bank, and every right answer on a sturdy spot adds to it.
The moment: Levi opens Home and sees "Sturdy rules banked: 23" beside "On loan: 11 (depends on the table)". After a session where he got a sturdy flop fold right, the bank goes to 24 with a small coin sound; the loan list only shrinks when he proves the table-dependent ones hold in a second spot.
Grows from: E013 sturdy-vs-fragile robustness for 114 Ladder spots and the "Depends on the table" marks on 40 of them (ROADMAP A: spots with a truth mark, 40 of 114 marked)
Borrowed from: Wordle's stats screen: one stored count of your own that only goes up when you were right.
First slice: Show two counts on the Ladder (banked sturdy, still on loan) from the E013 flags and the existing right/wrong results.

# stretch

## I-008 · Proof of the climb
**Rating shown in dollars per 100 hands** (stretch)
Pitch: The rating card shows a plain-money estimate of how much his current leaks cost per 100 hands.
The moment: He reads "these leaks cost about 6 big blinds per 100 hands" and knows what to fix first.
Grows from: Table Rating, the BB/100 estimate, leak tracking.
Borrowed from: own
First slice: One BB/100 number on the rating card, labelled in plain poker words.

## I-017 · Proof of the climb
**Chapter Plus Diploma** (stretch)
Pitch: Every stage ends with a printed-style diploma page that shows only things he did: the leaks he closed with BB, the rival he passed, and one hand he got right that he used to get wrong.
The moment: He passes Stage 2. A cream-and-navy diploma opens with his name, the rating, "Leaks closed: 3, worth 94 BB per 100 hands", and the replay of the hand "9s 2d river, UTG, -58.5 BB" with a green "Now: Fold, right." Marit's rule: the diploma is the thing kids bring to the club and show the neighbours. It can be shared as an image, with no hand text.
Grows from: "Fixed it" strip on Today set end, Leaks "WHERE IT HAPPENED" hand list, rival "Passed" check badge (ROADMAP B: leaks closed counts, exam pass record)
Borrowed from: Steps Method step diplomas handed out on paper after each step's exam.
First slice: One diploma template rendered to an image for Stage 1 to Stage 2, filled from ledger leak-closed and the single best before/after spot.

## I-024 · Proof of the climb
**The map inks in overnight** (stretch)
Pitch: Each stage comes with a faint outline map of every kind of spot it covers, and the spots you played today are drawn in pencil and only inked in after you come back the next day and get one right.
The moment: Levi reaches "Not losing", and a new outline appears: a dozen faint rooms named "multiway turn, facing half pot", "river, checked to you, 3 players". Tonight he plays five of them and they show as pencil sketches. Next morning, the first Today spot he gets right sets off a quiet scratch of ink, and three rooms go solid. The map now shows what he has actually learned, not just what he did yesterday.
Grows from: The ledger's per-spot records and spot ratings (difficulty from miss rates, now shown only as one line on reveal), the Today set's "19 come back tomorrow", and the six stages. The ink is set by the first right answer on a later day (ROADMAP C: right-lately score on the stage goal, through spaced next-day retrieval)
Borrowed from: Hollow Knight, Cornifer sells only a rough outline of an area, and the rooms you walked are inked onto your map only when you rest at a bench with the Quill
First slice: Stage 1's spot families drawn as an outline grid on Progress, with pencil and ink states driven by next-day first-try results. No new grading.

## I-033 · Proof of the climb
**Which learner are you becoming** (stretch)
Pitch: His actual day-by-day rating is drawn over the frozen 60-day simulated learners (improver, stagnant, one-button, memoriser), so he can see which kind of learner his curve is following and when that learner passed each exam.
The moment: Day 12. The road shows a faint fan of paths, and his own line sits between "stagnant" and "improver". Under it: "Learners who climbed like you passed exam 1 by day 18. You're on day 12." The stage he is heading for now has a date on it, taken from the same simulation that set the rivals' numbers.
Grows from: tools/score/v9/proposal.json (the frozen climb gauge: per learner, its final rating with range and stage[] {pass, day}). road.js already takes the rivals' numbers from that same file. His own day series comes from the pc-rating-v1 log (day, r1). (ROADMAP C: days to each stage exit)
Borrowed from: Strava Fitness & Freshness: a curve he never logged by hand, read straight off data he already made.
First slice: On Progress's existing rating history chart, add the improver and stagnant learners' exam-pass days as two marks on the x-axis, and one line saying which one he is closer to today.

## I-034 · Proof of the climb
**Your climb in chapters** (stretch)
Pitch: Each time he passes a stage, his climb so far is cut into chapters. Each chapter is named from the leak he closed in it and told with the decision that moved his rating most.
The moment: The night Levi passes exam 2, the after-session moment turns into five swipeable cards: "Chapter 1: The Caller (day 1-19). You paid off every river. Biggest moment: the fold of top pair vs Carl, +31." Chapter 2 is named "Learning to fold", from the leak he closed. The last card shows the stage he just earned. Every word on the cards comes from his own record.
Grows from: The pc-rating-v1 log (rating.js since(), which already finds the biggest |r1-r0| move in a range), leakstate.js close dates, stage.js getStage() changes and exams.js passed weeks. Chapter breaks are the stage and exam dates. Names come from the leak with the most BB in each chapter, using leak-words.js leakSentence. (ROADMAP C: stage exits made visible)
Borrowed from: Spotify Wrapped 2024 "Your Music Evolution": the year is cut into phases, each named from what dominated it, one card per phase.
First slice: A node script that cuts a seeded profile's rating log at its exam dates and prints each chapter's top-BB leak and its biggest move, so the story can be checked before any screen is built.

## I-048 · Proof of the climb
**Spot Family Levels** (stretch)
Pitch: Each spot family ("top pair, 4 callers") carries a visible Familiar / Proficient / Mastered level that a bad table-hand result in that family knocks back one step for re-check.
The moment: The lost pot ends and a small chip below it reads "Top pair, many callers: Proficient -> check again." Not a punishment: the weekly check-up now carries two spots from that family. Weeks later, the chip turns Mastered after two clean check-up answers, and that is the moment he talks about.
Grows from: Concepts honest memory meters, spot ratings shown on reveal, the Ladder rungs and weekly check-up (ROADMAP B: Table Rating firms up from check-ups)
Borrowed from: Khan Academy mastery levels: a missed question in a later test drops a skill back a level
First slice: Define one family (top pair, 3+ players); tag its Ladder and check-up spots; level from the last 4 graded answers in the ledger; queue 2 spots into the next check-up on a table mistake.

## I-097 · Proof of the climb
**Your tamagoyaki** (stretch)
Pitch: The app names one multiway spot as your signature dish and keeps serving it for months, with one long tally of every try, until it finally says one sentence.
The moment: Three years on, every player can tell you their tamagoyaki. His was "one decent pair facing a big flop bet, 3 players", the exact chip from his first table hand. The tally reached 211 tries over five months, mostly at the table and some in Today. On try 212, the 20th unseen version in a row graded right at the table, the screen didn't throw confetti. It said "That's how it's made." and he screenshotted it.
Grows from: The top leak on Why you're losing ("You call flop and turn bets with no pair and no draw … Mistake in 16 of 28 spots like this") and the per-decision ledger (js/ledger.js), which already holds every try with its cost but never shows them as one long line (ROADMAP C: transfer, the top leak's cost per 100 at the table)
Borrowed from: Jiro Dreams of Sushi. Nakazawa made about 200 tamagoyaki before the first "this is how it's made", and it was one dish, one judge, one sentence.
First slice: A tally strip under the top leak showing every graded try at that spot family as a dot (green or red, with its BB), plus the one-sentence moment when the leak's existing "closes at 31 of 35" bar is met by table decisions alone.

## I-098 · Proof of the climb
**The sash turns over** (stretch)
Pitch: Every rung and leak you close is sewn onto a sash in the order you earned it, each holding the hand that earned it, and when you reach Stage 4 the sash turns over to show what each old badge means against good players.
The moment: Three years on, he scrolls his sash on a slow night: "Do not bluff calling stations, Jan 9, hand 412", "Fold one pair to big river bets from passive players, Feb 2". After Stage 4 he flips it, and each old badge has a back: "Against a balanced player this one turns over. Here is how often to bluff the river instead." He can't imagine the app without it, because it's the only record that remembers which night he became a different player.
Grows from: The leak-closed moment, the Ladder's passed rungs, the "Where it works, where it stops" fold-out on every rule card, and the Balanced rating track in js/rating.js that has no rated set yet (ROADMAP E: rungs with a written Balanced reading; ROADMAP F: closed badges revisited)
Borrowed from: The Scouts merit badge sash, where badges are sewn on in the order earned so the sash is the scout's history worn across the chest.
First slice: A sash screen built from existing pass and leak-closed events, in date order, each tapping into its hand replay. The back side starts with one badge, rung 9, and its Balanced reading.

## I-099 · Proof of the climb
**The blue card** (stretch)
Pitch: Each stage exam becomes a card of named requirements that get signed one at a time, the moment any table hand, drill or check-up proves one, and a partly signed card never expires.
The moment: Three years on, people remember checking the card after a session instead of dreading exam day: "Stage 3. Requirement 4: fold one pair to a big bet with two players behind. Signed Mar 14, hand 1,906, at the table." Two lines still sit blank. He knows which two, and he goes looking for them in his next session.
Grows from: The rating card line "Stage 2 next: 113 more hands, not losing big and pass exam 1 on a weekly check-up" and the frozen thresholds in js/exams.js, shown as a list of signed and unsigned requirements. The exam itself doesn't change (ROADMAP C: stage requirements signed with evidence, toward Stage 3)
Borrowed from: The Boy Scouts blue card. A counselor signs requirements one by one, and a partial card stays valid and goes with the scout to finish later.
First slice: Turn exam 1's existing conditions into a card of 3–5 requirements, each signed with the date and the decision that met it, shown in place of the one-line "Stage 2 next" sentence.

# leap

## I-131 · Proof of the climb
**A rank anyone can re-grade** (leap)
Pitch: Every stage he passes becomes a small proof file, holding the exact frozen exam spots and his answers, and any copy of the app can grade it again from scratch and get the same result.
The moment: Three years on, a guy at the Thursday game says he's "Stage 4 on the coach". Levi doesn't take his word for it. He scans the QR code on the other phone, his own app replays the 20 held-out spots offline, and two seconds later it shows "Crushing the loose table: confirmed. 17 of 20, cost 3.1 BB per 100, passed 9 Mar". Players say they can't imagine the app without it, because a stage stopped being a screen you were told about. It became a fact that anyone with the app can check, with no server involved.
Grows from: The exams frozen in js/exams.js and the weekly held-out check-up (~20 spots, no hints). The exam is deterministic, so the proof is the spot ids, the build hash of exams.js and his chosen actions, and checking it means grading the file again, not trusting a signature. Balanced and vs-this-table passes are separate proofs and never share a file. (ROADMAP B: exam passes that can be checked again from the stored answers)
Borrowed from: BJJ lineage. A belt means something because the promotion traces to a named instructor who saw you roll, and people ask "who promoted you?" Here the instructor is the frozen exam, and anyone can ask it again.
First slice: Export exam 1's pass as a JSON blob holding the spot ids, his actions and the exams.js hash. A node script grades it again and prints pass or fail with the BB cost. The QR code comes later.

## I-132 · Proof of the climb
**Promoted at the lineup** (leap)
Pitch: Stages stop having progress bars and countdowns. The coach watches his table play and promotes him at the end of a session, on its own judgment, and then shows him the three hands that convinced it.
The moment: Three years on, people tell this as the moment the app became a coach. A Tuesday, a normal session, nothing about exams on screen for weeks. He taps Next hand on the last hand and the after-session screen says "Stand up." Then: "Not losing. These three told me: hand 2,231, you folded one pair to the station's river raise; hand 2,240 ...". He had no idea it was close, and that is why it hit.
Grows from: The rating card line "Stage 2 next: 113 more hands, not losing big and pass exam 1 on a weekly check-up". It gets replaced by nothing at all. The js/exams.js thresholds stay frozen and are checked silently against the ledger's unassisted table decisions (assisted flag off), and the after-session moment shows the three ledger entries with the biggest rating moves (rating.js since()) as the reason. The thresholds don't change, only whether they are visible. (ROADMAP C: stage exits, judged from table play instead of from an exam sitting)
Borrowed from: BJJ promotions at the end-of-class lineup. There's no schedule and no checklist you can see, the coach calls your name, and the stripe or belt comes with a sentence about why.
First slice: Behind a setting, hide the "Stage N next" line and check exam 1 after each ClubWPT session. On a pass, show a "Stand up" card with the three ledger hands that moved the rating most.

## I-133 · Proof of the climb
**The apprentice tastes first** (leap)
Pitch: Before the coach grades a decision, he grades it himself (sure, unsure, or I think that was wrong), and the higher stages are earned by how closely his own judgment matches the coach's.
The moment: Three years on, a Stage 5 player plays a whole session with the coach set to Off. After each hand she taps her own verdict on each decision, and the app only reveals the grades at the end: "Your eye: 46 of 50 match the coach. You called 3 of your 4 real mistakes yourself." That match rate sits under her Table Rating as a second number, and players say that's the one they're proudest of. It's the one that comes with them to the real site, where the app isn't allowed.
Grows from: The orbit review's 90% calibration questions and their buried hit rate, the Coach setting (Always / After I act / Off), and the ledger's per-decision grades. The self-grade is stored next to the engine's grade and never changes it. (ROADMAP C: self-grade match rate as a stage requirement for Stages 4-5; ROADMAP E: ceiling stages measured by judgment without the coach)
Borrowed from: Sushi apprenticeship. The apprentice learns to taste and judge his own rice before the master does, because one day the master won't be standing there.
First slice: In Hand review after a session, add a three-button self-grade on each decision before its grade is revealed. Show "your eye matched the coach on X of Y" and how many of his real mistakes he caught himself.

## I-135 · Proof of the climb
**The away grading** (leap)
Pitch: Stage exams are held at a table of opponents he has never met, built from profile cards kept out of all his training, so a stage proves he can play poker and not just this one pool.
The moment: Three years on, "away grading" is a phrase people use. Levi sits down for his Stage 4 exam and every face is new: a 9-max table, a pool type he has met only in the Ladder, names that aren't on his 40-name roster. He wins 6 BB per 100 over the graded decisions, and the pass card says "Crushing the loose table, proved on strangers." Players say their earlier ranks felt like homework, and this one feels like a belt.
Grows from: The 51+ real ClubWPT profile cards behind the bots and the 40-name returning-regular roster (js/roster.js, pc-roster-v1). A frozen slice of cards gets held out from every training surface, the way the weekly check-up's spots are held out. The exam thresholds in js/exams.js stay the same. (ROADMAP B: rating measured on held-out opponents; ROADMAP C: stage exits that transfer)
Borrowed from: Belt gradings and open tournaments in martial arts, where you are tested against people from other gyms whose games you have never drilled against. Paired with the held-out test set from machine learning, the idea the check-up already uses.
First slice: Hold out 8 profile cards from the roster and the bot pool, and offer a 40-decision "away" session that grades like the check-up. Show his away cost per 100 beside his home cost per 100.

## I-136 · Proof of the climb
**The judge's chair** (leap)
Pitch: At the top stages the proof changes direction. He stops being graded and starts grading, marking the decisions in other players' hands, and his rank is how closely his marks match the engine's, in BB.
The moment: Three years on, the Stage 5 exam is a stack of 30 hands played by the bots: Cal's river call, Kim's flop check-raise, a casual's limp. He marks each decision right, small mistake or big mistake, and names the better play. The result reads: "You priced 26 of 30 within 2 BB of the engine, and you found Kim's only mistake." Players say this is when they realised they could see the game, not just play it.
Grows from: Hand replay and Hand review ("MISTAKES IN THESE 30, COSTLIEST FIRST"), the bot hands already dealt at every ClubWPT table, and the engine's EV per action for each decision. The grades he gives are stored on their own and never enter a grade of his own play or his Table Rating. (ROADMAP E: Stage 5 "Beats thinking players", the share of other players' mistakes priced within 2 BB)
Borrowed from: own
First slice: Take 10 finished bot hands from a session. For each one he marks the costliest decision and its grade, and the app shows how far his mark is from the engine's EV, in BB.
