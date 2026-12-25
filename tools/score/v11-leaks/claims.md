# Gauge v11-leaks: a fuller leak list (frozen 2026-12-15, before any build)

ROADMAP phase A (Truth). The number it moves: how much of his graded postflop money is filed under a leak he can be told about.
Why: `research/leak-library-2026-12-15.md` section 1. Baseline, `node tools/score/v11-leaks/coverage-baseline.mjs 20000`
(seeds 7700000+, a bot in hero's seat, true bot types as the read): one type (flop/turn facing a bet) holds 51.6% of postflop
decisions and 49.7% by pot; "other spots" holds 15.2% and 19.6% by pot and can never be the top leak.

Levi delegated the feature verdicts (/your-call, 2026-12-15). Approved scope: (1) split the big type, (2) name the "other" spots
and let them rank, (3) sizing as its own leak, (4) whole-game shape numbers. Not in scope: the why layer, diagnostic questions,
river raises (trust gate), new drill spots.

## The design the claims assume (decided; build this)
- **Existing leak ids, their counts, closes, drill tags, stage numbers and exams do not change.** No id is renamed or re-filed
  except decisions leaving "other spots" for a new id.
- **Habits** (a layer under the ids). `club-post-leaks.js` exports `habitOf(rec)` -> a habit key or null, read from the situation
  only (never from the answer or his pick), and `HABIT_WORDS`. For the flop/turn facing-a-bet pair the habit names what he holds
  and what he faces: at least a draw (no pair), a weak or medium pair, top pair or better against a big bet (half pot or more),
  nothing at all, a very strong hand, and (from new fields, going forward only) facing a raise after he bet, and players still
  to act behind him. Other ids may get street habits where a sentence differs. The store tallies n / mistakes / BB lost per habit.
  The leak sentence he reads names the habit when one habit holds most of that leak's lost BB.
- **New record ids carved out of "other spots"** with the full machinery (chances, before -> now, close, reopen, one-button gate):
  `club-post-big-hand-check` (a very strong hand, no bet to face: bet or check) and `club-post-river-call` (a river bet into a pair
  or better that is short of very strong, not already claimed by the passive-bettor or maniac types). They rank for top leak.
  They have no drill spots yet, so the drill target falls through to a drill-backed leak as over-fold did before 2026-12-14.
- **Sizing habit and shape numbers** live in a new pure module `js/shape.js`, computed from stored ClubWPT hands (never from
  drills, never from assisted or auto decisions), shown as one block on the ClubWPT leaks screen.

## Claims (all must pass; written before measurement)
Lane 1 (types):
- **L1 coverage.** On the baseline's 20,000 seeded hands, bucket = `habitOf(rec) || id`: no bucket holds more than 30% of
  decisions by pot (was 49.7%), and decisions with neither a named id nor a habit hold at most 12% by pot (was 19.6%).
  The known remainder is very strong hands facing a river bet (raise answers are withheld by the trust gate).
- **L2 naming.** Five planted players on real engine hands with the real answer engine (>= 300 graded postflop decisions each,
  3 seeds each), each playing the answer except for one fault: (a) calls every flop/turn bet with a bare draw; (b) checks every
  very strong hand when not facing a bet; (c) calls every heads-up river bet with one pair; (d) calls every big turn bet with top
  pair; (e) folds every flop/turn bet. In at least 13 of 15 runs the top-ranked leak's sentence is the planted fault's
  (id + habit), and it names the habit, not only the parent type.
- **L3 clean player.** A player who always plays the answer has no open leak and no habit sentence; both new ids read 'fine'
  for him once they have their first window.
- **L4 one button.** Always-fold, always-call and always-bet players never close either new id (10,000-run rule as
  tools/heal/constant-policy-test.js, or that test extended).
- **L5 record safety.** A fixture: a rules-2 store plus its hands. After migration every existing id's n / m / loss / seq and
  every closed state is byte-identical except "other spots", and (other + the two new ids) n, m and loss sum to old other's.
  Chances whose hands are gone stay where they were. Back up / Restore round-trips the new fields. Migration runs once.
- **L6 stage and exams.** `js/exams.js` is untouched; `stage.js` FAMILIES and every "fixed N of 7" output are unchanged on the
  fixture (the new ids are shown as leaks but do not join the stage count until they have drill spots).
- **L7 words.** No sentence appears under two ids or two habits; every habit and new id has open, closed and spot wording
  inside the Why limits (15 words a sentence, no jargon list hits); a call is never called a bet (B-007 test extended).
Lane 2 (shape):
- **S1 numbers.** On a hand-built fixture of stored hands, shape.js returns exactly: aggression (bets + raises / calls, postflop),
  went to showdown %, won at showdown %, won when saw the flop %, pots won %, average pot won and lost in BB, and BB/100 with
  and without showdown. Each carries its n and reads "too few hands" under a stated floor.
- **S2 sizing.** A planted player whose bet size tracks his hand class (big with very strong, small with pairs) is flagged in
  >= 9 of 10 seeds at 200 of his own bets; a player choosing sizes at random is flagged in <= 1 of 10; under 40 bets nothing shows.
- **S3 small pots.** A planted player who wins 60% of pots but loses money is flagged "wins small pots, loses the big ones";
  a winning player with the same pots-won % is not.
- **S4 legible.** The block's phone screenshots (390x844) pass tools/text-shots.js rules; every number has a unit and a plain
  meaning; flags are sentences about what he does. No healthy-range target is shown as a grade (sources disagree: research
  section 4); ranges appear only as "most winning players: X to Y".
Both:
- **B1** every LOG.md test covering a touched file passes, plus tools/heal/*; `node tools/table-shots.js` 0 breaks if any table
  or sizing UI moved (it should not).
- **B2** nothing Balanced mixes with vs-this-table; assisted, auto and withheld decisions never count.

## Rulings after measurement (appended 2026-12-16; the claims above are unchanged)
- **L2 fails as written: 12 of 15 (needs 13).** Players a, b, c and e are named 3 of 3 each. Player d (calls every big turn bet
  with top pair) is 0 of 3 because the answer engine says that call is mostly right at this table (0-2 mistakes in 8-19 chances
  a run), so d is not a fault here: the overseer mis-specified it. Ruling: shipped on 12 of 12 real faults; the claim stays
  failed on the record. If the pool model's turn bets change (bots read the bettor), re-run d.
- **2026-12-25: 10 of 15 since v131, and naming is not broken.** Player d is still no fault (the call was too light 0 or 1 times a run). Player c dropped
  from 3 of 3 to 1 with the v131 opponent re-fit: calling heads-up rivers with one pair is a mistake 39% of the time now (47 of 120),
  54% before (65 of 120), and 300 decisions hold only 4 to 7 such spots. With 40 of them a run (`onlyNew`, seeds 1 to 3) head names
  the river-call leak 3 of 3, the same as v107 and v130. In the seed 2 miss the leak named (he just calls a maniac) is the same calls, seen
  from the other side. Read c with `playRun({ player: 'c', onlyNew: true, minNew: 40, minGraded: 0, maxHands: 40000 })`, 4 minutes a run.
- **L1 no-id share is 11.9% against a 12% limit**: what is left is very strong hands facing a river bet (raise answers withheld).
- Screens show the drill target falling through to a drill-backed leak when the top leak is one of the two new ids (no drill
  spots yet): next step, harvest drill spots for both.
