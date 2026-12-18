# Branch: Bigger screens

# next

## I-487 · Bigger screens · reached independently by 2 people
**The Wheel Is The Size Row** (next)
Pitch: On desktop, with the pointer over the table, the mouse wheel steps through the size chips from Min to All-in and Space or a click commits.
The moment: Levi at 1366 wide has his right hand on the mouse and a coffee in the left. He hovers over the felt and rolls the wheel one notch at a time: Min, 2.5x, 3x, 4x, Pot, All-in. His chip stack grows with each notch and the label changes. A click on his own stack, or Space, makes the raise. The keys 1 to 8 still do the same thing in one press, but he never has to look for the row.
Grows from: js/keys.js (size chips 1-8 act by clicking the same #quick buttons) and the hero chip at the table (ROADMAP F: the Polish row, P1 4.0)
Borrowed from: Excel's and Figma's wheel-to-zoom; PokerStars desktop's slider that responds to the mouse wheel
First slice: A wheel listener on the table, only when it is his turn and a size row exists, that clicks the next or previous #quick button and ignores the wheel otherwise.

## I-488 · Bigger screens
**Keys Press The Buttons** (next)
Pitch: Every key that does a table action visibly presses the matching on-screen button, so the keyboard feels like touching the screen rather than a hidden shortcut.
The moment: Levi taps F at the desktop table. The Fold button sinks and springs back, his cards flick toward the muck in one motion, and a soft thud plays, exactly as a thumb tap on a phone would. Space presses Check, R presses Raise, 5 presses the fifth size chip and it glows briefly. He never looks at the keys and the screen tells him which one he hit.
Grows from: js/keys.js (keys already act by clicking the same buttons a tap would, one code path) and the existing button press styles in #actions (ROADMAP F: the Polish row, P1 4.0)
Borrowed from: Balatro's button squash on every click; the key-press animation of on-screen pianos in browser DAWs
First slice: In keys.js, add an `.is-pressed` class for 120 ms on the clicked element before it is clicked, with a CSS rule that scales it down and then back.

## I-490 · Bigger screens
**The Hover Shows The Landing** (next)
Pitch: Hovering Fold, Call or Raise on desktop previews where the chip would land and the pot as it would stand, as a faint ghost on the table, before he clicks.
The moment: Levi's mouse drifts over Call at 1366 wide. A pale chip appears in front of his seat reading 9 BB and the pot line shows "pot 41 BB if you call" in dim text; he slides right to Raise and the ghost chip grows to 22.5 and the pot line follows. He has seen the price of each button with the coach still silent; he clicks one. The ghost shows money only, never which button is right.
Grows from: the hero bet chip in front of his seat, #pot line, the always-on cost label under Call, table rules T2/T3/T11 (ghost obeys them), body.kbd badge CSS in the stylesheet (ROADMAP F: P1 feel, price visible before the click)
Borrowed from: Google Maps route preview (hover a route and the trip time shows before you commit); own
First slice: A mouseenter/mouseleave on #actions buttons (hover: hover only) that fills the existing hero chip in a .ghost class at 40% opacity and a dim span in #pot; it never touches a grade, hint or the green pick, and sizes come from the same sizes(L)/call amount the click uses.

## I-491 · Bigger screens
**Table Focus** (next)
Pitch: One key slides the docked left and right panes away and lets the oval grow to fill 1366 wide, with the cards and action buttons scaled up in step, and the same key brings the panes back.
The moment: Levi is on hand eleven of an evening session, bored of the side panes full of last-hand review. He taps Z. The panes glide out, the felt widens, his hole cards grow and the three action buttons become big as the phone's. He plays four hands with one hand, and when a hand ends the review pane stays shut until he taps Z again, so nothing makes him choose between table and study.
Grows from: js/desk.js docked panes (left nav, centre table, right coach) and OVAL seat spots, keys.js action list (a new "focus" action), table-rules.js T1 to T13 which must hold at the wider oval (ROADMAP F: P1 feel, the phone's big table on desktop)
Borrowed from: Zen / reader mode in browsers and editors (one key hides the chrome and gives the text the room); own
First slice: add('focus','table',...) in keys.js toggling a body.focus class; desk.js drops pane widths to 0 and deskSpots() recomputes with the full width; run the existing table-shots rules at 1366x768 in focus mode before it ships.

# stretch

## I-415 · Bigger screens
**Landscape Table** (stretch)
Pitch: Turn the phone sideways and the table opens wide, with the board in the middle and the coach line and actions on the right side for a second thumb.
The moment: Levi lays the phone flat on his knee, the board spreads across the screen, and the grade chip sits where his right thumb already rests.
Grows from: the table layout rules in tools/table-rules.js, which must hold at the landscape size too (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: A landscape frame of the practice table, run through table-shots with the full rule set, with no portrait change.

# leap

## I-427 · Bigger screens
**Four Keys, Every Room** (leap)
Pitch: The app gets one fixed four-slot verb map: the same four positions mean "safest / middle / strongest / more", whether that is Fold · Call · Raise · sizes at the table or the four answers of a Today spot. On desktop at 1366 and on a Bluetooth gamepad it maps to four keys or face buttons, so the whole app plays one-handed from the couch on the TV.
The moment: Saturday night, laptop on the TV, Levi on the couch with one hand on a cheap gamepad and the other on his coffee. On the table, the left face button folds. On the Today spot that follows it, the same button is "Fold" again, and on rung 1 it is "Nothing yet", the humblest answer. He gets through a 13-spot Today set and 20 hands without touching the trackpad.
Grows from: The four-answer layouts already in the app: Today's Fold / Call 9 BB / Raise to 22.5 / Raise to 31.5, the placement test's Check / Bet 34% / Bet 66% / Bet 100%, rung 1's Nothing yet / A draw / A weak pair / One decent pair, and the table's Fold / Call / Raise / ↑. They line up from passive to aggressive but are drawn as different grids on each screen. The desktop shots (pack *-desktop, 1366x768) are the same screens, wider. (ROADMAP F: v13-face P1, desktop and couch-TV sessions with no pointer)
Borrowed from: Hades on a controller. Attack, special, cast and dash keep the same face button in every room, every weapon and every boss, so the hands never relearn.
First slice: Keys 1–4 on desktop map to the four slots in left-to-right, passive-to-aggressive order on the table, Today and the Ladder drill, with a tiny key hint on each slot. Gamepad buttons follow through the Gamepad API.

## I-459 · Bigger screens
**The Couch Controller** (leap)
Pitch: His phone becomes a pure thumb controller for the table drawn large on the desktop or a TV, linked by scanning a code, with the phone buzzing under his thumb.
The moment: Levi sits across the room with the 1366-wide table on the TV and his phone held low like a Joy-Con: left swipe folds, right tap calls, hold to size a raise, and the phone rumbles on chips. The coffee never leaves his other hand and the screen he stares at is the big one.
Grows from: the existing phone table, desktop table at 1366 and the keyboard shortcuts (ROADMAP F: P1 4.0, desktop and phone feel)
Borrowed from: Nintendo Switch Joy-Con as a controller and the phone-as-remote model of the Wii U gamepad.
First slice: Two pages on the same home Wi-Fi pass actions to each other with a one-time code; the phone sends only fold/call/raise-size taps, and the desktop plays the hand as it does today.
