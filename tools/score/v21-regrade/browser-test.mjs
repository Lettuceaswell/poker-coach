// Gauge v21-regrade G5 + G6 in the real app, on a made-up record (seeded bot games, no personal data).   node tools/score/v21-regrade/browser-test.mjs
import path from 'path'; import { fileURLToPath } from 'url'; import fs from 'fs';
import { startServer, launch, sleep, seedScript } from '../v2/lib.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../..'), shots = process.argv[2]; if (shots) fs.mkdirSync(shots, { recursive: true });
let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
const T0 = Date.parse('2026-12-18T12:00:00Z');
// three stored hands: a river fold marked a huge Mistake that is right (off), a flop check that is fine (same), a line nobody can read (rg 2)
const br = (chosen, pick, loss, opts) => ({ pick, chosen, chosenBB: 0, bestBB: loss, lossBB: loss, close: false, tier: loss > 1 ? 'mistake' : 'best', pickLo: loss, chosenHi: 0, pot: 9, opts: opts.map(k => ({ k, l: k, bb: k === pick ? loss : 0, lo: 0, hi: 0 })), posterior: {}, bettor: 2, live: [2] });
const pre = { street: 'preflop', mode: 'clubwpt', pos: 'BTN', hand: 'A5s', chosen: 'c', line: 'folded to you', vs: ['SB', 'BB'], grade: 'Best', gcls: 'g', pot: 1.5, stackBB: 100, toCallBB: 1, answerKind: 'balanced', assisted: true, mix: [{ t: 'c', label: 'Call', freq: 1 }] };
const post = (o) => ({ mode: 'clubwpt', pos: 'BTN', answerKind: 'table', quality: 'table', stackBB: 97, cp: 1, booked: 1, players: 2, mix: [{ t: 'f', label: 'Fold', freq: 0.5 }, { t: 'c', label: 'Call', freq: 0.5 }], ...o });
const hero = [48, 13], flop = [0, 25, 38];
const hand = (no, ds) => ({ no, t: T0 + no * 6e4, mode: 'clubwpt', pos: 'BTN', cards: hero, n: 8, start: 1000, bb: 10, net: -30, pot: 9, board: flop, v: 'a150:x', decisions: [pre, ...ds] });
const hands = [
  hand(1, [post({ street: 'flop', hero, board: flop, hand: 'A5', line: 'BB bets 6 into 3', vs: ['BB'], pot: 8.5, toCallBB: 6, facing: true, need: 0.41, chosen: 'f', grade: 'Mistake', gcls: 'r', postLeak: 'club-post-over-fold', br: { ...br('fold', 'call', 9.9, ['fold', 'call', 'raise:15']), pot: 8.5 } })]),
  hand(2, [post({ street: 'flop', hero, board: flop, hand: 'A5', line: 'gibberish', vs: ['BB'], pot: 99, toCallBB: 6, facing: true, need: 0.41, chosen: 'f', grade: 'Best', gcls: 'g', postLeak: 'club-post-over-fold', br: br('fold', 'fold', 0, ['fold', 'call']) })]),
];
const ids = { 'club-post-over-fold': { n: 2, m: 1, loss: 9.9, maxLoss: 9.9, seq: { f: 'eb', l: 'eb' }, last: T0, acts: { fold: 1 }, actLoss: { fold: 9.9 } } };
const seed = `try{if(!localStorage.getItem('pc-club-v1')){localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{coach:'after',look:'classic',table:'clubwpt',speed:'fast',seats:8}}));localStorage.setItem('pc-club-v1',${JSON.stringify(JSON.stringify({ v: 1, hands, leaks: {}, live: null }))});localStorage.setItem('pc-club-post-v1',${JSON.stringify(JSON.stringify({ v: 1, rules: 3, ids }))});}}catch(e){}`;
const srv = await startServer(root), b = await launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await ctx.addInitScript(seedScript(7)); await ctx.addInitScript(seed); await ctx.route(/bigoma/, r => r.abort());
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const read = () => p.evaluate(() => { const c = JSON.parse(localStorage.getItem('pc-club-v1')); const g = c.hands.slice(0, 2).map(h => { const d = h.decisions.find(x => x.street === 'flop'); return { rg: d.rg || 0, grade: d.grade, kind: d.answerKind }; }); return { g, news: JSON.parse(localStorage.getItem('pc-regrade-v1') || 'null'), ids: JSON.parse(localStorage.getItem('pc-club-post-v1')).ids }; });
await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash'); await p.evaluate(() => document.querySelector('#acctSkip, [data-acct-skip]')?.click());
await p.click('#modeCash').catch(() => {}); await sleep(5000); let s = await read(); ok(s.g.every(x => !x.rg), 'in a hand: no old mark is touched ' + JSON.stringify(s.g));
await p.evaluate(() => document.querySelector('#backBtn').click()); let t0 = Date.now(); while (Date.now() - t0 < 45000) { s = await read(); if (s.g.every(x => x.rg)) break; await sleep(400); }
console.log('   settled in', Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(s.g), JSON.stringify(s.news));
ok(s.g[0].rg === 1 && s.g[0].grade !== 'Mistake', 'the wrong mark is gone'); ok(s.g[1].rg === 2 && s.g[1].grade === 'Best', 'a hand that cannot be rebuilt keeps its mark, settled for good');
const before = JSON.stringify(s); await p.reload(); await p.waitForSelector('#modeCash'); await sleep(5000); s = await read(); ok(JSON.stringify(s) === before, 'after a reload nothing is checked twice');
const open = async () => { await p.evaluate(() => window.__poker.go('leaks')); await sleep(500); return p.evaluate(() => document.querySelector('[data-regrade-news]')?.innerText || ''); };
const n1 = await open(); if (shots) await p.screenshot({ path: shots + '/news.png' }); ok(/1 mark was wrong and is gone/.test(n1), 'told: ' + n1);
await p.reload(); await p.waitForSelector('#modeCash'); await sleep(500); ok(await open() === '', 'a second visit says nothing'); { // v171 crash: every stored hand opens in the replay when a choice was judged by the price
  await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('pc-club-v1')), d = c.hands[0].decisions.find(x => x.street === 'flop'); delete d.br; Object.assign(d, { answerKind: 'estimate', estimate: true, grade: 'Not graded', gcls: 'n', side: { kind: 'price', verdict: 'miss', say: 'call', eq: 0.6, need: 0.4, bb: null } }); localStorage.setItem('pc-club-v1', JSON.stringify(c)); });
  await p.reload(); await p.waitForSelector('#modeCash'); await p.evaluate(() => window.__poker.go('hands')); await sleep(500);
  await p.click('[data-hand="c:1"]'); await sleep(500); const t = await p.evaluate(() => document.querySelector('#panel').textContent); if (shots) await p.screenshot({ path: shots + '/side.png' }); ok(/By the price/i.test(t), `a hand judged by the price opens in the replay `); }
{ // a mark that depends on who is at the table (regrade.js applyDep) reads as one story: no Mistake, no BB price
  await p.evaluate((x) => { const c = JSON.parse(localStorage.getItem('pc-club-v1')), d = c.hands[0].decisions.find(y => y.street === 'flop'); delete d.side; delete d.estimate; Object.assign(d, { answerKind: 'table', dq: 1, rg: 1, grade: 'Depends on the table', gcls: 'y', br: x }); localStorage.setItem('pc-club-v1', JSON.stringify(c)); }, { ...br('fold', 'call', 4.2, ['fold', 'call', 'raise:15']), pot: 8.5, tier: 'close', dep: 'tight' });
  await p.reload(); await p.waitForSelector('#modeCash'); await p.evaluate(() => window.__poker.go('hands')); await sleep(500); await p.click('[data-hand="c:1"]'); await sleep(400);
  await p.evaluate(() => { const st = [...document.querySelectorAll('#panel .rstep')].find(x => /Depends on the table/.test(x.textContent)); st?.classList.add('open'); st?.scrollIntoView({ block: 'start' }); }); await sleep(300);
  const t = await p.evaluate(() => [...document.querySelectorAll('#panel .rstep')].find(x => /Depends on the table/.test(x.textContent))?.innerText || ''); if (shots) await p.screenshot({ path: shots + '/dep.png' });
  ok(/fold more than most/.test(t) && !/Mistake/.test(t) && !/−4\.2|cost 4\.2/.test(t), 'a mark that depends on the table says so, and why'); if (process.env.V) console.log(t); }
ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
await b.close(); srv.close(); process.exit(bad ? 1 : 0);
