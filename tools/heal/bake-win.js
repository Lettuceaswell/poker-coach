#!/usr/bin/env node
// READING family A swing 3: every table-model drill spot carries the share of the time the hero's hand wins against the hands that
// act this way (poolbr winChance: 400 seeded posterior worlds, the same number the table's Why shows as "You win"). The reveal's
// odds meter then reads "You win X% · You need Y%" on drills too, not just "you need Y%".
// data/postflop-club-drills.json spots hold their poolbr spot in _spot; data/club-post-items.json spots are rebuilt from the
// builder's ITEMS (tools/build-club-post-items.js buildSpot). Counted items (src equity) are skipped.
// Usage: node tools/heal/bake-win.js [--check]   then node tools/heal/bake-reasons.js (the line can name the win %)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { winChance } from '../../js/postflop/poolbr.js';
import { ITEMS, buildSpot } from '../build-club-post-items.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CHECK = process.argv.includes('--check');
const itemBy = Object.fromEntries(ITEMS.map(x => [x.id, x]));
let total = 0, missing = 0, changed = 0; const bad = [];
for (const f of ['data/postflop-club-drills.json', 'data/club-post-items.json', 'data/checkup-spots.json']) { // check-up: win % only (picks and values untouched)
  const file = path.join(ROOT, f), txt = fs.readFileSync(file, 'utf8'), d = JSON.parse(txt);
  let fc = 0;
  for (const s of d.spots) {
    if (s.src === 'equity' || s.src === 'counted' || s.kind === 'choice' || !s.opts) continue;
    total++;
    if (CHECK) { if (!(s.win && Number.isFinite(s.win.eq))) missing++; continue; }
    let sp = s._spot; if (!sp && itemBy[s.id]) { try { sp = buildSpot(itemBy[s.id]); } catch (e) { bad.push(`${f} ${s.id}: ${e.message}`); } }
    if (!sp) { bad.push(`${f} ${s.id}: no spot`); continue; }
    const w = winChance(sp); if (!w) { bad.push(`${f} ${s.id}: no win`); continue; }
    if (!s.win || s.win.eq !== w.eq) { s.win = { eq: w.eq, n: w.n }; changed++; fc++; }
  }
  if (!CHECK && fc) fs.writeFileSync(file, txt.startsWith('{\n') ? JSON.stringify(d, null, 1) + '\n' : JSON.stringify(d));
}
for (const b of bad.slice(0, 12)) console.log('  ' + b);
if (CHECK) { console.log(`${missing ? 'FAIL' : 'PASS'} bake-win --check: ${total - missing} of ${total} drill spots carry a win %`); process.exit(missing ? 1 : 0); }
console.log(`bake-win: ${changed} of ${total} spots updated, ${bad.length} problems`);
