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
  return `${cap(leakWhere(leak.key))}, ${word || DIR[dir] || dir}.`;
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
