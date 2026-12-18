## I-437 · A quiet table
**Lights Out Between Turns** (next)
Pitch: When it is not his turn the table dims to a quiet dark, and the only lit things are the seat on the move and his own cards; when the action reaches him, the buttons and his ring light up.
The moment: Levi has a coffee in one hand and the toddler is bouncing on his knee; he glances away while four bots act. When he looks back, the table is dark except the gold ring on his seat and three lit buttons, so he knows in a quarter second that it is his call. He never scans for a highlight.
Grows from: the table's turn-order highlight (off by default) and the idle top half of the felt in the 393x852 table; all dimmed text stays >= 11 px so tools/table-rules.js T7 holds (ROADMAP F: P1 table feel)
Borrowed from: aircraft "dark cockpit" philosophy: annunciator panels stay dark in normal flight and a light means something needs the pilot
First slice: On the phone table, fade seat labels, last-action text and the top bar to about 40 percent while the hand is waiting on a bot, and snap them back as the hero's buttons light.

# stretch

## I-455 · Juice in the hand
**The Pot In Your Thumb** (next)
Pitch: Press and hold the POT number and the phone rolls a rumble whose weight and length tell him how big the pot really is, like feeling marbles in a box.
The moment: Levi isn't sure if the pot is a small one or a monster. He holds his thumb on the POT figure and feels a light skitter that is one chip per bet, then a thick rolling thud when the 272 BB pot from the all-in hand is there. He stops looking at the number, and the number at the table stops being the only way to know.
Grows from: the POT readout under the board and the sound + haptics on earned beats already on the table (ROADMAP F: P1 4.0, feel)
Borrowed from: Nintendo Joy-Con HD rumble in 1-2-Switch's marble box and ice-cube glass, where you feel how many objects are inside.
First slice: Hold on POT plays a pattern from the true pot in BB: one tick per bet already in it, then a roll sized by log of the pot; reads only numbers already on screen and writes nothing.

# stretch

## I-445 · Leaving and coming back · reached independently by 2 people
**The Park Notch** (next)
Pitch: Pull the table down with one thumb until it clicks into "Parked", and the hand you are in waits exactly where you left it.
The moment: Levi is on the flop with J♣2♣ when the baby monitor crackles. He drags his thumb down anywhere on the felt, feels one hard haptic click like a gear going into park, and the felt dims under a "Parked" plate with his two cards turned face down. He puts the phone on the couch arm knowing nothing moved.
Grows from: The top-left back arrow on the table (y 10, the corner farthest from a right thumb). Today, tapping it mid-hand drops the J♣2♣ flop hand without a word: Home opens, and Play deals a new hand to a new table at 100 BB. Today's practice already "picks up at item 2"; the table has nothing like that. (ROADMAP F: v13-face P1 4.0, the leaving-mid-hand step)
Borrowed from: The gearshift park detent: one notch you can find blind, with a feel you can't miss, and the car stays put until you shift out.
First slice: A pull-down past 120 px on the felt (and Space-hold on desktop) freezes the game object in memory, shows the Parked plate with one haptic, and pulling up again resumes the same hand. Nothing gets written to the ledger until the hand really ends.

## I-452 · Leaving and coming back
**The Front Door Is A Decision** (leap)
Pitch: When the phone comes up, the first thing under his thumb is a decision already waiting (the parked hand, or else one Today spot laid on the felt), and words come later.
The moment: Levi thumbs the app open in the hallway. No road and no "Start here", just a felt with K♠7♦ at the bottom, the action on him, and the Check / Bet row at the height his thumb already rests. He makes one choice inside two seconds, and only then does Home rise behind it with the rival road.
Grows from: The first-open Home (01-first-open), where the one-thumb buttons (Play ClubWPT, All tools) sit at the bottom under a tall road, and the table and Today's spot both already put their answer buttons low. The spot comes from Today's existing edge-served queue, so no grade changes. (ROADMAP F: v13-face P1 4.0, seconds from open to first decision)
Borrowed from: Monument Valley's first minute: you are touching and moving the world before the game says anything.
First slice: If there is a parked hand, open straight to it. If not, open on Today's next item shown on the table felt, with a one-swipe-down to reveal Home.
# Branch: Other hands in the room

# next

## I-462 · Other hands in the room
**Lap Guard** (next)
Pitch: Touches that are wider than a thumb, or that land in two places at once, never fold or call; they just make the button shiver.
The moment: Levi has a toddler on his lap, a coffee in the other hand, and the child slaps the screen with a flat palm just as Fold is under it. Nothing happens except a small shiver on the button and a soft buzz; his next thumb tap, a clean small contact, goes through. The kid giggles at the shiver, and he never loses a hand to a fist.
Grows from: the Fold / Call / Call-any button row at the bottom of the table and the swipe-to-fold gesture, plus the layout rules in tools/table-rules.js (ROADMAP F: P1 4.0)
Borrowed from: one-handed parenting phone use (large-contact rejection that phone makers ship for palms) and Overcooked-style tolerance for the second pair of hands
First slice: ignore any touch with contact radius above a threshold or with two simultaneous touches on the action row, and give the shiver; swipe-to-fold must need a single finger moving a clear distance.

## I-425 · Size with one motion · reached independently by 2 people
**The Stick Lands Under Your Thumb** (stretch)
Pitch: Touching anywhere in the lower part of the table drops a small ring right under the thumb: slide left to check or call, right to bet or raise at the chosen size, and up to fold. The ring sits wherever the thumb landed, not in a fixed spot.
The moment: Levi's thumb rests on his own 8♦6♥ because that's where it falls. He presses, a faint ring with "Call 6 · Raise 12 · ↑ fold" blooms right there, and he slides right. He never reached for the row above the cards. At Stage 1 the full button row is still lit above it, unchanged.
Grows from: On the live phone the hole cards and hero box take the lowest band (y≈657–830), where a resting thumb naturally lands, while the action row sits above them at 579–641. It also builds on the existing swipe-up-to-fold on the cards ("swipe up to fold"): up stays fold. (ROADMAP F: v13-face P1, actions taken without the thumb leaving its resting band)
Borrowed from: Vampire Survivors (mobile). The movement stick has no fixed home; it appears where the thumb first touches and steers from there.
First slice: A Settings toggle "Thumb ring" that is off by default. A press-and-slide on the hero card area maps left, right and up to the same three actions the buttons send, with no new actions. Run it through table-shots and the T13 banner rule.

## I-475 · Supports that fade
**Thumb Solo Night** (leap)
Pitch: An optional session at a higher stage where the action buttons dim into a glass strip and every move is a gesture he has already learned, with a card at the end counting how many he used.
The moment: Levi taps "Thumb Solo" on Today. The table looks the same with the action row ghosted; he flings to fold, drags the Raise to 50%, flicks his chip, two-finger taps Why. Thirty hands later a card reads "28 of 30 moves with no button" and he realises he never looked at the bottom of the screen.
Grows from: the table-rules layout, swipe-to-fold, pre-action row, T12-2/T12-3 gestures, the Today session launcher (ROADMAP F: P1 feel, graduation of the hand)
Borrowed from: FAA student pilot's first supervised solo (same plane, a supervisor on the ground, the endorsement); Vim (a session with the mouse unplugged) | partly own
First slice: A setting that dims #actions to 35% (still tappable, never hidden) for one session and counts gestures vs taps in the session record's face-only field. Grades and ratings unchanged.

## I-422 · The buttons come to the thumb
**The Hand Tray Never Moves** (next)
Pitch: Every answer set in the app (table actions, Today, Drills, check-up, placement, Ladder drills) sits in one fixed tray at the bottom of the phone, at the same height every time, so the thumb learns one place.
The moment: On the couch, Levi's thumb hangs over the bottom of the glass between Today spots. The spot's text runs long or short, but Fold / Call / Raise / Raise land under the same thumb every time, and so do "Nothing yet / A draw / A weak pair / One decent pair" on rung 1. Each answer is a thumb press, not a thumb hunt.
Grows from: Measured at 393x852 on the live app, the answer rows wander. Placement answers start at y=593 on one spot and y=642 on the next, with All-in down at 766. Drills answers sit at 704–818. The Ladder rung-1 drill puts its four answers at about y=266–328 over an empty lower half (pack 05-rung1-drill-spot). The table row is at 579–641. "Stop" is up at the top-left (18,64) on every study screen. (ROADMAP F: v13-face P1, answer rows inside the bottom thumb zone → every study screen)
Borrowed from: Clash Royale. The four-card hand tray is the same strip in every match and every arena, and only the arena above it changes.
First slice: Dock the Ladder drill's answer row and its Hint into the same bottom tray Drills uses, keeping every button. Then check that the tray's top edge is the same y on 10 random Today spots.
