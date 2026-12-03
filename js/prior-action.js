// The action that led to a drill spot, in plain words (run 7, VAL-FIX-003). Pure functions, node-testable.
// Preflop: derived from the walked tree path (who opened, what size, who folded). Postflop: the data only records
// the preflop line (`line`, e.g. BTN-BB-SRP) and the street; earlier streets are not stored, so none are invented.
const at = (pos) => (pos === 'BB' || pos === 'SB' ? `in the ${pos}` : `on the ${pos}`);
const num = (x) => String(Math.round(x * 10) / 10);

// sc: {type:'first'|'open'|'3bet', hero, opener?, three?} (seat indexes into P, action order);
// sizes: {open, three} raise-to amounts in BB taken from the path (omitted when unknown)
export function preflopLine(sc, P, sizes = {}) {
  const hero = P[sc.hero];
  if (sc.type === 'first') return sc.hero === 0 ? `You are first to act, ${hero}.` : `Folded to you ${at(hero)}.`;
  if (sc.type === 'open') {
    const op = P[sc.opener], to = sizes.open ? ` to ${num(sizes.open)}` : '';
    return `${op} raises${to}, ${sc.hero === sc.opener + 1 ? 'action on you' : 'folds to you'} ${at(hero)}.`;
  }
  if (sc.type === '3bet') {
    const th = P[sc.three];
    return `You open${sizes.open ? ` to ${num(sizes.open)}` : ''} from the ${hero}, the ${th} 3-bets${sizes.three ? ` to ${num(sizes.three)}` : ''}.`;
  }
  return '';
}

// raise-to amounts along a walked path, in order: [open, 3bet, ...]
export function raiseSizes(tree, path) {
  const out = [];
  for (const st of path) { const a = tree.nodes[st.id].acts[st.ai]; if (a.t === 'r') out.push(a.to); }
  return { open: out[0], three: out[1] };
}

const NAMES = { SRP: 'single raised pot', '3BP': '3-bet pot' };
const POST_ORDER = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN']; // postflop action order: later = in position
export function postflopLine(s) {
  const m = /^([A-Z0-9]+)-([A-Z0-9]+)-(SRP|3BP)$/.exec(s.line || '');
  if (!m) return '';
  const [, a, b, kind] = m;
  const pre = kind === 'SRP' ? `${a} opens, ${b} calls` : `${a} opens, ${b} 3-bets, ${a} calls`;
  const ip = POST_ORDER.indexOf(a) > POST_ORDER.indexOf(b) ? a : b, oop = ip === a ? b : a;
  const you = s.hero === 'IP' ? ip : oop;
  const rest = s.street === 'flop' ? '' : ' Earlier streets are not recorded for this spot; the pot and stacks are the ones after that betting.';
  return `Preflop: ${pre} (${NAMES[kind]}). You are the ${you}, ${s.hero === 'IP' ? 'in position' : 'out of position'}.${rest}`;
}
