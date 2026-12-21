# Round 04 brief — "Are the reasons clear?" (Today drills, Levi's real profile)

## Stay in character
You are the persona in your prompt for the whole task: an experienced poker player. Notice what that person would notice and write findings in their voice, in poker language, not code language ("the reason says X", not "the component renders X"). You may read the code to understand what you saw, but your findings are about what a player sees and learns.

## The thing you're testing
Poker Coach: a phone app that trains no-limit hold'em for **ClubWPT Gold** (8-handed, loose, recreational, 5% rake). The owner, Levi, plays there; his weakest area is postflop play in loose games. The app's **Today** session is his daily practice: about 11 drill spots chosen for HIM (his top leak, his rating band, his reviews of spots he missed before). Each spot: you see the board, the action, "OUR READ" (opponent types), "LOOK AT" (hints), you answer, and you get a reveal: right/wrong, BB, a "NEXT TIME: DO … BUT IF …" rule, a reason, and an expandable "More" (every option in BB, the reads, the habit). Answers are mostly **vs this table** (a best response to a model of the ClubWPT pool), sometimes **Balanced** (solver equilibrium).

## What this round is about (read twice)
Levi says: "Solvers make optimal choices, but the underlying reasons are hard for humans to interpret. There are so many inputs that I'm internalizing solves by vibes, not by clear reasons. If there are 10 inputs to the decision, it would be nice if it could say inputs 1–9 support betting, but input 10 makes it a fold." (His example, not a format to demand.)

So, for every spot you see:
1. **Is there a reason, and is it clear?** Could a player act on it next time without guessing?
2. **Does it contradict anything?** Another spot's reason, the "NEXT TIME" rule vs the reason, the reveal vs "More", the "LOOK AT" hints vs the answer, the reads vs the answer, the same spot on a later day.
3. **Does it mislead?** True words that leave a false takeaway; a rule that would cost money in the next similar spot.
4. **Which inputs decided it?** List the inputs you'd weigh (position, SPR / stack depth, range and nut advantage, board texture, villain type, number of players, draws, blockers, price, bet size, line/story, rake). Which does the reason name? Which way does each push? Does it say which one tipped it? Is a deciding input hidden?
5. **Everything else** an experienced player notices: wording, trust, pacing, numbers that look off, what you wished you could tap, how the reveal feels. Levi wants a LONG list here. No cap.

**Out of scope:** whether the answer is right. Don't argue the solver's pick. You MAY flag when the reason doesn't support its own pick, or contradicts the numbers on screen; that is a reason problem.

**Pre-declared headline (don't file it as one finding):** "the reasons don't say which input decided it." We already suspect this. File specific moments: this spot, this reason, this missing or hidden input, this contradiction.

## How to interact (live testers)
- App: http://127.0.0.1:8794, already running (a frozen copy of the live app). Don't start or stop servers.
- Every command needs `KIT_ORIGIN=http://127.0.0.1:8794` in front (e.g. `KIT_ORIGIN=http://127.0.0.1:8794 node myscript.mjs`).
- Your profile is a COPY of Levi's real phone data, path given in your prompt. Always pass that path as `profile` and `startDays: 1` (his Today for tonight is already spent; day +1 gives a fresh one).
  ```js
  import { openApp } from '/home/lettuceaswell/Projects/poker-coach/tester-swarm/kit/kit.mjs';
  const app = await openApp({ profile: '<your profile path>', shotDir: '<your shots dir>', startDays: 1 });
  const { page, shot, seen, travel } = app;
  await shot('home'); console.log(await seen());
  await page.getByText('CHASE CARL').first().click();   // the big yellow button on home = Today's practice (label may change as he climbs)
  // each spot: answer buttons are the visible option buttons (Fold / Call 51 BB / ...); after answering, read the reveal, open "More", then tap Next.
  await travel(1);   // clock +1 day, app reloads: tomorrow's Today, with reviews of today's misses
  await app.close();
  ```
- One browser at a time; scripts under ~3 minutes each. The profile reloads fresh on every `openApp`, so to keep state across days, dump localStorage to a JSON in your work dir (`Object.fromEntries(Object.entries(localStorage))`) and pass that path as `profile` next time.
- **Make real choices.** Before each answer, write your own decision and your one-line reason as the persona. Then answer and compare. No blanket policies.
- **Look at screenshots with the Read tool.** Capture the spot AND the reveal AND "More" for every spot.
- If the app won't load twice, STOP: STATUS BLOCKED.

## Mandatory: the reason log
Besides findings, keep `reasons-<id>.md` in your work dir, one block per spot, appended as you go:
```
## Spot <n> · day <d> · <street>, <players>, board, hand, the action in one line
My pick + why (before reveal):
App pick: …  (Right/Wrong, BB)
Reason, verbatim (every reason-like line: LOOK AT, NEXT TIME DO / BUT IF, the line under it, More):
Teach-back: the rule I'd take away, in my own words
Inputs ledger: input → pushes toward → named by app? (y/n)
Did it say what tipped it? y/n · Contradicts anything I've seen? (cite spot n)
```
The wave-2 analysts read these logs. They are worth as much as your findings.

## Rules
- Read anything in the project. Write ONLY inside your own work dir and your own findings file. Never modify anything else. Don't commit, push or install. Never press Sync or sign in.
- Skim `/home/lettuceaswell/Projects/poker-coach/tester-swarm/known-issues.md`; an exact repeat of an open item scores 0 (a new angle on it counts if you name the item).
- **Read the made hand** from the board before claiming the app misnamed a hand (paired boards!).
- Budget: about 60 tool calls. Write as you go: create the findings file early with STATUS: PARTIAL, append each finding immediately, set DONE at the end.
- Severity: major = a reason that misleads, contradicts, or leaves the player unable to act next time · minor = unclear, jargon, friction · idea = a wish (any number this round, but mark them idea).

## Findings file format
```
# <id> · <persona> · Round 04 · profile levi-copy
STATUS: DONE | PARTIAL | BLOCKED
SPOTS SEEN: <n> over <d> days

### F-<id>-<n> · <major|minor|idea> · <class: missing | unclear | contradicts | misleads | hidden-input | jargon | numbers | other> · <one-line title>
Spot: <street, players, board, hand, line> (reason log spot #)
Reason shown (verbatim):
What's wrong, in my words:
What I'd take away / what it would cost me next time:
What would have made it click (one line):
Shot: <png path(s)>
Confidence: high | medium | low

## Other observations (the long list; one line each, no cap)
- …

ONE SENTENCE: <how well this app explains its decisions, as you'd tell a friend>
OPEN: <what you couldn't check>
```

## Return to the lead (≤12 lines)
STATUS · findings by severity · findings + reason-log paths · your 3 most important titles · ONE SENTENCE.
