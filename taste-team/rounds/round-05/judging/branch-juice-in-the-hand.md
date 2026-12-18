# Branch: Juice in the hand

# next

## I-418 · Juice in the hand
**Count The Win Up** (next)
Pitch: When he wins a pot, the +BB number counts up from zero in the review panel, with a short chip sweep into the winner's seat.
The moment: Levi wins a big pot, the chips slide across the felt into his seat, and the +BB number climbs from 0 to 14.2 while the sound plays.
Grows from: the +BB results shown in review panels and the bet chips in each seat (ROADMAP F: v13-face P1 4.0)
Borrowed from: own
First slice: A count-up on the +BB number only in the review panel for a pot he won, with the final value unchanged and checked against the stored record.

## I-442 · Juice in the hand
**Held Breath** (next)
Pitch: When the last chips go in with cards still to come, the table goes dark except the pot and the live seats, the board waits a heartbeat, and then the card turns.
The moment: Levi has shoved top pair into a station and calls; the felt dims, the two faces still in glow, the pot big in the middle, one slow thud in the phone. The turn card lands in the quiet. The loudest second of the table now looks like the loudest second.
Grows from: the all-in runout and the pot line at the centre of the felt, plus the existing sound and haptics on earned beats (ROADMAP F: P1 table feel)
Borrowed from: ClubWPT/PokerStars all-in runout drama and a cockpit's quiet before a critical call-out
First slice: On an all-in with cards to come, dim everything but the pot and live seats, hold 600 ms, then deal each runout card with a single beat.

## I-453 · Juice in the hand
**Flick to the Muck** (next)
Pitch: Folding becomes a flick: how fast his thumb leaves the screen decides how far his two cards skid toward the dealer, and a slow drag that stops short springs back into his hand.
The moment: Levi, coffee in his right hand, holds 7-2 on the couch and flicks the cards up with his thumb. They skid across the felt, spin a quarter turn and stop in a small face-down muck pile by the button with a soft slap. Last hand he dragged too lazily, the cards wobbled halfway and sprang home, and he grinned and did it properly.
Grows from: the "swipe up to fold" hint and the hole-card lift on the table (the cards already go see-through under the thumb) (ROADMAP F: P1 4.0, feel of the table)
Borrowed from: Marvel Snap card drag: release over the lane commits, release short springs back with a little overshoot.
First slice: Add release velocity to the existing swipe: fast flick = cards travel the whole way and land on a muck pile for the rest of the hand; the fold itself and its timing stay exactly as now. Seats and chips stay clear (muck sits inside the felt, away from every bet chip).

## I-455 · Juice in the hand
**The Pot In Your Thumb** (next)
Pitch: Press and hold the POT number and the phone rolls a rumble whose weight and length tell him how big the pot really is, like feeling marbles in a box.
The moment: Levi isn't sure if the pot is a small one or a monster. He holds his thumb on the POT figure and feels a light skitter that is one chip per bet, then a thick rolling thud when the 272 BB pot from the all-in hand is there. He stops looking at the number, and the number at the table stops being the only way to know.
Grows from: the POT readout under the board and the sound + haptics on earned beats already on the table (ROADMAP F: P1 4.0, feel)
Borrowed from: Nintendo Joy-Con HD rumble in 1-2-Switch's marble box and ice-cube glass, where you feel how many objects are inside.
First slice: Hold on POT plays a pattern from the true pot in BB: one tick per bet already in it, then a roll sized by log of the pot; reads only numbers already on screen and writes nothing.

# stretch

## I-456 · Juice in the hand
**Showdown In Turn Order** (stretch)
Pitch: At showdown the cards turn over one player at a time in the order they acted, with a rising beat, his own last, and a thumb tap skips to the end.
The moment: Levi called the river. The cards don't all flash at once: the big-bet player flips first, then the caller, each with a bigger sound, and the whole table leans in on the last flip, his own. He feels the hand end as a reveal, not a report, and taps to skip when he's done savoring.
Grows from: the end-of-hand board with the winner's cards on his seat and the "+7.6 BB" winner chip (ROADMAP F: P1 4.0, feel of results)
Borrowed from: Marvel Snap's end-of-turn reveal, where each location flips cards in a fixed order and the tension builds to the last one.
First slice: Sequence the existing reveal by action order, 350 ms apart with a rising tick; seats and chips stay where they are, so every table rule holds.

## I-458 · Juice in the hand
**The Session Riff** (stretch)
Pitch: Every tap at the table plays a note of one slow tune, so a whole session of hands comes out as a short song he can play back.
The moment: Levi folds, folds, raises, and the notes land in a pleasant pentatonic run; a big pot makes the tune swell for two beats. After ten hands he taps a tiny speaker on Home and hears his night played back in fifteen seconds. He couldn't tell you what he won, and he wants to play another ten.
Grows from: the sound and haptics already tied to earned beats on the table, and the after-session moment on Home (ROADMAP F: P1 4.0, play with no goal)
Borrowed from: Tetris Effect, where every move quantizes to the music, plus Joy-Con HD rumble's idea that a touch has texture.
First slice: Map action to a note on a fixed scale (fold low, call middle, raise high) and record the sequence in memory only; playback is a button on the after-session screen. Notes never depend on a grade.

# leap

## I-483 · Juice in the hand
**Eyes-Closed Deal** (leap)
Pitch: Every street and every opponent move has its own haptic pattern, so the practice table can be followed with the phone in his lap and the screen face down.
The moment: Levi has a toddler on one knee and a coffee in the other hand, and he is not looking at the phone. A riffle buzz means cards are coming, three quick slaps is the flop, a slow double thump is someone raising, and a single soft tick means it is his turn. He feels it is on him, turns the phone over, and the hand is exactly where the buzzing said it would be.
Grows from: the practice table's action log and turn-to-act state in js/app.js, with the existing sound and haptic hooks (ROADMAP F: the Polish row, P1 4.0)
Borrowed from: Apple HIG haptic patterns (impact, selection, notification as a fixed vocabulary); Tetris Effect (a game you can feel before you see it)
First slice: A "Table by feel" toggle in settings that maps six events (deal, flop, turn, river, someone raised, your turn) to six navigator.vibrate patterns, with a small legend in the same panel.

## I-484 · Juice in the hand
**The Felt Ripples** (leap)
Pitch: Any touch on empty felt sends a soft ring across the cloth with a low tick, and the rings nudge the chips on the table a hair so the whole surface feels alive.
The moment: Between hands, waiting for a bot, Levi's thumb rests on the felt and drifts. A ring grows out from it, hits the pot stack and makes the chips shiver, and a quiet note plays. He does it three more times with no goal at all, then the next hand deals and the felt goes still.
Grows from: the felt layer under #seats and the bet chips on the table, drawn beneath every seat part so tools/table-rules.js T1-T4 still hold (ROADMAP F: the Polish row, P1 4.0)
Borrowed from: Balatro's idle card wobble and scale-on-hover; Tetris Effect's music answering each move; the water-ripple lock screens on phones
First slice: A pointerdown on empty felt draws one CSS ring that fades in 600 ms and plays one tick from the sound library; chips get a 2 px shiver and return to their exact spots.
