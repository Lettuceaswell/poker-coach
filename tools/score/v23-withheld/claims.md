# Gauge v23-withheld: which plays the coach refuses to judge does he actually have to refuse?

Frozen 2026-12-25, before any play-out was run. ROADMAP phase A (Truth). Number it moves: the share of his postflop decisions with a trusted,
graded table answer (about 20% have none on his record; most are pots with three or more players).

**Why.** `js/trust-gate.js` withholds whole families of picks because the model might overrate them. That was never measured against the thing a
"vs this table" answer is about: what the play earns when the hand is played out against that table. The gate opens a family only when it is.

**Measurement.** `play.mjs`. Seeded 8-seat ClubWPT hands (rake 5%, cap 6 BB, 100 BB). Seat 0 plays the regular bot. At each of its postflop decisions
the live answer (six draws) is asked; if the gate withholds the pick, the spot is played out from there, the opponents holding the cards they
were really dealt: once with the pick, once with the best play the gate does trust of another kind (check, call or fold), over the same
remaining decks. Later streets: the bots play as bots, seat 0 plays the coach's pick. `played` = pick minus alternative in BB; `said` = the model's
own difference. Errors are clustered by hand.

**Families:** kind (bet / raise / call) x players (hu, mw) x street (early = flop and turn, river) x hand (`strong` and `medium` = one pair or so, `air` = nothing
or a draw, `monster`), with bets and raises the gate calls "a weak hand into a player who calls too much" kept apart as `station`.

**A family opens only if all hold**, on its *red* spots: `said` above the Fine bar (js/grade.js fineBar), the only spots where he could be marked wrong:
- W1 at least 100 red spots.
- W2 `played` minus 2 standard errors is above 0.
- W3 `played` is at least 0.6 of `said` (a cost shown to him is not inflated by more than that).
- W4 the same three hold again on a second run with fresh seeds (seed base moved, nothing else).
- W5 control: heads-up one-pair bets, which the gate already trusts, pass W2 and W3 in the same run. If they fail, the harness is wrong and nothing opens.

Families under W1 stay shut ("not enough hands"), whatever they show. Thresholds are never edited after this commit.

**What this can't say:** the bots are our model of the pool. If real players differ, the play can still be wrong; the D21 check ("Depends on the table",
a tighter and a looser table) runs on opened families like on any other Mistake.
