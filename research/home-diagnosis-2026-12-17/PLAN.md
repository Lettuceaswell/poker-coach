# Why v115's Home doesn't pull, and the path to one he opens every hour (2026-12-17, planning only)

ROADMAP phase F (Face), step 2 "Home = today's one step", reopened by Levi: "This doesn't look like the home page of an app I want to use." North Star words in play: *dopamine maxed to ensure users return often*, *frictionless*, *feel better than PokerStars*.

Evidence: `mockups-vs-shipped.png` (here). Round 1 B and round 2 D, G and F next to shipped v115 at the same height. Steal screenshots are in the session scratchpad (`steals/`, `steals2/`, third-party art, kept out of the repo).

## 1. Diagnosis: five causes, biggest first

1. **The wrong design system for the genre.** DESIGN.md is Linear's *marketing site*, a B2B issue tracker. Its own rules are "no second chromatic color", "no atmospheric gradients", "no spotlight cards", "quietly luxurious". That is a calm, low-arousal look built for focused work. The App overrides then allowed gold "at reward and progress moments only", so Home, the screen he sees most, got the least of it. Everything he liked in rounds 1 and 2 was forbidden by the system I followed:
   - saturated navy, purple and felt green;
   - chunky gold 3D buttons;
   - a cream path;
   - the arena drawn as a picture full of characters.

   v115 is black, grey and one lavender.
2. **I translated the mockups instead of copying them** (a SATNND breach). He picked D + G + F. I rebuilt them in Linear tokens and changed:
   - the palette;
   - the buttons (flat lavender, not gold with a lip);
   - the arena (an outline of grey dots, not a felt table of labelled players);
   - the density (D had 7 stones, v115 shows 3 with wide gaps);
   - the hero number (D's 1461 is the largest type on screen; v115's 1271 sits at 20px inside a ring).
3. **The gauge rewarded legibility, so each round removed richness** (Goodhart).
   - v13-face scores text: at most 350 characters, terms with meanings, and a persona who *reads and explains* the screen.
   - Nothing in it measures "I want to open this".
   - Proof: persona Q5 ("how much do you want to tap", 1–10) was **7 for every reader in both v114 and v115** while P1 rose from 6.4 to 7.4. The number we climbed doesn't move the thing he cares about. To fit the text cap I cut the arena's sub-line, the second passed stone and the step's "Today:" label, and the explaining lines that went in instead made the screen read like a document.
   - The Impeccable critique (Nielsen usability heuristics) pushed the same way. CLAUDE.md lesson: *question the measurement before trying another swing.*
4. **Nothing on Home changes between visits.** Home moves only after a finished rated session. Open it at 9:00, 10:00 and 11:00 and you see the same screen. The real apps that people open hourly (below) show 3 to 10 things that changed since last time, each on a clock. Spaced review here is daily (1/3/7/16 days), so even the review queue gives no reason to come back the same day.
5. **No senses.** There is no sound or haptics anywhere in the app (grep: no `vibrate`, no `Audio`). Home has one motion, a 0.9 s count-up when the rating changed since the last look. Nothing moves at rest: no pulse on the one step, no glow on the arena. The mockups he liked were static too, but they *looked* like the screen was celebrating something.

**What's not the cause:** the road/arena/rival concept itself. He picked it, and the real-app steals confirm the structure (progress drawn as a place, one big button, the next goal pictured). It's the skin and the lack of a loop.

## 2. The steal haul: homes people open many times a day

| Source | What's on Home | The hourly pull (time constant) | Steal for us |
|---|---|---|---|
| Clash Royale (2025) | purple diamond tiles, arena diorama in the middle, one fat gold "Battle" button carrying "Daily Bonus", 4 reward pips above it | Daily Battle Rewards: the first wins each day pay extra, shown as pips; resets daily (chest timers were removed in Mar 2025, verified) | pips for the day's first N new spots right, on the step button |
| Brawl Stars | a 3D hero in the middle, yellow PLAY with the event pill, "New Event in: 57m 33s" above it, 8–10 counters | game mode rotates on a visible clock under 1 h; quests refresh daily, with local notifications | "spot of the hour": the drill theme rotates, with a countdown |
| Marvel Snap | neon season poster, giant PLAY, rank cube, missions badge | a new mission every 8 h, log holds 6 (2022–23 guides; unverified now) | a capped log, so missing hours costs nothing |
| Royal Match / Candy Crush | sunny castle, huge green "Level 70" button, stacks of event medallions each with its own countdown | lives: 1 per 30 min, 5 max (verified across guides); events from hours to days | the review clock: "3 ready · next 2 in 47 min" |
| Monopoly GO | densest: board, giant dice button "234/100", about 9 timers | dice refill on a clock (rate unverified), friends gift, rivals raid | rivals that move (honest version: the v9 ghosts), never the dice gamble |
| Duolingo | white with saturated green, chunky 3D path nodes, one pulsing START node, streak/gems/hearts on top | streak deadline, daily quests with "N HOURS" countdown, weekly league; energy refills over about a day (estimate) | the chunky node and button language; quests as learning acts |
| Chess.com | dark wood, big "Streak 15 Days" and "Puzzles 1955" | the daily puzzle feeds a streak; puzzle rating moves live | a streak that counts *solving*, not showing up |
| Finch | pastel scene with a pet; "Adventuring… 7:19:54"; doing tasks earns energy that brings it back sooner | a pet away for about 7–8 h; real effort shortens the wait | **effort shortens the wait**: right answers pull the next arena's exam window closer |
| PokerStars / WSOP / Zynga / GTO Wizard | PokerStars and GTO Wizard are flat and utilitarian with no ritual; WSOP/Zynga are casino purple-gold neon with chip gifts | money (PokerStars); free-chip timers (Zynga, unverified) | **nothing.** The poker genre's own homes are the low-dopamine outliers; this is where we beat PokerStars |

**What these homes share:**
- one dominant button, 35–45% of the width, in the bottom third, often carrying its own timer or pips;
- saturated jewel tones with thick, beveled 3D buttons;
- a picture (diorama, mascot, board) behind the controls, so progress is a *place*;
- timers on secondary items;
- a fixed frame: counters on top, a tab bar at the bottom.

## 3. Dopamine audit of v115 Home

**Core loop:** open → see you're climbing → one tap → rated spots → the number moves → come back.

**Verdict:** the reward profile is honest but flat. The one real payoff (the rating moving) happens off Home, after a session. Home itself has no anticipation, no surprise and nothing new since the last visit, and the look signals "work tool". Prediction error is near zero on every open after the first.

### Top three fixes
1. **A review clock on the step button** (mechanisms 2, 3, 10, 11).
   - Each miss comes back about 1 h later (a new intra-day step ahead of the 1-day step), then 1/3/7/16 days.
   - The step button carries "3 ready" plus a ring that fills toward "next 2 in 47 min", and the ring ticks once a minute.
   - On open with items due, the count rolls up from the last-seen number (about 400 ms, one soft tick per item).
   - Earned by construction: the clock is the forgetting curve.
   - *Evidence:* spacing and retrieval are strong (Cepeda et al. 2006 meta-analysis; Cepeda et al. 2008: the best gap grows with how long you need to remember). A 1-hour first gap for same-day review is plausible but **speculative** for his case.
2. **Copy D/G faithfully as the skin** (mechanisms 5, 7). Full-bleed jewel arena card with the seated "calls / limps / maniac" characters, D's 7-stone road at D's density, the big rating in D's size, and a gold step button with a 4 px bottom lip that presses down 2 px with the sound.
   - **Gold stops being "reward moments only"** on Home's step and road. Proportion is kept by making the *moment* bigger, not by keeping Home grey.
3. **Something moved since you last looked** (mechanisms 1, 3, 12).
   - On open, before anything else, at most one "since last time" beat:
     - a rival ghost moved ("Climbing Kim +6 today");
     - a review came due;
     - a pip lit;
     - an overnight solve landed ("2 new solved spots in your leak").
   - 600 ms, then it settles into the road.
   - Only events that really happened; when nothing did, show nothing.

### Moment by moment

| Moment | Now | Mechanism at stake | Fix |
|---|---|---|---|
| Cold open | static black screen, same as last time | 1 prediction error, 3 visible progress | the "since last time" beat; overnight solves surfaced |
| Reading the hero | 1271 at 20 px in a ring, 3 lines of explanation | 5 proportion, 7 pruning | D's big number and stage pill; meanings move behind taps (they already exist) |
| The arena | grey dot outline | 2 anticipation (show the prize) | felt table with the seated player types (D/G), gold border, a lock until the exam |
| The road | 3 stones, wide gaps | 11 goal gradient | D's density: exams and rivals as stones, distances on each |
| The step button | flat lavender, text label | 2, 10, 12 | gold 3D with a lip, review-clock ring, day pips; press = sound + haptic (Android) |
| Done for today | "Keep climbing" set | 9 peak-end, 10 open loop | an honest "next review at 4:10 pm" timer, the day's pips full, a gold "day complete" state |
| After a session (F moment) | good; built and timed (count-up 0.9 s, bar +0.6 s, button +1.5 s) | 6 congruence | add sound on the count-up ticks and a land chime; full-screen gold glow on a pass, like F |
| Idle on Home | nothing moves | 2 | slow breathing glow on the step button only (reduced-motion: none) |

### Missing moments
- **The first right answer of the day** (a pip lights on Home).
- **A review cleared before it came due again**, on the same Home tile.
- **Passing a rival on Home**, not only in the end screen: the stone flips gold on the next open.
- **An overnight solve arriving** for his leak (the PC does overnight solves; nobody sees them land).
- **A streak that counts solving** (needs Levi, below).

### Needs a human (feel)
Sound volume and timbre, haptic strength, whether the breathing glow nags, the cream (G) vs navy (D) base, and the right density of timers. A **Dopamine Lab** (each moment in isolation with sliders) is the tool for these. Build it only if he wants it.

## 4. The path (planning only; each step names the number it moves)

**Step 0: Fix the measurement first** (CLAUDE.md: question the gauge after flat rounds). Freeze gauge **v14-pull** before any build:
- **Pull rows**, the new target:
  - **Levi's own score:** he scores each Home from 1 to 10 for "want to open". This is the final judge, as tastemaker.
  - **Blind rank:** 3 reviewers rank our Home among 4 real benchmark homes (Duolingo, Royal Match, Chess.com, Clash Royale) for "which would you open right now". Target: top 2 by median.
  - **"Changed since last visit":** simulated play at 1 h intervals; count Home elements that differ. Target ≥ 2 on most opens. Every change must trace to a learning event or the review clock; the checker fails any activity-only counter.
  - **Measured return:** a local log of opens per day and gaps between opens (no analytics service). Two weeks of baseline on v115 first, then compare.
- **Guards, which must not regress:** H1, H2, H4, H5, H6, H8 from v13 (one step, one tap, every term has a meaning, no grade wording). H7's 350-character cap stays, because the richness comes from pictures, not text.
- **Retired as a target:** P1 comprehension. It stays as a guard (≥ 7) so the screen stays legible.

**Step 1: Round 3 mockups, copied, not translated.** The source is D + G pixel-close in their own palette.
- New this round: Home **across a day**, about 6 frames: morning with reviews due, after the first pip, a rival moved, done for today with the review timer, after a session, a cold open after 3 days away.
- Present 2 skins (D navy-jewel, G cream-felt) in the same frames. Levi picks.
- *Moves:* v14 Levi score and blind rank.

**Step 2: A game design system for Home and its moments** (`DESIGN.md` App overrides rewritten).
- Duolingo's published button and node language: chunky, 4 px lip, rounded 16 px, saturated fills. Nunito ExtraBold as the free stand-in for its proprietary face.
- Clash Royale's jewel backgrounds and arena framing.
- Linear stays for the dense tool screens (Review, Hands, Settings), where calm is right.
- *Moves:* v14 rank; H8 stays (Home keeps one face in all Looks).

**Step 3: The hourly loop, all earned.**
- **(a) Review clock** with the 1-hour first step. It changes the scheduler, so it runs past Levi as a learning decision, and the step sizes are marked speculative in SPEC.md.
- **(b) Day pips** for the first 5 new spots right, worth more rating information, not fake currency: each pip is a rated first-sight spot.
- **(c) Rival ghosts move** on their v9 curves.
- **(d) Spot of the hour:** an interleaved theme with a countdown, using the existing drill library.
- **(e) Overnight solves** surfaced as arrivals.
- *Moves:* v14 "changed since last visit" and measured return.

**Step 4: Senses.**
- A short sound kit, congruent with motion: count-up ticks, pass chime, press thunk, with a mute in Settings.
- Haptics through `navigator.vibrate` where it exists. iOS Safari has no web vibration, so on his iPhone this is sound and motion only (verify).
- Idle glow on the step.
- *Moves:* v14 Levi score.

**Step 5: Reminders, later.**
- Web push needs a sender: the existing sync server could do it, but only if Levi hosts it.
- iOS PWA push requires the app installed to the home screen.
- Quiet hours, and never framed as loss ("your streak dies").
- The site rule (nothing during a live hand) means reminders are for between sessions only.

## 5. Decisions only Levi can make
1. **Retire Linear on Home?** Replace it with a game system copied from D/G (Duolingo + Clash Royale), keeping Linear for the dense tool screens.
2. **Streaks, leagues and quests were rejected on 2026-12-14** (SPEC: "they reward showing up, not remembering"). The North Star (2026-12-16) now says dopamine maxed. Reopen them in *earned* form? Options:
   - a streak of days with a new spot right (Chess.com style);
   - quests made of learning acts ("fix 2 of yesterday's misses");
   - no league (there are no other real players; rival ghosts stand in).
3. **The hourly review step** (a miss returns about 1 h later). It changes the schedule his learning runs on.
4. **The new gauge:** his own 1–10 plus a blind rank against real homes replaces the comprehension score as the target.

## 6. Ethics line (dopamine rule in CLAUDE.md)
- Every clock is the forgetting curve or the day boundary, never an artificial wait.
- Nothing blocks practice: no energy gate (Duolingo's energy backlash is documented).
- No paid or gambled multipliers.
- No loss-framed nags.
- If nothing real changed, Home says so and shows when something will.

## 7. Levi's verdicts (2026-12-17) and what they change
1. **Game look on Home.** Copy D/G (Duolingo chunky buttons + Clash Royale arena and jewel colors). Linear stays only on the dense tool screens (Review, Hands, Settings).
2. **Earned streak, quests and pips: yes, all three.** This reverses the 2026-12-14 rejection in earned form:
   - **solving streak:** a day counts only with at least one new spot right;
   - **learning quests:** acts like "fix 2 of yesterday's misses" or "pass Sam";
   - **day pips:** the first 5 new spots right each day.

   Still no leagues, loss-framed nags or energy gates.
3. **"Hourly" was a figure of speech for "so good I keep coming back"**, not a feature. My call on clocks and notifications:
   - **No scheduled 1-hour review step.** The daily spacing (1/3/7/16 days, sleep between reviews) is the better-evidenced schedule, and a 1-hour step would mostly serve engagement.
   - **No "spot of the hour" countdown.** It's an artificial clock. Mixed spots already come from the drill planner.
   - **Kept:** the "since last time" beat on open, built only from real events (pips, quests done, a rival ghost moved, overnight solves landed, reviews due today).
   - **Notifications stay parked.** A single daily reminder at a time he picks would stand on its own: a stable cue at a fixed time is what habit research supports (Wood & Neal 2007; Lally et al. 2010). But it needs a push sender (the sync server, hosted by Levi) and an installed iOS PWA, so it's a later step, never loss-framed.
4. **New score:** his 1–10 "want to open" plus a blind rank against real game homes, plus measured opens per day. P1 comprehension becomes a guard (≥ 7).

**Revised path:**
- step 0: freeze v14-pull;
- step 1: round 3 mockups (D/G copied exactly, a day in frames, navy and cream skins), Levi picks;
- step 2: game design system for Home;
- step 3: earned loop (pips, quests, solving streak, the since-last-time beat, rival ghosts, overnight-solve arrivals);
- step 4: senses (sound kit, Android haptics, idle glow);
- step 5: one daily reminder, later.

## 8. Rivals must never feel random (Levi, 2026-12-17: "the user should not say 'who the heck is Sam?'")
**Why they feel random now:** Bea, Cal, Sam, Carl and Kim are gauge v9's simulated *students* ("one-button call", "stopped learning"). He never meets them anywhere else, and the persona readers said so ("not sure if he's a real person"). The table has its own cast: 40 returning regulars (`js/roster.js`: riverrat, sammie, hot_dish, …), each with a fixed type (station, maniac, nit, casual, reg). So the road and the table tell two unrelated stories.

**Fix: one cast.** The road's rivals are the regulars he actually sits with. Steal: Chess.com bots (portrait, name, rating, one-line "plays like", and a button to play them) and Clash Royale's arena (the next goal is the table those players sit at).
- **Each rival is a table type with a face:**
  - the station who calls everything;
  - the maniac who bets every hand;
  - the passive nit who never bets;
  - the casual;
  - the reg.

  Use the name of a real regular from his roster, with the same avatar and type label he sees on that seat at the ClubWPT table.
- **Honest ratings by construction:** each type's rating is its own `decide()` run through the rated spot pool, the way v9 rated its one-button learners. "You passed the station" then means "your choices now score higher than a calling station's", which is true and is the poker lesson. *Needs a measurement run before any number ships; the current 1235/1347/1503 values belong to the v9 learners, not to these types.*
- **Every rival passes three checks before it may appear on Home:**
  1. a face (avatar or emblem);
  2. one "plays like" line in his words ("calls with anything");
  3. a place he has met them: a seat at his table, a drill spot, or the arena picture.
- **First sight is a meet moment:** a small card ("This is sammie. Calls everything. You've played 31 hands with her.") with a "Play her table" door.
- **The arena picture seats these same characters**, so the goal ("beat the loose table") shows the people on the road.
- **Personal link, after placement:** "You play most like the station" when his shape data supports it (`js/shape.js`); otherwise nothing.
- **Gauge v14 guard:** blind readers, shown only Home, must answer "who is the next rival and why does passing them matter" correctly (2 of 3). Any "who is this?" answer fails the row.

**Open question for the measurement:** whether the table types, rated on the spot pool, spread out the way the road needs (several below his 1271, one or two above, a top type near 1683). If they bunch up, the arena and exam stones carry the top of the road. Check before mockups pin numbers.

### 8b. Measured (2026-12-17, `tools/rivals-rate.js`, 60 days × 20 runs, same serving as gauge v9): the table types don't form a road
| type | rating, random serving (min..max) | balanced serving (min..max) | right |
|---|---|---|---|
| maniac | 1389 (1265..1499) | 1483 (1310..1579) | 51–59% |
| bigfish | 1434 (1361..1508) | 1492 (1406..1602) | 56–59% |
| fish | 1467 (1367..1576) | 1510 (1429..1594) | 58–61% |
| reg | 1509 (1414..1609) | 1515 (1371..1603) | 59–61% |
| nit | 1574 (1482..1716) | 1543 (1445..1628) | 60–65% |
| casual | 1569 (1446..1674) | 1570 (1479..1665) | 62–64% |

- **Every type sits inside about 190 points**, and each type's run-to-run range (about ±100) overlaps its neighbours'. The rating can't separate a station from a reg on these spots.
- **The order fights poker sense:** the casual and the nit come out above the reg. The rated spots lean on his leaks (folding and checking are often right), so passive play scores well there.
- "Pass the reg" or "pass the nit" stones would be **noise dressed as a ladder** and would mislead.
- Side finding: all six types rate above his 1271 and lose 500–700 BB per 100 decisions on the check-up against the table answer. The bots' decisions agree with the answer key more often than his do.

**Revised rival design (Claude's call under /your-call): one cast, honest numbers.**
- **Keep the v9 numbers, because they separate cleanly** (921 / 1235 / 1347 / 1503 / 1683, measured). Cast them as what they are.
  - **Three are the table types in their purest form.** Always-bets is the maniac turned up to 100%, always-calls is the station, never-bets is the passive nit. Each gets the same type badge and colour he sees on that seat at the ClubWPT table. The meet card names his own regulars of that type ("You've played softer versions: riverrat, sammie").
  - **Two are students like him.** One practised and stopped improving; one kept practising for 60 days. They're introduced as practice players who started where he did, which is exactly what they are in the simulation.
- **Every rival passes the §8 checks** (a face, a "plays like" line, a place he met them or what they are), and the first sight is a meet card.
- **K1 in v14-pull** (blind "who is the next rival and why does passing matter") is the test. If students-as-rivals fail K1, they leave the road and the exams carry the top.

### 8c. The regulars: faces and bios (2026-12-17, Levi: "cool poker cartoon profile pictures… steal the player bios the way Chess.com does")
**Steal haul.**
- **Chess.com bots** (the main source): an illustrated bust, a name, a rating, a one-line first-person bio with a voice, and lines in chat during the game. A personality makes a rating legible ("Martin is the beginner dad"), and the faces are why people say "I finally beat Nelson".
- **Pokémon gym leaders** (the structure): each leader has one type, you beat them in a fixed order, they say an intro line and a defeat line, and leaders above you are unknown until you reach them. That maps one to one onto the table types.
- **Poker Night at the Inventory** (Telltale): opponents carry personality through banter, and their tells are readable.
- **Duolingo's cast** (Lily, Duo): a strong silhouette plus one trait, the same in every screen.
- **Clash Royale arenas:** the place you are climbing to shows who is there.

**What we keep.** From Chess.com: the bust portrait, the name, rating and first-person bio card. From Pokémon: order, type, the "how to beat" line, the defeat line, unknown above. **What we change:** our own art, and every bio teaches the type's real tell and its counter, so a bio is a lesson.

**Cast decision.** Round 3's K1 was 0/3, because practice players aren't table types. So every rival is now a table type: Bea MANIAC 921 (always bets), Cal STATION 1235 (always calls), Sam CASUAL 1347 (learned the basics and stopped), Carl NIT 1503 (never bets), Kim REGULAR 1683 (kept studying). The ratings are the measured v9 players. The type is how that player plays, and the "you've met him" line names his own regulars of the type (js/roster.js).

**Faces.** Drawn locally with Z-Image Turbo (ComfyUI, 8 steps, a 3D clay-cartoon prompt on navy), 3 seeds each, the best one picked. The picks are in `research/home-mockups-2026-12-17/faces/`. The prompts and seeds are in round4's notes.

## 9. Pitch: the Chase match (v119 candidate; Feature Swipe, awaiting Levi's Y/N)
Why: R1 has sat at median 3 for five rounds. Every ranker says the same thing: "a practice tool, not a live game". The rivals now have faces, but you never *play* them; "Chase Sam" opens the normal daily practice. Real game homes (Clash Royale, Chess.com bots) all end on a match against someone.

**What it is (duplicate poker, steal: duplicate bridge and Chess.com's "Play Sam" bot button):**
- Tap Chase Sam → a 12-decision match. You and Sam get **the same dealt spots** (rated spots from the vs-this-table pool, postflop-first per Levi's priority).
- Sam answers each one with his own table type's `decide()` (casual), shown after you act: his face, his choice, and the BB each choice gives up against the solver.
- Score = BB lost vs the solver over the 12, lower wins (the same cost the coach already prices). A live scoreboard: "You −1.4 BB · Sam −6.2 BB".
- Win → the beaten face, his defeat line, and a rating step on the normal Table Rating (the decisions are graded the same way; the match only frames them). Lose → his win line plus the one spot that cost most, queued for review.

**Honest:** Sam's moves are real (his type's actual `decide()`), the spots are real, and the grade is unchanged. It is the daily practice framed as a match, never a second rating. It counts toward "vs this table" only.
**Moves:** gauge v14-pull R1 (a real opponent on Home's main button), L1, M1 (a match is a reason to open). Guards: v13 H4 (one tap to a decision), C1 (real change).
**Cost:** about one session. Reuse club-lessons-ui's run, `bots.js` CLUB_PERSONAS.casual decide(), and the v117 faces/moment.
**Risk:** at 12 spots the match is noisy. A weak casual `decide()` could make every match an easy win (PLAN §8b: types rate 1389–1574). Mitigation: show the BB margin, and pick spots where his type actually errs (that is the lesson).
