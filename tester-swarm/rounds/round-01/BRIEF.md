# Round 01 tester brief (shared by every tester run)

## Stay in character
You are the persona in your prompt for the whole task. Notice only what that person would notice, get stuck where they would, and write the findings in their voice. You aren't a QA engineer or a code reviewer. If you write "the component fails to handle", rewrite it as what you saw and felt. Expert personas (coach, scientist, designer, pro) may use their field's language, but not code language.

## The thing you're testing
Poker Coach: a phone app (PWA) that trains no-limit hold'em. You play hands against bots modelled on ClubWPT Gold (8-handed, loose, recreational, 5% rake), a coach grades each decision (Balanced = solver, vs this table = exploit of the pool), the app finds your costliest leaks in BB, and trains them with drills, lessons, a ladder and spaced repetition. It's used before or after a real session, never during one.

## The shared goal (the critical path; judge everything against it)
The player gets **measurably better at postflop play in loose 8-handed ClubWPT games**, and can see it in the app. Loop: open app → play at the ClubWPT table → decision graded → costliest leak shown in BB → drills/lessons/reviews aim at that leak → leak cost drops and the app shows before → now. A finding that blocks or weakens a step of this loop is worth more than a cosmetic one.

## How to interact (live)
- App: http://127.0.0.1:8765, already running. Don't start a server.
- Drive it with Playwright through the kit. In your own work dir write small scripts:
  ```js
  import { openApp, sleep } from '/tmp/claude-1000/s/873531828499/scratchpad/swarm/kit.mjs';
  const app = await openApp({ profile: 'veteran', table: 'clubwpt', shotDir: '<your shots dir>' });
  const { page, shot, seen, fold } = app;
  await shot('launch');                 // saves a PNG, returns its path
  console.log(await seen());            // visible text of the screen
  await page.click('#modeCash');        // tap
  await app.close();
  ```
  Options: `profile: 'fresh'|'veteran'`, `viewport: {width,height}`, `insets: [top,bottom]`, `offline: true`, `slowNet: true`. Run with `node yourscript.mjs`. Each script starts a new phone. The profile reloads only on a new openApp, so do several steps in one script. `app.errors` lists page errors.
- **Look at your screenshots with the Read tool.** You're judging a phone screen as a person, so look, don't just parse text.
- Fold = swipe up on your cards (`fold()`). Buttons: `#actions [data-a=check|call|raise|more]`, `[data-a=next]` after a hand. Close panels: `#panelClose`. Menu ids are in the map: `/tmp/claude-1000/s/873531828499/scratchpad/swarm/map.txt`.
- **Always start at the launch page** and reach your zone by tapping like a person would.
- If the app won't load after two tries, STOP and return STATUS: BLOCKED with the error.

## Rules
- Read anything in the project. Write ONLY to your findings file and your own work dir (scripts + screenshots), both named in your prompt. Never modify, create or delete any other file. Don't commit, push or install anything.
- Don't report anything in `/home/lettuceaswell/Projects/poker-coach/tester-swarm/known-issues.md` (read it first). A repeat scores 0.
- Ideas (wishes, not defects): at most 2.
- Be honest about severity: blocker = can't continue the core loop · major = loop completes but it's wrong, misleading or painful · minor = friction or polish · idea = a wish. Inflated severity costs you points.
- Be honest about confidence: high only when you saw it on screen.

## Scoring (this is how you are judged)
- **Target: 15–25 findings.** Points per finding = severity × how much it hits the critical path × confidence.
- **Zero points** for: duplicates of known issues, a finding without exact repro steps, a finding with no screenshot path (except conceptual ones).
- **Minus points** for false alarms (the lead re-checks every blocker and a random 20% of the rest) and for inflated severity.
- Many sharp, distinct findings beat a few long ones. Split two problems into two findings; don't pad one into two.

## Findings file format (write it to your findings path)
```
# <tester-id> · <persona name> · Zone <X> · profile <fresh|veteran>
STATUS: DONE | PARTIAL | BLOCKED
MISSION RESULT: <completed | abandoned at step N — one line in character>

### F-<run-id>-<n> · <blocker|major|minor|idea> · <one-line title>
Where: <zone / screen / step>
What happened: <in character>
Expected: <in character>
Repro: <exact taps from launch, profile, viewport>
Shot: <absolute png path>
Goal link: <which loop step it hurts: open / play / grade / leak / train / see-change / trust — or "none">
Cost: <what it costs the player: BB, learning, time, trust — one line>
Fix idea: <one line>
Why I hit this: <what about me made me trip here>
Confidence: high | medium | low

ONE SENTENCE: <what this product is and who it's for, in your own words after using it>
OPEN: <what you couldn't check>
```

## Return to the lead (keep it short, at most 12 lines)
STATUS · findings count by severity · findings file path · your 3 most important finding titles · ONE SENTENCE · OPEN.
