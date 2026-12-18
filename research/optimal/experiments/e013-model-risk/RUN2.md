# E013 run 2 (2026-12-17): the same 38 models, with the spot's reads kept and 5 seeds per price

**Why a second run.** Run 1 priced every model as an alternative pool, and `poolbr.js` turned the seat reads ("this player is
a maniac") on only for the `clubwpt` pool. All 114 Ladder spots carry reads, so run 1's "base" was not the app's model: its
pick differed from the baked pick on 15 of 114 spots, which is where the 12 "not firm" spots came from. Run 1 also priced on
one seed, as the Ladder build did, and a flop answer moves with the seed. Run 2 keeps the reads (`ALT_POOLS[pool].reads`)
and prices every model on 5 seeds at 600 samples (`tools/multiseed-price.js`), the same as the re-priced Ladder.
Run 1 is kept as `results-noreads.jsonl` / `summary-noreads.json`.

| | Run 1 (no reads, 1 seed) | Run 2 (reads, 5 seeds) |
|---|---|---|
| Base pick == baked pick | 99 of 114 | **114 of 114** |
| Sturdy under every one-at-a-time change | 64.9% | **62.3%** |
| Fragile spots | 40 | **43** (25 in both, 18 new, 15 no longer) |
| Mean loss under the 24 joint models | 0.48 BB of 8.4 | 0.49 BB of 8.8 (94% of the edge kept) |
| Top driver | stick x0.7 (28 flips) | stick x0.7 (**35** flips), then fold bar x1.3 (13) |

The conclusion holds and gets sharper: almost all model risk is one number, how lightly the pool calls. Calls and checks
("passive" picks) are the fragile kind (40% sturdy, 15% joint flip rate); folds are the sturdiest (78%).
