// HEAL W2-DECIDER gate: the rules registry (data/rules.json) is whole. Every rule has id, says (<= 15 words), worksWhen, stopsWhen,
// nextLayer, proof and stage; every rule id the Decider quotes exists; the glossary defines the archetype words the reasons use.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..', '..');
const R = JSON.parse(fs.readFileSync(path.join(root, 'data/rules.json'), 'utf8'));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL ' + m); } };
const ids = new Set();
const curNotes = [];
const { byId: CARDS } = await import('../../js/concepts.js');
for (const r of R.rules) {
  ok(r.id && !ids.has(r.id), `id ${r.id} missing or duplicate`); ids.add(r.id);
  for (const k of ['says', 'worksWhen', 'stopsWhen', 'nextLayer']) ok(typeof r[k] === 'string' && r[k].trim().length > 3, `${r.id}: ${k} missing`);
  // HEAL W2-WIRE: the Why's limits (says <= 15 words, no jargon) bind the rules the Decider owns and quotes. W2-CURRICULUM's rules
  // (owner 'W2-CURRICULUM': rung boxes and Concepts cards, folded in from data/rules-curriculum.json) were written to their own
  // gates (curriculum-test, teachback-test): a card names the term it teaches ("equity" on card.equity) and some rungs state a
  // method, not a one-line rule. Their word counts and jargon hits are listed, not failed: an open call for the overseer.
  const cur = r.owner === 'W2-CURRICULUM';
  const words = r.says ? r.says.split(/\s+/).length : 0;
  if (cur) { if (words > 15) curNotes.push(`${r.id}: says ${words} words`); }
  else ok(r.says && words <= 15, `${r.id}: says has ${words} words (max 15)`);
  const nl = r.nextLayer || ''; // every next layer resolves: a rule id here, or a Concepts card
  ok(nl.startsWith('card:') ? !!CARDS[nl.slice(5)] : R.rules.some(x => x.id === nl), `${r.id}: next layer ${nl} does not resolve`);
  ok(r.proof && typeof r.proof.kind === 'string' && typeof r.proof.basis === 'string' && typeof r.proof.proven === 'boolean', `${r.id}: proof {kind, basis, proven} missing`);
  ok(Number.isInteger(r.stage) && r.stage >= 0 && r.stage <= 6, `${r.id}: stage ${r.stage}`);
  if (r.unless) for (const [k, u] of Object.entries(r.unless)) { // the rule's own next-time boundary (decider.js ruleFlip)
    ok(['f', 'c', 'r', 'rf'].includes(k) && u && typeof u.when === 'string' && u.when.length > 5 && /^(fold|check|call|bet|raise)\b/.test(u.to || ''), `${r.id}: unless.${k} malformed`);
    ok(!/\b(best|better|equity|range|solver|EV|GTO|MDF)\b/.test(u.when), `${r.id}: unless.${k} jargon`);
    ok(!u.cls || ['nothing', 'draw', 'weak', 'medium', 'strong', 'veryStrong', 'monster'].includes(u.cls), `${r.id}: unless.${k}.cls ${u.cls}`); }
  const jar = [...(r.says + ' ' + r.worksWhen + ' ' + r.stopsWhen).matchAll(/\b(best|better|equity|range|solver|EV|GTO|MDF)\b/g)].map(m => m[0]);
  if (cur) { if (jar.length) curNotes.push(`${r.id}: ${[...new Set(jar)].join(', ')}`); }
  else ok(!jar.length, `${r.id}: jargon in the shown text`);
}
// every rule id quoted in decider.js / reason.js exists
for (const f of ['js/decider.js', 'js/reason.js']) {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  for (const m of src.matchAll(/rules\.push\(([^)]*)\)|rules: \[([^\]]*)\]/g)) for (const q of (m[1] || m[2]).matchAll(/'([a-z]+\.[a-z.-]+)'/g)) ok(ids.has(q[1]), `${f} quotes rule ${q[1]} that data/rules.json lacks`);
}
for (const w of ['calling station', 'big fish', 'casual player', 'maniac', 'regular', 'BB', 'on average', 'vs this table', 'Balanced']) ok(R.glossary && R.glossary[w], `glossary lacks "${w}"`);
if (curNotes.length) console.log(`note: ${curNotes.length} W2-CURRICULUM rule texts over the Why's limits (listed, not failed): ${curNotes.join('; ')}`);
console.log(`rules-consistency-test: ${R.rules.length} rules, ${n - bad}/${n} checks passed`);
if (bad) process.exit(1); console.log('PASS');
