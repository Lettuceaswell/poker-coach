// Adds reads (the table model's read on each opponent, js/drill-reads.js) to every spot of data/postflop-club-drills.json.
// Usage: node tools/add-drill-reads.mjs [file]. Idempotent; the build (tools/build-club-drills.js) also writes the field.
import fs from 'fs';
import path from 'path';
import { posteriorSummary } from '../js/postflop/poolbr.js';
import { readsOf } from '../js/drill-reads.js';
const f = path.resolve(process.argv[2] || new URL('../data/postflop-club-drills.json', import.meta.url).pathname);
const d = JSON.parse(fs.readFileSync(f));
for (const s of d.spots) s.reads = readsOf(s._spot, posteriorSummary(s._spot));
fs.writeFileSync(f, JSON.stringify(d));
console.log(`reads added to ${d.spots.length} spots`);
