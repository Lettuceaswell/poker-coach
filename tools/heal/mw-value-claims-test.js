#!/usr/bin/env node
// Gauge v10-mw (tools/score/v10-mw/claims.md, frozen before measuring): multiway value bets, and the trust gate opening for them only.
//   M1-M4  the engine (js/postflop/poolbr.js) bets a set for value with three or more players, vs loose fields and vs a tough one.
//   M5     the gate shows those bets (js/trust-gate.js, with the hand class).   M6  air, one pair and raises stay withheld.
//   node tools/heal/mw-value-claims-test.js [--root <dir>] [--json out.json]     exit 1 on any failure
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { workerPool } from '../score/v8/lib.js';
import { BOARDS, mk, cards, selfCheck, bestBet, optBB, isBetPick } from '../score/v8/claims.js';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const root = path.resolve(arg('root', ROOT));
const imp = (rel) => import(pathToFileURL(path.join(root, rel)).href);
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const t0 = Date.now();
selfCheck();
const { untrustedPick } = await imp('js/trust-gate.js');
const { handClassOf } = await imp('js/club-post-leaks.js');
const pool = workerPool(path.join(ROOT, 'tools/score/v8/answer-worker.js'), { root }, Math.min(8, Math.max(2, os.cpus().length - 2)), 600000);
const answer = (spot, seed) => pool.run({ spot, opts: spot.street === 'river' ? { seed, timeBudgetMs: 1500 } : { seed, samples: 4000 } });
const NB = { flop: 3, turn: 4, river: 5 };
const V = (...a) => a.map((arch, i) => ({ seat: i + 1, arch }));
const ARMS = {
  M1: { street: 'flop', pot: 90, vs: V('casual', 'fish'), hand: 'strong' },
  M2: { street: 'turn', pot: 140, vs: V('casual', 'fish', 'bigfish'), hand: 'strong' },
  M3: { street: 'river', pot: 240, vs: V('casual', 'fish'), hand: 'strong' },
  M4: { street: 'turn', pot: 140, vs: V('reg', 'reg'), hand: 'strong' },
  air: { street: 'flop', pot: 70, vs: V('casual', 'fish'), hand: 'air', pfr: true },   // the C5 arm
  med: { street: 'turn', pot: 140, vs: V('casual', 'fish'), hand: 'med', pfr: true },   // the C8 arm
};
const lift = (r) => (bestBet(r) ? bestBet(r).bb : -99) - (optBB(r, 'check') ?? 0);
const R = {};
try {
  await Promise.all(Object.entries(ARMS).map(async ([id, a]) => {
    R[id] = await Promise.all(BOARDS.map(async (x, i) => {
      const board = x.b.split(' ').slice(0, NB[a.street]).join(' ');
      const spot = mk({ street: a.street, board, hero: x[a.hand], pot: a.pot, villains: a.vs, pfr: !!a.pfr });
      const r = await answer(spot, 8820000 + i);
      const hclass = handClassOf(cards(x[a.hand]), cards(board));
      return { r, hclass, gate: untrustedPick({ street: a.street, toCall: 0, nPlayers: a.vs.length + 1, pick: r.pick, answer: r, hclass }) };
    }));
  }));
} finally { pool.close(); }
const out = {};
for (const id of ['M1', 'M2', 'M3', 'M4']) {
  const bets = R[id].filter(x => isBetPick(x.r)).length, lifts = R[id].filter(x => lift(x.r) >= 0.5).length, need = id === 'M4' ? 9 : 10;
  out[id] = { bets, lifts };
  ok(bets >= need && (id === 'M4' || lifts >= 10), `${id} ${ARMS[id].street}, ${ARMS[id].vs.map(v => v.arch).join(' + ')}: bet picked ${bets}/12 (need ${need})${id === 'M4' ? '' : `, lift >= 0.5 BB in ${lifts}/12 (need 10)`}; picks ${R[id].map(x => x.r.pick).join(' ')}`);
}
{ const B = ['M1', 'M2', 'M3', 'M4'].flatMap(id => R[id]).filter(x => isBetPick(x.r)), shown = B.filter(x => !x.gate).length;
  out.M5 = { shown, of: B.length };
  ok(B.length > 0 && shown >= 0.9 * B.length, `M5 the gate shows the value bets: ${shown} of ${B.length} (need 90%); classes ${[...new Set(B.map(x => x.hclass))].join(' ')}; withheld: ${[...new Set(B.filter(x => x.gate).map(x => x.gate))].join(' | ') || 'none'}`); }
{ const B = [...R.air, ...R.med].filter(x => isBetPick(x.r)), held = B.filter(x => x.gate).length;
  out.M6 = { held, of: B.length };
  ok(held === B.length, `M6 air and one-pair multiway bets stay withheld: ${held} of ${B.length} bet picks (air ${R.air.filter(x => isBetPick(x.r)).length}, one pair ${R.med.filter(x => isBetPick(x.r)).length})`);
  ok(!!untrustedPick({ street: 'turn', toCall: 0, nPlayers: 3, pick: 'bet:9' }), 'M6 a multiway bet with no hand class stays withheld');
  ok(!!untrustedPick({ street: 'turn', toCall: 0, nPlayers: 3, pick: 'bet:9', hclass: 'strong' }), 'M6 a multiway bet with top pair / an overpair stays withheld');
  // gauge v11-mwr (tools/heal/mw-raise-claims-test.js) opened the flop and turn raise with a monster; the river raise stays withheld
  ok(!!untrustedPick({ street: 'river', toCall: 6, nPlayers: 3, pick: 'raise:20', hclass: 'monster' }), 'M6 a multiway river raise stays withheld, even with a monster');
  ok(!untrustedPick({ street: 'flop', toCall: 0, nPlayers: 4, pick: 'bet:9', hclass: 'monster' }), 'M5 a multiway value bet with a set is shown');
  ok(!!untrustedPick({ street: 'river', toCall: 0, nPlayers: 3, pick: 'bet:9', hclass: 'monster', answer: { bluffVsStation: true } }), 'M6 the station-bluff rule still wins'); }
{ // reported, not a gate: what the shown bet gives up against the engine's tougher pool (robust.reg), where that pool would check
  const B = ['M1', 'M2', 'M3', 'M4'].flatMap(id => R[id]).filter(x => isBetPick(x.r) && x.r.robust && x.r.robust.reg && x.r.robust.reg.pick);
  const chk = B.filter(x => !/^bet/.test(x.r.robust.reg.pick)), loss = chk.map(x => x.r.robust.reg.lossBB || 0);
  out.tougher = { of: B.length, wouldCheck: chk.length, meanLossBB: loss.length ? +(loss.reduce((a, b) => a + b, 0) / loss.length).toFixed(2) : 0, maxLossBB: loss.length ? +Math.max(...loss).toFixed(2) : 0 };
  console.log(`     tougher table (reported): it would check ${chk.length} of ${B.length} of these bets; betting there gives up ${out.tougher.meanLossBB} BB on average, ${out.tougher.maxLossBB} BB at most`); }
const jf = arg('json', null);
if (jf) fs.writeFileSync(jf, JSON.stringify({ root, out, arms: Object.fromEntries(Object.entries(R).map(([k, v]) => [k, v.map(x => ({ pick: x.r.pick, lift: +lift(x.r).toFixed(2), hclass: x.hclass, gate: x.gate, reg: x.r.robust && x.r.robust.reg && x.r.robust.reg.pick }))])) }, null, 1));
console.log(`mw-value-claims-test: ${bad ? 'FAILED ' + bad : 'ALL OK'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(bad ? 1 : 0);
