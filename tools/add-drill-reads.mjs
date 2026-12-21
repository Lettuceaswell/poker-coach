// Rewrites reason + reads of every stored ClubWPT spot from its STORED option values and close flag (no re-pricing), so each
// reason names only what its read shows (Levi, 2026-12-08). Files: data/postflop-club-drills.json (spots), data/club-post-items.json.
// Usage: node tools/add-drill-reads.mjs [file...]. Idempotent. Display reads go in `shown` field `reads`, never in _spot.reads.
import fs from 'fs';
import path from 'path';
import { reasonFromStored } from '../js/postflop/poolbr.js';
const ROOT = new URL('..', import.meta.url).pathname;
const files = process.argv.slice(2).length ? process.argv.slice(2) : ['data/postflop-club-drills.json'];
for (const f0 of files) {
  const f = path.resolve(ROOT, f0), d = JSON.parse(fs.readFileSync(f));
  let n = 0, changed = 0;
  for (const s of d.spots) {
    if (!s._spot || !Array.isArray(s.opts) || !s.pick) continue;
    const r = reasonFromStored(s._spot, s.opts, s.pick, s.close, { facts: s.facts || null }); // Reasons v2: stored facts go to the Decider; s.facts itself is never touched
    if (r.reason.text !== s.reason) changed++;
    s.reason = r.reason.text; s.reads = r.reads; n++;
  }
  fs.writeFileSync(f, JSON.stringify(d));
  console.log(`${f0}: ${n} spots, ${changed} reasons rewritten`);
}
