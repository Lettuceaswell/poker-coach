#!/usr/bin/env node
// R1 lane sessions: pure checks for the warm-up / Today / drill session screens (js/club-lessons-ui.js helpers).
//   B-010 hints end on a question and never state the play; the prompt before the answer names no habit
//   B-028 one count and one time estimate; served text names postflop and preflop items
//   B-036 the always-check/fold baseline matches the grade rule; B-043 answer-row layout class
// Usage: node tools/r1-sessions-test.js
import fs from 'node:fs';
const mem = {}; globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
const U = await import('../js/club-lessons-ui.js');
const PD = await import('../js/club-post-drills.js');
const BRV = await import('../js/br-view.js');
const { LEAK_IDS, LEAK_WORDS } = await import('../js/club-post-leaks.js');
let bad = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const D = JSON.parse(fs.readFileSync('data/postflop-club-drills.json', 'utf8'));

// B-010
const tells = /^(check|call|fold|bet|raise|keep|size)\b|\b(bet small|instead of checking|check weak|keep the pot small|keep your bets|call,|check,)\b/i;
const rows = LEAK_IDS.flatMap(id => ['full', 'mid', 'min'].map(l => ({ id, l, p: U.hintParts(id, l) })));
ok(rows.every(r => /\?$/.test(r.p.ask)), 'every hint (6 leaks x 3 fade levels) ends on a question');
ok(rows.every(r => [...r.p.idea, ...r.p.steps, r.p.ask].every(x => !tells.test(x))), 'no hint line tells him the play: ' + rows.filter(r => [...r.p.idea, ...r.p.steps, r.p.ask].some(x => tells.test(x))).map(r => r.id + ':' + r.l).join(' '));
ok(rows.every(r => U.hintHTML(r.id, r.l).includes(`data-fade="${r.l}"`) && U.hintHTML(r.id, r.l).includes('data-coach="hint-toggle"')), 'hint markup keeps [data-hint][data-fade] and the toggle');
const prompts = D.spots.map(U.neutralPrompt);
ok(prompts.every(p => /Your play\?$/.test(p) && !Object.values(LEAK_WORDS).some(w => p.includes(w.slice(0, 20)))), `prompt before the answer is neutral on all ${D.spots.length} spots (e.g. "${prompts.find(p => p.length > 12)}")`);
ok(D.spots.every(s => !/^Close:/.test(U.reasonOf(s)) && U.reasonOf(s).length > 10), 'a stale "Close: ... either is fine" opener never reaches the one-line why');

// B-028
const c24 = U.planCounts('today', 24), c18 = U.planCounts('today', 18), w = U.planCounts('warmup', 24), d = U.planCounts('drills', 24);
ok(c24.n === 13 && c24.pre === 1 && c24.post === 12 && c24.min === 6, 'Today at 24 s/item: 13 items = 12 postflop + 1 preflop, 6 min with the returns he will probably get (B-148) ' + JSON.stringify(c24));
ok(c18.n === 17 && c18.min === 6 && w.n === 8 && w.pre === 0 && d.n === 12 && d.pre === 1, 'measured pace and the other kinds ' + JSON.stringify({ c18, w, d }));
ok(U.servedText(12, 1) === '1 preflop spot and 12 postflop spots' && U.servedText(8, 0) === '8 postflop spots' && /\d+ postflop spots, about/.test(U.servedText(12, 1) + ', about'), 'served text names what is served');
const tc = U.textCards('You raised and two players called. Flop 9♠5♦2♣, you hold A♥Q♦. Checked to you.');
ok(tc.hand.join() === 'Ah,Qd' && tc.board.join() === '9s,5d,2c', 'preflop/text items: cards read from the text ' + JSON.stringify(tc));

// B-036
const sc = U.alwaysPassiveScore(D.spots);
const manual = D.spots.filter(s => { const pk = s.opts.find(o => o.key === s.pick), pa = s.opts.find(o => o.key === 'check') || s.opts.find(o => o.key === 'fold'); return pa && !BRV.gradeOptions(pk, pa).mistake; }).length;
ok(sc.n === D.spots.length && sc.k === manual && sc.k > 0 && sc.k < sc.n, `always check/fold baseline over the library: ${sc.k} of ${sc.n} without a miss by the shared rule`);
if (typeof PD.alwaysPassiveScore === 'function') { const t = PD.alwaysPassiveScore(D.spots); ok(t.k === sc.k && t.n === sc.n, `drills lane export agrees: ${t.k} of ${t.n}`); }
ok(U.servedText(0, 4) === '4 preflop spots', 'a preflop-only rung names no "0 postflop spots"');

// B-043
ok(U.actsClass(['Fold', 'Call', 'Raise']) === 'drill-acts' && U.actsClass(['a', 'b', 'c', 'd']).includes('acts-grid') && U.actsClass(['Fold', 'Raise to 41.3 BB']).includes('acts-wide'), 'answer rows: > 3 options a grid, long labels full width');

// B-009 / B-025: come back tomorrow reads the spaced store
const day = 20000;
mem[PD.KEY] = JSON.stringify({ v: 1, items: { 1: { id: 1, step: 0, due: day + 1 }, 2: { id: 2, step: 1, due: day + 3 }, 3: { id: 3, step: 0, due: day } }, stats: { n: 3, ok: 1 }, leaks: {} });
ok(U.comeBackTomorrow(day) === 2 && PD.dueCounts(day).now === 1 && PD.dueCounts(day).tomorrow === 1, 'due by tomorrow in pc-club-post-sched-v1: 1 still due today + 1 tomorrow (B-169)');
const st = U.todayState(day);
ok(!st.done && st.plan.n >= 8 && /data-today-status="todo"/.test(U.homeStatusHTML(st)), 'home Start line before the warm-up: what it serves and how long');
mem['pc-club-ladder-v1'] = JSON.stringify({ v: 1, sessions: [{ at: 1, kind: 'today', items: { n: 13, ok: 9, close: 1, miss: 3, post: 12, bb: 4.2, complete: true, day } }] });
const st2 = U.todayState(day), h2 = U.homeStatusHTML(st2);
ok(st2.done && /done today: 9 of 13 without a miss, 1 close/.test(h2) && /1 still due today, 1 more comes back tomorrow/.test(h2), 'home Start line after the warm-up: done, result, come back tomorrow: ' + h2.replace(/<[^>]+>/g, ''));
console.log(bad ? `FAILED ${bad}` : 'r1-sessions-test OK'); process.exit(bad ? 1 : 0);
