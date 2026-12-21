# Reasons v2 climb (lane L4: integration + climb), gauge v18-reasons

Branch `worktree-agent-a6586deafaf1e092b`. Gauge frozen (FROZEN.sha256 untouched; row X 0 on every run). One cause per swing; every run
is a full `score.mjs` in a systemd-run unit with the 80-screen anti-gaming capture (AG 80/80 on every run). Run files:
`tools/score/v18-reasons/runs/l4-*.json`.

## Swing ledger

| # | Run | What changed (one cause) | Before -> after |
|---|---|---|---|
| 0 | l4-s0-merged | Merge L0+L1+L2+L3 (LOG.md conflict only), copy the untracked .bin/.vis, re-bake (`add-drill-reads`, `bake-reasons` 788 of 797 rewritten, `rebuild-all-data --check` PASS) | baseline main: A1 0, C1 0, C2 0, C4 0, D 0, B 37/41/176/300/19/84/316/141 -> A1 100, A2 100, A3 100, every B 0, C1 99.0 (304/307), C2 100, C3 0, C4 100, D 51.0, G1 0 |
| 1 | l4-s1-ledger-words | C1: a win under 0.5% printed as "you win under 1%" (no number for the reader to check) -> "you win 0% (under 1 in 100)". D: the More ledger said each flip as "If X: call (the answer flips)", which names a real stored flip but in no claim form; each row is now one plain line, and a real flip on a non-close spot reads "now: fold, unless X (then call)" with `data-but-if data-input` (A1 checks it is backed). Close spots keep "(the answer flips)", no rule (C3). Table words per input (rowWords) | C1 99.0 -> 100 (307/307); A1 claims 761 -> 1156, all backed; D 51.0 -> 55.7; everything else held |
| 2 | l4-s2-ladder | Engine: the read and hand counterfactuals climb one more rung when the near change holds (read: the read's own second guess, then every other type; hand: two classes up/down). Facts re-filled with `build-club-drills --facts all` (147 s; picks untouched, so G1 still 3 logged re-price changes) and the check-up pool | D 55.7 -> 68.7; flipping rows: read 96 -> 293, hand 224 -> 425 (of 679); non-close spots with no flip ("nothing nearby") 237 -> about 130; A/B/C held |
| - | (dropped, not shipped) | Engine probe: a quiet board made scary (a third card of a two-flush suit he holds none of) | 246 new board rows, 8 flips: D +0.0 in the pair model; reverted (more ledger lines for nothing) |
| - | (probe, not shipped) | Stack x4 / x0.25 and size x0.25 / x2.5 ladders | +1.5 D in the pair model, and they would outrank the read/hand flips as "Decides it" (SPEC priority players > board > stack > size > read): a 4x-deep stack named as the decider over a real read flip. Not shipped |
| 3 | l4-s3-words | Lead's screenshot review: Decides row says WHY in table words ("Three hearts, none yours: a flush beats you.", "A maniac bets and raises lots of worse hands.", "One decent pair is too weak to bet here.", "3-way, someone more often has you beat."), the BUT IF under it carries the change (no repeat), read row moved behind More, one-line odds ("Win 17% · need 30%"), shorter More label | D 68.7 -> 68.7 (words only), A1 claims 1531, every other row held; first screen at 390x844 vs main on 6 spots: +53/+62/+54/+26/+53/+53 px (was up to +208 before this swing) |
| 4 | l4-s4-cls | Hand rows read their class from the label after the last colon ("a strong hand"), not from the hand's name ("... (two pair): a strong hand" read as very strong), so the backwards-hand filter judges the right class; one BB number per reason line (the swing's BB lives in the ledger) | D 68.7 -> 69.2; A1 claims 1569 all backed |
| 5 | l4-s5-final | Size BUT IF fits one phone line ("BB bets 11.5 BB instead"); re-bake; final run | all held: D 69.2 |
| - | (probe after the D ruling, not shipped) | Far pass on the ~130 "nothing nearby" spots: stack x4/x0.25, size x0.25/x2.5, a scary board on spots where hero has nothing | converted 5 of 130 spots to a flip; D on non-close pairs +0.1 in the pair model (83.6 stays); reverted, not worth a gauge swing |
| 6 | l4-s6-later | E item 1 (price vs pick contradictions): factsRules stores `later` (the pick's BB minus what the bare price says, from the option table) and the Odds row says it in words when price and pick disagree ("Win 22% · need 30%, but the money you win on later streets makes the call worth it"; fold side: "but later bets cost you more than you win", river multiway "raises behind you cost more than you win") | all held: A1 1569, A2 5280, A3 7966, C 100/100/0/100, D 69.2 (83.6 non-close), AG 80/80 |
| 7 | l4-s7-close | Reveal words only (js/reason.js), the lead's E/F notes: (E5, top) a close spot says what tips it, from its first real stored flip in SPEC order ("Close: either is fine (1.5 BB): calling and raising are about even. It tips to raise if CO were a casual player (a casual player calls with fair hands, so betting gets paid).", or "Nothing nearby tips it either way."), no rule form; (F c) a read flip gives its direction's reason (READ_WHY: "a nit only continues with strong hands, so you are behind when he does" vs "a nit folds everything but strong hands, so a bet takes the pot"); (F b) a checked-to "nothing nearby" names the separator ("you beat 84% of the hands that call your bet" / "a bet gets called by hands that beat you 49% of the time"); (E4) ledger rows say the change in plain words ("still fold, by about 3 BB" / "Calling then wins, by about 10.7 BB" / "about even"), the hook keeps only the direction arrow, swingBB stays in the data. After the run: a board tip with no reason in it drops the restated board fact | all held: A1 1569, A3 7966, C 100/100/0/100, D 69.2, AG 80/80; A2 100% on 1274 numbers (was 5280: the ledger hooks no longer print a swing BB, by the lead's item 4) |
| 8 | l4-s8-noise | Engine (js/postflop/poolbr.js), facts re-filled (drills 316 s, check-up 171 s; picks untouched): (E3) every counterfactual re-asks on 3 seeds against same-seed bases; a flip counts only if it flips on all 3, the swing is the mean, `band` holds min..max, a band crossing zero is dir 'none' ("no clear push"); (E6/E21) a board swap keeps his own made hand; (E23) a hand flip skips "a draw" when he already holds one; (E7) reads print 1..9 in 10 (no "10 in 10"); (E2) vsCall stores worseFold / betterRaise | flips 1081 -> 842 (239 single-seed flips were noise); A1 claims 1569 -> 1402, all backed; A3 7948 rows; D 69.2 -> 65.5 (non-close 83.6 -> 80.8): the honest cost of dropping noise flips; every A/B/C row held, AG 80/80. Found after the run: decider.applyFacts dropped the two new vsCall fields, so the E2 words did not show yet (fixed in s9) |
| 9 | l4-s9-labels | Words: (E2) a check while beating most callers says what the bet runs into ("but the hands that beat you raise 4 times in 10" / "but 9 in 10 of the hands you beat fold to a bet"), on the If-you-bet row and in the reason line; (E7) 113-135% bets read "a bit over the pot"; a hand example names what it makes ("a strong hand like 7♠K♥ for three kings", draws as "for a flush draw", plain high cards unnamed); (E8) a call whose runner-up is a raise says "you win more often than the price asks, and no change we tried makes raising beat calling" | all held vs s8 (A1 1402, D 65.5) |
| 10 | l4-s10-final | Height trims after phone shots (spot 15 was +242 px vs main): the close NEXT TIME line no longer repeats the tip (the Close row has it); a close row with a tip drops "X and Y are about even" (the header names both); a hand tip drops its why (the made hand is named) Then the If-you-bet extra line shortened ("The hands that beat you raise 4 in 10."). Every spot's reveal fits 390x844 with Next visible; vs main: +48/+112/+53/+83/+28/+83/+75/+53/+49 px on spots 0/15/19/34/37/78/127/322/470 (shots in research/reasons-v2/l4-shots-ef) | AG 80/80, X 0, A1 100 (1402), A2 100 (1274), A3 100 (7948), B1-B8 0, C1 100, C2 100, C3 0, C4 100, G1 0; D 65.5 (80.8 non-close) |
| - | (lead review of l4-s10-final) | E 2.93 -> 3.30 (3.33/3.20/3.23), F 75% held, 4 silent (H04 H12 H15 H16) | second list, items 1-10 |
| 11 | l4-s11-words | Reveal words: (2) a ledger row that does not flip shows no direction arrow ("· holds"), and says "still bet, by more/less (about N BB)"; (5) hand examples name the made hand first ("J♦K♣ for top pair, good kicker"), strong classes are "not enough to bet" not "too weak", the maniac reason with no bet to him is his calls, the table-of-regulars reason on a hand callers beat; (10, H17) a hand-class verdict names the other input pushing hardest ("...strong enough to bet here, with 90.5 BB deep"); (6) the "Depends on the table" note names one input, the Decides row's own when it flips to his play; (7) a miss shows the flip to HIS play ("Calling would be the play if HJ bets 6.5 BB instead." / "No change we tried makes folding the play here.") | A1 99.1 (13 two-input notes unparsable): fixed in s12 by one input per note; rest held |
| 12 | l4-s12-wide | Engine + re-fill: (1) the hand ladder runs to the end of the class list (2..6 classes) when the near change holds, so a clear spot shows the smallest hand change that flips it; when nothing flips, `reach` keeps the farthest tried ("Even with no pair (like 8♦A♣), betting stays the play."); vsCall stores the next smaller size's shares ("Bigger than betting two thirds of the pot: about as many worse hands still call (84% vs 83%), so each call pays more") | flips 842 -> 1011 (hand 375 -> 544); D 65.5 -> 70.6 (non-close 84.2); B2 3 (a "flush draw" in a hand example parsed as a flush): fixed in s13 (no article on draws) |
| 13 | l4-s13-cards | (3) the habit card follows the numbers: plain price rule only when the price alone gives the pick, else the later-streets rule; the Odds row says the later streets' BB ("(about 1.2 BB less than the bare price)"); (8) a monster that callers beat 35%+ of the time names the board danger instead of "a monster" ("Flush, king high (four hearts on board: one heart makes a flush, and higher ones beat yours)"); (9) a multiway pair that continues says so and what a weaker class does ("3-way, one decent pair still wins more often than the price asks; with a weak pair it would fold"); (E19) bottom pair is "a weak pair" in the habit line | all at bar, D 70.6 |
| 14 | l4-s14-numbers | (4) 12 spots with under 5% of the pot behind are withheld from serving (E17: 3 BB behind a 317 BB pot; `tools/reasons-v2/withhold-shallow.mjs`, still in the data so G1 keeps their picks); the stack row says when his stack is bigger than what can go in ("You have 70 BB, but only 18.5 BB can still go in"); swings say what they compare ("Calling then wins, by about 27.3 BB over folding, in a 22.5 BB pot"); "by more/less" only when all 3 seeds agree | served 660 -> 655; all at bar, D 70.7 |
| 15 | l4-s15-final | (10) a read flip names what else pushes on this spot ("A nit only continues with strong hands, so you are behind when he does; here, 4 BB to call."). Height trims after phone shots: the size line moved behind More, the miss note hides when the Decides row's BUT IF already shows the same flip. Phone first card vs main on spots 0/15/19/34/37/78/127/322/470: +48/+112/+75/+105/+97/+105/+97/+53/+75 px; every reveal fits 390x844 with Next visible | AG 80/80, X 0, A1/A2/A3 100, B 0, C 100/100/0/100, G1 0; D 70.7 (84.6 non-close); served 655 |

## D: the bar is not reachable honestly (case for the lead; family D stopped here)

D counts twin pairs (same street, facing or not, hand class within one step, opposite kinds of play) where a reveal makes a **backed**
claim on an input whose value differs. Split of the 10,939 pairs by what the two spots are allowed to say (l4-s5-final export,
using the frozen gauge's own `decides` / `butIfs` / `claimBacked`; `node tools/reasons-v2/d-split.mjs`, reproduces 69.2%):

| Pair kind | Pairs | Separated | |
|---|---|---|---|
| flip + flip | 4,693 | 4,135 | 88.1% |
| flip + nothing nearby | 1,798 | 1,383 | 76.9% |
| close + flip | 2,816 | 2,053 | 72.9% |
| close + close | 475 | 0 | no claim allowed on either |
| close + nothing nearby | 1,044 | 0 | no claim allowed on either |
| nothing + nothing | 113 | 0 | no claim allowed on either |
| **all** | 10,939 | 7,571 | **69.2%** |
| both non-close | 6,604 | 5,518 | 83.6% |

- **1,632 pairs (14.9%) can never be separated without breaking another bar.** On a close spot SPEC rule 4 and C3 forbid a DO / BUT IF,
  and A3 forces `tipped = null` (so no "decides it" line can be backed). On a "nothing nearby" spot SPEC rule 3 forbids a BUT IF (no
  input flips). So D's ceiling under the SPEC is 85.1%, below the 90% bar, even if every other pair separated.
- 40% of all pairs (4,335) have a close spot in them: close spots sit on the line between two plays, so they are exactly the spots that
  have opposite-play twins. A pair where one side is "either is fine (0.4 BB)" is not a contradiction a student has to resolve.
- What would be honest instead (for the lead to rule on, not done here): count D over pairs where neither spot is close (83.6% now), or
  credit a close spot's "either is fine" as separating its pair. Neither is a change I can make (frozen gauge).
- Engine routes tried: the read/hand ladder (+13.0, shipped), a scary-board counterfactual (+0.0, dropped), farther stack/size rungs
  (+1.5 in the pair model, would make a 4x-deep stack the "decider" over real read flips; not shipped).

## Final table (l4-s5-final vs bars)
| Row | Baseline main | Final | Bar | |
|---|---|---|---|---|
| AG | 80/80 | 80/80 | 80/80 | PASS |
| X | 0 | 0 | 0 | PASS |
| A1 backed claims | 0% | 100% (1569/1569) | 100% | PASS |
| A2 numbers | 100% | 100% (5280/5280) | 100% | PASS |
| A3 facts sane | 0% | 100% (660/660 spots) | 100% | PASS |
| B1-B8 | 37/41/176/300/19/84/316/141 | 0 each | 0 | PASS |
| C1 win+need facing | 0% | 100% (307/307) | 100% | PASS |
| C2 tipped / nothing nearby | 0% | 100% (507/507) | 100% | PASS |
| C3 close spots with a rule | 153 | 0 of 153 | 0 | PASS |
| C4 ledger | 0% | 100% | 100% | PASS |
| D twin separation | 0% | 69.2% (83.6% of non-close pairs) | >= 90% | FAIL: ceiling 85.1% under the SPEC, see above |
| G1 picks | 0 | 0 unlogged (3 logged re-price) | 0 | PASS |
| E, F | pending | packets in runs/l4-s5-final/packets | 4.0 / 90%+0 | lead runs reviewers |
