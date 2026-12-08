#!/usr/bin/env node
// Builds data/club-post-items.json: the worked examples and drill/checkpoint items of the six ClubWPT postflop rungs.
// Every item is a hand-described spot run through the pool best-response engine (js/postflop/poolbr.js brAnswer, robust on);
// the stored options carry BB per option with intervals, the pick and the "close" flag. Items where another option is graded 'good'
// against the pick by the shared rule (br-view.js gradeOptions: overlapping and under 1 BB, or within 0.5 BB) are kept but flagged close. Shape follows HOOKS.md postflop-club-drills spots.
// Usage: taskset -c 2-7,14-15 node tools/build-club-post-items.js [--out data/club-post-items.json] [--only rungId]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { brAnswer, MODEL } from '../js/postflop/poolbr.js';
import { gradeOptions } from '../js/br-view.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C = (s) => '23456789TJQKA'.indexOf(s[0]) * 4 + 'shdc'.indexOf(s[1]);
const cards = (s) => s.match(/../g).map(C);
const GL = { s: '♠', h: '♥', d: '♦', c: '♣' };
export const pretty = (s) => s.match(/../g).map(x => (x[0] === 'T' ? '10' : x[0]) + GL[x[1]]).join(' ');
const BB = 10, BUTTON = 5, SEATS = 8;
const NAMES = { reg: 'a regular', casual: 'a casual player', fish: 'a loose player', bigfish: 'a very loose player', maniac: 'a maniac' };

// it: {rung, hero:'KdQd', board:'Ks8d4c2h6s', v:[[seat,arch]...], pre:'v'|'h', line:[[street, [[seat,'bet',frac]|[seat,'check']|[seat,'call']|[seat,'raise',frac]]...]]}
// the LAST street in line is the decision street; the hero acts last on it (seat 0 is not in the line's final actions).
export function buildSpot(it) {
  const hero = 0, vs = it.v.map(x => x[0]);
  const all = [hero, ...vs];
  const hist = []; let pot = 15; // blinds (rough)
  const inn = {}; for (const s of all) inn[s] = 30; // chips each seat has put in (preflop open/call 30), so stacks are 1000 minus this
  const open = it.pre === 'h' ? hero : vs[0];
  hist.push({ street: 'preflop', seat: open, type: 'raise', amount: 30 }); pot += 30;
  for (const s of all) if (s !== open) { hist.push({ street: 'preflop', seat: s, type: 'call', amount: 30 }); pot += 30; }
  const nBoard = { flop: 3, turn: 4, river: 5 };
  let cb = 0, toCall = 0, last = null;
  for (const [street, acts] of it.line) {
    last = street; cb = 0; const put = {};
    for (const a of acts) {
      const [seat, type, frac] = a;
      if (type === 'check') hist.push({ street, seat, type, amount: 0 });
      else if (type === 'bet' || type === 'raise') { const to = Math.min(Math.round(frac * pot / 5) * 5, 1000 - inn[seat] + (put[seat] || 0)); // frac of the pot before the bet; never more than the stack
        inn[seat] += to - (put[seat] || 0); pot += to - (put[seat] || 0); put[seat] = to; cb = to; hist.push({ street, seat, type: 'raise', amount: to }); }
      else if (type === 'call') { inn[seat] += cb - (put[seat] || 0); pot += cb - (put[seat] || 0); put[seat] = cb; hist.push({ street, seat, type, amount: cb }); }
    }
    toCall = cb - (put[hero] || 0);
  }
  const live = [];
  for (let k = 1; k <= SEATS; k++) { const i = (BUTTON + k) % SEATS; if (all.includes(i)) live.push(i); }
  const stacks = {}; for (const s of all) stacks[s] = (1000 - inn[s]) / BB; // BB, real chips left
  const reads = {}; for (const [s, a] of it.v) reads[s] = { archetype: a, conf: 0.8 };
  const board = it.board.slice(0, nBoard[last] * 2);
  return { street: last, board: cards(board), heroSeat: hero, hero: cards(it.hero), pot, toCall, currentBet: cb, raiseCount: 1, bb: BB, sb: 5,
    rake: { pct: 0.05, capBB: 8 }, stacks, live, history: hist, reads, button: BUTTON, nSeats: SEATS };
}
const LINE_WORDS = (it) => {
  const out = [], names = Object.fromEntries(it.v.map(([s, a]) => [s, NAMES[a]]));
  const n = it.v.length;
  out.push(it.pre === 'h' ? `You raised before the flop and ${n === 1 ? names[it.v[0][0]] : n + ' players'} called.` : `${names[it.v[0][0]][0].toUpperCase() + names[it.v[0][0]].slice(1)} raised before the flop and you called${n > 1 ? ', as did ' + (n - 1) + ' other' + (n > 2 ? 's' : '') : ''}.`);
  for (const [street, acts] of it.line) {
    const bits = acts.map(([seat, type, frac]) => { const who = seat === 0 ? 'you' : names[seat];
      return type === 'check' ? `${who} check${seat === 0 ? '' : 's'}` : type === 'call' ? `${who} call${seat === 0 ? '' : 's'}` : `${who} ${seat === 0 ? (type === 'bet' ? 'bet' : 'raise') : (type === 'bet' ? 'bets' : 'raises')} ${Math.round(frac * 100)}% of the pot`; });
    if (bits.length) out.push(`${street[0].toUpperCase() + street.slice(1)}: ${bits.join(', ')}.`);
  }
  return out.join(' ');
};

export function runItem(it, opts = {}) {
  const spot = buildSpot(it);
  const r = brAnswer(spot, { seed: 7, ...opts });
  const fam = (k) => k.split(':')[0];
  const best = {}; for (const x of r.options) { const f = fam(x.key); if (!best[f] || x.bb > best[f].bb) best[f] = x; }
  const o = ['fold', 'check', 'call', 'bet', 'raise'].filter(f => best[f]).map(f => best[f]);
  const sorted = o.slice().sort((a, b) => b.bb - a.bb), gap = sorted.length > 1 ? sorted[0].bb - sorted[1].bb : 99;
  const pickFam = sorted[0].key;
  // close (B-003/B-004): another option is graded 'good' against the pick by the shared rule (br-view gradeOptions): either is fine
  const close = o.some(x => x.key !== pickFam && gradeOptions(sorted[0], x).tier === 'good');
  return { id: it.id, rung: it.rung, street: spot.street, nPlayers: spot.live.length, board: pretty(it.board.slice(0, { flop: 6, turn: 8, river: 10 }[spot.street])), hand: pretty(it.hero),
    pot: +(spot.pot / BB).toFixed(1), toCall: +(spot.toCall / BB).toFixed(1), line: LINE_WORDS(it),
    opts: o.map(x => ({ key: x.key, label: x.label, bb: +x.bb.toFixed(2), lo: +x.lo.toFixed(2), hi: +x.hi.toFixed(2) })), pick: pickFam, close, gap: +gap.toFixed(2), sizeNote: 'bet and raise rows show the best-paying size', reason: r.reason && r.reason.text, want: it.want };
}

// ---------------- item definitions ----------------
// helper: HU river facing a bet. arch = bettor archetype. flop/turn: villain bets (hero calls)
const huRiverFacing = (id, hero, board, arch, frac, want, { turn = 'bet' } = {}) => ({ id, rung: 'club-post-fold-river', hero, board, v: [[3, arch]], pre: 'v', want,
  line: [['flop', [[3, 'bet', 0.5], [0, 'call']]], ['turn', turn === 'bet' ? [[3, 'bet', 0.6], [0, 'call']] : [[3, 'check'], [0, 'check']]], ['river', [[3, 'bet', frac]]]] });
const huRiverChecked = (rung, id, hero, board, arch, want) => ({ id, rung, hero, board, v: [[3, arch]], pre: 'h', want,
  line: rung === 'club-post-no-bluff-station' ? [['flop', [[3, 'check'], [0, 'bet', 0.5], [3, 'call']]], ['turn', [[3, 'check'], [0, 'bet', 0.6], [3, 'call']]], ['river', [[3, 'check']]]]
    : [['flop', [[3, 'check'], [0, 'bet', 0.5], [3, 'call']]], ['turn', [[3, 'check'], [0, 'check']]], ['river', [[3, 'check']]]] });
export const ITEMS = [
  ...[['fr1','8h7h','Ks8d4c2h6s','casual',0.8],['fr2','Jc9c','KhJs5d3c2s','casual',0.9],['fr3','7c7d','AhJs4d2h9s','fish',1.0],['fr4','Th9h','Js8c4d2h6s','casual',0.75],
    ['fr5','Tc9c','Th7d3s2c8h','bigfish',0.8],['fr6','Ah5h','9h6h2c3dKs','casual',0.8],['fr7','KsQs','Kh9d4c2h9s','fish',0.8],['fr8','8h8s','Ks8d4c2h6s','casual',0.8],
    ['fr9','AdKd','Ah8h4c9s2d','casual',0.5],['fr10','Qd9d','Qs7c3d2h5s','bigfish',0.9],['fr11','6s6h','Kd7c3s2h9d','casual',0.75],['fr12','Th8h','Td5s5c2d9h','fish',0.85],
    ['fr13','As4s','Kd9c3h2d7s','casual',0.8],['fr14','5s5d','Ah9s8c4h2d','fish',0.9],['fr15','QhTh','Qd8s4c3h2s','casual',0.85],['fr16','9d8d','Ks9c4d6h2c','bigfish',0.8]]
    .map(([id,h,b,a,f]) => huRiverFacing(id,h,b,a,f,'')),
  // no bluff stations (HU river checked to hero, villain = station)
  ...[['nb1', 'Ts9s', 'Kd7h2c3s5d', 'fish', 'check'], ['nb2', 'Jh8h', 'Qd9c3s2h4c', 'bigfish', 'check'], ['nb3', '7s6s', 'KdTh2c3s9d', 'fish', 'check'],
    ['nb4', '5h4h', 'Ad9s7c2d8h', 'bigfish', 'check'], ['nb5', 'AhAs', '9d6h3c2sJd', 'fish', 'bet'], ['nb6', 'JsTs', 'Ah8d4c2s3d', 'bigfish', 'check'],
    ['nb7', 'KcQc', 'Kd8s3c2h7d', 'fish', 'bet'], ['nb8', '6h5h', 'Qd9c2s3dTc', 'fish', 'check'], ['nb9', 'AdQd', 'Qs8h4c2d9h', 'bigfish', 'bet'],
    ['nb10', 'Kh Qh'.replace(' ', ''), 'Js8s4d9d2c', 'fish', 'check'], ['nb11', 'AsKs', 'Td7h4s2c9d', 'bigfish', 'check'], ['nb12', 'QcQd', 'Kh8d3s2cJs', 'fish', 'bet']]
    .map(([id, h, b, a, w]) => huRiverChecked('club-post-no-bluff-station', id, h, b, a, w)),
  // thin value (HU river checked to hero, casual/fish/reg)
  ...[['tv1', 'Kd9d', 'Ks8d4c2h6s', 'casual', 'bet'], ['tv2', 'Qc7c', 'Qh Ts5d3c2s'.replace(' ', ''), 'fish', 'bet'], ['tv3', '5s5d', 'As9d8c4h2d', 'casual', 'check'],
    ['tv4', 'Jh8h', 'Jc7d4s2h9c', 'bigfish', 'bet'], ['tv5', 'Ad6d', 'Ah9s5c3h2d', 'casual', 'bet'], ['tv6', 'Tc9c', 'Th7d3s2c8h', 'fish', 'bet'],
    ['tv7', '9s9h', 'Kd8c3s2h5d', 'casual', 'check'], ['tv8', 'Ac4c', 'Ks9d8c3h2s', 'bigfish', 'check'], ['tv9', 'KhJh', 'Kd7s4c2h9d', 'fish', 'bet'],
    ['tv10', 'Qh Jh'.replace(' ', ''), 'Qs8d3c2h6s', 'bigfish', 'bet'], ['tv11', '7h7d', 'Ac8s4d2h5c', 'casual', 'check'], ['tv12', 'Ah8h', 'Ad9s4c2h3d', 'fish', 'bet']]
    .map(([id, h, b, a, w]) => huRiverChecked('club-post-thin-value', id, h, b, a, w)),
];
// multiway c-bet restraint (flop, hero raised, 2-3 callers, checked to hero)
const mw = (id, hero, board, vs, want) => ({ id, rung: 'club-post-mw-cbet', hero, board, v: vs, pre: 'h', want, line: [['flop', vs.map(([s]) => [s, 'check'])]] });
ITEMS.push(...[
  ['mc1', 'AhQd', '9s5d2c', [[3, 'casual'], [4, 'fish']], 'check'], ['mc2', 'KhJd', 'Ks7d2c', [[3, 'casual'], [4, 'fish']], 'bet'],
  ['mc3', '6s5s', 'Jh8s3d', [[3, 'fish'], [4, 'casual'], [6, 'bigfish']], 'check'], ['mc4', 'AcAh', 'Qd Qc4h'.replace(' ', ''), [[3, 'casual'], [4, 'fish']], 'bet'],
  ['mc5', 'QhJh', 'Td9h4c', [[3, 'fish'], [4, 'casual']], 'bet'], ['mc6', 'AsJs', '8d6c2h', [[3, 'bigfish'], [4, 'fish'], [6, 'casual']], 'check'],
  ['mc7', 'KdQd', '7h7c3s', [[3, 'casual'], [4, 'fish']], 'check'], ['mc8', 'TsTd', '9c5s2d', [[3, 'fish'], [4, 'casual']], 'bet'],
  ['mc9', 'AdKc', 'Th6d3c', [[3, 'casual'], [4, 'bigfish'], [6, 'fish']], 'check'], ['mc10', '8h7h', '9h6c2s', [[3, 'fish'], [4, 'casual']], 'bet'],
  ['mc11', 'JdJc', 'Ah8s4d', [[3, 'casual'], [4, 'fish']], 'check'], ['mc12', 'AhKh', 'Qh7h2d', [[3, 'fish'], [4, 'casual']], 'bet'],
].map(([id, h, b, v, w]) => mw(id, h, b + '5d9s'.slice(0, 0) + '', v, w)));
// call down vs maniac (HU turn/river: maniac bets, hero medium)
const cm = (id, hero, board, frac, want, street = 'river') => ({ id, rung: 'club-post-call-maniac', hero, board, v: [[3, 'maniac']], pre: 'v', want,
  line: [['flop', [[3, 'bet', 0.6], [0, 'call']]], ['turn', street === 'river' ? [[3, 'bet', 0.6], [0, 'call']] : [[3, 'bet', frac]]], ...(street === 'river' ? [['river', [[3, 'bet', frac]]]] : [])] });
ITEMS.push(
  cm('cm1', 'Kd9d', 'Ks8d4c2h6s', 0.7, 'call'), cm('cm2', 'Ad5d', 'Ks9d7c2h3s', 0.75, 'call'), cm('cm3', 'Qc Jc'.replace(' ', ''), 'Qh8d3s2c5h', 0.7, 'call'),
  cm('cm4', '9h9s', 'Ad8s4c2h6d', 0.7, 'call'), cm('cm5', 'Jd Td'.replace(' ', ''), 'Js7h3c2d9s', 0.6, 'call', 'turn'), cm('cm6', 'Ah Qh'.replace(' ', ''), 'Kc8s3d2h6s', 0.7, 'call'),
  cm('cm7', '7s6s', 'Kd Th2c3s9d'.replace(' ', ''), 0.75, 'fold'), cm('cm8', '5h4h', 'Ad9s7c2d8h', 0.8, 'fold'), cm('cm9', 'Tc8c', 'Kh Jd4s9c2d'.replace(' ', ''), 0.75, 'fold'),
  cm('cm10', 'Ks Qs'.replace(' ', ''), 'Kc7d3h2s9c', 0.6, 'call'), cm('cm11', '4s4d', 'Qd9c8h2s6d', 0.7, 'fold'), cm('cm12', 'AdJd', 'Js9s8c3h2d', 0.7, 'call'));
// pot control with one pair multiway: facing a bet with one pair, 3-way (call, do not build the pot) + unbet weak pairs
const pcf = (id, hero, board, vs, want, frac = 0.6) => ({ id, rung: 'club-post-pot-control', hero, board, v: vs, pre: 'h', want,
  line: [['flop', [[vs[0][0], 'bet', frac], ...vs.slice(1).map(([s]) => [s, 'call'])]]] });
ITEMS.push(
  pcf('pc1', 'AhJd', 'Jc8s3d', [[3, 'casual'], [4, 'fish']], 'call'), pcf('pc2', 'KsQd', 'Qd7h2c', [[3, 'fish'], [4, 'casual']], 'call'),
  pcf('pc3', 'AsKd', 'Kh9c4s', [[3, 'casual'], [4, 'bigfish']], 'call'), pcf('pc4', 'Td9d', '9h5s2c', [[3, 'fish'], [4, 'casual']], 'call'),
  pcf('pc5', 'QcQd', '9s5h2d', [[3, 'casual'], [4, 'fish']], 'call'), pcf('pc6', 'AdQh', 'Qs6c3h', [[3, 'fish'], [4, 'bigfish'], [6, 'casual']], 'call', 0.75),
  pcf('pc7', 'JhTh', 'Js6d2c', [[3, 'casual'], [4, 'fish']], 'call'), pcf('pc8', 'Ac8c', '8h5d2s', [[3, 'fish'], [4, 'casual']], 'call', 0.75),
  pcf('pc9', '7s7d', 'Kd9c3h', [[3, 'casual'], [4, 'fish']], 'fold', 0.75), pcf('pc10', 'KdKh', 'Ks8d3c', [[3, 'fish'], [4, 'casual']], 'raise'),
  pcf('pc11', '6s5d', '6h Kc2s'.replace(' ', ''), [[3, 'casual'], [4, 'fish']], 'fold', 0.75), pcf('pc12', 'AhKs', 'Ad7c2s', [[3, 'casual'], [4, 'fish']], 'call'));
// pad shorter boards (mw/pc items define a 3-card flop; turn items need a 4th card)
const TURN_CARD = { pc7: '2d', pc8: '5c' };
for (const it of ITEMS) {
  if (it.rung === 'club-post-pot-control' || it.rung === 'club-post-mw-cbet') { const need = it.line[it.line.length - 1][0] === 'turn' ? 8 : 6; if (it.board.length < need) it.board += TURN_CARD[it.id] || '2d'; }
  it.id = it.rung + ':' + it.id;
}

const SIZE = (a) => a;
if (import.meta.url === 'file://' + process.argv[1]) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const out = path.resolve(ROOT, arg('--out', 'data/club-post-items.json')), only = arg('--only', null);
  const spots = [], t0 = Date.now();
  for (const it of ITEMS) { if (only && it.rung !== only) continue; const s = runItem(it); spots.push(s); console.log(s.id.padEnd(34), s.want.padEnd(6), s.pick.padEnd(10), s.close ? 'close' : 'clear', s.opts.map(o => `${o.key}:${o.bb}`).join(' ')); }
  fs.writeFileSync(out, JSON.stringify({ v: 1, model: MODEL, built: 'build-time (tools/build-club-post-items.js), seeded BR runs', spots }, null, 1) + '\n');
  console.log(`wrote ${out} (${spots.length} items) in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
