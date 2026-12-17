# Gauge v15-one: one app, one look (frozen 2026-12-17, before any build)

ROADMAP Phase F (Face), reopened by Levi on 2026-12-17 after v119: "a very dramatic shift from the homepage into the poker tables …
make every screen in the entire app cohesive with the home page … we don't need multiple looks anymore." Backtrack point: the
design system (DESIGN.md's Linear base, "Home alone is a game screen") and the table's original concept (the black minimal table and
its five Looks). Never edit a claim or a constant below: append a ruling at the bottom.

## Screens (the checker captures each at 390x844, returning ClubWPT player: `tools/score/v13-face/returning-store.json` with table = clubwpt)
home · all-tools · settings · table-preflop · table-postflop · table-end · session-spot · session-reveal · session-end · leaks ·
progress · ladder · hands · concepts · quiz. Home is the reference the others must match.

## Target rows
| id | claim | bar |
|---|---|---|
| O1 | **Same type:** on every screen, of the visible elements that hold their own text, the share whose computed font-family starts with Nunito or Lilita One. | ≥ **95%** on every screen |
| O2 | **No tool black:** on every screen, the share of screenshot pixels that are near-black (R, G and B all < 14). Home today: under 1%. | ≤ **8%** on every screen |
| O3 | **No Linear accent:** elements whose computed color, background-color or border-color is Linear lavender (rgb 94,106,210 or 130,143,255). | **0** on every screen |
| O4 | **Blind cohesion:** 3 independent reviewer agents each see Home and then every other screen (neutral file names). Per screen: "Does this screen belong to the same app as the first one? yes/no, one line why." | **2 of 3 yes on every screen** |
| B1 | **Every bet shows both numbers:** on the table frames, every chip of a bet or raise that has a size (engine `betPct`) shows a BB amount **and** a percentage; calls and blinds show the BB amount. | 0 chips missing either |
| F1 | **Every player has a face:** on the table frames, every seat that holds a player (and the hero's box) shows a face picture (`.seat-face` / `.hero-face`, an image that has loaded). | 0 seats without |
| K1 | **One look:** the Look and felt settings are gone, and no `css/look-*.css` file is loaded. | true |
| L1 | **Levi's score:** after one session on his phone, 1–10 for "this feels like one app". In LEDGER.md in his words. | ≥ 8 (reported, not a ship gate while he's away) |

## Guard rows (must not get worse)
- `node tools/table-shots.js` (the one look): 0 breaks at 8-max and 8-max "after"; 6-max no worse than the baseline below.
- `node tools/score/v13-face/check.js`: H1–H8 pass (S1/S2 fail on the baseline; not this gauge's work).
- `node tools/road-test.js` all ok; `node tools/keep-result-test.mjs` passes.
- Green still means only the coach's pick, +BB results and "right" grades (CLAUDE.md, B-031).
- Swipe-to-fold works; Min and All-in always offered (table rules).

## Baseline (v119, 2026-12-17, quiet machine, load 0.1)
- table-shots classic: 8p 0 breaks, 6p 15 (all T11: the 6-max solver status line under the size row), 8p-after 0.
- O1–O3, B1, F1, K1: measured by `node tools/score/v15-one/check.mjs` on v119, recorded in LEDGER.md.

## Done when
O1, O2, O3, B1, F1, K1 pass on every screen, O4 passes, and every guard holds. L1 is asked of Levi.
