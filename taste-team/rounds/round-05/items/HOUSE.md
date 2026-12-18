STATUS: DONE
WHAT I TASTED: Read-only house list from the round brief, taken.md and essence.md "What exists"; the live app was not driven for this list.
THE FEELING: A practice table that answers to one thumb: the buttons are where the thumb already is, and every press gives back a small, earned beat.
BEST TEN SECONDS: The hand ends, the winner's pot slides across the felt, and the +BB result counts up in the review panel with the sound and haptic beat already in place.
STOLEN DETAILS: Gmail's Undo Send toast that stays on screen for a few seconds after Send (HOUSE-9).

ITEMS:
### HOUSE-1 · next · Hold To Lock The Bet
Pitch: A quick tap on the bet button only arms it; holding it for half a second locks the amount in, so a thumb rest never puts money in.
The moment: Levi's thumb drifts onto the bet button while he is holding a coffee, the button turns amber and says "hold to bet 4 BB", and he feels a small tick before the chips move.
Grows from: the Min and All-in buttons and the raise sheet above the keyboard on the practice table, both checked by tools/table-rules.js (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: Hold-to-confirm on the bet and raise button only, with the armed state shown in the same colour as the existing button.
Only me: no

### HOUSE-2 · stretch · Thumb-Sized Everything
Pitch: Every table button, chip and quick-size tap target is at least a thumb wide, measured on a 393 by 852 phone rather than on a desktop.
The moment: Levi taps the half-pot chip on a bus-jostled train without looking and hits it on the first try, and the sizing row never shifts under his thumb.
Grows from: the quick chips and hero bet chip in the size row, held to the readable-text floor (>= 11 px) and the T11 action-button clearance rule in tools/table-rules.js (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: A measured tap-target audit of the table screen with a 44-point floor, shown in table-shots output, and fixes only to the buttons that fail it.
Only me: no

### HOUSE-3 · next · Left-Hand Table
Pitch: One setting moves the action row, the raise sheet and the size chips to the left edge for players who hold the phone in their left hand.
The moment: Levi switches to his left hand for the evening and every button is still under his thumb, the table itself never moves.
Grows from: the Table section of Settings (Table / Coach / speed / auto-fold) and the raise sheet that sits above the keyboard (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: A mirror flag on the action row only, with the seats left where they are, checked in table-shots for both settings.
Only me: no

### HOUSE-4 · next · Your Turn Edge
Pitch: When it is his turn, the bottom edge of the phone glows softly and gives one short buzz, so he knows to look without reading a seat label.
The moment: Levi is half watching a cartoon, feels the single buzz, looks down, and sees the edge glow beside his own hole cards.
Grows from: the turn-order highlight on the seats (off by default) and the sound and haptics already sent on earned beats (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: A soft edge glow and one buzz on his own turn, default off, with a Settings toggle.
Only me: no

### HOUSE-5 · next · Deal The Next Hand For Me
Pitch: After a hand, the next one deals itself after a short pause, and one tap or a swipe up on the felt stops it so he can read the review.
The moment: Levi finishes a hand with his thumb, the next cards land before his thumb has moved, and he taps once to hold the table while he reads the +BB line.
Grows from: the end-of-hand review panel and its continue button on the practice table (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: An auto-deal toggle with a pause-on-tap rule, off by default, tested in table-shots at the end-of-hand frame.
Only me: no

### HOUSE-6 · stretch · Hands Drawer From The Bottom
Pitch: Swipe up from the bottom edge to pull out a drawer of his last hands, and swipe down to put it away without leaving the table.
The moment: Levi wants to see the hand he lost two spots ago, thumbs up from the bottom edge, and the drawer slides up over the felt with the hand already open.
Grows from: the Hands list and Hand review screens that open from the table today (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: A bottom drawer that shows the last five hands as a list, opened and closed by a swipe, with no changes to the hand records.
Only me: no

### HOUSE-7 · stretch · Landscape Table
Pitch: Turn the phone sideways and the table opens wide, with the board in the middle and the coach line and actions on the right side for a second thumb.
The moment: Levi lays the phone flat on his knee, the board spreads across the screen, and the grade chip sits where his right thumb already rests.
Grows from: the table layout rules in tools/table-rules.js, which must hold at the landscape size too (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: A landscape frame of the practice table, run through table-shots with the full rule set, with no portrait change.
Only me: no

### HOUSE-8 · stretch · Drag Your Own Action Row
Pitch: Long-press the action row and drag it up or down to the place his thumb already rests, and the position is kept for every session.
The moment: Levi drags the row a finger-width higher on his phone, lets go, and the buttons settle where his thumb naturally lands; the next time he opens the table they are there.
Grows from: the bottom action row and the swipe-to-fold gesture, which stays as it is (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: Vertical drag of the action row inside a fixed safe band, stored as one number in settings, with table-shots run at the two extremes.
Only me: no

### HOUSE-9 · next · Undo The Last Press
Pitch: A short toast after any fold, check or call says "Undo" for a few seconds, and tapping it puts the action back before the next card is dealt.
The moment: Levi folds with a slip of the thumb, the toast says "Undo" for three seconds, he taps it, and the hand is back in front of him with his own two cards.
Grows from: the swipe-to-fold gesture and the action buttons on the practice table (ROADMAP F: v13-face P1 4.0)
Borrowed from: Gmail's Undo Send, a toast that stays a few seconds after Send and turns the send back into a draft
First slice: An undo toast on fold only, reverting the action before the next street, with no record written until the hand is decided.
Only me: no

### HOUSE-10 · next · Count The Win Up
Pitch: When he wins a pot, the +BB number counts up from zero in the review panel, with a short chip sweep into the winner's seat.
The moment: Levi wins a big pot, the chips slide across the felt into his seat, and the +BB number climbs from 0 to 14.2 while the sound plays.
Grows from: the +BB results shown in review panels and the bet chips in each seat (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: A count-up on the +BB number only in the review panel for a pot he won, with the final value unchanged and checked against the stored record.
Only me: no

### HOUSE-11 · stretch · Thumb Zone Map
Pitch: A one-time thumb map on first play shows which parts of the phone his thumb reaches with one hand, and the table is laid out to match it.
The moment: On his first session he holds the phone one-handed, the map lights up the reachable band, and the buttons he was stretching for now sit inside it.
Grows from: the first-run flow on the Table and the table-rules layout checks (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: A static reach band drawn from a single hold position, tested on the 393 by 852 frame only.
Only me: no

### HOUSE-12 · leap · Walk-And-Play By Ear
Pitch: The practice table runs with the screen dark: each hand is read aloud, each decision is a swipe you feel, and the grade is spoken after the hand.
The moment: Levi is on a walk with earbuds in and the phone in his pocket; he swipes left to fold, feels the beat, and hears "good fold, 0.4 BB saved" a few seconds later.
Grows from: the swipe-to-fold gesture and the sound and haptic beats on earned plays, which already carry the feel without a screen (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: A screen-off practice mode for one street of one spot family, with the spoken grade read from the existing reveal text.
Only me: no

SAW BROKEN: nothing
