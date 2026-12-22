// alsoBigHands (js/club-post-leaks.js) and the live draws option.   node tools/score/v19-realhands/also-test.mjs
import { alsoBigHands } from '../../../js/club-post-leaks.js'; import { brAnswer, LIVE_DRAWS } from '../../../js/postflop/poolbr.js';
import { buildSpot, ITEMS } from '../../build-club-post-items.js';
let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
const d = (chosen, pick, o = {}) => ({ street: 'flop', facing: true, need: 0.25, pot: 26, hero: [0, 1], board: [2, 20, 33], players: 2, postLeak: 'club-post-over-fold', br: { chosen, pick, lossBB: 8, pot: 26, chosenHi: 1, pickLo: 5 }, ...o }); // a set of twos/any trips shape below
const set = { hero: [32, 33], board: [34, 2, 17] }; // 10-10 on 10-2-6: a set (card = rank * 4 + suit)
ok(alsoBigHands([d('call', 'raise:28', set), d('raise:15', 'raise:26', set), d('raise:20', 'raise:35', set)])?.n === 3, 'three big hands played too small: said, with the count');
ok(alsoBigHands([d('call', 'raise:28', set), d('raise:15', 'raise:26', set)]) === null, 'two are not enough');
ok(alsoBigHands([1, 2, 3, 4].map(() => d('raise:60', 'raise:26', set))) === null, 'raising too big is not "too small"');
ok(alsoBigHands([1, 2, 3].map(() => d('call', 'raise:28', { ...set, assisted: true }))) === null, 'coach-on decisions never count');
ok(alsoBigHands([1, 2, 3].map(() => d('fold', 'call', set))) === null, 'folds belong to the main sentence');
const it = ITEMS.map(buildSpot), fl = it.find(s => s.street !== 'river'), rv = it.find(s => s.street === 'river');
const a = brAnswer(fl, { seed: 7, samples: 64, draws: LIVE_DRAWS }), b = brAnswer(fl, { seed: 7, samples: 64, draws: LIVE_DRAWS }), c = brAnswer(fl, { seed: 7, samples: 64 });
ok(JSON.stringify(a.options) === JSON.stringify(b.options), 'pooled answer is deterministic for a fixed seed and sample count');
ok(a.options.length === c.options.length && a.options.every(o => o.lo <= o.bb && o.bb <= o.hi) && a.options[0].n > c.options[0].n, 'pooled answer: same menu, value inside its interval, more worlds');
const r1 = brAnswer(rv, { seed: 7, samples: 64 }), r2 = brAnswer(rv, { seed: 7, samples: 64, draws: LIVE_DRAWS }); ok(JSON.stringify(r1.options) === JSON.stringify(r2.options), 'river answers unchanged');
process.exit(bad ? 1 : 0);
