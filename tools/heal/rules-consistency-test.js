// HEAL W2-DECIDER gate: the rules registry (data/rules.json) is whole. Every rule has id, says (<= 15 words), worksWhen, stopsWhen,
// nextLayer, proof and stage; every rule id the Decider quotes exists; the glossary defines the archetype words the reasons use.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..', '..');
const R = JSON.parse(fs.readFileSync(path.join(root, 'data/rules.json'), 'utf8'));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL ' + m); } };
const ids = new Set();
for (const r of R.rules) {
  ok(r.id && !ids.has(r.id), `id ${r.id} missing or duplicate`); ids.add(r.id);
  for (const k of ['says', 'worksWhen', 'stopsWhen', 'nextLayer']) ok(typeof r[k] === 'string' && r[k].trim().length > 3, `${r.id}: ${k} missing`);
  ok(r.says && r.says.split(/\s+/).length <= 15, `${r.id}: says has ${r.says && r.says.split(/\s+/).length} words (max 15)`);
  ok(r.proof && typeof r.proof.kind === 'string' && typeof r.proof.basis === 'string' && typeof r.proof.proven === 'boolean', `${r.id}: proof {kind, basis, proven} missing`);
  ok(Number.isInteger(r.stage) && r.stage >= 0 && r.stage <= 6, `${r.id}: stage ${r.stage}`);
  if (r.unless) for (const [k, u] of Object.entries(r.unless)) { // the rule's own next-time boundary (decider.js ruleFlip)
    ok(['f', 'c', 'r', 'rf'].includes(k) && u && typeof u.when === 'string' && u.when.length > 5 && /^(fold|check|call|bet|raise)\b/.test(u.to || ''), `${r.id}: unless.${k} malformed`);
    ok(!/\b(best|better|equity|range|solver|EV|GTO|MDF)\b/.test(u.when), `${r.id}: unless.${k} jargon`);
    ok(!u.cls || ['nothing', 'draw', 'weak', 'medium', 'strong', 'veryStrong', 'monster'].includes(u.cls), `${r.id}: unless.${k}.cls ${u.cls}`); }
  ok(!/\b(best|better|equity|range|solver|EV|GTO|MDF)\b/.test(r.says + ' ' + r.worksWhen + ' ' + r.stopsWhen), `${r.id}: jargon in the shown text`);
}
// every rule id quoted in decider.js / reason.js exists
for (const f of ['js/decider.js', 'js/reason.js']) {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  for (const m of src.matchAll(/rules\.push\(([^)]*)\)|rules: \[([^\]]*)\]/g)) for (const q of (m[1] || m[2]).matchAll(/'([a-z]+\.[a-z.-]+)'/g)) ok(ids.has(q[1]), `${f} quotes rule ${q[1]} that data/rules.json lacks`);
}
for (const w of ['calling station', 'big fish', 'casual player', 'maniac', 'regular', 'BB', 'on average', 'vs this table', 'Balanced']) ok(R.glossary && R.glossary[w], `glossary lacks "${w}"`);
console.log(`rules-consistency-test: ${R.rules.length} rules, ${n - bad}/${n} checks passed`);
if (bad) process.exit(1); console.log('PASS');
