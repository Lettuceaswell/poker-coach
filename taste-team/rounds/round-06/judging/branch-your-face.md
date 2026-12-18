# Branch: Your face

# next

## I-497 · Your face
**Pick a painted avatar** (next)
Pitch: Let the player choose one of a small set of painted cartoon faces as his profile picture.
The moment: The first time he opens Settings he sees his own face among the bot faces he already knows, which makes the app feel like his. Changing it takes one tap and the change is instant.
Grows from: Profile pictures, pick one (ROADMAP F: frictionless)
Borrowed from: own
First slice: A grid of twelve existing bot portraits in Settings, with the chosen one saved to the account and shown in the header.

## I-499 · Your face
**Show your face at the table** (next)
Pitch: Put the player's chosen avatar on his seat at every table he plays and in his own header, so he sees himself in the game.
The moment: He sits down in the hand review and the hero seat carries his painted face instead of a generic outline. It reads as his game, and he is more careful with a seat that is his.
Grows from: Profile pictures, pick one or build one (ROADMAP F: frictionless)
Borrowed from: own
First slice: The hero seat in the table view reads the avatar image from the account and falls back to the default face when none is set.

## I-508 · Your face
**Your Colour Everywhere** (next)
Pitch: At sign-up you pick one colour, and from then on it is your seat ring, your chip stack, your "You" tag and your line on any chart a friend sees.
The moment: On the felt, his seat ring at the bottom glows teal, the exact teal he chose at the desk, and his bet chip in front of him carries a teal edge. Later, on a friend's Table Road, his face sits in a teal ring among the rivals, and he spots himself before he reads a name.
Grows from: the "You" tag under you.webp on Table Road, the seat ring and bet chips at the ClubWPT table, and the rating history chart in Progress (ROADMAP F: the face and account read as "mine" on every screen with zero extra taps)
Borrowed from: Mii Maker: the favourite colour picked once becomes that Mii's shirt colour in every game afterwards.
First slice: One colour pick (8 swatches) stored on the account, applied to the hero seat ring and the "You" tag on the road.

## I-511 · Your face
**The Card In Your Hand** (next)
Pitch: Your profile card is your face holding the two cards of your best decision ever, stamped with the day you first sat down.
The moment: His card shows his clay face holding 4♠ J♠, the turn where he gained +40, the felt behind him, and small type: "At the table since Dec 2 · Stage 1 · best decision +40 BB vs this table". A friend opens it and taps the two cards, and that exact spot plays for them to try.
Grows from: img/faces/you.webp (the "You" face already holds two cards) and the Today set end line "Biggest move: +40, 4♠J♠ turn, 4 players, facing 10.5 BB" (ROADMAP F: the profile shows something earned, not something bought)
Borrowed from: Pokémon Scarlet/Violet League Card: a photo of your own trainer with the date the journey started, made to be traded.
First slice: Pre-draw each face variant with two plain card fronts in hand, lay the best-move cards over those fronts, add the "since" date and one BB line labelled Balanced or vs this table.

## I-532 · Your face
**Photo Day After The Score** (next)
Pitch: The face is not chosen at the door; it is chosen at the moment the first rating is revealed, so the portrait becomes the face on your road, not a form step.
The moment: She has just seen 1078 and "Already past Bea". The next card is a photo booth: four pre-drawn frames of faces (not a builder yet) drop in like a strip from the slot, one try, and she taps the one that feels like her. The pick lands on the "You" bubble on the road, now at 1078 beside Bea's goggles. The booth strip stays in her profile as the day-one photo.
Grows from: the 12-placement-result screen ("Your starting Table Rating" then "SEE IT ON THE ROAD") and img/faces/you.webp (ROADMAP F: reward on first rating, picture-set completion rate)
Borrowed from: Passport photo booth (a strip of four, you keep one, the strip is the document) plus Switch first boot (icon picked, then it sits at the home screen straight away)
First slice: After the placement result, show four candidate faces from the pre-drawn set in a row, and write the pick onto the "You" bubble on the road.

# stretch

## I-509 · Your face · reached independently by 2 people
**Pick The Closest Regular** (stretch)
Pitch: The face builder starts by asking which of the table regulars looks most like you, then lets you step to faces that differ by one trait at a time, all pre-painted overnight.
The moment: He scrolls the sheet of 78 regulars, taps the guy with the black hoodie and glasses, and four neighbours bloom around it: same face without glasses, lighter hair, darker skin, a beanie. He taps "no glasses", four new neighbours bloom, and after five taps the face looks like him and the coach says "Sitting down as you."
Grows from: the 78-face sheet img/faces/table.webp and the overnight face drawer (tools/faces/draw.py, cast.json); because painted faces can't be layered, the builder becomes a walk through a graph of pre-drawn faces, one trait step per tap (ROADMAP F: v13-face, the builder costs a few taps and still lands on a face he claims)
Borrowed from: Mii Maker: "Start from a look-alike" shows ready faces, you pick the closest and only then adjust.
First slice: Draw 6 one-trait neighbours for 12 base regulars overnight (about 70 faces) and ship the pick-then-step picker for those 12.

## I-520 · Your face
**Painted Overnight** (stretch)
Pitch: Build your face from traits, see the nearest pre-painted face right away, and wake up to your exact portrait painted in the bots' style.
The moment: Levi picks hair, skin, a green hoodie and a cap, then taps Done. His seat shows the closest face from the sheet straight away. The next morning Home says "Your portrait is ready". His own clay-style face, painted overnight, now sits in the hero seat, and next to it is a "beat" version that a friend sees the day Levi passes them.
Grows from: tools/faces/draw.py already runs `PRE + cast[name]` through ComfyUI with a fixed `--seed` and `--only`, and pack.py packs the results. The sync server runs on that same PC, so a trait record can arrive with a sync, turn into one cast.json-style sentence, get painted overnight (neutral, `-beat` and `-sil`, like the rivals), and ride back down with the next pull, the same arrival pattern as the overnight solves in tools/solve9. Nothing paints on the phone, and the image stays on Levi's PC and the friends' phones. (ROADMAP F: the face is personal in the existing style)
Borrowed from: own
First slice: A trait form that writes one sentence into a queue file, a nightly draw.py --only over that queue, and a /api/face route that returns the webp.

## I-560 · Your face · reached independently by 2 people
**A Portrait For Each Stage** (stretch)
Pitch: The night you pass a stage, the PC repaints your built face with the same traits but the bearing of someone who has climbed, and the old portraits stay in a row you and your friends can flip through.
The moment: Ty taps his sister's face and it turns over like a tag. On the back are four portraits of the same woman, left to right: a nervous grin at Stage 0, steadier at 2, and at Stage 3 a calm half-smile with a short stack of chips at her shoulder. Each one is dated. He can't buy any of them or pick them in the builder. She played her way into each one.
Grows from: tools/faces/draw.py and cast.json, the overnight PC painter, and the 128 px sprite cells in js/faces.js. The trait builder picks gender, skin and hair. The stage adds a pose and props layer that only a passed exam unlocks, painted overnight from the same seed and served like the rivals' "beat" variants in img/faces/ (ROADMAP F: reward earned by an exam pass, visible to friends; no runtime AI).
Borrowed from: Nafudakake, the same tag moved up row by row, so the board holds your history. Also the BJJ habit of keeping your old belts.
First slice: Paint two variants of you.webp (Stage 0 and Stage 1) in draw.py. When the Stage 1 exam is passed, swap the Home face and keep the old one behind a flip on the face.

## I-568 · Your face
**The Contact Sheet** (stretch)
Pitch: Each passed stage exam reopens the photo booth for one strip, so the save history doubles as a contact sheet of faces, one per stage, each pinned to the revision that proved the exam.
The moment: Levi passes the Stage 3 exam and the booth slides back in with four faces, each one trait away from the face he has now. He keeps the one with the beanie. In Gear, Your data, History, the list now opens with a row of three portraits above the revisions, "Day one · Stage 2 · Stage 3", and each portrait opens the save where that exam was passed. His climb is something he can see.
Grows from: the 12-placement-result booth moment, img/faces/you.webp, the overnight face drawer (tools/faces/draw.py), the frozen stage exams, and the server history files read by js/backup.js summarize(). A face change can only be earned by passing an exam. (ROADMAP F: picture-set completion rate and stage climbs shown where he keeps his record; feeds C, stage exams reached)
Borrowed from: I-532 + I-516
First slice: When a stage exam is passed, save `{face, rev, stage}` into the profile and draw a read-only row of kept faces at the top of the Your data history list.

# leap

## I-537 · Your face
**The Face Earns Its Gear** (leap)
Pitch: The face builder starts plain and unlocks each rival's signature piece of gear (Bea's goggles, Cal's cap) when you pass that rival.
The moment: She passes Cal at 1235 and her portrait gets the teal cap he wore, with a short click. On a friend's profile tile she sees a face with three pieces of gear, and knows that person has passed three rivals, which she can read from the face before the number.
Grows from: the five rival portraits and "beat" versions in img/faces/, and road passing (ROADMAP F: gear unlocked per rating step)
Borrowed from: Switch icons (many profile icons unlock only by playing the game they come from)
First slice: Draw one cap and one goggles variant of the default face overnight and unlock each after the matching rival pass.
