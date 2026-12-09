#!/usr/bin/env node
// Builds data/floor-items.json: the items of the dependency-ordered Ladder's floor and upper rungs (HEAL W2-CURRICULUM;
// B-232 a, B-247 a, B-131 a, B-229 a+b, B-235, B-236, B-250, B-251). Every answer is COMPUTED here, never typed in:
//   hand-class      js/handclass.js classify (the one class list, W1-HAND)
//   hands-to-play   the 8-handed preflop solve, folded to you (data/preflop-8.bin via js/pool-answer.js balancedMixAt): Balanced
//   position        seat order after the flop
//   outs            js/handclass.js draw outs; x2 / x4 against the exact count
//   whos-who        the table model's five player types (definitions in js/club-post-ladder.js TYPES)
//   light-call      counted: his betting range by reference hands, every next card, call vs the price (no later bets), ClubWPT rake
//   sizing          counted: a calling station's river range and the hands that call each size (a stated model, labelled)
//   multiway        probability: everyone folds = the product of each fold chance; a bluff needs bet / (pot + bet)
// Every item belongs to a CONTRAST PAIR (B-229 a): two near-identical spots with opposite answers that differ in one cue; both carry
// `pair` (the pair id) and `pairCue` (the cue in words, shown on the reveal). A pair goes whole to the checkpoint pool or the drill pool.
// Usage: node tools/build-floor-items.js [--out data/floor-items.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classify, STRENGTHS, strengthLabel, preflopName, preflopNameOfClass } from '../js/handclass.js';
import { evalCards } from '../js/postflop/eval7.js';
import { gradeOptions } from '../js/br-view.js';
import * as CL from './count-lib.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RK = '23456789TJQKA', SU = 'shdc', GL = { s: '♠', h: '♥', d: '♦', c: '♣' };
const C = (s) => RK.indexOf(s[0]) * 4 + SU.indexOf(s[1]);
const cards = (s) => s.replace(/\s+/g, '').match(/../g).map(C);
const pretty = (s) => s.replace(/\s+/g, '').match(/../g).map(x => (x[0] === 'T' ? '10' : x[0]) + GL[x[1]]).join(' ');
const hashS = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const poolOf = (pairId) => (hashS('pool:' + pairId) % 2 ? 'cp' : 'drill');
const pc = (x) => Math.round(100 * x);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const out = [];
const fail = (m) => { throw new Error(m); };
function pairUp(rung, pid, a, b, cue) {
  if (a.pick === b.pick) fail(`${rung} ${pid}: both halves answer ${a.pick}`);
  const id = `${rung}:${pid}`, pool = poolOf(id);
  for (const [x, k] of [[a, 'a'], [b, 'b']]) out.push({ ...x, id: `${id}${k}`, rung, pair: id, pairCue: cue, pool });
}

// ---------------- (a) hand classes ----------------
const HC = 'club-floor-hand-class';
const SK = STRENGTHS.map(s => s.key);
function classOpts(ans) { // the answer + three neighbours on the one class list, in list order
  const i = SK.indexOf(ans), pick = new Set([i]);
  for (const d of [-1, 1, 2, -2, 3, -3]) { if (pick.size >= 4) break; if (SK[i + d]) pick.add(i + d); }
  return [...pick].sort((x, y) => x - y).map(k => ({ key: SK[k], label: cap(STRENGTHS[k].label) }));
}
function hcItem(board, hero) {
  const c = classify(cards(hero), cards(board)), st = c.strength;
  return { kind: 'choice', street: c.street, board: pretty(board), hand: pretty(hero), q: 'What do you have, with the board?', opts: classOpts(st), pick: st,
    rule: 'rung.hand-class', why: `${cap(c.name)}: ${strengthLabel(st)}. ${STRENGTHS.find(s => s.key === st).blurb}`, name: c.name, strength: st };
}
const HC_PAIRS = [
  ['Kh9h4h2c7d', 'Ah5h', 'As5c', 'a heart in your hand: three hearts on the board plus yours make a flush'],
  ['Ks8d4c2h6s', 'KdQd', 'Kd5d', 'your kicker: a queen is a good kicker, a five is not'],
  ['KcKd7s4h2c', '7h7d', 'Qs7c', 'both your cards: a pocket pair that matches the board makes a full house'],
  ['Ts9d8c3h2s', 'Jh7c', 'Jh6c', 'the seven fills the gap: J-10-9-8-7 is a straight'],
  ['Qh8h3c', 'Ah5h', 'Ac5c', 'two hearts in your hand: one more heart makes a flush'],
  ['JdTc4s', 'Qh9c', 'Qh2c', 'a nine: Q-J-10-9 is four in a row, so a king or an eight makes a straight'],
  ['Qs9h4d2c7s', 'Qd9c', 'QdJc', 'your second card pairs the board too: two pair with both your cards'],
  ['Js8h3d', '8c8d', 'QcQd', 'a pocket pair that matches a board card is a set; a bigger pocket pair is one pair'],
  ['Kd7s2h', 'KsTs', '3c2c', 'which board card you paired: the top card, or the bottom one'],
  ['9sTcJdQhKc', 'Ad4c', '2c3d', 'your ace makes a higher straight; with 3-2 the board plays and you have nothing of your own'],
  ['Ah9h5c5d2s', 'Jc9c', 'Jc8c', 'pairing a board card: the nine gives you a pair, the eight gives you nothing'],
  ['8h7h2c', 'Th9h', 'Tc2d', 'the nine and the hearts: 10-9-8-7 with two hearts is a big draw; 10-2 has nothing'],
  ['As7d7c3h', 'AhKc', '3c3d', 'pocket threes match the board: a full house beats top pair'],
  ['Qd9c5h3s', 'Qh8h', 'Js8h', 'pairing the top card: the queen makes top pair, the jack makes nothing'],
  ['6h6c2d9s', 'Ad9d', 'AdKd', 'the nine: it pairs the board for two pair; ace-king only has the board\'s sixes'],
  ['Kc9c4c', 'Qc2d', 'Qd2d', 'one club in your hand: four clubs make a flush draw; without a club you have nothing'],
  ['Th7s5d2c', '9s8s', 'KsQd', 'the nine and eight: 10-9-8-7 is four in a row (a straight draw); king-queen has nothing'],
];
HC_PAIRS.forEach(([b, h1, h2, cue], i) => { const A = hcItem(b, h1), B = hcItem(b, h2);
  if (A.pick === B.pick) { console.log(`hand-class pair ${i + 1} skipped: both ${A.pick} (${A.name} / ${B.name})`); return; }
  pairUp(HC, 'p' + (i + 1), A, B, cue); });

// ---------------- (b) which hands to play, by seat (Balanced 8-handed solve) ----------------
const HP = 'club-floor-hands-to-play';
const SEATS = ['UTG', 'UTG1', 'MP', 'HJ', 'CO', 'BTN'];
const SEAT_WORDS = { UTG: 'first seat (UTG)', UTG1: 'second seat (UTG+1)', MP: 'middle seat (MP)', HJ: 'hijack (HJ)', CO: 'cutoff (CO)', BTN: 'button (BTN)' };
async function preflopCharts() {
  const { Game } = await import('../js/engine.js');
  const PA = await import('../js/pool-answer.js');
  await PA.loadPool(8, async (p) => new Uint8Array(fs.readFileSync(path.resolve(ROOT, p))));
  const at = (seat, c1, c2) => {
    const g = new Game({ sb: 5, bb: 10, rng: () => 0.3, rake: { pct: 0.05, capBB: 6 } });
    for (let i = 0; i < 8; i++) g.addPlayer({ name: 'p' + i, stack: 1000 });
    g.startHand();
    for (let k = 0; k < 20 && g.positions()[g.toAct] !== seat; k++) g.act(g.legal().canCheck ? 'check' : 'fold');
    g.players[g.toAct].cards = [c1, c2];
    const b = PA.balancedMixAt(g, g.toAct);
    if (!b) return null;
    const f = b.acts.filter(x => x.t === 'f').reduce((s, x) => s + x.f, 0), r = b.acts.filter(x => x.t === 'r').reduce((s, x) => s + x.f, 0);
    return { fold: f, raise: r, to: (b.acts.find(x => x.t === 'r') || {}).to };
  };
  const cardsOf = (cls) => { const r = Math.floor(cls / 13), c = cls % 13; if (r === c) return [r * 4, r * 4 + 1]; if (r > c) return [r * 4, c * 4]; return [c * 4, r * 4 + 1]; };
  const ch = {};
  for (const s of SEATS) { ch[s] = []; for (let cls = 0; cls < 169; cls++) { const [a, b] = cardsOf(cls); ch[s][cls] = at(s, a, b); } }
  return ch;
}
const clsParts = (cls) => { const r = Math.floor(cls / 13), c = cls % 13; return r === c ? { hi: r, lo: r, pair: true, suited: false } : r > c ? { hi: r, lo: c, pair: false, suited: true } : { hi: c, lo: r, pair: false, suited: false }; };
const clsOf = (hi, lo, suited) => (hi === lo ? hi * 13 + hi : suited ? hi * 13 + lo : lo * 13 + hi);
const ans = (m) => (!m ? null : m.raise >= 0.75 ? 'raise' : m.fold >= 0.75 ? 'fold' : null);
const RN = (r) => (r === 8 ? '10' : RK[r]);
// the chart in plain groups: per seat, for each top card (pairs, aces, kings ... threes, suited and offsuit) the weakest
// second card that still raises (Balanced, >= 75% raise), plus any raise the groups miss: the words cover every raise (W2-CURRICULUM teach-back)
const PLURAL = ['twos', 'threes', 'fours', 'fives', 'sixes', 'sevens', 'eights', 'nines', 'tens', 'jacks', 'queens', 'kings', 'aces'];
function chartWords(chart) {
  const out = {};
  for (const s of SEATS) {
    const raises = (cls) => ans(chart[s][cls]) === 'raise';
    const low = (top, f) => { let lo = null; for (let k = top; k >= 0; k--) { if (f(k)) lo = k; else break; } return lo; };
    const share = (() => { let n = 0; for (let cls = 0; cls < 169; cls++) { const p = clsParts(cls), w = p.pair ? 6 : p.suited ? 4 : 12; n += (chart[s][cls] ? chart[s][cls].raise : 0) * w; } return n / 1326; })();
    const parts = [], covered = new Set();
    const pair = low(12, k => raises(clsOf(k, k)));
    if (pair != null) { parts.push(`pairs ${RN(pair)}-${RN(pair)} and up`); for (let k = pair; k <= 12; k++) covered.add(clsOf(k, k)); }
    for (let hi = 12; hi >= 1; hi--) for (const suited of [true, false]) {
      const lo = low(hi - 1, k => raises(clsOf(hi, k, suited)));
      if (lo == null) continue;
      for (let k = lo; k < hi; k++) covered.add(clsOf(hi, k, suited));
      parts.push(`${suited ? 'suited' : 'offsuit'} ${PLURAL[hi]} ${RN(hi)}-${RN(lo)}${lo < hi - 1 ? ' and up' : ''}`);
    }
    const also = [];
    for (let cls = 0; cls < 169; cls++) if (raises(cls) && !covered.has(cls)) { const p = clsParts(cls); also.push(p.pair ? `${RN(p.hi)}-${RN(p.hi)}` : `${RN(p.hi)}-${RN(p.lo)} ${p.suited ? 'suited' : 'offsuit'}`); }
    if (also.length) parts.push('also ' + also.join(', '));
    out[s] = { words: `${SEAT_WORDS[s]}: ${parts.join(', ')}.`, share: +share.toFixed(3) };
  }
  return out;
}
function hpItem(seat, cls, m) {
  const name = preflopNameOfClass(cls), a = ans(m);
  return { kind: 'choice', street: 'preflop', seat, hand: name, q: `Everyone folds to you in the ${SEAT_WORDS[seat]}. You hold ${name}. Raise or fold?`,
    opts: [{ key: 'fold', label: 'Fold' }, { key: 'raise', label: `Raise to ${m.to || 2.5} BB` }], pick: a, rule: 'pre.seat', answerKind: 'balanced',
    why: `Balanced (the 8-handed solve, folded to you): ${a === 'raise' ? 'raise' : 'fold'} ${name} in the ${SEAT_WORDS[seat]} (raises it ${pc(m.raise)}% of the time).` };
}

// ---------------- (c) position ----------------
const PO = 'club-floor-position';
const POST_ORDER = ['SB', 'BB', 'UTG', 'UTG1', 'MP', 'HJ', 'CO', 'BTN']; // who acts first after the flop -> last
const SEAT_NAME = { SB: 'small blind', BB: 'big blind', UTG: 'first seat (UTG)', UTG1: 'UTG+1', MP: 'middle seat', HJ: 'hijack', CO: 'cutoff', BTN: 'button' };
function poItem(hero, others) {
  const all = [hero, ...others].sort((a, b) => POST_ORDER.indexOf(a) - POST_ORDER.indexOf(b));
  const i = all.indexOf(hero), pick = i === all.length - 1 ? 'last' : i === 0 ? 'first' : 'middle';
  const opts = [{ key: 'first', label: 'I act first' }, ...(all.length > 2 ? [{ key: 'middle', label: 'In the middle' }] : []), { key: 'last', label: 'I act last' }];
  return { kind: 'choice', street: 'flop', seat: hero, q: `You are in the ${SEAT_NAME[hero]}. In the pot with you: ${others.map(o => 'the ' + SEAT_NAME[o]).join(' and ')}. After the flop, when do you act?`,
    opts, pick, rule: 'rung.position', why: `After the flop the order is: ${all.map(s => SEAT_NAME[s]).join(', then ')}. ${pick === 'last' ? 'You act last: you see what they do before you choose.' : pick === 'first' ? 'You act first, every street: you choose before you see what they do.' : 'Someone acts after you on every street.'}` };
}
const PO_PAIRS = [
  [['BTN', ['BB']], ['SB', ['BTN']], 'your seat: the button acts last after the flop, the small blind first'],
  [['CO', ['BB']], ['BB', ['CO']], 'your seat: the blinds act first after the flop, even though they act last before it'],
  [['HJ', ['UTG']], ['UTG', ['HJ']], 'your seat: the seat further to the left of the first seat (closer to the button) acts later'],
  [['BTN', ['UTG', 'BB']], ['SB', ['UTG', 'BB']], 'your seat: the button is always last; the small blind is always first'],
  [['CO', ['SB', 'BB']], ['SB', ['CO', 'BB']], 'your seat: the cutoff acts after both blinds'],
  [['MP', ['UTG']], ['UTG', ['MP']], 'your seat: the middle seat acts after the first seat'],
  [['BTN', ['CO']], ['CO', ['BTN']], 'your seat: with the button in the pot, the cutoff acts before him'],
  [['BB', ['SB']], ['SB', ['BB']], 'your seat: between the blinds, the big blind acts last after the flop'],
  [['HJ', ['BB', 'UTG']], ['UTG', ['BB', 'HJ']], 'your seat: the hijack acts after the first seat and the blinds'],
  [['CO', ['UTG1']], ['UTG1', ['CO']], 'your seat: the cutoff acts after UTG+1'],
  [['BTN', ['SB', 'MP']], ['MP', ['SB', 'BTN']], 'your seat: with the button in, the middle seat is not last'],
  [['BB', ['SB', 'CO']], ['CO', ['SB', 'BB']], 'your seat: the big blind acts before the cutoff after the flop'],
];
PO_PAIRS.forEach(([[h1, o1], [h2, o2], cue], i) => pairUp(PO, 'p' + (i + 1), poItem(h1, o1), poItem(h2, o2), cue));

// ---------------- (d) outs and the rule of 2 and 4 ----------------
const OU = 'club-floor-outs';
const outsOf = (b, h) => classify(cards(h), cards(b)).outs;
function ouCount(board, hero) {
  const c = classify(cards(hero), cards(board)), n = c.outs;
  const opts = [...new Set([4, 8, 9, 15, n])].sort((a, b) => a - b).map(k => ({ key: 'o' + k, label: `${k} outs` })).slice(0, 5);
  return { kind: 'choice', street: c.street, board: pretty(board), hand: pretty(hero), q: 'How many outs do you have (cards that make your straight or flush)?', opts, pick: 'o' + n, rule: 'rung.outs',
    why: `${cap(c.name)}: ${n} outs. ${c.flushDraw ? 'A flush draw has 9 (13 of a suit minus the 4 you see). ' : ''}${c.straightDraw ? (c.straightDraw === 'gutshot' ? 'A gutshot has 4 (one rank, four suits). ' : 'An open-ended straight draw has 8 (two ranks, four suits). ') : ''}${c.flushDraw && c.straightDraw ? 'Together: count each card once.' : ''}`.trim(), outs: n };
}
function ouPct(street, n, mode) { // mode: 'next' (one card) | 'allin' (two cards, flop only)
  const unseen = street === 'flop' ? 47 : 46;
  const exact = mode === 'allin' ? 1 - ((unseen - n) / unseen) * ((unseen - 1 - n) / (unseen - 1)) : n / unseen;
  const rough = mode === 'allin' ? 4 * n : 2 * n;
  const opts = [...new Set([2 * n, 4 * n, Math.round(n * 100 / 52 * 0 + n), 3 * n])].filter(x => x > 0 && x <= 90).sort((a, b) => a - b).map(k => ({ key: 'p' + k, label: `about ${k}%` }));
  const ctx = mode === 'allin' ? `You are all-in on the flop: you see the turn AND the river.` : street === 'flop' ? `On the flop he bets; your call buys only the turn card.` : `On the turn: one card to come.`;
  return { kind: 'choice', street, q: `${ctx} You have ${n} outs. About how often do you hit?`, opts, pick: 'p' + rough, rule: 'rung.outs', outs: n, mode,
    why: `${mode === 'allin' ? `Two cards to come: ${n} x 4 = ${rough}%` : `One card to come: ${n} x 2 = ${rough}%`} (exact: ${pc(exact)}%).` };
}
// count items: pairs of draws on one board with different counts; the builder keeps a pair only when the two counts differ
const OU_DRAWS = [ // [board, hand A, hand B]: the cue is written from the two counts
  ['Qh8h3c', 'Ah5h', 'JdTd'], ['9h8h2c', 'Tc7c', 'Ac7c'], ['Kc9c4d', 'QcJc', 'Qc2c'], ['7s6d2h', '9s8c', '9s5c'],
  ['Ad9d5c3s', 'Kd2d', 'Kh2c'], ['JdTc4s', 'Qh9c', 'Ah2c'], ['Th9h2s', 'Jh8h', 'Jc8c'], ['8s7s3d', 'As2s', 'Ah6d'],
];
for (const [i, [b, h1, h2]] of OU_DRAWS.entries()) {
  const n1 = outsOf(b, h1), n2 = outsOf(b, h2);
  if (n1 === n2) continue;
  const A = ouCount(b, h1), B = ouCount(b, h2);
  const cue = `the cards that finish your hand: ${A.hand} has ${n1} outs, ${B.hand} has ${n2} on the same board`;
  for (const x of [A, B]) { x.opts = [...new Set([n1, n2, 4, 8, 9, 15].concat([x.outs]))].sort((a, b) => a - b).slice(0, 5).map(k => ({ key: 'o' + k, label: `${k} outs` })); if (!x.opts.some(o => o.key === x.pick)) x.opts.push({ key: x.pick, label: x.pick.slice(1) + ' outs' }); }
  pairUp(OU, 'c' + (i + 1), A, B, cue);
}
// percent items: the same draw, one card (x2) against two cards all-in (x4); or the same street, two counts
[[9, 'flop'], [8, 'flop'], [4, 'flop'], [12, 'flop'], [15, 'flop'], [9, 'flop'], [8, 'flop'], [4, 'flop']].forEach(([n, st], i) => {
  const A = ouPct(st, n, i % 2 ? 'allin' : 'next'), B = ouPct(st, n, i % 2 ? 'next' : 'allin');
  const opts = [...new Set([2 * n, 4 * n, 3 * n])].sort((a, b) => a - b).map(k => ({ key: 'p' + k, label: `about ${k}%` }));
  A.opts = opts; B.opts = opts;
  pairUp(OU, 'x' + (i + 1), A, B, 'how many cards you see for this price: all-in you see two (outs x 4); a call of a flop bet buys one (outs x 2)');
});

// ---------------- (e) who's who ----------------
const WW = 'club-floor-whos-who';
export const TYPE_KEYS = ['station', 'bigfish', 'casual', 'maniac', 'reg'];
const TYPE_LABEL = { station: 'Calling station', bigfish: 'Big fish', casual: 'Casual player', maniac: 'Maniac', reg: 'Regular', average: 'Not sure: play him as the table average' };
const TYPE_WHY = { station: 'plays a lot of hands and calls bets, but rarely bets or raises without a good hand', bigfish: 'plays almost every hand and calls even big bets with weak hands', casual: 'plays some hands, calls more than he bets, and bets mostly with good hands', maniac: 'plays a lot of hands and bets and raises most of them, weak hands too', reg: 'plays few or some hands (up to about 4 in 10), raises when he plays instead of calling, and folds when he is beaten' };
const WW_PAIRS = [
  ['He has played 7 of the last 10 hands. He calls bets on every street and has raised once in an hour. At showdown he had second pair.', 'station',
   'He has played 7 of the last 10 hands. He bets or raises almost every time he is in, and at showdown he had ace-high.', 'maniac', 'whether he bets: calling a lot is a station, betting a lot is a maniac'],
  ['He plays about 3 hands in 10, mostly calls, and bet big once: he had a set.', 'casual',
   'He plays about 9 hands in 10, calls raises with anything, and called a big river bet with bottom pair.', 'bigfish', 'how many hands he plays, and what he calls a big bet with'],
  ['He plays about 2 hands in 10, raises when he plays, and folded to a big turn bet.', 'reg',
   'He plays about 8 hands in 10 and raises most of them, then keeps betting.', 'maniac', 'how many hands he plays: both raise, but the maniac raises almost everything'],
  ['He limps into most pots and calls flop and turn bets with any pair; he almost never raises.', 'station',
   'He limps into some pots, folds to bets unless he has a pair or better, and bets his good hands.', 'casual', 'what he calls with: any pair every street, or only good hands'],
  ['He has raised three hands in a row and bluffed the river with nothing.', 'maniac',
   'He has raised three hands in an hour, each time with a big pair or ace-king.', 'reg', 'what his raises hold: anything, or strong hands'],
  ['He plays almost every hand and called an all-in with a gutshot.', 'bigfish',
   'He plays few hands and folded his draw to a big bet.', 'reg', 'how loose he is: almost every hand, or few'],
  ['He calls most flops, then checks and calls the turn and the river with middle pair.', 'station',
   'He calls most flops, then bets big on the turn and the river with nothing and with top pair alike.', 'maniac', 'who bets: the station calls along, the maniac bets'],
  ['He plays about 4 hands in 10, calls small bets, and folds to big ones without a strong hand.', 'casual',
   'He plays about 4 hands in 10, raises before the flop, and bets most flops when checked to.', 'reg', 'raising: the casual player calls, the regular raises and bets'],
];
WW_PAIRS.forEach(([t1, k1, t2, k2, cue], i) => {
  const mk = (t, k) => ({ kind: 'choice', street: 'any', q: `${t} What is he?`, opts: TYPE_KEYS.filter(x => x === k1 || x === k2 || x === ['casual', 'reg', 'station', 'bigfish'][i % 4] || x === ['bigfish', 'station', 'maniac', 'casual'][i % 4]).slice(0, 4).map(x => ({ key: x, label: TYPE_LABEL[x] })),
    pick: k, rule: 'rung.whos-who', why: `${TYPE_LABEL[k]}: he ${TYPE_WHY[k]}.` });
  const A = mk(t1, k1), B = mk(t2, k2);
  for (const x of [A, B]) if (x.opts.length < 3) x.opts = TYPE_KEYS.slice(0, 4).filter(y => y !== x.pick).slice(0, 2).concat(x.pick).map(y => ({ key: y, label: TYPE_LABEL[y] }));
  pairUp(WW, 'b' + (i + 1), A, B, cue);
});
// the read line: sure enough to use, or the default (read.unsure)
const READ_T = [['the small blind', 'station', 'a calling station'], ['the cutoff', 'maniac', 'a maniac'], ['the big blind', 'station', 'a calling station'], ['UTG', 'maniac', 'a maniac'],
  ['the button', 'bigfish', 'a big fish'], ['the hijack', 'station', 'a calling station']];
READ_T.forEach(([who, k, words], i) => {
  const hi = [7, 8, 7, 6, 8, 7][i], lo = [3, 4, 3, 2, 4, 3][i];
  const mk = (p) => ({ kind: 'choice', street: 'any', q: `Our read: ${who} is most likely ${words} (about ${p} in 10). He bets. How do you play him?`,
    opts: [{ key: k, label: `As ${words}` }, { key: 'average', label: TYPE_LABEL.average }], pick: p >= 6 ? k : 'average', rule: p >= 6 ? 'rung.whos-who' : 'read.unsure',
    why: p >= 6 ? `About ${p} in 10 is sure enough to use: play him as ${words}.` : `About ${p} in 10 is a guess: play him as the table average (loose and passive) until he shows more.` });
  pairUp(WW, 'r' + (i + 1), mk(hi), mk(lo), 'how sure the read is: about 6 in 10 or more, use it; 4 in 10 or less, play the table average');
});

// ---------------- equity counting (light-call, sizing): tools/count-lib.js ----------------
const refOfKind = (boardC, dead, kind) => CL.refOfKind(boardC, dead, kind), rangeAtLeast = (boardC, dead, ref) => CL.rangeAtLeast(boardC, dead, ref).map(([a, b]) => [a, b]), eqNext = CL.eqNext, rakeOf = CL.rakeOf;

// ---------------- (f) price your flop / turn calls (B-131 a, two-sided) ----------------
const LC = 'club-post-light-call';
const ARCH_WORDS = { casual: 'a casual player', fish: 'a calling station' };
// his betting range by reference hands: tight = top pair or better; mid = any pair; loose = any pair or ace-high
function lcItem({ board, hero, arch, P, frac, kinds, rangeWords }) {
  const boardC = cards(board), heroC = cards(hero), b = +(P * frac).toFixed(1), potIn = +(P + b).toFixed(1);
  const top = board.replace(/\s+/g, '').match(/../g).map(x => x[0]).sort((x, y) => RK.indexOf(y) - RK.indexOf(x));
  const dead = [...boardC, ...heroC], K = kinds || { tight: 'pair:' + top[0], mid: 'pair:' + top[1], loose: 'pair:' + top[top.length - 1] };
  const refs = { tight: refOfKind(boardC, dead, K.tight), mid: refOfKind(boardC, dead, K.mid), loose: refOfKind(boardC, dead, K.loose) };
  const ev = {};
  for (const v of ['tight', 'mid', 'loose']) {
    const rg = rangeAtLeast(boardC, dead, refs[v]);
    const e = eqNext(boardC, heroC, rg), fin = potIn + b;
    ev[v] = { eq: e, n: rg.length, call: e * (fin - rakeOf(fin)) - b };
  }
  const xs = ['tight', 'mid', 'loose'].map(v => ev[v].call);
  const call = { key: 'call', label: `Call ${b} BB`, bb: +ev.mid.call.toFixed(2), lo: +Math.min(...xs).toFixed(2), hi: +Math.max(...xs).toFixed(2) };
  const fold = { key: 'fold', label: 'Fold', bb: 0, lo: 0, hi: 0 };
  const pick = call.bb > 0 ? 'call' : 'fold', p = pick === 'call' ? call : fold, o = pick === 'call' ? fold : call;
  const clear = p.lo > o.hi && Math.abs(call.bb) >= 1 && gradeOptions(p, o).tier === 'mistake';
  const c = classify(heroC, boardC), need = b / (potIn + b), street = c.street;
  const topB = Math.max(...boardC.map(x => x >> 2)), overN = c.strength === 'draw' ? heroC.filter(x => (x >> 2) > topB).length : 0, outsN = (c.outs || 0) + 3 * overN;
  const outsW = c.outs ? (overN ? ` ${c.outs} outs + 3 for ${overN === 1 ? 'your card' : 'each of your 2 cards'} above the board = ${outsN} outs x 2 = about ${2 * outsN}% to be best after the next card.` : ` ${c.outs} outs x 2 = about ${2 * c.outs}% to hit the next card.`) : '';
  return { kind: 'bb', src: 'equity', clear, street, nPlayers: 2, board: pretty(board), hand: pretty(hero), pot: potIn, toCall: b, priceBase: P,
    line: `${cap(ARCH_WORDS[arch])} bets ${b} BB into ${P} BB on the ${street} (about ${pc(frac)}% of the pot before his bet).`,
    reads: [{ pos: 'Bettor', arch: arch === 'fish' ? 'fish' : 'casual', p: 0.7 }],
    opts: [fold, call], pick, rule: 'rung.light-call', name: c.name, strength: c.strength,
    eq: { mid: +ev.mid.eq.toFixed(3), tight: +ev.tight.eq.toFixed(3), loose: +ev.loose.eq.toFixed(3), need: +need.toFixed(3) },
    why: `${cap(c.name)}.${outsW} Counted against his betting hands (${rangeWords || 'second pair or better; tighter: top pair or better; looser: any pair'}), you are best after the next card about ${pc(ev.mid.eq)}% of the time (${pc(Math.min(ev.tight.eq, ev.loose.eq))}-${pc(Math.max(ev.tight.eq, ev.loose.eq))}% for a tighter or looser range). The price: ${b} / (${potIn} + ${b}) = ${pc(need)}%. ${pick === 'call' ? 'Above the price: call.' : 'Below the price: fold.'} (Counted for one card, no later bets.)` };
}
const LC_PAIRS = [ // [kind, A, B, cue] kind 'hand' = same spot, two hands; 'price' = same hand, two bet sizes
  ['hand', { board: 'Kh8h3c', hero: 'Ah5h', arch: 'casual', P: 20, frac: 0.33 }, { board: 'Kh8h3c', hero: '3d2d', arch: 'casual', P: 20, frac: 0.33 }],
  ['hand', { board: 'Qs9s4d', hero: 'JsTs', arch: 'fish', P: 24, frac: 0.5 }, { board: 'Qs9s4d', hero: '6c4c', arch: 'fish', P: 24, frac: 0.5 }],
  ['hand', { board: 'Td7c6h2s', hero: '9h8h', arch: 'casual', P: 30, frac: 0.5 }, { board: 'Td7c6h2s', hero: '6c5c', arch: 'casual', P: 30, frac: 0.5 }],
  ['hand', { board: 'Jc8c2d', hero: 'AcKc', arch: 'casual', P: 18, frac: 0.6 }, { board: 'Jc8c2d', hero: 'AdKs', arch: 'casual', P: 18, frac: 0.6 }],
  ['hand', { board: 'Ah9d5s4c', hero: '3h2h', arch: 'fish', P: 26, frac: 0.25 }, { board: 'Ah9d5s4c', hero: 'Kd5d', arch: 'fish', P: 26, frac: 0.25 }],
  ['hand', { board: 'Ks7s4h', hero: 'QsJs', arch: 'casual', P: 22, frac: 0.75 }, { board: 'Ks7s4h', hero: '4c3c', arch: 'casual', P: 22, frac: 0.75 }],
  ['hand', { board: '9c8d3h', hero: 'Js Tc', arch: 'fish', P: 20, frac: 0.5 }, { board: '9c8d3h', hero: 'Qs3s', arch: 'fish', P: 20, frac: 0.5 }],
  ['hand', { board: 'QdJh5h2c', hero: 'Ah4h', arch: 'casual', P: 34, frac: 0.4 }, { board: 'QdJh5h2c', hero: '5c4c', arch: 'casual', P: 34, frac: 0.4 }],
  ['price', { board: 'Kh8h3c', hero: 'Ah5h', arch: 'casual', P: 20, frac: 0.33 }, { board: 'Kh8h3c', hero: 'Ah5h', arch: 'casual', P: 20, frac: 1.2 }],
  ['price', { board: 'Td7c6h2s', hero: '9h8h', arch: 'casual', P: 30, frac: 0.5 }, { board: 'Td7c6h2s', hero: '9h8h', arch: 'casual', P: 30, frac: 1.5 }],
  ['price', { board: 'Qs9s4d', hero: 'JsTs', arch: 'fish', P: 24, frac: 0.5 }, { board: 'Qs9s4d', hero: 'JsTs', arch: 'fish', P: 24, frac: 2 }],
  ['price', { board: 'Jc8c2d', hero: 'AcKc', arch: 'casual', P: 18, frac: 0.6 }, { board: 'Jc8c2d', hero: 'AcKc', arch: 'casual', P: 18, frac: 2 }],
  ['price', { board: '9c8d3h', hero: 'JsTc', arch: 'fish', P: 20, frac: 0.25 }, { board: '9c8d3h', hero: 'JsTc', arch: 'fish', P: 20, frac: 1 }],
  ['price', { board: 'Ks7s4h', hero: 'QsJs', arch: 'casual', P: 22, frac: 0.33 }, { board: 'Ks7s4h', hero: 'QsJs', arch: 'casual', P: 22, frac: 1.5 }],
  ['hand', { board: '8h6d2c', hero: '7h5h', arch: 'casual', P: 16, frac: 0.5 }, { board: '8h6d2c', hero: 'Ac3c', arch: 'casual', P: 16, frac: 0.5 }],
  ['hand', { board: 'Kd9c5c4h', hero: 'Ac3c', arch: 'fish', P: 28, frac: 0.33 }, { board: 'Kd9c5c4h', hero: 'Qh9h', arch: 'fish', P: 28, frac: 0.33 }],
  ['price', { board: '8h6d2c', hero: '7h5h', arch: 'casual', P: 16, frac: 0.5 }, { board: '8h6d2c', hero: '7h5h', arch: 'casual', P: 16, frac: 2 }],
  ['hand', { board: 'Th6h3s', hero: 'Kh2h', arch: 'casual', P: 24, frac: 0.5 }, { board: 'Th6h3s', hero: '3c2d', arch: 'casual', P: 24, frac: 0.5 }],
];
const lcKept = [];
for (const [i, [kind, a, b]] of LC_PAIRS.entries()) {
  for (const x of [a, b]) x.hero = x.hero.replace(/\s+/g, '');
  const A = lcItem(a), B = lcItem(b);
  if (!A.clear || !B.clear || A.pick === B.pick) { console.log(`light-call pair ${i + 1} (${kind}) skipped: ${A.pick}${A.clear ? '' : '?'} / ${B.pick}${B.clear ? '' : '?'}`); continue; }
  const cue = kind === 'hand' ? `your hand: same bettor, same bet; ${A.pick === 'call' ? A.name : B.name} has enough outs for the price, ${A.pick === 'call' ? B.name : A.name} does not`
    : `the price: same hand; a ${pc((A.pick === 'call' ? A : B).toCall / (A.pick === 'call' ? A : B).priceBase)}% pot bet asks ${pc((A.pick === 'call' ? A : B).eq.need)}%, a ${pc((A.pick === 'call' ? B : A).toCall / (A.pick === 'call' ? B : A).priceBase)}% pot bet asks ${pc((A.pick === 'call' ? B : A).eq.need)}%`;
  pairUp(LC, 'q' + (i + 1), A, B, cue); lcKept.push(i);
}

// fill to LC_TARGET pairs by a fixed search (no hand-picking): boards x draws x weak hands x sizes, first clear opposite pairs in order
const LC_TARGET = 14, LC_BOARDS = ['Kh8h3c', 'Qs9s4d', 'Td7c6h2s', 'Jc8c2d', 'Ks7s4h', '9c8d3h', 'QdJh5h2c', '8h6d2c', 'Kd9c5c4h', 'Th6h3s', 'Ad7d4c', 'Js9h5h', '7c6c2s9d', 'QhTh4s'];
const lcSeen = new Set(out.filter(x => x.rung === LC).map(x => x.board + '|' + x.hand));
const lcDone = () => out.filter(x => x.rung === LC).length / 2 >= LC_TARGET;
const hcard = (c) => RK[c >> 2] + SU[c & 3];
for (const [bi, board] of LC_BOARDS.entries()) {
  if (lcDone()) break;
  const bc = cards(board), hands = { draw: [], weak: [] };
  for (let a = 51; a >= 0; a--) for (let b = a - 1; b >= 0; b--) {
    if (bc.includes(a) || bc.includes(b)) continue;
    const c = classify([a, b], bc);
    if (c.strength === 'draw' && c.outs >= 8 && hands.draw.length < 3) hands.draw.push(hcard(a) + hcard(b));
    else if ((c.strength === 'weak' || (c.strength === 'nothing' && !c.outs)) && hands.weak.length < 3 && (a + b + bi) % 7 === 0) hands.weak.push(hcard(a) + hcard(b));
  }
  const arch = bi % 2 ? 'fish' : 'casual', P = [20, 24, 30, 18, 26, 22, 34, 16, 28, 24, 20, 26, 30, 22][bi];
  let got = 0;
  for (const frac of [0.33, 0.5, 0.25, 0.75]) { // same bet, a draw that calls and a weak hand that folds
    if (got >= 1 || lcDone()) break;
    for (const d of hands.draw) { if (got >= 1) break; const A = lcItem({ board, hero: d, arch, P, frac }); if (!A.clear || A.pick !== 'call' || lcSeen.has(A.board + '|' + A.hand)) continue;
      for (const w of hands.weak) { const B = lcItem({ board, hero: w, arch, P, frac }); if (!B.clear || B.pick !== 'fold' || lcSeen.has(B.board + '|' + B.hand)) continue;
        lcSeen.add(A.board + '|' + A.hand); lcSeen.add(B.board + '|' + B.hand); got++;
        pairUp(LC, 'g' + bi + 'h', A, B, `your hand: same bettor, same bet; ${A.name} has enough outs for the price, ${B.name} does not`); break; } }
  }
  for (const d of hands.draw) { // same draw, a small bet it calls and a big bet it folds
    if (lcDone()) break;
    const A = lcItem({ board, hero: d, arch, P, frac: 0.33 }), B = lcItem({ board, hero: d, arch, P, frac: 1.5 });
    if (!A.clear || !B.clear || A.pick !== 'call' || B.pick !== 'fold') continue;
    pairUp(LC, 'g' + bi + 'p', A, B, `the price: same hand; a third-pot bet asks ${pc(A.eq.need)}%, a bet of one and a half times the pot asks ${pc(B.eq.need)}%`);
    break;
  }
}

// ---------------- pot control, counted (B-229 b): one pair facing a small bet calls, the same pair facing a big bet folds ----------------
// The table-model pot-control items give only three clear price twins; these are counted the same way as light-call (one more card,
// no later bets, ClubWPT rake), with a made one-pair hand instead of a draw. Rung text: "with one middling pair, call small bets, fold big ones".
const PCR = 'club-post-pot-control', PC_TARGET = 8;
const PC_BOARDS = ['Kh9d4c', 'Qc8s3h', 'Jd7h2s', 'Ah8c5d', 'Ts6c3d', 'Ks7d2c', 'Qh9s5c', 'Jc6d4h', '9h7s2d', 'Kc8h5s', 'Ad9h3c', 'Qd7c4s'];
const pcSeen = new Set(out.map(x => x.board + '|' + x.hand));
let pcGot = 0;
for (const [bi, board] of PC_BOARDS.entries()) {
  if (pcGot >= PC_TARGET) break;
  const bc = cards(board), hands = [];
  for (let a = 51; a >= 0; a--) for (let b = a - 1; b >= 0; b--) {
    if (bc.includes(a) || bc.includes(b)) continue;
    const c = classify([a, b], bc);
    if ((c.strength === 'medium' || c.strength === 'weak') && c.pairRank != null && !c.outs && hands.length < 12 && (a + b + bi) % 3 === 0) hands.push(hcard(a) + hcard(b));
  }
  const arch = bi % 2 ? 'fish' : 'casual', P = [18, 22, 24, 20, 26, 16, 28, 20, 24, 22, 18, 26][bi];
  for (const h of hands) {
    const t = board.match(/../g).map(x => x[0]).sort((x, y) => RK.indexOf(y) - RK.indexOf(x));
    // a loose-passive player bets small with a wide range (any pair, ace-high when looser, second pair when tighter) and big only
    // with a strong one (two pair or better; looser: top pair or better)
    const SMALL = { tight: 'pair:' + t[1], mid: 'pair:' + t[2], loose: 'ace-high' }, BIG = { tight: 'twopair', mid: 'twopair', loose: 'pair:' + t[0] };
    const A = lcItem({ board, hero: h, arch, P, frac: 0.33, kinds: SMALL, rangeWords: 'a small bet: any pair; tighter: second pair or better; looser: ace-high or better' }), B = lcItem({ board, hero: h, arch, P, frac: 1, kinds: BIG, rangeWords: 'a pot-sized bet from a passive player: two pair or better; looser: top pair or better' });
    if (!A.clear || !B.clear || A.pick !== 'call' || B.pick !== 'fold' || pcSeen.has(A.board + '|' + A.hand)) continue;
    pcSeen.add(A.board + '|' + A.hand);
    for (const x of [A, B]) { x.rule = 'price.call'; x.why = x.why.replace('(Counted for one card, no later bets.)', '(Counted for one card, no later bets.) Keep the pot small with one pair: call small, fold big.'); }
    pairUp(PCR, 'pcc' + bi, A, B, `the price: the same ${A.name}; a third-pot bet asks ${pc(A.eq.need)}%, a pot-sized bet asks ${pc(B.eq.need)}% and from a passive player means two pair or better`);
    pcGot++; break;
  }
}
console.log(`pot-control counted pairs: ${pcGot}`);

// ---------------- (h) size by hand strength, against a calling station on the river (B-250) ----------------
const SZ = 'club-upper-sizing';
// his river range: every hand at least ace-high (a station calls down wide); he calls 1/3 pot with all of it, 3/4 pot with any pair
function szItem({ board, hero, P }) {
  const boardC = cards(board), heroC = cards(hero), dead = [...boardC, ...heroC], hs = evalCards([...boardC, ...heroC]);
  const ranks = board.replace(/\s+/g, '').match(/../g).map(x => x[0]).sort((x, y) => RK.indexOf(y) - RK.indexOf(x));
  const R = rangeAtLeast(boardC, dead, refOfKind(boardC, dead, 'ace-high'));
  const callsAt = { small: -1, big: refOfKind(boardC, dead, 'pair:' + ranks[4]) };
  const eqv = (rg) => { if (!rg.length) return 1; let w = 0; for (const [a, b] of rg) { const s = evalCards([...boardC, a, b]); w += hs > s ? 1 : hs === s ? 0.5 : 0; } return w / rg.length; };
  const eq0 = eqv(R), check = eq0 * (P - rakeOf(P));
  const betEV = (b, ref) => { const C = R.filter(([a, c]) => evalCards([...boardC, a, c]) >= ref), cr = C.length / R.length, e = eqv(C), fin = P + 2 * b;
    return (1 - cr) * (P - rakeOf(P)) + cr * (e * (fin - rakeOf(fin)) - b); };
  const sB = +(P / 3).toFixed(1), bB = +(P * 0.75).toFixed(1);
  const opts = [{ key: 'check', label: 'Check', bb: +check.toFixed(2) }, { key: 'small', label: `Bet small: ${sB} BB (a third)`, bb: +betEV(sB, callsAt.small).toFixed(2) }, { key: 'big', label: `Bet big: ${bB} BB (three quarters)`, bb: +betEV(bB, callsAt.big).toFixed(2) }];
  for (const o of opts) { o.lo = +(o.bb - 0.1).toFixed(2); o.hi = +(o.bb + 0.1).toFixed(2); }
  const s = opts.slice().sort((x, y) => y.bb - x.bb), c = classify(heroC, boardC);
  const clear = s[0].bb - s[1].bb >= 1.0 && gradeOptions(s[0], s[1]).tier === 'mistake';
  return { kind: 'bb', src: 'counted', clear, street: 'river', nPlayers: 2, board: pretty(board), hand: pretty(hero), pot: P, toCall: 0, line: `River, heads-up. A calling station checks to you. Pot ${P} BB.`,
    reads: [{ pos: 'The other player', arch: 'fish', p: 0.7 }], opts, pick: s[0].key, rule: 'size.by-strength', name: c.name, strength: c.strength,
    why: `${cap(c.name)}. Counted against a stated station range (he reached the river with ace-high or better; he calls a third-pot bet with all of it, a three-quarter bet with any pair): check ${opts[0].bb.toFixed(1)} BB, small ${opts[1].bb.toFixed(1)} BB, big ${opts[2].bb.toFixed(1)} BB on average. A model of a station, not a solve.` };
}
const SZ_PAIRS = [ // 'hand': a strong hand against second pair on one board; 'river': the same hand, a blank against a flush-completing river
  ['hand', { board: 'Ks8d4c2h6s', hero: 'KK', P: 40 }, { board: 'Ks8d4c2h6s', hero: '87', P: 40 }],
  ['hand', { board: 'Qh9c5d3s2c', hero: 'Q9', P: 36 }, { board: 'Qh9c5d3s2c', hero: '97', P: 36 }],
  ['hand', { board: 'Jd7s4c2h3d', hero: 'JJ', P: 30 }, { board: 'Jd7s4c2h3d', hero: 'T7', P: 30 }],
  ['hand', { board: 'Ah9d6c3s2h', hero: 'A9', P: 44 }, { board: 'Ah9d6c3s2h', hero: '98', P: 44 }],
  ['hand', { board: 'Tc8h5s2d4h', hero: 'T8', P: 32 }, { board: 'Tc8h5s2d4h', hero: '87', P: 32 }],
  ['river', { board: 'Kh8h4c2d7s', hero: 'KdJd', P: 40 }, { board: 'Kh8h4c2d7h', hero: 'KdJd', P: 40 }],
  ['river', { board: 'Qs9s5d3c2h', hero: 'QdTd', P: 36 }, { board: 'Qs9s5d3c2s', hero: 'QdTd', P: 36 }],
  ['hand', { board: '9d6h3c2s8c', hero: '99', P: 28 }, { board: '9d6h3c2s8c', hero: '87', P: 28 }],
  ['hand', { board: 'Kc7d3h2s9h', hero: 'K7', P: 50 }, { board: 'Kc7d3h2s9h', hero: 'T9', P: 50 }],
  ['river', { board: 'Jh8h5c3d2s', hero: 'JcTc', P: 30 }, { board: 'Jh8h5c3d4h', hero: 'JcTc', P: 30 }],
  ['hand', { board: 'Ad Jc 7h 4s 2c', hero: 'AJ', P: 38 }, { board: 'AdJc7h4s2c', hero: 'J9', P: 38 }],
  ['hand', { board: 'Qc8s6d3h2d', hero: '66', P: 34 }, { board: 'Qc8s6d3h2d', hero: '8T', P: 34 }],
];
const fillHand = (board, h) => { board = board.replace(/\s+/g, ''); if (h.length === 4) return h; const used = new Set(board.match(/../g)); const pick = (r) => SU.split('').map(s => r + s).find(c => !used.has(c) && (used.add(c), true));
  return pick(h[0]) + pick(h[1]); };
for (const [i, [kind, a, b, cue0]] of SZ_PAIRS.entries()) {
  a.board = a.board.replace(/\s+/g, ''); b.board = b.board.replace(/\s+/g, '');
  a.hero = fillHand(a.board, a.hero); b.hero = fillHand(b.board, b.hero);
  a.P = b.P = Math.round(a.P * 2.5); // river pots after two streets of calls
  const A = szItem(a), B = szItem(b);
  if (!A.clear || !B.clear || A.pick === B.pick) { console.log(`sizing pair ${i + 1} skipped: ${A.pick}${A.clear ? '' : '?'} (${A.opts.map(o => o.bb).join('/')}) / ${B.pick}${B.clear ? '' : '?'} (${B.opts.map(o => o.bb).join('/')})`); continue; }
  const cue = kind === 'river' ? `the river card: ${B.board.split(' ').pop()} ${A.pick === 'check' ? '' : 'completes a flush draw, so a bet only gets called by hands that beat you'}`.replace(/\s+$/, '')
    : cue0 || `your hand: ${(A.pick === 'big' ? A : B).name} beats what calls a big bet; ${(A.pick === 'big' ? B : A).name} ${(A.pick === 'big' ? B : A).pick === 'small' ? 'only beats what calls a small one' : 'is not worth a bet'}`;
  pairUp(SZ, 'z' + (i + 1), A, B, cue);
}

// fill to SZ_TARGET pairs by a fixed search (up to 4 pairs a board, so the checkpoint pool can swap on a retry): boards x (a strong hand that bets big) x (a thin hand that bets small)
const SZ_TARGET = 16, SZ_BOARDS = ['Ks8d4c2h6s', 'Qh9c5d3s2c', 'Jd7s4c2h3d', 'Ah9d6c3s2h', 'Tc8h5s2d4h', '9d6h3c2s8c', 'Kc7d3h2s9h', 'AdJc7h4s2c', 'Qc8s6d3h2d', 'Js9c5d3h2s', 'Kd Tc6s4h2c', '8c7d4s3h2d', 'Ah8c5d3s2h', 'KsJd6c4h2d', 'Qd7c4s3h2s', 'Jc9d6s3c2h', 'Th7d4c3s2h', 'As Qd 8c 5h 3d', 'Kh9s6d4c2s', 'Qs Jh 7d 4c 2h', '9h7c5s3d2c', 'Ac Td 6s 4h 2d'];
{ // seeded harvest (overseer 2026-12-09: >= 4 more sizing items so a checkpoint retry can swap): 120 more river boards, no flush possible
  let x = 0x5eed2501; const rnd = () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let k = 0; k < 120; k++) { const cs = new Set(); while (cs.size < 5) cs.add(Math.floor(rnd() * 52));
    const b = [...cs].sort((p, q) => q - p).map(c => RK[c >> 2] + SU[c & 3]).join(''); const suits = {}; for (const c of cs) suits[c & 3] = (suits[c & 3] || 0) + 1;
    if (Math.max(...Object.values(suits)) <= 2 && new Set([...cs].map(c => c >> 2)).size === 5) SZ_BOARDS.push(b); } }
const SZ_P = (bi) => [40, 36, 30, 44, 32, 28, 50, 38, 34, 32, 42, 30, 36, 40, 34, 30, 38, 44, 32, 36, 30, 42][bi] ?? [30, 34, 38, 42, 36, 40][bi % 6];
for (const [bi, board0] of SZ_BOARDS.entries()) {
  if (out.filter(x => x.rung === SZ).length / 2 >= SZ_TARGET) break;
  const board = board0.replace(/\s+/g, ''), bc = cards(board), strong = [], thin = [];
  for (let a = 51; a >= 0; a--) for (let b = a - 1; b >= 0; b--) {
    if (bc.includes(a) || bc.includes(b)) continue;
    const c = classify([a, b], bc);
    if ((c.strength === 'veryStrong' || c.strength === 'strong') && strong.length < 16 && (a + b) % 2 === 0) strong.push(hcard(a) + hcard(b));
    if ((c.strength === 'medium' || c.strength === 'weak') && c.pairRank !== 'top' && c.pairRank !== 'overpair' && thin.length < 40) thin.push(hcard(a) + hcard(b));
  }
  const P = Math.round(SZ_P(bi) * 2.5);
  try { szItem({ board, hero: strong[0] || thin[0], P }); } catch (e) { continue; } // a board the station model cannot describe (no reference hand): skip
  let done = 0; const usedT = new Set();
  const usedN = new Set(); // a different hand name each time (no suit-only twins)
  for (const st of strong) { if (done >= 4) break; const A = szItem({ board, hero: st, P }); if (!A.clear || A.pick !== 'big' || usedN.has(A.name)) continue;
    for (const th of thin) { if (usedT.has(th)) continue; const rk2 = th[0] + th[2]; if (usedN.has(rk2)) continue; const B = szItem({ board, hero: th, P }); if (!B.clear || B.pick !== 'small') continue;
      usedT.add(th); usedN.add(A.name); usedN.add(rk2); pairUp(SZ, 'g' + bi + '-' + done, A, B, `your hand: ${A.name} beats most of what calls a big bet; ${B.name} only beats what calls a small one`); done++; break; } }
}

// ---------------- (i) multiway numbers (B-251) ----------------
const MW = 'club-upper-multiway';
function mwItem(n, f, frac, hand) {
  const all = Math.pow(f, n), need = frac / (1 + frac);
  const pick = hand === 'nothing' ? (all > need ? 'bet' : 'check') : 'bet';
  const words = n === 1 ? 'one player' : `${n} players`;
  return { kind: 'choice', street: 'flop', nPlayers: n + 1, q: `You hold ${hand === 'nothing' ? 'nothing (no pair, no draw)' : 'a very strong hand'}. ${cap(words)} to beat; each folds about ${pc(f)}% of the time to a ${pc(frac)}% pot bet. Bet or check?`,
    opts: [{ key: 'check', label: 'Check' }, { key: 'bet', label: `Bet ${pc(frac)}% of the pot` }], pick, rule: hand === 'nothing' ? 'rung.multiway-numbers' : 'multiway.strong-only',
    why: hand === 'nothing' ? `Everyone folds ${n === 1 ? `about ${pc(f)}%` : `${pc(f)}% x ${pc(f)}%${n > 2 ? ' x ' + pc(f) + '%' : ''} = about ${pc(all)}%`} of the time. A ${pc(frac)}% pot bluff needs ${pc(need)}% folds. ${pick === 'bet' ? 'Enough: bet.' : 'Not enough: check.'}`
      : `With a very strong hand, more players means more chances that someone calls and pays you: bet.` };
}
[[0.5, 0.5], [0.6, 0.5], [0.55, 0.33], [0.65, 0.75], [0.5, 0.33], [0.6, 0.66], [0.7, 0.66], [0.55, 0.5]].forEach(([f, frac], i) =>
  pairUp(MW, 'n' + (i + 1), mwItem(1, f, frac, 'nothing'), mwItem(3, f, frac, 'nothing'), 'how many players: one folding half the time is enough for a bluff; three must ALL fold, which happens far less'));
[[3, 0.6, 0.5], [2, 0.5, 0.5], [3, 0.5, 0.33], [2, 0.55, 0.66]].forEach(([n, f, frac], i) =>
  pairUp(MW, 'v' + (i + 1), mwItem(n, f, frac, 'nothing'), mwItem(n, f, frac, 'strong'), 'your hand: with nothing you need everyone to fold; with a very strong hand you want callers'));

// ---------------- hands to play (needs the preflop solve; last because it loads data) ----------------
const chart = await preflopCharts();
const seatPairs = [['UTG', 'BTN'], ['UTG', 'CO'], ['UTG1', 'BTN'], ['MP', 'BTN'], ['HJ', 'BTN'], ['UTG', 'HJ'], ['MP', 'CO'], ['UTG1', 'CO']];
let k = 0; const usedHP = new Set();
for (const [s1, s2] of seatPairs) {
  let got = 0;
  for (let cls = 168; cls >= 0 && got < 2; cls--) {
    const a = chart[s1][cls], b = chart[s2][cls];
    if (ans(a) !== 'fold' || ans(b) !== 'raise' || usedHP.has(cls)) continue;
    usedHP.add(cls); got++;
    pairUp(HP, 's' + (++k), hpItem(s1, cls, a), hpItem(s2, cls, b), `the seat: ${preflopNameOfClass(cls)} folds in the ${SEAT_WORDS[s1]} with 6-7 players still to act, and raises in the ${SEAT_WORDS[s2]} with fewer behind`);
  }
}
k = 0;
for (const s of SEATS) { // same seat, neighbour hands: the weakest that raises and the next one down
  let got = 0;
  for (const kind of ['pair', 'sa', 'oa', 'sk', 'ok']) {
    if (got >= 2) break;
    const mk = (r) => (kind === 'pair' ? clsOf(r, r) : kind === 'sa' ? clsOf(12, r, true) : kind === 'oa' ? clsOf(12, r, false) : kind === 'sk' ? clsOf(11, r, true) : clsOf(11, r, false));
    for (let r = (kind === 'pair' ? 12 : kind[1] === 'a' ? 11 : 10); r > 0; r--) {
      const up = mk(r), dn = mk(r - 1);
      if (ans(chart[s][up]) === 'raise' && ans(chart[s][dn]) === 'fold') {
        got++;
        pairUp(HP, 'k' + (++k), hpItem(s, up, chart[s][up]), hpItem(s, dn, chart[s][dn]), kind === 'pair' ? `the pair: in the ${SEAT_WORDS[s]} ${preflopNameOfClass(up)} is the smallest pair that raises` : `the kicker: in the ${SEAT_WORDS[s]} ${preflopNameOfClass(up)} raises, one step weaker folds`);
        break;
      }
    }
  }
}

const outFile = path.resolve(ROOT, (() => { const i = process.argv.indexOf('--out'); return i > 0 ? process.argv[i + 1] : 'data/floor-items.json'; })());
const byRung = {}; for (const s of out) byRung[s.rung] = (byRung[s.rung] || 0) + 1;
fs.writeFileSync(outFile, JSON.stringify({ v: 1, built: 'tools/build-floor-items.js: every answer computed (handclass, the 8-handed Balanced solve, seat order, outs, the type list, counted equity, probability)', chart: chartWords(chart), spots: out }, null, 1) + '\n');
console.log(`wrote ${outFile}: ${out.length} items`, byRung);
