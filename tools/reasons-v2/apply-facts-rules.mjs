#!/usr/bin/env node
// Re-applies the SPEC rules (poolbr factsRules: edgeBB, close, pickCF on non-flips, tipped) to stored `facts` without re-solving.
// Usage: node tools/reasons-v2/apply-facts-rules.mjs [file...]  (default: drills, check-up pool, the L1 sample). Prints rows changed.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { factsRules } from '../../js/postflop/poolbr.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const files = process.argv.slice(2).length ? process.argv.slice(2) : ['data/postflop-club-drills.json', 'data/checkup-spots.json', 'research/reasons-v2/sample-facts.json'];
for (const f of files) {
  const file = path.resolve(ROOT, f), txt = fs.readFileSync(file, 'utf8'), d = JSON.parse(txt);
  let n = 0, moved = 0;
  for (const s of d.spots) { if (!s.facts) continue; n++; const b = JSON.stringify(s.facts); factsRules(s.facts, s.opts, s.pick, { potBB: s.pot, toCallBB: s.toCall }); if (JSON.stringify(s.facts) !== b) moved++; }
  fs.writeFileSync(file, txt.startsWith('{\n') ? JSON.stringify(d, null, 1) + '\n' : JSON.stringify(d));
  console.log(`${f}: ${n} spots with facts, ${moved} changed`);
}
