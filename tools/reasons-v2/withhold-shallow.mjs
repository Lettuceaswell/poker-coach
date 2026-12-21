// L4 (lead E17): a spot where less than 5% of the pot is still behind is not a decision worth drilling (a 3 BB bet into a 317 BB
// pot, a fold-rate flip "worth" 22 BB). It stays in the data (gauge G1 keeps its pick) but is withheld from serving (trust-gate keepSpot).
// usage: node tools/reasons-v2/withhold-shallow.mjs   (idempotent; prints the ids it marks)
import fs from 'node:fs';
const ROOT = new URL('../../', import.meta.url).pathname;
for (const f of ['data/postflop-club-drills.json', 'data/checkup-spots.json']) {
  const p = ROOT + f, d = JSON.parse(fs.readFileSync(p, 'utf8')), ids = [];
  for (const s of d.spots) {
    const r = ((s.facts && s.facts.inputs) || []).find(x => x.id === 'stack'), m = r && /effective stack ([\d.]+) BB/.exec(r.now);
    if (m && +m[1] / s.pot < 0.05 && !s.withheld) { s.withheld = 'under 5% of the pot still behind: not a decision worth drilling'; ids.push(s.id); }
  }
  if (ids.length) fs.writeFileSync(p, JSON.stringify(d));
  console.log(f, ids.length ? ids.join(' ') : 'none');
}
