# Gauge v21-regrade: old marks from the one-draw answer are re-checked, and his leaks follow

Frozen 2026-12-23, before any code. ROADMAP phase A (Truth). Baseline (v19-realhands): 18 of his 42 stored flop/turn mistakes are NOT
PROVEN against the deep answer and still count in his leaks. Input stays outside the repo (his hands, public repo): only counts are written here.

The phone rebuilds each old decision from the hand record (js/rebuild-spot.js, v19 R1-R2), asks the pooled answer in the background and
writes the new grade back. Judged by `test.mjs` on a copy of the real record, truth = the v19 audit (`rows.json`).

- G1 no-op: rebooking with nothing changed leaves every id's n, m, loss, acts and sequence as they were (BB to 0.05).
- G2 books balance: after the run, each id's part from hands that already left the store is unchanged, total chances before = after + withheld,
  and the ledger's stored-hand mistakes equal the marks on the hands.
- G3 wrong marks: of the 18 NOT PROVEN mistakes at most 4 are still marked Mistake; of the 18 HOLDS mistakes at most 2 are lost.
- G4 one story: on every re-graded decision the grade word, the tier and the BB in the stored sentence agree.
- G5 polite: it never starts a job while he is in a hand, resumes after a reload, checks each decision once, and a decision that
  cannot be rebuilt keeps its old mark and is not retried forever.
- G6 he is told once, in plain words, only if a mark changed. A second visit says nothing.

## Addendum 2026-12-23: a better truth for G3 (rule written before it was run)
The v19 truth is 5 draws; the re-check's deep look is 10, so on near-bar marks the judge is noisier than the judged (two seeds gave
4/3 and 5/2 against bars 4/2). `truth.mjs` re-judges the same HOLDS and NOT PROVEN marks with 24 fresh draws and the same rule (loss above the
Fine bar, 95% intervals apart). G3's bars stay as they are; both truths are reported, and the 24-draw one decides.

## Result 2026-12-23
G1, G2, G4, G5, G6 pass. As shipped (one deep look), five runs (seeds 0, 555, 90210, 4242, 0 again; the engine is time-budgeted):
G3 wrong marks still up 3 / 3 / 1 / 1 / 3 of 15 (bar 4): pass. G3 solid marks lost 5 / 3 / 1 / 4 / 5 of 21 (bar 2): **missed**.
A two-of-three vote on the first three seeds gave 4 / 3 / 2 for more than twice the compute, so it was cut. One loss is the trust gate withholding the pick.
