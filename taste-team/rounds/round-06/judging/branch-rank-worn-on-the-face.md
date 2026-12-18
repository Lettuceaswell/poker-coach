# Branch: Rank worn on the face

# next

## I-527 · Rank worn on the face · reached independently by 2 people
**Your Frame Changes With Your Stage** (next)
Pitch: When you pass a stage exam, the painted backdrop behind your profile face changes from plain navy to that stage's table, and friends see it change.
The moment: Dan opens the friends list at 7 a.m. and Levi's circle has a green felt rim and a lamp glow behind his head instead of the navy it wore yesterday, with a small "Stage 3" under it. Nobody posted anything; the face just changed. Dan taps it and sees "Crushing the loose table, passed Tuesday".
Grows from: the six stages in ROADMAP section 1, the plain deep navy face background and img/faces/you.webp, and the profile face builder (ROADMAP F: reward you can see; B: stage)
Borrowed from: own (the Home arena art already changes per stage; this carries it to your portrait).
First slice: Six backdrop variants drawn once on the PC and a CSS ring, picked by the stored stage and shown on the friend row.

## I-556 · Rank worn on the face
**Tape On The Frame** (next)
Pitch: Each leak you close wraps one thin strip of white tape around your face's ring, so any friend can count how close you are to the next stage without reading a number.
The moment: Mo opens the friends list and sees Levi's face with four white bars on its teal ring. He laughs out loud: "four stripes, he's testing this week". Levi never posted anything; the tape said it. A year later Mo can't picture the friends list without counting tape first.
Grows from: The rating card's "Leaks fixed 0 of 7" row of empty dots, and the coloured rings on rival portraits (Cal's teal, Bea's red, the yellow "You" ring). The ring colour is the stage and the tape is the leaks closed toward that stage's exam. Tape is earned only when a leak closes by the rule already written ("Closes at 31 of your latest 35 right"), and it comes off if the leak reopens (ROADMAP F: leaks closed shown where friends look; feeds C, stage exams reached).
Borrowed from: BJJ, the professor wrapping athletic tape round the black bar of the belt in front of the class.
First slice: Draw 0 to 7 tape bars on your own face ring on Home, driven by the existing leaks-closed count, plus a one-line tooltip: "4 of 7 leaks closed. Tape comes off if one reopens."

## I-565 · Rank worn on the face
**Tape In His Colour** (next)
Pitch: When a leak closes on a Ladder rung a friend sent you, the tape strip on your face ring is wrapped in that friend's ring colour. Anyone can see who helped, and the sender sees his colour on someone else's face.
The moment: Ty's ring shows three white strips and one teal one. Levi's ring is teal. Ty closed the pot-odds leak on the rung Levi sent in March. Every time Levi opens the friends list he sees his colour on his brother's face. It stays there only as long as Ty keeps the leak closed.
Grows from: the rating card's "Leaks fixed 0 of 7" row, which closes at 31 of the latest 35 right, plus the ring colours on the portraits and a sent-rung record. Tape is still earned only by the receiver deciding better. The colour records credit and is not a reward for sending. (ROADMAP F: leaks closed shown where friends look; feeds C, rungs cleared)
Borrowed from: I-556 + I-530
First slice: Add `sentBy` to a Ladder rung when a friend sends it. When a leak tied to that rung's concept closes, draw its tape bar in the sender's ring colour on your own Home face, with a one-line tooltip: "Closed on the rung Levi sent."

# stretch

## I-510 · Rank worn on the face
**Two-Word Title** (stretch)
Pitch: Under your face sits a two-word title, where the first word is earned by a leak you closed and the second by a rung or stage you passed, and you choose which pair to wear.
The moment: He closes "calling flop and turn bets too light", the leak-closed moment plays, and a small card slides in: "New first word: Patient." He opens his plate and sets it to "Patient Station-Hunter", the second half from passing Cal. A friend sees it under his face and knows exactly what he fixed, because every word has one way to earn it.
Grows from: the leak-closed moment and the "Leaks fixed 0 of 7" dots in the rating card, Ladder rungs like "One pair: call small bets, fold big ones", and the rivals passed on Table Road (ROADMAP F: earned rewards visible beside the face; ROADMAP B: leaks closed made public in words)
Borrowed from: Animal Crossing: New Horizons, passport titles: two halves unlocked separately by Nook Miles achievements and combined by the player.
First slice: 7 first words (one per drill-backed leak, earned only by its "closes at" rule) and 5 second words (one per rival passed); a picker on the profile.

## I-559 · Rank worn on the face
**The Friend Above Ties It** (stretch)
Pitch: When you pass a stage exam, the friend who passed that stage before you gets to do one thing: tie your new ring onto your face, a short ceremony you watch the next time you open the app.
The moment: Levi passes exam 2 on Tuesday. On Wednesday morning Home opens to Mo's face leaning in and knotting a new ring around Levi's portrait, then a dated line: "Stage 2 · Not losing · passed exam 2 · tied by Mo". Mo didn't grade anything. The engine did. Mo just had the honour, and three years on Levi still remembers who tied each ring.
Grows from: The stage exams frozen in js/exams.js and the line "Stage 2 next: … pass exam 1 on a weekly check-up". The promotion is still decided only by the exam. The ceremony is face and feel, and it never changes a grade. If no friend is above you, Cal or Bea, whichever rival you passed last, ties it (ROADMAP F: the promotion moment felt as a promotion; C: stage exits made visible).
Borrowed from: BJJ promotion: the belt is tied on by the person who earned it before you, in front of the people you train with.
First slice: When an exam is passed, store a "promotion pending" record. The next Home open plays a 3-second ring-tying animation with the last-passed rival's face, then the dated line. Friends come in a later slice.

# leap

## I-581 · Rank worn on the face
**The Knife Roll** (leap)
Pitch: The app stops showing every tool to everyone: each deeper tool (the range grid, the Balanced answer, the node-lock Lab) is handed to you as a knife when an exam says you're ready for that cut, and the open roll at your portrait's shoulder shows friends exactly which knives you carry.
The moment: Three years on, Ty's roll holds three knives and Levi's holds six. When Ty passes exam 2, the morning opens on Cal sliding a new knife into his roll, "The range grid. You're trusted to read it now", and the grid appears on his reveals for the first time. Friends glance at a roll and know what a player can read, and people say they can't imagine an app that dumps the whole kitchen on day one.
Grows from: The coach reveal's stacked layers (grade chip, Why card, range grid, opponent range peek, EV per action, the Lab), the six stages and js/exams.js, and the open "epochs" direction in CLAUDE.md (the app advances with the player). Nothing is deleted: every knife can be borrowed for one hand with a long-press, marked "borrowed", so no content is lost; the roll shows only what an exam handed you. The grain holds because a knife is earned only by an exam pass (ROADMAP C: stage exits made concrete; F: fewer things on screen at Stage 0, v13-face taps held).
Borrowed from: The sushi apprentice's knife roll: rice and vegetable work first, the fish-slicing knife only when the master trusts the cut.
First slice: Gate the range grid behind exam 1 with a "borrow for this hand" long-press, and draw a two-slot roll on your own Home portrait: one knife at Stage 0, the second when exam 1 passes.

## I-582 · Rank worn on the face
**Your Seal Is Your Name** (leap)
Pitch: Every account gets a red square seal, carved from your own play: one stroke for each leak you've closed and an outer border for your stage, and the seal, not a username, is how friends recognise you everywhere in the app.
The moment: Three years on, Priya gets a friend request and doesn't read the name at all; she sees a seal with a thick double border and five strokes and knows it's her cousin, who just closed his fifth leak. When a leak reopens, its stroke goes pale on the next sync, and he notices before anyone tells him. Nobody in the group remembers usernames; they remember seals.
Grows from: The account-first sign-up (decided this round), server/sync-server.js accounts, the 8 drill-backed leak types and their "Closes at 31 of your latest 35 right" rule, and the stage stored with the rating. The seal is drawn deterministically on the phone from the account id plus stage plus closed leaks, so it needs no runtime AI and can't be picked or bought. Table leaks are carved in vermilion; Balanced marks (Stages 4–5) in black ink, never on the same seal face (ROADMAP F: identity that is itself earned progress; B: leaks closed readable at a glance).
Borrowed from: The menjo's red seal: the paper means nothing until the seal is pressed on it, and a seal is read faster than a signature.
First slice: A 64 px seal generated from the account id with a stage border and one stroke per closed leak, shown next to your face on Home and on your backup file's name card.

## I-583 · Rank worn on the face
**Every Leak Leaves Its Mark** (leap)
Pitch: Each of the eight leak types has its own visible mark on your painted portrait, so friends can tell not just how many leaks you've closed but which ones, without a single word or number.
The moment: Three years on, Mo looks at Levi's face on the friends list: reading glasses pushed up on his head (river calls fixed), a closed fist resting on his chips (stopped over-bluffing multiway), sleeves rolled up (thin value bets fixed). Mo says, "Still no glasses on you, huh?" to Dan, and Dan knows exactly which leak he means. The group talks about poker in the marks.
Grows from: The 8 leak types in shape.js, the leak-closed moment, the "Why you're losing" list, and tools/faces/draw.py painting variants overnight like the rivals' "beat" portraits. Each mark is a pre-painted variant of your built face, swapped in only when that leak closes by its rule and swapped out if it reopens; marks change no grade or record. Table and Balanced leaks use different mark families (worn objects vs the backdrop light) so they never blur (ROADMAP F: closed leaks visible where friends look; B: which leak, not just a count).
Borrowed from: The BJJ belt that tells a story through wear, combined with the knife roll's rule that each object means one exact skill.
First slice: Paint two marks for two leak types onto you.webp in draw.py, swap them in when each leak closes, and show a one-line legend on tap: "Glasses: stopped calling rivers too light."

## I-584 · Rank worn on the face
**The Class Photo** (leap)
Pitch: Once a year the PC paints one group portrait of your whole friend group, posed like a dojo photo, with the highest stages seated in front and everyone wearing their marks, and it becomes the thing the group keeps.
The moment: Three years on, the Thursday group has three photos. In the first, Ty is a small face at the back edge; in the third he's seated in front, one seat from Levi, with the reading glasses on. At the year-end game someone pulls up all three on the TV and the room goes quiet, then loud. Nobody bought a place in the photo; every seat was decided by an exam.
Grows from: tools/faces/draw.py and cast.json (the overnight painter that already drew 78 faces), the six stages, and the friends list decided this round. Positions come only from the stored stage and closed leaks on the photo date; each member chooses whether to appear, and anyone can leave without a gap showing. The photo is a picture, not a ranking that updates, so there's nothing to grind for it (ROADMAP F: a reward people keep for years; B: each seat set by earned stage).
Borrowed from: The annual dojo group photo with black belts seated in front; the banzuke's idea of one fixed sheet per cycle that is never edited.
First slice: One overnight render of Levi's face plus the five rivals in a two-row pose, seats set by the Table Road order, shown at the year's end on Home.

## I-585 · Rank worn on the face
**The Mirror Is Home** (leap)
Pitch: For the player who can't read numbers, Home becomes a large mirror of his own painted face, and the face itself answers "am I getting better?", while every number waits one tap behind it.
The moment: Three years on, a player who never read a stat opens the app, sees his own face a little steadier than last month, with a new strip of tape and the ring one shade warmer, and grins. He taps the face and the numbers slide out: "Table Rating 1310 ± 40, 3 leaks closed this month." He says he never understood charts; he understood his own face.
Grows from: CLAUDE.md's "low-IQ player who wants to climb" and the unspoken questions (Am I winning? Am I getting better?), img/faces/you.webp, the Table Road Home, and the stage and leaks-closed data already computed on the phone. The face changes only when a stored, earned value changes; it never changes a grade, and the Balanced and Table numbers stay separate behind the tap (ROADMAP F: v13-face taps from cold open held at 1 with the next decision under the mirror; C: progress read without reading).
Borrowed from: The BJJ mirror wall: you watch yourself and see your own posture change over months, with no score on it.
First slice: A large-face Home mode with stage ring and leak tape on your portrait, one tap to the current rating card, and a test of whether players answer "am I getting better?" right more often than from the number screen.

## I-586 · Rank worn on the face
**Two Lights On One Face** (leap)
Pitch: Your portrait is lit from two sides: the warm lamp of the loose table on one cheek and the cold white light of the solver on the other, and each side brightens only with its own kind of progress, so friends see at a glance whether you crush this table, play balanced, or both.
The moment: Three years on, Dan's face is lit gold on the left and almost dark on the right: he crushes the loose table and has never touched Stages 4–5. Levi's right cheek has begun to glow white. Dan sees it on the friends list and asks him what he's studying. People say the two lights taught them that beating the table and playing balanced are two different skills.
Grows from: The rule that "Balanced" and "vs this table" never mix, the two ratings in js/rating.js, the stage table in ROADMAP section 1 (Stages 1–3 table, 4–5 Balanced), and the "plain deep navy background" of the painted faces. The warm side follows only the Table Rating stage; the cold side only the Balanced Rating stage. They are two separate lights, never blended into one brightness (ROADMAP E: Stages 4–5 given a visible meaning; B: two ratings shown side by side and never merged).
Borrowed from: Sumo banzuke's East and West columns, side by side and never merged; combined with portrait lighting from two sources.
First slice: A CSS gradient on your own face cell: a warm left glow set by the Table stage and a cool right glow set by the Balanced stage, plus a one-line legend on tap.
