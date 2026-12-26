#!/usr/bin/env node
// Builds data/club-post-items.json: the worked examples and drill/checkpoint items of the six ClubWPT postflop rungs.
// Every item is a hand-described spot run through the pool best-response engine (js/postflop/poolbr.js brAnswer, robust on);
// the stored options carry BB per option with intervals, the pick and the "close" flag. Items where another option is graded 'good'
// against the pick by the shared rule (br-view.js gradeOptions: overlapping and under 1 BB, or within 0.5 BB) are kept but flagged close. Shape follows HOOKS.md postflop-club-drills spots.
// Usage: taskset -c 2-7,14-15 node tools/build-club-post-items.js [--out data/club-post-items.json] [--only rungId]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { brAnswer, MODEL, reasonFromStored } from '../js/postflop/poolbr.js';
import { brAnswerMulti } from './multiseed-price.js';
import { gradeOptions } from '../js/br-view.js';
import { untrustedPick } from '../js/trust-gate.js';
import { evalCards } from '../js/postflop/eval7.js';
import { classify } from '../js/handclass.js';
import * as CL from './count-lib.js';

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
    rake: { pct: 0.05, capBB: 6 }, stacks, live, history: hist, reads, button: BUTTON, nSeats: SEATS };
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

// the reason names types in the engine's words; the item's line uses NAMES above, so the reason must use the same words (2026-12-08)
const ENGINE_WORDS = { 'a calling station': NAMES.fish, 'a big fish': NAMES.bigfish };
export const lineWords = (t) => String(t || '').replace(/\b([Aa]) (calling station|big fish)\b/g, (m, a, w) => { const r = ENGINE_WORDS['a ' + w]; return a === 'A' ? r[0].toUpperCase() + r.slice(1) : r; });
export function runItem(it, opts = {}) {
  const spot = buildSpot(it);
  // 2026-12-17 (DECISIONS D33): priced on 5 seeds at a fixed 600 samples (tools/multiseed-price.js), never one seed on a time budget:
  // a flop answer moved with the seed (pc16 call on seed 7, fold on 5 of 5 others) and with the machine's load
  const r = brAnswerMulti(spot, { seed: 7, samples: 600, ...opts });
  const rd = brAnswer(spot, { seed: 7, samples: 600, depCheck: true, sensitivity: false, flips: false }); // E015: the engine's own "depends on the table" test
  r.robust = { ...r.robust, dep: rd.robust.dep };
  const fam = (k) => k.split(':')[0];
  const best = {}; for (const x of r.options) { const f = fam(x.key); if (!best[f] || x.bb > best[f].bb) best[f] = x; }
  const o = ['fold', 'check', 'call', 'bet', 'raise'].filter(f => best[f]).map(f => best[f]);
  const sorted = o.slice().sort((a, b) => b.bb - a.bb), gap = sorted.length > 1 ? sorted[0].bb - sorted[1].bb : 99;
  const pickFam = sorted[0].key;
  // close (B-003/B-004): another option is graded 'good' against the pick by the shared rule (br-view gradeOptions): either is fine
  const close = o.some(x => x.key !== pickFam && gradeOptions(sorted[0], x).tier === 'good');
  // HEAL W1-WIRE: a table-model item whose pick the trust gate withholds (a bluff into a station, a multiway bet, a river call) is
  // marked withheld (kept for its id, never served graded: trust-gate keepSpot / club-post-ladder ladderKeep skip it)
  const withheld = untrustedPick({ street: spot.street, toCall: spot.toCall, nPlayers: spot.live.length, pick: pickFam, answer: r, reason: r.reason });
  return { ...(withheld ? { withheld } : {}), ...(r.bluffVsStation ? { bluffVsStation: true } : {}), id: it.id, rung: it.rung, street: spot.street, nPlayers: spot.live.length, board: pretty(it.board.slice(0, { flop: 6, turn: 8, river: 10 }[spot.street])), hand: pretty(it.hero),
    pot: +(spot.pot / BB).toFixed(1), toCall: +(spot.toCall / BB).toFixed(1), line: LINE_WORDS(it),
    opts: o.map(x => ({ key: x.key, label: x.label, bb: +x.bb.toFixed(2), lo: +x.lo.toFixed(2), hi: +x.hi.toFixed(2) })), pick: pickFam, close, gap: +gap.toFixed(2), sizeNote: 'bet and raise rows show the best-paying size', ...(r.robust && r.robust.dep && fam(r.pick) === fam(pickFam) ? { engineDep: { if: r.robust.dep.read, alt: fam(r.robust.dep.alt), bb: Math.round(r.robust.dep.gainBB * 10) / 10, pool: r.robust.dep.pool } } : {}), reason: lineWords(pickFam === r.pick ? r.reason && r.reason.text : reasonFromStored(spot, o, pickFam, close).reason.text), want: it.want }; // W1-WIRE: the reason argues for the stored pick (B-197)
}

// ---------------- equity-checked contrast items (B-030 b) ----------------
// The trust gate withholds the table model's pick for calling or raising a river bet (its maniac / passive claims failed the research
// check), which left the fold rung all Fold and the maniac rung almost no calls. These hand-authored contrast items do not use the
// table model: each states the bettor's range as hands at least as strong as a reference holding, counts every combination that is
// not blocked by the board or his cards, and prices fold / call / raise from how often his hand wins (ties half), with ClubWPT rake
// (5% capped at 8 BB). lo / hi come from a tighter and a looser version of the range, so a pick is "clear" only when it wins under
// every version. Raise: he calls with the hands at least as strong as the `calls` reference and folds the rest.
const RANKS = '23456789TJQKA';
const rakeOf = (pot) => Math.min(0.05 * pot, 6); // ClubWPT cap at the default stake (CLUBWPT.md, W1-WIRE)
function rangeVs(boardC, heroC, refScore) { // combos at least as strong as the reference: [{c1, c2, s}]
  const dead = new Set([...boardC, ...heroC]), out = [];
  for (let a = 0; a < 52; a++) { if (dead.has(a)) continue; for (let b = a + 1; b < 52; b++) { if (dead.has(b)) continue;
    const s = evalCards([...boardC, a, b]); if (s >= refScore) out.push({ c1: a, c2: b, s }); } }
  return out;
}
// a reference is a holding ('KhTc') or a kind ('kind:twopair', 'kind:pair:K', 'kind:ace-high': tools/count-lib.js refOfKind)
const refOf = (boardC, ref, dead = []) => (ref === 'any' ? -1 : String(ref).startsWith('kind:') ? CL.refOfKind(boardC, dead, ref.slice(5)) : evalCards([...boardC, ...cards(ref)]));
function eqVs(heroScore, range) { if (!range.length) return 1; let w = 0; for (const r of range) w += heroScore > r.s ? 1 : heroScore === r.s ? 0.5 : 0; return w / range.length; }
export function runEquityItem(it) {
  const spot = buildSpot(it), boardC = spot.board, heroC = spot.hero, hs = evalCards([...boardC, ...heroC]);
  const P = spot.pot / BB, b = spot.toCall / BB, stack = spot.stacks[0];
  const R = Math.min(+(b * 2.5).toFixed(1), +(stack).toFixed(1)), allIn = R >= stack - 1e-9;
  const evs = {};
  for (const v of ['tight', 'mid', 'loose']) {
    const range = rangeVs(boardC, heroC, refOf(boardC, it.range[v], heroC)), eq = eqVs(hs, range);
    const call = eq * (P + b - rakeOf(P + b)) - b;
    let raise = null;
    if (it.calls) { const cr = range.filter(r => r.s >= refOf(boardC, it.calls[v], heroC)), c = range.length ? cr.length / range.length : 0, eqC = eqVs(hs, cr), fin = P + R + (R - b);
      raise = (1 - c) * (P - rakeOf(P)) + c * (eqC * (fin - rakeOf(fin)) - R); }
    evs[v] = { eq, n: range.length, call, raise };
  }
  const mk = (key, label, f) => { const xs = ['tight', 'mid', 'loose'].map(v => f(evs[v])); return { key, label, bb: +xs[1].toFixed(2), lo: +Math.min(...xs).toFixed(2), hi: +Math.max(...xs).toFixed(2) }; };
  const o = [{ key: 'fold', label: 'Fold', bb: 0, lo: 0, hi: 0 }, mk('call', `Call ${+b.toFixed(1)} BB`, e => e.call)];
  if (it.calls) o.push(mk(`raise:${R}`, allIn ? `All-in ${R} BB` : `Raise to ${R} BB`, e => e.raise));
  const sorted = o.slice().sort((x, y) => y.bb - x.bb), pick = sorted[0].key, gap = sorted[0].bb - sorted[1].bb;
  const close = o.some(x => x.key !== pick && gradeOptions(sorted[0], x).tier === 'good');
  const eqm = evs.mid.eq, pct = (x) => Math.round(100 * x);
  const who = it.v[0][1] === 'maniac' ? 'a maniac bets here with' : 'a passive player bets this big with';
  const reason = `Counted, not modelled: of the ${evs.mid.n} hands ${who} (${it.rangeWords}), your hand wins about ${pct(eqm)}% (${pct(Math.min(evs.tight.eq, evs.loose.eq))}-${pct(Math.max(evs.tight.eq, evs.loose.eq))}% for a tighter or looser range). You need ${pct(b / (P + b))}% to call.`
    + (it.calls ? ` A raise gets called by ${it.callsWords}.` : '');
  return { id: it.id, rung: it.rung, street: spot.street, nPlayers: spot.live.length, board: pretty(it.board.slice(0, 10)), hand: pretty(it.hero),
    pot: +P.toFixed(1), toCall: +b.toFixed(1), line: LINE_WORDS(it), opts: o, pick, close, gap: +gap.toFixed(2), src: 'equity', pool: it.pool,
    eq: { mid: +eqm.toFixed(3), tight: +evs.tight.eq.toFixed(3), loose: +evs.loose.eq.toFixed(3), need: +(b / (P + b)).toFixed(3), range: it.range, calls: it.calls || null },
    sizeNote: 'priced by counting hands, not by the table model', reason, want: it.want };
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

// v9 (2026-12-18): four more fold-river pairs, appended so E013's item indices stay put. E013 on v9 marked fr16's fold
// 'depends on the table', leaving 2 firm pairs (fr3, fr14: a fish's big river bet into a middle pocket pair on an ace/king-high board),
// under the curriculum's 40% contrast-pair bar. Same shape; each twin holds a set on the same board.
ITEMS.push(...[['fr17','6c6d','AcTs7d3h2s','fish',1.0],['fr18','4s4d','KhQd9c7s2h','fish',0.9],['fr19','8c8d','AdJc5h3sTs','fish',1.0],['fr20','7h7s','KcJd8h4s3c','fish',0.9]]
  .map(([id,h,b,a,f]) => huRiverFacing(id,h,b,a,f,'')));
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
// HEAL W1-LADDER: more pot-control spots on the merged engine. The trust gate withholds every multiway raise, so pc1-pc12 lost their
// "raise" picks; these weak and medium pairs face a small or a big flop bet 3-4 ways (call small, fold big). All run, none hand-picked:
// whatever comes out close, flat or withheld is skipped by the Ladder (ladderKeep / isFlat / close).
const PC3 = [[3, 'casual'], [4, 'fish']], PC3b = [[3, 'fish'], [4, 'casual']], PC4 = [[3, 'casual'], [4, 'fish'], [6, 'bigfish']];
ITEMS.push(...[
  ['pc13', '9s8s', 'Kd9c3h', PC3, 0.33], ['pc14', '6c6d', 'Jh9s3c', PC3b, 0.33], ['pc15', 'Ah7h', 'Kc7d2s', PC3, 0.4], ['pc16', 'QdTd', 'KsTh4c', PC3b, 0.33],
  ['pc17', '8c8d', 'Ts6h2c', PC3, 0.5], ['pc18', 'Jc9c', 'Qh9d5s', PC3b, 0.33], ['pc19', '5s5h', 'Td8c2h', PC3, 0.33], ['pc20', 'KcTc', 'AhTd6s', PC3b, 0.4],
  ['pc21', 'Ad4d', '4c9hKs', PC3, 0.33], ['pc22', '7h6h', '8d6c2s', PC3b, 0.4], ['pc23', 'TsTc', 'Qd8h3s', PC3, 0.4], ['pc24', '9h9d', 'Jc7s4h', PC3b, 0.33],
  ['pc25', 'KhTh', 'Td7c3s', PC4, 0.33], ['pc26', '8s8h', 'Kc6d2h', PC4, 0.33], ['pc27', 'Ac5c', '5d9hJs', PC4, 0.33], ['pc28', 'JsTs', 'Th8d4c', PC4, 0.4],
  ['pc29', '9c9s', 'Ad7h3c', PC3, 0.8], ['pc30', 'Qh9h', '9d6s2c', PC3b, 0.9], ['pc31', '7c7s', 'Jd8h5c', PC4, 0.75], ['pc32', 'Kd8d', '8c5h3s', PC4, 0.9],
  ['pc33', '4h4s', 'Qc9d7h', PC3, 0.33], ['pc34', 'AsTs', 'Kh Td 5c'.replace(/ /g, ''), PC3b, 0.5], ['pc35', 'Ts9c', '9s4h2d', PC3, 0.5], ['pc36', '3c3d', 'Kh8s6d', PC3b, 0.33],
].map(([id, h, b, v, f]) => pcf(id, h, b, v, '', f)));
// B-030 b: equity-checked contrast items (runEquityItem). pool 'cp' = checkpoint only, 'drill' = Ladder drills only (held apart).
const eqLine = (frac) => [['flop', [[3, 'bet', 0.5], [0, 'call']]], ['turn', [[3, 'bet', 0.6], [0, 'call']]], ['river', [[3, 'bet', frac]]]];
const PASSIVE_WORDS = 'top pair with a good kicker or better; tighter: two pair or better; looser: any top pair';
const pv = (id, pool, hero, board, arch, frac, range, calls = null, callsWords = '') => ({ id, rung: 'club-post-fold-river', src: 'equity', pool, hero, board, v: [[3, arch]], pre: 'v',
  line: eqLine(frac), range, rangeWords: PASSIVE_WORDS, calls, callsWords, want: calls ? 'raise' : 'call' });
const mn = (id, pool, hero, board, frac, tight) => ({ id, rung: 'club-post-call-maniac', src: 'equity', pool, hero, board, v: [[3, 'maniac']], pre: 'v',
  line: eqLine(frac), range: { tight, mid: 'any', loose: 'any' }, rangeWords: 'any two cards; tighter: bottom pair or better', want: 'call' });
export const EQ_ITEMS = [
  // call: sets and two pair made with both cards beat what a passive player bets big for value
  pv('fre1', 'cp', '9c9d', 'Kd9h4s2c7h', 'casual', 0.8, { tight: 'Kc4c', mid: 'KhTc', loose: 'Ks3d' }),
  pv('fre2', 'drill', 'KhQc', 'KsQd5c3h8s', 'fish', 0.8, { tight: 'Kc5d', mid: 'KcJd', loose: 'Kc6d' }),
  pv('fre3', 'cp', '5h5c', 'AcJd5s9h2c', 'casual', 0.75, { tight: 'Ah9d', mid: 'AhTd', loose: 'Ah3d' }),
  pv('fre4', 'drill', '4c4d', 'Qh8s4h2dJc', 'casual', 0.9, { tight: 'Qd8d', mid: 'QdTd', loose: 'Qd5c' }),
  pv('fre5', 'cp', 'AdJh', 'AsJc6d3h9c', 'fish', 0.8, { tight: 'Ah6s', mid: 'AhTs', loose: 'Ah4s' }),
  pv('fre6', 'drill', '7h7c', 'Kc7s3d9h2s', 'casual', 0.8, { tight: 'Kd3c', mid: 'KdTc', loose: 'Kd4c' }),
  // raise: the best possible hand; he calls a raise with his strongest hands
  pv('frn1', 'cp', 'AhKh', 'Qh7h2h9c4s', 'casual', 0.75, { tight: 'Qc9d', mid: 'QcTd', loose: 'Qc5d' }, { tight: '7c7d', mid: 'Qd9d', loose: 'QcJc' }, 'two pair or better (a set or better if he is tight, top pair with a good kicker if he is loose)'),
  pv('frn2', 'drill', 'JdTc', '9s8h7d2c3s', 'fish', 0.8, { tight: '9c8c', mid: '9cTd', loose: '9c4d' }, { tight: '9d9c', mid: '9c8c', loose: '9cKd' }, 'two pair or better (a set if he is tight, top pair with a good kicker if he is loose)'),
  Object.assign(pv('frn3', 'cp', '8d8h', 'Kh8c3d8s2h', 'casual', 0.8, { tight: 'KcQc', mid: 'KcTc', loose: 'Kc4c' }, { tight: 'KdKc', mid: 'KcQc', loose: 'Kc4c' }, 'a king with a good kicker or better (only kings full if he is tight, any king if he is loose)'),
    { rangeWords: 'a king or better, which on this paired board is really one pair; tighter: a king with a good kicker; looser: any king' }),
  pv('frn4', 'drill', 'QdQc', 'Qs9h4d2c7s', 'bigfish', 0.75, { tight: '9c7c', mid: 'QcJd', loose: 'Qc3d' }, { tight: '9d9c', mid: 'Qh9c', loose: 'QcJc' }, 'two pair or better (a set if he is tight, top pair with a good kicker if he is loose)'),
  // maniac: one pair beats the many weak hands a maniac bets
  mn('cme1', 'cp', 'Kd9d', 'Ks8d4c2h6s', 0.7, '2d3c'), mn('cme2', 'drill', 'QcJc', 'Qh8d3s2c5h', 0.75, '2d4c'),
  mn('cme3', 'cp', '9h9s', 'Ad8s4c2h6d', 0.7, '2d3c'), mn('cme4', 'drill', 'Jd9d', 'Js7h3c2d8s', 0.8, '2c4c'),
  mn('cme5', 'cp', 'TcTd', 'Qd7h4s2c9h', 0.8, '2d3d'), mn('cme6', 'drill', 'QdTd', 'Qs9h5c3d2s', 0.75, '2c4c'),
  mn('cme7', 'cp', 'Kh8h', 'Kd7c4s3h2c', 0.7, '2d5d'), mn('cme8', 'drill', '7s7d', 'Th5c3s2d9c', 0.75, '2c4h'),
];

// ---------------- HEAL W2-CURRICULUM: contrast twins (B-229 a) ----------------
// A twin is a near-identical spot with the opposite answer that differs in ONE cue (the hand, or the price). Twins carry `twinOf`
// (the other half's id) and `cue`; annotatePairs() below writes `pair` / `pairCue` on both halves when both are clear, kept and opposite.
const RNK = '23456789TJQKA';
const topRanks = (board) => board.match(/../g).map(x => x[0]).sort((x, y) => RNK.indexOf(y) - RNK.indexOf(x));
// fold-river: the same board, bettor and size, but a set: counted (the passive bettor's big river bets: a top pair or better)
const pvAuto = (id, twinOf, hero, board, arch, frac) => { const t = topRanks(board);
  return { id, rung: 'club-post-fold-river', src: 'equity', twinOf, cue: 'your hand: a set beats the top pairs he bets big with; one pair (or less) does not', pool: 'drill', hero, board, v: [[3, arch]], pre: 'v',
    line: eqLine(frac), range: { tight: 'kind:twopair', mid: 'kind:pair:' + t[0], loose: 'kind:pair:' + t[1] }, rangeWords: 'a pair of the top card or better; tighter: two pair or better; looser: second pair or better', want: 'call' }; };
EQ_ITEMS.push(
  pvAuto('frt1', 'fr1', '4h4d', 'Ks8d4c2h6s', 'casual', 0.8), pvAuto('frt2', 'fr2', '5h5c', 'KhJs5d3c2s', 'casual', 0.9), pvAuto('frt3', 'fr3', '9d9c', 'AhJs4d2h9s', 'fish', 1.0),
  pvAuto('frt4', 'fr4', '8h8d', 'Js8c4d2h6s', 'casual', 0.75), pvAuto('frt5', 'fr5', '7h7c', 'Th7d3s2c8h', 'bigfish', 0.8), pvAuto('frt6', 'fr6', '6s6c', '9h6h2c3dKs', 'casual', 0.8),
  pvAuto('frt11', 'fr11', '7s7h', 'Kd7c3s2h9d', 'casual', 0.75), pvAuto('frt13', 'fr13', '3c3s', 'Kd9c3h2d7s', 'casual', 0.8), pvAuto('frt14', 'fr14', '8h8d', 'Ah9s8c4h2d', 'fish', 0.9),
  pvAuto('frt16', 'fr16', '4h4c', 'Ks9c4d6h2c', 'bigfish', 0.8),
  pvAuto('frt17', 'fr17', '3c3d', 'AcTs7d3h2s', 'fish', 1.0), pvAuto('frt18', 'fr18', '9h9d', 'KhQd9c7s2h', 'fish', 0.9),
  pvAuto('frt19', 'fr19', '5c5d', 'AdJc5h3sTs', 'fish', 1.0), pvAuto('frt20', 'fr20', '8c8s', 'KcJd8h4s3c', 'fish', 0.9));
// call-maniac (2026-12-25, the rung's return): two kinds of twin, all counted. (a) the same board, maniac and size with a hand that beats
// almost nothing (fold); (b) the same middle pair, board and size against a passive bettor, who bets this big with top pair or better (fold).
const MN_HAND = 'your hand: one pair beats the weak hands a maniac bets; a hand with nothing does not', MN_WHO = 'who bets: a maniac bets this big with almost anything; a passive player needs top pair or better';
const mnT = (id, twinOf, hero, board, frac, tight) => Object.assign(mn(id, 'drill', hero, board, frac, tight), { twinOf, cue: MN_HAND, want: 'fold' });
EQ_ITEMS.push(
  mnT('cmt1', 'cme1', '7s3s', 'Ks8d4c2h6s', 0.7, '2d3c'), mnT('cmt2', 'cme2', '7s6s', 'Qh8d3s2c5h', 0.75, '2d4c'), mnT('cmt3', 'cme3', '7s3s', 'Ad8s4c2h6d', 0.7, '2d3c'),
  mnT('cmt4', 'cme4', '5d4d', 'Js7h3c2d8s', 0.8, '2c4c'), mnT('cmt5', 'cme5', '6s5s', 'Qd7h4s2c9h', 0.8, '2d3d'), mnT('cmt6', 'cme6', '7h6h', 'Qs9h5c3d2s', 0.75, '2c4c'),
  mnT('cmt7', 'cme7', '8c6c', 'Kd7c4s3h2c', 0.7, '2d5d'), mnT('cmt8', 'cme8', '7c6s', 'Th5c3s2d9c', 0.75, '2c4h'));
[['8h8c', 'Kc9h5d2s3h', 'casual', 0.75, '2d4c'], ['TsTh', 'Ah7c4d2s8h', 'fish', 0.8, '2c3h'], ['9dTd', 'Kh9s6c3d2h', 'casual', 0.7, '2c4s'], ['JhJd', 'Qc8d5s2h4c', 'fish', 0.75, '2d3s'],
  ['8s7s', 'Qd8c4h2d3s', 'casual', 0.8, '2c5h'], ['6d6h', 'Js5c4d2h9d', 'fish', 0.7, '2s3c'], ['8s8c', 'Ad9h6s3c2d', 'casual', 0.75, '2h4d'], ['TcJc', 'KdTh5s3h2c', 'fish', 0.8, '2d4h']]
  .forEach(([h, b, arch, f, tight], i) => EQ_ITEMS.push(mn(`cmw${i + 1}`, 'drill', h, b, f, tight),
    Object.assign(pvAuto(`cmp${i + 1}`, `cmw${i + 1}`, h, b, arch, f), { rung: 'club-post-call-maniac', cue: MN_WHO, want: 'fold' })));
// river checked to you, heads-up: check or bet two thirds of the pot, counted against his river hands and the ones that call.
// station (no-bluff-station): reached the river with ace-high or better (tighter: any pair); calls with any pair (looser: ace-high
// or better). thin value, a casual player: reached it with ace-high or better (tighter: any pair; looser: any two); calls with any
// pair (tighter: second pair or better; looser: ace-high or better). The pick must be best under every one of the three (byRange).
export function runCheckedItem(it) {
  const spot = buildSpot(it), boardC = spot.board, heroC = spot.hero, P = spot.pot / BB, b = +(P * 2 / 3).toFixed(1), t = topRanks(it.board.slice(0, 10));
  const R = { tight: 'pair:' + t[4], mid: 'ace-high', loose: it.rung === 'club-post-no-bluff-station' ? 'ace-high' : 'any' }, // a station who called twice holds ace-high or better
    CALLS = { tight: it.rung === 'club-post-no-bluff-station' ? 'pair:' + t[4] : 'pair:' + t[1], mid: 'pair:' + t[4], loose: 'ace-high' }; // a station calls with any pair even on the tight side
  const ev = {};
  for (const v of ['tight', 'mid', 'loose']) {
    const rg = CL.rangeAtLeast(boardC, heroC, CL.refOfKind(boardC, heroC, R[v])), ref = CL.refOfKind(boardC, heroC, CALLS[v]);
    const cl = rg.filter(r => r[2] >= ref), c = rg.length ? cl.length / rg.length : 0, fin = P + 2 * b;
    ev[v] = { eq: CL.eqNow(boardC, heroC, rg), c, eqC: CL.eqNow(boardC, heroC, cl) };
    ev[v].check = ev[v].eq * (P - CL.rakeOf(P)); ev[v].bet = (1 - c) * (P - CL.rakeOf(P)) + c * (ev[v].eqC * (fin - CL.rakeOf(fin)) - b);
  }
  const mk = (key, label, f) => { const xs = ['tight', 'mid', 'loose'].map(v => f(ev[v])); return { key, label, bb: +xs[1].toFixed(2), lo: +Math.min(...xs).toFixed(2), hi: +Math.max(...xs).toFixed(2) }; };
  const o = [mk('check', 'Check', e => e.check), mk(`bet:${b}`, `Bet ${b} BB`, e => e.bet)];
  const sorted = o.slice().sort((x, y) => y.bb - x.bb), pick = sorted[0].key, gap = sorted[0].bb - sorted[1].bb;
  // close unless the pick is the best option under the tighter, the middle AND the looser range (byRange keeps the three)
  const byRange = Object.fromEntries(['tight', 'mid', 'loose'].map(v => [v, { check: +ev[v].check.toFixed(2), [`bet:${b}`]: +ev[v].bet.toFixed(2) }]));
  const pickWins = ['tight', 'mid', 'loose'].every(v => o.every(x => x.key === pick || byRange[v][pick] > byRange[v][x.key]));
  const close = !pickWins || o.some(x => x.key !== pick && gradeOptions(sorted[0], x).tier === 'good');
  const c = classify(heroC, boardC), who = it.v[0][1] === 'casual' ? 'a casual player' : 'a calling station', pct = (x) => Math.round(100 * x);
  const reason = `Counted, not modelled: ${who} reaches the river here with ace-high or better and calls a two-thirds pot bet with any pair (about ${pct(ev.mid.c)}% of his hands). Your ${c.name} beats ${pct(ev.mid.eqC)}% of the hands that call. ${pick === 'check' ? 'Too few worse hands call: check.' : 'Enough worse hands call: bet.'}`;
  return { id: it.id, rung: it.rung, street: spot.street, nPlayers: spot.live.length, board: pretty(it.board.slice(0, 10)), hand: pretty(it.hero), pot: +P.toFixed(1), toCall: 0, line: LINE_WORDS(it),
    opts: o, pick, close, gap: +gap.toFixed(2), src: 'equity', pool: it.pool || 'drill', twinOf: it.twinOf, cue: it.cue,
    byRange, eq: { mid: +ev.mid.eq.toFixed(3), calls: +ev.mid.c.toFixed(3), eqCallers: +ev.mid.eqC.toFixed(3) }, sizeNote: 'priced by counting hands, not by the table model', reason, want: it.want };
}
// pick a holding of a class on a board, deterministically (first in a fixed scan that fits)
function holdingOf(board, test, skip = 0) {
  const bc = cards(board); let k = 0;
  for (let a = 51; a >= 0; a--) for (let b2 = a - 1; b2 >= 0; b2--) { if (bc.includes(a) || bc.includes(b2)) continue; const c = classify([a, b2], bc); if (!test(c, a, b2)) continue; if (k++ < skip) continue;
    const s = (x) => RNK[x >> 2] + 'shdc'[x & 3]; return s(a) + s(b2); }
  return null;
}
export const CHECKED_ITEMS = [];
const chk = (rung, arch, board, i) => {
  const kindA = rung === 'club-post-no-bluff-station' ? (c, x, y) => c.strength === 'nothing' && !c.plays && (x >> 2) < 11 && (y >> 2) < 11 : (c) => c.strength === 'weak' && c.pairRank !== 'top';
  const kindB = rung === 'club-post-no-bluff-station' ? (c) => c.strength === 'strong' : (c) => c.strength === 'strong' && c.pairRank === 'top';
  const a = holdingOf(board, kindA, i % 5), b = holdingOf(board, kindB, i % 3); if (!a || !b) return;
  const tag = rung === 'club-post-no-bluff-station' ? 'nbc' : 'tvc', cue = rung === 'club-post-no-bluff-station' ? 'your hand: a station calls with any pair, so a bet with nothing loses and a bet with a strong hand gets paid'
    : 'your hand: top pair with a good kicker beats most of the pairs that call; a weak pair beats too few of them';
  CHECKED_ITEMS.push({ ...huRiverChecked(rung, `${tag}${i}a`, a, board, arch, 'check'), twinOf: `${rung}:${tag}${i}b`, cue }, { ...huRiverChecked(rung, `${tag}${i}b`, b, board, arch, 'bet'), twinOf: `${rung}:${tag}${i}a`, cue });
};
['Kd7h2c3s5d', 'Qd9c3s2h4c', 'KdTh2c3s9d', 'Ad9s7c2d8h', '9d6h3c2sJd', 'Ah8d4c2s3d', 'Kd8s3c2h7d', 'Qs8h4c2d9h', 'Js8s4d9d2c', 'Td7h4s2c9d'].forEach((b, i) => chk('club-post-no-bluff-station', i % 2 ? 'bigfish' : 'fish', b, i + 1));
['Ks8d4c2h6s', 'QhTs5d3c2s', 'As9d8c4h2d', 'Jc7d4s2h9c', 'Ah9s5c3h2d', 'Th7d3s2c8h', 'Kd8c3s2h5d', 'Ks9d8c3h2s', 'Kd7s4c2h9d', 'Qs8d3c2h6s'].forEach((b, i) => chk('club-post-thin-value', i % 2 ? 'fish' : 'casual', b, i + 1));
for (const it of CHECKED_ITEMS) it.id = it.rung + ':' + it.id;
// pot control: the same weak / decent pair facing a small bet (call) and a big bet (fold), table model, 3-4 ways
const PC_TWINS = [['pc13', 0.85], ['pc14', 0.85], ['pc15', 0.9], ['pc16', 0.85], ['pc17', 0.9], ['pc22', 0.9], ['pc23', 0.85], ['pc28', 0.9], ['pc4', 0.33], ['pc8', 0.33], ['pc11', 0.33], ['pc29', 0.33], ['pc26', 0.9], ['pc19', 0.9]];
for (const [oid, frac] of PC_TWINS) {
  const o = ITEMS.find(x => x.id === oid); if (!o) throw new Error('no ' + oid);
  const t = JSON.parse(JSON.stringify(o)); t.id = 'pct' + oid.slice(2); t.line[0][1][0][2] = frac; t.want = '';
  t.twinOf = 'club-post-pot-control:' + oid; t.cue = 'the price: the same pair against the same players; a small bet is worth a call, a big bet is not';
  ITEMS.push(t);
}
for (const it of EQ_ITEMS) it.id = it.rung + ':' + it.id;
// pad shorter boards (mw/pc items define a 3-card flop; turn items need a 4th card)
const TURN_CARD = { pc7: '2d', pc8: '5c' };
for (const it of ITEMS) {
  if (it.rung === 'club-post-pot-control' || it.rung === 'club-post-mw-cbet') { const need = it.line[it.line.length - 1][0] === 'turn' ? 8 : 6; if (it.board.length < need) it.board += TURN_CARD[it.id] || '2d'; }
  it.id = it.rung + ':' + it.id;
}

const SIZE = (a) => a;
// B-229 a: write `pair` / `pairCue` on both halves of every twin whose halves are both clear, served (trust gate) and opposite.
// The model items keep their bytes otherwise; a pair id is the sorted pair of ids.
export function annotatePairs(spots) {
  const by = Object.fromEntries(spots.map(x => [x.id, x])), fam = (k) => String(k).split(':')[0];
  const served = (x) => x.src === 'equity' || (!x.withheld && !untrustedPick({ street: x.street, toCall: x.toCall, nPlayers: x.nPlayers, pick: x.pick, answer: x.bluffVsStation ? { bluffVsStation: true } : null }));
  for (const x of spots) { delete x.pair; delete x.pairCue; }
  let n = 0;
  for (const x of spots) {
    if (!x.twinOf || x.pair) continue;
    const tid = x.twinOf.includes(':') ? x.twinOf : x.rung + ':' + x.twinOf, y = by[tid];
    if (!y || y.pair || x.close || y.close || !served(x) || !served(y) || fam(x.pick) === fam(y.pick)) continue;
    const id = [x.id, y.id].sort().join('|'); x.pair = y.pair = id; x.pairCue = y.pairCue = x.cue || y.cue; n++;
  }
  console.log(`contrast pairs: ${n}`);
  return n;
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const out = path.resolve(ROOT, arg('--out', 'data/club-post-items.json')), only = arg('--only', null);
  // --equity-only: keep every table-model item of the current file byte for byte (ids, picks, close and reasons unchanged) and
  // (re)build only the equity-checked items, which are exact counts and take a second
  const eqOnly = process.argv.includes('--equity-only');
  const spots = [], t0 = Date.now(), log = (s) => console.log(s.id.padEnd(34), (s.want || '').padEnd(6), s.pick.padEnd(10), s.close ? 'close' : 'clear', s.opts.map(o => `${o.key}:${o.bb}`).join(' '));
  // --add (HEAL W1-LADDER): keep every spot of the current file byte for byte and run only the ITEMS whose id it does not hold yet
  const addOnly = process.argv.includes('--add');
  let keptModel = null; // D16: kept table-model items keep the stamp they were priced on (only a full re-price stamps MODEL)
  if (addOnly) { const cur = JSON.parse(fs.readFileSync(out, 'utf8')); keptModel = cur.model; const have = new Set(cur.spots.map(x => x.id)); spots.push(...cur.spots.filter(x => x.src !== 'equity'));
    for (const it of ITEMS) { if (have.has(it.id) || (only && it.rung !== only)) continue; const s = runItem(it); spots.push(s); log(s); } }
  else if (eqOnly) { const cur = JSON.parse(fs.readFileSync(path.resolve(ROOT, arg('--from', 'data/club-post-items.json')), 'utf8')); keptModel = cur.model; spots.push(...cur.spots.filter(x => x.src !== 'equity')); }
  else for (const it of ITEMS) { if (only && it.rung !== only) continue; const s = runItem(it); spots.push(s); log(s); }
  for (const it of EQ_ITEMS) { if (only && it.rung !== only) continue; const s = runEquityItem(it); if (it.twinOf) Object.assign(s, { twinOf: it.twinOf, cue: it.cue }); spots.push(s); log(s); }
  for (const it of CHECKED_ITEMS) { if (only && it.rung !== only) continue; const s = runCheckedItem(it); spots.push(s); log(s); }
  // table-model twins: runItem does not carry twinOf / cue, so copy them from ITEMS by id (also fixes spots kept by --add / --equity-only)
  const itemBy = Object.fromEntries(ITEMS.map(x => [x.id, x]));
  for (const s of spots) { const it = itemBy[s.id]; if (it && it.twinOf) Object.assign(s, { twinOf: it.twinOf, cue: it.cue }); }
  annotatePairs(spots);
  // E013: the "depends on the table" marks (ids from the frozen E013 run; re-run E013 when the picks are re-priced); a spot
  // E013 never ran is marked from the engine's own check (engineDep, E015)
  console.log(`depends on the table: ${(await import('./mark-table-dep.mjs')).markTableDep(spots)}`);
  fs.writeFileSync(out, JSON.stringify({ v: 1, model: keptModel && keptModel !== MODEL ? keptModel : MODEL, built: 'build-time (tools/build-club-post-items.js), seeded BR runs; src "equity" items priced by counting hands', spots }, null, 1) + '\n');
  console.log(`wrote ${out} (${spots.length} items) in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
