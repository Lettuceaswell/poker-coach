# merge-seeds proof (VAL-MERGE-001, decision R7-D2)

Run 2026-12-03 00:09-00:23 CST. All outputs in /tmp/r7-merge (never data/). Seeds ran on cores 2 and 3 only.

## Commands
```
mkdir -p /tmp/r7-merge; sha256sum data/preflop-6* > /tmp/r7-merge/sha-before.txt
SOLVE_OUT=/tmp/r7-merge SOLVE_TAG=-sA taskset -c 2 node tools/solve.js 6 8 101   # 2.94M iterations
SOLVE_OUT=/tmp/r7-merge SOLVE_TAG=-sB taskset -c 3 node tools/solve.js 6 8 102   # 3.12M iterations
node tools/merge-seeds.js --players 6 --out /tmp/r7-merge/m-AB /tmp/r7-merge/preflop-6-sA /tmp/r7-merge/preflop-6-sB
node tools/merge-seeds.js --players 6 --out /tmp/r7-merge/m-AA /tmp/r7-merge/preflop-6-sA /tmp/r7-merge/preflop-6-sA
cmp /tmp/r7-merge/m-AA.bin /tmp/r7-merge/preflop-6-sA.bin
node tools/merge-seeds-deviation.js --players 6 data/preflop-6.bin A=.../preflop-6-sA B=.../preflop-6-sB merged=.../m-AB
sha256sum data/preflop-6* | cmp - /tmp/r7-merge/sha-before.txt   # (compared as files)
```

## Output
```
$ node tools/merge-seeds.js --players 6 --out /tmp/r7-merge/m-AB /tmp/r7-merge/preflop-6-sA /tmp/r7-merge/preflop-6-sB
merged 2 seeds, 6 players: 19138 nodes, 3234153 entries
thin nodes (vis < 64): 8741 of 8800 non-terminal
sha256 /tmp/r7-merge/m-AB.bin 54d5eeb202f4af368af9ad3b8134c5f88dcd91f1221b0e656cbe690c546e36c9
sha256 /tmp/r7-merge/m-AB.vis 677d15f61073d4c6c39573b3f0e91a2b1d474264a9cc250d748f90dfb16c9e64
$ node tools/merge-seeds.js --players 6 --out /tmp/r7-merge/m-AA <sA> <sA>
merged 2 seeds, 6 players: 19138 nodes, 3234153 entries
thin nodes (vis < 64): 8743 of 8800 non-terminal
sha256 /tmp/r7-merge/m-AA.bin 267c03b459c0b1d4b02d3a74759ac308436de9d774844d28bdf2f83f8005c0ef
sha256 /tmp/r7-merge/m-AA.vis 15d64be4cc9be9c6fb876405a26a765c742c5900e5c7d74b5be186ea0b863f4c
IDENTITY: m-AA.bin byte-identical to sA.bin
```

## Identity
merge(sA, sA).bin sha256 267c03b4... == sA.bin sha256 (cmp exit 0, byte-identical).
Merged vis of (A,A) is vis+4 (doubled visits), so its thin count (8743) differs slightly from A alone by design.

## Deviation vs shipped data/preflop-6.bin (RFI% per position, BB defence% vs BTN open, read from rows with the tree)
| file | RFI UTG | RFI HJ | RFI CO | RFI BTN | RFI SB | BB defend vs BTN | mean abs dev |
|---|---|---|---|---|---|---|---|
| reference | 15.0 | 19.3 | 26.6 | 46.3 | 6.1 | 62.3 | - |
| A | 15.3 | 19.8 | 27.4 | 47.8 | 8.7 | 63.4 | 1.110 |
| B | 15.2 | 19.5 | 27.0 | 47.4 | 8.5 | 63.1 | 0.851 |
| merged | 15.2 | 19.6 | 27.2 | 47.6 | 8.6 | 63.2 | 0.974 |

Merged 0.974 <= mean of the two seeds (1.110 + 0.851)/2 = 0.9805. Pass, narrowly: with only 2 seeds of equal length, the merge sits between them, so it is expected to be near the mean, not far under it. SB RFI is the largest gap for both seeds (about +2.5 pt): the 8-minute seeds are not converged on SB limp/raise, not a merge effect.

## sha256 of data/preflop-6*
Identical before and after (cmp of sha-before.txt vs sha-after.txt exit 0).

## Notes
- Thin nodes (vis < 64) are 8741 of 8800 non-terminal nodes for 8-minute seeds, as expected: short seeds are almost all estimates. The final 270-minute 8/7-max seeds will have far fewer.
- .vis is log2*4 quantized, so per-node weights carry up to ~19% error; the merge cannot recover finer ratios.
- Rows are averaged as probabilities (byte/255) and re-quantized with round(p*255), ties to even. Plain Math.round biased merged rows upward on exact .5 ties (first run: merged dev 0.994, which failed the bound); ties-to-even fixed it and keeps identity byte-exact. Rows sum to 255 +- k/2, as in solve.js output.
- N=7/8: js/preflop-tree.js POSITIONS has no 7/8 in this tree yet; the tool exits 2 with a message until it does (buildTree is used unchanged). Not exercised on 7/8 here.
