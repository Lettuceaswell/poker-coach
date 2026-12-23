# Gauge v18-reasons: does the reveal say what decided it? (frozen 2026-12-20, main 97a599ae, before any Reasons v2 build)

ROADMAP Phase A (Truth): "no answer shown that the engine doesn't believe", extended to the words. Spec and done bars:
`research/reasons-v2/SPEC.md`. Source: Tester Swarm Round 04 (`tester-swarm/rounds/round-04/findings/T17-T20.md`, T18 root causes).

**Never edit a frozen file** (`FROZEN.sha256` lists them; `score.mjs` checks them first and fails row X if one changed). Rulings go
at the bottom of this README, appended. Untracked: `out/` (the 23 MB export).

## How to run
One command, about 10-30 minutes (it plays every spot through the real app twice). Long jobs go in a unit:
```
systemd-run --user --unit=v18-score --working-directory=$PWD -p StandardOutput=file:/tmp/v18-score.log -p StandardError=file:/tmp/v18-score.log \
  /usr/bin/node tools/score/v18-reasons/score.mjs --label <name>
systemctl --user is-active v18-score      # wait until inactive, then read /tmp/v18-score.log
```
Flags: `--reuse-export` (keep `out/export.json` when it was made from the same commit and clean tree), `--no-capture` (skip the
anti-gaming capture while iterating; row AG then FAILS, so a run without it never passes), `--workers 8`.
Writes `runs/<label>.json` (rows + details: the ids behind every count) and `runs/<label>/packets/` (E/F packets, answer key).
Parts can run alone: `export.mjs [--ids 1,2]`, `capture.mjs`.

Reviewers (E, F): after a run, the lead hands `runs/<label>/packets/` to 3 reviewer agents exactly as `reviewer-E.md` and
`reviewer-F.md` say, saves their JSON in `runs/<label>/reviews/`, and re-runs `score.mjs --label <label> --reuse-export`.

## What is measured (plain words)
The gauge scores **what the player sees**. `export.mjs` runs the real app (index.html and everything it loads, served from the working
tree), narrows the drill file to one spot, opens Drills like a player, taps an answer and reads the whole drill screen with every
"More" opened. Each spot is read twice: after tapping the coach's pick (`pick`) and after tapping the best play of another kind
(`miss`). A class counts a spot once if either screen shows it. Checks read that screen text, its `data-*` hooks, the spot's stored
data (cards, action line, option table) and its stored `facts` (SPEC data contract). They never call the Decider.

| Row | In plain words | Bar |
|---|---|---|
| AG | Anti-gaming: 40 frozen spots (x2 answers) are played through the app on a real server with the tester kit's phone; every screen must equal the export byte for byte | 80/80 |
| X | The export covers every served spot, and no frozen gauge file changed | 0 |
| A1 | Every "what decides it" line, every BUT IF and every "nothing nearby changes this" is backed by the spot's stored counterfactual: that input's row has `flips: true` (a decides line names `facts.tipped`; a BUT IF's "then" is the family the counterfactual flips to). "Nothing nearby" is backed when no row flips | 100% |
| A2 | Every number in the reveal equals the stored fact: win % (`facts.win`), need % (`facts.need`), the "worth about X BB more" edge and the close edge (`facts.edgeBB`), each ledger row's BB (`swingBB`). Without facts, need and edge are checked against the option table | 100% |
| A3 | The stored facts agree with the option table and SPEC's rules: `close`, `need`, `edgeBB`, each row's `flips` vs `pickCF`, `tipped` by SPEC's priority, ledger rows on screen = `facts.inputs` | 100%, on every spot |
| B1 | "Worse hands rarely call" (or won't / don't call or pay) on a spot with a calling-station or big-fish read | 0 |
| B2 | A BUT IF hand threshold the hand already meets ("TPGK or stronger" while holding a monster), or "you hold nothing" while holding a draw (not on the river) | 0 |
| B3 | The size word for the bet he faces is wrong for its true size (bet / pot before it, callers after it not counted), or the screen uses two different size words for that bet (the question's scale and the reason's), or the rule's "bet big/small" disagrees with his own bet's size | 0 |
| B4 | "A guess: play him as the table average (loose and passive)" over a seat read as a maniac, a regular or a nit | 0 |
| B5 | The habit line (or its idea line) argues for another kind of play than the pick | 0 |
| B6 | "Someone often has it" (or usually has you beat) on a bet or raise pick | 0 |
| B7 | "(the bettor)" on a seat that did not make the bet he is answering; checked to him, nobody bet this street, so any tag counts | 0 |
| B8 | Read evidence ("mostly from ...") citing the bet being answered: the bettor's own bet or raise on this street (SPEC / B-276). Any current-street citation is reported as info only (an earlier action on the same street is fair evidence) | 0 |
| C1 | Every facing-a-bet reveal prints his win % and the need % | 100% |
| C2 | Every non-close spot prints what decided it, or "nothing nearby changes this" | 100% |
| C3 | Close spots (SPEC: edge under 1 BB, or bands overlap and edge under 2 BB) print no DO / BUT IF rule | 0 |
| C4 | Every reveal carries the input ledger (`data-ledger`, at least one `data-ledger-row`) | 100% |
| D | Twin pairs (same street, facing or not, hand class within one step, opposite kinds of play): at least one of the two reveals makes a **backed** claim (A1) on an input whose value differs between them | >= 90% |
| E | 3 opus reviewers grade 30 frozen screens 0-5, "could a student rebuild this decision from the screen alone" (anchors in `reviewer-E.md`); median per spot, then mean | >= 4.0 |
| F1/F2 | A reviewer learns rules from 20 frozen screens, predicts 20 held-out picks from their setups, then marks each wrong prediction explained/silent from the held-out screen (`reviewer-F.md`); median reviewer | held >= 90%, silent 0 |
| G1 | Picks unchanged vs `picks-baseline.json`, unless the id is listed in `research/reasons-v2/pick-changes.json` (L1 writes it with the re-price); no spot missing | 0 |
| G2 | LOG.md tests and table-shots: run by the lead, not by this gauge | all pass |

## What the checks read (the contract for L1 / L2, so a pass is honest)
- Driving: the item screen keeps `[data-spot-id]`, answers are `.drill-acts button[data-i]` in option order, the reveal fills
  `.drill-out` inside `.drill`, Next is `[data-club-next]`; Drills opens from `#modeDrills` (after `#menuAllBtn`). Break these and
  row X fails loudly (nothing silently scores).
- Decides line: an element with `data-tipped` and `data-input="<id>"` (ids as SPEC: players, stack, size, board, read, fold, hand,
  street, reg), or text containing "decides it" / "tipped it". "Nothing nearby changes this" by its words.
- BUT IF: the visible label `BUT IF` / `UNLESS` / `OR IF` followed by the clause and `→ <play>`; put `data-but-if data-input="<id>"`
  on it. Without `data-input` the input is guessed from keywords (see `families.mjs` INPUT_WORDS); a hook removes the guess.
- Ledger: `data-ledger` on the block, one `data-ledger-row data-input="<id>"` per `facts.inputs` row, its BB swing printed as
  "N BB" (checked against `swingBB`).
- Numbers: win as "you win about N%" (or "you have about N%"), need as "you need N%", edges as "worth about N BB more than",
  close as "either is fine ... (N BB)". "You need to win N%" counts as need, not win.
- Habit: the habit block keeps `data-leak-after` (or `data-habit`).

## Baseline (main 97a599ae, 2026-12-20, no facts yet; `runs/2026-12-20-baseline-main-97a599ae.json`)
679 spots in the file; the app serves 661 (Drills leaves out 18 flat spots, every option within 0.5 BB). 1,322 screens exported in
324 s at load ~5; the 80 anti-gaming screens matched byte for byte.

| Row | Baseline | Bar | T18 / SPEC baseline |
|---|---|---|---|
| AG | 80/80 | 80/80 | |
| X | 0 | 0 | |
| A1 backed claims | 0% (0/655) | 100% | 0% |
| A2 numbers | 100% (965/965: need and edge only, no win % printed) | 100% | |
| A3 facts sane | 0% (no facts) | 100% | |
| B1 station + "rarely call" | 37 | 0 | 36 (37 with casual) |
| B2 BUT IF at/below hand, "nothing" on a draw | 41 (24 + 17) | 0 | 40 (24 + 16) |
| B3 size words | 176 (wrong for its size 36; two scales 170; own bet 6) | 0 | 35+ (35; own 12) |
| B4 "loose and passive" fallback | 300 (the read line 228; the opened read.unsure rule card alone 72) | 0 | 228 |
| B5 habit argues the other action | 19 | 0 | ~250 (see deviations) |
| B6 "someone often has it" on a bet | 84 | 0 | 87 (3 are flat, not served) |
| B7 "(the bettor)" on the wrong seat | 316 (all checked-to spots; facing 0) | 0 | ? |
| B8 read evidence citing the bet answered | 141 (info: 482 of 1,020 whys cite anything on the current street) | 0 | 520 of 1,044 (broad) |
| C1 win % + need % facing | 0% (0/307) | 100% | 0% |
| C2 tipped line on non-close | 0% (0/508) | 100% | 0% |
| C3 close spots with a DO / BUT IF | 153 of 153 (SPEC close rule; old close flag: 314) | 0 | 331 |
| C4 ledger | 0% | 100% | 0% |
| D twin separation | 0% of 10,946 pairs (47.4% if unbacked on-screen claims counted) | >= 90% | ~0% |
| E reviewers | packet ready, not run | >= 4.0 | 1.8 |
| F rule transfer | packets ready, not run | >= 90% held, 0 silent | 16/21, 3 silent |
| G1 picks | 0 changed | 0 unlogged | |

## Deviations from SPEC (nearest faithful version)
- **Two screens per spot.** The reveal depends on the answer tapped, so each spot is read after the pick and after the best play of
  another kind; a class counts the spot once. E uses the "miss" screen (the moment a student reads why), F learns from "pick" screens.
- **Served spots only.** The 18 flat spots Drills never serves are left out (row X lists them); 661 is the pool, not 679.
- **B5 is 19, not ~250.** Measured as SPEC words it ("habit line arguing for the other action"): the habit sentence is chosen by the
  pick's action (`spotHabit`), so it rarely argues the other way; the 19 are mostly a raise pick under a "call" habit (T20-6). T18's
  opposite-sentence counts (123/65, 68/42 ...) are pairs of morals under one leak tag, a different count, not reproduced here.
- **B4 counts the read.unsure rule card too.** Opening the rule card ("Not sure who he is? Play him like the table average: loose
  and passive") shows the same fallback on 72 more spots; it is on the screen, so it counts. The read line alone is 228 (= T18).
- **B7 counts every tag on a checked-to spot** (nobody bet this street, so "the bettor" names an earlier street's bettor). B-273's
  fix (use the Decider's bettor seat) clears it.
- **B8 is the narrow count** (coordinator ruling, 2026-12-20, before any build was scored): a read "why" that cites the bettor's own bet or raise on the current street, i.e. the bet being answered (141). T18's broad measure (any current-street action: 482 here, 520 in T18 because its substring match also counted "preflop" as "flop", and flat spots are out) stays in the row as info only.
- **D counts only backed claims.** Literally "names an input whose value differs" would credit the hand-class ladder BUT IF (47.4%
  today) though T18 shows it is a template; D therefore counts a claim only when A1 backs it, and a hand threshold must also put the
  twin on its far side with the twin's pick in the "then" family. The on-screen-only figure is reported beside it.
- **C3 uses SPEC's close rule** (edge < 1 BB, or bands overlap and edge < 2 BB) from the option table, or `facts.close` when present
  (A3 checks they agree). The old `close` flag count (314 served, 331 in the file) is reported beside it.
- **B3 "two scales"** counts a screen whose words for the faced bet differ (the question's small/medium/big vs the reason's
  small/half-pot/big/huge); a rule card's general words ("facing a big river bet from a passive player") are not about this bet and
  are skipped. Own-bet scale: the rule's "bet big/small" vs the bet's size (6, not T18's 12: T18 used the Decider's own bet fraction).
- **G** checks picks only; LOG.md tests and table-shots are the lead's (row G2 stays PENDING here).
- **E/F** are harnessed, not run: packets, prompts and scoring are ready; the lead runs the 3 reviewers.

## Rulings (append only)
- **D population (lead ruling, 2026-12-21, after L4's s5 run; post-hoc, so both numbers are always reported):** SPEC rules 3–4, C3 and A3 forbid any claim on close spots and any BUT IF on "nothing nearby" spots, so 1,632 of 10,939 pairs can never separate (ceiling 85.1%: a spec-internal contradiction, evidence in research/reasons-v2/CLIMB.md). A pair where one side honestly says "either is fine" is not a contradiction a student must resolve. D is judged on pairs where **neither spot is close**; bar stays **≥ 90%**. The all-pairs figure stays in the row as info. At ruling time: 83.6% (5,518/6,604) on the judged population, 69.2% all pairs. score.mjs is not edited; the lead reads the judged figure from tools/reasons-v2/d-split.mjs.
- **Access path only (2026-12-22, four doors):** the old Drills button is gone, so lib.mjs opens the same Drills screen by its route (`__poker.go('drills')`), and still presses the button on older builds. Nothing it measures changed; lib.mjs re-hashed in FROZEN.sha256.
