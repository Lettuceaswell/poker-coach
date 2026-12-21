// L4 (lead s21-6): re-words the stored wide-search board rows with wideDesc (the words only; the flip and its numbers stay as solved)
import fs from 'fs';
import { wideDesc } from '../../js/postflop/poolbr.js';
const RANKS = '23456789TJQKA', SUITS = 'shdc', card = (t) => RANKS.indexOf(t[0]) * 4 + SUITS.indexOf(t[1]);
const cards = (s) => s.match(/[2-9TJQKA][shdc]/g).map(card);
let n = 0;
for (const f of process.argv.slice(2)) {
  const d = JSON.parse(fs.readFileSync(f));
  for (const s of d.spots) for (const r of (s.facts && s.facts.inputs) || []) {
    if (r.id !== 'board' || !s._spot) continue;
    const a = /^the (flop|turn|river) is (\S+)$/.exec(r.now), b = /^the (flop|turn|river) is (\S+) instead \((.*)\)$/.exec(r.cf); if (!a || !b) continue;
    const bd = s._spot.board; let i, c;
    if (a[1] === 'flop') { const x = cards(a[2]), y = cards(b[2]); i = y.findIndex((q, k) => q !== x[k]); c = y[i]; } else { i = a[1] === 'turn' ? 3 : 4; c = cards(b[2])[0]; }
    const { d: w } = wideDesc(s._spot, i, c), cf = r.cf.replace(/\((.*)\)$/, `(${w || 'a blank'})`);
    if (cf !== r.cf) { r.cf = cf; n++; }
  }
  fs.writeFileSync(f, JSON.stringify(d));
}
console.log('re-worded', n);
