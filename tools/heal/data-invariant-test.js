#!/usr/bin/env node
// HEAL W1-WIRE gate: the baked ClubWPT postflop data agrees with the live engine and with itself.
//   1. B-197: every baked pick is the best row, or a labelled safer pick (spot.safer, from poolbr softenPick) within 1 BB of it.
//   2. Every reason line that quotes a BB number matches its rows: "about X BB more than / over <option>" = pick minus that row,
//      "Folding would give up about X BB" = pick minus Fold, "checking" = Check, "to pay X BB here" = the bet he faces.
//   3. The drill and item model hash equals the live model (poolbr MODEL = clubwpt-<CLUB_PERSONAS hash>).
//   4. No spot is served graded with a pick the trust gate withholds (bluff into a station, multiway bet, river call): drills drop
//      them, items carry `withheld` (trust-gate keepSpot / club-post-ladder ladderKeep skip both).
//   5. D16 (2026-12-18): EVERY baked "vs this table" file carries model = MODEL (js/model.js): drills, check-up, Ladder items,
//      Ladder values (club-post-lessons.json and the generated js/rung-value.js), lesson values (club-lessons.json), pool-check.json
//      (hash = MODEL_HASH); js/model.js APP_VERSION = sw.js CACHE. The flop library is pinned by tools/solve9/accept.js (D17).
// Files: data/postflop-club-drills.json, data/club-post-items.json (+ 5.). Usage: node tools/heal/data-invariant-test.js [--verbose]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODEL } from '../../js/postflop/poolbr.js';
import { MODEL as MODEL1, MODEL_HASH, APP_VERSION } from '../../js/model.js';
import { RUNG_MODEL } from '../../js/rung-value.js';
import { untrustedPick, keepSpot } from '../../js/trust-gate.js';
import { ladderKeep } from '../../js/club-post-ladder.js';
import { decide } from '../../js/decider.js';
import { gerund } from '../../js/reason.js';
import { inputHash, RATED_FILES, RATED_DEP_DIR } from '../lib/rated-dep.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const verbose = process.argv.includes('--verbose');
const load = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const f1 = (x) => Math.round(Math.abs(x) * 10) / 10;
// a quoted "X BB" is a 0.1-BB rounding of the row difference (rows are stored to 0.01 BB, so 14.45 may read 14.4 or 14.5)
const near = (x, d) => Math.abs(x - Math.abs(d)) <= 0.05 + 0.006;
const lc = (l) => { const t = String(l).replace(/ \(\d+% pot\)$/, ''); return t[0].toLowerCase() + t.slice(1); };
let pass = 0, fail = 0; const fails = [];
const ok = (c, msg) => { if (c) { pass++; if (verbose) console.log('  ok  ', msg); } else { fail++; fails.push(msg); } };

const SAFER_GAP = 1.0;
function checkPick(s, where) {
  const best = s.opts.reduce((a, o) => (o.bb > a.bb ? o : a), s.opts[0]), pk = s.opts.find(o => o.key === s.pick);
  if (!pk) return ok(false, `${where}: pick ${s.pick} is not a row`);
  const gap = best.bb - pk.bb;
  ok(gap <= 1e-9 || (s.safer && gap <= SAFER_GAP + 1e-9), `${where}: pick ${s.pick} ${pk.bb} vs best ${best.key} ${best.bb}${s.safer ? ' (safer pick)' : ''}: gap ${gap.toFixed(2)} BB`);
}
// every "X BB" claim in the reason, tied to the row it names
function checkReason(s, where) {
  const t = String(s.reason || ''), pk = s.opts.find(o => o.key === s.pick); if (!pk) return 0;
  const rowBy = (name) => {
    const n = name.trim().toLowerCase();
    if (n === 'checking') return s.opts.find(o => o.key === 'check');
    if (n === 'folding') return s.opts.find(o => o.key === 'fold');
    const byLabel = s.opts.find(o => lc(o.label).toLowerCase() === n); if (byLabel) return byLabel;
    // HEAL W2-WIRE: baked reasons are the Decider's lines, which name an option by reason.js gerund ("betting a third of the pot")
    let D = null; try { D = decide({ ...s, answer: 'table' }); D.potBB = +(s.pot ?? 0); } catch { D = null; } // potBB as reasonFor sets it
    return D ? s.opts.find(o => gerund(D, o).toLowerCase() === n) : undefined;
  };
  let claims = 0;
  for (const m of t.matchAll(/about (\d+(?:\.\d+)?) BB (?:more than|over) (.+?)(?:, on average)?\.(?=\s|$)/g)) {
    claims++; const row = rowBy(m[2]);
    ok(!!row && near(+m[1], pk.bb - row.bb), `${where}: "${m[0]}" = ${row ? f1(pk.bb - row.bb) : '(no row ' + m[2] + ')'} from the rows`);
  }
  for (const m of t.matchAll(/Folding would give up about (\d+(?:\.\d+)?) BB/g)) {
    claims++; const row = rowBy('folding');
    ok(!!row && near(+m[1], pk.bb - row.bb), `${where}: "${m[0]}" = ${row ? f1(pk.bb - row.bb) : '(no fold row)'} from the rows`);
  }
  for (const m of t.matchAll(/to pay (\d+(?:\.\d+)?) BB here/g)) {
    claims++; ok(Math.abs(+m[1] - f1(s.toCall)) <= 0.051, `${where}: "${m[0]}" = the ${s.toCall} BB he faces`);
  }
  return claims;
}

// ---- D16: every baked file is priced on the model the app runs ----
ok(MODEL === MODEL1, 'poolbr MODEL is js/model.js MODEL');
for (const f of ['data/postflop-club-drills.json', 'data/checkup-spots.json', 'data/club-post-items.json', 'data/club-post-lessons.json', 'data/club-lessons.json']) {
  const m = load(f).model; ok(m === MODEL, `${f} model ${String(m).slice(0, 48)} = live ${MODEL}${/^clubwpt-/.test(String(m)) ? '' : ' (no model stamp)'}`);
}
ok(RUNG_MODEL === MODEL, `js/rung-value.js RUNG_MODEL ${String(RUNG_MODEL).slice(0, 48)} = live (rebuild: node tools/build-rung-value.js)`);
ok(load('data/pool-check.json').hash === MODEL_HASH, `data/pool-check.json hash ${load('data/pool-check.json').hash} = live ${MODEL_HASH}`);
{ const c = /const CACHE = 'poker-coach-v(\d+)'/.exec(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')); ok(c && +c[1] === APP_VERSION, `js/model.js APP_VERSION ${APP_VERSION} = sw.js CACHE v${c && c[1]} (bump both together)`); }

// D21: both rated sets carry the "depends on the table" marks of a check run on exactly these spots
for (const f of RATED_FILES) {
  const S = load('data/' + f).spots, c = load(`${RATED_DEP_DIR}/${f.replace('.json', '.results.json')}`), fresh = c.input === inputHash(S);
  ok(fresh, `${f}: the depends-on-the-table check ran on these spots (run: node tools/mark-rated-dep.mjs)`);
  if (fresh) ok(c.rows.every(r => !!r.dep === !!S[r.i].tableDep && !!r.dep === !!S[r.i].watch), `${f}: every depends-on-the-table mark is on its spot (run: node tools/mark-rated-dep.mjs)`);
}

// ---- drills ----
const D = load('data/postflop-club-drills.json');
ok(D.model === MODEL, `drills model ${D.model} = live ${MODEL}`);
let dClaims = 0, dSafer = 0;
for (const s of D.spots) {
  const w = `drill ${s.id}`;
  checkPick(s, w); dClaims += checkReason(s, w); if (s.safer) dSafer++;
  ok(!untrustedPick({ street: s.street, toCall: s.toCall, nPlayers: s.nPlayers, pick: s.pick, reason: s.reason, hclass: s.hclass, answer: s.bluffVsStation ? { bluffVsStation: true } : null }), `${w}: pick ${s.pick} is not a withheld kind`); // v12-drills: hclass as keepSpot passes it at serve time (a multiway very-strong value bet is shown, gauge v10-mw)
}
ok(new Set(D.spots.map(s => s.id)).size === D.spots.length, `drill ids unique (${D.spots.length})`);

// ---- items ----
const I = load('data/club-post-items.json');
ok(I.model === MODEL, `items model ${I.model} = live ${MODEL}`);
let iClaims = 0, iWithheld = 0;
for (const s of I.spots) {
  const w = `item ${s.id}`;
  checkPick(s, w);
  if (s.src !== 'equity') iClaims += checkReason(s, w);
  const gated = s.src !== 'equity' && untrustedPick({ street: s.street, toCall: s.toCall, nPlayers: s.nPlayers, pick: s.pick, reason: s.reason, answer: s.bluffVsStation ? { bluffVsStation: true } : null });
  if (gated) { iWithheld++; ok(!!s.withheld && !ladderKeep(s) && !keepSpot(s), `${w}: withheld kind (${gated}) is marked and never served`); }
}

console.log(`data-invariant-test: drills ${D.spots.length} (${dSafer} labelled safer picks, ${dClaims} BB claims, ${(D.dropped || []).length} dropped at the re-price), items ${I.spots.length} (${iClaims} BB claims, ${iWithheld} withheld); model ${MODEL}`);
if (fail) { for (const f of fails.slice(0, 25)) console.log('  FAIL', f); if (fails.length > 25) console.log(`  ... ${fails.length - 25} more`); console.log(`data-invariant-test: FAIL ${fail} of ${pass + fail}`); process.exit(1); }
console.log(`data-invariant-test: PASS ${pass} checks`);
