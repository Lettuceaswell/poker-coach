#!/usr/bin/env node
// HEAL W2-CURRICULUM teach-back gate: a stage-1 player takes the rung's idea text literally; does that rule hold on the rung's checkpoint
// (attempts 0 and 1) and on the next rung on the path? Literal followers, written from the rung text only.
// Usage: node tools/heal/teachback-test.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const P = await import('../../js/club-post-ladder.js');
const H = await import('../../js/handclass.js');
const J = (f) => JSON.parse(fs.readFileSync(ROOT + '/data/' + f, 'utf8'));
const floor = J('floor-items.json');
const items = P.mergeItems(J('club-post-items.json'), floor), drl = J('postflop-club-drills.json');
const served = items; // trust gate is applied inside the ladder pools
const RK = '23456789TJQKA', SU = { '♠': 0, '♥': 1, '♦': 2, '♣': 3 };
const card = (t) => { const r = t.slice(0, -1) === '10' ? 'T' : t.slice(0, -1); return RK.indexOf(r) * 4 + SU[t.slice(-1)]; };
const cards = (s) => (s || '').trim().split(/\s+/).filter(Boolean).map(card);
const rankOf = (c) => c >> 2, suitOf = (c) => c & 3;

// 1 hand-class: the seven classes as the idea text defines them (handclass is the same definition, B-127)
const handClass = (it) => H.classify(cards(it.hand), cards(it.board))?.strength;
// 2 position: "small blind first, then the big blind, then around the table, and the button last"
const ORDER = ['small blind', 'big blind', 'first seat (UTG)', 'UTG+1', 'middle seat', 'hijack', 'cutoff', 'button'];
const pos = (it) => { const m = it.q.match(/You are in the (.*?)\. In the pot with you: the (.*?)\./); const me = ORDER.indexOf(m[1]); const them = m[2].split(/, the | and the /).map(s => ORDER.indexOf(s.replace(/^the /, ''))); return them.every(t => t < me) ? 'last' : them.every(t => t > me) ? 'first' : 'middle'; };
// 3 hands-to-play: read the seat's chart words ("pairs 9-9 and up, suited aces A-9 and up, ...")
const SEAT = { 'first seat': 'UTG', 'second seat': 'UTG1', 'middle seat': 'MP', hijack: 'HJ', cutoff: 'CO', button: 'BTN' };
const NAMES = { ace: 'A', king: 'K', queen: 'Q', jack: 'J', ten: 'T', nine: '9', eight: '8', seven: '7', six: '6', five: '5', four: '4', three: '3', two: '2', deuce: '2' };
const PL = { aces: 'A', kings: 'K', queens: 'Q', jacks: 'J', tens: 'T', nines: '9', eights: '8', sevens: '7', sixes: '6', fives: '5', fours: '4', threes: '3' };
const rk = (x) => (x === '10' ? 'T' : x);
const chartSays = (it) => {
  const seat = it.seat || SEAT[Object.keys(SEAT).find(k => it.q.includes('the ' + k))];
  const w = (floor.chart[seat] || {}).words || '';
  const h = it.hand.toLowerCase(); let r1, r2, suited = /suited/.test(h) && !/offsuit/.test(h), pair = false;
  const pm = h.match(/pocket (\w+?)s?$/) || h.match(/pair of (\w+)/);
  if (pm) { pair = true; r1 = r2 = NAMES[pm[1]] || rk(pm[1]).toUpperCase(); }
  else { const pr = h.split(/[- ]/); r1 = NAMES[pr[0]] || rk(pr[0]).toUpperCase(); r2 = NAMES[pr[1]] || rk(pr[1]).toUpperCase(); if (RK.indexOf(r2) > RK.indexOf(r1)) [r1, r2] = [r2, r1]; }
  const ge = (a, b) => RK.indexOf(a) >= RK.indexOf(b);
  for (const seg of w.replace(/^[^:]*: /, '').replace(/\.$/, '').split(/, /)) {
    let x;
    if ((x = seg.match(/^pairs (\w+)-\w+ and up/))) { if (pair && ge(r1, rk(x[1]))) return 'raise'; continue; }
    if ((x = seg.match(/^(suited|offsuit) (\w+) (\w+)-(\w+)( and up)?$/))) { if (!pair && (x[1] === 'suited') === suited && PL[x[2]] === r1 && (x[5] ? ge(r2, rk(x[4])) : rk(x[4]) === r2)) return 'raise'; continue; }
    if ((x = seg.match(/^(?:also )?(\w+)-(\w+) (suited|offsuit)$/))) { if (!pair && rk(x[1]) === r1 && rk(x[2]) === r2 && (x[3] === 'suited') === suited) return 'raise'; }
  }
  return 'fold';
};
// 4 outs: flush draw 9, open-ended 8, gutshot 4, both about 15; x2 one card, x4 all-in on the flop
const outsCount = (it) => H.classify(cards(it.hand), cards(it.board)).outs || 0;
const outs = (it) => {
  if (it.mode) { const pct = it.outs * (it.mode === 'next' ? 2 : 4); return it.opts.reduce((b, o) => Math.abs(+o.key.slice(1) - pct) < Math.abs(+b.key.slice(1) - pct) ? o : b).key; }
  return 'o' + outsCount(it);
};
// 5 whos-who: hands played + bets or calls
const whos = (it) => {
  const q = it.q; let n = (q.match(/played (\d+) of the last 10/) || q.match(/about (\d+) hands? in 10/) || [])[1];
  n = n ? +n : /almost every|every hand/.test(q) ? 9 : /few hands|1 or 2 hands/.test(q) ? 2 : null;
  const bets = /bets or raises|raises (almost|most|every)|bets and raises|3-bets/.test(q), calls = /calls/.test(q) && !bets;
  const keys = it.opts.map(o => o.key);
  const rd = q.match(/most likely (?:a |an )?.*?\(about (\d+) in 10\)/); if (rd) return +rd[1] <= 4 ? 'average' : keys.find(k => k !== 'average');
  if (/raised three hands in a row|bluffed/.test(q)) return 'maniac';
  if (/raised (three|two|a few) hands in an hour|each time with a big pair/.test(q)) return 'reg';
  if (/unsure|not sure|only seen|one hand|first orbit|just sat/i.test(q) && keys.includes('average')) return 'average';
  if (n == null && /calls most flops|limps into most/.test(q)) n = 7;
  if (n == null && /limps into some/.test(q)) n = 4;
  const bets2 = bets || /bets big|raises before the flop|keeps betting/.test(q);
  if (n == null) return keys.includes('average') ? 'average' : null;
  if (n >= 8 && !bets2) return keys.includes('bigfish') ? 'bigfish' : 'station';
  if (n >= 6) return bets2 ? 'maniac' : 'station';
  if (bets2 && !/bet big once/.test(q)) return 'reg';
  return n >= 3 ? 'casual' : 'reg';
};

const FOL = { 'club-floor-hand-class': handClass, 'club-floor-position': pos, 'club-floor-hands-to-play': chartSays, 'club-floor-outs': outs, 'club-floor-whos-who': whos };
const out = {};
for (const id of Object.keys(FOL)) {
  const c0 = P.checkpointItems(served, id, 0, drl), c1 = P.checkpointItems(served, id, 1, drl, c0.map(x => x.id));
  const res = [...c0, ...c1].map(it => ({ id: it.id, q: (it.q || '').slice(0, 90), pick: it.pick, his: FOL[id](it) }));
  const miss = res.filter(r => r.his !== r.pick);
  out[id] = { n: res.length, ok: res.length - miss.length, miss };
}
// next-rung checks
const rung = (id) => floor.spots.filter(x => x.rung === id);
const nx = {};
// hand-class -> position: no hand there (n/a); its next use is outs: a hand named "a draw" has outs, a made class is not counted as a draw
{ const o = rung('club-floor-outs').filter(x => !x.mode && x.hand); const bad = o.filter(x => (handClass(x) === 'draw') !== (x.pick !== 'o0') && !(x.pick !== 'o0' && handClass(x) !== 'nothing' && handClass(x) !== 'draw'));
  nx['club-floor-hand-class'] = { next: 'club-floor-position (no hand: n/a); first use club-floor-outs', n: o.length, ok: o.length - bad.length, miss: bad.map(x => x.id + ' ' + x.hand + ' / ' + x.board + ' class ' + handClass(x) + ' outs ' + x.pick) }; }
// position -> hands-to-play: "acting last is worth chips" => a hand the early seat raises, a later seat raises too
{ const h = rung('club-floor-hands-to-play'); const ord = ['UTG', 'UTG1', 'MP', 'HJ', 'CO', 'BTN']; const bad = [];
  for (const a of h) for (const b of h) if (a.hand === b.hand && ord.indexOf(a.seat) < ord.indexOf(b.seat) && a.pick === 'raise' && b.pick === 'fold') bad.push(`${a.hand}: raise ${a.seat}, fold ${b.seat}`);
  nx['club-floor-position'] = { next: 'club-floor-hands-to-play', n: h.length, ok: h.length - bad.length, miss: bad }; }
// hands-to-play -> outs: preflop list says nothing about outs; first later preflop use: none on the path. Check the chart words hold on every hands-to-play item
{ const h = rung('club-floor-hands-to-play'); const bad = h.filter(x => chartSays(x) !== x.pick);
  nx['club-floor-hands-to-play'] = { next: 'club-floor-outs (no preflop spot: n/a); whole hands-to-play pool', n: h.length, ok: h.length - bad.length, miss: bad.map(x => x.id + ' ' + x.q.slice(0, 80) + ' pick ' + x.pick) }; }
// outs -> whos-who: n/a; first use light-call: a draw calls when outs x 2 beats the price
{ const lc = items.spots.filter(x => x.rung === 'club-post-light-call' && x.strength === 'draw' && x.toCall); const bad = [];
  for (const x of lc) { const top = Math.max(...cards(x.board).map(v => v >> 2)), o = outsCount(x) + 3 * cards(x.hand).filter(v => (v >> 2) > top).length, price = x.toCall / (x.pot + x.toCall); const his = o * 2 / 100 > price ? 'call' : 'fold'; if (his !== x.pick) bad.push(`${x.id} ${x.hand} / ${x.board}: ${o} outs x2 = ${o * 2}% vs price ${(price * 100).toFixed(0)}% -> ${his}, pick ${x.pick}`); }
  nx['club-floor-outs'] = { next: 'club-floor-whos-who (no draw: n/a); first use club-post-light-call draws', n: lc.length, ok: lc.length - bad.length, miss: bad }; }
// whos-who -> light-call: the bettor is named with a whos-who type word, and the light-call answer is read against that type's range
{ const lc = items.spots.filter(x => x.rung === 'club-post-light-call' && x.line); const TYPES = /calling station|big fish|maniac|casual player|regular|player you don't know|unknown|table average/;
  const bad = lc.filter(x => !TYPES.test(x.line));
  nx['club-floor-whos-who'] = { next: 'club-post-light-call', n: lc.length, ok: lc.length - bad.length, miss: bad.map(x => x.id + ' ' + x.line.slice(0, 80)) }; }
const pool = {}; for (const id of Object.keys(FOL)) { const w = rung(id); const bad = w.filter(x => FOL[id](x) !== x.pick); pool[id] = { n: w.length, ok: w.length - bad.length, miss: bad.map(x => x.id) }; }
let bad = 0;
for (const [tag, o] of [['checkpoint (attempts 1 and 2)', out], ['next rung', nx], ['whole pool', pool]]) for (const [id, r] of Object.entries(o)) {
  const pass = r.ok === r.n && r.n > 0; if (!pass) bad++;
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${tag}${r.next ? ' (' + r.next + ')' : ''}: the literal rule gets ${r.ok}/${r.n}${pass ? '' : ' ' + JSON.stringify(r.miss).slice(0, 400)}`);
}
console.log(bad ? `FAIL teachback-test: ${bad} groups` : 'PASS teachback-test: the first five rungs\' rules hold on their checkpoints, their pools and the next rung');
process.exit(bad ? 1 : 0);
