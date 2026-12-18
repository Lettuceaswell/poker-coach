# Branch: Size with one motion

# next

## I-409 · Size with one motion
**Hold To Lock The Bet** (next)
Pitch: A quick tap on the bet button only arms it; holding it for half a second locks the amount in, so a thumb rest never puts money in.
The moment: Levi's thumb drifts onto the bet button while he is holding a coffee, the button turns amber and says "hold to bet 4 BB", and he feels a small tick before the chips move.
Grows from: the Min and All-in buttons and the raise sheet above the keyboard on the practice table, both checked by tools/table-rules.js (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: Hold-to-confirm on the bet and raise button only, with the armed state shown in the same colour as the existing button.

## I-417 · Size with one motion
**Undo The Last Press** (next)
Pitch: A short toast after any fold, check or call says "Undo" for a few seconds, and tapping it puts the action back before the next card is dealt.
The moment: Levi folds with a slip of the thumb, the toast says "Undo" for three seconds, he taps it, and the hand is back in front of him with his own two cards.
Grows from: the swipe-to-fold gesture and the action buttons on the practice table (ROADMAP F: v13-face P1 4.0)
Borrowed from: Gmail's Undo Send, a toast that stays a few seconds after Send and turns the send back into a draft
First slice: An undo toast on fold only, reverting the action before the next street, with no record written until the hand is decided.

## I-430 · Size with one motion
**Ghost Chips Until Thumb Lands** (next)
Pitch: The size chips (Min, 3x, 4x, 5x, All-in) sit at low weight until the thumb touches Bet or Raise, then brighten under the finger as the one place to slide.
The moment: Levi faces a flop bet; the screen shows Call and Raise with a faint row above them, nothing shouting. He lays his thumb on Raise and the row lights up; sliding to 3x and lifting commits it, the way Things 3's plus drops into a list. The row was never gone, so a beginner can read every size, but the resting screen is down to Fold, Call, Raise.
Grows from: the size-chip row above the action buttons ("Min 3x 4x 5x All-in") on the flop-facing-a-bet screen, plus the "Min and All-in always offered" rule in tools/table-rules.js (ROADMAP F: P1 4.0, frictionless)
Borrowed from: Things 3 Magic Plus (the one button you drag onto its destination, with the destinations woken only by the touch)
First slice: Drop the chip row's opacity and saturation to 35% at rest (Min and All-in stay legible and tappable), and on touchstart over the Bet or Raise button raise it to full and let a slide pick the nearest chip.

# stretch

## I-424 · Size with one motion · reached independently by 3 people
**Drag The Bet Onto The Felt** (stretch)
Pitch: Besides tapping, he can drag the Raise/Bet button up onto the felt, where a see-through chip in front of his own seat grows with how far he drags, and letting go bets that size. Dragging it back down onto the buttons cancels it.
The moment: Facing the BTN's 6 BB, Levi presses "Raise 12BB" and slides his thumb up toward the pot. A ghost chip sits in front of his seat reading 18 BB, then 24 BB, and the size chips (Min · 2.5x · … · All-in) light as he passes their mark. He changes his mind, pulls the thumb back down onto the button row, and the ghost fades with nothing bet.
Grows from: The table's Raise button (166,579) and its size row (Min 2.5x 3x 4x Pot All-in at y=535), the hero's bet chip, and the table-rules T2–T4 chip rules: the ghost always sits in front of the hero's own circle. Every button stays and Min and All-in are still offered. (ROADMAP F: v13-face P1, bets made with one thumb motion; mis-sized raises undone before commit)
Borrowed from: Clash Royale. A dragged card shows a see-through ghost troop where it will land, and dragging it back into the hand cancels the play with no elixir spent.
First slice: On the 8-max table only, a drag from Raise snaps the ghost chip to the existing size-row stops. Release commits the same action the tap would have sent, and a drag back cancels. Then run table-shots in every look with 0 breaks.

## I-425 · Size with one motion · reached independently by 2 people
**The Stick Lands Under Your Thumb** (stretch)
Pitch: Touching anywhere in the lower part of the table drops a small ring right under the thumb: slide left to check or call, right to bet or raise at the chosen size, and up to fold. The ring sits wherever the thumb landed, not in a fixed spot.
The moment: Levi's thumb rests on his own 8♦6♥ because that's where it falls. He presses, a faint ring with "Call 6 · Raise 12 · ↑ fold" blooms right there, and he slides right. He never reached for the row above the cards. At Stage 1 the full button row is still lit above it, unchanged.
Grows from: On the live phone the hole cards and hero box take the lowest band (y≈657–830), where a resting thumb naturally lands, while the action row sits above them at 579–641. It also builds on the existing swipe-up-to-fold on the cards ("swipe up to fold"): up stays fold. (ROADMAP F: v13-face P1, actions taken without the thumb leaving its resting band)
Borrowed from: Vampire Survivors (mobile). The movement stick has no fixed home; it appears where the thumb first touches and steers from there.
First slice: A Settings toggle "Thumb ring" that is off by default. A press-and-slide on the hero card area maps left, right and up to the same three actions the buttons send, with no new actions. Run it through table-shots and the T13 banner rule.

## I-471 · Size with one motion
**Throw The Chip** (stretch)
Pitch: After he has confirmed his raise on the sheet a few dozen times, the Go button is joined by his own bet chip that he can flick toward the pot to confirm.
The moment: He types 7.5 into the box, and instead of reaching for "Raise to 7.5" the chip that shows 7.5 sits in front of his seat, lit. He flicks it with his thumb toward the middle; it slides, clacks, the sheet closes and the bet is made. The Go button was never taken away, it is just no longer the only door.
Grows from: raiseGo confirmation in app.js, the hero bet chip in front of his seat (table-rules T2/T3), sfx.js chip sounds (ROADMAP F: P1 feel, one gesture to commit)
Borrowed from: Montessori control of error (the cylinder only goes in one place, so the hand learns to lift it); poker rooms' chip-push | own
First slice: On the open sheet, make the hero chip draggable; a drag of more than 60 px toward the pot calls the same click as raiseGo. Offer it only after 25 confirmed sheet raises.

## I-474 · Size with one motion
**Fret Dots On The Size Row** (stretch)
Pitch: The size chips settle into a strip of dots like fret inlays, and the label appears under the thumb only when it rests on a chip.
The moment: He has raised 3x preflop all week. The strip under the pot still shows Min and All-in as words and the middle sizes as quiet dots in fixed places; his thumb lands on the third and the label pops: "3x". If the thumb lifts, the label goes. A new player sees full-size words on every chip.
Grows from: renderQuick() in app.js (Min and All-in always kept), the pref key that remembers last size per spot, T7 readable-text rule (ROADMAP F: P1 feel, calm table)
Borrowed from: guitar fret inlays (position markers a player stops looking at); Vim (motion memory) | own
First slice: When the stored last-size preference has matched his pick 8 times in a row for a spot, render middle chips as 14 px dots with the label on touchstart (label text stays 11 px or larger). Min and All-in never become dots; the setting is per spot.

# leap

## I-485 · Size with one motion
**The Thumb Wheel** (leap)
Pitch: To size a bet he presses his own chip stack and circles his thumb around it like a dial, with a detent at each named size, Min at the start and All-in a full turn round, and lifts to commit.
The moment: Levi's thumb is down on his chips and he starts a slow clockwise circle. Each quarter turn clicks past 2.5x, 3x, pot, and the bet label above his stack changes with each tick. He passes pot, feels the click that says All-in is next, backs off one notch with a counter-turn, and lifts. The chip slides forward and the raise is made.
Grows from: the hero bet chip and the size row (#quick) in the table, with Min and All-in as the two ends of the dial and the raise sheet still reachable above the keyboard (ROADMAP F: the Polish row, P1 4.0)
Borrowed from: the iPod click wheel (circular motion as a scroll with detents); Apple's Digital Crown haptic detents
First slice: A pointer-angle handler on the hero chip that steps through the existing size chips by 60-degree arcs, with a selection tick per step and commit on pointerup; a small cancel zone below the dial.

## I-486 · Size with one motion
**Tilt To Size** (leap)
Pitch: Holding his thumb on Bet, he tips the phone forward to raise the size and back to lower it, detents ticking at each named size, and lifts the thumb to commit.
The moment: Levi holds Bet with one thumb and eases the phone toward himself. The bet climbs from Min through each named size with a tick, and the chip stack in front of him grows with it. He tips it a touch too far, feels the All-in thud, tips back one tick, and lets go. The size is locked at exactly the number he felt.
Grows from: the Bet button in #actions, the size chips in #quick and the size sheet; the sheet stays one tap away so Min and All-in are always offered (ROADMAP F: the Polish row, P1 4.0)
Borrowed from: Mario Kart's tilt steering and the tilt-to-scroll in some e-readers; Apple HIG selection haptics for detents
First slice: On first use, a DeviceOrientation permission prompt (iOS asks once); while Bet is held, the pitch angle maps to the existing size chip index with a tick per step, and releasing commits that size.
