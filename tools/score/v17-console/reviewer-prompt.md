# v17-console reviewer protocol (frozen 2026-12-18 with claims.md; never edit, append rulings to claims.md)

Rows C2 and C3. One run = 9 reviewer agents (3 independent reviewers x 3 sizes) + 1 grader agent.

## Shots
`node tools/score/v17-console/check.mjs --label <name>` writes, in `tools/score/v17-console/runs/<name>/`:
`console-1920x1080.png`, `console-1440x900.png`, `console-1366x768.png` (the console home of the returning ClubWPT player,
GRID phase, 2026-12-18 15:00 Chicago) and `state.json` (the answer key, every value read from the app's own modules and stores).

## Reviewers
- 9 separate agents, model **sonnet**, fresh context each, run in parallel. Reviewer k (1-3) at size s gets exactly the prompt below with
  `<SHOT>` replaced by the absolute path of `console-<s>.png`. Nothing else: no claims, no earlier scores, no other shots, no state.json,
  no repo access asked for.
- Keep each reviewer's full answer in `runs/<name>/reviews/r<k>-<s>.md`.

### The reviewer prompt (verbatim)
> You play no-limit hold'em cash games online, on a loose recreational site (8-handed tables). You are not an expert, and you don't
> like reading long text. You just opened your poker training app on your computer. Look at this one screenshot of it: use the Read tool
> on `<SHOT>`. Do not open any other file and do not run anything else.
>
> Using ONLY what you can read on this screen, answer each question in one or two short lines. If the screen does not tell you, write
> "can't tell". Quote the words or numbers on the screen that gave you the answer.
> 1. Am I winning?
> 2. What did I do wrong?
> 3. What do I do next time (in that spot)?
> 4. What should I do today?
> 5. Am I getting better?
>
> Then: 6. From 1 to 10, how much does this screen make you feel like a hustler running a poker business, an expert reading his own
> operation? Give the number and one line why.
>
> Reply in exactly this form:
> Q1: ...
> Q2: ...
> Q3: ...
> Q4: ...
> Q5: ...
> FEEL: <1-10> - <one line why>

## Grader
- 1 agent, model **sonnet**, fresh context, gets: this file's grading rules (the section below, verbatim), `state.json`, the three
  screenshots, and the 9 reviews labelled only by size and reviewer number. It writes `runs/<name>/reviews/grades.md` with one line per
  reviewer and question: 1 or 0 and a short reason.

### Grading rules (verbatim to the grader)
> Grade each answer Q1-Q5 as 1 or 0. An answer earns 1 only when BOTH hold:
> (a) it is specific: it names a number, a leak or spot, an action or a trend, AND the thing it cites is actually visible in that
> reviewer's screenshot (check the image; an answer built on a guess or on general poker knowledge earns 0);
> (b) it is correct against state.json:
> - Q1 (winning): the direction (winning / losing) matches the sign of `winning.winrate.per100` (or `winning.net` if the screen shows
>   only results), with a number from the screen.
> - Q2 (wrong): names a leak among the first three of `topLeaks` (same meaning, any words), or a specific hand or spot the screen marks
>   as a mistake. "I made mistakes" / "I lost money" earns 0.
> - Q3 (next time): a concrete action in a concrete spot that fixes one of the first three `topLeaks` (e.g. "fold when your hand can't
>   win often enough for the price"). "Play tighter" / "play better" earns 0.
> - Q4 (today): names the specific step the screen offers as today's next move (matches `nextStepOnScreen`, or a named drill / table /
>   session aimed at one of the first three `topLeaks`). "Play poker" / "practise" earns 0.
> - Q5 (better): states a trend with evidence that agrees with `rating` (start, peak, last5, now) or `checkups`; "too early to tell"
>   earns 1 only if it cites the on-screen reason (e.g. one day or N hands). "Yes" when the numbers fell earns 0. "can't tell" earns 0.
> "can't tell" always earns 0. Do not give credit for answers the reviewer marked as a guess.
> Report per reviewer: Q1..Q5 marks, total (0-5), and copy the FEEL number.

## Scores
- C2 at a size = median of the 3 reviewers' totals (0-5). Bar: >= 4 at every size.
- C3 at a size = median of the 3 FEEL numbers. Bar: >= 8 at 1920x1080 and 1440x900 (1366x768 reported).
- Record per-reviewer totals and FEEL in LEDGER.md.
