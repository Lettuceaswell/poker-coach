// PROOF run 3 FIX rows D18, D25 (record truth). Pure node. Usage: node tools/proof-fix-test.mjs
import * as AH from '../js/all-hands.js';
let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const pre = { mode: 'clubwpt', street: 'preflop', chosen: 'c', grade: 'Mistake', gcls: 'r', quality: 'exact',
  mix: [{ t: 'f', freq: 0.8 }, { t: 'c', freq: 0.2 }], values: [0, -1], pool: { grade: 'Best', gcls: 'g', pick: 'Call' }, answerKind: 'table' };
// D25: the table answer played, Balanced disagrees: no red mark, no Balanced cost
ok(!AH.isMistake(pre), 'D25: table Best + Balanced Mistake is not a red hand at the ClubWPT table');
ok(AH.costOf(pre).kind === 'table' && AH.costOf(pre).bb == null, 'D25: cost comes from the table grade only');
ok(AH.gradeOf(pre).balanced, 'D25: Balanced grade stays visible');
// table mistake still flags
ok(AH.isMistake({ ...pre, pool: { grade: 'Mistake', gcls: 'r', pick: 'Fold' } }), 'D25: a table Mistake still flags');
// D18: a thin-node estimate never counts
const est = { ...pre, estimate: true, pool: { grade: 'Mistake', gcls: 'r', pick: 'Fold' } };
ok(!AH.gradeOf(est).table, 'D18: estimate preflop node has no table grade');
// 6-max unchanged
ok(AH.isMistake({ ...pre, mode: 'six', pool: undefined, answerKind: undefined }), '6-max Balanced mistake still flags');
console.log(bad ? `proof-fix-test: ${bad}/${n} FAIL` : `proof-fix-test: ${n}/${n} passed`);
process.exit(bad ? 1 : 0);
