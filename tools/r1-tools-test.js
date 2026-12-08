// R1 lane tools (B-059, B-021 Lab, B-040, B-072): pure checks, no browser. node tools/r1-tools-test.js  (exit 0/1)
import { validateLab, canDeal3, parseRange, cardsOf, lockReport, UNREACHED } from '../js/lab-core.js';
import { newSpec, build } from '../js/quiz.js';
import { pickQuestion, markAsked, stats, confFloor } from '../js/reads.js';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
const good = { board: 'Kd7c2h9s4d', ranges: [['OOP range', 'AA-77,AKs'], ['IP range', 'KK-99,AQs+']], size: '66', pot: '20', stack: '60' };
ok(validateLab(good).length === 0, 'B-059 default spot is valid');
for (const [k, v] of [['size', '-50'], ['size', ''], ['size', '0'], ['size', '99999999'], ['pot', '0'], ['pot', '-5'], ['stack', '0'], ['stack', '1e9'], ['board', 'Kd7c2hXX'], ['board', 'KdKd7c'], ['board', 'Kd7c']])
  ok(validateLab({ ...good, [k]: v }).length === 1, `B-059 rejects ${k}=${JSON.stringify(v)}`);
ok(/not a hand group/.test(validateLab({ ...good, ranges: [['OOP range', 'AA@50%,KK']] })[0] || ''), 'B-059 unknown range token rejected');
ok(/blocked by the board/.test(validateLab({ ...good, board: 'AsAhAd2c3c', ranges: [['OOP range', 'AA']] })[0] || ''), 'B-059 board-blocked range named');
const b = cardsOf('Kd7c2h9s4d');
ok(!canDeal3([0, 1, 2].map(() => parseRange('AA', b))) && canDeal3(['AA', 'KK', 'QQ'].map(t => parseRange(t, []))), 'B-059 3-way deal check (AA x3 impossible)');
const lb = cardsOf('Kd7c2h9s');
const inp = { board: lb, pot: 20, stack: 60, ranges: [parseRange('AA-77,AKs-ATs,KQs,98s,JTs,A5s-A2s', lb), parseRange('KK-99,AQs+,AJo+,QJs,T9s,76s', lb)], sizes: { bet: [0.66], raise: [3], allin: false, maxBets: 2, allinThreshold: 0.67 } };
const lk = lockReport(inp, [{ player: 1, street: 'turn', bet: 1 }], 100), fr = lockReport(inp, [], 100);
ok(lk.river.oop === UNREACHED && lk.river.ipAfterCheck === UNREACHED && Array.isArray(lk.turn.ipAfterCheck), 'B-021 IP locked to bet 100%: river after check-check is not reached');
ok([fr.turn.oop, fr.turn.ipVsBet, fr.turn.ipAfterCheck, fr.river.oop].every(Array.isArray), 'B-021 free solve: every line reached');
let same = 0, n = 0;
for (const k of ['equity', 'mdf', 'fold', 'spr']) for (let i = 0; i < 300; i++) { const it = build(newSpec({ history: { hands: [] } }, k)); n++; const v = +it.parts.example.match(/= ([\d.]+)(?: percent)?(?: to defend)?\.$/)[1]; if (it.choices.some(c => +c.v === v)) same++; }
ok(same === 0, `B-040 worked example result never equals an answer button (${n} items)`);
const pl = [{ isHero: true }, ...['fish', 'fish', 'fish', 'bigfish', 'bigfish', 'reg', 'casual'].map(persona => ({ persona }))];
const seen = new Set(), qs = []; for (let i = 0; i < 6; i++) { const q = pickQuestion(pl, i, seen); if (!q) break; qs.push(q); markAsked(q, seen); }
ok(qs.length === 3 && qs.every(q => q.truth.length <= 2) && !qs.some(q => q.archetype === 'fish'), 'B-072 only types held by 1-2 seats, each asked once: ' + qs.map(q => q.archetype).join(','));
ok(confFloor({ base: 1 / 7 }) === 10 && confFloor({ base: 2 / 7 }) === 25, 'B-039 slider floor = blind-guess rate rounded down to 5');
const st = stats([{ conf: 30, hit: false, truth: [1], base: 1 / 7 }, { conf: 90, hit: true, truth: [2], base: 1 / 7 }]);
ok(Math.abs(st.baseRate - 1 / 7) < 1e-9 && st.skill > 0, 'B-072 base rate and Brier skill score');
console.log(fails ? 'FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
