# S07 part 3: outs x2 / x4 against exact odds (flop, 47 unseen; turn, 46 unseen), 1-20 outs.
from math import comb
print("outs  x2  exact_turn  exact_river  x4  exact_by_river  err_x2_turn  err_x4")
worst2=worst4=0; worst4_used=0
for n in range(1,21):
    t=100*n/47; r=100*n/46; tr=100*(1-comb(47-n,2)/comb(47,2))
    e2=2*n-t; e4=4*n-tr; worst2=max(worst2,abs(e2)); worst4=max(worst4,abs(e4))
    if n in (4,8,9,12,15): worst4_used=max(worst4_used,abs(e4))
    print(f"{n:4d} {2*n:4d} {t:10.1f} {r:11.1f} {4*n:4d} {tr:14.1f} {e2:11.1f} {e4:7.1f}")
print("worst |x2 err| 1-20:",round(worst2,1)," worst |x4 err| 1-20:",round(worst4,1)," worst |x4 err| on outs the app asks (4,8,9,12,15):",round(worst4_used,1))
# M.* formulas: closed forms re-derived. Caller indifference: e*(P+2B) = B -> e = B/(P+2B) (potOdds). MDF: bettor's pure bluff breaks even when
# fold freq f: f*P = (1-f)*B -> f = B/(P+B) = alpha; defend = 1-alpha = P/(P+B) (mdf). Polar bettor's bluff share b making caller indifferent: b*(P+B) = (1-b)*B -> b = B/(P+2B).
import random
random.seed(1); bad=0
for _ in range(100000):
    P=random.uniform(1,100); B=random.uniform(0.1,300)
    e=B/(P+2*B); bad+= abs(e*(P+2*B)-B)>1e-9 or abs((P/(P+B))+(B/(P+B))-1)>1e-12
print("M.* closed-form identities broken in 100000 random (P,B):",bad)
