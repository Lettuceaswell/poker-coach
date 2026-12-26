# Gauge v25-session: how his sessions go (frozen 2026-12-25, before any data)

ROADMAP Phase B (Measure). Proposals GD-01, 02, 03, 06, 07, 09, 45, 47, 48, 51, 67, 79 and 89 in `research/game-design/PROPOSALS.md`.
The app measures skill, clarity and wanting. This measures how a session goes, how it ends and what he does next. Nothing here is
shown to him, moves a grade, or counts as play. Store: `pc-sess-v1` (`js/session-log.js`). Report: `node tools/session-report.mjs`.
Never edit a definition or a bar below: append a ruling at the bottom.

## Definitions
- **Session:** starts at the first sight of the app or first touch after 5 minutes with neither. Opening and leaving is a session with 0 decisions.
- **Decision:** one play he chose and the app judged right or wrong. Not auto-folds, not coach-on, not "too close", not "depends on the table".
- **Exit:** the last screen and loop position recorded in the session. Designed stopping points: `home`, `set-end`, `hand-end`.
- **Four cells** (table hands with at least one judged decision): right = no mistake in the hand; won = net above 0.
- **Continuation (GD-02):** decisions after the day's Today set is finished, per session that finished one.
- **Why read (GD-89):** visible seconds on a reveal >= words on screen / 4. Counted on misses only. Re-miss = the next judged, first-sight answer on the same leak type is wrong.
- **Tap delay (GD-79):** tap to the frame after the next paint, by kind of button. An upper estimate, up to one frame long.

## What each reading decides
| id | reading | enough data | then |
|---|---|---|---|
| S1 | share of sessions with decisions that end at a designed stopping point | 30 sessions | under 60%: the commonest undesigned exit gets a fix |
| S2 | session ends after a miss vs his overall miss share | 30 sessions | the gap is at least 20 points: end screens change (GD-49, GD-91 pitched) |
| S3 | wrong-won vs right-lost: loss per decision in the next hand | 20 hands in each | difference over 0.5 BB: GD-18 and GD-21 go first |
| S4 | re-miss after a read Why vs a skimmed one | 25 misses in each | gap under 5 points: the Why text gets rewritten before anything is added to it |
| S5 | tap delay per kind | 100 taps of a kind | over 10% of taps past 100 ms: a defect; over 2% past 200 ms: fix before new Face work |
| S6 | right share by 5-minute block | 20 decisions in a block | falls 15 points or more from the first block: GD-47's stopping place is pitched |
| S7 | right share vs session length (GD-03) | 30 sessions | correlation above 0.3: long sessions are the easy ones, and continuation is not read as enjoyment |

One player, so these are descriptions of Levi, not findings about players. Days with no app use around 2026-12-21 to 12-25 were Christmas.

## Rulings (appended; nothing above is edited)
- 2026-12-26, v180: the end of a hand changed (GD-19, GD-21: the verdict on his play leads, the pot is plain). Each session now stores its app version, and `session-report.mjs` reads only sessions on v180 or later, for every row. An update mid-session starts a new session. S3 can still decide GD-18; it can no longer decide GD-21, which was fixed on what the screen showed, without S3 data.
- 2026-12-26, v180: Home now has a finished state for the day (GD-49): a second reason S1 and S6 start at v180.
