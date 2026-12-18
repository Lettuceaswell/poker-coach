# Branch: Other hands in the room

# next

## I-462 · Other hands in the room
**Lap Guard** (next)
Pitch: Touches that are wider than a thumb, or that land in two places at once, never fold or call; they just make the button shiver.
The moment: Levi has a toddler on his lap, a coffee in the other hand, and the child slaps the screen with a flat palm just as Fold is under it. Nothing happens except a small shiver on the button and a soft buzz; his next thumb tap, a clean small contact, goes through. The kid giggles at the shiver, and he never loses a hand to a fist.
Grows from: the Fold / Call / Call-any button row at the bottom of the table and the swipe-to-fold gesture, plus the layout rules in tools/table-rules.js (ROADMAP F: P1 4.0)
Borrowed from: one-handed parenting phone use (large-contact rejection that phone makers ship for palms) and Overcooked-style tolerance for the second pair of hands
First slice: ignore any touch with contact radius above a threshold or with two simultaneous touches on the action row, and give the shiver; swipe-to-fold must need a single finger moving a clear distance.

## I-466 · Other hands in the room
**Look, Don't Tap** (next)
Pitch: Press and hold the pot and the table locks into look-only: the next person can read the hand and seat names but no button acts.
The moment: Levi's brother asks "what's that fish doing?" so Levi holds the pot with his thumb, and the buttons grey with a small lock. The brother can tap any seat and see a plain card (name, true bot type, count of hands seen), turn over nothing, and click nothing that costs a chip. Levi taps the pot again and play is back exactly where it was.
Grows from: the seat faces and the named-regular roster (true bot types and plain counts) and the pot label at the table (ROADMAP F: P1 4.0)
Borrowed from: pass-and-play apps' read-only "spectate" cover; the over-the-shoulder viewer who leans in without touching
First slice: a long-press on the pot sets a flag that disables the action row and shows the seat card on tap; hints still never appear before he acts.

## I-477 · Other hands in the room
**A Palm Parks The Hand** (next)
Pitch: When a flat palm or two fingers land on the practice table, the hand doesn't fold or call; it parks, frozen exactly where it was.
The moment: Levi is facing a turn bet with Q♥T♥ when the toddler slaps the glass with a whole hand right over Call. The felt goes dim under a "Parked" plate with one hard click, his cards turn face down, and the toddler laughs at the click. Levi sets the coffee down, pulls up with one thumb, and the turn bet is still waiting for him, untouched.
Grows from: The Lap Guard's wide-contact and two-touch check on the Fold / Call / Raise row and the Park Notch's frozen game object and "Parked" plate; the swipe-to-fold on the hero cards still needs one finger moving a clear distance, so the gesture he trusts stays the same (ROADMAP F: v13-face P1 4.0, no hand lost to a second pair of hands)
Borrowed from: I-462 × I-445, CROSS: palm rejection from phone makers (a contact wider than a finger is not a finger) joined with the gearshift park detent; the reject becomes the shift into park
First slice: In the table's touch handler, a touch with radiusX/radiusY above a threshold or a second simultaneous touch anywhere on the felt calls the same park routine as the pull-down, with one switch-tick haptic from js/sfx.js; one-thumb pull-up resumes. Nothing written to the ledger until the hand ends.

# stretch

## I-461 · Other hands in the room
**Pass The Phone Hand** (stretch)
Pitch: He taps the pass chip, the phone turns to a big "Pass to a guest" cover, and a friend plays exactly one hand at the table with their own name and a plain seat, and none of it is written anywhere.
The moment: Levi's brother-in-law says "let me try one." Levi thumbs the pass chip; the felt dims to a cover with a big "Hand it over" and the guest's chosen avatar. The guest plays one unrecorded hand, no grade, no chip, no rating, and when it ends the phone shows only the pot and "Pass it back"; Levi's own bankroll, ledger and streak never moved.
Grows from: the table's seat faces (78 avatars) and the "You" seat on Home; the hand ends on the existing end-of-hand screen (ROADMAP F: P1 4.0, the table row in COMPARISON.md "Play vs bots with feedback")
Borrowed from: Ticket to Ride and Carcassonne pass-and-play apps: the full-screen "Pass to" cover before a handoff
First slice: one chip in the table's top bar that deals a hand into a throwaway session (nothing stored), with a cover screen on each side of the hand.

## I-465 · Other hands in the room
**Tell It At The Fridge** (stretch)
Pitch: After a hand he wants to talk about, one thumb tap shows the hand as the one-breath sentence a friend would tell, big enough to read aloud.
The moment: Levi tilts the phone to the person on the other cushion: "Listen, I had ace-deuce in the big blind, three of them limped, flop was two-seven-king..." The card in front of him says it in plain words, one breath, one line per street, no numbers and no grade. They argue the hand the way the Thursday game does, and the argument is about his decision, not the chart.
Grows from: the hand replay and the Hands list, and the plain hand names already on the hand card ("Ace-2 offsuit") (ROADMAP F: P1 4.0)
Borrowed from: the Thursday home game and the fridge ledger: the hand is a sentence told aloud; Daily Racing Form past-performance lines, one dense line read to the next person
First slice: a plain-words "tell" built from the existing hand record (hole cards, board, actions, pot), shown at 20+ px on one card from the end-of-hand screen.

# leap

## I-460 · Other hands in the room
**Lap Mode** (leap)
Pitch: A tiny toddler-safe toy table opens when the phone is grabbed by little hands, so the real hand pauses and random taps only make chips clink and faces giggle.
The moment: Levi's child grabs the phone mid-hand. He shakes it once, the table swaps for a soft playroom where every tap makes a chip stack and a face grins, and nothing about his hand is touched. When the child is done he swipes back up the way he would a lock screen and the cards are as he left them.
Grows from: the 78 faces and chips already on the table, and the Hand-in-progress state (ROADMAP F: P1 4.0, fun to touch with no goal)
Borrowed from: Tetris Effect's reactive touch and the iPhone swipe-up unlock; own idea for the toddler on the lap.
First slice: A shake or three-finger tap swaps the table for a layer of tappable faces with sounds, with a slow swipe-up to return; the live hand is frozen, never acted for.

## I-464 · Other hands in the room
**Drop-In Dealer** (leap)
Pitch: A friend scans a code on the couch, their phone becomes one big "Deal" button, and Levi's table only turns the next card when the friend taps it.
The moment: Sam picks up a phone, scans the code on Levi's table, and sees a single wide button with a card back on it. Levi folds to a bet, the flop waits face down, and her tap makes the three cards slap down on his felt with a short buzz in his hand; she did that, and he felt it. She leaves again as simply as she came; nobody made an account.
Grows from: the table's board slots (five blank rounded cards under the felt) and the sound/haptic beats shipped in v118 and v121 (ROADMAP F: P1 4.0)
Borrowed from: couch co-op drop-in controllers (a second player joins mid-round with one press and one small job); Poker Dealer (our own app) for who the dealer is
First slice: a peer-to-peer page with one button that sends "deal next" to the table, which holds the next card until it arrives and falls back to auto-deal when nobody is connected.

## I-467 · Other hands in the room
**Hot Seat Heads-Up** (leap)
Pitch: Two people share one phone for a heads-up practice match, with a "Pass to Sam" cover between each decision and a hold-to-peek at the hole cards.
The moment: Levi and Sam sit knee to knee with one phone and one thumb each. After he acts, the screen blacks out to "Pass to Sam"; she takes it, holds a thumb on the corner to lift her cards, lets go to hide them, and chooses. The only thing on screen they both read together is the pot and the faces, and it is a game of two, not a drill.
Grows from: the heads-up seating the 6-max "Tight table" already deals and the hand card (hole cards + hand name) at bottom right (ROADMAP F: P1 4.0)
Borrowed from: Ticket to Ride pass-and-play (the blackout handoff so hidden cards are never seen) and the Carcassonne app's shared turn marker
First slice: a hot-seat session of heads-up hands on the practice table, cards face down until a thumb is held, no ratings or grades touched.
