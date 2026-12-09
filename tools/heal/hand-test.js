// HEAL W1-HAND gate: js/handclass.js, the one hand classifier (B-196, B-110, B-141, B-145, B-168, B-206, B-227, B-239, B-226).
// Every expected answer below was written by hand from the 7 cards (the made hand is spelled out in the comment) BEFORE running.
// Usage: node tools/heal/hand-test.js
import * as H from '../../js/handclass.js';
import { handWords } from '../../js/size-lesson.js';
import { evalHand, category } from '../../js/cards.js';
import { handClassOf } from '../../js/club-post-leaks.js';

let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL', m); } };
const card = (s) => '23456789TJQKA'.indexOf(s[0]) * 4 + 'shdc'.indexOf(s[1]);
const cs = (s) => s.split(' ').map(card);

// [hero, board, strength, name, plays?, note]
const T = [
  // ---- the four named repros (B-196)
  ['6s 2h', '6d Qd Kd 9c Kc', 'weak', 'a pair of sixes, plus the kings on the board (two pair)', false, 'K K 6 6 + Q: his pair of sixes is the bottom of Q 9 6 (the kings are shared)'],
  ['2h 2s', 'Qs 4s 4d 7d', 'weak', 'a pair of twos, plus the fours on the board (two pair)', false, '4 4 2 2 + Q'],
  ['2h 2s', '5c Td 6h Jc Jd', 'weak', 'a pair of twos, plus the jacks on the board (two pair)', false, 'J J 2 2 + T'],
  ['2h 2s', '4c 4d 7h', 'weak', 'a pair of twos, plus the fours on the board (two pair)', false, '4 4 2 2 + 7'],
  // ---- two pair that uses the board's pair: rated by HIS pair among the unpaired board cards (overseer review)
  ['Ks Qh', 'Kd 7c 7h 2s', 'strong', 'a pair of kings, plus the sevens on the board (two pair)', false, 'K K 7 7 + Q: top pair, Q kicker, board pair shared'],
  ['Ks 3h', 'Kd 7c 7h 2s', 'medium', 'a pair of kings, plus the sevens on the board (two pair)', false, 'K K 7 7 + 3: top pair, weak kicker'],
  ['Qh 3d', 'Ks Kc Ah Qs', 'medium', 'a pair of queens, plus the kings on the board (two pair)', false, 'K K Q Q + A: queens are second of A Q'],
  ['5d 3h', '5c Js Jd 9s', 'medium', 'a pair of fives, plus the jacks on the board (two pair)', false, 'J J 5 5 + 9: fives are second of 9 5'],
  ['9d 9h', '5s 5c 2d', 'strong', 'a pair of nines, plus the fives on the board (two pair)', false, '9 9 5 5 + 2: overpair to the unpaired 2'],
  ['9d 3h', 'Ks Kc 9s Jd 2h', 'medium', 'a pair of nines, plus the kings on the board (two pair)', false, 'K K 9 9 + J: nines are second of J 9 2'],
  ['9d 3h', 'Ks Kc 9s Jd Qh', 'weak', 'a pair of nines, plus the kings on the board (two pair)', false, 'K K 9 9 + Q: nines are bottom of Q J 9'],
  // ---- board plays (B-110)
  ['Qh Jd', 'Ks Qs 9s 7s 4s', 'nothing', 'queen high, playing the board', true, 'board flush K Q 9 7 4 of spades; his Q J are off-suit'],
  ['As 3h', 'Ks Qs 9s 5s 2d', 'monster', 'flush, ace high', false, 'A K Q 9 5 spades: he holds the ace of the suit'],
  ['3s 2h', 'Ks Qs Js 9s 8s', 'nothing', 'three high, playing the board', true, 'board is a K-high flush; 3s is below every board spade'],
  ['Ts 2h', 'Ks Qs Js 9s 8s', 'monster', 'straight flush, king high', false, '9 T J Q K of spades'],
  ['Kd Qd', 'As 2d 3c 4h 5s', 'nothing', 'king high, playing the board', true, 'wheel A-5 on the board; K Q add nothing'],
  ['6h Kd', 'As 2d 3c 4h 5s', 'monster', 'straight, six high', false, '2 3 4 5 6 beats the wheel and uses his 6'],
  ['9h Kd', '5s 6d 7c 8h 2s', 'monster', 'straight, nine high', false, '5 6 7 8 9, his 9 improves the board straight'],
  ['2d Kc', '5s 6d 7c 8h 9s', 'nothing', 'king high, playing the board', true, '5-9 straight is all board'],
  ['Ah Kd', '9h 9c 9d 4s 2c', 'nothing', 'ace high, trips on the board', true, 'three nines on the board, he only has a kicker'],
  ['Ah Kd', '9h 9c 9d 4s 4c', 'nothing', 'ace high, playing the board', true, 'board full house 9s over 4s'],
  ['Ad 3h', '5s 5c 5d 5h 2c', 'nothing', 'ace high, playing the board', true, 'quads on the board, ace kicker only'],
  ['Ad 3h', 'Ks Kc 6s 6d 2h', 'nothing', 'ace high, two pair on the board', true, 'K K 6 6 + A on the board'],
  ['9d 9h', 'Ks Kc 6s 6d 2h', 'strong', 'a pair of nines, plus the kings on the board (two pair)', false, 'K K 9 9 + 6: his nines replace the board sixes'],
  // ---- sets, trips, boats
  ['7h 7d', '7c Kh 2s', 'veryStrong', 'three sevens (a set)', false, 'pocket sevens + a seven'],
  ['7h 7d', '7c Kh Ks', 'monster', 'full house, sevens over kings', false, 'set + board pair = 7 7 7 K K'],
  ['7h 7d', '7c 7s Kd', 'monster', 'four sevens', false, 'quads'],
  ['9s 2d', '9h 6c 9d', 'strong', 'three nines (trips, weak kicker)', false, 'board pair + one nine: 9 9 9 6 2'],
  ['9s Ad', '9h 6c 9d', 'veryStrong', 'three nines (trips, good kicker)', false, '9 9 9 A 6'],
  // ---- one pair, relative to the board
  ['As Kd', 'Ah 6c 2d', 'strong', 'top pair, good kicker (K)', false, 'pair of aces, K kicker'],
  ['Ad Tc', 'Ah 6c 2d', 'strong', 'top pair, good kicker (10)', false, 'ten is the lowest good kicker'],
  ['As 8d', 'Ah Jc 3d', 'medium', 'top pair, medium kicker (8)', false, 'aces, 8 kicker'],
  ['As 5h', 'Ah Jc 8d', 'medium', 'top pair, weak kicker (5)', false, 'aces, 5 kicker'],
  ['Ks Kd', '9h 6c 2d', 'strong', 'overpair (kings)', false, 'KK over 9 6 2'],
  ['As Ad', 'Ks 9c 2d', 'strong', 'overpair (aces)', false, 'AA over K 9 2'],
  ['9d 9h', 'Ks 7c 2d', 'medium', 'pocket nines (second pair)', false, '99 beats the 7 and 2, loses to the K'],
  ['4d 4h', 'Ks 9c 2d', 'weak', 'pocket fours (third pair)', false, '44 beats only the deuce'],
  ['4d 4h', 'Ks 9c 7d', 'weak', 'pocket fours under the board', false, '44 under K 9 7'],
  ['Jd Ac', 'Ks Jc 5d', 'medium', 'second pair', false, 'pair of jacks, K above'],
  ['Qc 3d', 'Ks Qh 7s 2d', 'medium', 'second pair', false, 'pair of queens, K above'],
  ['5h Ac', 'Ks Jc 5d 2h', 'weak', 'third pair', false, 'fives: K and J above'],
  ['5h Ac', 'Ks Jc 5d', 'weak', 'bottom pair', false, 'fives: lowest card on the board'],
  ['As Td', '9h 6c 9d', 'nothing', 'ace high, board paired', true, 'the nines are the board'],
  ['Qh Th', '8s 3d 2c Kh', 'nothing', 'queen high, king-high board', false, 'no pair at all'],
  ['Ks Qd', '7h 7c 2d', 'nothing', 'king high, board paired', true, 'the sevens are the board'],
  ['7h 2d', 'Ks 9c 4d', 'nothing', 'seven high, king-high board', false, 'nothing'],
  // ---- draws, alone and with a made hand (B-141)
  ['Ah Ks', 'Qh 7h 2c', 'nothing', null, false, 'only two hearts: backdoor at best, no draw'],
  ['Ah 5h', 'Kh 9h 2c', 'draw', 'ace high + nut flush draw', false, 'A 5 K 9 of hearts, four hearts, he has the ace'],
  ['Qh 5h', 'Kh 9h 2c', 'draw', 'queen high + flush draw', false, 'four hearts, ace of hearts is not his'],
  ['Ah 2c', 'Kh 9h 5h', 'draw', 'ace high + nut flush draw', false, 'board has three hearts, his ace makes four'],
  ['Ac Qd', 'Kh 9h 5h 2h', 'nothing', 'ace high', false, 'four hearts on the board, none in his hand: no draw'],
  ['9c 8d', '7h 6s 2c', 'draw', 'nine high + open-ended straight draw', false, '5 or 10 completes'],
  ['9c 8d', '7h 5s 2c', 'draw', 'nine high + gutshot', false, 'only a 6 completes'],
  ['Ac 2d', '9h 8s 7c 6d', 'nothing', 'ace high', false, 'the 5 or 10 completes for the board too: not his draw'],
  ['9h 8h', '7h 6d 2h Kc Js', 'nothing', 'nine high, king-high board', false, 'river: no draws left to name'],
  ['9h 8h', '7h 6d 2h', 'draw', 'nine high + flush draw + open-ended straight draw', false, 'combo draw: 9h 8h 7h 2h and 6-7-8-9'],
  ['Ah 7h', 'Kh 7c 2h', 'medium', 'second pair + nut flush draw', false, 'B-141: pair of sevens (K above) plus the nut flush draw'],
  ['Ah 9h', 'Ac 7h 2h', 'medium', 'top pair, medium kicker (9) + nut flush draw', false, 'aces + A 9 7 2 of hearts'],
  ['9h 8h', '9c 7h 6h', 'medium', 'top pair, medium kicker (8) + flush draw + open-ended straight draw', false, 'nines, 8 kicker, 4 hearts, 6-7-8-9'],
  // ---- made straights and flushes, with his cards
  ['9c 8d', '7h 6s 5c', 'monster', 'straight, nine high', false, '5 6 7 8 9'],
  ['Ah 5h', 'Kh 9h 2h', 'monster', 'flush, ace high', false, 'five hearts'],
  ['Kd 6h', 'Ks 6c 2d', 'veryStrong', 'two pair, kings and sixes', false, 'both his cards pair the board'],
  ['Kd Kh', '7s 7c 2d', 'strong', 'a pair of kings, plus the sevens on the board (two pair)', false, 'K K 7 7: pocket pair over the board pair'],
];
for (const [h, b, st, name, plays, note] of T) {
  const c = H.classify(cs(h), cs(b));
  const tag = `${h} on ${b} (${note})`;
  ok(c.strength === st, `${tag}: strength ${c.strength}, want ${st}`);
  if (name != null) ok(c.name === name, `${tag}: name "${c.name}", want "${name}"`);
  ok(c.plays === plays, `${tag}: plays ${c.plays}, want ${plays}`);
  ok(!/\b(medium) two pair/.test(c.name), `${tag}: no "medium" two pair`);
}
ok(H.classify(cs('6s 2h'), cs('6d Qd Kd 9c Kc')).fragile === true, 'two pair under the board pair is fragile');
ok(H.classify(cs('Ks Qh'), cs('Kd 7c 7h 2s')).fragile === false && H.classify(cs('Ks Qh'), cs('Kd 7c 7h 2s')).strength === 'strong', 'top pair + board pair is strong, not fragile');
ok(H.classify(cs('Kd Kh'), cs('7s 7c 2d')).fragile === false, 'pocket pair over the board pair is not');
ok(H.classify(cs('9h 8h'), cs('7h 6d 2h')).combo === true && H.classify(cs('Ah 5h'), cs('Kh 9h 2c')).combo === false, 'combo flag');
ok(H.classify(cs('9c 8d'), cs('7h 6s 2c')).outs === 8, 'open-ender has 8 outs');
ok(H.classify(cs('Ah 5h'), cs('Kh 9h 2c')).outs === 9, 'flush draw has 9 outs');

// ---- the old naming path is gone (B-196, V1)
for (const [h, b] of [['6s 2h', '6d Qd Kd 9c Kc'], ['2h 2s', 'Qs 4s 4d 7d'], ['2h 2s', '5c Td 6h Jc Jd'], ['2h 2s', '4c 4d 7h']]) {
  const w = handWords(cs(h), cs(b));
  ok(/^a pair of \w+, plus the \w+ on the board \(two pair\)$/.test(w) && !/pocket|under the board/.test(w), `size-lesson handWords("${h}" on ${b}) = "${w}"`);
  const c = H.classify(cs(h), cs(b));
  ok(/board pair$/.test(c.short) && c.short.length <= 20 && c.box.length <= 15 && !/two pair/.test(c.short + c.box), `short forms show HIS pair, not two pair: "${c.short}" / "${c.box}"`);
}

// ---- short forms (B-227)
ok(H.shortPhrase('pocket fours under the board') === 'pocket 4s', 'chip: pocket 4s');
ok(H.shortPhrase('pocket nines (second pair)') === 'pocket 9s', 'chip: pocket 9s');
ok(H.shortPhrase('pocket queens under the board') === 'pocket queens', 'chip: pocket queens');
ok(H.shortPhrase('top pair, good kicker (K)') === 'top pair', 'chip: top pair');
ok(H.shortPhrase('a pair of sixes, plus the kings on the board (two pair)') === '6s + board pair', 'chip: his pair + board pair');
ok(H.shortPhrase('a pair of kings, plus the sevens on the board (two pair)') === 'kings + board pair' && H.shortPhrase('a pair of kings, plus the sevens on the board (two pair)', 15) === 'pair of kings', 'chip/box: high pair');
ok(H.shortPhrase('two pair, kings and sixes') === 'two pair, K & 6', 'chip: two pair letters');
ok(H.shortPhrase('two pair, tens and fives', 20) === 'two pair, T & 5', 'chip: tens');
ok(H.shortPhrase('Two Pair, Kings & Fives') === 'Two Pair, Kings & Fives', 'card-name words pass through');
ok(H.shortPhrase('second pair + nut flush draw', 15) === 'nut flush draw', 'box keeps the draw');
ok(H.shortPhrase('overpair (kings)', 15) === 'overpair', 'box: overpair');

// ---- preflop words (B-206)
const pf = (s) => H.preflopName(cs(s));
ok(pf('4d 4h') === 'pocket 4s' && pf('Ac Ah') === 'pocket aces' && pf('Kd Kh') === 'pocket kings', 'pocket names');
ok(pf('8s 3s') === '8-3 suited' && pf('5d 2c') === '5-2 offsuit' && pf('Ad Kd') === 'ace-king suited' && pf('Jd Th') === 'jack-ten offsuit', 'suited / offsuit in words');
ok(H.preflopNameOfClass(6 * 13 + 1) === '8-3 suited' && H.preflopNameOfClass(0 * 13 + 3) === '5-2 offsuit' && H.preflopNameOfClass(11 * 13 + 11) === 'pocket kings', 'class index names');
ok(H.startRank(12 * 13 + 12) === 1 && H.startRank(11 * 13 + 11) === 2, 'AA is 1st and KK 2nd of 169');
ok(H.rangeStrengthWords(11 * 13 + 11, 0.18) === 'Pocket kings is the 2nd-best of all 169 starting hands.', `B-168 KK wording: ${H.rangeStrengthWords(11 * 13 + 11, 0.18)}`);
ok(/^8-3 suited is among the strongest 40% of the hands that play here\.$/.test(H.rangeStrengthWords(6 * 13 + 1, 0.4)), 'B-168 mid-range wording');

// ---- one list (B-239) and its old-name bridge
ok(H.STRENGTHS.map(s => s.key).join() === 'nothing,draw,weak,medium,strong,veryStrong,monster', 'the class list');
ok(H.legacyClass('draw') === 'air' && H.legacyClass('weak') === 'medium' && H.legacyClass('veryStrong') === 'monster', 'legacy bridge');
ok(H.classify(cs('As Ks'), []).street === 'preflop' && H.handWords(cs('As Ks'), []) === null, 'preflop: no board words');

// ---- fuzz: invariants on 20k random deals, and the old classifier differs only where it was wrong
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const diffs = {};
for (let i = 0; i < 20000; i++) {
  const d = Array.from({ length: 52 }, (_, k) => k);
  for (let k = 51; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [d[k], d[j]] = [d[j], d[k]]; }
  const nb = 3 + Math.floor(rnd() * 3), hero = d.slice(0, 2), board = d.slice(2, 2 + nb);
  const c = H.classify(hero, board);
  const all = [...hero, ...board];
  if (c.cat !== category(evalHand(all))) { ok(false, `cat mismatch ${hero} ${board}`); break; }
  if (!H.STRENGTH_KEYS.includes(c.strength) || !c.name) { ok(false, `bad class ${hero} ${board}`); break; }
  if (nb === 5 && [4, 5, 6, 8].includes(c.cat) && c.plays !== (evalHand(board) === evalHand(all))) { ok(false, `plays vs board eval ${hero} ${board} ${c.name}`); break; }
  if (c.plays && c.strength !== 'nothing' && c.strength !== 'draw') { ok(false, `plays but ${c.strength}: ${c.name}`); break; }
  if (c.cat >= 4 && !c.plays && c.strength !== 'monster') { ok(false, `made ${c.name} not monster`); break; }
  if (c.cat === 2 && !c.plays && !/^two pair, |\(two pair\)/.test(c.name)) { ok(false, `two pair not named: ${c.name}`); break; }
  if (c.cat === 2 && !c.plays && !c.boardPair && c.strength !== 'veryStrong') { ok(false, `two pair medium: ${c.name}`); break; }
  if (c.short.length > 30 || c.box.length > 22) { ok(false, `short too long: ${c.short} / ${c.box}`); }
  const oldc = handClassOf(hero, board), newc = H.legacyClass(c.strength);
  if (oldc !== newc) { const k = `${oldc}->${newc} (${c.made}${c.plays ? ', board plays' : ''}${c.boardPair ? ', board pair' : ''})`; diffs[k] = (diffs[k] || 0) + 1; }
}
// every difference from the old 4-word class must be one of the known fixes: a board-made hand he adds nothing to (B-110), or a board-paired two pair (B-145)
// weak/medium pair + board pair now maps to medium (the old list said so too); only top-pair/overpair + board pair stays strong
// plus trips with a weak kicker, which the old list called monster and the new list calls strong (a set or a good kicker stays very strong)
const known = (k) => /board plays/.test(k) || /two pair.*board pair/.test(k) || /^monster->strong \(three of a kind\)/.test(k);
const unknown = Object.keys(diffs).filter(k => !known(k));
if (unknown.length) console.log('unexplained legacy differences:', unknown.map(k => `${k} x${diffs[k]}`).join('; '));
ok(unknown.length === 0, 'legacy class differs only on the known fixes');
console.log(`legacy differences (the fixes): ${Object.entries(diffs).map(([k, v]) => `${k} x${v}`).join('; ') || 'none'}`);

console.log(`hand-test: ${n - fails}/${n} checks passed${fails ? `, ${fails} FAILED` : ''}`);
process.exit(fails ? 1 : 0);
