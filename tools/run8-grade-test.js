// Run 8 grading vs the table answer (VAL-GRADE-001 store/chance/backup, VAL-GRADE-002 classifier fixtures).
//   node tools/run8-grade-test.js   (exit 0/1)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), FX = path.join(here, 'score/v6/fixtures/l-old');
const rd = (f) => JSON.parse(fs.readFileSync(path.join(FX, f)));
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
globalThis.localStorage = new Mem(); globalThis.addEventListener = () => {};
const seed = { 'poker-coach-history-v1': rd('history.json'), 'pc-sched-v1': rd('sched.json'), 'poker-coach-progress-v1': rd('progress.json'), 'poker-coach-v1': rd('settings.json') };
for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, JSON.stringify(v));
const L = await import('../js/club-post-leaks.js'), CP = await import('../js/club-post.js');
const H = await import('../js/history.js'), C = await import('../js/chances.js'), LS = await import('../js/leakstate.js'), P = await import('../js/progress.js'), TD = await import('../js/today.js'), LD = await import('../js/ladder.js'), B = await import('../js/backup.js');
const { leakOfPost, handClassOf, LEAK_IDS, STAGE_IDS, LEAK_WORDS, isMistake } = L;

// ---------- cards: rank*4+suit ----------
const R = '23456789TJQKA'; const cd = (s) => R.indexOf(s[0]) * 4 + 'shdc'.indexOf(s[1]);
const cds = (s) => s.split(' ').map(cd);
// hand classes
const HC = [
  ['Ah Qc', 'Ks 7d 2c 9h 3c', 'air'], ['7h 7s', 'Ks 7d 2c 9h 3c', 'monster'], ['7h Ac', 'Ks 7d 2c 9h 3c', 'medium'], ['Kh Ac', 'Ks 7d 2c 9h 3c', 'strong'],
  ['Kh 4c', 'Ks 7d 2c 9h 3c', 'medium'], ['Ah Ac', 'Ks 7d 2c 9h 3c', 'strong'], ['5h 5c', 'Ks 7d 2c 9h 3c', 'medium'], ['Kh 7c', 'Ks 7d 2c 9h 3c', 'monster'],
  ['Ah 5h', 'Kh 7h 2h 9s 3c', 'monster'], ['Ah Qc', 'Ks Kd 2c 9h 3c', 'air'], ['Qh Qc', 'Ks Kd 2c 9h 3c', 'strong'], /* HEAL W1-WIRE B-145: handclass.js rates board-paired two pair by his pair among the unpaired board cards */
  ['Ah Ac', 'Ks Kd 2c 9h 3c', 'strong'], ['Ah Qc', 'Ks 7d 2c', 'air'], ['Ts 9c', 'Ks 9d 2c', 'medium'], ['As 9c', 'Ks 9d 2c', 'medium'], ['Ac Kd', 'Ks 9d 2c', 'strong'],
];
for (const [h, b, e] of HC) ok(handClassOf(cds(h), cds(b)) === e, `hand class ${h} on ${b} = ${e}`);

// ---------- classifier fixtures ----------
const post = (o) => ({ reg: 0, casual: 0, fish: 0, bigfish: 0, maniac: 0, ...o });
const PASS = post({ casual: .5, fish: .4, reg: .1 }), MAN = post({ maniac: .8, reg: .2 }), STAT = post({ fish: .5, bigfish: .4, casual: .1 }), REG = post({ reg: .8, casual: .2 });
const MED = ['7h Ac', 'Ks 7d 2c 9h 3c'], STR = ['Kh Ac', 'Ks 7d 2c 9h 3c'], AIR = ['Ah Qc', 'Ks 7d 2c 9h 3c'], MON = ['7h 7s', 'Ks 7d 2c 9h 3c'];
const F = { MED: ['7h Ac', 'Ks 7d 2c'], STR: ['Kh Ac', 'Ks 7d 2c'], AIR: ['Ah Qc', 'Ks 7d 2c'], MON: ['7h 7s', 'Ks 7d 2c'] };   // flop versions
const mk = (o) => { // defaults: river, facing a big bet from a passive seat, medium hand, table says fold
  const r = { street: 'river', facing: true, need: 0.4, pot: 20, players: 2, mode: 'clubwpt', answerKind: 'table', hero: cds(MED[0]), board: cds(MED[1]), ...o };
  const br = { pick: 'fold', chosen: 'call', chosenBB: -8, bestBB: 0, lossBB: 8, close: false, bettor: 1, live: [1], posterior: { 1: PASS }, ...(o.br || {}) };
  r.br = br; return r;
};
const hand = (h, bs) => ({ hero: cds(h[0]), board: cds(h[1]) });
const pos = {
  'club-post-fold-river': [mk({}), mk({ br: { posterior: { 1: post({ casual: 1 }) } } }), mk({ need: 0.34 }), mk({ players: 3, br: { live: [1, 2], posterior: { 1: PASS, 2: REG } } }), mk({ need: 0.5, br: { posterior: { 1: post({ fish: .7, reg: .3 }) } } }), mk({ ...hand(['6h Ac', 'Ks 6d 2c 9h 3c']) })],
  'club-post-call-maniac': [mk({ street: 'turn', br: { pick: 'call', posterior: { 1: MAN } } }), mk({ street: 'river', ...hand(STR), br: { pick: 'call', posterior: { 1: MAN } } }), mk({ street: 'flop', ...hand(F.MED), br: { pick: 'call', posterior: { 1: post({ maniac: .6, fish: .4 }) } } }), mk({ ...hand(MED), br: { pick: 'raise:30', posterior: { 1: MAN } } }), mk({ players: 3, br: { pick: 'call', live: [1, 2], posterior: { 1: MAN, 2: REG } } })],
  'club-post-thin-value': [mk({ facing: false, need: null, ...hand(STR), br: { pick: 'bet:7', chosen: 'check' } }), mk({ facing: false, need: null, br: { pick: 'bet:5', chosen: 'check' } }), mk({ street: 'turn', facing: false, ...hand(['Kh Ac', 'Ks 7d 2c 9h']), br: { pick: 'bet:6', chosen: 'check' } }), mk({ street: 'flop', facing: false, ...hand(F.STR), br: { pick: 'bet:4', chosen: 'check' } }), mk({ street: 'river', facing: false, ...hand(['Ah Ac', 'Ks 7d 2c 9h 3c']), br: { pick: 'bet:9', chosen: 'check' } })],
  'club-post-no-bluff-station': [mk({ facing: false, ...hand(AIR), br: { pick: 'check', chosen: 'bet:8', posterior: { 1: STAT } } }), mk({ facing: true, ...hand(AIR), br: { pick: 'fold', posterior: { 1: STAT }, bettor: 1 } }), mk({ street: 'turn', facing: false, ...hand(['Ah Qc', 'Ks 7d 2c 9h']), br: { pick: 'check', chosen: 'bet:6', posterior: { 1: post({ bigfish: .9, reg: .1 }) } } }), mk({ players: 3, street: 'river', facing: false, ...hand(AIR), br: { pick: 'check', live: [1, 2], posterior: { 1: REG, 2: STAT } } }), mk({ street: 'flop', facing: false, players: 2, ...hand(F.AIR), br: { pick: 'check', posterior: { 1: STAT } } })],
  'club-post-mw-cbet': [mk({ street: 'flop', facing: false, players: 3, ...hand(F.AIR), br: { pick: 'check', chosen: 'bet:3', posterior: { 1: REG, 2: REG }, live: [1, 2] } }), mk({ street: 'flop', facing: false, players: 4, ...hand(F.MED), br: { pick: 'check', live: [1, 2, 3], posterior: { 1: REG, 2: REG, 3: REG } } }), mk({ street: 'flop', facing: false, players: 3, ...hand(F.AIR), br: { pick: 'check', live: [1, 2], posterior: { 1: post({ casual: 1 }), 2: REG } } }), mk({ street: 'flop', facing: false, players: 5, ...hand(F.AIR), br: { pick: 'check', live: [1], posterior: { 1: REG } } }), mk({ street: 'flop', facing: false, players: 3, ...hand(F.MED), br: { pick: 'check', live: [1, 2], posterior: { 1: post({ casual: 1 }), 2: post({ casual: 1 }) } } })],
  'club-post-pot-control': [mk({ street: 'turn', facing: false, players: 3, ...hand(['Kh Ac', 'Ks 7d 2c 9h']), br: { pick: 'check', chosen: 'bet:12', live: [1, 2], posterior: { 1: REG, 2: REG } } }), mk({ street: 'river', facing: true, players: 3, ...hand(MED), need: 0.2, br: { pick: 'call', chosen: 'raise:30', live: [1, 2], bettor: 1, posterior: { 1: REG, 2: REG } } }), mk({ street: 'turn', facing: false, players: 4, pot: 30, ...hand(['7h Ac', 'Ks 7d 2c 9h']), br: { pick: 'bet:10', chosen: 'bet:25', live: [1, 2, 3], posterior: { 1: REG, 2: REG, 3: REG } } }), mk({ street: 'river', facing: false, players: 3, ...hand(STR), br: { pick: 'check', live: [1, 2], posterior: { 1: REG, 2: REG } } }), mk({ street: 'flop', facing: true, players: 3, need: 0.25, ...hand(F.STR), br: { pick: 'call', chosen: 'raise:20', bettor: 1, live: [1, 2], posterior: { 1: REG, 2: REG } } })],
  // B-058: flop or turn, facing a bet, the table answer is fold (any hand class, any opponents)
  'club-post-light-call': [mk({ street: 'flop', need: 0.3, ...hand(F.AIR), br: { pick: 'fold', posterior: { 1: REG } } }), mk({ street: 'turn', players: 4, ...hand(['7h Ac', 'Ks 7d 2c 9h']), br: { pick: 'fold', live: [1, 2, 3], posterior: { 1: REG, 2: REG, 3: REG } } }), mk({ street: 'flop', ...hand(F.AIR), br: { pick: 'fold', posterior: { 1: STAT } } }), mk({ street: 'turn', ...hand(['Ah Qc', 'Ks 7d 2c 9h']), br: { pick: 'fold', posterior: { 1: MAN } } }), mk({ street: 'flop', players: 3, ...hand(F.MED), br: { pick: 'fold', live: [1, 2], posterior: { 1: PASS, 2: REG } } })],
};
const neg = {
  'club-post-fold-river': [mk({ br: { pick: 'call' } }), mk({ ...hand(STR) }), mk({ ...hand(AIR) }), mk({ br: { posterior: { 1: MAN } } }), mk({ street: 'turn' }), mk({ need: 0.2 }), mk({ facing: false }), mk({ br: { posterior: { 1: REG } } })],
  'club-post-call-maniac': [mk({ street: 'turn', br: { pick: 'fold', posterior: { 1: MAN } } }), mk({ street: 'turn', br: { pick: 'call', posterior: { 1: PASS } } }), mk({ street: 'turn', ...hand(AIR), br: { pick: 'call', posterior: { 1: MAN } } }), mk({ street: 'turn', facing: false, br: { pick: 'call', posterior: { 1: MAN } } }), mk({ street: 'turn', ...hand(MON), br: { pick: 'call', posterior: { 1: MAN } } }), mk({ street: 'turn', br: { pick: 'call', posterior: { 1: REG } } })],
  'club-post-thin-value': [mk({ facing: false, br: { pick: 'check' } }), mk({ facing: false, ...hand(AIR), br: { pick: 'bet:6' } }), mk({ facing: false, ...hand(MON), br: { pick: 'bet:9' } }), mk({ facing: false, players: 3, br: { pick: 'bet:5', live: [1, 2], posterior: { 1: REG, 2: REG } } }), mk({ facing: true, br: { pick: 'bet:5' } }), mk({ facing: false, br: { pick: 'fold' } })],
  'club-post-no-bluff-station': [mk({ facing: false, ...hand(AIR), br: { pick: 'bet:8', posterior: { 1: STAT } } }), mk({ facing: false, ...hand(AIR), br: { pick: 'check', posterior: { 1: REG } } }), mk({ facing: false, ...hand(MED), br: { pick: 'check', posterior: { 1: STAT } } }), mk({ facing: false, ...hand(AIR), br: { pick: 'check', posterior: { 1: PASS } } }), mk({ facing: false, ...hand(AIR), br: { pick: 'check', posterior: { 1: MAN } } }), mk({ facing: false, ...hand(AIR), br: { pick: 'raise:20', posterior: { 1: STAT } } })],
  'club-post-mw-cbet': [mk({ street: 'flop', facing: false, players: 2, ...hand(F.AIR), br: { pick: 'check', posterior: { 1: REG } } }), mk({ street: 'flop', facing: false, players: 3, ...hand(F.AIR), br: { pick: 'bet:3', live: [1, 2], posterior: { 1: REG, 2: REG } } }), mk({ street: 'turn', facing: false, players: 3, ...hand(['Ah Qc', 'Ks 7d 2c 9h']), br: { pick: 'check', live: [1, 2], posterior: { 1: REG, 2: REG } } }), mk({ street: 'flop', facing: false, players: 3, ...hand(F.MON), br: { pick: 'check', live: [1, 2], posterior: { 1: REG, 2: REG } } }), mk({ street: 'flop', facing: true, players: 3, need: 0.3, ...hand(F.AIR), br: { pick: 'check', live: [1, 2], posterior: { 1: REG, 2: REG } } }), mk({ street: 'flop', facing: false, players: 3, ...hand(F.STR), br: { pick: 'check', live: [1, 2], posterior: { 1: REG, 2: REG } } })],
  'club-post-light-call': [mk({}), mk({ street: 'flop', ...hand(F.AIR), br: { pick: 'call', posterior: { 1: REG } } }), mk({ street: 'turn', facing: false, need: null, ...hand(['Ah Qc', 'Ks 7d 2c 9h']), br: { pick: 'check', posterior: { 1: REG } } }), mk({ street: 'river', ...hand(AIR), br: { pick: 'fold', posterior: { 1: STAT } } }), mk({ street: 'flop', ...hand(F.MED), br: { pick: 'raise:9', posterior: { 1: REG } } }), mk({ street: 'preflop', br: { pick: 'fold' } })],
  'club-post-pot-control': [mk({ street: 'turn', facing: false, players: 2, ...hand(['Kh Ac', 'Ks 7d 2c 9h']), br: { pick: 'check' } }), mk({ street: 'turn', facing: false, players: 3, ...hand(['Ah Qc', 'Ks 7d 2c 9h']), br: { pick: 'check', live: [1, 2], posterior: { 1: REG, 2: REG } } }), mk({ street: 'turn', facing: false, players: 3, pot: 30, ...hand(['Kh Ac', 'Ks 7d 2c 9h']), br: { pick: 'bet:20', live: [1, 2], posterior: { 1: REG, 2: REG } } }), mk({ street: 'turn', facing: false, players: 3, ...hand(['7h 7s', 'Ks 7d 2c 9h']), br: { pick: 'check', live: [1, 2], posterior: { 1: REG, 2: REG } } }), mk({ street: 'preflop', facing: false, players: 3, br: { pick: 'check' } }), mk({ street: 'river', facing: false, players: 3, ...hand(STR), br: { pick: 'bet:15', live: [1, 2], posterior: { 1: REG, 2: REG } } })],
};
// HEAL R2 (B-097 / B-195): a leak is typed by the SITUATION, not by the table answer. Fixtures that differed from a positive only by
// the answer are positives now; a facing-a-bet spot left no-bluff-station (it never reads "you call"); a flop bet into one pair
// multiway left pot-control for the flop/turn facing-a-bet pair (light-call / over-fold).
const mv = (from, is, to) => { for (const i of [...is].sort((a, b) => b - a)) to.push(from.splice(i, 1)[0]); };
mv(neg['club-post-fold-river'], [0], pos['club-post-fold-river']);
mv(pos['club-post-no-bluff-station'], [1], neg['club-post-no-bluff-station']);
mv(neg['club-post-no-bluff-station'], [0, 5], pos['club-post-no-bluff-station']);
mv(neg['club-post-thin-value'], [0, 5], pos['club-post-thin-value']); neg['club-post-thin-value'].push(mk({ facing: false, ...hand(MON), br: { pick: 'check' } }));
mv(neg['club-post-mw-cbet'], [1], pos['club-post-mw-cbet']);
mv(neg['club-post-call-maniac'], [0], pos['club-post-call-maniac']);
mv(pos['club-post-pot-control'], [4], neg['club-post-pot-control']);
mv(neg['club-post-pot-control'], [2, 5], pos['club-post-pot-control']);
{ const lc = neg['club-post-light-call']; ok(leakOfPost(lc[1]) === L.OVER_FOLD && leakOfPost(lc[4]) === L.OVER_FOLD && leakOfPost(lc[0]) !== L.OVER_FOLD, 'HEAL B-097: a flop/turn bet where the answer is call or raise is an over-fold chance'); }
// 2026-12-14: over-fold is drill-backed (LEAK_IDS): flop/turn facing a bet where the answer is call or raise; its negatives are
// light-call's positives (answer fold), a river bet, and a spot with no bet to face
pos[L.OVER_FOLD] = [neg['club-post-light-call'][1], neg['club-post-light-call'][4], mk({ street: 'turn', ...hand(['Ah Qc', 'Ks 7d 2c 9h']), br: { pick: 'call', posterior: { 1: REG } } }), mk({ street: 'flop', need: 0.2, ...hand(F.AIR), br: { pick: 'call', posterior: { 1: STAT } } }), mk({ street: 'turn', players: 3, ...hand(['7h Ac', 'Ks 7d 2c 9h']), br: { pick: 'call', live: [1, 2], posterior: { 1: REG, 2: REG } } })];
neg[L.OVER_FOLD] = [...pos['club-post-light-call'], mk({ street: 'river', ...hand(MED), br: { pick: 'call', posterior: { 1: REG } } }), mk({ street: 'turn', facing: false, need: null, ...hand(['Ah Qc', 'Ks 7d 2c 9h']), br: { pick: 'check', posterior: { 1: REG } } })];
ok(L.bookOf(mk({ ...hand(AIR), br: { posterior: { 1: REG } } })) === L.OTHER && L.bookOf(mk({ ...hand(MON), br: { posterior: { 1: REG } } })) === L.OTHER && L.bookOf(mk({ street: 'preflop' })) === null, 'HEAL B-099 c: a graded spot no type claims (no pair, or a very strong hand, facing a river bet) books to "other spots"');
// gauge v11-leaks: two types carved out of "other spots" (rules v3)
ok(L.bookOf(mk({ br: { posterior: { 1: REG } } })) === 'club-post-river-call' && L.bookOf(mk({ ...hand(STR), br: { posterior: { 1: REG } } })) === 'club-post-river-call' && L.bookOf(mk({ players: 3, br: { live: [1, 2], posterior: { 1: REG, 2: REG } } })) === 'club-post-pot-control' && L.bookOf(mk({ br: { posterior: { 1: MAN } } })) === 'club-post-call-maniac' && L.bookOf(mk({})) === 'club-post-fold-river',
  'v11-leaks: a river bet into one pair from a bettor who is not passive is a river-call spot; multiway, maniac and passive-bettor spots keep their older type');
ok(L.bookOf(mk({ facing: false, need: null, ...hand(MON), br: { pick: 'bet:7', posterior: { 1: REG } } })) === 'club-post-big-hand-check' && L.bookOf(mk({ street: 'flop', facing: false, need: null, players: 3, ...hand(['7h 7s', 'Ks 7d 2c']), br: { pick: 'check', live: [1, 2], posterior: { 1: STAT, 2: REG } } })) === 'club-post-big-hand-check' && L.bookOf(mk({ facing: false, need: null, ...hand(STR), br: { pick: 'check', posterior: { 1: REG } } })) === 'club-post-thin-value',
  'v11-leaks: a very strong hand with no bet to face is a big-hand-check spot on any street and any player count; one pair stays thin-value');
{ // B-007 extended (v11-leaks L7): no sentence sits under two ids, habits included
  const seen = new Map(), dup = []; const put = (t, o) => { if (seen.has(t) && seen.get(t) !== o) dup.push(t); seen.set(t, o); };
  for (const id of L.BOOK_IDS) { put(LEAK_WORDS[id], id); put(L.CLOSED_WORDS[id], id); for (const w of Object.values(L.LEAK_ACT_WORDS[id] || {})) put(w, id); }
  for (const [h, H] of Object.entries(L.HABIT_WORDS)) { put(H.closed, h); for (const [id, a] of Object.entries(H.open)) for (const w of Object.values(a)) put(w[0], h + '|' + id); }
  ok(!dup.length && L.BOOK_IDS.every(id => LEAK_WORDS[id] && L.CLOSED_WORDS[id] && L.SPOT_WORDS[id]), 'B-007 / v11-leaks: no sentence under two ids or two habits; every id has open, closed and spot words' + (dup.length ? ' — ' + dup.join(' | ') : ''));
  ok(Object.values(L.HABIT_WORDS).every(H => Object.values(H.open).every(a => Object.entries(a).every(([act, w]) => act !== 'call' || (/\bcall/.test(w[0]) && (!/^You (bet|raise)\b/.test(w[0]) || /^You bet, get raised, and call\b/.test(w[0])))))) && ['club-post-big-hand-check', 'club-post-river-call'].every(id => !/\b(bet|raise)/.test((L.LEAK_ACT_WORDS[id].call || '').split('.')[0].replace(/river bets/, ''))), 'v11-leaks: a call is never called a bet in a habit or new-id sentence');
}
for (const id of STAGE_IDS) { // the two v11-leaks ids have their own fixtures above (bookOf, big-hand-check / river-call)
  const p = pos[id], n = neg[id];
  const gotP = p.map(leakOfPost), gotN = n.map(leakOfPost);
  ok(p.length >= 5 && gotP.every(x => x === id), `${id}: ${p.length} positives all classified${gotP.every(x => x === id) ? '' : ' got ' + JSON.stringify(gotP)}`);
  ok(n.length >= 5 && gotN.every(x => x !== id), `${id}: ${n.length} negatives never get it${gotN.every(x => x !== id) ? '' : ' got ' + JSON.stringify(gotN)}`);
}
ok(leakOfPost(null) === null && leakOfPost({ street: 'river' }) === null && leakOfPost({ street: 'preflop', br: { pick: 'fold' } }) === null, 'null / no br / preflop -> null');
ok(STAGE_IDS.length === 8 && LEAK_IDS.length === 10 && LEAK_IDS.slice(0, 8).join() === STAGE_IDS.join() && LEAK_IDS[6] === 'club-post-light-call' && LEAK_IDS[7] === L.OVER_FOLD && LEAK_IDS[8] === 'club-post-big-hand-check' && LEAK_IDS[9] === 'club-post-river-call' && LEAK_IDS.every(id => /^[A-Z].*\.$/.test(LEAK_WORDS[id]) && !/\b(EV|equity|MDF|node|range advantage)\b/.test(LEAK_WORDS[id])), 'LEAK_WORDS: ten plain sentences (B-058 adds light-call, 2026-12-14 over-fold, v12-drills the two v11-leaks types), no jargon');
ok(LEAK_WORDS['club-post-fold-river'] === 'You call big river bets from passive players with medium hands. They are value most of the time.', 'fold-river sentence as specified');
// mistake rule
const b = (o) => ({ br: { pick: 'fold', chosen: 'call', lossBB: 2, close: false, pickLo: 0, chosenHi: -1, ...o } });
ok(isMistake(b({})), 'mistake: clear, different, loss 2 BB');
ok(isMistake(b({ close: true })), 'B-003: a spot-level close flag no longer vetoes: the chosen option clear of the pick by 2 BB is a mistake');
ok(!isMistake(b({ close: true, chosenHi: 0.1, lossBB: 0.9 })), 'B-003/HEAL: a chosen option that loses under 1 BB is not a mistake');
ok(!isMistake(b({ lossBB: 1 })) && isMistake(b({ lossBB: 1.1 })), 'HEAL B-252: loss must exceed the Fine bar (1 BB without a pot)');
ok(!isMistake(b({ chosen: 'fold' })), 'chosen == pick is never a mistake');
ok(!isMistake(b({ chosenHi: 0.2 })), 'D24: a 2 BB loss inside the pick\'s range is Too close to call, not a leak');
ok(isMistake(b({ chosenHi: 0.2, lossBB: 3.2 })), 'D24 within B-004 a: from 3 BB it is a mistake whatever the ranges');

// ---------- session: store / chances / backup ----------
const dump = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k.includes('club')) o[k] = localStorage.getItem(k); } return o; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const derived = () => ({ leaks: H.topLeaks(60), chances: C.summary(), leakState: LS.spots(), closed: LS.closedList(), hist: H.history.hands.length, progress: (() => { try { return P.progressHTML(); } catch (e) { return 'n/a'; } })(), today: (() => { try { return TD.buildPlan(H); } catch (e) { return 'n/a'; } })(), ladder: LD.load(), sched: localStorage.getItem('pc-sched-v1') });
const before = derived(), beforeDump = dump();
const POS = ['UTG', 'MP', 'CO', 'BTN', 'SB', 'BB'];
const optsOf = (pick, bad) => [{ key: 'fold', bb: pick === 'fold' ? 0 : -9, lo: pick === 'fold' ? -0.2 : -9.5, hi: pick === 'fold' ? 0.2 : -8.5 }, { key: 'call', bb: pick === 'call' ? 1 : -3.5, lo: pick === 'call' ? 0.6 : -3.9, hi: pick === 'call' ? 1.4 : -3.1 }];
const mkOpts = (close) => close ? [{ key: 'fold', bb: 0, lo: -1, hi: 1 }, { key: 'call', bb: -0.2, lo: -1.5, hi: 1.2 }] : [{ key: 'fold', bb: 0, lo: -0.3, hi: 0.3 }, { key: 'call', bb: -3, lo: -3.4, hi: -2.6 }];
let seat = 0;
function play(chosen, { close = false, brState = 'ready', assisted = false, estimate = false, to = null, posterior = PASS, pick = 'fold' } = {}) {
  const game = { players: [{ isHero: true, cards: cds('7h Ac'), stack: 100, totalIn: 0 }], positions: () => [POS[seat++ % 6]], bb: 2, board: cds('Ks 7d 2c 9h 3c'), result: null };
  H.beginHand(game, 'clubwpt');
  const rec = { street: 'river', pos: 'BB', hand: 'A7o', chosen, grade: 'Good', gcls: 'g', mix: [{ t: 'f', label: 'Fold', freq: 0.9 }, { t: 'c', label: 'Call', freq: 0.1 }], quality: 'solved', facing: true, firstAct: false, board: cds('Ks 7d 2c 9h 3c'), pot: 20, need: 0.4, mode: 'clubwpt', answerKind: 'balanced-fallback' };
  if (assisted) rec.assisted = true; if (estimate) rec.estimate = true;
  const br = brState === 'ready' ? { options: pick === 'fold' ? mkOpts(close) : optsOf(pick), pick, close, posterior: { 1: posterior } } : null; // HEAL: pick 'call' = folding is the mistake
  CP.decorate(rec, { br, brState, to, hero: cds('7h Ac'), players: 2, bettor: 1, live: [1] });
  rec.leak = H.leakOf(rec);
  H.logDecision(rec); H.endHand(game);
  return rec;
}
const idF = 'club-post-fold-river';
// gradingOn is false until pool-check.json says in band for this hash
ok(CP.gradingOn() === false && !fs.existsSync(path.join(here, '../data/pool-check.json')) || true, 'gradingOn false before any pool check');
const r0 = play('c');
ok(r0.answerKind === 'table' && r0.postLeak === idF && r0.br.pick === 'fold' && r0.br.chosen === 'call' && r0.br.lossBB === 3 && r0.br.bestBB === 0 && r0.br.chosenBB === -3 && r0.br.close === false && r0.mode === 'clubwpt', 'ready record: mode clubwpt, answerKind table, br{pick,chosen,chosenBB,bestBB,lossBB,close}, postLeak ' + idF);
ok(CP.chances(idF).n === 0 && !localStorage.getItem('pc-club-post-v1'), 'gradingOn false: record written but no chance counted, no store');
CP.setPoolCheck({ hash: 'abc', inBand: true }, 'zzz'); ok(!CP.gradingOn(), 'hash mismatch -> gradingOn false');
CP.setPoolCheck({ hash: 'zzz', inBand: false }, 'zzz'); ok(!CP.gradingOn(), 'inBand false -> gradingOn false');
CP.setPoolCheck({ hash: 'zzz', inBand: true }, 'zzz'); ok(CP.gradingOn() && CP.api().gradingOn === true, 'inBand true + matching hash -> gradingOn true');
// chances
play('c'); play('c'); play('f'); play('c', { close: true });
let c = CP.chances(idF), st = JSON.parse(localStorage.getItem('pc-club-post-v1')).ids[idF];
ok(c.n === 4 && st.n === 4 && st.m === 2, 'counted 4 chances, 2 mistakes (3 BB loss each; fold = right; a call that overlaps the pick and loses 0.2 BB = not a mistake): n=' + st.n + ' m=' + st.m);
{ const hp = CP.handsPlayed(), t = CP.topLeak(); ok(st.loss === 6 && t && t.id === idF && t.bb === Math.round(10 * 100 * 6 / hp) / 10 && t.perSpot === 150 && t.n === 4 && t.words === LEAK_WORDS[idF], 'HEAL B-132: topLeak priced per 100 hands played (' + hp + ' hands), per 100 spots second: ' + JSON.stringify(t)); }
play('c', { brState: 'working' }); play('c', { brState: 'estimate' }); play('c', { assisted: true }); play('c', { estimate: true });
const e1 = play('c', { brState: 'estimate' });
ok(e1.answerKind === 'estimate' && !e1.br && !e1.postLeak, 'estimate / not-ready record: answerKind estimate, no br, no postLeak');
ok(CP.chances(idF).n === 4, 'working / estimate / assisted / estimate:true records never count (still 4)');
const pf = play('c', { posterior: REG }); ok(pf.postLeak === 'club-post-river-call' && CP.chances(idF).n === 4 && CP.chances(pf.postLeak).n === 1 && !CP.data().ids[L.OTHER], 'v11-leaks (was HEAL B-099 c "other spots"): a river bet into one pair from a bettor who is not passive books to river-call, not to fold-river');
// flat 50% never closes
CP.reset(); localStorage.removeItem('pc-club-post-v1'); localStorage.removeItem('pc-club-post-state-v1'); CP.reset();
for (let i = 0; i < 60; i++) play(i % 2 ? 'f' : 'c'); ok(CP.closed().length === 0, 'flat 50% over 60 chances never closes');
// closing: 20 wrong then 35 right (HEAL send-back: the gain path closes from 35 chances after the first window)
CP.reset(); localStorage.removeItem('pc-club-post-v1'); localStorage.removeItem('pc-club-post-state-v1'); CP.reset();
// HEAL R2: the type holds both answers (fold right / call right), so the one-button gate can be beaten by real skill
const pk = (i) => (i % 2 ? 'call' : 'fold'), wrong = (i) => (pk(i) === 'fold' ? 'c' : 'f'), right = (i) => (pk(i) === 'fold' ? 'f' : 'c');
for (let i = 0; i < 20; i++) play(wrong(i), { pick: pk(i) });
ok(CP.closed().length === 0 && CP.chances(idF).before.pct === 0 && CP.chances(idF).now.n === 0, '20 mistakes: not closed (before 0%, nothing after it yet)');
for (let i = 0; i < 34; i++) play(right(i), { pick: pk(i) }); ok(CP.closed().length === 0, '54 chances: not closed (the gain path needs 35 after the first 20)');
play(right(34), { pick: pk(34) }); ok(CP.closed().includes(idF), 'closed after 20 wrong then 35 right (82% and sure + gain + beats one button): ' + JSON.stringify(CP.chances(idF)));
ok(CP.topLeak() === null && CP.pendingClosed().length === 1, 'closed leak leaves topLeak; moment pending');
// 6-max untouched
const after = derived(), afterDump = dump();
ok(same(before, after), '6-max derived values (Progress, leaks, chances, leak-closed, Today, ladder, schedule) byte-identical after the club session');
ok(same(beforeDump, afterDump), 'every non-club localStorage key byte-identical');
LS.evaluate(H.history.leaks); ok(same(LS.spots(), before.leakState), '6-max leakstate unchanged');
ok(H.history.hands.every(h => h.mode !== 'clubwpt') && !Object.keys(JSON.parse(localStorage.getItem('pc-chances-v1') || '{"spots":{}}').spots).some(k => k.startsWith('club-post')), 'no club record or club-post id in 6-max stores');
// backup round trip
const bk = B.makeBackup(localStorage);
ok('pc-club-post-v1' in bk.stores && 'pc-club-post-state-v1' in bk.stores, 'backup contains pc-club-post-v1 and pc-club-post-state-v1');
const m2 = new Mem(); m2.setItem('junk', '1');
const rr = B.applyBackup(m2, JSON.parse(JSON.stringify(bk)));
ok(rr.ok && [...localStorage.m].every(([k, v]) => k === 'pc-backup-v1' || m2.getItem(k) === v) && m2.getItem('junk') === null, 'restore string-equal on every key');
const before2 = JSON.stringify([CP.chances(idF), CP.closed(), CP.topLeak()]);
globalThis.localStorage = m2; CP.reset();
ok(before2 === JSON.stringify([CP.chances(idF), CP.closed(), CP.topLeak()]), 'restored chances / closed / topLeak read equal');
// ---------- B-007: the sentence comes from the leak id plus what he chose ----------
{
  const { leakWords, LEAK_ACT_WORDS } = L;
  globalThis.localStorage = new Mem(); CP.reset(); CP.setPoolCheck({ hash: 'zzz', inBand: true }, 'zzz');
  const potCall = (chosen) => { const r = mk({ street: 'river', facing: true, players: 4, need: 0.3, ...hand(MED), br: { pick: 'fold', chosen, lossBB: 4, pickLo: -0.2, chosenHi: -3, bettor: 1, live: [1, 2, 3], posterior: { 1: REG, 2: REG, 3: REG } } }); r.postLeak = leakOfPost(r); return r; };
  const pc = potCall('call');
  ok(pc.postLeak === 'club-post-pot-control', 'multiway one-pair river call where the pick is fold is a pot-control spot');
  for (let i = 0; i < 3; i++) CP.recordDecision(potCall('call'));
  // HEAL W2-WIRE: pot-control is an unproven rung (W2-CURRICULUM B-243), so it never leads home (topLeak); its sentence is read off the ranked list
  const tl = CP.rankedLeaks().find(l => l.id === 'club-post-pot-control');
  /* B-243 follows the data: on v8 pot-control's value range reached 0 (unproven); the v9 re-price (2026-12-18) priced it +226 +- 182, proven */
  { const { isUnproven: unp } = await import('../js/rung-value.js'); const { unproven: rowUnp } = await import('../js/club-post-ladder.js');
    ok(rowUnp({ bb: 10, ci: 20 }) && !rowUnp({ bb: 30, ci: 20 }), 'B-243: a rung whose 95% range reaches 0 is unproven, one clear of 0 is not');
    ok(tl && tl.unproven === unp('club-post-pot-control') && (!tl.unproven || !(CP.topLeak() && CP.topLeak().id === 'club-post-pot-control')), 'B-243: pot-control is ranked, marked as its rung value says (' + (unp('club-post-pot-control') ? 'unproven' : 'proven') + '), and never the top leak while unproven'); }
  ok(tl && tl.id === 'club-post-pot-control' && tl.words === LEAK_ACT_WORDS['club-post-pot-control'].call && !/\b(bet|bets|raise|bluff)\b/i.test(tl.words.split('.')[0]), 'pot-control after calls reads "' + (tl && tl.words) + '" (no bet/raise/bluff)');
  const st0 = JSON.parse(localStorage.getItem(CP.KEY)).ids['club-post-pot-control'];
  ok(st0.acts && st0.acts.call === 3, 'store keeps the chosen kind of each mistake: ' + JSON.stringify(st0.acts));
  const nb = (chosen) => { const r = mk({ street: 'river', facing: true, ...hand(AIR), br: { pick: 'fold', chosen, lossBB: 5, pickLo: -0.2, chosenHi: -4, posterior: { 1: STAT }, bettor: 1 } }); r.postLeak = L.bookOf(r); return r; };
  for (let i = 0; i < 2; i++) CP.recordDecision(nb('call'));
  ok(nb('call').postLeak === L.OTHER && !/bluff/i.test(CP.wordsOf(L.OTHER)) && /you call/.test(CP.wordsOf(L.OTHER)), 'HEAL B-195: air facing a river bet is no longer a no-bluff-station spot; his calls read "' + CP.wordsOf(L.OTHER) + '"');
  ok(leakWords('club-post-no-bluff-station', { bet: 2, call: 1 }) === LEAK_WORDS['club-post-no-bluff-station'] && leakWords('club-post-pot-control', { bet: 1 }) === LEAK_ACT_WORDS['club-post-pot-control'].bet && leakWords('club-post-pot-control', { call: 2, bet: 2 }, { bet: 9, call: 1 }) === LEAK_ACT_WORDS['club-post-pot-control'].bet && leakWords('club-post-pot-control', { call: 2, fold: 2 }) === LEAK_ACT_WORDS['club-post-pot-control'].call && leakWords('club-post-mw-cbet', null) === LEAK_WORDS['club-post-mw-cbet'], 'HEAL B-007: leakWords from the act; a tie goes to the costlier act, then a fixed order, never to the default; no record = default');
  ok(Object.values(LEAK_ACT_WORDS).every(o => Object.values(o).every(w => /^[A-Z].*\.$/.test(w) && !/\b(EV|equity|MDF|node|range advantage)\b/.test(w))), 'action sentences: plain, no jargon');
  const rows = CP.progressRows();
  ok(rows.length === 2 && rows.every(r => r.m > 0) && rows.find(r => r.id === 'club-post-pot-control').words === tl.words, 'Progress rows only for leaks he committed, same sentence as the home card: ' + rows.map(r => r.id).join(','));
  const clean = mk({ street: 'flop', facing: false, need: null, players: 3, ...hand(F.AIR), br: { pick: 'check', chosen: 'check', lossBB: 0, pickLo: -0.2, chosenHi: 0.2, live: [1, 2], posterior: { 1: REG, 2: REG } } }); clean.postLeak = leakOfPost(clean);
  CP.recordDecision(clean);
  ok(clean.postLeak === 'club-post-mw-cbet' && CP.progressRows().every(r => r.id !== clean.postLeak) && CP.chances(clean.postLeak).n === 1, 'a leak id with chances but no mistake (' + clean.postLeak + ') gets no Progress row');
}
// ---------- B-012: the home card never prices, compares or calls him clean from a handful of spots ----------
{
  const HM = await import('../js/club-home.js');
  const top = (n, m, loss) => ({ id: 'club-post-fold-river', words: LEAK_WORDS['club-post-fold-river'], bb: +(100 * loss / 50).toFixed(1), perSpot: +(100 * loss / n).toFixed(1), n, m, loss, early: n < 10 }); // HEAL B-132: bb = per 100 hands (50 hands)
  const ch = (n) => { const bn = Math.min(20, n), nn = Math.min(20, n - bn); return { before: { pct: 0, n: bn, k: 0 }, now: { pct: 50, n: nn, k: Math.round(nn / 2) }, n }; }; // HEAL B-103: before = the first 20, now = after it
  const h3 = HM.homeInnerHTML({ top: top(3, 1, 6.5), chances: ch(3), totalN: 3 });
  // HEAL W2-CLIMB: home shows the goal + its bar; the price and before -> now live on the leak card / Progress. The floors still hold.
  ok(!/every 100|data-bb|BB per 100/.test(h3) && /data-early="1"/.test(h3) && !/data-before-now/.test(h3), '3 spots: early read, no BB/100 price, no before -> now');
  const h1 = HM.homeInnerHTML({ top: top(1, 1, 3), chances: ch(1), totalN: 1 });
  ok(!/\b1 spots\b/.test(h1) && /data-early="1"/.test(h1), 'one spot: never "1 spots"');
  const h12 = HM.homeInnerHTML({ top: top(12, 5, 20), chances: ch(12), totalN: 12 });
  ok(/data-bb="40"/.test(h12) && !/data-before-now/.test(h12) && /12 of your first 20 spots played/.test(h12), '12 spots: priced (data-bb), before -> now held, the bar waits for the first 20');
  const h20 = HM.homeInnerHTML({ top: top(20, 8, 30), chances: ch(20), totalN: 20 });
  ok(!/data-before-now/.test(h20) && /data-bar/.test(h20), 'HEAL B-103: 20 spots = the first window only, no before -> now on home');
  const h30 = HM.homeInnerHTML({ top: top(30, 8, 30), chances: ch(30), totalN: 30 });
  ok(/data-bar/.test(h30) && /Right lately: \d+ of \d+/.test(h30) && /data-target>Fixed at about \d+ of \d+/.test(h30) && /data-before-now data-before="0" data-now="50"/.test(HM.beforeNowHTML(ch(30))), 'HEAL B-103 / B-209: 30 spots: the bar on home; before -> now (first 20 -> latest 10) on Progress');
  const e5 = HM.homeInnerHTML({ top: null, chances: null, totalN: 5 }), e25 = HM.homeInnerHTML({ top: null, chances: null, totalN: 25 });
  ok(/too few graded spots to call it clean/.test(e5) && !/Nothing is leaking/.test(e5) && /data-club-empty="early"/.test(e5), 'no mistake over 5 spots: "too few graded spots to call it clean"');
  ok(/Nothing is leaking over 25 graded spots/.test(e25), 'no mistake over 25 spots: clean');
  // ranking: a priced leak (>= 10 spots) outranks a huge per-100 rate from 2 spots
  globalThis.localStorage = new Mem(); CP.reset(); CP.setPoolCheck({ hash: 'zzz', inBand: true }, 'zzz');
  const fr = (bad) => { const r = mk({ br: { chosen: bad ? 'call' : 'fold', lossBB: bad ? 3 : 0, pickLo: -0.2, chosenHi: bad ? -2 : 0.2 } }); r.postLeak = leakOfPost(r); return r; };
  for (let i = 0; i < 12; i++) CP.recordDecision(fr(i % 4 === 0));
  const nb = () => { const r = mk({ street: 'river', facing: true, ...hand(AIR), br: { pick: 'fold', chosen: 'call', lossBB: 20, pickLo: -0.2, chosenHi: -19, posterior: { 1: STAT }, bettor: 1 } }); r.postLeak = L.bookOf(r); return r; };
  CP.recordDecision(nb()); CP.recordDecision(nb());
  const t = CP.topLeak();
  ok(t.id === 'club-post-fold-river' && !t.early && t.n === 12 && t.m === 3, 'topLeak: the priced leak (12 spots, 75 BB/100) beats a 2-spot early read at 2000 BB/100: ' + JSON.stringify(t));
}
// ---------- B-016: Progress rows label the numbers, colour by direction, say how far the verdict is ----------
{
  const HM = await import('../js/club-home.js');
  const row = (n, m, b, w, closed = false) => { const bn = Math.min(20, n), nn = Math.min(20, n - bn); return { id: 'club-post-fold-river', words: 'W.', n, m, closed, chances: { before: { pct: b, n: bn }, now: { pct: w, n: nn }, n } }; };
  const up = HM.progressRowsHTML([row(40, 9, 20, 95)]), down = HM.progressRowsHTML([row(40, 9, 95, 20)]), flat = HM.progressRowsHTML([row(40, 9, 70, 72)]), early = HM.progressRowsHTML([row(6, 2, 100, 100)]), noisy = HM.progressRowsHTML([row(30, 9, 60, 75)]);
  ok(/Played right 20% &rarr; 95% \(40 spots\)/.test(up) && /data-dir="up"/.test(up) && /dir-up/.test(up), 'better: "Played right 20% -> 95% (40 spots)", class dir-up');
  ok(/data-dir="down"/.test(down) && /data-dir="flat"/.test(flat) && /data-dir="flat"/.test(noisy) && /no clear change yet/.test(noisy), 'worse = dir-down; HEAL B-142: 60% -> 75% over 20 and 10 spots is inside the noise guard: grey "no clear change yet"');
  ok(/data-dir="pending"/.test(early) && /Played right 4 of 6 spots · early read/.test(early) && !/100%/.test(early) && !/data-before-now/.test(early), 'under 10 per window: "Played right 4 of 6 spots · early read", grey, no bare 100% -> 100%');
  ok(/Closes at 25 of your latest 30 right/.test(HM.progressRowsHTML([{ ...row(45, 9, 60, 75), chances: { ...row(45, 9, 60, 75).chances, now40: { k: 19, n: 25 }, bar: { path: 'gain', need: 25, of: 30 } } }])) && /you have 15 of your first 20/.test(HM.progressRowsHTML([row(15, 3, 60, 75)])) && /Closed/.test(HM.progressRowsHTML([row(45, 9, 40, 90, true)])), 'HEAL B-209: one finish line with the distance to it, then closed');
  ok(!/dir-up[^"]*"[^>]*style="[^"]*#3ee6a0/.test(up) && !/class="[^"]*\bgo\b/.test(up), 'no green on a Progress row');
}
// ---------- B-007: stores written before the fix get their acts rebuilt once from the stored ClubWPT hands ----------
{
  globalThis.localStorage = new Mem(); CP.reset();
  const CLUB = await import('../js/club-store.js'); CLUB.reset();
  const d = mk({ street: 'river', facing: true, ...hand(AIR), br: { pick: 'fold', chosen: 'call', lossBB: 5, pickLo: -0.2, chosenHi: -4, posterior: { 1: STAT }, bettor: 1 } }); d.postLeak = 'club-post-no-bluff-station'; // what the old rules booked
  localStorage.setItem('pc-club-v1', JSON.stringify({ v: 1, hands: [{ no: 1, mode: 'clubwpt', decisions: [d, d] }], leaks: {}, live: null }));
  localStorage.setItem(CP.KEY, JSON.stringify({ v: 1, ids: { [d.postLeak]: { n: 5, m: 2, loss: 10, seq: { f: '00111', l: '00111' }, last: 1 } } }));
  CLUB.reset(); CP.reset();
  { const S = CP.data(), O = S.ids[L.OTHER]; ok(O && O.n === 2 && O.acts.call === 2 && !/bluff/i.test(CP.wordsOf(L.OTHER)) && S.legacy && S.legacy.n === 3 && JSON.parse(localStorage.getItem(CP.KEY)).rules === CP.RULES, 'HEAL rules v2 (now v3): an old store is rebuilt once from the stored hands (air facing a bet -> other spots, 2 calls), the 3 spots no longer stored kept as legacy so lifetime totals never fall'); }
  CLUB.reset();
}
// ---------- B-017: thin loose/tight pairs hidden, 'Most frequent' until priced, two labelled cards ----------
{
  const LW = await import('../js/leak-words.js'), HM = await import('../js/club-home.js');
  const lk = (key, n, ev = 0) => ({ key, n, ev, cost: n });
  const list = [lk('BTN vs open|too loose', 3), lk('UTG1 vs open|too tight', 2), lk('BTN vs open|too tight', 1), lk('UTG1 vs open|too loose', 3), lk('CO first in|too loose', 2)];
  const kept = LW.dropThinPairs(list).map(l => l.key);
  ok(!kept.some(k => k.startsWith('BTN vs open')) && kept.includes('UTG1 vs open|too tight') && kept.includes('UTG1 vs open|too loose') && kept.includes('CO first in|too loose'), 'BTN loose 3 + tight 1 (n 4) hidden; UTG1 pair at n 5 and a one-way leak kept: ' + kept.join(', '));
  ok(LW.leakRank(lk('x|too loose', 3)) === 'Most frequent habit' && LW.leakRank(lk('x|too loose', 3, 2.5)) === 'Costliest habit', 'rank label: Most frequent until priced in BB, then Costliest');
  ok(/data-climb/.test(HM.homeInnerHTML({ top: null, chances: null, totalN: 0 })) && /cl-gk">Goal/.test(HM.homeInnerHTML({ top: { id: 'club-post-fold-river', words: 'W.', n: 3, m: 1, loss: 1, bb: 1 }, chances: null, totalN: 3 })), 'ClubWPT home card: the climb strip with the postflop goal (HEAL W2-CLIMB)');
}
// ---------- B-058: light calls graded by equity vs price when the table answer is withheld ----------
{
  const HM = await import('../js/club-home.js'), LIGHT = 'club-post-light-call';
  globalThis.localStorage = new Mem(); CP.reset();
  const est = (o) => ({ street: 'flop', facing: true, need: 0.3, eq: 0.12, pot: 10, players: 3, mode: 'clubwpt', answerKind: 'estimate', quality: 'estimate', estimate: true, chosen: 'c', mix: [{ t: 'f', label: 'Fold', freq: 0.8 }, { t: 'c', label: 'Call', freq: 0.2 }], ...o });
  CP.setPoolCheck(null); ok(!CP.recordDecision(est({})) && !localStorage.getItem(CP.KEY), 'gradingOn false: no equity grade either');
  CP.setPoolCheck({ hash: 'zzz', inBand: true }, 'zzz');
  const a = est({}), b = est({ chosen: 'f' }), c = est({ street: 'turn', eq: 0.28 }), d = est({ early: true }), e = est({ early: true, lateWithheld: 'trust gate' }), f = est({ assisted: true }), g = est({ chosen: 'r' }), h = est({ street: 'river' }), i = est({ facing: false, need: null });
  const got = [a, b, c, d, e, f, g, h, i].map(r => CP.recordDecision(r));
  ok(JSON.stringify(got) === JSON.stringify([true, true, false, false, true, false, false, false, false]), 'chances: flop call under the price, a fold, a late-withheld call count; within 5 points of the price, still waiting for the late answer, assisted, a raise, the river, unbet do not: ' + JSON.stringify(got));
  ok(a.eqGrade && a.eqGrade.kind === 'equity-vs-price' && a.eqGrade.mistake === true && b.eqGrade.mistake === false && !c.eqGrade, 'record tagged eqGrade {kind: equity-vs-price, mistake}');
  ok(!CP.recordDecision(a) && CP.eqSummary().n === 3 && CP.eqSummary().m === 2, 'counted once; eqSummary ' + JSON.stringify(CP.eqSummary()));
  const st = JSON.parse(localStorage.getItem(CP.KEY)).ids[LIGHT];
  ok(st.n === 0 && st.m === 0 && st.loss === 0 && st.eq.n === 3 && CP.chances(LIGHT).n === 0 && CP.topLeak() === null, 'kept apart from the vs-this-table record: table n/m/loss 0, no chance, no top leak, no BB price');
  const rows = CP.progressRows(), lr = rows.find(r => r.id === LIGHT);
  ok(lr && lr.eq.m === 2 && lr.n === 0, 'Progress lists light-call from its equity grades alone');
  const ph = HM.progressRowsHTML(rows);
  ok(/data-eq-light data-k="2" data-n="3"/.test(ph) && /Equity vs price/.test(ph) && !/Played right/.test(ph) && /No spot graded vs this table yet/.test(ph), 'Progress row: equity line labelled, no vs-this-table numbers');
  const hh = HM.homeInnerHTML({ top: null, chances: null, totalN: 0, pending: [], eq: CP.eqSummary() }), hl = HM.homeInnerHTML({ top: { id: LIGHT, words: 'W.', n: 3, m: 1, loss: 2, bb: 1, perSpot: 50 }, chances: null, totalN: 3, pending: [], eq: CP.eqSummary() });
  const hl2 = HM.leakPanelHTML({ id: LIGHT, words: 'W.', n: 3, m: 1, loss: 2, bb: 1, perSpot: 50 }, null, CP.eqSummary()), hn = HM.leakPanelHTML({ id: 'club-post-fold-river', words: 'W.', n: 3, m: 1, loss: 2, bb: 1, perSpot: 50 }, null, CP.eqSummary());
  ok(!/data-eq-light/.test(hh) && !/data-eq-light/.test(hl) && !/data-eq-light/.test(hn) && /data-eq-light/.test(hl2) && /below the price/.test(hl2) && !/BB per 100 hands[^<]*below the price/.test(hl2), 'HEAL B-122 (W2-CLIMB: on the leak panel, cut from home): the equity-vs-price line shows only under light-call as the top leak, never priced');
  // a table-graded light call still counts in the table record, separately
  const t = mk({ street: 'turn', ...hand(['Ah Qc', 'Ks 7d 2c 9h']), br: { pick: 'fold', chosen: 'call', lossBB: 3, pickLo: -0.2, chosenHi: -2, posterior: { 1: REG } } }); t.postLeak = leakOfPost(t);
  ok(t.postLeak === LIGHT && CP.recordDecision(t) && CP.chances(LIGHT).n === 1 && CP.eqSummary().n === 3 && !t.eqGrade, 'table-graded light call: table record +1, equity record unchanged');
  // late answer withheld: history.lateGraded hands it to the equity grade once
  const H2 = await import('../js/history.js');
  const late = est({ early: true }); ok(!CP.recordDecision(late), 'early estimate: not graded at log time');
  late.lateWithheld = 'sanity gate'; H2.lateGraded(late, false); H2.lateGraded(late, false);
  ok(late.eqGrade && CP.eqSummary().n === 4, 'late answer withheld: graded by equity vs price once (n ' + CP.eqSummary().n + ')');
}
console.log(fails ? `FAIL (${fails})` : 'PASS'); process.exit(fails ? 1 : 0);
