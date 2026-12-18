# Branch: Leaving and coming back

# next

## I-445 · Leaving and coming back · reached independently by 2 people
**The Park Notch** (next)
Pitch: Pull the table down with one thumb until it clicks into "Parked", and the hand you are in waits exactly where you left it.
The moment: Levi is on the flop with J♣2♣ when the baby monitor crackles. He drags his thumb down anywhere on the felt, feels one hard haptic click like a gear going into park, and the felt dims under a "Parked" plate with his two cards turned face down. He puts the phone on the couch arm knowing nothing moved.
Grows from: The top-left back arrow on the table (y 10, the corner farthest from a right thumb). Today, tapping it mid-hand drops the J♣2♣ flop hand without a word: Home opens, and Play deals a new hand to a new table at 100 BB. Today's practice already "picks up at item 2"; the table has nothing like that. (ROADMAP F: v13-face P1 4.0, the leaving-mid-hand step)
Borrowed from: The gearshift park detent: one notch you can find blind, with a feel you can't miss, and the car stays put until you shift out.
First slice: A pull-down past 120 px on the felt (and Space-hold on desktop) freezes the game object in memory, shows the Parked plate with one haptic, and pulling up again resumes the same hand. Nothing gets written to the ledger until the hand really ends.

## I-446 · Leaving and coming back
**One Press, All The Way** (next)
Pitch: One tap on "Last hand" plays this hand out and then sets him down on the leaving screen, so he never has to watch for the right moment to go.
The moment: The toddler stirs, but Levi has K♥A♠ and wants to finish. He taps "Last hand" once, the button glows like a window switch held down, and he plays on. When the pot is pushed, the chairs fold back by themselves and the leaving card is waiting, with no second tap and no new hand dealt behind his back.
Grows from: The pre-action row (Fold / Call 1BB / Call any) and the "Check/Fold" checkmark state that already lets one tap arm a choice ahead of time. "Last hand" is the same kind of armed tap, for leaving. (ROADMAP F: v13-face P1 4.0, leaving without a stray hand)
Borrowed from: A car's one-touch auto-down window: one firm press and the glass travels all the way, and your hand is free.
First slice: A "Last hand" toggle in the table's gear sheet. While it is armed, the deal of the next hand is skipped and the app goes to Home's existing after-session moment.

## I-447 · Leaving and coming back · reached independently by 2 people
**Three-Beat Catch-Up** (next)
Pitch: When he picks a parked hand back up, the last three actions replay as three quick chip slides before his buttons wake, so he takes the hand back in without reading anything.
The moment: Forty minutes later, coffee cold, Levi lifts the phone. The Parked plate lifts and in about two seconds he sees UTG's chip slide in, CO's slide in, and the BTN's 5.5 bet with its "50%" land. Then his own seat rings gold and the Check/Bet row lights up under his thumb. He knows the hand again before he has read a word.
Grows from: The bet chips with BB and % that sit in front of each seat (table-rules T3/T4/T6), and the per-seat last-action tags (CALL / RAISE / CHECK). Every chip keeps its own seat and stays clear of the board, so the replay keeps every layout rule. (ROADMAP F: v13-face P1 4.0, re-entry time)
Borrowed from: own
First slice: On resume, re-animate the last three entries of the hand's action list with the existing chip-slide animation at 2x speed, with the action buttons disabled until the last chip lands.

## I-482 · Leaving and coming back
**Your Move Sits At The Bottom** (next)
Pitch: When the app opens and a decision is waiting, the lowest button on Home is that decision itself, showing his two cards and the price, and one tap drops him onto the felt with the action on him.
The moment: Levi thumbs the app open in the hallway with a mug in his other hand. Under his thumb, where "Play ClubWPT" usually sits, is a button showing K♠7♦ and "Your move, 3 to call". One tap and he's on the felt with the Check / Bet row lit at the same height, making a choice two seconds after opening.
Grows from: The first-open Home (01-first-open) with its one-thumb buttons at the bottom under the Table Road, plus the Park Notch's parked hand and Today's edge-served queue as the two sources of a waiting decision; the road, rivals and every other button stay exactly where they are (ROADMAP F: v13-face P1 4.0, seconds from open to first decision)
Borrowed from: I-452, SHRINK: Monument Valley's "touch the world before any words" kept as one button that is already the decision, instead of replacing Home with a felt
First slice: If a parked hand exists, the bottom Home button reads its two cards and "Your move"; if not, it shows the next Today spot's cards. One tap opens that exact decision. Nothing else on Home moves.

# stretch

## I-450 · Leaving and coming back
**Same Chairs When You Come Back** (stretch)
Pitch: When he leaves the practice table and comes back, the same faces are in the same seats, so coming back feels like sitting back down, not walking into a new room.
The moment: Levi sat with the purple-haired UTG and the man in the green cap, got pulled away, and comes back after lunch. The green cap is still in seat two and nods with a short "back" tag over his circle, and the purple-haired UTG still has the 97 stack she had. It feels like the table kept his chair for him.
Grows from: Returning to the table after the back arrow (12-return-to-table) or a reload (14-table-after-reload): every face changes, stacks reset to 100, and the table he left is gone. The faces (78) and the 40-name roster (js/roster.js) already exist; this keeps the seating, and bot types stay true. (ROADMAP F: v13-face P1 4.0, return feel)
Borrowed from: own
First slice: Save the seat-to-face map and the stacks in localStorage on leave and restore them on the next Play within the same day. A tiny "back" tag shows on each kept seat for the first hand.

# leap

## I-444 · Leaving and coming back
**The Hand On Your Lock Screen** (leap)
Pitch: One practice hand waits as a notification with Fold, Call and Raise buttons, so a decision takes ten seconds anywhere with the phone still locked.
The moment: Levi is in the kitchen and the phone buzzes: "King-3 suited, BTN, facing 1BB." He presses Fold or Call on the lock screen and a second later the result and one line from the coach arrive. The toddler is still in his other arm.
Grows from: the Warm-up (pre-session, fills in the table he is about to play) and the coach reveal; practice table only, never the real site (ROADMAP F: P1 table feel)
Borrowed from: Rush & Cash's one-decision-at-a-time rhythm, and aircraft checklists that fit a single glance
First slice: A scheduled notification carrying one dealt preflop hand with two action buttons and a reply that opens the reveal.

## I-451 · Leaving and coming back
**The Sitting Is The Unit** (leap)
Pitch: The app stops thinking in sessions and thinks in sittings, one pick-up of the phone, and every sitting, even four hands long, gets its own small arrival and its own one-line goodbye.
The moment: Levi gets five minutes before the kid wakes and plays four hands. When he parks, the felt doesn't just go dark: one line slides up, "Sitting 3 today · 4 hands · you made the flop fold you used to call", and three small pips on Home show today's three sittings like rungs on a short ladder. Leaving in the middle of his day feels finished, not cut off.
Grows from: The desktop "THIS SESSION · Hands 1 · Net +1.5" panel and Home's after-session moment, which only ever looks at the whole session. It reads the ledger and never writes to it. (ROADMAP F: v13-face P1 4.0, how often a short visit ends on a felt win)
Borrowed from: own
First slice: Mark a sitting's start and end on page open and park/hide. On park, show one line built from the existing ledger entries in that window, plus a pip row on Home.

## I-452 · Leaving and coming back
**The Front Door Is A Decision** (leap)
Pitch: When the phone comes up, the first thing under his thumb is a decision already waiting (the parked hand, or else one Today spot laid on the felt), and words come later.
The moment: Levi thumbs the app open in the hallway. No road and no "Start here", just a felt with K♠7♦ at the bottom, the action on him, and the Check / Bet row at the height his thumb already rests. He makes one choice inside two seconds, and only then does Home rise behind it with the rival road.
Grows from: The first-open Home (01-first-open), where the one-thumb buttons (Play ClubWPT, All tools) sit at the bottom under a tall road, and the table and Today's spot both already put their answer buttons low. The spot comes from Today's existing edge-served queue, so no grade changes. (ROADMAP F: v13-face P1 4.0, seconds from open to first decision)
Borrowed from: Monument Valley's first minute: you are touching and moving the world before the game says anything.
First slice: If there is a parked hand, open straight to it. If not, open on Today's next item shown on the table felt, with a one-swipe-down to reveal Home.
