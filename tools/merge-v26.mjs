// tools/reprice-v26.sh: `split` leaves only the flop spots in the two rated files; `merge <dir with the old files>` puts the old turn and river spots back.
import fs from 'fs'; import { MODEL } from '../js/model.js';
const [how, dir] = process.argv.slice(2), rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), F = ['postflop-club-drills.json', 'checkup-spots.json'], flop = (s) => s.street === 'flop';
for (const f of F) { const now = rd('data/' + f);
  if (how === 'split') now.spots = now.spots.filter(flop);
  else { const old = rd(dir + '/' + f), by = new Map(now.spots.map(s => [s.id, s])); if (now.model !== MODEL) throw new Error(f + ': ' + now.model);
    now.spots = old.spots.flatMap(s => (flop(s) ? (by.has(s.id) ? [by.get(s.id)] : []) : [s])); now.dropped = [...(old.dropped || []), ...(now.dropped || [])];
    console.log(f, `${old.spots.length} -> ${now.spots.length}, ${by.size} flop spots re-priced`); }
  fs.writeFileSync('data/' + f, JSON.stringify(now)); }
