#!/usr/bin/env node
// HEAL W2-WIRE: every baked reason comes from the Decider. Rewrites `reason` (and adds `next`, `rules`) on each table-model spot
// of data/postflop-club-drills.json and data/club-post-items.json with reasonFor() (js/reason.js), the same call the reveals make.
// Counted items (src equity / counted) keep their counted sentence: they are priced by counting hands, not by the model.
// The trust gate used to read the old canned "Our model has ... folding to a bet" sentence to withhold bluffs into stations
// (trust-gate.js CARE_RE); before that sentence is replaced, its verdict is kept as the flag the gate reads (bluffVsStation).
// Usage: node tools/heal/bake-reasons.js [--check]   (--check: write nothing, exit 1 if any baked line differs from the Decider)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { reasonFor } from '../../js/reason.js';
import { untrustedPick, keepSpot } from '../../js/trust-gate.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CHECK = process.argv.includes('--check');
const FILES = ['data/postflop-club-drills.json', 'data/club-post-items.json'];
const counted = (s) => s.src === 'equity' || s.src === 'counted' || s.kind === 'choice';
let total = 0, changed = 0, flagged = 0, diff = 0, gateMoved = 0; const bad = [];
for (const f of FILES) {
  const file = path.join(ROOT, f), txt = fs.readFileSync(file, 'utf8'), d = JSON.parse(txt);
  let fileChanged = 0;
  for (const s of d.spots) {
    if (counted(s) || !s.opts || !s.pick) continue;
    total++;
    const keepBefore = keepSpot(s);
    let r = null; try { r = reasonFor({ ...s, answer: 'table' }); } catch (e) { bad.push(`${f} ${s.id}: ${e.message}`); continue; }
    if (!r || !r.line) { bad.push(`${f} ${s.id}: no line`); continue; }
    const want = { reason: r.line, next: r.next || '', rules: r.rules || [] };
    const same = s.reason === want.reason && s.next === want.next && JSON.stringify(s.rules || []) === JSON.stringify(want.rules);
    if (CHECK) { if (!same) { diff++; if (diff <= 5) bad.push(`${f} ${s.id}: baked "${String(s.reason).slice(0, 80)}" vs Decider "${want.reason.slice(0, 80)}"`); } continue; }
    if (same) continue;
    // keep the gate's verdict on the old sentence as its flag before the sentence goes
    if (!s.bluffVsStation && untrustedPick({ ...s, answer: null }) === 'betting or raising a weak hand into a player who calls too much') { s.bluffVsStation = true; flagged++; }
    Object.assign(s, want);
    if (keepSpot(s) !== keepBefore) { gateMoved++; bad.push(`${f} ${s.id}: trust gate verdict moved`); }
    changed++; fileChanged++;
  }
  if (!CHECK && fileChanged) fs.writeFileSync(file, txt.startsWith('{\n') ? JSON.stringify(d, null, 1) + '\n' : JSON.stringify(d)); // keep each file's layout
}
for (const b of bad.slice(0, 12)) console.log('  ' + b);
if (CHECK) { console.log(`${diff || bad.length ? 'FAIL' : 'PASS'} bake-reasons --check: ${total - diff} of ${total} baked reasons equal the Decider's line${bad.length > diff ? `, ${bad.length - diff} errors` : ''}`); process.exit(diff || bad.length ? 1 : 0); }
console.log(`${bad.length ? 'FAIL' : 'ok'} baked reasons from the Decider: ${changed} of ${total} rewritten, ${flagged} station-bluff flags kept, ${gateMoved} gate changes`);
process.exit(bad.length ? 1 : 0);
