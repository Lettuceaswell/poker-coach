#!/usr/bin/env node
// HEAL W1-LADDER gate: the ClubWPT postflop Ladder is skill, not one button (PLAN R2, B-229 a+b, B-116/B-243 a).
// For every rung on the path, over 30 checkpoint attempts and 30 drill sets, on the data the app serves (trust gate applied):
//  - every constant answer (always Fold / Check / Call / Bet / Raise) scores under the checkpoint bar (6 of 8), in checkpoints AND drills;
//  - a checkpoint is 8 distinct clear items from the checkpoint pool, never one of the rung's drill items;
//  - each drill set holds >= 30% answers other than its most common one, and >= 30% bet/call/raise;
//  - no served item has a withheld pick (trust-gate keepSpot / ladderKeep), on raw data too.
// Off-path rungs (P.OFF_PATH) must still fail those rules (so the list is not stale), must say "coming back after more spots are
// priced", and are not rows of state(). Fails on the Wave 1 merge (ac6ead3): 3 rungs with constants at 7 of 8, two short pools.
// Usage: node tools/heal/ladder-constant-test.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
process.chdir(ROOT);
const P = await import('../../js/club-post-ladder.js');
const { keepSpot } = await import('../../js/trust-gate.js');
// W2-CURRICULUM: the Ladder serves the floor items too (data/floor-items.json), merged the way js/club-post-ui.js loadData does
const itm = P.mergeItems(JSON.parse(fs.readFileSync('data/club-post-items.json', 'utf8')), JSON.parse(fs.readFileSync('data/floor-items.json', 'utf8')));
const drlRaw = JSON.parse(fs.readFileSync('data/postflop-club-drills.json', 'utf8'));
// what js/club-post-ui.js loadData serves
const served = { ...itm, spots: itm.spots.filter(P.ladderKeep) }, drl = { ...drlRaw, spots: drlRaw.spots.filter(keepSpot) };
const FAMS = ['fold', 'check', 'call', 'bet', 'raise'], fam = (k) => String(k).split(':')[0], N = 30;
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; console.log('FAIL ' + m); } };
const PATH = (P.PATH_IDS || P.POST_IDS).filter(id => !P.RUNGS[id] || P.RUNGS[id].kind !== 'pledge'), OFF = P.OFF_PATH || {}, WHY = P.OFF_WHY || {};
const BAR = P.CP_PASS - 1; // B-125 a: the best constant stays at most bar - 2 (4 of 8)
const constOf = (set) => { let w = 0, wf = ''; for (const [f, k] of Object.entries(P.constantScores(set))) if (k > w) { w = k; wf = f; } return [w, wf]; }; // every key a set offers (floor choice keys too)
const ACTION = (id) => !!P.RULE_FAMS[id]; // B-036's >= 30% bet/call/raise applies to rungs whose answers are actions
function rungReport(id, data, dr) {
  const cpPool = P.checkpointPool(data, id, dr), drPool = P.drillPool(data, id, dr), drIds = new Set(drPool.map(x => x.id)), cpIds = new Set(cpPool.map(x => x.id));
  const r = { cpPool: cpPool.length, shared: cpPool.filter(x => drIds.has(x.id)).length, cpWorst: 0, cpWf: '', drWorst: 0, drWf: '', minNonDom: 1, minAct: 1, cpBad: 0, drBad: 0, withheld: 0 };
  for (let a = 0; a < N; a++) {
    const cp = P.checkpointItems(data, id, a, dr);
    if (cp.length !== P.CP_N || new Set(cp.map(x => x.id)).size !== P.CP_N || cp.some(x => x.close || !cpIds.has(x.id) || drIds.has(x.id))) r.cpBad++;
    const [w, wf] = constOf(cp); if (w > r.cpWorst) { r.cpWorst = w; r.cpWf = wf; }
    const d = P.drillItems(data, id, dr, a);
    if (d.length !== 8 || d.some(x => cpIds.has(x.id))) r.drBad++;
    const [dw, dwf] = constOf(d); if (dw > r.drWorst) { r.drWorst = dw; r.drWf = dwf; }
    const cnt = {}; for (const x of d) cnt[fam(x.pick)] = (cnt[fam(x.pick)] || 0) + 1;
    r.minNonDom = Math.min(r.minNonDom, d.length ? 1 - Math.max(...Object.values(cnt)) / d.length : 0);
    r.minAct = Math.min(r.minAct, d.length ? d.filter(x => /^(bet|call|raise)/.test(x.pick)).length / d.length : 0);
    r.withheld += [...cp, ...d].filter(x => !(x.fromDrills ? keepSpot(x) : P.ladderKeep(x))).length;
  }
  r.pass = r.cpPool >= P.CP_N && !r.shared && !r.cpBad && !r.drBad && r.cpWorst < BAR && r.drWorst < BAR && r.minNonDom >= 0.3 && (!ACTION(id) || r.minAct >= 0.3) && !r.withheld;
  return r;
}
const line = (id, r) => `${id.slice(10)}: cp pool ${r.cpPool}, shared ${r.shared}, cp best constant ${r.cpWf} ${r.cpWorst}/8, drill best constant ${r.drWf} ${r.drWorst}/8, drills non-dominant >= ${Math.round(r.minNonDom * 100)}%, bet/call/raise >= ${Math.round(r.minAct * 100)}%, bad cp ${r.cpBad}, bad drills ${r.drBad}, withheld served ${r.withheld}`;
for (const id of PATH) {
  for (const [tag, data, dr] of [['served', served, drl], ['raw', itm, drlRaw]]) {
    const r = rungReport(id, data, dr);
    ok(r.cpPool >= P.CP_N && r.shared === 0, `${id} [${tag}]: checkpoint pool >= ${P.CP_N} items held out of the drill pool (${r.cpPool}, shared ${r.shared})`);
    ok(r.cpBad === 0, `${id} [${tag}]: every checkpoint is ${P.CP_N} distinct clear checkpoint-pool items (${r.cpBad} bad of ${N})`);
    ok(r.cpWorst < BAR, `${id} [${tag}]: no constant answer reaches ${BAR} of ${P.CP_N} (bar ${P.CP_PASS} - 1) in a checkpoint (always ${r.cpWf} ${r.cpWorst})`);
    ok(r.drBad === 0 && r.drWorst < BAR, `${id} [${tag}]: drill sets of 8, no checkpoint item, no constant at ${BAR} (always ${r.drWf} ${r.drWorst})`);
    ok(r.minNonDom >= 0.3 && (!ACTION(id) || r.minAct >= 0.3), `${id} [${tag}]: drill sets hold >= 30% non-dominant answers (${Math.round(r.minNonDom * 100)}%)${ACTION(id) ? ` and >= 30% bet/call/raise (${Math.round(r.minAct * 100)}%)` : ''}`);
    ok(r.withheld === 0, `${id} [${tag}]: no withheld pick served graded (${r.withheld})`);
    console.log('  ' + tag.padEnd(6) + line(id, r));
  }
}
const mem = {}; globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
const les = JSON.parse(fs.readFileSync('data/club-post-lessons.json', 'utf8'));
for (const id of Object.keys(OFF)) {
  const r = rungReport(id, served, drl), L = P.rank(les).find(x => x.id === id);
  if (WHY[id] === 'value') ok(L && L.bb - L.ci <= 0, `${id} is off the path because its simulated value does not clear 0 (${L && L.bb} +-${L && L.ci} BB/100 spots)`);
  else ok(!r.pass, `${id} is off the path and still fails the rules, so the list is not stale (${line(id, r)})`);
  ok(/coming back after more spots are priced/i.test(OFF[id]), `${id}: off-path words say it comes back after more spots are priced`);
  ok(!P.state(les).some(x => x.id === id) && P.offPathRows(les).some(x => x.id === id), `${id}: not a step of the path (state), listed as off the path`);
}
for (const r of P.state(les)) ok(P.unproven(r) === (r.bb != null && r.bb - r.ci <= 0), `${r.id}: shown as unproven exactly when its 95% range reaches 0 (${r.bb} +-${r.ci})`);
ok(PATH.length >= 4, `${PATH.length} rungs on the path (${Object.keys(OFF).length} off: ${Object.keys(OFF).join(', ') || 'none'})`);
console.log(`${bad ? 'FAIL' : 'PASS'} ladder-constant-test: ${checks - bad}/${checks} checks, ${PATH.length} rungs on the path, off: ${Object.keys(OFF).map(x => x.slice(10)).join(', ') || 'none'}`);
process.exit(bad ? 1 : 0);
