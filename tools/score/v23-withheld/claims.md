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

## Results (2026-12-25, appended after both runs; 40,000 hands each, 12 rollouts an arm, 6 on the river)
**Nothing opens. `js/trust-gate.js` is unchanged.** The control failed W3 on seed 2 (said 7.0, played 3.3, needs 4.2), so by W5 the harness is not precise enough to open anything.
- Strong-pair multiway bets on the flop and turn: 11.4 of 14.0 on seed 1, 6.4 of 13.2 on seed 2 (needs 7.9). Fails W4 on its own.
- Strong-pair multiway raises: 3.9 of 9.3, then 2.2 of 9.0. The model overrates them two to four times; keeping them shut is right.
- Medium pairs multiway: bets and raises average about zero where the model claims 6 to 8 BB. Too few spots for W1, but nothing suggests opening.
- Heads-up river raises with a monster: 25.4 of 19.2, then 19.3 of 17.2. The only family that meets W1-W4 by itself; held shut by W5. The one worth a new frozen gauge with more hands and fresh seeds.
- The control (already shown in the app) paid 7.1, then 3.3, of the 7.0 the model said: about right to half. Worth its own check.
- The machine was shared with other jobs during both runs, and the play-out picks run on an 80 ms budget, so they saw fewer samples than on a quiet machine.

Raw runs: `runs/*.jsonl.gz` (gunzip, then `play.mjs report`).

```
family                            all said/played      red n  said  played +-2se   | all said/played      red n  said  played +-2se   
CONTROL hu one-pair bet             506   5.5   5.7    391   7.0    7.1   2.1 PASS |   434   5.5   2.6    332   7.0    3.3   2.3 no  
bet mw early air                     12   2.3  -0.1      6   4.2   -5.1  13.2 few  |    19   2.1   6.8     10   3.7    8.2   7.1 few 
bet mw early medium                  90   7.1  -1.1     74   8.4   -0.5   6.3 few  |   113   7.3   1.7     96   8.4    1.8   5.1 few 
bet mw early strong                 229  13.7  11.2    224  14.0   11.4   3.9 PASS |   203  12.9   6.5    197  13.2    6.4   3.5 no  
bet mw river air                      1   1.9  -5.4      1   1.9   -5.4   0.0 few  |     9   1.5   0.6      4   2.4   -4.9   7.3 few 
bet mw river medium                  23   2.6  -0.5     12   4.6   -3.4  15.8 few  |    14   6.2  -5.7      9   9.3   -8.6  14.2 few 
bet mw river strong                  23  12.9  21.3     21  14.0   25.1  22.2 few  |    12  10.4   1.7     12  10.4    1.7  19.7 few 
call mw river air                     2  33.7  55.0      2  33.7   55.0  87.7 few  |     1   2.0  -3.0      1   2.0   -3.0   0.0 few 
call mw river medium                 31  38.7  18.8     29  41.3   22.0  36.4 few  |    39  39.0  14.0     37  41.1   16.9  34.0 few 
call mw river monster                65 152.2 149.6     65 152.2  149.6  34.8 few  |    62 172.1 166.7     61 174.9  169.8  39.3 few 
call mw river strong                 58  69.7  83.8     57  70.9   80.0  38.0 few  |    53  74.2  69.4     53  74.2   69.4  36.8 few 
raise hu river air                    3   3.9   0.8      1  11.2    0.0   0.0 few  |                                                 
raise hu river medium                20   3.2   0.2     13   4.7   -7.4  14.8 few  |    21   3.6  -6.0     14   5.3   -9.4  15.3 few 
raise hu river monster              130  18.5  24.6    125  19.2   25.4   4.8 PASS |   130  16.1  19.1    121  17.2   19.3   5.0 PASS
raise hu river strong                75   6.3   6.9     57   8.1    8.6   8.3 few  |    64   9.4  10.4     54  11.0   11.1   8.4 few 
raise mw early air                   59   6.6   0.5     49   7.7   -2.3   9.1 few  |    59   6.3  -2.3     50   7.3   -1.3  11.3 few 
raise mw early medium                90   5.4  -1.2     76   6.2   -3.2   6.2 few  |    82   5.0   0.1     66   6.0    0.3   6.2 few 
raise mw early strong               429   8.5   2.8    387   9.3    3.9   2.6 no   |   406   8.3   2.1    372   9.0    2.2   2.5 no  
raise mw river monster               17  97.7  72.0     17  97.7   72.0  49.5 few  |    11 109.8 116.5     11 109.8  116.5  52.3 few 
raise mw river strong                 4  95.4 133.9      4  95.4  133.9  51.6 few  |     9  88.8 177.6      9  88.8  177.6  30.0 few 
station bet hu early air            234   1.3  -0.5     92   2.5   -0.9   2.6 few  |   247   1.3   0.2     93   2.5    0.8   1.7 few 
station bet hu early medium           3   1.5   9.8      1   3.0    2.5   0.0 few  |     1   5.0   8.5      1   5.0    8.5   0.0 few 
station bet hu river air             99   8.3  13.3     91   9.0   14.5   7.3 few  |   129   6.3   7.2    114   7.1    7.9   4.0 PASS
station bet hu river medium           6   4.0  14.3      5   4.6   11.4  20.8 few  |     6   7.0  -8.1      5   8.2   -6.6   9.3 few 
station bet mw early air             76   2.5   2.5     43   4.1    1.7   5.6 few  |    85   2.3  -1.0     42   4.2   -2.4   4.3 few 
station bet mw early medium           8   2.7   3.8      5   4.2    8.4   8.7 few  |    10   4.7  -5.0      7   6.3   -4.4  20.2 few 
station bet mw early strong           1   9.9 -29.3      1   9.9  -29.3   0.0 few  |     3   7.6 -12.4      3   7.6  -12.4   6.7 few 
station bet mw river air             18   7.4   5.9     16   8.3    6.8  20.3 few  |    26   4.3   7.1     23   4.8    7.8  12.4 few 
station bet mw river medium           5   3.2  -5.8      3   5.1  -16.2  11.1 few  |     6   6.9  86.7      4  10.1  121.9 131.3 few 
station bet mw river monster          1   5.7  20.6      1   5.7   20.6   0.0 few  |     1  12.8 -47.0      1  12.8  -47.0   0.0 few 
station bet mw river strong           1   7.0  42.7      1   7.0   42.7   0.0 few  |     2  17.0  99.7      2  17.0   99.7  69.7 few 
station raise hu early air           20   2.3   0.8      8   5.0    3.4   9.1 few  |    15   3.5  -0.5      5   9.4    0.2  16.3 few 
station raise hu early medium         1   2.1  -9.8      1   2.1   -9.8   0.0 few  |     1   4.0  32.1      1   4.0   32.1   0.0 few 
station raise hu river monster        1   0.4  46.4      0   0.0    0.0   0.0 few  |                                                 
station raise mw early air           33   3.2  -0.1     19   5.1   -0.4  10.6 few  |    37   3.7  -2.7     28   4.8   -3.8  10.8 few 
station raise mw early medium        17   3.8   1.1     10   5.7   -7.7  16.1 few  |    14   5.2  -8.9     12   5.9   -2.6   8.0 few 
station raise mw early strong        12   5.2  -3.5      8   7.6    2.4  17.6 few  |    14   4.4   2.8     10   6.0    2.5  24.1 few 
station raise mw river strong         3  47.0 162.2      3  47.0  162.2  71.3 few  |                                                 
```
