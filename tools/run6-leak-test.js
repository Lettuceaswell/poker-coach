// Leak sentences + key scheme (VAL-PT-003). Run: node tools/run6-leak-test.js
const hist = { hands: [], orbit: 1, leaks: {
  'river first to act|too passive': { key: 'river first to act|too passive', label: 'river first to act: too passive', n: 7, cost: 5.25, ev: 3.4, last: 1 },
  'flop first to act|too aggressive': { key: 'flop first to act|too aggressive', label: 'flop first to act: too aggressive', n: 3, cost: 2, ev: 0, last: 1 },
  'turn facing a bet|too passive': { key: 'turn facing a bet|too passive', label: 'x', n: 4, cost: 3, ev: 1.2, last: 1 },
  'CO first in|too loose': { key: 'CO first in|too loose', label: 'x', n: 2, cost: 1.9, ev: 0, last: 1 },
} };
globalThis.localStorage = { _: { 'poker-coach-history-v1': JSON.stringify(hist) }, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = v; } };
const H = await import('../js/history.js');
const W = await import('../js/leak-words.js');
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('FAIL:', m); } };
const eq = (a, b, m) => ok(a === b, `${m}\n   got:  ${a}\n   want: ${b}`);
const S = (key) => W.leakSentence({ key });

// every key shape x dir
const exp = {
  'river first to act|too passive': 'On the river, when no one has bet, you check where the solver bets.',
  'flop first to act|too aggressive': 'On the flop, when no one has bet, you bet where the solver checks.',
  'river acting first|too passive': 'On the river, when you act first, you check where the solver bets.',
  'turn acting first|too aggressive': 'On the turn, when you act first, you bet where the solver checks.',
  'flop checked to|too passive': 'On the flop, when no one has bet, you check where the solver bets.',
  'flop checked to|too aggressive': 'On the flop, when no one has bet, you bet where the solver checks.',
  'river facing a bet|too passive': 'On the river, facing a bet, you call where the solver raises.',
  'turn facing a bet|too aggressive': 'On the turn, facing a bet, you raise where the solver calls or checks.',
  'flop facing a bet|too loose': 'On the flop, facing a bet, you call with hands the solver folds.',
  'flop facing a bet|too tight': 'On the flop, facing a bet, you fold hands the solver plays.',
  'CO first in|too loose': 'In the cutoff when it folds to you, you play hands the solver folds.',
  'BB vs open|too tight': 'In the big blind against a raise, you fold hands the solver plays.',
  'BB vs limpers|too passive': 'In the big blind against limpers, you call or check where the solver raises.',
  'SB vs 3-bet|too aggressive': 'In the small blind against a 3-bet, you raise where the solver calls or checks.',
};
for (const [k, v] of Object.entries(exp)) eq(S(k), v, k);
for (const k of Object.keys(exp)) if (/^(flop|turn|river) (first to act|checked to|acting first)/.test(k)) ok(!/call or check where the solver raises/.test(S(k)) && !/call/.test(S(k)), `unfaced never says call: ${k}`);
for (const k of Object.keys(exp)) if (/checked to|first to act/.test(k)) ok(!/act first/.test(S(k)), `"act first" only for acting first: ${k}`);

// spotOf over decisions
const sp = (d) => H.spotOf(d);
eq(sp({ street: 'river', facing: true, firstAct: false }), 'river facing a bet', 'spot facing');
eq(sp({ street: 'river', facing: false, firstAct: true }), 'river acting first', 'spot first');
eq(sp({ street: 'flop', facing: false, firstAct: false }), 'flop checked to', 'spot checked to');
eq(sp({ street: 'flop', facing: false }), 'flop first to act', 'spot legacy decision without firstAct');
eq(sp({ street: 'preflop', pos: 'BB', sit: 'vs open' }), 'BB vs open', 'spot preflop');
eq(sp({ street: 'preflop', pos: 'BB' }), 'BB', 'spot preflop no sit');

// leakOf: IP check where solver bets
const mix = [{ t: 'c', freq: 0.02 }, { t: 'r', freq: 0.98 }]; // HEAL B-255: under 3% = outside the mix (a 5% play is in the mix: Fine, no leak)
const l1 = H.leakOf({ street: 'river', pos: 'BTN', chosen: 'c', quality: 'solved', facing: false, firstAct: false, mix, values: [0, 2] });
eq(l1.key, 'river checked to|too passive', 'leakOf checked-to key'); eq(S(l1.key), 'On the river, when no one has bet, you check where the solver bets.', 'sentence');
const l2 = H.leakOf({ street: 'river', pos: 'BB', chosen: 'c', quality: 'solved', facing: false, firstAct: true, mix, values: [0, 2] });
eq(l2.key, 'river acting first|too passive', 'leakOf acting-first key');
const l3 = H.leakOf({ street: 'turn', pos: 'BB', chosen: 'c', quality: 'solved', facing: true, firstAct: false, mix: [{ t: 'f', freq: 0.1 }, { t: 'c', freq: 0.02 }, { t: 'r', freq: 0.88 }] });
eq(l3.key, 'turn facing a bet|too passive', 'leakOf facing key'); eq(S(l3.key), 'On the turn, facing a bet, you call where the solver raises.', 'facing sentence');
eq(H.leakOf({ street: 'river', chosen: 'c', quality: 'solved', facing: false, mix, values: [0, 2] }).key, 'river first to act|too passive', 'legacy-shaped decision keeps the legacy key');

// old-format history: keys still stored, render, totals preserved after new leaks are added
const before = Object.values(H.history.leaks).reduce((a, l) => [a[0] + l.n, a[1] + l.cost, a[2] + (l.ev || 0)], [0, 0, 0]);
ok(before[0] === 16, 'fixture totals n=16');
for (const l of Object.values(H.history.leaks)) ok(W.leakSentence(l) && !/undefined|first to act/.test(W.leakSentence(l)), `old key renders: ${l.key}`);
// VAL-PT-004 migration (history.migrateEv) sets the unverifiable stored BB price aside at load: shown as not priced, old total kept in evRaw
eq(W.leakCost(H.history.leaks['river first to act|too passive']), '7 times, not yet priced in BB', 'old leak cost line (unverifiable BB price set aside)');
H.addLeak(l1); H.addLeak(l2); H.addLeak(l3);
const L = H.history.leaks;
eq(L['river first to act|too passive'].n, 7, 'old key n preserved'); eq(L['river first to act|too passive'].evRaw, 3.4, 'old key ev kept as evRaw'); eq(L['river first to act|too passive'].ev, 0, 'old unverified BB price not displayed');
const after = Object.values(L).reduce((a, l) => [a[0] + l.n, a[1] + l.cost, a[2] + (l.ev || 0)], [0, 0, 0]);
eq(after[0], before[0] + 3, 'total n = old + new'); ok(Math.abs(after[1] - before[1] - (l1.cost + l2.cost + l3.cost)) < 1e-9, 'total cost = old + new');
eq(H.topLeaks(20).length, Object.keys(L).length, 'no leak dropped from topLeaks');
console.log(`run6-leak-test: ${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
