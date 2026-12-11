# ClubWPT Gold: real player profiles

The first real numbers for this pool (CLUBWPT.md A2 said none were published). Levi screenshots the in-game profile card
(hands, VPIP, PFR) at his own tables. Data: `clubwpt-profiles.csv`. Players are numbered, not named, because this repo is public.
Stacks are the seat's stack in BB when the screenshot was taken (blank = not on screen).

## How to average
A player shows up at your table in proportion to how much they play, so each profile is already a draw weighted by playing time.
Use the plain mean over players. Weighting again by total hands would double-count the grinders (P09 alone has 287k hands).

## Running totals (2026-12-11, 19 players, 3 tables, $4-ish NLH)
| | mean VPIP | mean PFR | median VPIP |
|---|---|---|---|
| all 19 | 33.9 | 13.8 | 29 |
| 16 with 1000+ hands | 36.1 | 13.6 | 37 |

Batch 1 (first 16) alone: 36.4 / 14.3, 1000+ hands 39.6 / 14.2.

Against the frozen gauge (tools/score/v7/POOL.md): table VPIP band 32-40 and PFR band 12-18 both hold.

What the cards show that the model gets wrong:
1. **Big fish are passive.** 67/5, 58/5, 54/15, 39/1: loose players hardly raise. The model's big fish is 55/19 (pokermda).
   Here the PFR is about 5-15, so they limp and call.
2. **Regs are looser.** The most common card is about 26-29 / 14-20 (P03, P05, P09, P10). The model's reg is 22/17.
3. **Loose-aggressive players exist.** 45/21 and 46/26 fit the maniac line (50/30), a bit tighter.
4. **Passive nits exist.** 11/3 (62k hands) and 11/9 (15k), plus 18/13. That's about 1 seat in 6, and the model has no nit at all.
   Its tightest type is the 22/17 reg. A nit who limps or calls is holding a strong hand, and one who raises has a monster.
5. **Stacks run deep.** Seen stacks: 88 to 750 BB, median about 200 BB. The solves assume 100 BB.
6. **These were 6-seat tables** (five opponents plus Levi), not 8. CLUBWPT A1 says 8-max is the standard.

Gauge bands are frozen and do not move on this batch. The persona references in POOL.md are knobs and can be re-tuned once there are about 40+ players.

## Intake rules (Levi's plan, 2026-12-11; goal 200 different players)
- Levi sends profile screenshots; Claude does everything else.
- One row per player. Names live only in `research/private/names.csv` (gitignored, this PC); the public CSV holds ids.
- Repeat player: overwrite that row with the newer card (the one with more total hands), keep the id. Never add a second row.
- Each row gets the date seen and a table letter. Ask Levi only if a table is not 6 seats or the stake changes.
- Milestones: 40 = first bot retune, 100 = solid, 200 = done. Recompute totals and update this file on every batch.
