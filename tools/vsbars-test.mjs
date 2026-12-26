// The bars that compare moves all run one way: best = the full bar, another move is shorter by what it gives up (Levi's pick, 2026-12-26).
//   node tools/vsbars-test.mjs
import { headHTML } from '../js/reason.js'; import { moveBar } from '../js/move-bar.js'; import { sizeLessonHTML } from '../js/size-lesson.js'; import { tablePanelHTML } from '../js/br-view.js';
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log(`${c ? '  ok  ' : '  FAIL'} ${m}`); };
const W = (h) => [...h.matchAll(/class="mb([^"]*)" data-cost="([\d.]+)"><b style="width:([\d.]+)%/g)].map(x => ({ cls: x[1].trim(), cost: +x[2], w: +x[3] }));
ok(/width:100.0%/.test(moveBar(0, { best: true })) && !/<u|<em/.test(moveBar(0, { best: true })), 'nothing given up: a full bar, no number');
ok(/width:75.0%/.test(moveBar(5)) && /<u[^>]*><em>−5.0/.test(moveBar(5)), '5 BB given up: a quarter is missing and says −5.0');
ok(/<b[^>]*><em>−0.8/.test(moveBar(0.8)), 'a small miss: the number sits on the bar, not in a gap too thin to hold it');
ok(/width:6.0%/.test(moveBar(60)) && /−60.0/.test(moveBar(60)), 'far past the scale: a sliver, the true number');
const pre = (o, g) => headHTML({ line: 'x', prov: '', next: '', rules: [], decider: { kind: 'pre', chosen: { t: 'c', act: 'call' }, pick: { t: 'r', act: 'raise' }, lossBB: null, edgeBB: null, rival: null, hand: { name: 'AQs', group: 'strong' }, rows: [], ...o } }, { g });
const MIS = { cls: 'r', label: 'Mistake' }, none = pre({}, MIS), five = pre({ lossBB: 5 }, MIS);
ok(/data-vs/.test(none) && /Call/.test(none) && /Raise/.test(none) && !W(none).length, 'a Mistake with no priced loss: both moves in words, no bars');
{ const [y, b] = W(five); ok(y.w === 75 && /mine bad/.test(y.cls) && b.w === 100 && b.cls === 'best' && !/0 lost/.test(five), 'a 5 BB mistake: his bar short with a red gap, the best full and green'); }
const right = pre({ chosen: { t: 'r', act: 'raise' }, rival: { t: 'c', act: 'call' }, edgeBB: 3.7 }, { cls: 'g', label: 'Right' });
{ const [y, n] = W(right); ok(y && y.w === 100 && /best/.test(y.cls) && !/bad/.test(right.match(/class="mb[^"]*"/g).join()) && n.cost === 3.7, 'he was right: his bar is the full green one, nothing red'); }
const opts = [{ k: 'bet:20', l: 'Bet 20', bb: 14.5 }, { k: 'bet:40', l: 'Bet 40', bb: 10.8 }, { k: 'check', l: 'Check', bb: 3.8 }];
const les = (chosen, gcls) => sizeLessonHTML({ pot: 60, gcls, br: { opts, pick: 'bet:20', chosen, lossBB: 14.5 - opts.find(o => o.k === chosen).bb, bestBB: 14.5, chosenBB: 0 } });
{ const w = W(les('check', 'r')); ok(w.map(x => x.cost).join() === '0,3.7,10.7' && w[0].w === 100 && /bad/.test(w[2].cls) && !/bad/.test(w[1].cls), 'every size: same direction and scale, red only on the one he played'); }
ok(!/ bad"/.test(les('bet:20', 'g')) && !/ bad"/.test(les('bet:40', '')), 'every size: no red when he was right or it was not graded');
const o = (key, label, bb) => ({ key, label, bb, lo: bb - 1, hi: bb + 1 });
{ const w = W(tablePanelHTML({ brState: 'ready', way: 2, br: { pick: 'check', pot: 10, options: [o('bet:5', 'Bet 5', 4.2), o('check', 'Check', 4)], continuation: '' } })); ok(w[0].w === 100 && w[0].cls === 'best' && w[1].w === 100, 'Why sheet: a safer pick is the full bar and a move worth a hair more never beats it'); }
process.exit(bad ? 1 : 0);
