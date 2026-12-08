# Round 02 — Triage

Runs: 24 planned in ROUND-02-PLAN.md (T00-T + 11 Wave A, 12 Wave B) · Reported: 24 findings files · Blocked: 0. The brief to this triage said 25 runs; only 24 runs exist in the plan and on disk.
Raw findings: 257 numbered (+4 unnumbered ideas: T04-B2-idea-1, T04-B2-idea-2, T08-D2-idea, T05-S-idea) · Group clusters: 128 (G1 36, G2 35, G3 57) · After cross-merge: 99 new items (B-096…B-194) + 6 existing rows reopened (2 regressed, 4 partial) + 4 existing parks extended · Dropped: 8

Buckets (new): AUTO 66 · DECISION 27 · PARK 6. Severity of new items: major 33, minor 63, idea 3, blocker 0.
Pinned (fix first): regressed B-007, B-014; then B-096…B-103 (see backlog Order line). Regressed: B-007, B-014. Partial: B-004, B-030, B-035, B-061 (plus B-025 from R1).
Rule for split raw IDs: T00-R-2 maps to B-035 (equity clause) and B-096 (Hand 184 fold pick, V5 sub-question); T02-L-1 maps to B-110 (handClassOf) and B-127 (rung example). Each is counted once in the raw total.

## Dedupe map (B-ID → group cluster IDs)

| B-ID | Bucket | Group clusters | Raw IDs | #testers | ROI | Title |
|---|---|---|---|---|---|---|
| B-096 | DECISION | G1-01, V1, V5 (Hand 184) | T10-P-1, T10-W-8, T09-O-4, T10-P-9, T00-R-2 | 4 | pinned (3) | ClubWPT bots and the "vs this table" model fold far too much on the turn |
| B-097 | DECISION | G2-01, G3-03, V6 | T09-E2-1, T09-E2-2, T09-E2-3, T09-E2-10, T12-E2-6, T12-A2-15, T11-D2-1, T11-D2-2 | 4 | pinned (3) | The light-call leak is one-sided: only fold-is-right spots are chances, so blanket folding aces and closes it; over-folds book to the wrong leak or none; its drills are all Fold |
| B-098 | DECISION | G1-02 | T10-P-8, T10-P-4, T00-T-1, T09-O-3 | 3 | pinned (4.5) | Trust gate is one-sided: river folds can be graded right but never wrong; multiway turn bets are withheld while the same bias on multiway flops/rivers is graded red |
| B-099 | DECISION | G1-08 | T10-W-7 | 1 | pinned (1.5) | Graded table mistakes that fit none of the 7 leak types vanish: Progress says "100% right, 0.0 BB lost" on a night with an 8.2 BB Mistake chip |
| B-100 | DECISION | G2-03, LEAD #2 | T09-E2-5, T11-E2-2, T12-E2-4, T13-R-7, T12-E2-16 | 4 | pinned (12) | A leak whose first 20 chances were ~50%+ right can never close, yet its row says "closes at 80% over your latest 20" |
| B-101 | AUTO | G1-10, V2 | T04-B2-1 | 1 | pinned (1.5) | An off-tree bet is graded as the nearest solver size: a 1 BB min-bet is priced as "All-in 39.2" (38 BB of fake leak cost) or called Best vs a 33% bet |
| B-102 | AUTO | G2-02, G1-09 | T09-E2-9, T13-R-1, T12-E2-7, T11-E2-13, T12-A2-13, T10-W-1 | 6 | pinned (15) | Progress headline is the latest day only under an all-time caption ("50%, 2 days, 114 graded spots" was tonight's 14 spots); sparkline weights a 4-spot day like a 127-spot day |
| B-103 | AUTO | G2-04, G1-04 | T09-E2-7, T12-E2-8, T13-R-3, T12-A2-8, T10-W-2, T10-W-3 | 5 | pinned (15) | The "before" in before -> now keeps moving (43% -> 47% -> 53%) and can flip to "worse" with no change in play; price is all-time only |
| B-104 | AUTO | G3-02, G2-12 | T08-D2-1, T11-D2-10, T02-L-13, T06-D-1, T12-A2-3, T03-W-3, T12-E2-13, T09-E2-14, T12-A2-12 | 8 | 15 | The pinned Next/Finish bar covers the verdict, reason and BB after answering; landscape answer buttons cover the question |
| B-105 | DECISION | G2-05, G3-40 | T12-E2-12, T12-A2-5, T03-W-4, T03-W-1, T08-D2-9 | 4 | 12 | After the warm-up (and after table hands) home's one big button still says "Start" and runs another warm-up; the table is never promoted |
| B-106 | AUTO | G2-16, G3-16 | T13-R-9, T03-W-2, T13-R-8, T06-D-4, T08-D2-7, T11-D2-11 | 5 | 10 | The set's "item N of M" grows with every miss (1 of 13 -> 17 of 17) and the minute estimate ignores returns |
| B-107 | AUTO | G1-03 | T10-W-4, T04-B2-8, T01-A2-1 | 3 | 9 | The decision that ends his hand (any fold, a river or all-in call) never shows its grade at the table |
| B-108 | AUTO | G1-05, G3-25 | T09-O-7, T01-A2-4, T02-L-6 | 3 | 9 | Answer shown before he answers on new surfaces: orbit calibration and Today placement print the method and a worked example with the answer's own numbers; Ladder rung 1's worked example is drill 6 |
| B-109 | DECISION | G1-15, G2-21, G3-19 | T04-B2-3, T09-O-14, T12-E2-10, T04-L-8 | 4 | 8 | Tier colour doesn't follow BB or pot: 0.5 BB red while 0.8 BB is "Good", 1.1 BB red vs 2.8 BB amber, 2.5 BB lost in a 3.5 BB pot only "Close"; warm-up miss list unsorted. Reopens B-004 |
| B-110 | AUTO | G2-20, G3-01 (part 2) | T09-E2-12, T02-L-1 | 2 | 6 | Board-only made hands are classed as one pair: a wheel or a board flush where hero pairs a board card counts as "medium", so thin-value items and live leak chances say "bet, worse hands call" |
| B-111 | AUTO | G3-08 | T02-L-5, T04-L-9 | 2 | 6 | Ladder rung 3 drills: always Check scores 8 of 8; the first bet answer appears only in the checkpoint |
| B-112 | AUTO | G2-15 | T12-E2-9, T13-R-10, T11-E2-7 | 3 | 6 | The same warm-up has two scores (end screen "5 of 13" vs Progress "8 of 12"); a set with a missed preflop item reads "7 of 7 (100%)" |
| B-113 | AUTO | G3-15 | T02-L-9, T04-L-15, T06-D-6 | 3 | 6 | Ladder end screens (drills done, checkpoint fail, Stop) list no misses and no BB |
| B-114 | DECISION | G1-14, G3-31 | T04-B2-7, T09-O-8, T09-O-15, T07-C2-2, T07-C2-3 | 3 | 6 | A Hands row prices only the worst single step at the final pot and street; a preflop fold shows others' "Pot 171 BB, turn" with +0.0. Reopens B-046 (c) |
| B-115 | DECISION | G2-10, G3-24 | T12-A2-6, T12-A2-7, T12-A2-4, T03-W-7, T13-R-12, T11-E2-9, T11-E2-8, T11-D2-13 | 5 | 5 | ClubWPT "Why you're losing" leads with a 2-hand unpriced preflop habit; the priority postflop leak is only a button label; home postflop card can't be tapped; a postflop set's "Leak card" opens the preflop page |
| B-116 | DECISION | G3-10 | T04-L-13, T08-D2-11, T11-D2-4, T04-L-16 | 3 | 4.5 | Ladder rungs 5-6 "LOST money in the simulation: unproven" still gate progress, count toward "every rung passed", and grade thin-value checks as mistakes |
| B-117 | AUTO | G1-13 | T04-B2-4, T10-W-6, T04-B2-5 | 2 | 4 | "Safer pick" wording is backwards for a Check ("yours is worth more ... but risks more"), and a "safer" bet sits below the check row |
| B-118 | AUTO | G1-16 | T04-B2-6, T09-O-12 | 2 | 4 | One step, different BB numbers ("about 4.3 BB worse" vs "cost 4.4 BB"); replay prices Close rows but not Mistake rows |
| B-119 | AUTO | G1-32, G3-29 | T09-O-9, T07-C2-1 | 2 | 4 | Folding KK preflop: replay shows MISTAKE (Balanced) but the Hands row says "not graded" and Mistakes/Clean file it under Clean |
| B-120 | AUTO | G2-13 | T13-R-2, T11-E2-10, T11-E2-15, T11-E2-6 | 2 | 4 | Stats and Leaks mislabel scope: lifetime rows under "THIS TABLE", "739 of 739 count" while 219 were ungraded, leak prices with no n |
| B-121 | AUTO | G2-14 | T12-E2-1, T12-E2-2, T11-E2-11 | 2 | 4 | Leak-closed moment headlines the fault sentence in present tense, has no BB and no "vs this table" tag |
| B-122 | AUTO | G2-17 | T12-E2-3, T09-E2-4 | 2 | 4 | The light-call "you called 5 of 8 ... could not pay for" line sits under the NEW top leak right below "Leak closed", with no time frame |
| B-123 | DECISION | G1-17, V3 | T06-B2-3, T08-B-1 | 2 | 4 | Fold gesture: swipe-up folds even when Check is free (graded Mistake); facing a bet fold is swipe-only and a short flick fails silently; hero cards have no aria name |
| B-124 | DECISION | G1-18 | T06-B2-4, T04-B2-idea-2 | 2 | 4 | The primary Bet/Raise button defaults to Min (1 BB into 17 BB), so a hurried tap makes a tiny bet that is then mis-graded (B-101). Reopens SPEC:172 |
| B-125 | DECISION | G3-18 | T02-L-10, T04-L-12 | 2 | 4 | A constant answer lands exactly one under the checkpoint bar (5 of 8, bar 6) on rungs 1, 4, 5, 6 |
| B-126 | AUTO | G2-06 | T11-E2-3, T09-E2-16, T11-E2-4, T11-E2-14 | 2 | 3 | Graded-spot totals go DOWN as he plays (195 -> 181), day 1 of the trend is rewritten, "Last 30 days (400 hands)" is really the last 400 hands |
| B-127 | AUTO | G3-01 | T02-L-1, T04-L-1, T04-L-2, T04-L-4, T04-L-5, T04-L-7, T04-L-10 | 2 | 3 | Ladder examples and items contradict their rung text: a board-flush chop as the "thin value" example, an all-in as the "call down" example, TPTK folded under "worth a raise" |
| B-128 | DECISION | G1-06, G3-36, LEAD #3 | T09-O-1, T09-O-2, T05-S-1 | 2 | 3 | Orbit review never opens at ClubWPT (even with the setting On), and ClubWPT "orbits" are blocks of 8 hand numbers that span tables; the Orbit/Calibration switches do nothing there. Reopens B-026 |
| B-129 | DECISION | G2-08 | T11-E2-5, T09-E2-15 | 2 | 3 | The top leak's price and #1 rank can rest on one hand (43.5 of 105.8 BB at n=24), and that hand has aged out of storage |
| B-130 | DECISION | G2-18, G3-11 | T13-R-4, T13-R-5, T11-D2-5, T11-D2-6 | 2 | 3 | Due reviews pile up faster than sets serve them (8 -> 22 -> 46 -> 59 due); yesterday's miss waits behind older reviews |
| B-131 | DECISION | G3-12, G2-33 | T11-D2-3, T12-A2-11 | 2 | 3 | The Ladder has no rung for his top leak (calling flop/turn bets too light); home Ladder points at river folds |
| B-132 | DECISION | G3-13 | T07-C2-5, T07-F3-9 | 2 | 3 | Four "BB lost per 100" figures for one player (932.5 per 100 spots, 508.7 per 100 decisions, 566.3 per 100 graded spots, 666.5 per 100 hands) |
| B-133 | AUTO | G3-04, V4 | T08-D2-3 | 1 | 3 | Drill prompt sizes a faced bet against a pot that includes later callers: "small, 25%" when it was 50% |
| B-134 | AUTO | G1-07 | T10-P-2 | 1 | 3 | With "After I act", a Why opened for the last decision swaps to the NEXT decision's answers while he decides, and that decision isn't marked Assisted |
| B-135 | DECISION | G3-09 | T11-D2-7 | 1 | 3 | The light-call hint says "work out the price and how often you win", but the reveal never shows either number. Narrows B-035 |
| B-136 | DECISION | G2-11 | T09-E2-6, T12-E2-11, T12-E2-15, T11-E2-12, T09-E2-8 | 3 | 3 | Closed-leak lifecycle is thin: reopens silently, close forgotten after Start, no "still closed" check-in or delayed re-test; Analysis ranks the closed leak 2nd at lifetime -388.9 |
| B-137 | AUTO | G3-20, G2-32 | T06-D-2, T06-D-3, T13-R-11 | 2 | 2 | Leaving a set early loses it: the back arrow closes with no summary, a reload restarts Today at item 1 though answers were scored, and "Last set" skips partial sets silently |
| B-138 | DECISION | G3-17 | T02-L-3, T04-L-11 | 2 | 2 | A failed checkpoint's retry serves 7 of the same 8 items with answers already shown |
| B-139 | AUTO | G1-20 | T09-O-6, T09-O-13 | 1 | 2 | Orbit-review verdict states a rule whose numbers say "call" (need 25%, had 31%) then says fold; builds a raise rule from the call price |
| B-140 | AUTO | G1-23 | T10-P-3 | 1 | 2 | An Estimate spot's Why opens "Your decision is graded and counted" then says "It does not count" |
| B-141 | AUTO | G1-24 | T10-P-6 | 1 | 2 | Chip's hand name drops the draw ("second pair" for second pair + nut flush draw), so a jam looks crazy |
| B-142 | AUTO | G2-19 | T11-E2-1 | 1 | 2 | Progress colours one-answer swings as better/worse (8/12 -> 7/12 red) |
| B-143 | AUTO | G2-22 | T12-A2-14 | 1 | 2 | Warm-up miss list opens without the board or hole cards |
| B-144 | AUTO | G3-21 | T11-D2-15 | 1 | 2 | The same top-leak spot (5h Jc on 2c Ac Kh) is dealt as a new item in most sessions across days |
| B-145 | AUTO | G3-23 | T11-D2-8 | 1 | 2 | The Why calls ten-high or a gutshot a "medium hand" (69 baked copies) |
| B-146 | AUTO | G3-26 | T02-L-7 | 1 | 2 | Rung 3 drills reuse rung 2 items, including an off-shape river spot in the "multiway flop" rung |
| B-147 | AUTO | G3-27 | T02-L-4, T02-L-8 | 1 | 2 | Rung text gaps: rung 1 "sets still call" while the sets dealt are the nuts (raise); rung 3 "you raised and two or three called" over limped 4-5 player items |
| B-148 | AUTO | G3-28 | T06-D-5 | 1 | 2 | Warm-up size follows tap speed with no floor: after a mashed day it serves 30+ spots and still says "about 5 min" |
| B-149 | AUTO | G3-30 | T07-C2-9 | 1 | 2 | "Clean" filter includes ungraded hands |
| B-150 | AUTO | G3-32 | T07-C2-6, T07-C2-7 | 1 | 2 | Report and Stats counts don't reconcile (72% vs 67% on the same 60 decisions; 245 + 60 vs 267) |
| B-151 | AUTO | G3-33 | T07-C2-10, T07-C2-11, T07-C2-13 | 1 | 2 | Review is hard to study from: cards lack hole cards, board and units; "costliest first" covers only the last 30 decisions |
| B-152 | AUTO | G3-34 | T05-D-1 | 1 | 2 | The Play tile shows ClubWPT's result under "6-Max Cash", then mixes both games after a Game switch |
| B-153 | AUTO | G3-35 | T05-D-4, T05-D-7 | 1 | 2 | A restore that drops a whole game's history (187 ClubWPT hands) gets the same calm question; nothing keeps a copy |
| B-154 | DECISION | G1-19 | T08-B-3, T08-B-2 | 1 | 2 | The verdict line with the BB cost is the smallest, dimmest text on the table (13.5 px grey) |
| B-155 | DECISION | G1-26 | T06-B2-5 | 1 | 2 | One stray tap on his seat box turns Coach on, so the following hands silently count as Assisted. Reopens B-013 |
| B-156 | AUTO | G1-29 | T01-A2-5, T08-B-7, T08-B-6 | 2 | 2 | Table layering: bet chips drawn over the Why sheet, Paper look clips the swipe hint, size chips 2 px into the action row |
| B-157 | AUTO | G2-24 | T13-R-16, T12-A2-2 | 2 | 2 | One session, three names: "Warm-up" card, "Today" counter, "Warm-up done" |
| B-158 | AUTO | G2-25 | T12-E2-14, T03-W-6 | 2 | 2 | Hand-end win chip shows the gross pot in gold (+10 BB, net +7) and covers the winner's cards |
| B-159 | AUTO | G2-26, G3-39 | T12-A2-9, T11-D2-12 | 2 | 2 | Drills tile keeps "N due today" after a set cleared them, until reload |
| B-160 | AUTO | G3-14 | T04-L-3 | 1 | 1.5 | Same rung-6 spot (9h9s on Ad8s4c2h6d vs a maniac) is "Fold, calling costs 11 BB" in a drill and "Call +34.5 BB" in the checkpoint |
| B-161 | DECISION | G1-11, G3-33 (orbit sort) | T09-O-5 | 1 | 1.5 | Orbit review leads with a correct preflop fold and calibration arithmetic; the orbit's worst postflop decisions aren't flagged, priced or turned into a "next time" rule. Reopens SPEC item 10 |
| B-162 | AUTO | G1-25 | T06-B2-1 | 1 | 1 | A mid-hand reload drops the hand but keeps its graded mistake in the leak record ("1 of 1", 3.68 BB) with no hand to open |
| B-163 | AUTO | G3-22 | T11-D2-9 | 1 | 1 | Hints fade on lifetime accuracy pooled over all leaks (blind folds included), and opening a Hint isn't recorded |
| B-164 | DECISION | G1-27 | T08-B-9 | 1 | 1 | Villain stacks are shown nowhere, though stacks run 85-285 BB and the coach prices in BB |
| B-165 | AUTO | G1-31 | T06-B2-2 | 1 | 1 | Switching Game mid-hand in the gear sheet drops the hand with no confirm |
| B-166 | AUTO | G1-34 | T00-T-2 | 1 | 1 | A 6-way river answer worked 11.9 s then ended as an Estimate |
| B-167 | AUTO | G1-35 | T01-A2-3 | 1 | 1 | Rows read "mistake -0.0 BB Balanced" next to winning hands |
| B-168 | AUTO | G1-36 | T09-O-10 | 1 | 1 | "KK is near the top of that range (top 18% by strength)" reads as if kings were a top-18% hand |
| B-169 | AUTO | G2-23 | T13-R-6 | 1 | 1 | End screen says "27 come back tomorrow" while home says 12 are due today |
| B-170 | AUTO | G2-27 | T13-R-13 | 1 | 1 | "Where it happened" rows show the hand's last street and final pot, not the leak decision |
| B-171 | AUTO | G2-28 | T13-R-14 | 1 | 1 | Progress's 6-max block says "No sessions yet" to a ClubWPT player with 114 drill answers |
| B-172 | AUTO | G2-29 | T12-A2-10 | 1 | 1 | Ladder tile "0 done, checkpoint 6 of 8" reads as 6 of 8 passed |
| B-173 | AUTO | G3-37 | T08-D2-2, T08-D2-5, T08-D2-6 | 1 | 1 | Drill touch layout: answers jump 50-100 px on reveal, Ladder/Concepts answers in the top half with wrapped pills, 40 px ghost buttons, Show numbers under Next |
| B-174 | AUTO | G3-38 | T08-D2-8, T08-D2-10 | 1 | 1 | His own wrong tap isn't marked, the verdict has no aria-live, cards have no accessible names |
| B-175 | AUTO | G3-41 | T08-D2-4 | 1 | 1 | No pressed/loading state for ~1 s after tapping a tile on a slow link |
| B-176 | AUTO | G3-42 | T07-C2-12 | 1 | 1 | Replay shows two "Turn" rows for one turn and chips carry no BB |
| B-177 | AUTO | G3-43 | T07-C2-8 | 1 | 1 | Home's preflop leak card shows the #2 habit while Analysis > Leaks ranks another first |
| B-178 | AUTO | G3-44 | T07-F3-7, T07-F3-8 | 1 | 1 | Report export isn't machine-readable (text in the BB column, no counts); "UTG1" vs Library "UTG+1" |
| B-179 | AUTO | G3-45 | T07-F3-3, T07-F3-10 | 1 | 1 | Library never says "preflop only, 100 BB, rake cap"; first-in completes labelled "Call" not "Limp" |
| B-180 | AUTO | G3-47 | T05-D-2 | 1 | 1 | Restore silently rolls back device settings (Look, Coach, Amounts) |
| B-181 | AUTO | G3-50 | T05-S-2 | 1 | 1 | Auto-fold's note says Coach Off turns it off, but it can be switched on with Coach Off and is silently cleared later |
| B-182 | AUTO | G3-51 | T05-S-3 | 1 | 1 | Table coach pill cycles Always/After only (no Off) and says "Coach on" where the sheet says "Always" |
| B-183 | AUTO | G3-52 | T05-S-4 | 1 | 1 | Suits in Ladder lesson text ignore the 4-colour deck setting |
| B-184 | AUTO | G3-53 | T05-S-6 | 1 | 1 | Lounge look: drill background stops with a hard seam two-thirds down |
| B-185 | DECISION | G1-33 | T10-P-10 | 1 | 1 | Rake is taken but never shown (pot 19.1, "You win 18.2") |
| B-186 | AUTO | G3-48 | T05-D-5 | 1 | 0.5 | A parseable but hand-edited backup passes the check, then breaks Hands/startup, and the replaced data is gone |
| B-187 | AUTO | G3-49 | T05-D-3 | 1 | 0.5 | A second open tab overwrites a restore on its next hand |
| B-188 | DECISION | G3-46 | T07-F3-1, T07-F3-2 | 1 | 0.25 | 8-max preflop charts look off: UTG folds 77/66 but opens ATo; BTN vs CO 3-bets 99/TT/JTs/KQo 100% |
| B-189 | PARK | G1-28 | T08-B-4, T08-B-5, T08-B-8, T08-B-10, T08-B-11 | 1 | - | Accessibility bundle: 2-colour default deck, no text-size control (1.3x breaks the table, hides All-in), exits in the top 54 px, one Accessibility group |
| B-190 | PARK | G2-30 | T12-A2-16 | 1 | - | A returned miss answered right passes silently; make it a "fixed it (+5.1 BB)" moment and count returns fixed on the end card |
| B-191 | PARK | G2-35 | T03-W-8 | 1 | - | One-tap "Fast session" (4 items then the table) for 2-minute bursts |
| B-192 | PARK | G3-54 | T04-L-14 | 1 | - | Check priced at -9.8 BB where folding later caps the loss near 3 BB |
| B-193 | PARK | G3-55 | T05-S-5 | 1 | - | Coach line ran "BalancedCall 51%" together and printed the answer twice (seen once in 14 hands) |
| B-194 | PARK | G3-57 | T07-C2-14, T11-D2-14, T07-F3-11, T08-D2-idea, T05-S-idea, T05-D-6, T05-D-8 | 6 | - | Ideas: villain range in replay; Concepts linked to the leak's sub-skills; range width % in Library; big-text toggle; reset-settings row; restore warns about sync; backup confirms the file landed |
| B-014 | regressed | G2-09, G3-05, G1-21 | T12-A2-1, T00-R-1, T10-P-7 | 3 | - | Why text contradicts itself (regressed: stale baked drill reasons, fallback verb) |
| B-007 | regressed | G2-07 | T12-E2-5, T09-E2-11 | 2 | - | Leak sentence blames an action he never took (regressed: tie case, drill habit line) |
| B-004 | partial | G1-12 | T04-B2-2, T10-P-5, T10-W-5 | 3 | - | Close/Mistake tier wording (partial) |
| B-030 | partial | G3-07 | T02-L-2, T04-L-6 | 2 | - | Ladder rung 2 title vs Raise answers (partial) |
| B-035 | partial | G3-06, V5 | T00-R-2, T07-C2-4 | 2 | - | Equity clause beside a table answer (partial) |
| B-061 | partial | G1-22 | T09-O-11 | 1 | - | Canned Why text (partial) |
| B-083 | PARK (ext) | G1-30 | T01-A2-2, T01-A2-9 | 1 | - | Newcomer orientation (park, extended) |
| B-080 | PARK (ext) | G2-31 | T13-R-15 | 1 | - | Postflop scorecard / recap (park, extended) |
| B-082 | PARK (ext) | G2-34 | T09-E2-13 | 1 | - | Preflop reveal shows no BB (park, extended) |
| B-091 | PARK (ext) | G3-56 | T07-F3-5, T07-F3-6 | 1 | - | Lab one-line answer (park, extended) |

## Dropped

| Raw ID | Kind | Reason |
|---|---|---|
| T01-A2-6 | repeat | Repeat of open B-077/B-076 (unlabeled BB/chips toggle); no new angle |
| T01-A2-7 | false positive | Not a B-015 regression: the "Preflop:" prefix over the flop is the B-015 fix as designed (T10-W re-tested it as passing) |
| T01-A2-8 | false positive | Two Turn rows are two decisions; "everything BEST yet -100 BB" is variance |
| T04-B2-idea-1 | repeat | Repeat of park B-080 (postflop scorecard) and B-081 (CSV export) |
| T03-W-5 | false positive | Not a B-041 regression: B-041(a) put lifetime/30-day net in Analysis > Stats (analysis.js:305-318), not on home; tester read home only |
| T02-L-11 | repeat | Repeat of park B-077 (jargon, "Balanced" label in drills); its cut-off half is in B-104 |
| T02-L-12 | repeat | Repeat of park B-077 (gross vs net, unexplained BB baseline) |
| T07-F3-4 | repeat | Repeat of park B-091 (Lab one-line answer, no size tree / per-node replies) |

Total dropped: 8 (3 false positives, 5 repeats of open items). Every other numbered raw ID (250; T04-B2-idea-1 is an unnumbered idea) maps to at least one B-item; checked by script against the 257 `### F-` headers.

## Verified by lead

LEAD-VERIFY.md (read-only, code at 0b21fb2) overrides the analysts wherever they disagree.

- **V1 · Turn fold wall (B-096): confirmed and reproduced.** botsim, 40k hands: heads-up fold to the first turn bet is 74% for fish, 80% for bigfish, 90% for casual and 82% for reg. Every type folds the turn more than the river. Cause: js/bots.js:18-19 `fcutL` (1.5 / 1.4) against flop 0.5 / 0.33 and river 0.8 / 0.75. The equity bar facing a half-pot turn bet is 0.76 for fish. LOG.md:438 raised the turn bar to hold WTSD, an unsourced ASSUMPTION. tools/score/v8/pool-config.js sets no turn or river fold target, so the gauge passes. The pool model copies the bots (poolbr.js:32, :350).
- **V2 · Min-bet snap (B-101): confirmed.** pickDefault (app.js:620-632) makes Min the primary Bet. chosenOption (br-view.js:28-34, club-post.js:50-58) snaps to the nearest option in BB, with no limit. rootOptions (poolbr.js:940-944) offers only 33/66/100% pot and all-in, so a 1 BB bet is priced as "All-in 39.2" (lossBB 38.1) and booked to L.loss.
- **V3 · Fold button (B-123): confirmed.** renderActions (app.js:697-706) offers only Check/Call, Raise and More. Fold is swipe-only (70 px, app.js:990); a short flick fails silently; #heroCards has no aria name. T03-W's "Fold" was the pre-action row (app.js:695). Those folds are stored auto/assisted, so they never reach leaks. Swipe-to-fold is a written rule, so this is a DECISION; every option keeps the swipe.
- **V4 · Bet-size % (B-133): confirmed.** neutralPrompt (club-lessons-ui.js:322-327) counts callers after the bettor as pot. 17 of the 130 facing-bet drill items are wrong (index 196: shown as "small 38%", really 60%).
- **V5 · B-035: incomplete fix, not a regression.** Commit 347bcc0 changed only app.js. The sentence "you win about M%" comes from size-lesson.js:109, which B-022 (1982d27) added earlier; it always sits next to a table answer. The 80% is equity against narrowed Balanced ranges (ranges.js:151). The Fold pick comes from the pool posterior (rraise 0.9). These are two opponent models. Hand 184's full-house fold is a pool-model question (river-raise posterior), now a sub-question of B-096. G3 wrote out the made hand: twos full of sevens beats any single ace, so T00-R's "aces full" aside is wrong.
- **V6 · Light-call one-sided (B-097): confirmed.** A light-call chance requires pick = fold (club-post-leaks.js:129). isMistake (:104-109) can therefore only fail him for calling, and the B-058 equity backup (:148-155) is one-sided too. Over-folds book elsewhere:
  - to call-maniac (:125);
  - to no-bluff-station (:131), which has no facing guard and so is a misfile;
  - to pot-control, with the bet/raise sentence (:135-137);
  - otherwise to null.

  In the drills, 34 light-call items out of 34 have Fold as the answer.
- **Close-rule math (B-100), lead-checked (LEAD #2).** Constants: js/leakstate.js, N = 20, BAR 80%, MIN_GAIN 15 points, Wilson z = 2.58, and the two windows must not overlap.
  - 20/20 gives a lower bound of 0.75.
  - A first window of 9/20 has an upper bound of 0.71, so it can close. 11/20 has an upper bound of 0.786, so it never can.
  - So any leak whose first 20 chances are about 50% right or better can never close.
  - Four runs hit this independently (T09-E2, T11-E2, T12-E2, T13-R).
  - G2's proposed absolute bar (Wilson lower bound ≥ 0.65) works out to about 19/20 (18/20 lo ≈ 0.62, 19/20 lo ≈ 0.68). The lead should re-check this before committing.
- **Other lead facts used:**
  - LEAD #1: veteran-closed closed light-call by blanket folding on purpose, so those findings are real app findings.
  - LEAD #3: ClubWPT orbit review is off by design (history.js:119) and becomes B-128; H-009 is answered.
  - LEAD #4, corrected: T00-T logged 8 estimates out of 45 (6 turn, 2 river), not 7. All 8 match the trust gate (trust-gate.js:9-10), so B-098 applies, not timing. Gate versus timing is inferred, because the log has no withheld field.

### Regression calls

| Item | T00-R | Analyst / verifier | Ruling |
|---|---|---|---|
| B-014 | FAIL | G2-09, G3-05 stale drill data (9 "maniac rarely bluffs"); G1-21 the fix's own fallback verb | **regressed R2** |
| B-007 | PASS on the main path | G2-07: tie case falls to the bet/raise sentence; drill habit line ignores the act | **regressed R2** (T00-R PASS overridden by G2-07) |
| B-035 | FAIL | G3-06 titled it a regression; V5 says incomplete fix | **partial R2** (V5 overrides G3-06) |
| B-004 | PASS | G1-12: tier changed, chip/Why wording did not | **partial R2** (overridden by G1-12) |
| B-030 | PASS (other run) | G3-07: rung-2 half never touched by 78968af | **partial R2** (overridden by G3-07) |
| B-061 | not checked | G1-22: canned sizing questions remain (not verified) | **partial R2** |
| B-040 | FAIL (other run) | The "other run" is T01-A2-4 (titled "Regression of B-040") and T09-O-7. G1-05: B-040's rule was scoped to the Quiz (backlog row), so these are new surfaces | **stays fixed**; new item B-108 |
| B-048 | not checked | G2-25 "possible regression" (win chip covers cards), unconfirmed | stays fixed; B-158 carries it |
| B-015, B-041, B-002 | PASS | tester claims rejected by G1/G3 (T01-A2-7, T03-W-5, T05-D-1, T05-D-5) | stay fixed; new angles B-152, B-186 |

