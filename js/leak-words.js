// Leaks in plain words: "SB vs open: too loose" -> "In the small blind against a raise, you play hands the solver folds."
// Used by the home card and the "Why you're losing" screen.
const POS = { UTG: 'under the gun', UTG1: 'under the gun +1', MP: 'middle position', HJ: 'in the hijack', CO: 'in the cutoff', BTN: 'on the button', SB: 'in the small blind', BB: 'in the big blind' };
const SIT = { 'first in': 'when it folds to you', 'vs limpers': 'against limpers', 'vs open': 'against a raise', 'vs 3-bet': 'against a 3-bet', 'vs 4-bet+': 'against a 4-bet' };
const DIR = {
  'too loose': 'you play hands the solver folds',
  'too tight': 'you fold hands the solver plays',
  'too passive': 'you call or check where the solver raises',
  'too aggressive': 'you raise where the solver calls or checks',
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const POST_WHERE = { 'facing a bet': 'facing a bet', 'acting first': 'when you act first', 'checked to': 'when no one has bet', 'first to act': 'when no one has bet' };
// postflop wording depends on whether there is a bet to face (a check/bet is not a call/raise)
const POST_DIR = {
  'facing a bet': { 'too passive': 'you call where the solver raises', 'too loose': 'you call with hands the solver folds' },
  open: { 'too passive': 'you check where the solver bets', 'too aggressive': 'you bet where the solver checks' },
};
const postMatch = (where) => where.match(/^(flop|turn|river) (facing a bet|acting first|checked to|first to act)$/);

export function leakWhere(key) {
  const [where] = key.split('|');
  const post = postMatch(where);
  if (post) return `on the ${post[1]}, ${POST_WHERE[post[2]]}`;
  const [pos, ...rest] = where.split(' '); const sit = rest.join(' ');
  return [POS[pos] || pos, SIT[sit] || sit].filter(Boolean).join(' ');
}

export function leakSentence(leak) {
  const [where, dir] = leak.key.split('|');
  const post = postMatch(where);
  const word = post && (POST_DIR[post[2] === 'facing a bet' ? 'facing a bet' : 'open'][dir]);
  const txt = `${cap(leakWhere(leak.key))}, ${word || DIR[dir] || dir}.`;
  return leak.kind === 'table' ? txt.replace(/the solver/g, 'the table answer') : txt; // HEAL B-198: graded vs this table, not Balanced
}

// cost line: BB when the solver priced it, otherwise how often
export function leakCost(leak) {
  const times = `${leak.n} time${leak.n === 1 ? '' : 's'}`;
  return leak.ev ? `−${leak.ev.toFixed(1)} BB lost · ${leak.n} decision${leak.n === 1 ? '' : 's'}` : `${times}, not yet priced in BB`;
}

// hands where this leak happened, newest first
export function leakHands(hands, key, n = 3) {
  return hands.filter(h => (h.decisions || []).some(d => d.leak && d.leak.key === key && !d.assisted)).slice(-n).reverse();
}

// B-017: a spot listed both "too loose" and "too tight" from a few hands is noise, not a habit (he does not know the range yet).
// Drop both directions of a spot while their combined count is under PAIR_MIN; from PAIR_MIN on, both stay.
export const PAIR_MIN = 5;
export function dropThinPairs(leaks, min = PAIR_MIN) {
  const by = {};
  for (const l of leaks) { const [where, dir] = String(l.key).split('|'); (by[where] ||= {})[dir] = (by[where][dir] || 0) + (l.n || 0); }
  return leaks.filter(l => { const [where] = String(l.key).split('|'), d = by[where]; return !(d['too loose'] != null && d['too tight'] != null && d['too loose'] + d['too tight'] < min); });
}
// B-017: "Costliest" only when the leak is priced in BB; ranked by count it is the most frequent
export const leakRank = (leak) => (leak && leak.ev ? 'Costliest habit' : 'Most frequent habit');
