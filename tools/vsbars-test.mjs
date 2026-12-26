// The You / Best loss bars never say "0 lost" under a Mistake (playtest 2026-12-19: AQs in the BB, both bars empty).
//   node tools/vsbars-test.mjs
import { headHTML } from '../js/reason.js';
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log(`${c ? '  ok  ' : '  FAIL'} ${m}`); };
const head = (lossBB) => headHTML({ line: 'x', prov: '', next: '', rules: [], decider: { kind: 'pre', chosen: { t: 'c', act: 'call' }, pick: { t: 'r', act: 'raise' }, lossBB, edgeBB: null, rival: null, hand: { name: 'AQs', group: 'strong' }, rows: [{ key: 'call' }, { key: 'raise' }] } }, { g: { cls: 'r', label: 'Mistake' } });
const none = head(null), five = head(5);
ok(/data-vs/.test(none) && /You/.test(none) && /Best/.test(none), 'no priced loss: still names his move and the best one');
ok(!/vb-bar/.test(none) && !/0 lost/.test(none), 'no priced loss: no empty bars, no "0 lost"');
ok(/vb-bar/.test(five) && /width:25%/.test(five) && /0 lost/.test(five), 'a 5 BB loss fills a quarter of the 20 BB bar');
process.exit(bad ? 1 : 0);
