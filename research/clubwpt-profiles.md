# ClubWPT Gold: real player profiles

The first real numbers for this pool (CLUBWPT.md A2 said none were published). Levi screenshots the in-game profile card
(hands, VPIP, PFR) at his own tables. Data: `clubwpt-profiles.csv`. Players are numbered, not named, because this repo is public.
Stacks are the seat's stack in BB when the screenshot was taken (blank = not on screen).

## How to average
A player shows up at your table in proportion to how much they play, so each profile is already a draw weighted by playing time.
Use the plain mean over players. Weighting again by total hands would double-count the grinders (P09 alone has 287k hands).

## Running totals (2026-12-11, 51 players)
| | mean VPIP | mean PFR | median VPIP | VPIP spread | VPIP/PFR correlation |
|---|---|---|---|---|---|
| all 51 | 36.3 | 15.0 | 33 | 15.1 | 0.24 |
| 45 with 1000+ hands | 37.0 | 15.0 | 33 | 15.4 | 0.21 |

Shape of the 45 with 1000+ hands (VPIP bucket: players): 20 or less: 4, 21-30: 14, 31-40: 13, 41+ with PFR 10 or less: 4, 41+ raising: 10.
The middle (31-40) filled in as the sample grew, so the table is less two-humped than at 33 players.

Batch 2026-12-11 late (table G, 16 new, all 5/10): P52-P67. 67 players: mean 36.1/14.9; buckets (shrunk) nit 7.5, 21-30 20.9, 31-40 46.3, 41+ passive 7.5, 41+ raiser 17.9. The middle bucket is now 7.1 pts above gauge v9-pool's frozen 39.2 (over its 6-pt drift trigger), but the retuned bots (branch real-pool-retune: 7.8/23.6/42.2/9.4/17.0) sit within 5 of the 67-card numbers in every bucket, so no retune. 5/10 (34 players) 36.9/16.0 vs unknown stake (33) 35.3/13.7.

Batch 2 (table G, 5 new, assumed 5/10 from the same session): P68-P72. 72 players: 36.1/14.9; buckets nit 6.9, 21-30 20.8, 31-40 45.8, 41+ passive 6.9, 41+ raiser 19.4. Retuned bots still within 5 of every bucket. 5/10 (39): 36.8/15.9.

Stake: P34-P51 are 5/10 (tables E and F, 18 players); P01-P33 are `?`.
Repeats updated by name (newest card wins): P28 (2580 -> 2735 hands), P33 (56601 -> 56634 hands).
Table D and F rows are cropped cards: stacks and seat count unknown.

What the cards show that the model gets wrong:
1. **Big fish are passive.** 67/5, 58/5, 54/15, 39/1: loose players hardly raise. The model's big fish is 55/19 (pokermda).
   Here the PFR is about 5-15, so they limp and call.
2. **Regs are looser.** The most common card is about 26-29 / 14-20 (P03, P05, P09, P10). The model's reg is 22/17.
3. **Loose-aggressive players exist.** 45/21 and 46/26 fit the maniac line (50/30), a bit tighter.
4. **Passive nits exist.** 11/3 (62k hands) and 11/9 (15k), plus 18/13. That's about 1 seat in 6, and the model has no nit at all.
   Its tightest type is the 22/17 reg. A nit who limps or calls is holding a strong hand, and one who raises has a monster.
5. **Stacks run 200 BB.** Seen: 88 to 750 BB, median about 200. That is the max buy-in here, so it's normal, not deep. The solves still assume 100 BB.
6. ~~6-seat tables~~ Wrong: Levi plays 8-max and sits when 7 are seated; cropped cards hid seats (levi-reads-2026-12-11.md).

Gauge bands are frozen and do not move on this batch. The persona references in POOL.md are knobs and can be re-tuned once there are about 40+ players.

## Intake rules (Levi's plan, 2026-12-11; goal 200 different players)
- Levi sends profile screenshots; Claude does everything else.
- One row per player. Names live only in `research/private/names.csv` (gitignored, this PC); the public CSV holds ids.
- Repeat player: overwrite that row with the newer card (the one with more total hands), keep the id. Never add a second row.
- Each row gets the date seen and a table letter. Ask Levi only if a table is not 6 seats or the stake changes.
- Milestones: 40 = first bot retune, 100 = solid, 200 = done. Recompute totals and update this file on every batch.

## Stakes (Levi, 2026-12-11)
He plays 0.01/0.02 and 0.05/0.10. Target pool = **0.05/0.10**; future profiles should mostly come from there.
The CSV has a `stake` column (`1/2` or `5/10`, `?` = not recorded). All rows through P33 are `?` until Levi says which batches were which.
Once there are enough rows per stake (about 40 each), compare them. If 5/10 differs from 1/2 the bots are tuned on 5/10 only; if not, pool them.
