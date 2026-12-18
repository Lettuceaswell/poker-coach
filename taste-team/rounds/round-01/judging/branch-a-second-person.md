# Branch: A second person

# next

## I-087 · A second person
**Spotter** (next)
Pitch: After a losing night the app sends one chosen person a single card with his decision score and no results, so a friend hears the true number instead of the bad-luck one.
The moment: Friday morning, Levi lost 40 BB at the table last night but made +6 BB of better decisions. He taps "Tell Mo", Mo's phone gets a card saying "decisions: +6 BB, 11 right", and Mo texts back "that was the cooler, not you." Levi shuts the app feeling the loss is smaller than the lie he told himself at 1am.
Grows from: the Progress screen, which already separates "Results: -406.3 BB per 100 hands" from "graded spots right 49%", and the orbit review (ROADMAP F: feedback that stays, return rate; also B: rating trend honesty). Second person is real: a person he names; sent as a plain image or text through his own share sheet, no account, no backend.
Borrowed from: handicapper community: tipsters post units and a pick record that people read for the process, not the one race; plus the fridge ledger, where someone else sees the number
First slice: One "share this card" button on the after-session screen that renders the decision score and right count as an image, never the results.

## I-089 · A second person
**Mo's Pin** (next)
Pitch: A named human teacher gets a read-only link to Levi's leak list and can pin one short note to a leak, which shows on the Leaks screen in their name.
The moment: Levi opens "Why you're losing", sees "You call flop and turn bets with no pair and no draw. Fold those hands." and under it a yellow note: "Mo: last Thursday you called with ace-high three times and paid every time. Pick one street to give up." It is the only line on the screen in a person's voice.
Grows from: the Leaks screen with the top leak, the "Where it happened" list and the why tag (ROADMAP C: steering the climb; also F: return rate). Second person is real: a teacher or friend he picks; the note is stored as plain text next to the leak, never touches a grade, rating or record.
Borrowed from: home poker night: the one friend who says the thing to your face after the hand, and a Discord hand-history reply threaded under the post
First slice: A text box in a read-only export link the friend can fill, imported back as a note shown on the top leak card.

# stretch

## I-085 · A second person
**Settle It** (stretch)
Pitch: Two friends play the same seeded set of ten dealt hands on their own phones, then the app shows only the hands where they chose differently and lets the coach's answer settle each argument.
The moment: Thursday, 9:40pm, Mo and Levi are both holding phones at the kitchen table. Each opens a code from Monday and sees only three hands, the ones where they split, each friend's choice hidden behind a bar until both have tapped (spoiler bar, as in the Discord). The answer flips up in BB and one of them says "ha" out loud.
Grows from: Today's set-end screen ("Biggest move / Biggest miss") and the Hands list, plus the per-decision ledger (js/ledger.js) which already holds cost per choice; the same seeded deal means the two ledgers line up spot by spot (ROADMAP F: the frictionless/return gauge, and C: steps taken up the stages). Second person is real (a friend), optional self-hosted sync or a pasted result code; no leaderboard, only splits, since Leagues are rejected.
Borrowed from: poker Discord hand-history channel (answers behind spoiler bars, one hand per thread) and the home-game fridge ledger (the argument is settled by a tally, not a ranking)
First slice: A seeded set of ten spots from a short text code; at the end, export a result code the friend pastes in, and show only the split spots with both choices and the coach answer.

## I-086 · A second person
**The Rail** (stretch)
Pitch: A friend or three simulated rail-birds vote on Levi's decision in a short window before he acts at the practice table, and he sees the bar fill, then the coach's answer.
The moment: Levi is on the couch, flop, three players, facing 10.5 BB. A bar labelled "The rail" starts at 0 and fills over a few seconds with Mo's tap on Call and two cartoon regulars on Fold; he decides, taps, and the reveal shows which side the coach picked and what the rail would have cost. Cal, whose type is Station, always votes Call, so Levi learns what the loose pool believes.
Grows from: the table's decision screen with the "After I act" toggle and the existing Cal/Bea/Carl rival types and decide() functions (Home rival cards, js/roster.js) (ROADMAP F: feel of play, and A: graded results he sees per decision). Second person is real (friend on a phone via the optional self-hosted sync server, vote only) or simulated (the rival characters' own type decisions); the vote never changes his grade, it is face only, and the live site is never involved.
Borrowed from: Twitch poker streams where chat votes: a timed window and a bar that fills as votes come in, revealed after the streamer commits
First slice: Simulated only: three rail characters whose votes come from their type, shown as a fill bar after he commits, with no new grade.

# leap

## I-010 · A second person
**Rival duels on Table Road** (leap)
Pitch: Rivals with faces play real hands against each other on Table Road, and he can watch the replay or join in.
The moment: He sees a rival lose a pot the way he himself lost one last week, and the rival's face changes.
Grows from: Rivals with faces on Table Road, the solver grading engine.
Borrowed from: Clash Royale
First slice: One rival hand the player watches as a graded replay.

## I-020 · A second person
**Club Night Passport** (leap)
Pitch: The stage path becomes a printable paper workbook for a live club, one page per rung, so a real teacher can run six players through Stage 1 on a table while the phone grades.
The moment: In a church basement Marit hands out the Step 1 sheet: seven hand classes on one side, "name your hand" boards on the other. Each kid scans nothing; they just answer on paper, then each phone's check-up shows the same spots from the same frozen exam. A shared evening, one coach, six players and the same rating road.
Grows from: js/exams.js frozen exams, rung lesson "A monster ... A draw ... Nothing yet" table (ROADMAP C: stage path, and F: face outside the app)
Borrowed from: Steps Method workbooks (paper books with a diploma exam per step, used in club lessons).
First slice: Export the rung 1 lesson and 8 drill spots as a single printable page with an answer key, generated from existing data, no new app screen.

## I-090 · A second person
**Backseat** (leap)
Pitch: A beginner friend plays the table and Levi sits in the backseat, privately predicting each move, and the app grades Levi's advice and the friend's choice side by side.
The moment: Levi's partner, new to poker, holds the phone on the couch at a flop with a pair. Levi, beside her, taps a hidden "I'd call" before she acts, she folds, and the reveal shows the coach's answer: his advice was right, her fold cost 1.6 BB. He explains why out loud and, for the first time, hears what a clean explanation sounds like.
Grows from: the practice table, the reveal's Why card and the two-face (Balanced / vs this table) answer, plus the Ladder's "idea, worked example" lessons that now only face one person (ROADMAP C: teaching one step up; E: the ceiling needs teaching-back). Second person is real (a beginner next to him); grading is kept per player and never combined into one record.
Borrowed from: Twitch poker streams where chat gives the streamer advice and the stream shows who was right, and the protege effect in teaching
First slice: A second hidden-pick button on the existing table that logs a separate advice record and shows it next to the grade chip.

## I-091 · A second person
**Sparring Night** (leap)
Pitch: At the top stages, the exam is a heads-up or three-handed match against a real friend, because the bots stop teaching once they cannot adapt.
The moment: Levi hits Stage 5, "Solid vs good players", and the exam door says "Bring a human". He sends Mo a code; they play 30 hands on the practice table over the self-hosted server, each decision still graded against the Balanced answer, and he sees a graph of where Mo adjusted to him mid-match and Cal's bot never would.
Grows from: the six stages and frozen exams (js/exams.js), the Balanced rating track in js/rating.js which has no rated Balanced set yet, and the 3-player river solve (ROADMAP E: stage 4-5 ceiling, and B: the Balanced rating becoming real). Second person is real (a friend), via the optional self-hosted sync server; the contrarian bet is that a solo, earned-only design cannot teach against a thinking opponent.
Borrowed from: PokerStars Home Games: a private room opened by a short club code between people who know each other
First slice: Two phones, one seeded heads-up hand pair played in turn over a code, both graded on the Balanced answer, no rating change.

## I-092 · A second person
**Mo's Table** (leap)
Pitch: The "vs this table" opponent model is fitted from a group of friends' own in-app play, so the practice table is the actual Thursday game.
The moment: A week before the home game Levi opens a table called "Thursday", with seven faces that are his friends' photos-in-the-app style avatars, each acting from the shape numbers their own phones produced in the app. Dave calls too much, Mo never bluffs the river, and Levi sees "Dave: station-like, 71%" before he sits down. On Thursday, the card reads like a form line he already studied.
Grows from: the shape numbers in js/shape.js ("you play like the station"), the bots made from 51+ ClubWPT cards, the pool-aware flop library and node-lock Lab (ROADMAP D: depth, vs-this-table answers fitted to a pool that is real, and A: truth about who is at the table). Second people are real, with each friend's consent exported as shape numbers only, never hands, never accounts.
Borrowed from: the home-game Thursday itself: twelve friends who already know each other's tendencies by name, and PokerStars Home Games, where the table is the friend group
First slice: Import a friend's exported shape numbers as a new bot type and seat it at the existing loose table, with one named face.
