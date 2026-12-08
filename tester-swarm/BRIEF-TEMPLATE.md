# Tester brief template (Round 02+; Round 02 rules added at its retro). The lead copies this to rounds/round-NN/BRIEF.md and fills <NN>.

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
  Profiles: `fresh` (true first launch, app defaults), `fresh-club` (first launch, ClubWPT table chosen), `veteran` (graded ClubWPT history with a flop/turn light-call leak, club-post-light-call; rebuilt R1-fix), `veteran-closing` path `/home/lettuceaswell/Projects/poker-coach/tester-swarm/kit/profiles/veteran-closing.json` (same player after improving; the leak should be at or near closed).
  Other options: `viewport`, `insets`, `offline: true`, `slowNet: true`, `startDays`. Each script starts a new phone and the profile reloads only on a new openApp, so do several steps in one script. `app.errors` lists page errors.
- **Act like a person.** Use `act()`, which waits for the coach's answer the way a human who looks at the spot would. Pass `{ fast: true }` only when you're testing speed on purpose, and say so in the finding.
- **Look at your screenshots with the Read tool.** You're judging a phone screen as a person, so look, don't just parse text.
- Buttons: `#actions [data-a=check|call|raise|more]`, `[data-a=next]` after a hand. Close panels: `#panelClose`. Screen map: run `node /home/lettuceaswell/Projects/poker-coach/tester-swarm/kit/map.mjs <your work dir>` if you need one.
- **Always start at the launch page** and reach your zone by tapping like a person would.
- If the app won't load after two tries, STOP and return STATUS: BLOCKED with the error.
- If your profile looks wrong (empty history on `veteran`, every decision "estimate"), STOP and tell the lead. Don't file the test setup as an app bug.

## Round rules (lead; refreshed each round, check every fact in code)
- **Write as you go.** Create your findings file in your first few steps (header + STATUS: PARTIAL) and append each finding the moment you have it. Set STATUS: DONE at the end. A run that dies still leaves its findings.
- **One browser at a time.** `await app.close()` before the next `openApp`. Keep scripts short (under ~3 minutes each); long scripts get killed.
- **Budget:** about 60 tool calls. Stop and write up when you reach it.
- **Profile numbers are real app output.** The profiles were built by a script that played like a person and called flop/turn bets loosely on purpose. Judge how the app shows, prices and explains those numbers; don't file "this player's leak is big" as a bug. A number that is wrong or contradicts another screen is fair game.
- **Leak-closed rule** (js/leakstate.js): a leak closes when the latest 20 live chances reach 80%+, gain 15+ points on the first 20, AND the 99% Wilson bounds don't overlap. In practice, with 9/20 before, that means 20/20 in the latest window. Profile `veteran-closed` (path /home/lettuceaswell/Projects/poker-coach/tester-swarm/kit/profiles/veteran-closed.json) has that leak just closed (45% → 100%), the moment waiting unseen on the launch page; a new top leak (checking behind value hands) takes over. It is the closing profile plus 20 more hands that folded every flop/turn bet.
- Orbit review does NOT auto-fire at the ClubWPT table (js/history.js closeOrbitIfDue skips clubwpt hands; already filed by T09-O). It fires at 6-max after the BB hand.
- Sync points at a real remote server. Never press Sync or sign in; test sync screens as read-through only.

## Rules
- Read anything in the project. Write ONLY to your findings file and your own work dir (scripts + screenshots), both named in your prompt. Never modify, create or delete any other file. Don't commit, push or install anything.
- Don't report anything in `/home/lettuceaswell/Projects/poker-coach/tester-swarm/known-issues.md` (read it first). A repeat scores 0.
- Ideas (wishes, not defects): at most 2.
- Be honest about severity: blocker = can't continue the core loop · major = loop completes but it's wrong, misleading or painful · minor = friction or polish · idea = a wish. Inflated severity costs you points.
- Be honest about confidence: high only when you saw it on screen.
- **Wrong poker claims:** before saying the coach is wrong about a hand, write the made hand out from the board yourself (paired boards make "two pair" one pair for everyone). Round 01 lost 3 findings to this.
- **Timing claims** ("the answer never came", "slow") count only if you were told you're the idle-timing run. Many browsers share the PC.
- **Regressions score high:** if an item listed as fixed in known-issues.md is broken again, say "regression of B-xxx".

## Scoring (this is how you are judged)
- **Target: 15–25 findings.** Points per finding = severity × how much it hits the critical path × confidence.
- **Zero points** for: repeats of OPEN items in known-issues.md (a new angle on one counts if you name the item), a finding without exact repro steps, a finding with no screenshot path (except conceptual ones).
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
