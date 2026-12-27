// tools/reprice-v26.sh, reprice-v31.sh: `split` leaves only the spots to re-price in the two rated files (flops; PART=turn2: heads-up turns); `merge <dir with the old files>` puts the others back.
import fs from 'fs'; import { MODEL } from '../js/model.js';
const [how, dir] = process.argv.slice(2), rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), F = ['postflop-club-drills.json', 'checkup-spots.json'], flop = (s) => s.street === 'flop', part = process.env.PART === 'turn2' ? (s) => s.street === 'turn' && s.nPlayers === 2 : flop;
for (const f of F) { const now = rd('data/' + f);
  if (how === 'split') now.spots = now.spots.filter(part);
  else { const old = rd(dir + '/' + f), by = new Map(now.spots.map(s => [s.id, s])); if (now.model !== MODEL) throw new Error(f + ': ' + now.model);
    now.spots = old.spots.flatMap(s => (part(s) ? (by.has(s.id) ? [by.get(s.id)] : []) : [s])); now.dropped = [...(old.dropped || []), ...(now.dropped || [])];
    const S = now.spots, pct = (g) => +(100 * S.filter(g).length / S.length).toFixed(1); // the builder counted the flop spots only
    now.stats = { n: S.length, flop: pct(flop), turn: pct(s => s.street === 'turn'), river: pct(s => s.street === 'river'), multiway: pct(s => s.nPlayers >= 3), close: pct(s => s.close), byLeak: Object.fromEntries(Object.keys(old.stats.byLeak).map(k => [k, S.filter(s => s.leak === k).length])) };
    console.log(f, `${old.spots.length} -> ${now.spots.length}, ${by.size} spots re-priced`); }
  fs.writeFileSync('data/' + f, JSON.stringify(now)); }
