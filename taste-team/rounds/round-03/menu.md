# Round 03 — Menu
## In one paragraph
The morning after a losing ClubWPT night, the app wants to be the place where the loss becomes something he can act on, without ever seeing his real hands. One tap ("Lost", and which kind of pot hurt) becomes the input for everything: the pot he names turns into a check of his own app record, today's one job, a fixed morning test of whether the loss followed him, and tonight's work for the PC. Far out, a copy of his game plays all night so the morning can answer "Am I winning?" in BB per 100, with the one fix priced. Every reward stays where his first two menus put it: a better decision, priced in BB, never just showing up.

## Picks
### 1. I-251 · Which Pot Hurt · Luck or decisions · next
Why this: It turns the one allowed tap into the bridge between his real night and his app record: "you call here 61 in 100, the right rate is about 33", then three spots of that kind. The tap earns nothing; only right answers in that pot type earn gold. It leans on I-100 (rule truth rates, so the right rate is one the engine believes) and I-045 (Cards Took / You Took).
Opens up: Picks 2, 3 and 4 all read this tap. Build it once and every later morning feature has its input.
First slice: After "Lost", eight plain pot pictures mapped one-to-one to the eight leak ids. Each shows his stored rate against the trusted right rate (only claims that pass trust-gate.js; others say "not trusted here yet"), then a 3-spot drill from the existing leak drills. Picking a picture is optional: "Lost" alone still works.

### 2. I-257 · One Threat For Today · The one thing today · next
Why this: One card, one threat, one fold-unless rule, and the day ends with "Met it 3 times. Handled it 3 times. +6.4 BB." That turns the loss into a job he finished, using text and tallies that already exist. It leans on I-100 (the rule line and its truth rate) and I-029 (rating per spot type).
Opens up: A daily threat stays in place until it's handled. Later it can be ranked by pool frequency (I-250, in the cellar) without changing the card.
First slice: The threat is the pot type he tapped in pick 1, or his top leak when he didn't tap. One Home card shows its stored rule line. At set end, count today's ledger rows of that leak and their graded results. Per his round-2 ruling, the spot is never marked as "the threat" when it's dealt: the count only shows after he acts.

### 3. I-289 · The Loss Didn't Follow · The morning ritual · next
Why this: The same eight postflop spot shapes, with fresh cards, every morning. It's the only honest way to answer "did last night get into my head?" in BB, and the sentence "The loss didn't follow you in" can only be earned by deciding well on a bad morning. It leans on I-045 (cards vs decisions) and the same tap as pick 1.
Opens up: A fixed-shape daily measure, which is the baseline The Decision Graph (I-252) and The App Is a Morning (I-294) both need later.
First slice: Eight fixed shapes (loose-pool multiway flops and rivers first) drawn from the existing banks and graded as normal. The comparison line (after Lost mornings vs all other mornings) stays hidden until there are 5 of each, and goes through noise.js so it can't claim a difference that's only luck.

### 4. I-253 · Tell The Night Shift · While he slept · stretch
Why this: The pot he names in the morning becomes the PC's solve plan that night, and the new spots arrive as the next day's set. It's the most direct way the solver's work follows his real losses, and the reward is right answers on the new spots, never the solve count. It leans on I-058 (Mail From the Solver) for arrival.
Opens up: Library coverage grows where he actually bleeds, not where the random job list happened to land. It's also the first time something he says shapes what the engine computes.
First slice: The pick-1 tap writes one family name to a file that plan.js reads to weight its job list. Nothing else in the runners changes. Arrival uses the existing morning.sh ship and the I-058 tray.

### 5. I-247 · The Mimic Plays All Night · Proof it's sticking · leap
Why this: It went 4-0 in the bracket and three tasters reached it on their own. It answers his first unspoken question, "Am I winning?", in BB per 100 on his own game, and prices the one fix: "−61 as is, −19 with that fold." It's also the last open Phase B item (#9, the BB/100 estimate). Labelled "vs this table" and never mixed into the rating.
Opens up: A tool that can price any single fix on his whole game, which sets the order of the leak list and the Ladder by money instead of by miss counts.
First slice: Fit a crude preflop + flop policy from his ledger frequencies and run 10,000 hands overnight against the loose-table bots. Before anything shows: the copy's BB lost per decision on graded spots must match his real ledger within its band. Until it does, show only the gap between the two copies ("one fix is worth ~42 BB per 100") with its error range, not the raw winrate.

Build order: Which Pot Hurt comes first because it is the input: the tap and its eight pictures feed every pick after it. One Threat For Today goes next because it's a single card on top of that tap and gives the morning a finished job within days. The Loss Didn't Follow follows because its line needs weeks of mornings to fill, so the clock should start early. Tell The Night Shift is a small change to plan.js once the tap exists, and its payoff (spots that come from his own losses) arrives the next morning. The Mimic comes last: it's the biggest build, needs the overnight runner free of other work, and is only worth showing once its copy is checked against his ledger. Picks 1 and 2 are better as one idea (the pot he names is today's threat). They stay separate items because the threat card still works on mornings he doesn't tap.

## Wildcard
### I-292 · Lose the Least
What the bracket missed: It was judged as a morning-ritual card and lost to items with bigger machinery, but it's the only finalist that teaches a new poker skill rather than wrapping old ones. In loose multiway pots most of his spots are least-bad choices, and he loses by searching for the "winning" play that isn't there. It is also the honest reframe for a losing night: the best decision can still lose money. It costs only a filter, a header and reveal wording, with grades unchanged. One sharpening: count EV from the start of the hand, so fold shows the chips already in (fold −2.0, call −1.4, raise −6.8). Otherwise fold always reads 0 and the header lies.
## Cellar notes (every finalist not above)
I-243 The Leak Wakes At Rest: a strong, cheap fit for this morning, but it's in the same branch as The Mimic and the leap won the slot · ripens as the next pick from Proof it's sticking, ideally right after the first leak-closed moment ships into the morning.
I-250 Table Readiness, Weighted By The Pool: same branch as One Threat, and a second morning number next to the Table Rating risks two scores that disagree · ripens when the 80,000-hand sim tally exists and can rank One Threat's choice instead of making a new score.
I-252 The Decision Graph: the transfer proof is big, but it lives in pick 1's branch and its dots need months of taps · ripens after about 40 tapped nights; the grid-only first slice could come sooner.
I-241 Runes Where You Fell: a fine game face, but the stain is set by last night's practice, and a morning after a real night often has no practice session behind it · ripens if Home gets a stain for the tapped pot type instead.
I-316 The Re-Sit: honest and cheap, but no stage is 60 days old yet · ripens 60 days after his first exam pass.
I-312 His Own Half-Life: needs months of gap/right pairs per leak before the fit means anything · ripens when noise.js clears a fit for at least 3 leaks.
I-305 The Fog Forecast: clean, but same branch as Tell The Night Shift, and it only matters once the I-058 tray is filling nightly · ripens after Mail From the Solver ships.
I-245 Reads That Survive The Night: pins reads to roster names, which grazes his ruling that named regulars stay plain counts · ripens when regulars have real habits, or as a type-only version (read vs true bot type, no names).
I-248 Sleep Is The Save: holding the rating until a deeper solve changes when the record is written and touches the rating.js lane · ripens when the share of in-fog rated decisions is measured and found large.
I-319 Right And Robbed: good process credit, but same branch as pick 1, and a second scoreboard competes with the one number · ripens as a shelf inside I-045's Cards Took view instead of a new scoreboard.
I-320 The Hand After The Hit: the after-a-big-loss number is real, but the reset routine is a non-poker habit with thin evidence · ripens if the one-number slice shows a gap above 1 BB per decision.
I-306 Return The Loan By Heart: showing the loaned danger mark at breakfast leans against his "no danger before he acts" ruling · ripens if the loan is shown after a morning answer, not before.
I-291 The Pocket Problem: the carry mechanic adds friction without new content · ripens if the evening warm-up shows a need for recall practice.
I-310 Cal Hands You The Problem: a lovely rival voice, but it rides on the carry mechanic above · ripens with I-291, and the rival texts could then re-skin One Threat.
I-294 The App Is a Morning: the right far shape for picks 1–3, but too early to rebuild Home around it · ripens after a month of the morning eight, as the two-week A/B the card proposes.
I-299 Faster Than The First Time: small and honest, waits on I-133's fades being re-loaned often enough to compare · ripens after I-133 ships.
I-281 The Ruling: a share page and a second person add friction, and the cooler/punt answer already comes from the Hands grades · ripens if he asks for a friend loop.
I-288 The Trainer's Form Sheet: built for a teacher who doesn't exist yet · ripens with a second user.
## Direction questions for Levi
1. The morning tap: just Won / About even / Lost, or also the eight "which pot hurt" pictures after Lost? (a) one tap only; **(b) the pictures are optional after Lost (lean)**; (c) the pictures are required after Lost.
2. The Mimic's number while its error range is still wide: (a) show the raw BB per 100 with its range from day one; **(b) show only what the one fix is worth until the copy matches his ledger, then the raw number (lean)**; (c) show nothing until it's tight.
