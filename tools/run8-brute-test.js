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
process.exit(bad ? 1 : 0);
