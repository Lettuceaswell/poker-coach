# ClubWPT Gold: real player profiles

The first real numbers for this pool (CLUBWPT.md A2 said none were published). Levi screenshots the in-game profile card
(hands, VPIP, PFR) at his own tables. Data: `clubwpt-profiles.csv`. Players are numbered, not named, because this repo is public.
Stacks are the seat's stack in BB when the screenshot was taken (blank = not on screen).

## How to average
A player shows up at your table in proportion to how much they play, so each profile is already a draw weighted by playing time.
Use the plain mean over players. Weighting again by total hands would double-count the grinders (P09 alone has 287k hands).

## Batch 1 (2026-12-11, 16 players, 3 tables, $4-ish NLH)
| | mean VPIP | mean PFR | median VPIP |
|---|---|---|---|
| all 16 | 36.4 | 14.3 | 32 |
| 13 with 1000+ hands | 39.6 | 14.2 | 39 |

Against the frozen gauge (tools/score/v7/POOL.md): table VPIP band 32-40 and PFR band 12-18 both hold.

What the cards show that the model gets wrong:
1. **Big fish are passive.** 67/5, 58/5, 54/15, 39/1: loose players hardly raise. The model's big fish is 55/19 (pokermda).
   Here the PFR is about 5-15, so they limp and call.
2. **Regs are looser.** The most common card is about 26-29 / 14-20 (P03, P05, P09, P10). The model's reg is 22/17.
3. **Loose-aggressive players exist.** 45/21 and 46/26 fit the maniac line (50/30), a bit tighter.
4. **Nits are rare.** Only 18/13 (and 13/11 on 46 hands, too few to count).
5. **Stacks run deep.** Seen stacks: 88 to 750 BB, median about 200 BB. The solves assume 100 BB.
6. **These were 6-seat tables** (five opponents plus Levi), not 8. CLUBWPT A1 says 8-max is the standard.

Gauge bands are frozen and do not move on this batch. The persona references in POOL.md are knobs and can be re-tuned once there are about 40+ players.
