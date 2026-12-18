# Heat 1

## M01

### A
**Ghost Chips Until Thumb Lands** (next)
Pitch: The size chips (Min, 3x, 4x, 5x, All-in) sit at low weight until the thumb touches Bet or Raise, then brighten under the finger as the one place to slide.
The moment: Levi faces a flop bet; the screen shows Call and Raise with a faint row above them, nothing shouting. He lays his thumb on Raise and the row lights up; sliding to 3x and lifting commits it, the way Things 3's plus drops into a list. The row was never gone, so a beginner can read every size, but the resting screen is down to Fold, Call, Raise.
Grows from: the size-chip row above the action buttons ("Min 3x 4x 5x All-in") on the flop-facing-a-bet screen, plus the "Min and All-in always offered" rule in tools/table-rules.js (ROADMAP F: P1 4.0, frictionless)
Borrowed from: Things 3 Magic Plus (the one button you drag onto its destination, with the destinations woken only by the touch)
First slice: Drop the chip row's opacity and saturation to 35% at rest (Min and All-in stay legible and tappable), and on touchstart over the Bet or Raise button raise it to full and let a slide pick the nearest chip.

### B
**The Table Learns Your Thumb** (stretch)
Pitch: After a few hands the table works out which side his thumb lives on and slides the action row, size row and hole cards toward it.
The moment: Levi hands the coffee to the other hand and starts tapping with his left thumb. Three hands later the buttons have quietly slid a few points to the left and Call has grown a little wider, and the far corner stays reachable. He never opens settings.
Grows from: the bottom action row (Call, Raise, the arrow) and the size row (Min 2.5x 3x 4x Pot All-in) that run edge to edge today (ROADMAP F: P1 4.0, one-handed reach)
Borrowed from: iPhone Reachability and the Action button's idea that the phone fits the hand it is held in; the specific detail taken is that the control comes to the thumb, not the thumb to the control.
First slice: Count tap x positions over a session in memory; if 80 percent fall left or right of centre, shift the row 12 points toward that side. Min and All-in stay on screen every time.

## M02

### A
**Snap Deal** (next)
Pitch: The instant Levi folds, the table deals the next hand under his thumb while the rest of the old hand plays out small and dim in the corner.
The moment: He flicks a trash hand away and, before the card has stopped sliding, new cards are already landing in front of him; the old pot finishes quietly as a one-line ghost at the top. He gets to his next real decision in two seconds instead of twenty.
Grows from: swipe-to-fold and the auto-fold setting (Settings: Table / speed); the fold motion is the app's cleanest gesture, so this makes it more frequent (ROADMAP F: P1 table feel)
Borrowed from: GGPoker Rush & Cash snap-fold: fold and the next hand is dealt at once, the old hand is gone from your attention
First slice: After a swipe-fold, start the next hand immediately and show the old hand's result as a one-line ghost, with the Hands list still holding it complete.

### B
**The Hint That Retires** (next)
Pitch: The cards' "swipe up to fold" line goes quiet after he has flung a hand away a few times, and the Fold button beside Call narrows to make room.
The moment: Levi, coffee in the other hand, is dealt 7-2 offsuit for the sixth time tonight and flicks the cards off without looking down. On the next deal the grey words under the cards are not there; where they were, the cards glow faintly at the top edge for one beat. The Fold button is still there, a little slimmer, one tap from where it always was.
Grows from: the hint span "swipe up to fold" in app.js (dealt cards), the swipe-to-fold block and the pre-action row (Fold / Call / Call any) (ROADMAP F: P1 feel, the thumb's first quiet win)
Borrowed from: Procreate's gesture teaching (shown until it is used, then never again); driver's-ed dual-control brake (the instructor's pedal stays installed) | partly own
First slice: Count swipe-folds in localStorage (face-only, never in a hand record); at 5 hide the hint text and give the Fold button 60% width. Stage 1 never fades it. A "bring it back" long-press on the cards restores the words.

## M03

### A
**Call Any Takes A Slide** (stretch)
Pitch: Once he has used the pre-action row (Fold / Call / Call any) many times and is past Stage 1, the row collapses to a single bar he drags left to fold or right to call any, with the words replaced by arrows his thumb already knows from swipe-up.
The moment: Levi, third seat from the button, tilts his phone and his turn is two players away. Where the three little buttons used to sit under the cards there is a thin bar with a handle; his thumb slides it right and the bar fills green-less grey with a single chip and "calls any". He does not read a word. If the action reaches him with a raise, the bar goes back to full buttons for that one decision, and the folded-out row is one press-and-hold away.
Grows from: the pre-action row in app.js (#actions [data-pre="callany"], [data-pre="check"], fold), the swipe-to-fold block, keys.js K (Call any) (ROADMAP F: P1 feel, support replaced by the gesture he already owns)
Borrowed from: Driver's-ed dual-control: the second pedal stays installed; and iOS Slide to Power Off, where the slide is the whole confirmation | partly own
First slice: Count pre-action uses in localStorage (face-only, never in a hand record); at 30 and Stage 2 or higher, render the row as a slide bar that fires the same data-pre click; the buttons return on any stage drop, any raise to him, or long-press. Stage 1 always keeps the three buttons.

### B
**The Park Notch** (next)
Pitch: Pull the table down with one thumb until it clicks into "Parked", and the hand you are in waits exactly where you left it.
The moment: Levi is on the flop with J♣2♣ when the baby monitor crackles. He drags his thumb down anywhere on the felt, feels one hard haptic click like a gear going into park, and the felt dims under a "Parked" plate with his two cards turned face down. He puts the phone on the couch arm knowing nothing moved.
Grows from: The top-left back arrow on the table (y 10, the corner farthest from a right thumb). Today, tapping it mid-hand drops the J♣2♣ flop hand without a word: Home opens, and Play deals a new hand to a new table at 100 BB. Today's practice already "picks up at item 2"; the table has nothing like that. (ROADMAP F: v13-face P1 4.0, the leaving-mid-hand step)
Borrowed from: The gearshift park detent: one notch you can find blind, with a feel you can't miss, and the car stays put until you shift out.
First slice: A pull-down past 120 px on the felt (and Space-hold on desktop) freezes the game object in memory, shows the Parked plate with one haptic, and pulling up again resumes the same hand. Nothing gets written to the ledger until the hand really ends.

## M04

### A
**Pre-Act In The Dark** (stretch)
Pitch: While the table is dark and bots are acting, a press and slide on the felt sets his pre-action (check/fold, call any) by direction, and a faint glow holds his choice until the action reaches him.
The moment: The table is quiet and dark; Levi is three seats from the action with 7♣2♦ and a toddler pulling his sleeve. He presses his thumb down, slides up, and a dim "Check / fold" glow sits over his cards. He looks away; when it's his turn the hand folds itself the way he chose, and the next one is already dealing.
Grows from: The existing pre-action row (Fold / Call / Call-any), the dark-between-turns table, and the Thumb Ring's directions (left = check or call, up = fold); same three choices the pre-action row offers, the row stays visible and tappable, and nothing hints at what's coming before he acts (ROADMAP F: v13-face P1 4.0, hands played without the thumb leaving its resting band)
Borrowed from: I-437 × I-425, CROSS: the dark cockpit's quiet panels joined with Vampire Survivors' stick that appears where the thumb lands; the dark time stops being dead time and becomes where his next move gets set
First slice: While a bot is acting, a press and slide on the hero card area maps to the existing pre-action buttons (up = check/fold, left = call any), shows a dim label over his cards, and a tap on the label clears it. Run it through table-shots with T13 so the label never covers the board or a seat.

### B
**The Hand Tray Never Moves** (next)
Pitch: Every answer set in the app (table actions, Today, Drills, check-up, placement, Ladder drills) sits in one fixed tray at the bottom of the phone, at the same height every time, so the thumb learns one place.
The moment: On the couch, Levi's thumb hangs over the bottom of the glass between Today spots. The spot's text runs long or short, but Fold / Call / Raise / Raise land under the same thumb every time, and so do "Nothing yet / A draw / A weak pair / One decent pair" on rung 1. Each answer is a thumb press, not a thumb hunt.
Grows from: Measured at 393x852 on the live app, the answer rows wander. Placement answers start at y=593 on one spot and y=642 on the next, with All-in down at 766. Drills answers sit at 704–818. The Ladder rung-1 drill puts its four answers at about y=266–328 over an empty lower half (pack 05-rung1-drill-spot). The table row is at 579–641. "Stop" is up at the top-left (18,64) on every study screen. (ROADMAP F: v13-face P1, answer rows inside the bottom thumb zone → every study screen)
Borrowed from: Clash Royale. The four-card hand tray is the same strip in every match and every arena, and only the arena above it changes.
First slice: Dock the Ladder drill's answer row and its Hint into the same bottom tray Drills uses, keeping every button. Then check that the tray's top edge is the same y on 10 random Today spots.

## M05

### A
**Your Light** (stretch)
Pitch: One single colour on the edge of the whole screen means "the table is waiting on you", and it goes out the instant he acts, so he can look away and be called back by a light.
The moment: Levi is stirring a pot on the stove with the phone propped on the counter. A soft ring pulses at the screen edge, a small haptic taps, and his thumb comes down on the Call button without him finding his place first. When he acts, the edge goes dark and the table is quiet again.
Grows from: the existing earned-beat haptics (v118, v121) and the gold seat ring on the loose table (ROADMAP F: P1 table feel)
Borrowed from: cockpit master-caution light: one light, one meaning, silent until needed
First slice: A screen-edge glow plus one haptic tick that turns on only when the hero is to act and off on the tap, with no hints in it.

### B
**Showdown In Turn Order** (stretch)
Pitch: At showdown the cards turn over one player at a time in the order they acted, with a rising beat, his own last, and a thumb tap skips to the end.
The moment: Levi called the river. The cards don't all flash at once: the big-bet player flips first, then the caller, each with a bigger sound, and the whole table leans in on the last flip, his own. He feels the hand end as a reveal, not a report, and taps to skip when he's done savoring.
Grows from: the end-of-hand board with the winner's cards on his seat and the "+7.6 BB" winner chip (ROADMAP F: P1 4.0, feel of results)
Borrowed from: Marvel Snap's end-of-turn reveal, where each location flips cards in a fixed order and the tension builds to the last one.
First slice: Sequence the existing reveal by action order, 350 ms apart with a rising tick; seats and chips stay where they are, so every table rule holds.

## M06

### A
**Same Chairs When You Come Back** (stretch)
Pitch: When he leaves the practice table and comes back, the same faces are in the same seats, so coming back feels like sitting back down, not walking into a new room.
The moment: Levi sat with the purple-haired UTG and the man in the green cap, got pulled away, and comes back after lunch. The green cap is still in seat two and nods with a short "back" tag over his circle, and the purple-haired UTG still has the 97 stack she had. It feels like the table kept his chair for him.
Grows from: Returning to the table after the back arrow (12-return-to-table) or a reload (14-table-after-reload): every face changes, stacks reset to 100, and the table he left is gone. The faces (78) and the 40-name roster (js/roster.js) already exist; this keeps the seating, and bot types stay true. (ROADMAP F: v13-face P1 4.0, return feel)
Borrowed from: own
First slice: Save the seat-to-face map and the stacks in localStorage on leave and restore them on the next Play within the same day. A tiny "back" tag shows on each kept seat for the first hand.

### B
**A Palm Parks The Hand** (next)
Pitch: When a flat palm or two fingers land on the practice table, the hand doesn't fold or call; it parks, frozen exactly where it was.
The moment: Levi is facing a turn bet with Q♥T♥ when the toddler slaps the glass with a whole hand right over Call. The felt goes dim under a "Parked" plate with one hard click, his cards turn face down, and the toddler laughs at the click. Levi sets the coffee down, pulls up with one thumb, and the turn bet is still waiting for him, untouched.
Grows from: The Lap Guard's wide-contact and two-touch check on the Fold / Call / Raise row and the Park Notch's frozen game object and "Parked" plate; the swipe-to-fold on the hero cards still needs one finger moving a clear distance, so the gesture he trusts stays the same (ROADMAP F: v13-face P1 4.0, no hand lost to a second pair of hands)
Borrowed from: I-462 × I-445, CROSS: palm rejection from phone makers (a contact wider than a finger is not a finger) joined with the gearshift park detent; the reject becomes the shift into park
First slice: In the table's touch handler, a touch with radiusX/radiusY above a threshold or a second simultaneous touch anywhere on the felt calls the same park routine as the pull-down, with one switch-tick haptic from js/sfx.js; one-thumb pull-up resumes. Nothing written to the ledger until the hand ends.

## M07

### A
**The Hover Shows The Landing** (next)
Pitch: Hovering Fold, Call or Raise on desktop previews where the chip would land and the pot as it would stand, as a faint ghost on the table, before he clicks.
The moment: Levi's mouse drifts over Call at 1366 wide. A pale chip appears in front of his seat reading 9 BB and the pot line shows "pot 41 BB if you call" in dim text; he slides right to Raise and the ghost chip grows to 22.5 and the pot line follows. He has seen the price of each button with the coach still silent; he clicks one. The ghost shows money only, never which button is right.
Grows from: the hero bet chip in front of his seat, #pot line, the always-on cost label under Call, table rules T2/T3/T11 (ghost obeys them), body.kbd badge CSS in the stylesheet (ROADMAP F: P1 feel, price visible before the click)
Borrowed from: Google Maps route preview (hover a route and the trip time shows before you commit); own
First slice: A mouseenter/mouseleave on #actions buttons (hover: hover only) that fills the existing hero chip in a .ghost class at 40% opacity and a dim span in #pot; it never touches a grade, hint or the green pick, and sizes come from the same sizes(L)/call amount the click uses.

### B
**Four Corners, Every Screen** (stretch)
Pitch: Every answer set in the app, from table actions to Today and the Ladder's four rung-1 answers, sits in the same four-slot tray, and a short slide from the resting thumb toward a slot picks it, so one motion learned at the table works on every study screen.
The moment: On rung 1 of the Ladder, Levi's thumb is resting low on the glass the way it rests on the table. He slides it up-right a centimetre, the "One decent pair" slot glows under the slide, he lets go and it's answered. It's the same flick that means Raise at the table, and he did it without reading the labels twice.
Grows from: The Hand Tray's fixed bottom strip (the measured wandering rows: placement at y=593 vs 642, Drills at 704–818, Ladder rung-1 at 266–328, table at 579–641) and the Thumb Ring's press-and-slide on the hero card area; at Stage 1 every button stays lit and tappable, the slide is an extra way in, and the raise sheet still opens above the keyboard per table-rules.js (ROADMAP F: v13-face P1 4.0, answer rows inside the thumb zone on every screen)
Borrowed from: I-422 × I-425, CROSS: Clash Royale's one fixed card tray joined with Vampire Survivors' stick that appears where the thumb lands; the tray becomes the map the stick points into
First slice: One shared tray component with four fixed slots, used by the Ladder drill and Drills; a press anywhere in the bottom band followed by a slide of 30+ px toward a slot highlights it and release sends the same answer the button sends. On desktop at 1366 the four slots are keys 1 to 4.

## M08

### A
**The Turn Knocks Its Price** (next)
Pitch: When the action comes back to him on the quiet, dimmed table, a short sound tells him what it costs before he looks: one wooden knock for a free check, chip clicks for a call, a heavier stack-drop for a big one.
The moment: Levi is watching the toddler stack blocks while four bots act on a dark felt. He hears a single soft knock and knows without looking it's checked to him; two hands later he hears a thick clatter of chips and looks down already knowing someone has bet big into him. His eyes arrive at the lit buttons with the size of the decision in his head.
Grows from: The dark-between-turns table (lit seat on the move, lit hero buttons) and the sound + haptics module js/sfx.js, which already plays only on earned beats; the price comes from the "to call" number the Call button already shows, so nothing new is revealed and no hint arrives before he acts (ROADMAP F: v13-face P1 4.0, turn noticed without scanning)
Borrowed from: I-437 × I-455, CROSS: the dark cockpit's "a light means something needs you" joined with the Joy-Con marble box's "feel how many are inside", moved from the hand to the ear because iPhone has no vibration pattern, only one switch tick
First slice: Three sounds keyed off the call price in BB already on the Call button: 0 = knock, up to half pot = light chip clicks, more = a stack drop; off with the existing sound toggle, played only when the hero's buttons light.

### B
**One Run Under One Thumb** (leap)
Pitch: One press on Home starts a "run" that braids table hands, Today spots and his next Ladder drill into one unbroken stream under one thumb. Between pieces a three-card pick ("a hand / a spot / a drill") pops up the way a level-up does, and there are no menus until the run ends.
The moment: Levi presses the big yellow button with his coffee hand busy. He plays four hands, and a three-card pick slides up: "Cal's table · Today spot 5 · Rung 11 drill 3". He thumbs the drill, then two more hands, then a pick again. Twelve minutes later the run ends on one screen: hands played, spots answered and rungs inked. He never once used Back or All tools.
Grows from: The Home button "CHASE CAL / about 6 min", the Today set-end buttons (SEE IT ON THE ROAD / Play at the ClubWPT table / Again / Leak card), and All tools as the only way between rooms. Every number in the run is the same grade the rooms already give, and nothing is mixed: each piece keeps its own Balanced or vs this table record. (ROADMAP F: v13-face P1, room switches per session through menus → 0)
Borrowed from: Vampire Survivors. A run is one unbroken half hour steered by one thumb, and the only pause is the level-up card choice, which arrives in the flow.
First slice: "Start a run" on Home alternates 3 table hands with 2 Today spots for 3 cycles. The three-card pick is the only screen between them, and the run ends on the existing Today set-end panel.

## M09

### A
**Drag The Bet Onto The Felt** (stretch)
Pitch: Besides tapping, he can drag the Raise/Bet button up onto the felt, where a see-through chip in front of his own seat grows with how far he drags, and letting go bets that size. Dragging it back down onto the buttons cancels it.
The moment: Facing the BTN's 6 BB, Levi presses "Raise 12BB" and slides his thumb up toward the pot. A ghost chip sits in front of his seat reading 18 BB, then 24 BB, and the size chips (Min · 2.5x · … · All-in) light as he passes their mark. He changes his mind, pulls the thumb back down onto the button row, and the ghost fades with nothing bet.
Grows from: The table's Raise button (166,579) and its size row (Min 2.5x 3x 4x Pot All-in at y=535), the hero's bet chip, and the table-rules T2–T4 chip rules: the ghost always sits in front of the hero's own circle. Every button stays and Min and All-in are still offered. (ROADMAP F: v13-face P1, bets made with one thumb motion; mis-sized raises undone before commit)
Borrowed from: Clash Royale. A dragged card shows a see-through ghost troop where it will land, and dragging it back into the hand cancels the play with no elixir spent.
First slice: On the 8-max table only, a drag from Raise snaps the ghost chip to the existing size-row stops. Release commits the same action the tap would have sent, and a drag back cancels. Then run table-shots in every look with 0 breaks.

### B
**The Thumb Wheel** (leap)
Pitch: To size a bet he presses his own chip stack and circles his thumb around it like a dial, with a detent at each named size, Min at the start and All-in a full turn round, and lifts to commit.
The moment: Levi's thumb is down on his chips and he starts a slow clockwise circle. Each quarter turn clicks past 2.5x, 3x, pot, and the bet label above his stack changes with each tick. He passes pot, feels the click that says All-in is next, backs off one notch with a counter-turn, and lifts. The chip slides forward and the raise is made.
Grows from: the hero bet chip and the size row (#quick) in the table, with Min and All-in as the two ends of the dial and the raise sheet still reachable above the keyboard (ROADMAP F: the Polish row, P1 4.0)
Borrowed from: the iPod click wheel (circular motion as a scroll with detents); Apple's Digital Crown haptic detents
First slice: A pointer-angle handler on the hero chip that steps through the existing size chips by 60-degree arcs, with a selection tick per step and commit on pointerup; a small cancel zone below the dial.

## M10

### A
**Lap Mode** (leap)
Pitch: A tiny toddler-safe toy table opens when the phone is grabbed by little hands, so the real hand pauses and random taps only make chips clink and faces giggle.
The moment: Levi's child grabs the phone mid-hand. He shakes it once, the table swaps for a soft playroom where every tap makes a chip stack and a face grins, and nothing about his hand is touched. When the child is done he swipes back up the way he would a lock screen and the cards are as he left them.
Grows from: the 78 faces and chips already on the table, and the Hand-in-progress state (ROADMAP F: P1 4.0, fun to touch with no goal)
Borrowed from: Tetris Effect's reactive touch and the iPhone swipe-up unlock; own idea for the toddler on the lap.
First slice: A shake or three-finger tap swaps the table for a layer of tappable faces with sounds, with a slow swipe-up to return; the live hand is frozen, never acted for.

### B
**Four Keys, Every Room** (leap)
Pitch: The app gets one fixed four-slot verb map: the same four positions mean "safest / middle / strongest / more", whether that is Fold · Call · Raise · sizes at the table or the four answers of a Today spot. On desktop at 1366 and on a Bluetooth gamepad it maps to four keys or face buttons, so the whole app plays one-handed from the couch on the TV.
The moment: Saturday night, laptop on the TV, Levi on the couch with one hand on a cheap gamepad and the other on his coffee. On the table, the left face button folds. On the Today spot that follows it, the same button is "Fold" again, and on rung 1 it is "Nothing yet", the humblest answer. He gets through a 13-spot Today set and 20 hands without touching the trackpad.
Grows from: The four-answer layouts already in the app: Today's Fold / Call 9 BB / Raise to 22.5 / Raise to 31.5, the placement test's Check / Bet 34% / Bet 66% / Bet 100%, rung 1's Nothing yet / A draw / A weak pair / One decent pair, and the table's Fold / Call / Raise / ↑. They line up from passive to aggressive but are drawn as different grids on each screen. The desktop shots (pack *-desktop, 1366x768) are the same screens, wider. (ROADMAP F: v13-face P1, desktop and couch-TV sessions with no pointer)
Borrowed from: Hades on a controller. Attack, special, cast and dash keep the same face button in every room, every weapon and every boss, so the hands never relearn.
First slice: Keys 1–4 on desktop map to the four slots in left-to-right, passive-to-aggressive order on the table, Today and the Ladder drill, with a tiny key hint on each slot. Gamepad buttons follow through the Gamepad API.

## M11

### A
**Pass The Phone Hand** (stretch)
Pitch: He taps the pass chip, the phone turns to a big "Pass to a guest" cover, and a friend plays exactly one hand at the table with their own name and a plain seat, and none of it is written anywhere.
The moment: Levi's brother-in-law says "let me try one." Levi thumbs the pass chip; the felt dims to a cover with a big "Hand it over" and the guest's chosen avatar. The guest plays one unrecorded hand, no grade, no chip, no rating, and when it ends the phone shows only the pot and "Pass it back"; Levi's own bankroll, ledger and streak never moved.
Grows from: the table's seat faces (78 avatars) and the "You" seat on Home; the hand ends on the existing end-of-hand screen (ROADMAP F: P1 4.0, the table row in COMPARISON.md "Play vs bots with feedback")
Borrowed from: Ticket to Ride and Carcassonne pass-and-play apps: the full-screen "Pass to" cover before a handoff
First slice: one chip in the table's top bar that deals a hand into a throwaway session (nothing stored), with a cover screen on each side of the hand.

### B
**The Pot In Your Thumb** (next)
Pitch: Press and hold the POT number and the phone rolls a rumble whose weight and length tell him how big the pot really is, like feeling marbles in a box.
The moment: Levi isn't sure if the pot is a small one or a monster. He holds his thumb on the POT figure and feels a light skitter that is one chip per bet, then a thick rolling thud when the 272 BB pot from the all-in hand is there. He stops looking at the number, and the number at the table stops being the only way to know.
Grows from: the POT readout under the board and the sound + haptics on earned beats already on the table (ROADMAP F: P1 4.0, feel)
Borrowed from: Nintendo Joy-Con HD rumble in 1-2-Switch's marble box and ice-cube glass, where you feel how many objects are inside.
First slice: Hold on POT plays a pattern from the true pot in BB: one tick per bet already in it, then a roll sized by log of the pot; reads only numbers already on screen and writes nothing.

## M12

### A
**The Hand On Your Lock Screen** (leap)
Pitch: One practice hand waits as a notification with Fold, Call and Raise buttons, so a decision takes ten seconds anywhere with the phone still locked.
The moment: Levi is in the kitchen and the phone buzzes: "King-3 suited, BTN, facing 1BB." He presses Fold or Call on the lock screen and a second later the result and one line from the coach arrive. The toddler is still in his other arm.
Grows from: the Warm-up (pre-session, fills in the table he is about to play) and the coach reveal; practice table only, never the real site (ROADMAP F: P1 table feel)
Borrowed from: Rush & Cash's one-decision-at-a-time rhythm, and aircraft checklists that fit a single glance
First slice: A scheduled notification carrying one dealt preflop hand with two action buttons and a reply that opens the reveal.

### B
**Thumb Solo Night** (leap)
Pitch: An optional session at a higher stage where the action buttons dim into a glass strip and every move is a gesture he has already learned, with a card at the end counting how many he used.
The moment: Levi taps "Thumb Solo" on Today. The table looks the same with the action row ghosted; he flings to fold, drags the Raise to 50%, flicks his chip, two-finger taps Why. Thirty hands later a card reads "28 of 30 moves with no button" and he realises he never looked at the bottom of the screen.
Grows from: the table-rules layout, swipe-to-fold, pre-action row, T12-2/T12-3 gestures, the Today session launcher (ROADMAP F: P1 feel, graduation of the hand)
Borrowed from: FAA student pilot's first supervised solo (same plane, a supervisor on the ground, the endorsement); Vim (a session with the mouse unplugged) | partly own
First slice: A setting that dims #actions to 35% (still tappable, never hidden) for one session and counts gestures vs taps in the session record's face-only field. Grades and ratings unchanged.
