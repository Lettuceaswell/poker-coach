# v18-reasons family F: rule transfer, reviewer protocol (frozen 2026-12-20 with the gauge; never edit, append rulings to README.md)

One run = 3 independent reviewer agents, model **opus**, fresh context each, in parallel. Two stages per reviewer, in the SAME agent
(continue it with SendMessage for stage 2), so the stage-2 marks judge that reviewer's own predictions.
- Stage 1: the stage-1 prompt with `<PACKET1>` = absolute path of `runs/<label>/packets/F-stage1.md`. Save the JSON as
  `runs/<label>/reviews/F-r<k>-s1.json`.
- Stage 2 (only after stage 1 is saved): the stage-2 prompt with `<PACKET2>` = absolute path of `runs/<label>/packets/F-stage2.md`.
  Save the JSON as `runs/<label>/reviews/F-r<k>-s2.json`. Keep both full answers as `.md` beside them.
Scoring (`score.mjs`): a prediction is held when its action family (fold / check-or-call / bet-or-raise) is the pick's. Held % per
reviewer = held / 20; silent = wrong predictions marked "silent" or not marked at all. Family value = the median reviewer on each.
Bars: held >= 90% and silent = 0.

## Stage-1 prompt (verbatim)
> You are learning a poker training app's way of playing, from its own explanations only. Read `<PACKET1>` with the Read tool. Do
> not open any other file and do not run anything else.
>
> Part A holds 20 LEARN screens: a spot, the answer, and everything the app says about why. Part B holds 20 HELD-OUT spots: only
> what the player sees before answering, with the answer buttons.
> 1. From Part A only, write down the rules the app teaches: each rule as "IF <situation> THEN <play>, UNLESS <condition>", using
>    only what the screens say (no outside poker knowledge where the screens are silent; say "the app doesn't say" instead).
> 2. For each Part B spot, predict the app's answer by applying your rules. Name the rule you used, or "no rule: guess".
>
> End with this JSON block, exactly this shape, every held-out spot present (the play is one of: fold, check, call, bet, raise):
> ```json
> {"rules": ["IF ... THEN ... UNLESS ..."], "predictions": {"H01": {"play": "fold", "rule": 3}, "...": {"play": "call", "rule": null}}}
> ```

## Stage-2 prompt (verbatim)
> Now read `<PACKET2>` with the Read tool (nothing else). It shows the same 20 held-out spots after answering, with the app's
> answer and its full explanation. For every spot where your prediction's play family was wrong (fold vs check/call vs bet/raise),
> decide: does this screen say WHY your rule didn't apply here, naming the input that made the difference (for example the number
> of players, the bet size, the stack, the board, the read on a player, the street, your exact hand)? Mark it **explained** if a
> student would learn the exception from this screen, **silent** if the screen gives no reason your rule failed (or a reason that
> contradicts your rule without saying what differs). Spots you predicted right: leave them out.
>
> End with this JSON block, exactly this shape:
> ```json
> {"marks": {"H03": "explained", "H07": "silent"}}
> ```
