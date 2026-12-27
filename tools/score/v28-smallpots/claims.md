# Gauge v28-smallpots (D26): when is a small loss in a small pot a mistake?
Frozen 2026-12-26, before the run. Levi handed the ruling to Claude ("You decide"), which lifts his B-109 a floor ("under 1 BB is never red").

Today: Fine up to clamp(10% of the pot, 1 BB, 1.5 BB). In a 3 BB pot he can give up 30% of the pot, every time, and see green.
Candidates: bar = clamp(share x pot, floor, 1.5 BB), share 5% or 10%, floor 0.3 or 0.5 BB. "Too close to call" is unchanged.

Spots: natural flop and turn decisions of the modelled loose table, pots under 15 BB (where the candidates differ from today), one a hand.
The app's live answer grades every option; the truth is 8 deep answers averaged. For each candidate, look only at marks that turn red and are not red today:
- P1 Real: at least 80% of the new red marks have a true loss above that candidate's own bar.
- P2 Not trivial: under 5% of them have a true loss under half the bar.
- P3 Truth no worse: all red marks together are wrong no more often than today's rule + 2 points.
Pick the strictest candidate (most new marks) that passes all three. If none passes, today's rule stays.
Limit: the truth is our own engine sampled deeper, so this measures noise, not whether real players play like the model.
