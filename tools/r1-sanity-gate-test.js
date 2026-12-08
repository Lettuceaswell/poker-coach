// B-057: the option-value sanity gate (poolbr.js sanityGate). Constructed impossible answers must be caught; real answers on seeded
// decisions are run through it and every failure is listed (a failure means the table answer is withheld at the table).
// Usage: node tools/r1-sanity-gate-test.js [--n=60]
import { sanityGate, brAnswer } from '../js/postflop/poolbr.js';
import { seededDecision, spotFromGame } from './run8-br-lib.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const N = +(process.argv.find(a => a.startsWith('--n='))?.slice(4) || 60);
// ---- constructed: HU, pot 20 BB, hero 50 BB behind, villain 30 BB behind
const spot = { bb: 2, pot: 40, toCall: 0, currentBet: 0, heroSeat: 0, live: [1, 0], stacks: { 0: 50, 1: 30 } };
const opt = (key, bb, hw = 0.5) => ({ key, label: key, bb, lo: bb - hw, hi: bb + hw });
ok(sanityGate(spot, { options: [opt('check', 3), opt('bet:6', 8)] }) === null, 'possible values pass');
ok(/above/.test(sanityGate(spot, { options: [opt('check', 3), opt('bet:6', 51)] }) || ''), 'more than pot + every call (20 + 30) is caught');
ok(/below/.test(sanityGate(spot, { options: [opt('check', -51), opt('bet:6', 1)] }) || ''), 'losing more than his 50 BB behind is caught');
ok(/fold/.test(sanityGate({ ...spot, toCall: 4, currentBet: 4 }, { options: [opt('fold', 2), opt('call', 1)] }) || ''), 'fold not worth 0 is caught');
ok(/number/.test(sanityGate(spot, { options: [opt('check', NaN)] }) || ''), 'NaN is caught');
ok(/band/.test(sanityGate(spot, { options: [{ key: 'check', label: 'check', bb: 3, lo: 4, hi: 5 }] }) || ''), 'a band that misses its value is caught');
// ---- real answers
let n = 0; const fails = []; const t0 = Date.now();
for (let seed = 60000; n < N && seed < 62000; seed++) {
  const d = seededDecision(seed, { seats: [2, 3, 6, 8][seed % 4], street: ['flop', 'turn', 'river'][seed % 3] }); if (!d) continue;
  const sp = spotFromGame(d.game, d.hero), r = brAnswer(sp, { seed: 5, samples: 64, timeBudgetMs: 250 }); n++;
  const why = sanityGate(sp, r); if (why) fails.push(`seed ${seed} ${sp.street} ${sp.live.length}-way pot ${(sp.pot / sp.bb).toFixed(1)}: ${why}`);
}
console.log(`\n${n} seeded answers in ${Math.round((Date.now() - t0) / 1000)} s, ${fails.length} fail the gate (withheld at the table)`);
fails.forEach(f => console.log('  ' + f));
ok(n >= Math.min(N, 40), `answers evaluated: ${n}`);
ok(fails.length === 0, `no real answer fails the gate (${fails.length})`);
if (bad) { console.log(`\n${bad} FAILED`); process.exit(1); }
console.log('\nPASS');
