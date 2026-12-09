#!/usr/bin/env node
// HEAL: the one command that rebuilds every baked text/data file the curriculum serves, in dependency order (PLAN: "the final text
// rebuild must be one command"). Each step is a builder that already exists; lanes add their own steps to STEPS.
//   W2-CURRICULUM: the rules registry part (data/rules-curriculum.json), the floor items (handclass names, the Balanced 8-handed
//   chart, counted equity, contrast pairs), the counted ClubWPT items (--equity-only: the table-model items are kept byte for
//   byte; a full model re-price is `node tools/build-club-post-items.js`, hours, run as a systemd-run unit), the rung values for
//   the home leak ranking, then the registry fold: rules in data/rules-curriculum.json that data/rules.json (W2-DECIDER) lacks are
//   appended to it; for an id both hold, data/rules.json wins.
// Usage: node tools/heal/rebuild-all-data.js [--check]   (--check: rebuild, then run tools/heal/curriculum-test.js and teachback-test.js)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const STEPS = [
  ['W2-CURRICULUM', 'rules registry (curriculum part)', ['tools/build-rules-curriculum.js']],
  ['W2-CURRICULUM', 'floor items + counted pot-control pairs', ['tools/build-floor-items.js']],
  ['W2-CURRICULUM', 'counted ClubWPT items + contrast pairs', ['tools/build-club-post-items.js', '--equity-only']],
  ['W2-CURRICULUM', 'rung values (home leak ranking)', ['tools/build-rung-value.js']],
];
let failed = 0;
for (const [lane, what, args] of STEPS) {
  if (!fs.existsSync(path.join(ROOT, args[0]))) { console.log(`skip  ${lane}: ${what} (${args[0]} not in this tree)`); continue; }
  const t0 = Date.now(), r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  const tail = (r.stdout || '').trim().split('\n').slice(-1)[0];
  console.log(`${r.status === 0 ? 'ok   ' : 'FAIL '} ${lane}: ${what} (${((Date.now() - t0) / 1000).toFixed(0)} s) ${tail || ''}`);
  if (r.status !== 0) { failed++; console.log((r.stderr || '').slice(-2000)); }
}
// fold the curriculum rules into the registry when W2-DECIDER's data/rules.json is present (DECIDER wins on shared ids)
const REG = path.join(ROOT, 'data/rules.json'), CUR = path.join(ROOT, 'data/rules-curriculum.json');
if (fs.existsSync(REG) && fs.existsSync(CUR)) {
  const reg = JSON.parse(fs.readFileSync(REG, 'utf8')), cur = JSON.parse(fs.readFileSync(CUR, 'utf8')), have = new Set((reg.rules || []).map(r => r.id));
  const add = cur.rules.filter(r => !have.has(r.id) && r.owner !== 'W2-DECIDER');
  if (add.length) { reg.rules = [...(reg.rules || []), ...add]; fs.writeFileSync(REG, JSON.stringify(reg, null, 1) + '\n'); }
  console.log(`ok    registry: ${add.length} curriculum rules folded into data/rules.json (${have.size} already there)`);
} else console.log('skip  registry fold: data/rules.json (W2-DECIDER) not in this tree; js/rulebook.js reads data/rules-curriculum.json');
if (process.argv.includes('--check')) for (const t of ['tools/heal/curriculum-test.js', 'tools/heal/teachback-test.js']) { const r = spawnSync(process.execPath, [t], { cwd: ROOT, stdio: 'inherit' }); if (r.status) failed++; }
process.exit(failed ? 1 : 0);
