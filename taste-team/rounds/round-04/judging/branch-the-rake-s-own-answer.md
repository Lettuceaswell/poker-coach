# Branch: The rake's own answer

# next

## I-345 · The rake's own answer · reached independently by 2 people
**The Rake Shadow** (next)
Pitch: On a library flop that was also solved without rake, the reveal shows the no-rake answer faint behind the real one, so he sees what a solver set to the wrong rake would have told him.
The moment: The reg faces a 2/3-pot c-bet in a single-raised pot. The answer reads "Fold 38%", and behind it in grey: "without ClubWPT's 5% cap 6 BB rake: fold 36%". He realises his own solver has been quietly playing a different game from the one he sits in.
Grows from: the v1 library files still on disk in data/club-flop-lib/3053ff41/ (solved unraked, out of the manifest) overlapping about 430 (line, flop) pairs with the raked v2 files, and tools/solve9/rake-compare.js, which already measured the shift (folds facing 66% +1.7 to 2.0 points, stabs -1.5); every v2 stamp carries rake {pct 0.05, capBB 6} (ROADMAP D: flops showing a rake shadow, of ~430) · COMPARISON "Rake structures"
Borrowed from: own
First slice: A build step that writes the v1 mix for the overlapping pairs into a small side file; the reveal shows one grey "without rake" line on those flops only.

## I-353 · The rake's own answer · reached independently by 2 people
**Raked Out** (next)
Pitch: A spot where the solver line wins before rake and loses after it gets its own stamp and the answer "fold: the rake eats it."
The moment: He calls a flop bet with a hand the $200 solver would happily continue. The reveal says "Wins 0.6 BB before rake. The 5% rake takes 0.9. Fold." He had never seen that on a solver, because theirs ignore ClubWPT's cap. He tells his home-game friend this one.
Grows from: The rake-aware ClubWPT flop library (5% cap, stamped overnight solves) and its raked/unraked solves (ROADMAP A: answers he can trust; COMPARISON row "Rake structures")
Borrowed from: Syzygy's "cursed win": a position that wins on paper and is drawn by the rules of the room.
First slice: Flag library nodes where the best action's EV flips sign between rake=0 and rake=5%, and show the one-line stamp on the reveal for those.

# stretch

## I-397 · The rake's own answer
**One Library Per Stake** (stretch)
Pitch: The PC solves the flop library again at each ClubWPT stake's rake cap, so the answer he sees is the one for the stake he plays, and moving up shows him which spots change.
The moment: Levi has played 0.05/0.10 for two months and is eyeing 0.20/0.50. He flips the stake in the Spot library and a short list appears: "At 0.20/0.50 the house takes at most 4 BB, not 6. 11 of your Ladder spots change: in the big blind you call the 66% bet with more hands." His $200 tool has one rake setting per site; this one tells him what moving up changes before he sits down.
Grows from: RAKE_CAP_BB = { micro: 8, low: 6, mid: 4 } and settings.stake in js/app.js (the live table already changes its cap with the stake, app.js line 996), while every v2 flop file's stamp.rake.capBB is 6 and data/preflop-8-pool.stamp.json says stake "0.05/0.10"; tools/solve9/rake-compare.js already diffs two library dirs by (line, flop) (ROADMAP D: stakes with their own flop library, of 3) · COMPARISON "Rake structures"
Borrowed from: own
First slice: One night re-solves one line (BTN-BB-SRP) at capBB 4 and capBB 8 into their own spec dirs; run rake-compare.js across the three caps; show "spots that change at this stake" in the Spot library for that line only.

# leap

## I-398 · The rake's own answer
**The No-Rake Room** (leap)
Pitch: The app opens a second room, a home game with no rake, served by the unraked v1 flop library already on disk, so his home-game friends get their own honest answers and both rooms show where the house changes the game.
The moment: Friday night Levi's friend Jake, who only plays the kitchen-table game, installs the app and picks "Home game, no rake". On 9-6-3 he calls a flop bet and is graded right; Levi, in the ClubWPT room, folds the same hand and is graded right too. They hold the phones side by side and the difference has a name on both screens: "the rake".
Grows from: data/club-flop-lib/3053ff41/ (v1: 2,556 unraked files, out of the manifest since CACHE v60), the Game constructor's rake = null default in js/engine.js (the 6-max table already plays unraked), and manifest.json's single spec8 pointer; the room would be one more field on each ledger row so rooms never mix, the same way Balanced and vs this table don't (ROADMAP F: rooms a player can pick, of 2) · COMPARISON "Rake structures"
Borrowed from: PokerStars Home Games: a private club with its own settings and its own leaderboard, living inside the same client as the real-money tables.
First slice: A hidden setting that points the flop-lib loader at a manifest rebuilt over 3053ff41 and sets the table's rake to null; tag each ledger row with its room; one screen shows the same flop answer in both rooms for the ~430 pairs both libraries share.
