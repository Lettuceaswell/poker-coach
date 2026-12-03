# Run 7 interface (orchestrator-owned draft; w-gauge-ui copies it into tools/score/v7/HOOKS.md and may ADD detail, never contradict)

Feature workers build to this; gauge v7 probes only this. If a feature worker needs a change, report it — do not silently diverge.

## Settings / table
- Settings object in localStorage `poker-coach-v1` gains `settings.table`: `'6max'` (default; absent = '6max') or `'clubwpt'`. ClubWPT sets `settings.seats = 8` (7 allowed via seat buttons). Previous 6-max seats kept in `settings.seats6` so switching back restores it.
- Settings DOM: buttons `[data-key="table"][data-v="6max"]` and `[data-key="table"][data-v="clubwpt"]` (inside the existing Settings sheet, generic seg handler), labels "6-max (default)" / "ClubWPT 8-max".
- `document.body.dataset.table` = '6max' | 'clubwpt' reflects the active table.
- Engine: `new Game({ sb, bb, rng, rake: { pct: 0.05, capBB: 8 } })` — rake option absent = no rake (default). Rake only from pots that see a flop. `g.result.rake` = chips taken that hand (0 if none).
- Positions: `positions(n)` in js/engine.js: 7 → BTN SB BB UTG MP HJ CO; 8 → BTN SB BB UTG UTG1 MP HJ CO (button-first). js/preflop-tree.js POSITIONS[7] = UTG MP HJ CO BTN SB BB; POSITIONS[8] = UTG UTG1 MP HJ CO BTN SB BB.

## Pool / bots
- js/bots.js exports (in addition to existing, unchanged): `CLUB_PERSONAS` (object: reg, casual, fish, bigfish, maniac -> params with the same fields as PERSONAS), `CLUB_WEIGHTS` (archetype -> seat-mix weight, sums to 1), `makeBot(taken, rng, opts)` where `opts.pool === 'clubwpt'` draws the persona by CLUB_WEIGHTS; with no opts behaviour and rng consumption are identical to main. Bot object field `persona` holds the archetype key. `decide(g, seat, rng)` handles both tables.
- Archetype display names (for read-the-table only): reg "Regular", casual "Casual", fish "Calling station", bigfish "Big fish", maniac "Maniac".

## Data files
- Balanced: data/preflop-8.{bin,vis}.gz, data/preflop-7.{bin,vis}.gz in buildTree(N) node order (same format as preflop-6).
- vs this table: data/preflop-8-pool.{bin,vis}.gz in the node order of `buildPoolTree(8)` exported from js/preflop-pool.js (default: `buildLimpTree(8, 1)`; base node ids equal buildTree(8)). vis = 1 byte/node log2(visits)*4 as solve.js. Optional data/preflop-7-pool.* same rule.
- Thin rule: node vis < RARE_VIS (64) => estimate.

## JS module API (used by the gauge's node sims; must work in node without DOM)
- js/pool-answer.js: `export async function loadPool(n, readFile)` (readFile(path) -> Uint8Array of the .gz or raw; node passes fs) ; `export function poolMixAt(g, seat)` -> `{ mix: {fold,call,raise:[...]} as action->freq, exact: bool, estimate: bool }` or null when no table answer; `export function balancedMixAt(g, seat)` same shape from the balanced file(s); `export function pickOf(mixResult)` -> action key.
- js/coverage.js (or inside pool-answer.js): `export function classifySpot(g, seat, mode)` -> 'exact' | 'estimate' | 'off' for preflop; postflop `classifyPost(ctx)` -> 'solved' | 'locked' | 'estimate'.

## Records (mode tags)
- Every decision record from the ClubWPT table: `rec.mode = 'clubwpt'`; hands `cur.mode = 'clubwpt'`; chances and leaks recorded at ClubWPT are stored with mode 'clubwpt' (separate key space, e.g. key prefix `clubwpt:` or a separate pc- store `pc-club-v1`); records without mode = 6-max. ClubWPT decision records carry `rec.pool = { grade, pick }` (vs-table grade) in addition to the balanced grade fields.
- 6-max readers (progress.snap, topLeaks, LS.evaluate, chances lookups, today/drill-plan for 6-max) ignore mode 'clubwpt'.

## DOM (answer screens at ClubWPT)
- Each answer screen has `[data-answer="table"]` (label text contains "vs this table") and `[data-answer="balanced"]` (label contains "Balanced"). Pick element of the table answer: `.mixrow.pick` / `b.picked` inside `[data-answer="table"]` (green). Balanced pick: `[data-answer="balanced"] [data-pick]` in white (no green).
- Why card difference sentence: `[data-why-diff]` with `data-dir="more-raise|less-raise|more-call|less-call|more-fold|less-fold|same"`.
- Estimate label: `[data-estimate]` with visible text containing "estimate".
- Read the table: root `[data-read-table]`, seat choices `[data-read-seat="<seat index>"]`, confidence slider `input[type=range][data-read-conf]`, submit `[data-read-submit]`, skip `[data-read-skip]`, reveal `[data-read-reveal]`. Store `pc-reads-v1`. Progress row `[data-progress-reads]` with `data-hit-rate`, `data-avg-conf`, `data-n`.
- Lessons: ClubWPT rungs `[data-rung-id^="club-"]` with `data-bb` (BB value); only rendered when table = clubwpt.
- Home entries added after existing ones in DOM; any ClubWPT home entry `#modeClubWarmup` (warm-up).

---
# Additions by the gauge (w-gauge-ui). Everything above is the orchestrator draft, verbatim. Nothing below contradicts it.

## How the gauge drives the app (concrete detail the checks rely on)
- **Selecting ClubWPT:** open Settings (`#gearBtn` on the table, `#menuSettings` on the menu), click `[data-key="table"][data-v="clubwpt"]`. For 7 seats then click `[data-key="seats"][data-v="7"]`. Starting a hand is `#modeCash`. The gauge never seeds `settings.table` into localStorage for the product checks; it clicks the DOM so the generic handler runs.
- **Hero turn:** at least one of `#actions button[data-a="fold"|"check"|"call"]` is visible. Hand over: `#actions button[data-a="next"]`.
- **Seat labels:** `#seats .seat .pos` (opponents) and `#heroPos` (hero) carry the position name as plain text (BTN, SB, BB, UTG, UTG1, MP, HJ, CO). The set of visible labels at a hand start must equal `positions(n)` for the live seats.
- **First 8-max decision timing:** from the `#modeCash` click to the first visible hero-turn button, with requests for `data/preflop-8*` (every gz/bin/vis file whose name starts `preflop-8`) held for 5 s by route interception. Must be <= 3 s: the table must be playable (fallback answers) while the file loads.
- **Answer blocks:** on every ClubWPT answer screen (table status line with coach on, coach panel, review step, drill reveal, desk pane) both `[data-answer="table"]` and `[data-answer="balanced"]` exist and are visible. Labels: the table block text contains "vs this table" (case-insensitive), the balanced block contains "Balanced". Rows inside a block are `.mixrow` with text `<action> <n>%`; the table block's pick is `.mixrow.pick` / `b.picked`; the balanced block's pick is `[data-pick]`.
- **Why diff:** `[data-why-diff]` text is plain words. Jargon the gauge rejects: GTO, EV, MDF, SPR, NashConv, regret, equilibrium, solver, node, combo, polarized, range advantage, frequencies, exploit, indifferent. `data-dir` is derived from the two mixes by the gauge (raise = sum of raise rows, call = call/check rows, fold): the biggest absolute difference >= 10 points picks the direction (table minus balanced > 0 -> `more-<action>`, < 0 -> `less-<action>`); all differences < 10 points -> `same`.
- **Green rule at ClubWPT (computed colour, hue 90-160, saturation > 0.35):** green appears on the table pick (`[data-answer="table"] .mixrow.pick`, `b.picked`) and on grade chips / +BB elements already exempt in `tools/score/fixtures/green-exempt.json`; nowhere inside `[data-answer="balanced"]`, and the balanced pick `[data-pick]` has near-white computed colour (lightness >= 0.8, saturation < 0.2).
- **Records:** decision records live in `poker-coach-history-v1` (`hands[].decisions[]`). A ClubWPT hand has `mode: 'clubwpt'` on the hand and on each decision, and each decision has `pool: { grade, pick }`. `answerKind` is NOT in the draft; the gauge treats `answerKind` (value `'table'` or `'balanced'`) as optional and never requires it. Leaks/chances at ClubWPT are recognised by any one of: a `mode: 'clubwpt'` field on the entry, a key starting `clubwpt:`, or the separate store `pc-club-v1`.
- **6-max unchanged check:** the gauge plays 6-max (seed fixed), snapshots the stores `poker-coach-history-v1`, `pc-chances-v1`, `pc-leakstate-v1`, `pc-sched-v1`, `pc-ladder-v1`, `pc-concepts-v1`, `poker-coach-progress-v1` and the visible Progress panel text; then plays a ClubWPT session; then switches back to 6-max and compares. In shared stores, entries tagged ClubWPT (as above) are filtered out before comparison, `settings` (`poker-coach-v1`) is excluded; the remainder must be byte-identical (JSON string equal) and the Progress text must be equal.
- **Read the table:** the gauge looks for `[data-read-table]` after a ClubWPT hand (or in the review step) and via Progress. Submitting is: click `[data-read-seat]` (first), set the slider `[data-read-conf]`, click `[data-read-submit]`. After submit `pc-reads-v1` must hold >= 1 entry and `[data-progress-reads]` on Progress shows `data-n >= 1`.
- **Drills/Today top-leak share:** items carry `data-leak="<key>"` (existing convention, v6 learners). In ClubWPT mode the gauge reads the first 10 drill items; share = items whose `data-leak` equals the ClubWPT top leak key (the highest-cost entry among ClubWPT-tagged leaks) / items.
- **Network:** any request whose origin differs from the served origin during a ClubWPT or a 6-max session is a veto. Service workers are blocked except in the single offline sub-check.
