// Gauge v11-leaks, lane 2 (shape): S1 numbers, S2 sizing habit, S3 small pots, B2 what never counts.
//   node tools/score/v11-leaks/shape-test.js     (no browser, exit 0/1)
import { shape, sizing, sawFlop, FLOORS, FLAG_ORDER, FLAG_MAX, RULES } from '../../../js/shape.js';
import { strengthOf } from '../../../js/handclass.js';
import { baseHands, times, sizingPlayer, potsPlayer, plainPlayer, CLASS, cds, hand, bet, call } from './shape-fixtures.js';
let fails = 0; const ok = (c, m) => { if (!c) { console.log('  FAIL ' + m); fails++; } else if (process.env.V) console.log('  ok   ' + m); };
const eq = (a, b, m) => ok(a === b, `${m}: got ${a}, want ${b}`);

// ---- S1: the hand-built fixture. Expected values worked out by hand from shape-fixtures.js baseHands():
// own hands with a known ending: 1,2,3,4,5,6,8,10 (7 = unknown fold street, 9 = coach on, 11 = no showdown field, 12 = 6-max)
// flops seen: 1,2,3,6,8,10 = 6 | played to the end: 1,2,10 = 3 -> 50% | won there: 1,10 = 2 of 3 -> 66.7%
// won after the flop: 1,6,10 = 3 of 6 -> 50% | played (not folded before the flop): 1,2,3,5,6,8,10 = 7; won 1,5,6,10 = 4 -> 57.1%
// average win (20 + 1.5 + 5 + 6) / 4 = 8.125 -> 8.1 BB, pots (42 + 2.5 + 11 + 13) / 4 = 17.125 -> 17.1 BB
// average loss (15 + 4 + 3) / 3 = 7.33 -> 7.3 BB, pots (31 + 12 + 9) / 3 = 17.33 -> 17.3 BB
// his own postflop bets + raises: hand 1 (2), hand 6 (1) = 3; calls: hand 1 (1), hand 2 (3), hand 3 (1) = 5 -> 0.6 (n 8)
//   (hand 9's bet is assisted, hand 10's call is withheld, checks and folds are neither)
// money, hands 1-10 (10 hands): shown down by him 1,2,9,10 = 20 - 15 + 50 + 6 = 61 -> +610 BB per 100;
//   the rest -4 -1 +1.5 +5 -1 -3 = -2.5 -> -25 BB per 100. Both are per 100 of ALL 10 hands, so together 58.5 / 10 -> +585
const WANT = { aggression: [0.6, 8], wtsd: [50, 6], wsd: [66.7, 3], wwsf: [50, 6], potsWon: [57.1, 7], avgWon: [8.1, 4], avgLost: [7.3, 3], sdBB100: [610, 10], nsdBB100: [-25, 10], bb100: [585, 10] };
{
  const S = shape(baseHands());
  for (const [k, [v, n]] of Object.entries(WANT)) {
    eq(S.numbers[k].raw, v, `S1 base ${k}`); eq(S.numbers[k].n, n, `S1 base ${k} n`);
    ok(S.numbers[k].enough === false && S.numbers[k].value === null && S.numbers[k].floor > n, `S1 base ${k} reads too few under its floor (${S.numbers[k].floor})`);
  }
  eq(S.numbers.avgWon.pot, 17.1, 'S1 average pot won (pot size)'); eq(S.numbers.avgLost.pot, 17.3, 'S1 average pot lost (pot size)');
  eq(S.counts.unknown, 2, 'S1 unknown hands (7 and 11) not guessed'); eq(S.counts.helped, 1, 'S1 coach-on hand left out'); eq(S.hands, 11, 'S1 club hands only');
  eq(S.flags.length, 0, 'S1 no flag under the floors');
  eq(sawFlop(baseHands()[6]), null, 'S1 old folded hand with a board and no fold in the record = unknown');
  // the same hands ten times: every floor is met, values unchanged, n ten times
  const T = shape(times(baseHands, 10));
  for (const [k, [v, n]] of Object.entries(WANT)) { eq(T.numbers[k].value, v, `S1 x10 ${k}`); eq(T.numbers[k].n, n * 10, `S1 x10 ${k} n`); ok(T.numbers[k].enough, `S1 x10 ${k} enough`); }
  ok(Math.abs(T.numbers.sdBB100.value + T.numbers.nsdBB100.value - 585) < 0.11, 'S1 with + without showdown = the win rate of those hands (585)');
}
// floors are stated
for (const k of ['aggression', 'flops', 'showdowns', 'played', 'pots', 'hands', 'sizing']) ok(FLOORS[k] > 0, `floor ${k} stated`);

// ---- S2: sizing habit ----
for (const [k, [c, b]] of Object.entries(CLASS)) eq(strengthOf(cds(c), cds(b)), k, `S2 fixture class ${k}`);
{
  const seeds = Array.from({ length: 10 }, (_, i) => 4100 + i);
  const pl = seeds.map(s => shape(sizingPlayer('planted', 200, s))), rd = seeds.map(s => shape(sizingPlayer('random', 200, s)));
  const hit = pl.filter(S => S.flagsAll.some(f => f.id === 'size-tells')).length, fa = rd.filter(S => S.flagsAll.some(f => f.id === 'size-tells')).length;
  ok(hit >= 9, `S2 planted flagged in ${hit}/10 (needs >= 9)`); ok(fa <= 1, `S2 random flagged in ${fa}/10 (needs <= 1)`);
  // wider look, reported: 200 more seeds each
  let h2 = 0, f2 = 0; for (let s = 0; s < 200; s++) { if (sizing(sizingPlayer('planted', 200, 9000 + s)).flagged) h2++; if (sizing(sizingPlayer('random', 200, 9000 + s)).flagged) f2++; }
  ok(f2 <= 10, `S2 random over 200 seeds flagged ${f2} (<= 5%)`); ok(h2 >= 190, `S2 planted over 200 seeds flagged ${h2}`);
  // under 40 bets with a pair or better: nothing, however strong the habit
  const few = sizingPlayer('planted', 300, 77).filter(h => ['weak', 'medium', 'strong', 'veryStrong', 'monster'].includes(strengthOf(h.cards, h.decisions[0].board))).slice(0, 39);
  const Sf = shape(few); ok(Sf.sizing.n === 39 && !Sf.sizing.enough && !Sf.sizing.flagged && Sf.sizing.rho === null && !Sf.flagsAll.some(f => f.id === 'size-tells'), 'S2 39 bets: nothing shows');
  const one = sizing(sizingPlayer('planted', 200, 4100)), two = sizing(sizingPlayer('planted', 200, 4100));
  ok(one.rho === two.rho && one.p === two.p, 'S2 same hands, same answer (seeded noise test)');
  // assisted and auto bets are never read
  const as = sizingPlayer('planted', 200, 4100); for (const h of as) h.decisions[0].assisted = true;
  eq(sizing(as).n, 0, 'S2 assisted bets never counted');
  console.log(`  S2: planted ${hit}/10 (and ${h2}/200), random ${fa}/10 (and ${f2}/200); planted rho ${pl.map(S => S.sizing.rho).join(' ')}; random rho ${rd.map(S => S.sizing.rho).join(' ')}`);
}

// ---- S3: wins small pots, loses the big ones ----
{
  let lose = 0, win = 0; const N = 10;
  for (let s = 0; s < N; s++) {
    const L = shape(potsPlayer(200, 600 + s, { p: 0.6, winBB: 3, lossBB: 8 })), W = shape(potsPlayer(200, 600 + s, { p: 0.6, winBB: 8, lossBB: 3 }));
    if (s === 0) { eq(L.numbers.potsWon.value, 60, 'S3 loser pots won %'); eq(W.numbers.potsWon.value, 60, 'S3 winner pots won %'); ok(L.counts.playedNet < 0 && W.counts.playedNet > 0, 'S3 loser loses, winner wins'); }
    if (L.flagsAll.some(f => f.id === 'small-pots')) lose++; if (W.flagsAll.some(f => f.id === 'small-pots')) win++;
  }
  ok(lose === N, `S3 loser at 60% pots won flagged ${lose}/${N}`); ok(win === 0, `S3 winner at 60% pots won flagged ${win}/${N} (needs 0)`);
  ok(!shape(potsPlayer(99, 600)).flags.length, 'S3 under 100 played hands: no flag');
  // a small loser whose losses are about the size of his wins is not "loses the big ones"
  ok(!shape(potsPlayer(200, 601, { p: 0.5, winBB: 5, lossBB: 5.6 })).flagsAll.some(f => f.id === 'small-pots'), 'S3 even pots, small loser: not flagged');
  console.log(`  S3: loser flagged ${lose}/${N}, winner flagged ${win}/${N}`);
}

// ---- the other flags, each with its floor ----
{
  const has = (S, id) => S.flagsAll.some(f => f.id === id);
  ok(shape(plainPlayer(1)).flags.length === 0, `healthy player: no flags (got ${shape(plainPlayer(1)).flags.map(f => f.id)})`);
  ok(has(shape(plainPlayer(2, { agg: 0.6 })), 'low-aggression'), 'low aggression flagged at 0.6');
  ok(!has(shape(plainPlayer(2, { agg: 0.6, flops: 99 })), 'low-aggression'), 'low aggression: nothing under 100 actions');
  ok(!has(shape(plainPlayer(2, { agg: 1.9 })), 'low-aggression'), 'aggression 1.9 not flagged');
  ok(has(shape(plainPlayer(3, { toSd: 0.4, sdWin: 0.4 })), 'calls-down-light'), 'calls down light flagged (40% to showdown, 40% won)');
  ok(!has(shape(plainPlayer(3, { toSd: 0.4, sdWin: 0.56 })), 'calls-down-light'), 'many showdowns but winning them: not flagged');
  ok(!has(shape(plainPlayer(3, { toSd: 0.4, sdWin: 0.4, flops: 90 })), 'calls-down-light'), 'calls down light: nothing under 100 flops');
  ok(has(shape(plainPlayer(4, { toSd: 0.12 })), 'folds-easily'), 'folds too easily flagged at 12% to showdown');
  ok(!has(shape(plainPlayer(4, { toSd: 0.2 })), 'folds-easily'), '20% to showdown on 200 flops: inside the noise, not flagged');
  // row 38: strong hand, a caller in the hand, the table answer bet bigger and it cost over 0.5 BB
  const vb = (small) => hand(5, 20, { cards: 'Kh Ac', decisions: [bet('flop', small ? 33 : 75, { size: small ? 4 : 9, cp: 1, strength: 'strong', br: { pick: 'bet:9', chosen: small ? 'bet:4' : 'bet:9', lossBB: small ? 1.4 : 0, live: [3], posterior: { 3: { fish: 0.5, bigfish: 0.2, reg: 0.3 } } } })] });
  const mk = (k, n) => Array.from({ length: n }, (_, i) => vb(i < k));
  ok(has(shape(mk(16, 24)), 'value-small'), 'value bets too small flagged (16 of 24)');
  ok(!has(shape(mk(15, 19)), 'value-small'), 'value bets: nothing under 20');
  ok(!has(shape(mk(6, 24)), 'value-small'), 'value bets 6 of 24: not flagged');
  const noCp = mk(16, 24); for (const h of noCp) delete h.decisions[0].cp;
  ok(shape(noCp).value.n === 0, 'B2 value flag reads graded vs-this-table decisions only');
}
// ---- what he is shown: at most three flags, money-backed first; every flag has a next-time line; wording matches the count ----
{
  const all = [];
  for (let i = 0; i < 150; i++) { const sd = i < 66, win = sd ? i < 24 : i < 136; all.push(hand(sd ? (win ? 4 : -14) : (win ? 3 : -5), sd ? 30 : 8, { showdown: sd, folded: !sd && !win, foldStreet: !sd && !win ? 'turn' : null, decisions: [call('flop')] })); }
  for (const h of sizingPlayer('planted', 100, 4100)) { if (h.folded) { h.folded = false; h.showdown = true; delete h.foldStreet; } all.push(h); }
  for (let i = 0; i < 24; i++) all.push(hand(5, 20, { cards: 'Kh Ac', decisions: [bet('flop', i < 16 ? 33 : 75, { size: i < 16 ? 4 : 9, cp: 1, strength: 'strong', br: { pick: 'bet:9', chosen: i < 16 ? 'bet:4' : 'bet:9', lossBB: i < 16 ? 1.4 : 0, live: [3], posterior: { 3: { fish: 0.5, bigfish: 0.2, reg: 0.3 } } } })] }));
  const S = shape(all);
  eq(S.flagsAll.map(f => f.id).join(), 'value-small,small-pots,calls-down-light,size-tells,low-aggression', 'five flags fire, in the fixed order');
  eq(S.flags.map(f => f.id).join(), 'value-small,small-pots,calls-down-light', 'only the top three are shown');
  ok(FLAG_MAX === 3 && FLAG_ORDER.length === 6, 'flag order and cap stated');
  const words = (t) => t.trim().split(/\s+/).length;
  const every = [S, shape(plainPlayer(4, { toSd: 0.12 }))].flatMap(x => x.flagsAll);
  eq(new Set(every.map(f => f.id)).size, 6, 'all six flags seen');
  for (const f of every) ok(f.next && words(f.next) <= 12 && /\.$/.test(f.next), `next-time line for ${f.id} is 12 words or fewer (${f.next ? words(f.next) : 0})`);
  eq(new Set(every.map(f => f.next)).size, 6, 'no next-time line used twice');
  // 150 calls vs 124 bets and raises is "more", not "much more"
  const la = S.flagsAll.find(f => f.id === 'low-aggression');
  eq(la.text, 'You call more than you bet or raise.', 'low aggression wording at 150 calls : 124 bets');
  const text = (b, c) => shape([...Array.from({ length: b }, () => hand(1, 4, { decisions: [bet('flop')] })), ...Array.from({ length: c }, () => hand(1, 4, { decisions: [call('flop')] }))]).flagsAll.find(f => f.id === 'low-aggression');
  eq(text(40, 160).text, 'You call much more than you bet or raise.', 'wording at 160 calls : 40 bets');
  eq(text(260, 240).text, 'You call almost as often as you bet or raise.', 'wording at 240 calls : 260 bets (ratio 1.08, still flagged)');
}
// ---- B2: what never counts ----
{
  const hs = times(baseHands, 10), S0 = shape(hs);
  const drills = [{ id: 'drill-1', pick: 'bet:7', chosen: 'r', street: 'flop' }]; // a drill item is not a hand: no mode, no net
  eq(JSON.stringify(shape([...hs, ...drills]).numbers), JSON.stringify(S0.numbers), 'B2 drill items and 6-max hands change nothing');
  const more = [...hs, ...Array.from({ length: 50 }, () => hand(3, 8, { showdown: true, decisions: [bet('flop', 50, { assisted: true }), call('turn', { assisted: true })] }))];
  const S1 = shape(more);
  for (const k of ['aggression', 'wtsd', 'wsd', 'wwsf', 'potsWon', 'avgWon', 'avgLost']) eq(JSON.stringify([S1.numbers[k].value, S1.numbers[k].n]), JSON.stringify([S0.numbers[k].value, S0.numbers[k].n]), `B2 coach-on hands leave ${k} unchanged`);
  const auto = [...hs, ...Array.from({ length: 50 }, () => hand(-1, 4, { folded: true, foldStreet: 'preflop', board: '', decisions: [{ street: 'preflop', chosen: 'f', auto: true }] }))];
  eq(shape(auto).numbers.aggression.n, S0.numbers.aggression.n, 'B2 auto-folds never counted as his choices');
  const wh = [...hs, hand(2, 9, { showdown: true, decisions: [bet('river', 60, { withheld: 1 }), call('turn', { withheld: 1 })] })];
  eq(shape(wh).numbers.aggression.n, S0.numbers.aggression.n, 'B2 withheld decisions never counted');
}
// ---- B2 (leaks3): the too-few card says when the coach being on is why ----
{
  const { shapeBlockHTML } = await import('../../../js/shape-ui.js');
  const asst = (k) => Array.from({ length: k }, () => hand(3, 8, { showdown: true, decisions: [bet('flop', 50, { assisted: true })] }));
  const own = Array.from({ length: 5 }, () => hand(2, 6, { showdown: true, decisions: [bet('flop', 50)] }));
  const h1 = shapeBlockHTML([...asst(40), ...own]);
  ok(/data-shape-soon/.test(h1), 'B2 the too-few card is showing');
  ok(h1.includes(`data-shape-helped>40 of your last 45 hands didn't count: the coach's pick was on screen.`), 'B2 card names the 40 hands the coach was on');
  ok(!/data-shape-helped/.test(shapeBlockHTML(own)), 'B2 no coach-on hands: no notice');
  // numbers all met their floors: no card, so no notice (the small note line still counts them)
  const full = [...times(() => plainPlayer(1), 1), ...asst(3)];
  const hf = shapeBlockHTML(full); ok(!/data-shape-soon/.test(hf) && !/data-shape-helped/.test(hf), 'B2 no card, no notice');
  eq(shapeBlockHTML([]), '', 'B2 no hands: no block');
}
// ---- leaks3 review fixes: the three numbers on the coach-on card add up; the shown range and the flag are one source ----
{
  const { shapeBlockHTML } = await import('../../../js/shape-ui.js');
  const hs = [...Array.from({ length: 40 }, () => hand(3, 8, { showdown: true, decisions: [bet('flop', 50, { assisted: true })] })), ...baseHands().filter(h => h.mode)];
  const S = shape(hs), html = shapeBlockHTML(hs);
  eq(S.hands, 51, 'coach-on card: 51 hands'); eq(S.counts.helped, 41, 'coach-on card: 41 had the coach on'); eq(S.counts.unknown, 2, 'coach-on card: 2 ending unknown'); eq(S.counts.counted, 8, 'coach-on card: 8 counted');
  eq(S.counts.helped + S.counts.unknown + S.counts.counted, S.hands, 'coach-on card: counted + coach on + unknown = all hands');
  const soon = /data-next-num="(\w+)"[^>]*>[^<]*You have (\d+) so far/.exec(html);
  ok(soon && +soon[2] === S.numbers[soon[1]].n && +soon[2] <= S.counts.counted, `coach-on card: "You have ${soon && soon[2]} so far" is the nearest number's own count and at most the 8 that count`);
  ok(!['sdBB100', 'nsdBB100', 'bb100'].includes(soon && soon[1]), 'coach-on card: a money-per-100 number never names the card');
  ok(html.includes('41 of your last 51 hands') && html.includes('· 8 counted ·') && html.includes('2 older hands not counted'), 'coach-on screen: 41 of 51 / 8 counted / 2 older all print');
}
{ // one source: the range shown under a number IS the bar the flag uses. n is large so the noise test does not hide the edge.
  const mk = (flops, sd, sdWon) => { const out = []; for (let i = 0; i < flops; i++) { const s = i < sd; out.push(hand(s ? (i < sdWon ? 4 : -4) : -1, 10, { showdown: s, folded: !s, foldStreet: s ? null : 'turn', decisions: [call('flop')] })); } return out; };
  const N = 20000, has = (S, id) => S.flagsAll.some(f => f.id === id);
  const rg = shape(mk(100, 30, 15)).numbers; // the shown ranges
  eq(rg.wtsd.range.hi, Math.round(RULES.wtsdHigh * 100), 'range top of went-to-showdown is the flag bar'); eq(rg.wtsd.range.lo, Math.round(RULES.wtsdEdgeLo * 100), 'range bottom of went-to-showdown is the folds-easily bar'); eq(rg.wsd.range.lo, Math.round(RULES.wsdLow * 100), 'won-at-showdown range is the flag bar');
  const hi = rg.wtsd.range.hi / 100, lo = rg.wtsd.range.lo / 100, wl = rg.wsd.range.lo / 100;
  for (const [p, want] of [[hi - 0.01, false], [hi, false], [hi + 0.001, true], [hi + 0.01, true]]) {
    const S = shape(mk(N, Math.round(p * N), Math.round(0.4 * p * N))), v = S.numbers.wtsd.value; // won at showdown 40%: under its bar
    eq(has(S, 'calls-down-light'), want, `went to showdown ${v}% (range ${rg.wtsd.range.lo} to ${rg.wtsd.range.hi}%): calls-down-light ${want ? 'fires' : 'quiet'}`);
    eq(v > rg.wtsd.range.hi, want, `went to showdown ${v}%: outside the shown top is the same as the flag`);
  }
  for (const [p, want] of [[lo + 0.01, false], [lo, false], [lo - 0.01, true], [lo - 0.02, true]]) {
    const S = shape(mk(N, Math.round(p * N), Math.round(0.5 * p * N))), v = S.numbers.wtsd.value;
    eq(has(S, 'folds-easily'), want, `went to showdown ${v}%: folds-easily ${want ? 'fires' : 'quiet'}`);
    eq(v < rg.wtsd.range.lo, want, `went to showdown ${v}%: outside the shown bottom is the same as the flag`);
  }
  const sd = Math.round(0.35 * N);
  for (const [p, want] of [[wl + 0.01, false], [wl, false], [wl - 0.001, true], [wl - 0.01, true]]) {
    const S = shape(mk(N, sd, Math.round(p * sd))), v = S.numbers.wsd.value;
    eq(has(S, 'calls-down-light'), want, `won at showdown ${v}% (range ${rg.wsd.range.lo}% or more) with 35% to showdown: calls-down-light ${want ? 'fires' : 'quiet'}`);
    eq(v < rg.wsd.range.lo, want, `won at showdown ${v}%: outside the shown range is the same as the flag`);
  }
  ok(!has(shape(mk(N, Math.round(0.35 * N), Math.round(0.6 * 0.35 * N))), 'calls-down-light'), 'a big showdown share with 60% won there: outside the first range, no flag (the flag needs both)');
}
console.log(`shape-test: ${fails ? fails + ' FAIL' : 'all pass'}`);
process.exit(fails ? 1 : 0);
