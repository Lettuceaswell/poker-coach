# Backtrack: the desktop (2026-12-18)

**What's wrong (one line):** on a computer the app is a phone stranded in the middle of the screen. It shows less than the phone does, and nothing on it makes him feel like a hustler running an operation.

## Evidence (shots in pack/, from tools/desk-shots.js at HEAD 32271689)
- `1920x1080-home.png`: Home is the phone's 480px column (css/style.css:2104), centred. About 60% of the screen is empty navy. The right pane says "No leaks yet" and nothing else.
- The left rail is a list of 12 buttons (Play, Drills, Quiz, Concepts, then 8 tools in a grid) and a 4-row session box. That's a menu, not a console.
- `1440x900-flop-always.png`: the table is the phone table with the coach docked to the right. That works, and it's the only state where the desktop earns its width.
- Data that already exists but no desktop screen shows: Table Rating history, spot ratings, BB/100 estimate (v140), leaks priced in BB, shape vs pool types, the 40-regular roster, overnight solve arrivals, calibration hit rate, exam progress, check-up dots (essence.md "built but barely used").

## The root decision
Tracing down the layers:
- polish: no, the look is fine (one look, navy jewel, Levi's 2026-12-17 ruling).
- layout: the empty space is a symptom.
- structure: desk.js docks the phone's screens into panes. Still a symptom.
- **concept (backtrack point):** "the desktop is the phone app with side panes" (`fd57457c`, 2026-11-29: "nav/leaks/session left, coach pane right, table centre"). Every desktop screen since then inherits a phone-shaped job: do one thing at a time, in a column.

## Discarded
- The desktop shell concept in `js/desk.js` and its CSS block (left nav list, session box, leak card, the coach pane as the only right-pane use).
- The phone Home centred on desktop.

## What survives (on its own merits)
- The engine, every number and store. Phase F never changes a grade, a number or a store.
- One look (navy jewel, faces, blue felt): Levi's ruling.
- The docked coach beside the live table (the one desktop state that already earns its width) and the keyboard keys.

## New direction
The desktop gets its own job: a **management console**, the hustler's war room. One glance shows his whole poker operation (am I winning, where the money leaks, what the overnight solves brought in, who's at his table, what today's one move is), and the table is a mode you launch from it, not the frame. The phone stays the one-thing-at-a-time path.

Taste-Team round 07 imagines what that console holds and how it feels. Nothing gets built until Levi picks from the menu.

Recover the old state: `git checkout pre-console-backtrack-2026-12-18`.
