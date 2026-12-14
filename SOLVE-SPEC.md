# Solve spec: ClubWPT Gold first (DRAFT, not frozen)

Every overnight solve is baked from this recipe. A file whose stamp doesn't match the frozen spec hash is never shipped.
Layers solve top-down; changing a layer invalidates every layer below it (see "Order").
Audit that led here: `research/solve-audit-2026-12-09.md`. Pool facts: `research/micro-pool-2026-12-09.md`.

## Status
DRAFT. Freezes when every **OPEN** line below has Levi's answer or a sourced default. Freeze = commit, then record `sha256(SOLVE-SPEC.md)` in `solves/SPEC.sha256`.

## 1. Game (ClubWPT Gold cash NLHE)
| Field | Value | Note |
|---|---|---|
| Seats | 8 (UTG UTG1 MP HJ CO BTN SB BB) | CLUBWPT.md A1 |
| Stakes | 0.05/0.10 (overseer, 2026-12-09) | decides the rake cap below |
| Rake | 5% of pots that see a flop | CLUBWPT.md A3 (one source says 4%) |
| Rake cap | **6 BB** (5+ players, 0.02/0.05 through 0.10/0.20; research confirmed 2026-12-09) | the current files used 8 BB (unproven) |
| Stacks | 100 BB effective | A7; deeper/shorter stacks are a later layer |
| No flop, no drop | yes | preflop folds are unraked |

## 2. Preflop tree
| Field | Current files | Proposed v1 | Why |
|---|---|---|---|
| Open size | 2.5 BB (SB 3) | same | standard |
| Iso vs limpers | +1 BB per limper | **3 BB + 1 per limper IP, +1 more OOP** | pool limps 12-25%; CLUBWPT D5 |
| Open-limp branches | SB only (Balanced 8-max); 1 limper in the pool file | **every seat, up to 2 limpers** | a third of spots are "approx" today (audit check 7) |
| 3-bet | 3x IP, 4.4x SB, 5x BB, +1x per caller | same | |
| 4-bet | 2.5x | same | |
| 5-bet | all-in | same | |
| Cold callers per raise level | 1 | **2** | loose multiway pools |
| Postflop inside preflop | flat realization guess | flat guess for v1, measured table later | calibration needs a redesign (TODO) |

## 3. Postflop trees (flop library)
**v2 library (rake-night, 2026-12-14; v1 was solve9, 2026-12-09, unraked): exactly the live phone tree**, so a library answer and the live turn/river re-solves play the same game.
Source of truth: `js/postflop-coach.js` request(), flop branch: `{ bet: [0.66], raise: [3], allin: true, maxBets: 3, allinThreshold: 0.67 }`
(the overseer's brief said flop bet 33%/75%; the code says 66%, and the code is what the phone solves, so v1 follows the code).
Depth-limited flop as live (flop + turn betting, turn closes to showdown equity over every river; no river betting).
Ranges: the shipped Balanced `data/preflop-8.bin.gz` along the line, built as `js/ranges.js` preflopRanges does, weights < 0.02 dropped (as live).
Lines (v2): the 30 v1 lines plus the most frequent other heads-up lines from `tools/solve9/line-freq-v2.json` (current ClubWPT bots, limp-aware pool tree, 80,000 hands, seed 7), 60 in all, 26 of them after a pool open-limp (`l` in the act string). Limp-line ranges: the "vs this table" pool preflop file `data/preflop-8-pool.bin.gz` on `buildPoolTree(8)` along the line, the limp itself at the bots' mixed limp rate (`tools/pool-lock.js`), weights < 0.02 dropped. The postflop solve on those ranges is still Balanced (equilibrium between the two ranges). Order: weighted random over (line, flop), weight = line share x raw flops, so any prefix is representative.
**Rake modelled: 5% cap 6 BB** (v2, 2026-12-14). The postflop solver takes `rake: { pct: 0.05, capBB: 6, chipBB: 0.1 }`: the winner of every terminal pays floor(min(5% of the pot, 6 BB)) to whole chips (0.1 BB at 0.05/0.10), the uncalled part of a bet is not raked, ties split the rake. The live phone solve passes the same object at the ClubWPT table (cap follows the stake setting; 6 BB at the default stake); 6-max stays unraked. The game is no longer zero-sum: quality is NashConv (sum of both best-response gains); the bar below is on NashConv / 2 (the mean gain, the same scale as the old exploitability).
Bar: accept a file only with exploitability (NashConv / 2, exact best responses in that depth-limited game) at or under 1.0% of the flop pot; runs stop early at 0.3%.

Later layers (not v1) follow the rule "wide for what opponents do, narrow for what Levi is coached to do":
| Street | Hero sizes (coached) | Opponent sizes (covered) | Raises |
|---|---|---|---|
| Flop | 33%, 75% | 25%, 33%, 50%, 75%, 125% | one raise size (3x), all-in |
| Turn | 50%, 100% | 33%, 66%, 100%, 150% | 3x, all-in |
| River | 50%, 100%, all-in | 33%, 66%, 100%, 150%, all-in | 3x, all-in |

## 4. Stamp (every output file)
`<file>.stamp.json`: spec sha256, solver git commit (solves run only from a clean worktree at that commit), input file sha256s (eq169.bin, base file, pool personas hash), seed, minutes, iterations, quality numbers (exploitability or NashConv where measurable, visits share), host.

## 5. Accept check (before any file can ship)
1. Stamp matches the frozen spec and a commit on main.
2. Independent quality number under the bar (bar set in the pilot).
3. Sanity: AA never folds preflop; nut hands never fold rivers; rows sum to 1.
4. Published-chart comparison for reference spots (list to write; RFI by seat, BB defence vs BTN).
5. Balanced and pool files never share an output path.

## 6. Storage and rollback
Flop library v1: `data/club-flop-lib/<spec-hash-8>/<line>/<canonical flop>.json` (write-once, stamp inside each file) and `data/club-flop-lib/manifest.json` (accepted files only, written by `tools/solve9/accept.js`).
`solves/<layer>/<spec-hash-8>/…` write-once. `solves/manifest.json` names the version the app loads. Rollback = repoint the manifest.

## 7. Order
1. Spec frozen → 2. Balanced 8-max preflop (limp-aware) → 3. pool preflop on top of it → 4. flop library pilot (one line) → 5. library lines by frequency at ClubWPT → 6. turn/river live re-solve from the library.
