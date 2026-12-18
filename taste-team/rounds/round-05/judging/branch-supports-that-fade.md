# Branch: Supports that fade

# next

## I-469 · Supports that fade · reached independently by 2 people
**The Hint That Retires** (next)
Pitch: The cards' "swipe up to fold" line goes quiet after he has flung a hand away a few times, and the Fold button beside Call narrows to make room.
The moment: Levi, coffee in the other hand, is dealt 7-2 offsuit for the sixth time tonight and flicks the cards off without looking down. On the next deal the grey words under the cards are not there; where they were, the cards glow faintly at the top edge for one beat. The Fold button is still there, a little slimmer, one tap from where it always was.
Grows from: the hint span "swipe up to fold" in app.js (dealt cards), the swipe-to-fold block and the pre-action row (Fold / Call / Call any) (ROADMAP F: P1 feel, the thumb's first quiet win)
Borrowed from: Procreate's gesture teaching (shown until it is used, then never again); driver's-ed dual-control brake (the instructor's pedal stays installed) | partly own
First slice: Count swipe-folds in localStorage (face-only, never in a hand record); at 5 hide the hint text and give the Fold button 60% width. Stage 1 never fades it. A "bring it back" long-press on the cards restores the words.

## I-472 · Supports that fade
**Key Caps That Wear Off** (next)
Pitch: On desktop each table button shows its key letter at first, and a key cap fades off a button once he has pressed that key five times.
The moment: At 1366 wide, Levi sees Fold wearing a small F, Call a C, Raise an R, the size chips 1 to 4. By the third session the C and F are gone and only the Raise cap remains because he still clicks it. He notices only because the last cap goes on the day he stops clicking it.
Grows from: the A list in keys.js (fold F, call C, raise R, size1..8, Space), the "?" key overlay, the table's #actions and #quick (ROADMAP F: P1 feel, desktop frictionless)
Borrowed from: Vim (keys faster than the menu, menu stays); guitar fret inlays (a marker you stop seeing because the hand knows) | own
First slice: Draw a key-cap badge from the key binding on each action button; count keypress uses per action id in localStorage; hide the badge at 5 uses. Rebinding in the key map updates the badge. The buttons never change.

## I-473 · Supports that fade
**Two Fingers For Why** (next)
Pitch: A two-finger tap on the table opens the Why panel, taught once by a ghost gesture after he has tapped the Why button a handful of times.
The moment: With his hand full, Levi taps with two fingers on the felt after a graded decision and the Why card slides up. The first time, two faint dots and the words "two fingers" showed once on the felt and then went away for good. The Why button is still in its place.
Grows from: the Why chip (#status.why-tap, .why-btn) and openPanel in app.js; the "W" key in keys.js (ROADMAP F: P1 feel, fewer reaches)
Borrowed from: Procreate (two-finger tap to undo, taught once, never shown again) | partly own
First slice: A touchstart with two touches on #board/felt calls the .why-btn click when a grade exists; a one-time ghost overlay after the fifth button tap.

# stretch

## I-448 · Supports that fade
**The First Ten Seconds Teach It** (stretch)
Pitch: The very first hand at the table teaches tap, swipe up to fold and hold to size with three wordless thumb ghosts, the way Alto's teaches jump and backflip.
The moment: A new player sits for the first time with a coffee in his other hand. Only his two cards are lit. A faint thumb ghost flicks them upward once and they sail into the muck on a dead hand, then a ghost presses and holds the up-arrow and a chip swells. By his second hand he has folded with a flick and never read "swipe up to fold".
Grows from: The small "swipe up to fold" caption under the hero cards, and the first-open table (02-table-sit) that teaches nothing about touch. All Stage 1 buttons stay on screen, and nothing hints at what to play; the ghosts only show how a thumb moves. (ROADMAP F: v13-face P1 4.0, time to first one-thumb fold)
Borrowed from: Alto's Odyssey's opening: the board in your hand, one touch, and the first jump and first backflip are taught by doing it in the first ten seconds, with no text.
First slice: On the first table visit only, a 1.2 s looping thumb-ghost over the hero cards on a hand the bots have already folded to him in a dead spot (say his BB walk). It disappears for good after his first real swipe.

## I-492 · Supports that fade
**Call Any Takes A Slide** (stretch)
Pitch: Once he has used the pre-action row (Fold / Call / Call any) many times and is past Stage 1, the row collapses to a single bar he drags left to fold or right to call any, with the words replaced by arrows his thumb already knows from swipe-up.
The moment: Levi, third seat from the button, tilts his phone and his turn is two players away. Where the three little buttons used to sit under the cards there is a thin bar with a handle; his thumb slides it right and the bar fills green-less grey with a single chip and "calls any". He does not read a word. If the action reaches him with a raise, the bar goes back to full buttons for that one decision, and the folded-out row is one press-and-hold away.
Grows from: the pre-action row in app.js (#actions [data-pre="callany"], [data-pre="check"], fold), the swipe-to-fold block, keys.js K (Call any) (ROADMAP F: P1 feel, support replaced by the gesture he already owns)
Borrowed from: Driver's-ed dual-control: the second pedal stays installed; and iOS Slide to Power Off, where the slide is the whole confirmation | partly own
First slice: Count pre-action uses in localStorage (face-only, never in a hand record); at 30 and Stage 2 or higher, render the row as a slide bar that fires the same data-pre click; the buttons return on any stage drop, any raise to him, or long-press. Stage 1 always keeps the three buttons.

## I-493 · Supports that fade
**The Chips Lose Their Names** (stretch)
Pitch: The quick size chips (Min, 33%, 50%, Pot, All-in) shed their percent words as he picks sizes faster, and become stacks of real chips whose height shows the size, with the label coming back on a long-press.
The moment: Levi's thumb has hit the second chip about forty times without looking. One evening the chip row has no "50%": it shows five little stacks of rising height with the BB amount beneath. Min is one chip tall and All-in is the whole pile. He taps the one that feels like half the pot and the hero chip shows 12. A new sit-down at Stage 1 still reads "Min · 33% · 50% · Pot · All-in" in words.
Grows from: the quick chips in #quick built from sizes(L) in app.js, the raise sheet presets, the Min and All-in always-offered rule in table-rules.js (ROADMAP F: P1 feel, label replaced by a shape his hand already reads)
Borrowed from: Montessori cylinder block: the pieces carry size in their shape, so the words are not needed once the hand knows it; own
First slice: Count quick-chip taps; at 40 and Stage 2 or higher, render each chip with a stacked-chip SVG scaled to the size fraction and the BB amount as text. Min and All-in stay offered at all stages with their words on long-press, and the stack art obeys the 11 px text rule.

## I-494 · Supports that fade
**Say The Number** (stretch)
Pitch: After he has bet from the raise sheet many times, typing digits on the keyboard at his turn sets the bet in the number box on the hero chip with no sheet at all, and the sheet stays one key away.
The moment: Levi on the desktop has a plan: three times the big blind plus one caller. His fingers go 7, 5, Enter. The hero chip in front of his seat reads 7.5, a faint "bet 7.5?" tag under it, and the chips go to the pot on Enter. The raise sheet that used to cover half the table never opened. He is typing numbers the way he reads them, and the preset buttons are still on S.
Grows from: #raiseInput and raiseGo in app.js, the quick-size digit keys in keys.js (1 to 8), the sheet's presets and its above-the-keyboard rule (ROADMAP F: P1 feel, the sheet's job done where his eyes already are)
Borrowed from: Vim counts (type 3 then a motion: the count is the sentence); own
First slice: Count sheet confirmations; at 25 and Stage 2 or higher, in keys.js add a number mode (key "B" then digits, Enter) that writes raiseInput and calls the existing raiseGo click. The sheet and the 1 to 8 chip keys stay for everyone at every stage; the typed number is clamped by the same legal range the box already enforces.

# leap

## I-475 · Supports that fade
**Thumb Solo Night** (leap)
Pitch: An optional session at a higher stage where the action buttons dim into a glass strip and every move is a gesture he has already learned, with a card at the end counting how many he used.
The moment: Levi taps "Thumb Solo" on Today. The table looks the same with the action row ghosted; he flings to fold, drags the Raise to 50%, flicks his chip, two-finger taps Why. Thirty hands later a card reads "28 of 30 moves with no button" and he realises he never looked at the bottom of the screen.
Grows from: the table-rules layout, swipe-to-fold, pre-action row, T12-2/T12-3 gestures, the Today session launcher (ROADMAP F: P1 feel, graduation of the hand)
Borrowed from: FAA student pilot's first supervised solo (same plane, a supervisor on the ground, the endorsement); Vim (a session with the mouse unplugged) | partly own
First slice: A setting that dims #actions to 35% (still tappable, never hidden) for one session and counts gestures vs taps in the session record's face-only field. Grades and ratings unchanged.

## I-476 · Supports that fade
**The Wheels Shelf** (leap)
Pitch: A shelf in Settings lists every support on the table, what move replaces it, how many times he has used the move, and lets him take a wheel off early or put one back at any time.
The moment: Between hands, Levi opens the gear and sees six rows: Fold button, size row, Go button, key caps, hint words, Why button, each with "now: swipe" or "now: chips" and a count. He flips Fold to "quiet", flips Go back on after a bad night, and the app never asks him why. A beginner's shelf is full and locked until Stage 2 opens it.
Grows from: the settingsSheet (autoFold, coach, ripple toggles) in app.js and the saved settings object (ROADMAP F: P1 feel, he drives the fade)
Borrowed from: Montessori control of error (the learner, not the teacher, sees the mistake and takes the next step); climbing top-rope, mock lead, lead (the climber chooses when) | own
First slice: One Settings row per fadeable support showing its replacement and use count, plus a restore button; it only reads counts that T12-1..6 write.
