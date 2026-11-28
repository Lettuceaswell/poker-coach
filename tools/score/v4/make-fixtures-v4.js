// One-off generator for fixtures/postflop-spots-v4.json. v1's 5 spots + F1 are copied VERBATIM from
// ../fixtures/solver-spots.json; F2/F3 are new. Each spot pins its tree spec (see tree-pin.js).
// Ranges = suit-symmetric top-x% by Chen score, exactly as v1's make-fixtures.js.
import fs from 'node:fs';
import { chen } from '../../../js/cards.js';
import { RIVER_SIZES, ONE_SIZE } from './tree-pin.js';
const HERE = new URL('.', import.meta.url);
const v1 = JSON.parse(fs.readFileSync(new URL('../fixtures/solver-spots.json', import.meta.url), 'utf8'));
const C = s => s.match(/../g).map(t => '23456789TJQKA'.indexOf(t[0]) * 4 + 'shdc'.indexOf(t[1]));
const combos = []; for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) combos.push([a, b]);
function top(frac) {
  const sc = combos.map(([a, b], i) => [chen([a, b]) + ((a >> 2) + (b >> 2)) / 100, i]).sort((x, y) => y[0] - x[0]);
  const cut = sc[Math.min(Math.round(frac * 1326), 1325)][0];
  return sc.filter(([s]) => s >= cut).map(([, i]) => [i, 1]);
}
const sp = (name, street, board, pot, stack, f0, f1) => ({ name, street, board: C(board), boardStr: board, pot, stack, ranges: [top(f0), top(f1)] });
const pin = (f, sizes, depth) => ({ ...f, tree: { board: f.board, pot: f.pot, stack: f.stack, sizes: { ...sizes }, depth } });
const out = {
  river: v1.river.map(f => pin(f, RIVER_SIZES, 'full')),
  turn: v1.turn.map(f => pin(f, ONE_SIZE, 'full')),
  flop: [
    pin(v1.flop[0], ONE_SIZE, 'limited'),
    // F2: two-tone, asymmetric ranges (tight OOP 3-bettor vs wide IP caller), shallow-ish stack
    pin(sp('F2 QsTs4h', 'flop', 'QsTs4h', 12, 36, 0.08, 0.2), ONE_SIZE, 'limited'),
    // F3: wider-range spot (25%/22%) on a dry rainbow low board
    pin(sp('F3 8c5d2h', 'flop', '8c5d2h', 6, 36, 0.25, 0.22), ONE_SIZE, 'limited'),
  ],
};
fs.mkdirSync(new URL('fixtures/', HERE), { recursive: true });
fs.writeFileSync(new URL('fixtures/postflop-spots-v4.json', HERE), JSON.stringify(out));
console.log('wrote', Object.values(out).flat().map(f => f.name).join(', '));
