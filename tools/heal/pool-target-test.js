#!/usr/bin/env node
// HEAL gate (B-096): the ClubWPT bots AND the "vs this table" model fold, call down and play preflop inside
// tools/score/pool-targets.json (per archetype x street x heads-up/multiway, bet size classes, VPIP/PFR/WTSD/AF).
// Seeded: 2 seeds x (natural + probe pass) x 30000 hands, 8 seats (each archetype >= 20000 seat-hands), run in 4 worker threads.
//   node tools/heal/pool-target-test.js [--root <dir>] [--hands 30000] [--seeds 5300001,5300002] [--json out.json] [--table]
// --root points at another checkout (e.g. the pre-HEAL tree) to print its numbers; exit 1 when anything is out of band.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { poolSimWorker } from '../score/pool-sim.js';
import { checkTargets, mergeSims, foldTable } from '../score/pool-check-targets.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const root = path.resolve(arg('root', ROOT)), hands = +arg('hands', 30000);
const seeds = String(arg('seeds', '5300001,5300002')).split(',').map(Number);
const t0 = Date.now();
const runs = await Promise.all(seeds.flatMap(seed => [poolSimWorker({ root, seed, hands }), poolSimWorker({ root, seed: seed + 1000, hands, probe: true })]));
const nat = mergeSims(runs.filter(r => !r.probe)), prb = mergeSims(runs.filter(r => r.probe));
const { rows, fails } = checkTargets(nat, prb);
for (const k of Object.keys(nat.arch)) if (nat.arch[k].obs < 20000) fails.push(`${k}: only ${nat.arch[k].obs} seat-hands (< 20000)`);
if (process.argv.includes('--table') || fails.length) {
  console.log(foldTable(nat, `Fold to the first bet of a street, % (bots / model), ${root === ROOT ? 'this tree' : root}`));
  console.log('\nBy bet size (probe pass, bots / model): third pot / two thirds / pot');
  for (const k of Object.keys(nat.arch)) {
    const a = prb.arch[k]; if (!a) continue;
    const c = (key) => { const f = a.fold[key]; return f && f.bot != null ? `${f.bot.toFixed(0)}/${f.model == null ? '-' : f.model.toFixed(0)}` : '-'; };
    console.log(`  ${k.padEnd(8)} ` + ['flop', 'turn', 'river'].map(st => ['hu', 'mw'].map(w => `${st} ${w} ${c(`${st}.${w}.small`)} ${c(`${st}.${w}.medium`)} ${c(`${st}.${w}.large`)}`).join(' | ')).join(' || '));
  }
  console.log('\nPreflop / showdown:');
  for (const k of Object.keys(nat.arch)) { const a = nat.arch[k]; console.log(`  ${k.padEnd(8)} n ${a.obs} VPIP ${a.vpip.toFixed(1)} PFR ${a.pfr.toFixed(1)} WTSD ${a.wtsd.toFixed(1)} AF ${a.af.toFixed(2)}`); }
}
const out = arg('json', null);
if (out) fs.writeFileSync(out, JSON.stringify({ root, seeds, hands, nat, prb, rows, fails }, null, 1));
for (const f of fails) console.log('FAIL', f);
console.log(`pool-target-test: ${rows.filter(r => r.ok).length}/${rows.length} rows in band, ${fails.length} failures (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(fails.length ? 1 : 0);
