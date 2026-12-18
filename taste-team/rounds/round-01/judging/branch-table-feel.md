# Branch: Table feel

# next

## I-069 · Table feel
**Cards you can hold** (next)
Pitch: Press and hold your two hole cards and they lift, tilt toward your thumb and wobble to rest when you let go.
The moment: Levi is waiting for the next deal on the couch, thumb resting on the 8 and 6. The cards rise a few pixels, a faint sheen slides over the faces as he rolls his thumb, and a soft impact tick lands when he lets go and they settle with one small overshoot. Nothing was asked of him and nothing changed; it just feels like holding paper.
Grows from: the hero hole cards in the bottom-left of the table, the "swipe up to fold" hint, js hero box (ROADMAP F: the Face number)
Borrowed from: Balatro: card tilt toward the pointer and settle with overshoot
First slice: Pointer-down on the hero cards adds a CSS tilt from touch position and a 12 ms impact haptic; pointer-up springs back. Swipe-up to fold still wins past a threshold.

## I-070 · Table feel
**Sloshing chip stacks** (next)
Pitch: Tap or hold any seat's bet chip and it spins, stacks or riffles, with a tick for each chip.
The moment: A BTN chip sits at "6 80%". Levi holds his own stack number and a short tower of chips grows beside it, one selection tick per chip, then tips over when he lets go. He does this twice while thinking about nothing, then taps Call.
Grows from: the bet chips with BB and % in front of each seat (table-rules T2-T4), the hero stack box "98" (ROADMAP F: the Face number)
Borrowed from: Apple HIG haptics: selection feedback per detent; own for the riffle
First slice: Hold on the hero stack number spawns a decorative stack inside the hero box (T12 safe, no layout shift) with a tick per chip; the chips fade out on release.

## I-071 · Table feel
**The size row is a keyboard** (next)
Pitch: Drag a finger along Min / 2.5x / 3x / 4x / Pot / All-in and each stop plays its own pitch and tick, bottom note to top.
The moment: Levi slides his thumb across the size chips without committing. Min is a low click, Pot a fuller one, All-in a rising chord with a heavy impact. The raise button's number ticks along. He lifts off to the side and nothing is bet.
Grows from: the size row (Min, 2.5x, 3x, 4x, Pot, All-in) above the Call/Raise buttons and the raise sheet (ROADMAP F: the Face number)
Borrowed from: PokerStars: size chips that behave like a slider; Apple HIG selection haptics: a tick per detent
First slice: pointermove across the chips fires a tick and a tone per chip entered; release outside the row commits nothing.

## I-109 · Table feel
**Twenty taps in the hand** (next)
Pitch: Run it back stops being a picture and becomes something he feels. After a lost pot, the twenty sampled runouts play as twenty haptic beats on the phone, a light tap for each win and a heavy thud for each loss, fast enough that the average lands in his palm before the number shows on screen.
The moment: He lost 8 BB on a call and is annoyed. He taps Run it back, holds the phone, and feels it: thud, tap, thud, thud, tap, tap, thud... twenty beats in three seconds, more thuds than taps but not all thuds. Then the screen: "Won 7, lost 13, average -1.6 BB. Same as the app said." He has felt that one hand was one beat out of twenty.
Grows from: The sampled-runout debrief and the "-1.6 BB avg" line (I-052), the haptic vocabulary with one job per buzz type (I-075), sound and haptics on earned beats (ROADMAP F: the Face number; ROADMAP A: the average shown as a lived average). Feel only: the grade and stored numbers are unchanged, and only after a practice hand.
Borrowed from: CROSS I-052 + I-075
First slice: On the end-of-hand block for lost pots, sample 20 runouts from the real board and the table's range model, play them as navigator.vibrate patterns (short = win, long = loss) with a matching flip of 20 small cards, then show won/lost/average.

# stretch

## I-007 · Table feel
**One-thumb table** (stretch)
Pitch: The whole table is playable with one thumb, using a bottom action arc and a sizing slider in thumb reach.
The moment: On a bus with one hand free he raises to the right size without looking at the screen.
Grows from: The simulated phone table and its action controls.
Borrowed from: own
First slice: Bottom action arc and thumb-reach slider on one table size, tested on the iPhone 17e rig.

## I-072 · Table feel
**Poke a face** (stretch)
Pitch: Tap a seat's face and that character does a small move, such as Cal tipping his cap or Bea spinning her goggles.
The moment: Levi taps Cal during a quiet preflop. Cal squints, grins and the mustache wiggles for a second. Cal's face never says anything about his hand or his type beyond what the table already shows. Levi taps Bea next to see what she does.
Grows from: the 78 faces on every seat and the rival-card quotes ("I didn't drive here to fold") (ROADMAP F: the Face number)
Borrowed from: Balatro: jokers that wobble when touched; own
First slice: One idle loop and one tap reaction per face on the four rival characters, as short sprite or CSS animations; tap the tap-to-open profile after it.

## I-073 · Table feel
**The felt hums** (stretch)
Pitch: A quiet ambient track plays under the table and every tap on the felt, a card or a button is a note quantised to its beat.
The moment: On the desktop at 1366 Levi taps empty felt between hands. Each tap lands a soft note in the key of the hum, on the next beat. Fold, call and raise each get a note too, so a hand becomes a short phrase. The hum thickens a layer on the turn and the river and thins at the next hand.
Grows from: the existing sound and haptics on earned beats, js sound, sound-library (ROADMAP F: the Face number)
Borrowed from: Tetris Effect: music that quantises every move to the beat and layers per stage
First slice: One looping pad from sound-library, a beat clock, and note-on-tap quantised to the next eighth, with one layer per street. Off by default, in Settings.

## I-074 · Table feel
**The muck is a pile** (stretch)
Pitch: Cards you fold skid across the felt with spin and land in a muck pile that stays and can be nudged.
The moment: Levi flicks up to fold 7-2. The two cards leave his thumb with a little rotation, glide to the middle, and settle on a pile near the dealer. Later in the hand he drags a finger through the pile and the cards slide a little, then stop.
Grows from: swipe-up-to-fold on the hero cards, the grayed-out "FOLD" tags above seats (ROADMAP F: the Face number)
Borrowed from: own
First slice: On fold, animate the cards to a fixed point of the felt away from board, pot and chips (T1/T2 safe) and leave a pile for the rest of the hand.

# leap

## I-075 · Table feel
**The table you feel with eyes shut** (leap)
Pitch: Each opponent has a signature tap rhythm so a whole hand can be played by feel, with the screen dimmed.
The moment: Levi lies back on the couch with the phone on his chest. A short double tap is Bea betting. A slow heavy tap is Carl. A rising three-tap is a raise. Fold, call and raise confirm with the OS success, warning and error buzz types and nothing else. He plays six hands to the pattern and only then looks at the screen.
Grows from: the per-seat bot types (station, maniac, nit, casual, reg) and the sound and haptics on earned beats (ROADMAP F: the Face number)
Borrowed from: Apple HIG haptics: impact, selection and notification as a vocabulary, one job each
First slice: A settings toggle that maps three rhythms to Bea, Cal and Carl actions, in a simulated hand only, never during a live hand on the real site.

## I-076 · Table feel
**The felt is a real surface** (leap)
Pitch: The table becomes a physics surface where chips are loose objects: tilt the phone and the pot slides, drag them with a thumb or the desktop mouse.
The moment: At showdown the pot pile sits in the middle. Levi tilts the phone left and the chips pour toward the rail with a rattle, then a swish of selection ticks. On the desktop he drags the pile with the mouse and the chips bump, stack and settle by themselves.
Grows from: the blue felt table and the pot line "POT 13.5 BB" and the BTN +18.6 BB chip at end of hand (ROADMAP F: the Face number)
Borrowed from: Balatro: tactile objects with weight; own for the physics
First slice: A small 2D physics layer on a canvas under the seats and over the felt, with the pot chips as bodies and device tilt as gravity, laid out where board, pot and coach line are not (T1/T2).
