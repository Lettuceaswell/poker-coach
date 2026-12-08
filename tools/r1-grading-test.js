// Tester swarm Round 01, grading lane: the one shared grade rule (B-003, B-004), the softened pick (B-006) and the option-value
// sanity gate (B-057). Pure, node only. Usage: node tools/r1-grading-test.js
import { gradeOptions, gradeBr, gradeWord, tierOf } from '../js/br-view.js';
import { isMistake } from '../js/club-post-leaks.js';
import { judge } from '../js/club-post-ladder.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };

// ---- B-003: the CHOSEN option vs the pick only; chip, leak record and Ladder judge agree
const o = (key, bb, hw = 0.5) => ({ key, label: key, bb, lo: bb - hw, hi: bb + hw });
// spot is "close" (check overlaps the pick) but fold is far below: folding must be a mistake, checking not
const br = { options: [o('bet:6', 3, 1), o('check', 2.6, 1), o('fold', -2, 0.3)], pick: 'bet:6', close: true };
const recOf = (g) => ({ br: { pick: g.pick, chosen: g.chosen, lossBB: g.lossBB, pickLo: g.pickLo, chosenHi: g.chosenHi, close: true } });
const item = { opts: br.options, pick: br.pick };
const cases = [['check', 'call', 0], ['fold', 'fold', 0], ['bet:6', 'raise', 6]];
for (const [key, type, to] of cases) {
  const g = gradeBr(br, type, to), [word, cls] = gradeWord(g), j = judge(item, key);
  ok((cls === 'r') === isMistake(recOf(g)) && (cls === 'r') === !j.ok && j.tier === g.tier, `${key}: chip ${word}/${cls}, leak record ${isMistake(recOf(g))}, ladder ${j.ok ? 'ok' : 'miss'} ${j.tier} agree`);
}
ok(gradeBr(br, 'fold').tier === 'mistake', 'spot-level close no longer vetoes: fold 5 BB below the pick, clear of it, is a mistake');
ok(gradeBr(br, 'check').close === true && gradeBr(br, 'fold').close === false, 'close flag is per chosen option (check overlaps, fold does not)');
ok(gradeBr(br, 'raise', 6).tier === 'best' && gradeWord(gradeBr(br, 'raise', 6))[0] === 'Best', 'the pick is Best');
ok(tierOf(false, 0.5, false) === 'good' && tierOf(false, 0.51, false) === 'mistake', 'clear of the pick: mistake only over 0.5 BB');

if (bad) { console.log(`\n${bad} FAILED`); process.exit(1); }
console.log('\nPASS');
