# Gauge v14-pull: a Home he wants to open (frozen 2026-12-17, before the round 3 mockups)

ROADMAP Phase F, step 2 (Home), reopened by Levi on 2026-12-17: "This doesn't look like the home page of an app I want to use."
Why a new gauge: v13-face measured reading, not wanting. Persona Q5 ("want to tap", 1–10) stayed at 7 for every reader in v114
and v115 while P1 climbed from 6.4 to 7.4 (research/home-diagnosis-2026-12-17/PLAN.md §1.3). Levi's verdicts (PLAN.md §7, §8):
game look on Home, earned streak/quests/pips, rivals as one cast with the table, this gauge as the target. Never edit a claim or a
constant below: append a ruling at the bottom.

## Target rows (Home must earn these)
| id | claim | bar |
|---|---|---|
| L1 | **Levi's score:** he rates the build's Home 1–10 for "I want to open this", on his phone, after one look and one tap. Recorded in LEDGER.md in his words. | at least **8** |
| R1 | **Blind rank:** 3 independent reviewer agents each get 5 phone screenshots, shuffled with neutral names (A–E): our Home at 390x844 (returning player, `tools/score/v13-face/returning-store.json`) plus the 4 benchmark homes below. Prompt: "You can open one app right now. Rank all five from most to least wanted. One line why for each." Our median rank. | **2 or better** |
| C1 | **Something real changed:** the checker loads the returning store, takes Home, applies one scripted learning event (a new rated spot answered right), reloads Home, and counts top-level Home elements whose text or state changed. | at least **2** |
| C2 | **Only real changes:** the same reload with **no** event in between (time moved 3 h) changes nothing on Home except clocks a store backs. Every element that changes carries `[data-since=<kind>]`, and kind is one of the store events listed in KINDS. | 0 unbacked changes |
| K1 | **Rivals are not random:** 3 independent reviewers, shown only Home: "Who is the next rival, and why does passing them matter?" Right = names them as a type of player he meets at his table and says passing means his choices now beat that type's. | 2 of 3 right |
| M1 | **Measured return:** opens per day and median gap between opens from `pc-opens-v1` (js/opens.js) on Levi's phone over 14 days, compared with the 14-day baseline on v115 (logger shipped 2026-12-17 in v116). | above baseline (reported, not a ship gate until the baseline exists) |

## Guard rows (must not get worse)
- v13-face H1, H2, H4, H5, H6, H8 pass (run `node tools/score/v13-face/check.js`).
- H7 at most 350 characters: the richness comes from pictures, not words.
- P1 (v13 persona, median of 3) at least **7**.
- Ethics (CLAUDE.md dopamine rule, PLAN.md §6): no clock that is not the day boundary or a store-backed review; no energy gate; no loss-framed copy (checker word list: `lose your`, `don't break`, `streak will`, `before it's gone`, `last chance`); no paid or gambled multiplier.

## Benchmark homes (frozen; third-party art, kept outside the repo in `~/.cache/pc-v14-bench/`)
Cropped from public screenshots (sources: research/home-diagnosis-2026-12-17/PLAN.md §2):
| file | source | sha256 |
|---|---|---|
| duolingo.png | siliconrepublic.com, 2022 path home | b03b36e49cd8b00c6b7c6892003610e3c09ed0cdafc9ee070adeceff834ca7e9 |
| royalmatch.png | i.pinimg.com, castle home | afd9658d6abe07eff6bfd8f1d85d51d0314b8b7a30f2dba0b329a559f71d25b5 |
| chesscom.png | images.chesscomfiles.com forum post, home card | 70980717df1036ae0871e569c015f45b4ce7a72d4575d8502d0d26b60fd119c0 |
| clashroyale.png | royaleapi.com 2025 Q2 post, home | a77b3d3da855316b9d002a263704e326aa2c2b78fd43f25898042c4fdbafe1a6 |

KINDS (frozen; C2): `pip` (a day pip lit by a first-sight spot right), `quest` (a learning quest done), `streak` (a solving day
counted), `rival` (a rival passed, or a rival's stone moved by a measured rating), `solve` (an overnight solve for his leak
landed), `due` (reviews due today by the existing schedule), `rating` (the Table Rating moved).

## Done when
L1 ≥ 8 and R1 ≤ 2 and C1, C2, K1 pass and every guard holds. M1 is reported in the ledger from day 14 on.
