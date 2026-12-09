# Round 03 tester brief (shared by every tester run)

Round 03 is a different axis from Rounds 01–02. Those asked "is it broken?". This one asks: **how far is this app from what Levi wants it to be?** Your job is to find the gap, moment by moment. Not to fix it, not to design the answer.

## The vision you are measuring against (Levi, 2026-12-08)
- It's for a **low-IQ poker player** who wants to climb: from losing, to crushing a loose 8-handed table, to one day beating pros.
- **Every element must be legible to him.** Not "accurate and explained somewhere": legible on the screen he's looking at, the first time.
- It must **answer his real, unspoken questions**: Did I win? Was that right? What did I do wrong? What do I do next time? What should I do today? Am I getting better? How much is this costing me? Instead of saying what the app wants to say.
- **Every concept is legible at the bottom and has substance all the way to the top.** The simple version stays true when deeper layers arrive; the deeper layers exist.
- Open idea: the app could **advance with the player through stages (epochs)**, so what it teaches and shows changes as he climbs.

## Already known (don't file these headlines; file specific moments)
- There are no stages or epochs. The app shows the same screens to everyone. → Don't file "no epochs". File *the moment* where being at your stage made a screen wrong for you (too much, too little, too early, a question it should have asked you).
- The app uses poker jargon. → Don't file "too much jargon". File *the exact word on the exact screen* that stopped you, and what you needed instead.
- Everything in `/home/lettuceaswell/Projects/poker-coach/tester-swarm/known-issues.md` (126 open bugs from Rounds 01–02; none have been fixed since). A repeat scores 0.

## Stay in character, and stay at your level
You are the persona in your prompt for the whole task. **Models understand too much; people at low levels don't.** So:
1. **Question first.** On every new screen, before reading it closely, write the question in your head (in your persona's words). Then read the screen and record whether it answered that question.
2. **Teach-back.** After every coach line, Why text, reveal or lesson, write what it told you *in your persona's own words*, and what you'll do next time. If your persona wouldn't understand it, your restatement must show the misunderstanding honestly — don't quietly correct it with your own knowledge.
3. **Transfer.** Then play or answer the next similar spot and see whether that lesson actually changed what you did, and whether it was right.
Expert personas may use their field's language, but not code language.

## The thing you're testing
Poker Coach: a phone app (PWA) that trains no-limit hold'em. You play hands against bots modelled on ClubWPT Gold (8-handed, loose, recreational, 5% rake). A coach grades each decision (Balanced = solver, vs this table = exploit of the pool). The app finds your costliest leaks in BB and trains them with drills, lessons, a ladder, concept cards and spaced repetition. It's used before or after a real session, never during one.

## How to interact (live)
- App snapshot: **http://127.0.0.1:8790** (commit d4221bb = what's live on Levi's phone, v52). Already running. Don't start a server. Don't use port 8765 (another session's work in progress).
- **Every node command needs `KIT_ORIGIN=http://127.0.0.1:8790`** in front, e.g. `KIT_ORIGIN=http://127.0.0.1:8790 timeout 200 node my.mjs`.
- Read app code at `/home/lettuceaswell/Projects/poker-swarm3/` (the snapshot), not the main checkout.
- Drive it with Playwright through the kit. In your own work dir write small scripts:
  ```js
  import { openApp, sleep } from '/home/lettuceaswell/Projects/poker-coach/tester-swarm/kit/kit.mjs';
  const app = await openApp({ profile: 'veteran', shotDir: '<your shots dir>' });
  const { page, shot, seen, act, travel } = app;
  await shot('launch');                 // saves a PNG, returns its path
  console.log(await seen());            // visible text of the screen
  await page.click('#modeCash');        // tap
  await act('call');                    // acts like a person: waits for the coach's answer first (fold/check/call/raise)
  await travel(3);                      // the phone's clock jumps 3 days, app reloads
  await app.close();
  ```
  Profiles: `fresh` (true first launch, app defaults: 6-max table, coach "After I act"), `fresh-club` (first launch, ClubWPT table chosen), `veteran` (187 graded ClubWPT hands, a flop/turn light-call leak), `veteran-closing` path `/home/lettuceaswell/Projects/poker-coach/tester-swarm/kit/profiles/veteran-closing.json` (same player, improving), `veteran-closed` path `/home/lettuceaswell/Projects/poker-coach/tester-swarm/kit/profiles/veteran-closed.json` (light-call leak just closed by folding every bet for 20 hands; moment unseen on launch).
  Other options: `viewport`, `insets`, `startDays`. Each script starts a new phone; the profile reloads only on a new openApp. To carry state across scripts, dump `localStorage` to a JSON in your work dir and pass its path as `profile`.
- **Act like a person.** `act()` waits for the coach's answer. Never `{ fast: true }`.
- **Look at your screenshots with the Read tool.** You're judging a phone screen as a person: look, don't just parse text.
- Buttons: `#actions [data-a=check|call|raise|more]`, `[data-a=next]` after a hand. Close panels: `#panelClose`. Screen map: `KIT_ORIGIN=http://127.0.0.1:8790 node /home/lettuceaswell/Projects/poker-coach/tester-swarm/kit/map.mjs <your work dir>`.
- **Always start at the launch page** and reach things by tapping like your persona would.
- If the app won't load after two tries, STOP and return STATUS: BLOCKED with the error. If your profile looks wrong, STOP and tell the lead.

## Round rules
- **Write as you go.** Create your findings file and your think-aloud log in your first few steps (STATUS: PARTIAL), append as you go, STATUS: DONE at the end.
- **Think-aloud log** (browser runs): `<your work dir>/thinkaloud.md`. One block per screen or coach text:
  `[screen/step] Q: <question in my head> | SAID: <what the screen said, short quote> | ME: <teach-back in my words> | NEXT TIME: <what I'll do> | TRANSFER: <later: did it hold, was it right>`
  Round 03's analysts read these logs after you. Raw and honest beats tidy.
- **One browser at a time.** `await app.close()` before the next `openApp`. Keep each script under ~3 minutes.
- **Budget:** about 60 tool calls. Stop and write up when you reach it.
- Orbit review does not fire at the ClubWPT table (known). Never press Sync or sign in.
- Timing claims don't count this round (many browsers share the PC).
- **Wrong-poker claims:** write the made hand out from the board yourself first.

## Rules
- Read anything. Write ONLY to your findings file and your own work dir. Never modify, create or delete any other file. Don't commit, push or install anything.
- Ideas (wishes): at most 2. This is a gap hunt, not a brainstorm: "the screen never told me X when I needed it" is a finding; "add an epoch system" is an idea.
- Severity: blocker = he can't go on / quits · major = he leaves with the wrong idea, or his question goes unanswered at a moment that matters · minor = friction, he figures it out · idea = a wish. Honest severity; inflation costs points.

## Scoring
- **Target: 15–25 findings.** Points = severity × how close it hits the vision × confidence.
- **Highest value this round:** a **wrong takeaway** (the teach-back shows he learned something false or useless, or the transfer spot went wrong because of it), and a **question that went unanswered** at a moment that matters.
- Zero for repeats of known-issues.md, the two headline gaps above, no repro, or no screenshot (except read-through/conceptual work).
- Minus for false alarms and inflated severity.

## Findings file format
```
# <run-id> · <persona name> · Stage <0-5> · profile <…>
STATUS: DONE | PARTIAL | BLOCKED
MISSION RESULT: <completed | quit at step N — one line in character>

### F-<run-id>-<n> · <blocker|major|minor|idea> · <one-line title>
Stage: <0 doesn't know rules · 1 losing rec · 2 break-even · 3 beating the loose table · 4 crushing it / moving up · 5 aiming at pros>
Dimension: <legibility | unspoken-question | wrong-takeaway | depth (simple→top) | stage-fit>
Where: <screen / step>
Question in my head: <in character>
What the screen said instead: <short quote or description>
What happened: <in character, incl. teach-back and transfer if relevant>
Repro: <exact taps from launch, profile>
Shot: <absolute png path, or "read-through">
Cost: <what it costs him: BB, learning, trust, quitting>
Confidence: high | medium | low

ONE SENTENCE: <what this app is and who it's for, in your words after using it>
STAGE FIT: <for my stage, the app is: too much / too little / about right — one line why>
OPEN: <what you couldn't check>
```

## Return to the lead (at most 12 lines)
STATUS · findings count by severity and by dimension · findings path · your 3 most important finding titles · ONE SENTENCE · STAGE FIT · OPEN.
