#!/usr/bin/env node
// Closed-form checks of the exactness oracle (tools/score/v8/brute.js): 4 hand-computed spots (worked numbers in tools/score/v8/SCORE.md).
import { brute } from './score/v8/brute.js';
import { cards } from './score/v8/claims.js';
const board = cards('Kd 8c 4s 2h 9d'), nuts = cards('Ks Kh'), air = cards('Qs Jc'), catcher = cards('Qd Qh'), nutsV = cards('Ac Ad');
const base = { street: 'river', board, heroSeat: 0, bb: 10, sb: 5, rake: { pct: .05, capBB: 8 }, reads: {}, stacks: { 0: 90, 1: 90, 2: 90 } };
let bad = 0; const eq = (n, got, exp) => { const ok = Math.abs(got - exp) < 1e-9; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, got, 'expected', exp); };
const fix = (acts) => () => acts;
// CF1 hero set bets 10 BB into 20, villain (one losing combo) calls 50% / folds 50%: 0.5*19 + 0.5*28 = 23.5; check -> 19
const s1 = { ...base, hero: nuts, pot: 200, toCall: 0, currentBet: 0, raiseCount: 0, live: [0, 1], history: [] };
eq('CF1 bet 10', brute(s1, 'bet:10', { 1: [{ cards: air, w: 1 }] }, fix([{ type: 'call', p: .5 }, { type: 'fold', p: .5 }])), 23.5);
eq('CF1 check', brute(s1, 'check', { 1: [{ cards: air, w: 1 }] }, fix([{ type: 'check', p: 1 }])), 19);
// CF2 hero bluff-catcher faces 10 BB bet into 20 (pot 30); range 50% nuts (hero loses, -10) / 50% air (hero wins 40-2=38, net +28): call 9, fold 0
const s2 = { ...base, hero: catcher, pot: 300, toCall: 100, currentBet: 100, raiseCount: 1, live: [1, 0], history: [{ street: 'river', seat: 1, type: 'raise', amount: 100 }] };
const r2 = { 1: [{ cards: nutsV, w: 1 }, { cards: cards('Js Tc'), w: 1 }] };
eq('CF2 call', brute(s2, 'call', r2, fix([{ type: 'check', p: 1 }])), 9);
eq('CF2 fold', brute(s2, 'fold', r2, fix([{ type: 'check', p: 1 }])), 0);
// CF3 continuation: hero bluff-catcher bets 10 into 20; villain 50% nuts always raises to 30, 50% air always folds. Hero folds the raise (-10); air folds: net +19. EV 0.5*(-10)+0.5*19 = 4.5
const raiser = (view) => (view.cards[0] === nutsV[0] ? [{ type: 'raise', to: 300, p: 1 }] : [{ type: 'fold', p: 1 }]);
eq('CF3 bet 10 then fold to raise', brute({ ...s1, hero: catcher }, 'bet:10', r2, raiser), 4.5);
// CF4 3-player: hero set bets 10 into 20, V1 and V2 each one losing combo, each calls 50%: .25*19 + .5*28 + .25*37.5 = 28.125
const s4 = { ...s1, live: [0, 1, 2] };
eq('CF4 3-way bet 10', brute(s4, 'bet:10', { 1: [{ cards: air, w: 1 }], 2: [{ cards: cards('Td 6c'), w: 1 }] }, fix([{ type: 'call', p: .5 }, { type: 'fold', p: .5 }])), 28.125);
// CF5 (R8-FREEZE-fix; toy9 raise:42 regression class): hero has 20 BB left (stack 20), villain bets 50 BB into 20 and hero can only call 20.
// Villain's uncalled 30 BB goes back to villain: pot 20+50+20 = 90, minus excess 30 -> rake base 60, rake 3. Hero (catcher) vs 50% nuts / 50% air:
// nuts -> -20; air -> hero wins 20+40-3 = 57 (net +37). Call EV = .5x(-20) + .5x37 = 8.5; fold 0. (Old oracle paid hero the excess: 67 net, EV 23.5.)
const s5 = { ...base, hero: catcher, pot: 700, toCall: 500, currentBet: 500, raiseCount: 1, live: [1, 0], stacks: { 0: 20, 1: 90 }, history: [{ street: 'river', seat: 1, type: 'raise', amount: 500 }] };
eq('CF5 short-stack call vs overbet', brute(s5, 'call', r2, fix([{ type: 'check', p: 1 }])), 8.5);
eq('CF5 fold', brute(s5, 'fold', r2, fix([{ type: 'check', p: 1 }])), 0);
{ const { toySpots, makePolicy } = await import('./score/v8/toy.js'); const t = toySpots()[9];
  eq('toy9 raise:42 (engine.js side pots)', +brute(t.spot, 'raise:42', t.ranges, makePolicy(t.policySpec)).toFixed(3), 46.947); }
process.exit(bad ? 1 : 0);
