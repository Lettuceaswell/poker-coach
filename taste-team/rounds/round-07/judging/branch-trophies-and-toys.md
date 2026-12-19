# Branch: Trophies and toys

# next

## I-596 · Trophies and toys
**Achievement Wall** (next)
Pitch: A wall of earned badges for milestones like first 1000 hands, first stage cleared, and a full drill week.
The moment: A new badge slides onto the wall and its name is shown in bold for a few seconds.
Grows from: the desktop home screen (ROADMAP F: desktop legibility)
Borrowed from: own
First slice: A grid of six badges, lit or dim, driven by a fixed list of milestone checks.

## I-602 · Trophies and toys · reached independently by 2 people
**Giant Kills** (next)
Pitch: A trophy shelf on the console lists the hardest spots he ever got right on first sight, each with the spot's rating, his rating that day, and how many points it gave him.
The moment: Down the console's left edge hang five small framed cards, the top one reading "Turn fold vs a min-raise, spot 1655, you were 1180, +31". Levi clicks it and the spot re-deals in read-only replay. Nobody handed him this trophy for logging in: he beat a problem rated 475 points above him, and the card shows the gap.
Grows from: the pc-rating-v1 log keeps every rated first-sight decision with sr, r0, r1 and ok (up to 3,000 rows), and rating.since() already finds "biggest" for the after-set moment, then forgets it. The shelf is a sort of rows already kept: ok = true, ordered by sr − r0, top five, and a new entry only pushes in by beating the fifth. It lives on the vs-this-table track, with a separate shelf when Balanced has rated rows. (ROADMAP F: dopamine-audit read, "every reward points at a better decision")
Borrowed from: own
First slice: A five-card shelf built from the existing log on the 1920 console, each card opening the existing replay for that spot id.

## I-631 · Trophies and toys
**Bullet Work** (next)
Pitch: The console lists every drill and rung he finished this week as a racing "workout line", puts a bullet dot on his best at each length, and a named rival at the rail clocks each one.
The moment: Thursday 6 p.m., he opens the console with coffee and the Works board reads like the Form: "Tue · 10 spots · 3:12 · 9 right ●". The black dot is his own best ten-spot set, and Kim's face at the rail says "Clocked you: fastest and cleanest yet." It is the same tile a stranger would read in two seconds, and it makes a quiet Tuesday drill feel like a horse that worked the morning of the race.
Grows from: the Drills/Quiz result lines and the Ladder checkpoint scores (js/ledger.js decision records), the five rival faces in js/road.js, the right pane that says "No leaks yet" on desktop today (ROADMAP F: the Face score, desktop legibility)
Borrowed from: Daily Racing Form workout lines: distance, time, rank, and the bullet dot for the day's best at that distance
First slice: One desktop tile of the last 10 sets, each a line of length, time, right count, and a dot on the best per length; the rival clock line is a fixed template per face, no new numbers.

## I-638 · Trophies and toys
**Initials On The Fridge** (next)
Pitch: When he sets a personal best, a second person at the desk presses their own labelled key to witness it, and the record carries their initials in gold pen.
The moment: He finishes his best-ever set and the console asks nothing. His daughter's key (labelled "E") glows at the bottom of the screen. She presses it and an "E" is inked beside the record, like a signature on the fridge ledger. A best with no initials stays grey until someone signs it, and he'll wait for her.
Grows from: personal bests in the Progress screen and streak or day pips, rebindable keys (js/keys.js) (ROADMAP F: the Face score, a human witness on earned records)
Borrowed from: the home game's fridge ledger: every settled line gets initials from the people it touches
First slice: One witness key per named person for personal bests only, writing initials next to the record as a display mark, never touching a grade or a stored number.

# stretch

## I-618 · Trophies and toys
**The Floor Hums** (stretch)
Pitch: The console has a quiet slow pulse under it, and every hover, click and key lands on the beat with a note from one scale, so moving the mouse around plays music.
The moment: Levi sweeps the pointer over the tile row and each tile sounds a note a hair after he touches it, snapped to the next pulse, so a messy sweep comes out as a clean little phrase. He starts doing it on purpose, riding the pulse, while the Next hand tile glows and waits. Press M and it is gone; it is a toy with a mute.
Grows from: The sound and haptics layer for earned beats (v118, v121) and the console tiles; pulse is a fixed 72 beats a minute, not tied to anything he did, so it can never reward showing up. (ROADMAP F: face score P1, currently 4.0)
Borrowed from: Tetris Effect: every input is quantized to the beat and answered by a note in the track's key.
First slice: A WebAudio scheduler at fixed tempo; each of 6 tiles is one pentatonic note; pointerenter queues that note on the next beat. Off by default, one key to start.

# leap

## I-622 · Trophies and toys
**Your Week As A Song** (leap)
Pitch: One key plays his week back as a short piece of music, one note per graded decision, so a night of better decisions sounds different from a bad one.
The moment: Levi hits P on Saturday morning. A pulse ticks and the week plays in a minute: each right decision is a note in the key, each costly one a note a half step off, and the leak he closed on Wednesday suddenly turns into a chord that resolves. He plays it twice, nodding, before he opens the Leaks tile.
Grows from: The per-decision ledger with BB cost and the weekly check-up dots (js/ledger.js), the leak-closed moment. Pitch comes only from the stored grade and BB cost of each decision; days with no play are silence, never a filler note. (ROADMAP F: face score P1, currently 4.0)
Borrowed from: Tetris Effect: the soundtrack is built out of the player's own moves, in the key of the track.
First slice: Take the last 7 days of ledger entries, map each decision to one pentatonic note (right = in key, costly = off), play them at a fixed tempo in a day-by-day sweep.
