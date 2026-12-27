// GD-54 (2026-12-27): passing the criterion makes a leak STRONG (evaluate's events); CLOSED comes from 5 spots a week later (part 8).
// Leak closed: criterion, reopen, stagnant never, DOM + gold moment screenshot. node tools/run6-leakclosed-test.js (exit 0/1)
import fs from 'fs';
import { startServer, launch, newPage, sleep } from './score/v2/lib.js';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
class Mem { constructor() { this.m = new Map(); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
globalThis.localStorage = new Mem();
const H = await import('../js/history.js'); const C = await import('../js/chances.js'); const LS = await import('../js/leakstate.js');
const game = { players: [{ isHero: true, cards: [1, 2], stack: 100, totalIn: 0 }], positions: () => ['BTN'], bb: 2, board: [], result: null };
const mix = [{ t: 'f', label: 'Fold', freq: 0 }, { t: 'c', label: 'Call', freq: 0.1 }, { t: 'r', label: 'Bet', freq: 0.9 }];
const WHERE = 'BTN first in';
const live = (right, extra = {}) => { const r = { street: 'preflop', pos: 'BTN', sit: 'first in', chosen: right ? 'r' : 'f', mix, quality: 'exact', ...extra }; r.leak = H.leakOf(r); H.beginHand(game); H.logDecision(r); H.endHand(game); };
const reset = () => { globalThis.localStorage = new Mem(); C.reset(); LS.reset(); for (const k of Object.keys(H.history.leaks)) delete H.history.leaks[k]; H.history.hands.length = 0; };
const run = (bits, o) => { for (const b of bits) live(b === '1', o); return LS.evaluate(H.history.leaks); };
const rep = (s, n) => s.repeat(n);

// 1 improving: 20 at 25% then 90% closes once 35 chances after the first window qualify (HEAL), never before 55 chances
reset();
const before = rep('0001', 5);              // 25%
let closedEarly = false;
for (let i = 0; i < before.length; i++) { live(before[i] === '1'); if (LS.evaluate(H.history.leaks).length) closedEarly = true; }
ok(!closedEarly && !LS.isResting(WHERE), 'a leak with 20 chances at 25% stays open');
const after = rep('1111111110', 4);        // 90%
let firstClose = -1;
for (let i = 0; i < after.length; i++) { live(after[i] === '1'); if (LS.evaluate(H.history.leaks).length && firstClose < 0) firstClose = i + 1; }
ok(LS.spots()[WHERE].state === 'strong' && !LS.isClosed(WHERE) && firstClose === 35, `improving turns strong only after the full window (closed at +${firstClose}, total ${C.accuracy(WHERE, { source: 'live' }).chances})`);
const sp = LS.spots()[WHERE];
ok(sp.before.pct === 25 && sp.now.pct === 90 && sp.before.n === 20 && sp.now.n === 20, `store holds before ${sp.before.pct} now ${sp.now.pct}`);
ok(LS.pendingClosed().length === 0 && LS.strongList().length === 1, 'strong: no gold moment yet, listed as strong');
// 1b the later check: spots the same week prove nothing; 5 spots a week later close it
const realNow = Date.now, ahead = (d) => { Date.now = () => realNow() + d * 864e5; };
ahead(3); run(rep('1', 6)); ok(!LS.isClosed(WHERE), '6 right 3 days later: still only strong');
ahead(8); run(rep('1', 4)); ok(!LS.isClosed(WHERE), '4 right a week later: one short'); run('1');
ok(LS.isClosed(WHERE), 'the fifth right a week later closes it');
ok(LS.pendingClosed().length === 1 && LS.pendingClosed()[0].where === WHERE, 'pendingClosed lists it once');
LS.markShown(WHERE); ok(LS.pendingClosed().length === 0, 'markShown clears pending');
// 1c the check keeps running on a closed leak: mostly wrong a week later opens it again
ahead(17); run(rep('0', 3) + '11'); ok(!LS.isClosed(WHERE) && LS.isBack(WHERE), 'mostly wrong on the next weekly check: open again, marked back');
Date.now = realNow;

// 2 below min never: 39 chances perfect trend can't close
reset(); run(rep('0', 19), 0); const r39 = run(rep('1', 20));
ok(r39.length === 0, '39 chances (below 2 x 20) never close');

// 3 drills alone never close
reset(); live(false); for (let i = 0; i < 100; i++) C.recordDrill({ type: 'preflop ' + WHERE }, true);
ok(LS.evaluate(H.history.leaks).length === 0 && !LS.isClosed(WHERE), '100 correct drills, no live chances: stays open');
reset(); run(rep('0', 20)); for (let i = 0; i < 100; i++) C.recordDrill({ type: 'preflop ' + WHERE }, true);
ok(LS.evaluate(H.history.leaks).length === 0, 'drills after a live leak do not close it');

// 4 assisted decisions never count
reset(); run(rep('0', 20)); const a = run(rep('1', 40), { assisted: true });
ok(a.length === 0 && C.accuracy(WHERE, { source: 'live' }).chances === 20, 'assisted chances are not counted');

// 5 stability: no gain over before (always 85%) never closes
reset(); run(rep('1110111', 6)); ok(!LS.isResting(WHERE), 'steady 86% from the start has no gain over before: not closed');

// 6 close -> regress -> reopen -> cannot close without fresh criterion
reset(); run(rep('0001', 5)); run(rep('1111111110', 4)); ok(LS.isResting(WHERE), 'strong');
run(rep('1', 5)); ok(LS.isResting(WHERE), 'a few more right keeps it strong');
run(rep('0', 3)); ok(LS.isResting(WHERE), 'a small slip (last 15: 3 wrong, 80%) keeps it strong');
run(rep('0', 5));
const st = LS.spots()[WHERE]; ok(st.state === 'open' && LS.pendingClosed().length === 0, 'regress below 65% over 15 reopens silently (no pending moment)');
const re1 = run(rep('1', 9)); ok(re1.length === 0 && !LS.isResting(WHERE), 'needs 10 fresh chances and the criterion anew: 9 right is not enough');
const re2 = run(rep('1', 20)); ok(LS.isResting(WHERE) === re2.length > 0, 'state after 29 fresh right answers: ' + LS.spots()[WHERE].state);

// 7 stagnant: 200 seeded runs, error 0.7, 8 days of 24 chances, 0 events
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
let events = 0;
for (let run_ = 0; run_ < 200; run_++) { reset(); let n = 0; for (let i = 0; i < 8 * 24; i++) { live(rnd() > 0.7); n += LS.evaluate(H.history.leaks).length; } events += n; }
ok(events === 0, `stagnant learner (error 0.7, 192 chances, 200 seeded runs): ${events} closes`);
// HEAL send-back: a steady 80% player closing is correct (80% is the bar we tell him; the one-button gate stops the farmers).
// A steady 70% player stays under it: closes within 120 chances in under 5% of 200 seeded runs (targets: constant-policy-test).
let runs70 = 0;
for (let run_ = 0; run_ < 200; run_++) { reset(); let c = 0; for (let i = 0; i < 120; i++) { live(rnd() > 0.3); c += LS.evaluate(H.history.leaks).length; } if (c) runs70++; }
ok(runs70 < 10, `flat 70% player (200 runs x 120 chances): closes in ${runs70} runs (< 5%)`);
// improving learner 30% -> 90% closes in most seeded runs
let closedRuns = 0;
for (let run_ = 0; run_ < 200; run_++) { reset(); let c = 0; for (let i = 0; i < 80; i++) { live(rnd() < (i < 25 ? 0.3 : 0.92)); c += LS.evaluate(H.history.leaks).length; } if (c) closedRuns++; }
ok(closedRuns >= 150, `improving learner (30% to 92% after 25) closes in ${closedRuns}/200 runs within 80 chances (the guard is strict by design)`);

// ---- browser ----
const srv = await startServer('.'), br = await launch();
try {
  const p = await newPage(br, srv.origin, { settings: { coach: 'after', table: '6max', seats: 6 } });
  const out = await p.evaluate(async () => {
    const H = await import('/js/history.js'), LS = await import('/js/leakstate.js');
    const mixA = [{ t: 'f', label: 'Fold', freq: 0 }, { t: 'c', label: 'Call', freq: 0.1 }, { t: 'r', label: 'Bet', freq: 0.9 }];
    const g = { players: [{ isHero: true, cards: [1, 2], stack: 100, totalIn: 0 }], positions: () => ['BTN'], bb: 2, board: [], result: null };
    const go = (pos, right) => { const r = { street: 'preflop', pos, sit: 'first in', chosen: right ? 'r' : 'f', mix: mixA, quality: 'exact' }; r.leak = H.leakOf(r); H.beginHand(g); H.logDecision(r); H.endHand(g); };
    for (const b of '0001'.repeat(5)) go('BTN', b === '1');
    for (const b of '1111111110'.repeat(4)) go('BTN', b === '1');
    LS.evaluate(H.history.leaks); const real = Date.now; Date.now = () => real() + 8 * 864e5; for (let i = 0; i < 5; i++) go('BTN', true); LS.evaluate(H.history.leaks); Date.now = real; // a week later
    for (let i = 0; i < 12; i++) go('CO', false);            // open leak, fewer chances
    return { closed: LS.spots() };
  });
  await p.evaluate(() => { window.__poker.closedMoments(); });
  await p.waitForSelector('[data-earned="leak-closed"]');
  const m = await p.evaluate(() => { const e = document.querySelector('[data-earned="leak-closed"]'); return { leak: e.dataset.leak, b: e.dataset.accBefore, n: e.dataset.accNow, txt: e.textContent, color: getComputedStyle(e.querySelector('.lc-k')).color }; });
  const store = JSON.parse(await p.evaluate(() => localStorage.getItem('pc-leakstate-v1'))).spots['BTN first in'];
  ok(m.b == store.before.pct && m.n == store.now.pct && m.txt.includes(store.before.pct + '%') && m.txt.includes(store.now.pct + '%'), `moment numbers ${m.b} -> ${m.n} equal store ${store.before.pct} -> ${store.now.pct}; key ${m.leak}`);
  ok(/245, 200, 74/.test(m.color), 'moment is gold ' + m.color);
  fs.mkdirSync('/tmp/leakclosed', { recursive: true });
  await sleep(700); await p.screenshot({ path: '/tmp/leakclosed/moment.png' });
  await p.click('[data-earned="leak-closed"] [data-dismiss]'); await sleep(200);
  ok(!(await p.$('[data-earned]')), 'dismiss removes the moment');
  // why you're losing
  await p.evaluate(() => { window.__poker.leaks(); }); await sleep(300);
  const d = await p.evaluate(() => ({ open: [...document.querySelectorAll('#panel [data-leak-state="open"]')].map(e => e.dataset.leak), closed: [...document.querySelectorAll('#panel [data-leak-state="closed"]')].map(e => [e.dataset.leak, e.dataset.accBefore, e.dataset.accNow, e.textContent]), earned: document.querySelectorAll('#panel [data-earned]').length }));
  ok(d.open.length >= 1 && d.open.every(k => k.startsWith('CO')) && d.closed.length === 1 && d.closed[0][0].startsWith('BTN first in') && d.closed[0][1] == '25' && d.closed[0][2] == '90' && d.closed[0][3].includes('25% to 90%'), `panel: open ${JSON.stringify(d.open)}, closed ${JSON.stringify(d.closed.map(x => x.slice(0, 3)))}`);
  ok(d.earned === 1, 'closed row carries data-earned=leak-closed (earned state, one per closed leak)');
  await p.screenshot({ path: '/tmp/leakclosed/why.png' });
  await p.evaluate(() => document.getElementById('panelBack').click()); await sleep(300);
  await p.evaluate(() => document.getElementById('backBtn').click()); await sleep(300);
  const home = await p.evaluate(() => (document.querySelector('[data-rival-says]') || {}).innerText || '');
  ok(/CO|Cutoff|cutoff/i.test(home) || !/BTN|Button|button/i.test(home), `Home's rival line is about an open leak: "${home}"`);
  // reopen state on screen
  await p.evaluate(async () => { const H = await import('/js/history.js'); const g = { players: [{ isHero: true, cards: [1, 2], stack: 100, totalIn: 0 }], positions: () => ['BTN'], bb: 2, board: [], result: null };
    for (let i = 0; i < 15; i++) { const r = { street: 'preflop', pos: 'BTN', sit: 'first in', chosen: 'f', mix: [{ t: 'f', label: 'Fold', freq: 0 }, { t: 'c', label: 'Call', freq: .1 }, { t: 'r', label: 'Bet', freq: .9 }], quality: 'exact' }; r.leak = H.leakOf(r); H.beginHand(g); H.logDecision(r); H.endHand(g); } });
  await p.evaluate(() => { window.__poker.leaks(); }); await sleep(300);
  const d2 = await p.evaluate(() => ({ closed: document.querySelectorAll('#panel [data-leak-state="closed"]').length, open: [...document.querySelectorAll('#panel [data-leak-state="open"]')].map(e => e.dataset.leak), earned: document.querySelectorAll('[data-earned]').length }));
  ok(d2.closed === 0 && d2.open.some(k => k.startsWith('BTN first in')) && d2.earned === 0, 'after regress the leak is back in the open list, no celebration: ' + JSON.stringify(d2.open));
  await p.screenshot({ path: '/tmp/leakclosed/reopened.png' });
  ok(p.errs.length === 0, 'no page errors ' + p.errs.join(';'));
} finally { await br.close(); srv.close(); }
console.log(fails ? `\n${fails} FAILED` : '\nall ok'); process.exit(fails ? 1 : 0);
