# v16-winrate ledger (gauge: claims.md, frozen 2026-12-18)

| Date | Build | Run | W1 (>=11/12) | W2 (w0 ci <=2.5) | W3-W6 | Verdict |
|---|---|---|---|---|---|---|
| 2026-12-18 | v140 code | mimic base 4,000,000 hands x 8 paired arms (7853 s) + check 400,000 x 13 arms (1159 s) | 12/12 | 2.52, FAIL by 0.02 | pass | not shipped |
| 2026-12-18 | same | top-up W0: +400,000 hands on fresh seeds (`tools/winrate/topup-w0.mjs`), pooled 4.4M | 12/12 (re-run on pooled W0) | 2.40 | pass (winrate-test 18/18) | shipped as data |

Numbers: steady-regular copy W0 = +40.65 BB/100 (+-2.40) at the ClubWPT 8-max model table. Spot costs (BB/100 at a 100% miss rate, paired):
multiway c-bet 8.41, pot control 6.65, fold river 5.61, call the maniac 4.37, thin value 3.05, raise bigger vs limpers 1.48, no bluff vs station 0.55.
Fresh account (0 of 7 measured) reads "about +25.6 (could be anywhere from +17.7 to +33.5)".
