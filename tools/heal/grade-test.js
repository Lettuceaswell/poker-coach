// HEAL W1-GRADE gate test: one grade scale (js/grade.js) on every surface. Pure node. Usage: node tools/heal/grade-test.js
// Covers B-252 (four words), B-004/B-109 (Fine bar follows BB and pot, never band overlap), B-216 (no "close"), B-167 (no -0.0),
// B-118 (one BB number), B-101 (off-tree sizes priced between neighbours, never snapped to all-in), B-255 (Balanced by EV, zero-cost
// mixes never red), B-199 (his exact hand's best reply when the average mix can't be trusted), B-211 (early-solve mark),
// B-215 (mix in words), B-093 (no Mistake without a price unless it says so).
import * as G from '../../js/grade.js';
import { gradeBr, gradeOptions, gradeWord, tierOf, tierLabel, tablePanelHTML, tableStatusHTML, balancedStatusHTML, balancedPanelHTML, chosenValue } from '../../js/br-view.js';
import { isMistake } from '../../js/club-post-leaks.js';
import { judge } from '../../js/club-post-ladder.js';
import { heroReply } from '../../js/postflop-coach.js';
import { createSolver, comboIndex, comboCards } from '../../js/postflop/solver.js';
import { mapActs } from '../../js/postflop/worker.js';
import { evalHand } from '../../js/cards.js';

let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } else if (process.argv.includes('-v')) console.log('ok  ', m); };
const o = (key, bb, hw = 0.5, label = key) => ({ key, label, bb, lo: bb - hw, hi: bb + hw });
const labels = [];

// ---- 1. the table: option sets -> {word, bb}
const T = [
  // [name, options, pick, type, toBB, pot, word, bb]
  ['pick itself', [o('bet:6', 3), o('check', 2.6), o('fold', -2)], 'bet:6', 'raise', 6, 20, 'Best', 0],
  ['0.4 BB under the pick', [o('bet:6', 3), o('check', 2.6), o('fold', -2)], 'bet:6', 'check', 0, 20, 'Fine', 0.4],
  ['5 BB under the pick', [o('bet:6', 3), o('check', 2.6), o('fold', -2)], 'bet:6', 'fold', 0, 20, 'Mistake', 5],
  ['B-109: 0.8 BB never red (tiny pot)', [o('check', 1), o('fold', 0.2)], 'check', 'fold', 0, 3.5, 'Fine', 0.8],
  ['B-109: 2.5 BB lost in a 3.5 BB pot is a Mistake', [o('call', 2.5), o('fold', 0, 0.1)], 'call', 'fold', 0, 3.5, 'Mistake', 2.5],
  // D24 (v132): the same three losses with ranges that reach each other are not provable, so they are amber, never red; from 3 BB lost they are red however wide
  ['D24: 2.5 BB, ranges overlap', [o('call', 2.5, 3), o('fold', 0, 0.1)], 'call', 'fold', 0, 3.5, 'Too close to call', 2.5],
  ['D24: 1.2 BB in pot 6, ranges overlap', [o('check', 2.2, 2), o('fold', 1.0)], 'check', 'fold', 0, 6, 'Too close to call', 1.2],
  ['D24: 1.6 BB in pot 100, ranges overlap', [o('check', 2.6, 5), o('fold', 1.0)], 'check', 'fold', 0, 100, 'Too close to call', 1.6],
  ['D24 cap (B-004 a): 3.2 BB is a Mistake even when they overlap', [o('call', 3.2, 6), o('fold', 0, 0.1)], 'call', 'fold', 0, 3.5, 'Mistake', 3.2],
  ['pot 12: 1.2 BB is Fine', [o('check', 2.2, 2), o('fold', 1.0)], 'check', 'fold', 0, 12, 'Fine', 1.2],
  ['pot 6: 1.2 BB is a Mistake', [o('check', 2.2), o('fold', 1.0)], 'check', 'fold', 0, 6, 'Mistake', 1.2],
  ['pot 100: 1.6 BB is a Mistake (ceiling 1.5)', [o('check', 2.6, 0.7), o('fold', 1.0)], 'check', 'fold', 0, 100, 'Mistake', 1.6],
  ['B-167: 0.04 BB is no loss', [o('check', 1.04), o('fold', 1.0)], 'check', 'fold', 0, 10, 'Best', 0],
  ['B-004 R3: 2/3-pot vs pot bet, 0.8 BB: Fine, not WRONG SIZE', [o('bet:20', 5), o('bet:13.2', 4.2), o('check', 1)], 'bet:20', 'raise', 13.2, 20, 'Fine', 0.8],
  ['size alone costs 6.6 BB: Mistake: size', [o('bet:20', 9), o('bet:13.2', 2.4), o('check', 1)], 'bet:20', 'raise', 13.2, 20, 'Mistake: size', 6.6],
];
for (const [name, options, pick, type, to, pot, word, bb] of T) {
  const br = { options, pick };
  const g = gradeBr(br, type, to, { pot });
  ok(g && g.word === word && g.lossBB === bb, `${name}: ${g && g.word} ${g && g.lossBB} (want ${word} ${bb})`);
  labels.push(g.label);
  // every surface, same word for the same input
  const pk = options.find(x => x.key === pick), ch = options.find(x => x.key === g.chosen);
  const go = gradeOptions(pk, ch, pot);
  const [lab, cls] = gradeWord(g);
  const rec = { pot, br: { pick, chosen: g.chosen, lossBB: g.lossBB, pot, chosenHi: ch.hi, pickLo: pk.lo, close: g.tier === 'close', costLo: g.costLo, costHi: g.costHi } };
  const rg = G.recordGrade(rec).table;
  ok(go.word === g.word && lab === g.label && rg.word === g.word && rg.label === g.label && (g.tier === 'close' ? tierLabel(go.tier, go.lossBB, g.sizeOnly, pot)[1] === g.cls : tierLabel(go.tier, go.lossBB, g.sizeOnly, pot)[0] === g.label) && cls === G.CLS[rg.tier], `${name}: gradeOptions / gradeWord / recordGrade / tierLabel agree ("${lab}")`);
  if (pot <= 10) { // the leak record and the Ladder judge get no pot (old signatures): they agree wherever the bar is the 1 BB floor
    ok(isMistake(rec) === (g.tier === 'mistake') && judge({ opts: options, pick }, g.chosen).mistake === (g.tier === 'mistake') && (tierOf(g.chosen === pick, g.lossBB, g.tier === 'close') === 'mistake') === (g.tier === 'mistake'), `${name}: leak isMistake, Ladder judge, tierOf agree`);
  }
  if (g.tier === 'mistake') ok(new RegExp(`−${bb.toFixed(1)} BB$`).test(g.label), `${name}: a Mistake always carries -N BB ("${g.label}")`);
}
// the Fine bar
ok(G.fineBar(0) === 1 && G.fineBar(5) === 1 && Math.abs(G.fineBar(12) - 1.2) < 1e-9 && G.fineBar(80) === 1.5, 'fineBar = clamp(10% pot, 1, 1.5)');
// monotonic in BB for a fixed pot (B-109: colour never goes red for less BB than a green one)
for (const pot of [3, 8, 14, 40]) {
  let seenRed = false, mono = true;
  for (let l = 0; l <= 6; l += 0.01) { const t = G.gradeLoss({ lossBB: l, pot }).tier; if (t === 'mistake') seenRed = true; else if (seenRed) mono = false; labels.push(G.gradeLoss({ lossBB: l, pot }).label); }
  ok(mono, `pot ${pot}: grade is monotonic in BB lost`);
}

// ---- 2. off-tree sizes (B-101)
{
  const pot = 17, opts = [o('check', 0, 0.3, 'Check'), o('bet:5.6', 2, 1, 'Bet 5.6 BB (33% pot)'), o('bet:11.2', 3, 1, 'Bet 11.2 BB (66% pot)'), o('bet:17', 3.5, 1, 'Bet 17 BB (100% pot)'), o('bet:39.2', -5, 3, 'All-in 39.2 BB')];
  const br = { options: opts, pick: 'bet:17' };
  const mb = gradeBr(br, 'raise', 1, { pot });
  ok(mb.est && mb.offTree && Math.abs(mb.chosenBB - 2 / 5.6) < 0.01 && mb.lossBB === 3.1, `min-bet 1 BB into 17: priced between Check and 5.6 (${mb.chosenBB}), loss ${mb.lossBB}, est`);
  const q = gradeBr(br, 'raise', 4.25, { pot });
  ok(q.est && Math.abs(q.chosenBB - 4.25 / 5.6 * 2) < 0.01, `25% pot (4.25): between Check and 1/3 pot (${q.chosenBB})`);
  const big = gradeBr(br, 'raise', 25.5, { pot });
  ok(big.est && Math.abs(big.chosenBB - (3.5 + (25.5 - 17) / (39.2 - 17) * (-8.5))) < 0.01, `150% pot (25.5): between pot and all-in (${big.chosenBB})`);
  const ai = gradeBr(br, 'raise', 39.2, { pot });
  ok(!ai.est && ai.chosen === 'bet:39.2' && ai.lossBB === 8.5, 'overbet all-in on the menu: priced as the all-in row');
  const near = gradeBr(br, 'raise', 12, { pot });
  ok(!near.est && near.chosen === 'bet:11.2', 'within ~20% of a priced size: that size (12 -> 11.2)');
  // the B-101 repro shape: a menu with only Check and All-in; the min-bet must never be priced as the all-in
  const br2 = { options: [o('check', 1, 0.3, 'Check'), o('bet:39.2', 3, 2, 'All-in 39.2 BB')], pick: 'bet:39.2' };
  const m2 = gradeBr(br2, 'raise', 1, { pot });
  ok(m2.est && m2.chosen !== 'bet:39.2' && Math.abs(m2.chosenBB - (1 + (1 / 39.2) * 2)) < 0.01, `min-bet with only Check/All-in priced: ${m2.chosenBB} (not 3.0 as the all-in)`);
  const cv = chosenValue({ options: [o('fold', 0), o('call', 1, 0.5, 'Call 4 BB'), o('raise:10', 2, 1), o('raise:30', -3, 2)], pick: 'raise:10' }, 'raise', 6);
  ok(cv.est && cv.chosenBB === undefined && Math.abs(cv.bb - (1 + (6 - 4) / (10 - 4) * 1)) < 0.01, `min-raise to 6 facing 4: between Call and raise to 10 (${cv.bb.toFixed(2)})`);
}

// ---- 3. B-199 the flush on the river: his exact hand's answer comes from the option values when the mix can't be trusted
{
  const rep = heroReply([1, 0, 0, 0], [0, 20.5, 14, -30], { forced: true, pot: 44.5 });
  ok(rep.replaced && rep.probs[1] === 1 && rep.lossBB === 20.5, 'avg mix Fold 100% with Call worth +20.5 BB: answer becomes Call (forced-in hand)');
  const keep = heroReply([0.2, 0.8, 0, 0], [0, 3, 2.9, 1], { forced: false, pot: 44.5 });
  ok(!keep.replaced, 'a reached hand whose mix is within the Fine bar keeps the solver mix');
  const tie = heroReply([0, 0, 1, 0], [0, 10, 10.02, 2], { forced: true });
  ok(tie.replaced && tie.probs[1] === 0.5 && tie.probs[2] === 0.5, 'equal-value replies split evenly (no fake certainty)');
  // real solve: 9s6s (jack-high flush) on Jh Js 9d 7s 4s, off his range (forced at 0.02), facing 16 into 44.5 vs a range of
  // better flushes, full houses and some air. The best reply for his exact hand is never a fold.
  const C = (s) => '23456789TJQKA'.indexOf(s[0]) * 4 + 'shdc'.indexOf(s[1]);
  const board = ['Jh', 'Js', '9d', '7s', '4s'].map(C), hero = comboIndex(C('9s'), C('6s')), dead = new Set(board);
  const sc = []; for (let i = 0; i < 1326; i++) { const [a, b] = comboCards(i); sc[i] = dead.has(a) || dead.has(b) ? -1 : evalHand([a, b, ...board]); }
  const sorted = [...Array(1326).keys()].filter(i => sc[i] >= 0).sort((a, b) => sc[b] - sc[a]); const rank = new Map(sorted.map((c, i) => [c, i / sorted.length]));
  const hr = new Float32Array(1326), vr = new Float32Array(1326);
  for (const i of sorted) { const r = rank.get(i); hr[i] = r > 0.3 ? 1 : 0; vr[i] = r < 0.08 ? 1 : r > 0.9 ? 1 : 0; }
  hr[hero] = 0.02;
  const s = createSolver({ board, pot: 44.5, stack: 100, ranges: [hr, vr] });
  for (let k = 0; k < 300; k++) s.step(1);
  const { path } = mapActs(s, [{ type: 'check', amount: 0 }, { type: 'bet', amount: 16 }]);
  const tab = s.strategyTable(path), k = tab.k, v = s.actionValues(path, hero);
  const r = heroReply(Array.from(tab.probs.subarray(hero * k, hero * k + k)), v, { forced: true, pot: 44.5 });
  ok(r.probs[0] === 0 && v[1] > 0, `flush facing 16 into 44.5: best reply ${s.actionsAt(path).map((a, i) => `${a.type} ${Math.round(r.probs[i] * 100)}%`).join(' ')}, call worth ${v[1].toFixed(1)} BB: no fold`);
}

// ---- 4. B-255 Balanced by EV, zero-cost mixes never red; B-093
{
  const mix = [{ t: 'f', freq: 0.02 }, { t: 'c', freq: 0.68 }, { t: 'r', freq: 0.3 }];
  const g0 = G.balancedGrade({ mix, chosen: 'r', values: [0, 5, 5], exploit: 0.5, pot: 20 });
  ok(g0.word === 'Best', `equal-value mixed raise (30%): Best (${g0.word})`);
  const g1 = G.balancedGrade({ mix: [{ t: 'c', freq: 0.99 }, { t: 'r', freq: 0.01 }], chosen: 'r', values: [5, 5], exploit: 0.5, pot: 20 });
  ok(g1.word === 'Fine' && g1.cls === 'g', `equal-value play the solver takes 1%: Fine (tie-break), never red (${g1.label})`);
  ok(!G.balancedIsMistake({ mix: [{ t: 'c', freq: 0.99 }, { t: 'r', freq: 0.01 }], chosen: 'r', values: [5, 5], exploit: 0.5, pot: 20 }), 'zero-cost play is not a leak');
  const g2 = G.balancedGrade({ mix, chosen: 'f', values: [0, 5, 4], exploit: 0.5, pot: 20 });
  ok(g2.word === 'Mistake' && g2.bb === 3, `fold 5 BB under the best, minus the measured error 0.2x0.5x20: Mistake ${g2.label}`);
  const g3 = G.balancedGrade({ mix: [{ t: 'c', freq: 0.92 }, { t: 'r', freq: 0.08 }], chosen: 'r', pot: 20 });
  ok(g3.word === 'Fine' && !/Rare/.test(g3.label), 'unpriced, in the mix at 8%: Fine (no "Rare")');
  ok(!G.balancedIsMistake({ mix: [{ t: 'c', freq: 0.92 }, { t: 'r', freq: 0.08 }], chosen: 'r', street: 'preflop' }), 'preflop leak list: an in-mix 8% play is not a leak (B-255)');
  const g4 = G.balancedGrade({ mix: [{ t: 'r', freq: 1 }, { t: 'f', freq: 0 }], chosen: 'f', street: 'preflop', pot: 4 });
  ok(g4.word === 'Mistake' && g4.label === 'Mistake · no BB price' && g4.bb === null, `B-093 A8s fold vs a 100% squeeze, no preflop values: "${g4.label}" (no fake BB)`);
  const g5 = G.balancedGrade({ mix, chosen: 'f', values: [0, 5, 4], exploit: 6, pot: 20 });
  ok(g5.bb === null, 'an unconverged solve (6% of pot) is never priced');
  ok(G.balancedGrade({ unreached: true, mix, chosen: 'f' }).word === 'Not graded' && /not reached/.test(G.balancedGrade({ unreached: true }).why), 'Not graded carries why');
  for (const k of Object.keys(G.WHY)) ok(G.gradeLoss({ none: k }).word === 'Not graded' && G.gradeLoss({ none: k }).why, `Not graded (${k}) has a why`);
}

// ---- 5. B-211 provenance, B-215 mix words
{
  ok(G.balancedProvenance({ live: { iter: 120, exploit: 9, depthLimited: true } }).label === 'Balanced (early solve)', 'flop 120 iterations at 9% of pot: "Balanced (early solve)"');
  ok(G.balancedProvenance({ live: { iter: 140, exploit: null, depthLimited: true } }).kind === 'early', 'depth-limited, never measured: early');
  ok(G.balancedProvenance({ live: { iter: 900, exploit: 0.4 } }).label === 'Balanced', 'measured under 1% of pot: solved');
  ok(/early solve/.test(balancedStatusHTML({ way: 2, bal: [{ label: 'Call', freq: 0.98 }], live: { iter: 90, exploit: 12 } }, (m) => m.label)), 'status line says early solve');
  ok(/data-early-solve/.test(balancedPanelHTML({ way: 2, bal: [], live: { iter: 90, exploit: 12 } }, () => '')), 'Why panel says early solve with rounds');
  const w1 = G.mixWords([{ t: 'r', to: 11.2, freq: 0.84, label: 'Bet 22' }, { t: 'r', to: 5.6, freq: 0.16, label: 'Bet 11' }], { pot: 17 });
  ok(w1 === 'Bet 2/3 pot 84% of the time · Bet 1/3 pot 16%', `two bet sizes named: "${w1}"`);
  ok(G.mixWords([{ t: 'f', freq: 1, label: 'Fold' }], {}) === 'Fold every time', 'Fold 100% reads "Fold every time" (how often, not how sure)');
  ok(G.mixWords([{ t: 'r', to: 12, freq: 0.58, label: 'Raise 24' }, { t: 'c', freq: 0.42, label: 'Call' }], { pot: 20, cur: 4 }) === 'Raise to 3x 58% of the time · Call 42%', 'raise named as a multiple of the bet');
}

// ---- 6. no "close", no "-0.0", no old words in any grade text
{
  const br = { options: [o('bet:6', 3, 1, 'Bet 6 BB'), o('check', 2.6, 1, 'Check'), o('fold', -2, 0.3, 'Fold')], pick: 'bet:6', close: true, reason: { text: 'r' }, continuation: 'c' };
  const html = tablePanelHTML({ brState: 'ready', br, way: 2, potBB: 20 }) + tableStatusHTML({ brState: 'ready', br });
  const text = html.replace(/<[^>]+>/g, ' ');
  ok(!/\bclose\b|either is fine/i.test(text), 'Why panel + status: no "close" / "either is fine" (B-216)');
  ok(/Check is within 1\.5 BB of Bet 6, so it grades Fine/.test(text), 'Why panel names the Fine option on the scale');
  ok(html.indexOf('data-opt="bet:6"') < html.indexOf('data-opt="check"'), 'B-117: the pick row sits first');
  const soft = { options: [o('check', 2, 0.5, 'Check'), o('bet:6', 1.7, 0.5, 'Bet 6 BB')], pick: 'bet:6', robust: { softened: true }, reason: { text: 'r' }, continuation: 'c' };
  const sh = tablePanelHTML({ brState: 'ready', br: soft, way: 2 });
  ok(sh.indexOf('data-opt="bet:6"') < sh.indexOf('data-opt="check"'), 'B-117: a safer pick never sits below the check row');
  for (const l of [...labels, ...['best', 'good', 'close', 'mistake', 'rare'].map(t => tierLabel(t, 0.02)[0]), ...['good', 'close', 'mistake'].map(t => tierLabel(t, 2.5)[0])]) {
    if (/−0\.0|-0\.0|\bclose\b(?! to call)|Good|Rare|Wrong size|Size,/i.test(l)) { ok(false, `bad label "${l}"`); break; }
  }
  ok(true, `${labels.length} labels scanned: no "close", "-0.0", Good, Rare, Wrong size`);
  ok(G.recordGrade({ br: { pick: 'bet:6', chosen: 'check', lossBB: 1.4, tier: 'close', close: true }, grade: 'Close, costs ~1.4 BB', gcls: 'y' }).table.word === 'Too close to call', 'an old stored "Close" record re-reads on the new scale (D24: its ranges overlapped, so amber)');
  ok(G.wordFromStored('Rare', 'y')[0] === 'Fine' && G.wordFromStored('Wrong size', 'r')[0] === 'Mistake', 'old stored words map onto the four words');
}

// ---- 7. B-019 recheck: an ungraded estimate with Balanced Fold 100% and 0-8% equity is still flagged (no BB claimed)
{
  class Mem { constructor() { this.m = new Map(); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } key(i) { return [...this.m.keys()][i] ?? null; } get length() { return this.m.size; } }
  globalThis.localStorage = globalThis.localStorage || new Mem(); globalThis.addEventListener = globalThis.addEventListener || (() => {});
  const AH = await import('../../js/all-hands.js');
  const d = { mode: 'clubwpt', street: 'river', chosen: 'c', facing: true, need: 0.3, eq: 0.05, grade: 'Not graded', gcls: 'n', answerKind: 'estimate', estimate: true, quality: 'estimate', mix: [{ t: 'f', freq: 1, label: 'Fold' }, { t: 'c', freq: 0, label: 'Call' }] };
  ok(AH.likelyMistake(d) && AH.costOf(d).bb === null, 'B-019: ungraded call-down with Balanced Fold 100% and 5% equity vs 30% price is flagged, no BB claimed');
  ok(G.recordGrade(d).balanced.word === 'Not graded', 'and its chip on the scale stays Not graded (why: no table answer was ready)');
}

console.log(`${bad ? 'FAIL' : 'PASS'} grade-test: ${n - bad}/${n} checks`);
process.exit(bad ? 1 : 0);
