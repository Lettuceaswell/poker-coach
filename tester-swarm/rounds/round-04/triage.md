# Round 04 triage: "Are the reasons clear?" (Today drills, Levi's real profile)

Date 2026-12-20 · snapshot 396585d3 on port 8794 · log only: nothing fixed.
Testers: T09 Vic, T10 Nate, T14 Ray, T19 Jess (new), T20 Hal (new) live on a copy of Levi's synced profile (111 spots over 2–4 days); T18 Dmitri and T17 Ortiz as wave-2 analysts over the logs and all 679 drill spots. All 7 on opus (Levi's call).
Raw: 127 findings (66 major, 42 minor, 19 idea) plus 137 "other observations" lines. After dedupe: 21 backlog items (10 DECISION, 11 AUTO, 1 PARK row grouping 6 ideas).

## Verdict
- Is the reason always there? Yes: every spot had a reason, a price, a NEXT TIME rule and BB values. No missing reveals.
- Is the reason clear? Often not. Hal graded 16 spots on "could a student rebuild the decision from the reason alone": mean 1.8/5. It was 2.4 on spots facing a bet and 1.0 on checked-to-you spots.
- Do reasons contradict? **Yes, systematically.** Every live tester independently hit the same four contradictions:
  1. A calling-station read sits over "worse hands rarely call a bet". All 5 live testers hit this; 36 spots in the pool.
  2. The BUT IF threshold changes for the same situation, including between a missed spot and the return spot meant to retest it. 4 testers; 27 of 66 situations, 404 spots.
  3. Opposite habit slogans run back to back ("loose players bet real hands" / "loose players bet weak hands"). 4 testers; all 4 big leak tags carry both.
  4. The same hand vs the same maniac is a call heads-up and a fold three-handed, and neither reason names the overcaller. 4 testers.
- Do they mislead? Yes. Jess's rule-transfer test: 21 predictions, 16 held, 5 broke, 3 of them silently. Every one of the 22 BUT IFs named only hand class. Ortiz's catalogue of 30 takeaways: 8 true, 10 incomplete, 4 coin flips taught as rules, 6 false or misleading, 2 never tested.
- **Root cause (verified in code by the lead):** the engine computes win %, read flips, fold sensitivity and a regulars re-ask for every spot. `tools/build-club-drills.js:205` stores only the finished text, so every drill reason is rebuilt from hand class plus pot odds (`js/postflop/poolbr.js:1459`: "No engine flips here … falls back to rule thresholds"; `js/decider.js:139` win = null). The "because" is a label chosen after the pick (decider.js:161-172 → reason.js:83-101). The BUT IF is "one hand class from yours" (decider.js:229-253). Levi's "inputs 1–9 vs input 10" can't appear because the inputs never reach the reason.
- Inputs that really decide (Ortiz's map, after hand class), in order: number of players / an overcaller, bet size, street, stack depth (SPR; 213 spots at SPR ≤ 1.5, named 0 times), who bet and whether he's passive, a four-flush board (23 river spots, named 0 times). Price is printed every time and decides least (prices bunch at 20–34%). Win % is printed 0 times in 679 spots.

## Lead verification
| Claim | Check | Result |
|---|---|---|
| RC1: engine outputs dropped (T18-1) | build-club-drills.js:198-205, poolbr.js:1455-1459, decider.js:139 | Confirmed |
| Multiway river one pair always folds while the BUT IF promises a call (T17-1) | corpus: river, 3+ players, facing a bet | Confirmed: medium 45/45 fold, strong 1/1 fold |
| Win % in reason text | corpus scan | 1 of 679 mentions a win % (T18 says 0 printed as "you have") |
| Size words disagree (5 testers) | club-lessons-ui.js:508 (0.4/0.6 cut points, pot before the bet) vs decider.js:141-142 sizeWord (toCall/(pot−toCall), overcallers counted as pot) | Confirmed: two scales plus the denominator bug |
| "(the bettor)" on the wrong seat | drill-reads.js:20 bettorOf = regex over the whole line | Confirmed |
| Unsure fallback over maniac/reg reads | drill-reads.js:18 UNSURE_WORDS fixed text | Confirmed |
| T14-10 "backwards" value-bet sentence | the sentence is baked in data by the tight-pool re-ask (mark-table-dep), not a template | **Partly rejected:** the sentence is the engine's own result, not backwards by construction. The contradiction with "worse hands rarely call" on the same screen stands (merged into B-269) |

## Items (new IDs B-261…B-281)

### DECISION — Levi decides (my pick marked ★)
| ID | Question | Options | Testers |
|---|---|---|---|
| B-261 | Keep the engine's facts on every drill spot (win %, read flips, fold sensitivity, regulars re-ask, posterior), so a reason can say what decided it? Requires a re-price of the pool (overnight). | ★a) yes, on the next re-price · b) only win % now, the rest later · c) no | T18 RC1 + every live tester's hidden-input findings (5+2) |
| B-262 | Show your win % next to the price on every facing-bet reason ("you need 23%, you have about 15%")? | ★a) yes, always · b) only behind More · c) no | T09-11, T14-2, T10-3, T10-12, T18-1, T17-6 |
| B-263 | How should the reason say what tipped it? (Levi's core ask) | ★a) one "tipped it" line from the engine flip ("the caller behind you turns this into a fold"), with the full input ledger behind More · b) the ledger up front (6–8 inputs, an arrow each, one marked) · c) twin contrast ("vs the spot it looks like, the difference is X") · d) a+c | T20-18, T10-17, T09-15, T17-13, T19-17, T14-23, T20-19 |
| B-264 | The BUT IF rule: where should its threshold come from? | ★a) only the real flip the engine found (any input: player count, street, stack, board, read); none when no flip exists · b) keep the hand-class ladder but fix it per situation · c) drop BUT IF | T10-1, T14-9, T19-1, T19-19, T20-2, T20-14, T09-7, T17-1, T17-14, T18-3, T18-4 |
| B-265 | Coin-flip and "close" spots (edge under ~1 BB, or overlapping bands): what rule do they show? | ★a) no DO/BUT IF; "either is fine, the edge is tiny" plus the BB · b) keep the DO, add "close" · c) as now | T14-17, T19-9, T09-16, T20-10, T17-8, T18-10 |
| B-266 | Habit lines and HINT slogans written per leak tag (opposite morals under the same tag): what happens to them? | ★a) built from this spot's pick and its computed cause · b) delete them · c) keep, and drop the opposite variants | T09-5, T10-6, T19-6, T20-6, T20-23, T17-4, T17-5, T18-7 |
| B-267 | Which inputs must the reason vocabulary be able to name? | ★a) Ortiz's map: number of players/overcaller, bet size, street, SPR, who bet and whether he's passive, four-flush/straight boards, draws · b) a smaller first set: players, street, SPR · c) leave it to B-263 | T09-3, T09-6, T14-13, T14-16, T19-3, T19-5, T19-7, T20-4, T20-5, T20-15, T20-16, T20-21, T10-2, T10-5, T10-15, T17-2, T17-3, T17-9, T17-10, T18-11 |
| B-268 | "Fixed it" is awarded on return spots that don't test the miss (a passive player's lead returns as a maniac's; a 3% price returns as 21%). How strict is a twin? | ★a) same street, player count, bettor type and price band, or no "Fixed it" · b) same leak tag only (as now) plus a "similar" label | T10-4 (+ T09-9, T19-11, T20-8 on its BB) |
| B-269 | "Depends on the table" (the tight/loose re-ask) contradicts the Decider on all 238 of its spots and drives the grade words (8 BB "Not a miss" vs 4.6 BB "Big mistake"). One source? | ★a) amber only when the engine's flip says the read decides, and its sentence says why (bluff vs value) · b) drop the tight/loose layer · c) as now | T10-9, T14-10, T14-11, T14-18, T20-7, T18-6 |
| B-270 | The unsure-read text "A guess: play him as the table average (loose and passive)" is printed over maniac and regular reads (228 spots). What should an unsure read say? | ★a) "Not sure yet: maniac 4 in 10, regular 3 in 10; the answer holds either way / flips if he's X" (needs B-261) · b) just drop the loose-passive line | T09-12, T10-14, T14-8, T14-12, T14-14, T20-22, T18-8 |

### AUTO — defect and fix both clear
| ID | Sev | Title | Root cause | Testers |
|---|---|---|---|---|
| B-271 | major | The size of the bet you face counts overcallers as pot, so a 76% bet reads "half-pot" and a 67% bet "small" (35 of 308 facing spots) | decider.js:141-142 `before = pot − toCall`; must subtract the callers after the bet | T18-5, T10-10, T14-20, T19-4 |
| B-272 | minor | Four bet-size scales disagree: the question (club-lessons-ui.js:508, 0.4/0.6), sizeWord (decider.js:113), fracWords (:323), shortAct (reason.js:70, "big" from 60%) | Fix: one size scale used everywhere | T09-10, T14-3, T20-9, T18 RC6 |
| B-273 | minor | "(the bettor)" tags a player who never bet | drill-reads.js:20 bettorOf is a regex over the whole line; use the Decider's bettor seat | T09-13, T10-14, T14-19, T20-12 (new angle on B-236/B-218) |
| B-274 | major | The fallback BUT IF names a class weaker than the hand held (24 spots), and "you hold nothing → fold" is printed on hands with a draw (16) | decider.js:307-315 ruleFlip borrows a generic `unless` without checking it against the hand; draws are not a class | T09-7, T19-2, T18-4, T18-11 |
| B-275 | minor | The "N players: someone often has it" LOOK AT chip appears on bet picks and monsters (87 spots), arguing against the answer | reason.js:496 fires on every spot with 3+ players | T09-14, T14-15, T19-15, T18 RC5 |
| B-276 | minor | Read evidence is circular: "mostly from betting the river" cites the very bet being answered (520 of 1,044 read whys use the current street) | poolbr.js:1255 keyAction includes the current decision's bet | T09-12, T14-4, T14-7, T20-11, T18-9 |
| B-277 | minor | The end summary lists a "Not a miss" under WHAT YOU MISSED, and once named a hand that wasn't played | today/club-lessons-ui summary filters on correctness, not the grade | T09-8, T19-14, T20-7 |
| B-278 | minor | The "Fixed it (+X BB)" amount doesn't match the spot's own BB | club-lessons-ui.js:256/366 sums a different number than the reveal's gap | T09-9, T19-11, T20-8 |
| B-279 | minor | An unscored practice return still ticks the "right" counter | — | T20-17 |
| B-280 | minor | "Fine, within 0.5 BB" next to a 0.6 BB gap; the reason compares with an option he didn't pick | rounding at the words vs the gate | T10-16 (cf. B-003 rule: price the chosen option) |
| B-281 | minor | A practice return is re-dealt as a different spot when the app reopens mid-session (reload = a new hand) | today session stores the item, not the dealt spot | T19-13, T10 (method note) |

### PARK
| ID | Title | From |
|---|---|---|
| B-282 | Ideas: keep my rulebook in the app (T19-18); tracker-style stats for what each type does in this spot (T14-21); name the villain range by category (T20-20, T10-19); a calibration nudge on call vs raise (T19-20); tap a LOOK AT chip to see which way it pushes (T10-18); Ortiz's teaching order (T17-12) | ideas |

## Existing items touched
New angles noted on B-014 (Why contradicts itself), B-238, B-250, B-228, B-215, B-133, B-190, B-236/B-218. They're cited in the rows above. The R4 root cause (RC1–RC3) explains why those kept coming back after their fixes: each fix patched a sentence while the inputs stayed missing.
