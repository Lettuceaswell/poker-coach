// Closed-form open-limp probability of the normie bots (js/bots.js decide(), unopened preflop branch), per hand class,
// mixed uniformly over the 5 personas (makeBot picks a persona uniformly).
//   s = chen(hand) + bonus + (rng-0.5)*noise*20   (bonus +1 on the BTN and the CO, else 0)
//   raise if s >= P.raise;  else limp (call) if s >= P.play;  else fold
// so P(limp) = P(play <= s < raise) with s uniform on [c+bonus-w/2, c+bonus+w/2], w = noise*20.
import { PERSONAS, PERSONA_KEYS } from '../js/bots.js';
import { chen } from '../js/cards.js';

export function classCards(c) {
  const x = Math.floor(c / 13), y = c % 13;
  if (x === y) return [x * 4, x * 4 + 1];
  return x > y ? [x * 4, y * 4] : [y * 4, x * 4 + 1];
}
export function limpProb(c, bonus, keys = PERSONA_KEYS) {
  const base = chen(classCards(c)) + bonus;
  let sum = 0;
  for (const k of keys) {
    const P = PERSONAS[k], w = P.noise * 20;
    const lo = Math.max(P.play - base, -w / 2), hi = Math.min(P.raise - base, w / 2);
    sum += Math.max(0, hi - lo) / w;
  }
  return sum / keys.length;
}
export function lockTable() { // [bonus 0|1][169]
  return [0, 1].map(b => Array.from({ length: 169 }, (_, c) => limpProb(c, b)));
}
export const bonusOf = (names, p) => (names[p] === 'BTN' || names[p] === 'CO' ? 1 : 0);
