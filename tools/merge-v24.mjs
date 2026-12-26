// Gauge v24 ships for one-pair hands only (js/postflop/poolbr.js lookScope): keep the new price of a stored spot in that scope, the old record for the rest.
//   node tools/merge-v24.mjs <dir with the old files> <dir with the re-priced files>
import fs from 'fs'; import { legacyClassOf } from '../js/handclass.js'; import { MODEL } from '../js/model.js';
const [A, B] = process.argv.slice(2), rd = (d, f) => JSON.parse(fs.readFileSync(d + '/' + f)), G = { '♠': 0, '♥': 1, '♦': 2, '♣': 3 };
const cards = (t) => t.trim().split(/\s+/).map(c => '23456789TJQKA'.indexOf(c.slice(0, -1) === '10' ? 'T' : c.slice(0, -1)) * 4 + G[c.slice(-1)]);
for (const [f, ind] of [['postflop-club-drills.json', 0], ['checkup-spots.json', 0], ['club-post-items.json', 1]]) {
  const a = rd(A, f), b = rd(B, f), by = new Map(b.spots.map(s => [s.id, s])), n = { fresh: 0, old: 0, dropped: 0 };
  if (b.model !== MODEL) throw new Error(f + ': ' + b.model);
  b.spots = a.spots.flatMap(s => { const c = typeof s.hand === 'string' ? legacyClassOf(cards(s.hand), cards(s.board)) : legacyClassOf(s._spot.hero, s._spot.board), scope = s.src !== 'equity' && s.street !== 'river' && (c === 'strong' || c === 'medium');
    if (!scope) { n.old++; return [s]; } const x = by.get(s.id); if (!x) { n.dropped++; return []; } n.fresh++; return [x]; });
  fs.writeFileSync('data/' + f, JSON.stringify(b, null, ind) + (fs.readFileSync(A + '/' + f, 'utf8').endsWith('\n') ? '\n' : '')); console.log(f, n, b.spots.length); }
