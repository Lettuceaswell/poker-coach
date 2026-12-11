#!/usr/bin/env node
// HEAL: the one command that rebuilds every baked text/data file the curriculum serves, in dependency order (PLAN: "the final text
// rebuild must be one command"). Each step is a builder that already exists; lanes add their own steps to STEPS.
//   W2-CURRICULUM: the rules registry part (data/rules-curriculum.json), the floor items (handclass names, the Balanced 8-handed
//   chart, counted equity, contrast pairs), the counted ClubWPT items (--equity-only: the table-model items are kept byte for
//   byte; a full model re-price is `node tools/build-club-post-items.js`, hours, run as a systemd-run unit), the rung values for
//   the home leak ranking, then the registry fold: the curriculum rules in data/rules-curriculum.json are written into
//   data/rules.json (replaced in place or appended; W2-DECIDER's own ids are never overwritten).
// Usage: node tools/heal/rebuild-all-data.js [--check]   (--check: rebuild, then run tools/heal/curriculum-test.js, teachback-test.js and
//   bake-reasons.js --check: every baked reason equals the Decider's line)
//   W2-WIRE: the last step rewrites every baked table-model reason from the Decider (tools/heal/bake-reasons.js).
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
  ['W2-WIRE', 'baked reasons from the Decider (drills + table-model items)', ['tools/heal/bake-reasons.js']],
];
let failed = 0;
for (const [lane, what, args] of STEPS) {
  if (!fs.existsSync(path.join(ROOT, args[0]))) { console.log(`skip  ${lane}: ${what} (${args[0]} not in this tree)`); continue; }
  const t0 = Date.now(), r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  const tail = (r.stdout || '').trim().split('\n').slice(-1)[0];
  console.log(`${r.status === 0 ? 'ok   ' : 'FAIL '} ${lane}: ${what} (${((Date.now() - t0) / 1000).toFixed(0)} s) ${tail || ''}`);
  if (r.status !== 0) { failed++; console.log((r.stderr || '').slice(-2000)); }
}
// fold the curriculum rules into the registry (HEAL W2-WIRE): data/rules.json is the one file the app reads. A curriculum rule
// is replaced in place when it is already there (so a rebuild carries every text change) and appended when new; an id W2-DECIDER
// owns (no owner field) is never overwritten.
const REG = path.join(ROOT, 'data/rules.json'), CUR = path.join(ROOT, 'data/rules-curriculum.json');
if (fs.existsSync(REG) && fs.existsSync(CUR)) {
  const before = fs.readFileSync(REG, 'utf8'), reg = JSON.parse(before), cur = JSON.parse(fs.readFileSync(CUR, 'utf8'));
  const at = new Map((reg.rules || []).map((r, i) => [r.id, i]));
  let added = 0, kept = 0;
  for (const r of cur.rules) {
    if (r.owner !== 'W2-CURRICULUM') continue;
    if (!at.has(r.id)) { reg.rules.push(r); at.set(r.id, reg.rules.length - 1); added++; continue; }
    const i = at.get(r.id); if (reg.rules[i].owner === 'W2-CURRICULUM') reg.rules[i] = r; else kept++;
  }
  // the registry's own layout: top level and each rule one key per line; nested values (proof, unless) on one line
  const one = (v) => JSON.stringify(v).replace(/":/g, '": ').replace(/,"/g, ', "');
  const ruleTxt = (r) => '    {\n' + Object.entries(r).map(([k, v]) => `      ${JSON.stringify(k)}: ${one(v)}`).join(',\n') + '\n    }';
  const after = '{\n' + Object.entries(reg).map(([k, v]) => k === 'rules' ? `  "rules": [\n${v.map(ruleTxt).join(',\n')}\n  ]`
    : `  ${JSON.stringify(k)}: ${v && typeof v === 'object' ? JSON.stringify(v, null, 2).replace(/\n/g, '\n  ') : JSON.stringify(v)}`).join(',\n') + '\n}\n';
  if (after !== before) fs.writeFileSync(REG, after);
  console.log(`ok    registry: ${cur.rules.length} curriculum rules folded into data/rules.json (${added} new${kept ? `, ${kept} ids kept as W2-DECIDER wrote them` : ''}; ${reg.rules.length} rules)`);
} else { console.log('FAIL  registry fold: data/rules.json or data/rules-curriculum.json missing'); failed++; }
if (process.argv.includes('--check')) for (const t of ['tools/heal/curriculum-test.js', 'tools/heal/teachback-test.js', 'tools/heal/bake-reasons.js --check']) { const r = spawnSync(process.execPath, t.split(' '), { cwd: ROOT, stdio: 'inherit' }); if (r.status) failed++; }
process.exit(failed ? 1 : 0);
