---
version: 2
name: Navy jewel (one look)
description: "A mobile game's look for a poker coach: a navy canvas, chunky raised navy tiles with a dark bottom edge, one gold button per screen, cartoon faces for every player, a blue felt table on a dark rail, Lilita One for numbers and names, Nunito for text. Borrowed in style (never logos or art) from Duolingo's chunky buttons, Clash Royale's jewel colours and arenas, and Chess.com's bot cards."
---

# DESIGN.md: the navy jewel, the whole app (v120, 2026-12-17)

**Why this replaced the old file.** Until v119 this file was an extraction of Linear's marketing site, and the app wore it on
every screen except Home ("Home alone is a game screen; the tool screens stay Linear", v117), plus five opt-in table Looks.
Levi, 2026-12-17: the jump from the game Home to the black tool table was "a very dramatic shift", and "we don't need multiple
looks anymore". The backtrack point was this file: the base system itself. Linear and the Looks are gone; Home's system is the
app. The measure is gauge v15-one (`tools/score/v15-one/claims.md`): one type, no tool black, no Linear accent, every bet shows BB
and %, every player has a face, one look, and blind reviewers say each screen belongs to the same app as Home.

## 1. Tokens (`css/style.css` `:root`)
| token | value | use |
|---|---|---|
| `--bg` / `--bg2` | `#0e1626` / `#1b2b4a` | the canvas: a vertical gradient from `--bg2` at the top to `--bg` by 62% |
| `--surf` | `#16233f` | sheets and panels |
| tile | `#1a2a4a` | every content tile (leak card, rung, miss row, concept row) |
| `--raise` / `--raise2` | `#22345a` / `#2b4170` | buttons, chips, segment tracks |
| `--edge` | `#0a1120` | the chunky bottom edge under anything raised (3-5 px, no blur) |
| `--line` | `#2e4170` | only where a ring is the meaning (a ghost button, a mucked hand) |
| `--text` / `--dim` | `#f4f6fb` / `#a9b5cf` | text; secondary text is blue-grey, never neutral grey |
| `--gold` → `--gold2`, edge `--golde`, ink `--goldi` | `#ffd75e` → `#f2b21f`, `#b38a1c`, `#241a00` | the one next-step button; rewards |
| `--go` | `#3ee6a0` | **only** the coach's pick, +BB and "right" (CLAUDE.md, B-031) |
| `--felt`, `--felt2`, `--rail` | `#1d56a8`, `#123a78`, `#0b1730` | the table |
| type colours | maniac `#c7334a`, station `#0f7f78`, casual `#f59e0b`, nit `#56637f`, regular `#6d3fe0` | rival rings and badges; never the grade green |

No pure black anywhere (gauge O2: at most 8% near-black pixels on any screen). No Linear lavender (O3).

## 2. Type
- **Nunito** (variable, self-hosted) for all text, weight **700** by default; 800–900 for labels and small caps rows. Nothing
  under 600 (Nunito reads thin on navy).
- **Lilita One** (`--disp`) for numbers that matter (rating, pot, stack, bet amounts, card ranks), names, screen titles and
  button labels. Lilita has one weight: never ask it for bold.
- Section heads (`.sec-h`): Lilita, uppercase, letter-spacing .02em, `--dim`.

## 3. Components
- **Buttons (`.btn`)**: radius 18, Lilita 21 px, navy gradient `#2b4170 → #22345a`, inset top highlight, 5 px `--edge` bottom;
  pressed = down 3 px, edge 2 px. **`.btn.primary` is gold** with a `--golde` edge and dark `--goldi` text: one per screen, the
  next step. `.btn.ghost` is a ring, for quiet choices. `.btn.rec` (the coach's pick) adds a 3 px green ring and glow.
- **Chips and segments**: pills on `--raise` with a 2-3 px edge; the chosen one is white with navy ink (never gold).
- **Tiles**: `#1a2a4a`, radius as before, a 4 px `--edge` and a faint inset top highlight, **no hairline border**.
- **Sheets and panels**: the canvas gradient, opaque (no frosted blur); titles in Lilita 22.
- **Faces**: round, a 3 px light ring (`#e9eefb`) and a 3-4 px dark drop edge. Rivals keep their type-coloured ring. A rival
  still ahead is his own face greyed with a lock, as a folded seat greys at the table (Levi, 2026-12-26); the next one is in
  colour with a gold ring.
- **Move bars** (`js/move-bar.js`, Levi 2026-12-26): the best move is the full green bar, every other move is shorter by the BB it
  gives up (20 BB empties it), the missing piece is outlined and holds the number. Red only on his own mistake. Every bar that
  compares moves uses this one; never a bar where fuller is worse on the same screen.

## 4. The table
- **Felt**: a rounded oval (`48% / 26%` radius on phone) filled with a radial blue (`#2560bd` → `--felt` → `#0f2c62`), a thin
  inner gold line, a 9 px `--rail`, a 2 px gold rim and a 12 px dark drop. It runs from under the top seats to the pot line
  (`--felt-under`, measured each render). Desktop: the same felt on the old ellipse.
- **Table colour** (Levi, 2026-12-25): Settings offers Blue (default), Green, Red and Dark. It sets `--felt-hi`, `--felt`, `--felt-lo` from
  `body[data-cloth]` and nothing else: one cloth on the live, desktop and practice tables. New tables must use these three tokens.
- **Practice table** (`js/felt.js`): same suits, deck setting, cloth and bet labels as the live table. A tight table drops the word
  from a sized chip ("17 53%"). `node tools/felt-shots.mjs` checks all of it.
- **Seats**: the player's face (`js/faces.js`, one sprite `img/faces/table.webp`, drawn locally) in the old position circle;
  the position is a small Lilita tag on its lower edge (gold on the button). Folded = grey and dimmed. Acting = a gold ring.
  Card backs peek out from behind the face on the side toward the table. No usernames on the seat (2026-11-28 still holds);
  the face is the identity, the name is in the tap-to-open profile.
- **Card backs**: blue with a gold lattice and gold edge. **Empty board slots** are faint outlines on the felt, not backs.
- **Cards**: off-white, radius 12, a 3 px blue-grey bottom edge, ranks in Lilita.
- **Bet chips**: a dark navy chip with a gold ring; the amount in Lilita, and under it, for a bet or raise, its size as **% of
  the pot before the bet** (a raise: raise-by over the pot after calling; the solver standard, as GTO Wizard and the desktop
  solvers label sizes). Calls and blinds show the amount only. The number to call with is a different one ("To call you need
  20%") and stays in the coach line.
- **Hero box**: a raised navy tile with his own face (`img/faces/you.webp`); his turn = gold ring.
- The table layout rules (`tools/table-rules.js`) are unchanged: seats never on the board or each other, each chip in front of
  its own player, Min/All-in always offered, the raise sheet above the keyboard. `node tools/table-shots.js` checks them.

**The practice table** (`.fs`, js/felt.js, v171): the same felt for every drill, check-up and placement spot. Top bar, felt, street strip, question, buttons; nothing scrolls. After he answers, the coach's card takes the place of the strip and buttons and the felt stays put. A table shorter than 395px uses the compact form (`@container`). `tools/felt-shots.mjs` checks it: run it after any change here.

## 5. Motion and sound
- Reward moments as on Home (v117/v118): count-ups, the rival beat card, the road marker. Raised things press down 3 px.
- `prefers-reduced-motion`: everything stops.
- Sound (js/sfx.js) only on earned beats; it is silent on Levi's iPhone today (open, LOG v119 audit).

## 6. Do / Don't
- Do lead each screen with one thing; one gold button; tiles instead of hairline boxes; faces for people.
- Don't add a second look, pure black, neutral greys, lavender, frosted blur, or a gold that isn't the next step
  or a reward. Never copy another product's logo, wordmark or art: the faces and arena are our own (Z-Image Turbo, locally).

## 7. Checks after any UI change
1. `node tools/score/v15-one/check.mjs` (exit 0).
2. `node tools/table-shots.js` for any table or sizing change: 0 breaks.
3. Screenshots at 390x844 and 1366x768, judged against this file.

## 8. App icon (official, Levi, 2026-12-19)
Two raised off-white cards, an **A♠** and a **K♠** (Lilita One ranks and navy `#1a2a4a` suits, a 3-4 px blue-grey bottom edge on each card), fanned and tilted on the canvas gradient (`--bg2` to `--bg`). No gold, no ring, no frame: the cards are the mark. It was the pick of 15 takes (`icons/options-v2/`, `icons/options-v3/`, option a1).
- **Master**: `icons/master-1024.png` (full-bleed square, no rounded corners; iOS and Android apply their own mask). Source: `icons/options-v3/icons.html` (card `a1`); regenerate with `icons/options-v3/final.cjs`.
- **Maskable**: `icons/maskable-1024.png` is the same art at 74% on the same background, so an Android circle or squircle mask never clips the cards.
- **Shipped sizes** (`icons/`): `icon-512`, `icon-192` (manifest "any"), `icon-maskable-512`, `icon-180` / `167` / `152` / `120` (iPhone and iPad apple-touch-icon), `icon-32` / `16` and `favicon.ico` (16/32/48) for browser tabs and the desktop web app. `manifest.webmanifest` and `index.html` link them; `sw.js` precaches them.
- `theme_color` and `background_color` are `#0e1626` (the canvas), so the splash and the status bar match the icon.
- **The safe top:** every full-screen layer starts below `var(--top)`, never `env(safe-area-inset-top)`. In the iPhone home-screen app iOS 26 blurs everything down to about 36px below the clock area; above `--top` there is only plain background. `tools/top-blur-test.mjs` guards it.
- Don't redraw it with a new look or logo; to change it, make options, get Levi's pick, then update this section.
