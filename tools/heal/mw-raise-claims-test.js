#!/usr/bin/env node
// Gauge v11-mwr (tools/score/v11-mwr/claims.md, frozen before measuring): multiway value RAISES with a set, facing a bet.
//   R1 flop vs fish+casual, R2 turn vs fish+casual, R3 turn vs two regs: the engine never folds a set and raises it.
//   R4 the gate shows those raises (js/trust-gate.js, with the hand class).   R5 one pair, air, rivers, no class, old reasons stay withheld.
//   node tools/heal/mw-raise-claims-test.js [--root <dir>] [--json out.json]     exit 1 on any failure
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { workerPool } from '../score/v8/lib.js';
import { BOARDS, mk, cards, selfCheck, bestBet, optBB } from '../score/v8/claims.js';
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
// Hero (seat 0) checked, seat 1 bet B BB, seat 2 called. pot = pot before the bet + 2 * bet. Chips, bb = 10.
const ARMS = {
  R1: { street: 'flop', pot0: 90, bet: 60, vs: V('fish', 'casual'), hand: 'strong' },
  R2: { street: 'turn', pot0: 140, bet: 90, vs: V('fish', 'casual'), hand: 'strong' },
  R3: { street: 'turn', pot0: 140, bet: 90, vs: V('reg', 'reg'), hand: 'strong' },
  med: { street: 'flop', pot0: 90, bet: 60, vs: V('fish', 'casual'), hand: 'med' },   // R5, R1 spot
  air: { street: 'flop', pot0: 90, bet: 60, vs: V('fish', 'casual'), hand: 'air' },
  medT: { street: 'turn', pot0: 140, bet: 90, vs: V('fish', 'casual'), hand: 'med' }, // R5, R2 spot
  airT: { street: 'turn', pot0: 140, bet: 90, vs: V('fish', 'casual'), hand: 'air' },
};
const spotOf = (a, x) => {
  const board = x.b.split(' ').slice(0, NB[a.street]).join(' '), st = a.street;
  return { board, spot: mk({ street: st, board, hero: x[a.hand], pot: a.pot0 + 2 * a.bet, toCall: a.bet, currentBet: a.bet, raiseCount: 1, villains: a.vs,
    history: [{ street: st, seat: 0, type: 'check', amount: 0 }, { street: st, seat: 1, type: 'raise', amount: a.bet }, { street: st, seat: 2, type: 'call', amount: a.bet }] }) };
};
const isRaise = (r) => /^raise:/.test(r.pick);
const raiseBest = (r) => (r.options || []).filter(o => o.key.startsWith('raise:')).reduce((m, o) => (!m || o.bb > m.bb ? o : m), null);
const lift = (r) => (raiseBest(r) ? raiseBest(r).bb : -99) - (optBB(r, 'call') ?? 0);
const R = {};
try {
  await Promise.all(Object.entries(ARMS).map(async ([id, a]) => {
    R[id] = await Promise.all(BOARDS.map(async (x, i) => {
      const { board, spot } = spotOf(a, x);
      const r = await answer(spot, 8830000 + i);
      const hclass = handClassOf(cards(x[a.hand]), cards(board));
      return { spot, r, hclass, gate: untrustedPick({ street: a.street, toCall: spot.toCall, nPlayers: a.vs.length + 1, pick: r.pick, answer: r, hclass }) };
    }));
  }));
} finally { pool.close(); }
{ // sanity: the engine sees the bet
  const x = R.R1[0], o = x.r.options.map(o => `${o.key}:${o.bb}`).join(' ');
  console.log('     spot R1[0]:', JSON.stringify({ ...x.spot, board: x.spot.board.join(','), hero: x.spot.hero.join(',') }));
  console.log('     answer R1[0]: pick', x.r.pick, '| options', o);
  const keys = x.r.options.map(o => o.key);
  ok(x.spot.toCall === 60 && x.spot.pot === 210 && keys.includes('fold') && keys.includes('call') && keys.some(k => k.startsWith('raise:')) && !keys.includes('check'), 'the engine sees the bet: toCall 60, pot 210, options fold + call + raise sizes, no check');
}
const tally = (xs) => { const t = {}; for (const x of xs) { const k = String(x.r.pick).split(':')[0]; t[k] = (t[k] || 0) + 1; } return Object.entries(t).map(([k, v]) => `${k} ${v}`).join(', '); };
const out = {};
for (const id of ['R1', 'R2', 'R3']) {
  const folds = R[id].filter(x => x.r.pick === 'fold').length, raises = R[id].filter(x => isRaise(x.r)).length, lifts = R[id].filter(x => lift(x.r) >= 0.5).length, three = id === 'R3';
  out[id] = { folds, raises, lifts };
  ok(folds === 0 && raises >= (three ? 6 : 8) && (three || lifts >= 8), `${id} ${ARMS[id].street}, ${ARMS[id].vs.map(v => v.arch).join(' + ')}: fold ${folds}/12 (need 0), raise ${raises}/12 (need ${three ? 6 : 8})${three ? '' : `, lift >= 0.5 BB in ${lifts}/12 (need 8)`}; picks: ${tally(R[id])}; mean lift ${(R[id].reduce((s, x) => s + lift(x.r), 0) / 12).toFixed(2)} BB`);
}
{ const B = ['R1', 'R2', 'R3'].flatMap(id => R[id]).filter(x => isRaise(x.r)), shown = B.filter(x => !x.gate).length;
  out.R4 = { shown, of: B.length };
  ok(B.length > 0 && shown >= 0.9 * B.length, `R4 the gate shows the value raises: ${shown} of ${B.length} (need 90%); classes ${[...new Set(B.map(x => x.hclass))].join(' ')}; withheld: ${[...new Set(B.filter(x => x.gate).map(x => x.gate))].join(' | ') || 'none'}`); }
{ const P = ['med', 'air', 'medT', 'airT'].flatMap(id => R[id]).filter(x => isRaise(x.r)), held = P.filter(x => x.gate).length;
  out.R5 = { held, of: P.length };
  ok(held === P.length, `R5 one-pair and air raises stay withheld: ${held} of ${P.length} raise picks (med ${R.med.filter(x => isRaise(x.r)).length}, air ${R.air.filter(x => isRaise(x.r)).length}, medT ${R.medT.filter(x => isRaise(x.r)).length}, airT ${R.airT.filter(x => isRaise(x.r)).length})`);
  ok(!!untrustedPick({ street: 'river', toCall: 60, nPlayers: 3, pick: 'raise:200', hclass: 'monster' }), 'R5 a multiway river raise with a monster stays withheld');
  ok(!!untrustedPick({ street: 'river', toCall: 60, nPlayers: 4, pick: 'raise:200', hclass: 'monster' }), 'R5 a 4-way river raise with a monster stays withheld');
  ok(!!untrustedPick({ street: 'turn', toCall: 90, nPlayers: 3, pick: 'raise:300' }), 'R5 a multiway raise with no hand class stays withheld');
  ok(!!untrustedPick({ street: 'turn', toCall: 90, nPlayers: 3, pick: 'raise:300', hclass: 'strong' }), 'R5 a multiway raise with top pair / an overpair stays withheld');
  ok(!!untrustedPick({ street: 'flop', toCall: 60, nPlayers: 3, pick: 'raise:200', hclass: 'air' }), 'R5 a multiway raise with air stays withheld');
  ok(!!untrustedPick({ street: 'turn', toCall: 90, nPlayers: 3, pick: 'raise:300', hclass: 'monster', answer: { bluffVsStation: true } }), 'R5 the station-bluff rule still wins over a monster raise');
  ok(!!untrustedPick({ street: 'turn', toCall: 90, nPlayers: 3, pick: 'raise:300', hclass: 'monster', reason: 'Our model has this hand folding to a bet' }), 'R5 the care-sentence rule still wins over a monster raise');
  ok(!!untrustedPick({ street: 'river', toCall: 60, nPlayers: 2, pick: 'raise:200', hclass: 'monster' }), 'R5 a heads-up river raise stays withheld');
  ok(!!untrustedPick({ street: 'turn', toCall: 0, nPlayers: 3, pick: 'raise:300', hclass: 'monster' }), 'R5 a "raise" with no bet to face (toCall 0) is not opened by the raise rule'); }
const jf = arg('json', null);
if (jf) fs.writeFileSync(jf, JSON.stringify({ root, out, arms: Object.fromEntries(Object.entries(R).map(([k, v]) => [k, v.map(x => ({ pick: x.r.pick, lift: +lift(x.r).toFixed(2), hclass: x.hclass, gate: x.gate }))])) }, null, 1));
console.log(`mw-raise-claims-test: ${bad ? 'FAILED ' + bad : 'ALL OK'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(bad ? 1 : 0);
