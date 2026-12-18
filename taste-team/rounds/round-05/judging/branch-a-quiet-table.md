# Branch: A quiet table

# next

## I-432 · A quiet table
**Only The Live Seats Speak** (next)
Pitch: When it is his turn, seats that already folded fade to a quiet ghost and lose their label, so the pot, the bettor and his cards are the whole picture.
The moment: A hand with five folded seats: UTG, BB, HJ and BTN ghosted with FOLD tags crowding the felt. Levi's turn comes and the folded faces drop to a faint outline, FOLD labels gone, leaving the CO who bet, the pot and his own cards. His thumb has one thing to read before it moves. Tap a ghost and the label comes back, so nothing is lost.
Grows from: the folded-seat avatars with FOLD tags around the table (UTG, BB, HJ, BTN in the 3-bet-pot screen); T1-T3 positions and bet chips stay where they are (ROADMAP F: P1 4.0, frictionless)
Borrowed from: Chessable's MoveTrainer (the board shows only what the one move needs) and Brilliant's one-interactive-per-screen lessons
First slice: Seats with folded status get opacity 0.25 and no "FOLD" tag while it is his turn; tapping one restores it for the street. Text size of remaining labels stays at or above 11 px (T7).

## I-437 · A quiet table
**Lights Out Between Turns** (next)
Pitch: When it is not his turn the table dims to a quiet dark, and the only lit things are the seat on the move and his own cards; when the action reaches him, the buttons and his ring light up.
The moment: Levi has a coffee in one hand and the toddler is bouncing on his knee; he glances away while four bots act. When he looks back, the table is dark except the gold ring on his seat and three lit buttons, so he knows in a quarter second that it is his call. He never scans for a highlight.
Grows from: the table's turn-order highlight (off by default) and the idle top half of the felt in the 393x852 table; all dimmed text stays >= 11 px so tools/table-rules.js T7 holds (ROADMAP F: P1 table feel)
Borrowed from: aircraft "dark cockpit" philosophy: annunciator panels stay dark in normal flight and a light means something needs the pilot
First slice: On the phone table, fade seat labels, last-action text and the top bar to about 40 percent while the hand is waiting on a bot, and snap them back as the hero's buttons light.

## I-478 · A quiet table
**The Turn Knocks Its Price** (next)
Pitch: When the action comes back to him on the quiet, dimmed table, a short sound tells him what it costs before he looks: one wooden knock for a free check, chip clicks for a call, a heavier stack-drop for a big one.
The moment: Levi is watching the toddler stack blocks while four bots act on a dark felt. He hears a single soft knock and knows without looking it's checked to him; two hands later he hears a thick clatter of chips and looks down already knowing someone has bet big into him. His eyes arrive at the lit buttons with the size of the decision in his head.
Grows from: The dark-between-turns table (lit seat on the move, lit hero buttons) and the sound + haptics module js/sfx.js, which already plays only on earned beats; the price comes from the "to call" number the Call button already shows, so nothing new is revealed and no hint arrives before he acts (ROADMAP F: v13-face P1 4.0, turn noticed without scanning)
Borrowed from: I-437 × I-455, CROSS: the dark cockpit's "a light means something needs you" joined with the Joy-Con marble box's "feel how many are inside", moved from the hand to the ear because iPhone has no vibration pattern, only one switch tick
First slice: Three sounds keyed off the call price in BB already on the Call button: 0 = knock, up to half pot = light chip clicks, more = a stack drop; off with the existing sound toggle, played only when the hero's buttons light.

# stretch

## I-440 · A quiet table · reached independently by 2 people
**Your Light** (stretch)
Pitch: One single colour on the edge of the whole screen means "the table is waiting on you", and it goes out the instant he acts, so he can look away and be called back by a light.
The moment: Levi is stirring a pot on the stove with the phone propped on the counter. A soft ring pulses at the screen edge, a small haptic taps, and his thumb comes down on the Call button without him finding his place first. When he acts, the edge goes dark and the table is quiet again.
Grows from: the existing earned-beat haptics (v118, v121) and the gold seat ring on the loose table (ROADMAP F: P1 table feel)
Borrowed from: cockpit master-caution light: one light, one meaning, silent until needed
First slice: A screen-edge glow plus one haptic tick that turns on only when the hero is to act and off on the tap, with no hints in it.

## I-468 · A quiet table
**Nap Felt** (stretch)
Pitch: When a child is asleep on him, a toggle turns the table to a dim warm felt with no sound and the softest buzzes, and everything still plays the same.
The moment: The child falls asleep on his chest mid-session. Levi thumbs the moon chip in the top bar; the blue felt goes dark amber, bet chips stop sliding and just appear, every sound mutes, and a fold is one gentle tick he feels in his hand. He plays the rest of the session without waking the child, and the screen never lights the small face.
Grows from: the blue felt and bet-chip rendering plus the sound and haptic settings in Settings (Table / Coach / speed) (ROADMAP F: P1 4.0)
Borrowed from: sleeping-baby phone habits (a dim room, no sound); night modes in e-reader and music apps that cut brightness and motion together
First slice: one moon chip that swaps the felt colors to a low-light set, mutes all sound, and drops haptics to the weakest pulse; grades and numbers are untouched.

# leap

## I-420 · A quiet table
**Walk-And-Play By Ear** (leap)
Pitch: The practice table runs with the screen dark: each hand is read aloud, each decision is a swipe you feel, and the grade is spoken after the hand.
The moment: Levi is on a walk with earbuds in and the phone in his pocket; he swipes left to fold, feels the beat, and hears "good fold, 0.4 BB saved" a few seconds later.
Grows from: the swipe-to-fold gesture and the sound and haptic beats on earned plays, which already carry the feel without a screen (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: A screen-off practice mode for one street of one spot family, with the spoken grade read from the existing reveal text.
