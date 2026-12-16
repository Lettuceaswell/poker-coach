# Concepts: design notes

The Concepts section (Home > Concepts, `js/concepts.js`) keeps the building blocks of GTO theory in Levi's memory: EV, pot odds, minimum defense frequency, bluff math, ranges, blockers and the rest. It is not a course, and it does not teach poker rules. Read this before changing the section.

## What Levi asked for (2026-11-30)
- He learned these ideas once and forgot them just as fast. He doesn't need to reread "MDF = formula"; he needs to **remember** it.
- **Recall the what, get reminded of the why.** At the moment he pulls up an idea, the app also tells him why it matters at the table.
- Starting from zero would be "a waste and a bore". Plan around what he already half-knows.
- Formulas get their own part on every card, as a reminder of where the idea comes from. They are never the front of the card.
- Concepts is its own section, separate from Drills and Quiz.
- Gamified, borrowing from Duolingo-style apps, without turning into busywork.

## Design rules (keep these)
1. **Retrieval first, always.** Every card asks before it tells. Even browsing a concept page starts with "recall it first", then Reveal. Testing yourself beats rereading (Roediger & Karpicke 2006).
2. **Every answer carries its why.** The back of each card shows the answer worked with the card's own numbers, then "Why it matters" (one table-level line), then "Where it comes from" (the formula in plain words). Asking why a fact is true makes it stick better than the bare fact (elaborative interrogation: Pressley et al. 1987; Dunlosky et al. 2013 rate it moderate utility).
3. **Both directions.** Some cards go what to why ("MDF: what goes wrong if you ignore it?"), others why to what ("Villain bets pot on the river and you hold a bluff-catcher: which idea decides this?"). Linking both ways is what lets a table moment bring the idea back.
4. **One bet, four numbers.** Pot odds, MDF, bluff break-even and bettor's bluff share all come from the same pot and bet, which is why they blur. Questions about one of them use the others as the wrong choices at the same numbers, so every answer is a discrimination task (interleaving helps you tell look-alike problems apart: Rohrer & Taylor 2007; Kornell & Bjork 2008). The anchor table (1/4 pot to 2x pot) is the thing to memorize, not four formulas. Patterns to keep visible: the caller's pot odds equal the bettor's bluff share; MDF plus bluff break-even always make 100 percent.
5. **"When it lies" is part of the idea.** Each concept has a card about where the rule of thumb misleads (MDF against a weak range or an under-bluffer, pot odds without realization, and so on). Without it, the cards teach habits that cost money.
6. **Remembering is not using.** Numeric concepts have "use" cards: a fast spot where the number drives a decision (call or fold, bluff or give up). Where possible the numbers come from his own stored hands.
7. **No zero start: a quick check.** The first visit runs one question per idea, about 5 minutes. Right answers go a week out; misses come back tomorrow. A "Don't remember" button on every card counts as a miss without guessing, because guessed answers pollute the schedule.
8. **Every number is computed by code.** No hand-typed answers. Judgment banks (range advantage, range shapes, mixed strategies) are reviewed text, and `tools/concepts-test.js` checks that every card has exactly one right choice and that the numbers match the formulas.
9. **Game layer: honest meters, no guilt.** Each idea has a memory meter estimated from its review history, and it fades over time. Coming back to refill faded meters is the hook, and it is earned because it tracks real forgetting. The session end shows the meters before and after, and names ideas brought back to Strong. No streaks, hearts, XP or loss-aversion prompts: they reward showing up, not remembering (SPEC rule: rewards only for earned improvement).
10. **House rules.** Black UI, no emojis, "percent" spelled out in sentences. Green only marks the right answer (the coach's pick). White means Strong, gray Fading, red Weak.

## Scheduling
- Its own store, `pc-concepts-v1`, kept separate from `pc-sched-v1` so drill and quiz due counts don't change.
- Steps 1 / 3 / 7 / 16 / 35 / 80 days. A miss resets to 1 day. A right answer in the quick check starts at 7 days. Concepts are long-lived knowledge, so the gaps run longer than drill steps (Cepeda et al. 2008: the best gap grows with how long you need to remember). The step sizes are a design choice and speculative.
- Memory meter: R = 1 / (1 + elapsed / (9 x interval)), which reads 90 percent on the due day (the FSRS-style power curve; the exact curve is speculative). An idea whose last answer was a miss starts from 45 percent. The meter is an estimate, labeled as such.
- A session holds up to 10 cards: due cards first, then up to 4 new card types for ideas already checked. Types unlock in order: what, why, when it lies, use. Missed cards return 3 cards later in the same session. The same idea is never shown twice in a row.

## Concept list (v1, 14 ideas)
EV; pot odds (equity needed); minimum defense frequency; bluff break-even (how often a bluff must work); bettor's bluff share; implied odds; equity realization; stack-to-pot ratio; ranges and combos; blockers (card removal); range and nut advantage; range shapes (polarized, merged, capped); mixed strategies and indifference; fold equity (semi-bluff EV).

## Future iterations (ranked)
1. **Tap a word at the table to open its card.** The coach's Why card, board read and grid use these words. Seeing the idea inside a live hand is the strongest "why" there is.
2. **A personal "why" from his own leaks.** "You folded here on Tuesday; it cost 4.5 BB" on the back of the MDF card, once his history has enough matching spots. Today only use cards pull numbers from his hands.
3. **Prove it transfers.** Track whether the leak tied to an idea (BB defense, river folds, bluff frequency) gets cheaper after the idea's meter turns Strong. Count leaks shrinking, not cards completed.
4. **Hand Concepts off to Quiz and Drills.** When an idea is Strong, its due Quiz kinds (equity, mdf, fold, spr, blocker) can interleave as harder use cards.
5. **More ideas:** geometric bet sizing, value-bet thinness, protection and denial, overbets and nut advantage, position as a realization multiplier, ICM (only if tournaments ever matter).
6. **Speed rounds** on the anchor table (answer time per number), once accuracy is high: fluency, not just accuracy (speculative for transfer).
7. **Concept meters on the Progress screen and the desktop overview.**
8. **Fit the schedule to him.** Tune the steps from his own hit rate per step (FSRS-style fitting) once there are a few hundred reviews.

## The hinge card (2026-12-16, gauge v12-diag; `js/diag.js`, `data/diag-bank.json`)
A fourth kind of card beside what / why / when it lies / use: a **hinge card** (`type: 'hinge'` in `run()`). It is a question where every wrong option is the answer one named wrong rule gives, so a set of five tells a missing idea from a wrong rule (Dylan Wiliam, "Designing great hinge questions", R20 in `research/leak-library-2026-12-15.md`).
- **Same screen, same rules.** It uses the Concepts card screen: it asks before it tells, the answer carries its worked numbers, "percent" is spelled out, green marks only the right answer, no streaks. The extra button reads "Not sure" (a guess would be taken as a wrong rule). A wrong pick shows the sentence for the rule it followed ("You divide the bet by the pot. Your own call goes in the pot too.").
- **Not a memory card.** Answering one never records an item, requeues a miss or moves a meter or the schedule. Its result is kept in the same store under `diag` (`diagStore()`, `saveDiag(gap, {day, kind, m, right, ids})`), so Back up and Restore already hold it.
- **Six gaps**, three named wrong rules each, 10 questions each in the bank (5 served): `price` (links to Pot odds), `outs` (Outs), `multiway` (Multiway), `bluff` (Bluff break-even), `range` (Ranges and combos), `plan` (SPR). Every number comes from code: the price and bluff numbers from `M` in `js/concepts.js`, the draw cards counted by `js/cards.js evalHand` over every unseen card, the multiway chance from the engine's `equity` (seeded, 20000 sims), the hand count from the unseen cards, the pot growth from the pot and bet fractions in `POTS` and `SIZES`. `node tools/build-diag-bank.js` writes the bank and `--check` compares; `tools/score/v12-diag/check.js` recomputes every number with its own copy of each rule.
- **Reading five picks.** The same wrong rule four times of five (`HITS` 4) names the gap with that rule; four or more right is a clear result; anything else is mixed. A random guesser is named falsely about 4.7 percent of the time per gap (the gauge asks for under 7 percent). The result is one sentence that names the gap, what he did, one "Next:" step and a button to the gap's Concept card.
- **Served, not browsed.** Only from the ClubWPT leaks screen, as one block under the top leak, when two of the gap's surface leaks or habits are open (a habit under an already counted leak is the same symptom) and the gap was not answered in the last 14 days.
- **Gaps left out** (no honest engine number): ignoring cards that help him (needs range chances on two boards), what a big river bet means (how often a passive player bluffs is unmeasured, `CLUBWPT.md` B6), preferring small pots (a measurement, already in the shape block).
- Speculative: the five-question threshold and the 4-of-5 rule are design choices checked against planted players, not measured on a real learner.

## Concerns to keep checking
- Solver answers in the app have known flaws (SB limping, limp answers that are exploitative, not equilibrium). Concept cards must not pull "truth" from those; they use exact toy math or reviewed theory.
- Judgment banks are small. Repetition can turn into recognizing the card instead of the idea, so grow each bank before adding more ideas.
- The meter model is a guess until it is checked against his real hit rates.
