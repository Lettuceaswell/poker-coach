# Gauge v7: ClubWPT pool targets (frozen)

Machine-readable twin: `tools/score/v7/pool-config.js` (frozen with this file). Measured by `tools/pool-stats.js`
(real `js/engine.js` and `js/bots.js`, `makeBot(taken, rng, {pool:'clubwpt'})`, 8 seats, engine rake option `{pct:0.05, capBB:8}`).

**These bands are assumptions.** ClubWPT Gold publishes no stats (CLUBWPT.md A2). Re-tune them from Levi's own hands
when he has logged enough ClubWPT sessions. Persona parameters and the softening p are NOT frozen: they are feature knobs.
The gauge only freezes what the pool must look like from outside.

## Archetypes and seat mix
Names (HOOKS): `reg` Regular, `casual` Casual, `fish` Calling station, `bigfish` Big fish, `maniac` Maniac.
Each seat is drawn independently by weight. pool-stats re-seats the whole table every 250 hands so the observed mix averages over many tables.

| archetype | weight | reference (VPIP/PFR) | source |
|---|---|---|---|
| reg | 0.15 | 22/17 | tight-aggressive regular; Pokerfuse says regs exist but are the minority (A2) |
| casual | 0.30 | 30/9 | loose-passive recreational, the bulk of a "filled with recreational players" site (A2) |
| fish | 0.30 | 36/20 | pokermda fish 36/20 (B1, B5) |
| bigfish | 0.15 | 55/19 | pokermda big fish 55/19 (B1, B5) |
| maniac | 0.10 | 50/30 | rare but present at every loose table; no published share (assumption) |

Check: the weighted VPIP of the references is about 36 (band midpoint), and the weights put 45% of seats on fish and big fish,
so fish-heavy tables are common. The weights are an assumption; the only sourced numbers are the fish and big fish lines.
Mix check: each observed archetype seat share must be within +/-4 percentage points of its weight.

## Target bands (table-level unless noted; percent)
| stat | band | definition | source |
|---|---|---|---|
| VPIP | 32-40 | seat-hands with a voluntary preflop call or raise (BB check is not voluntary) | Vegas 1/2 average 37% (pokernews), NL10 28.2% (pokermda) (CLUBWPT B1); midpoint set above NL10 because A2 says softer than usual |
| PFR | 12-18 | seat-hands with a preflop raise | fish 20, big fish 19 (pokermda, B1) mixed with passives |
| open-limp | 12-25 | among non-blind seats whose first action comes with no raise before, the share that voluntarily call the BB (over-limps included, SB completes excluded) | B1 measures today's bots at 10.7% (6 seats, incl. SB completes) and calls them too tight for his game; the band starts just above that. Upper end is an assumption (no published open-limp rate for this pool) |
| multiway flops | 40-60 | flops with 3+ players | B1 measures today's bots at 28% multiway at 8 seats and 13% at 6, "tighter than his"; the 40-60 band is the brief's target (VAL-GAUGE-004), above today's 28%; no published number for this pool |
| fish fold to 3-bet | 30-45 | fish + bigfish openers who fold when 3-bet (first 3-bet in the hand) | B5: fish 42%, big fish 29% (pokermda) |
| passive river aggression | <= 25 | casual + fish + bigfish: (bet + raise) / all river actions | ASSUMPTION per B6 (micro-stakes under-bluff: folk wisdom, unquantified); 25% is a loose ceiling, to be re-tuned |

## Minimum samples (denominator, per frozen seed; below it the stat scores 0 for that seed)
VPIP, PFR: 10000 seat-hands. open-limp: 3000 opportunities. multiway: 3000 flops. fish fold to 3-bet: 150 (fish + bigfish) openers facing a 3-bet.
Passive river aggression: 2000 river actions.

## Frozen seeds and sizes
- Pool seeds: 7001, 7002 (>= 2). Hands per seed: 20000, 8 seats.
- Coverage seeds: 7301, 7302. Exploit evaluation seeds: 7701, 7702.
- Seeds 7000-7999 are reserved for the gauge. Product tasks (solves, tests, tuning) must not use them, so the Exploit seeds are disjoint from anything a product task uses.

## Exploit category
- Paired: hero plays `pickOf(poolMixAt)` (arm A) versus `pickOf(balancedMixAt)` (arm B), identical card and bot RNG streams per hand.
- Postflop policy is the SAME in both arms (the shipped `decide` as a regular); only preflop differs.
- Tables: the pool (clubwpt bots) and a regular-only table (7 `reg` villains).
- Min hands: 20000 paired hands per table (12000 x 2 seeds = 24000 by default); fewer scores 0.
- Robustness tolerance: the paired difference (table answer minus Balanced) at the regular-only table must be >= -3 BB/100 for full points; points fall linearly to 0 at -6 BB/100.
- Gain: paired difference at the pool, 95% CI lower bound >= 5 BB/100 gives full points, scaled from 0.
