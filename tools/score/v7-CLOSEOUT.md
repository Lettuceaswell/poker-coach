# Run 7 closeout

## For Levi

**What's new**
- A ClubWPT 8-handed table (loose, recreational, 5% rake), with 7-seat and 8-seat tables.
- Each spot can show two answers side by side: **Balanced** (the solver's equilibrium) and **vs this table** (a best response to a model of the ClubWPT pool). They are labelled and graded separately.
- Opening spots where the table answer was unsafe (the long pool solve limped AA/KK/QQ/AKs first in) now show only the Balanced answer.
- Postflop shows the Balanced answer in a labelled fallback block. The postflop table answer was not built.
- Exploit lessons priced in BB, a calibration (Brier) read-out, a Progress row, warm-up, and a top-leak share on Today/Drills.

**Is it live on your phone?** Yes, since 07:05 on 2026-12-03 (version 37), pushed by the overseeing session after the review below.

**How to switch:** Settings > Table > ClubWPT 8-max.

**Try first:** play one orbit at the ClubWPT table and compare the two answers on each spot. Note where they differ and why.

**The three biggest lessons** (simulated against the pool model, not your real table; none is proven yet):
1. Fold medium hands to a big river bet from a passive player: +1663 BB/100 spots (±344), 305 spots.
2. Don't bluff calling stations: +607 BB/100 (±104), 236 spots.
3. Re-raise TT+/AK against loose openers: +428 BB/100 (±415), 1144 spots. Range includes zero.

These come from assumed opponents, not measured ones. Other lessons have far wider ranges (iso-raise -41.7 ±172.6, multiway c-bet +118 ±138).

**Is vs-this-table better than Balanced?** Not proven yet: +22.6 BB/100, 95% range -6.5 to +51.6 (24k hands). Against regulars it holds up: +4.5.

## Technical record

Start (main dd84551, v7 gauge, 3 runs, `tools/score/v7/runs/base-*.json`): 7/100 each (table 7, everything else 0), no vetoes.
Finish (ship1-r7, `ship-v7.json` bd2e5bc and `ship-final-v7.json` 44cae96): 52/100 (table 17.5, pool 13.5, exploit 8, learning 3, clarity 10, coverage 0), no v7 vetoes. v2/v4/v6 numbers: see /tmp/run7-ship1 `tools/score/v7/ship-status.md` if it was written; not verified here.

Known failures (ClubWPT-only, shipped disclosed under R7-D16):
- TABLE-004/005: main-thread long tasks up to 97 ms at 7/8 seats (18 tasks); status line crowds POT at 430x932; overlap flagged at 390x844.
- TABLE-010: 7-seat label text (fixed in R7-fix: "not solved for 7 players").
- ANS-001: pool spot table contradicts 3 of 5 pre-stated directions (incl. iso vs limpers); R7-D14 withholds it at non-SB first-in.
- ANS-005: +22.6 BB/100, CI -6.5 to +51.6: not proven.
- ANS-002: hand review list not covered at ClubWPT. **ANS-004 (postflop lock) is INCOMPLETE: not built.**
- Process: usage-limit gap 02:20–03:50 gave one ship instead of two; ship lane ran outside the runtime batch.

Ranked asks:
1. Rebuild the pool solve longer on the final base, then re-run exploit.
2. Postflop node-lock answer (ANS-004).
3. 7/8-seat long tasks and status line crowding.
4. Price the lessons with more hands.
5. ClubWPT hand review list.

## Push record
NOT pushed. Ship lane status (/tmp/run7-ship1, branch ship1-r7, S = 44cae96, docs commit d372797) says not every veto is clear:
- v2 total capped to 40 by a failing test in its first child run (twice); which test is unidentified (a stray server held port 8765). v2 REACH 15/15 and the other v2 categories look fine, but the veto is unresolved.
- The thin-spot label check in the load test is skipped (no thin spot found in 40 seeds).
- Other numbers: v4 61.95 vs 60.66, v6 33.5 vs 33.5, v7 52 vs 7, no v7 vetoes; the table timing check passes alone, fails under load on main too.
Per the push rule, nothing went to origin/main. CACHE v37 is only on ship1-r7. To ship: find the failing v2 child test, re-run on a quiet port, then push S.

## Push record, overseeing session (2026-12-03 ~07:05)
Pushed 503bce1 to main (CACHE v37): validated candidate d372797 plus one fix commit (8-seat right-hand stacks no longer cut at the screen edge; lesson intro without a file name).
- The v2 cap was environmental: a full v2 run on the candidate on a quiet machine reads 77.69, no vetoes, REACH 15/15.
- Learning reads 11.11 on the candidate in both runs, against 12.22 and 13.33 on main. That gap is inside the 2.24 band: the dopamine-audit and desirable-difficulty subs flip on main too.
- The run7 table, lessons and default tests exit 0 on 503bce1. The v7 tour was retaken: stacks are visible at 8 seats.
- Answer review:
  - The table answer shows only at SB first-in and when facing a raise.
  - There it matches the stated direction (3-bet vs fish) or is a plausible exploit (from the SB, raise rather than complete vs loose BBs).
  - The contradicting rows (iso vs limpers, BTN open) are not shown. Limped pots and first-in UTG-BTN fall back to Balanced.
