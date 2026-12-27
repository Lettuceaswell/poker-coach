// GD-66 / GD-54 on the real app: the three help levels before a ClubWPT drill, a Today spot and a Ladder drill, a leak that came back,
// a strong leak and the Progress rows. Seeded stores; 430x932 and 1366x768.   node tools/help-leaks-shots.mjs [--shots dir]
import fs from 'fs'; import os from 'os'; import path from 'path';
import { startServer, launch, sleep } from './score/v2/lib.js';
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
globalThis.localStorage = new Mem(); globalThis.addEventListener = () => {};
const i = process.argv.indexOf('--shots'), OUT = i > 0 ? process.argv[i + 1] : path.join(os.homedir(), '.cache/help-leaks'); fs.mkdirSync(OUT, { recursive: true });
const CP = await import('../js/club-post.js'), CPL = await import('../js/club-post-leaks.js'), PD = await import('../js/club-post-drills.js');
const cd = (s) => '23456789TJQKA'.indexOf(s[0]) * 4 + 'shdc'.indexOf(s[1]), cds = (s) => s.split(' ').map(cd), DAY = 864e5, real = Date.now, NOW = real(); let now = NOW, pn = 0; Date.now = () => now;
const hand = (miss, bb, board, hero, street, post) => { const call = pn++ % 3 === 2, pick = call ? 'call' : 'fold', chosen = miss ? (call ? 'fold' : 'call') : pick;
  const r = { street, facing: true, need: 0.4, pot: 20 + pn / 1000, players: 2, mode: 'clubwpt', answerKind: 'table', hero: cds(hero), board: cds(board), br: { pick, chosen, lossBB: miss ? bb : 0, pickLo: call ? 7 : -0.2, chosenHi: miss ? -7 : 0.1, opts: [{ k: 'fold', bb: 0, lo: -0.2, hi: 0.2 }, { k: 'call', bb: call ? 8 : -8, lo: call ? 7 : -9, hi: call ? 9 : -7 }], bettor: 1, live: [1], posterior: { 1: post } } };
  r.postLeak = CPL.leakOfPost(r); return r; };
const FISH = { casual: .5, fish: .5 }, WILD = { maniac: .9, fish: .1 };
const river = (s, bb = 8) => [...s].forEach(c => CP.recordDecision(hand(c === '0', bb, 'Ks 7d 2c 9h 3c', '7h Ac', 'river', FISH)));
const wild = (s) => [...s].forEach(c => CP.recordDecision(hand(c === '0', 5, 'Qs 8d 2c 9h 3c', '8h Ac', 'river', WILD)));
CP.setPoolCheck({ hash: 'h', inBand: true }, 'h');
now = NOW - 30 * DAY; river('01'.repeat(10) + '1'.repeat(45)); now += 7 * DAY; river('11111'); now += 7 * DAY; river('10101', 9.4); // closed, then back
now = NOW - 3 * DAY; wild('01'.repeat(10) + '1'.repeat(45)); // strong, waiting
const leaks = { [CP.KEY]: localStorage.getItem(CP.KEY), [CP.STATE_KEY]: localStorage.getItem(CP.STATE_KEY) }; Date.now = real;
const drill = (n, k) => { const L = {}; for (const id of CPL.LEAK_IDS) L[id] = { n, ok: k, un: { n, ok: k } }; return { [PD.KEY]: JSON.stringify({ v: 1, items: {}, stats: { n: 0, ok: 0 }, leaks: L, shown: {}, reviews: { day: 0, n: 0 } }) }; };
const LV = { full: drill(0, 0), mid: drill(12, 10), min: drill(60, 57) };
const srv = await startServer(path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')), br = await launch(), errs = [];
const open = async (vp, stores) => { const ctx = await br.newContext({ viewport: vp, deviceScaleFactor: vp.width < 600 ? 2 : 1, isMobile: vp.width < 600, hasTouch: vp.width < 600 });
  await ctx.addInitScript(`if(!sessionStorage.s){sessionStorage.s=1;localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{table:'clubwpt',seats:8}}));for(const [k,v] of Object.entries(${JSON.stringify(stores)}))localStorage.setItem(k,v);}`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(srv.origin + '/'); await p.waitForFunction(() => window.__poker && window.__poker.go); await sleep(700); return p; };
const seen = (p) => p.evaluate(() => { const v = document.querySelector('.club-item'), h = v.querySelector('[data-hint]'), b = [...v.querySelectorAll('.drill-acts button')].map(x => x.getBoundingClientRect()), pb = document.getElementById('panelBody');
  const bd = [...v.querySelectorAll('.fs-board .card')].map(x => x.getBoundingClientRect().bottom), hc = v.querySelector('[data-hero-cards]');
  return { overBoard: hc && bd.length ? Math.round(Math.max(...bd) - hc.getBoundingClientRect().top) : null, lvl: h ? h.dataset.fade : 'min', words: h ? h.innerText.trim().split(/\s+/).length : 0, hintBtn: !!v.querySelector('.hint-tog'), btnBottom: Math.round(Math.max(...b.map(x => x.bottom))), vh: innerHeight, over: document.documentElement.scrollWidth > innerWidth + 1 || (!!h && (h.getBoundingClientRect().right > innerWidth || h.getBoundingClientRect().bottom > Math.min(...b.map(x => x.top)))), cut: h ? h.scrollHeight - h.clientHeight : 0, font: h ? Math.min(...[...h.querySelectorAll('p'), h].map(e => parseFloat(getComputedStyle(e).fontSize))) : null }; });
for (const [tag, vp] of [['phone', { width: 430, height: 932 }], ['small', { width: 375, height: 667 }], ['iphone', { width: 390, height: 844 }], ['tiny', { width: 360, height: 640 }], ['desk', { width: 1366, height: 768 }]]) {
  for (const lvl of ['full', 'mid', 'min']) {
    const p = await open(vp, LV[lvl]);
    await p.evaluate(() => window.__poker.go('drills')); await p.waitForSelector('.club-item .drill-acts button'); await sleep(400);
    const s = await seen(p); await p.screenshot({ path: path.join(OUT, `drill-${lvl}-${tag}.png`) });
    ok(s.lvl === lvl && !s.hintBtn && !s.over && s.btnBottom <= s.vh && !(s.overBoard > 0), `${tag} drill, ${lvl}: ${JSON.stringify(s)}`);
    await p.click('.club-item .drill-acts button'); await sleep(500);
    const L = await p.evaluate((k) => Object.values(JSON.parse(localStorage.getItem(k)).leaks).filter(x => x.help && x.help.seq).map(x => x.help.seq), PD.KEY);
    ok(L.length <= 1 && (!L.length || ((L[0].charCodeAt(0) - 97) & 2) / 2 === (lvl === 'full' ? 1 : 0)), `${tag} ${lvl}: the answer is kept with "method on screen" = ${lvl === 'full'} (${L[0] || 'too close to call: not kept'})`);
    if (tag === 'phone') await p.screenshot({ path: path.join(OUT, `drill-${lvl}-${tag}-after.png`) });
    await p.context().close();
  }
  if (['small', 'iphone', 'tiny'].includes(tag)) continue;
  for (const [lvl, d] of [['full', null], ['mid', { n: 12, ok: 10 }], ['min', { n: 60, ok: 57, help: { from: { n: 60, ok: 57, un: { n: 60, ok: 57 } }, seq: '' } }]]) { // Ladder, first rung
    const p = await open(vp, d ? { 'pc-club-ladder-v1': JSON.stringify({ v: 1, post: { drills: { 'club-floor-hand-class': d } } }) } : {});
    await p.evaluate(() => window.__poker.go('ladder')).catch(() => {}); await p.waitForSelector('[data-rung-id="club-floor-hand-class"]'); await p.click('[data-rung-id="club-floor-hand-class"]'); await p.click('[data-club-start]'); await p.waitForSelector('.club-item .drill-acts button'); await sleep(300);
    const s = await seen(p); await p.screenshot({ path: path.join(OUT, `ladder-${lvl}-${tag}.png`) }); ok(s.lvl === lvl && !s.over, `${tag} Ladder drill, ${lvl}: ${JSON.stringify(s)}`); await p.context().close();
  }
  const p = await open(vp, leaks), home = await p.evaluate(() => document.getElementById('menu').innerText);
  ok(!/Back: it cost/.test(home), `${tag}: nothing new on Home`);
  await p.evaluate(() => window.__poker.go('leaks')); await sleep(600);
  const m = await p.evaluate(() => { const c = document.querySelector('[data-leak-reopened]'), s = document.querySelector('[data-club-strong]'); return { back: c && c.innerText, strong: s && s.innerText, over: document.documentElement.scrollWidth > innerWidth + 1 }; });
  await p.screenshot({ path: path.join(OUT, `leak-back-${tag}.png`) }); if (m.strong) { await p.locator('[data-club-strong]').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, `leak-strong-${tag}.png`) }); }
  ok(m.back && /back: it cost you again/i.test(m.back) && /9\.4 BB better/.test(m.back) && !m.over, `${tag}: the card: ${JSON.stringify(m.back)}`); ok(m.strong && /Strong now/.test(m.strong), `${tag}: strong: ${JSON.stringify(m.strong)}`);
  await p.evaluate(() => document.getElementById('panelClose').click()); await sleep(500); await p.evaluate(() => window.__poker.go('leaks')); await sleep(600);
  const again = await p.evaluate(() => ({ card: !!document.querySelector('[data-leak-reopened]'), line: (document.querySelector('[data-leak-back]') || {}).innerText })); await p.screenshot({ path: path.join(OUT, `leak-back-later-${tag}.png`) });
  ok(!again.card && /Back: it cost you again/.test(again.line || ''), `${tag}: the card shows once, the line stays: ${again.line}`);
  await p.evaluate(() => document.getElementById('panelClose').click()); await sleep(500); await p.evaluate(() => window.__poker.go('progress')); await sleep(900);
  await p.locator('[data-club-progress]').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, `progress-${tag}.png`) }); await p.context().close();
}
ok(!errs.length, 'no page errors ' + errs.slice(0, 3)); await br.close(); srv.close(); console.log(`shots in ${OUT}`); console.log(bad ? `help-leaks-shots: FAIL (${bad})` : 'help-leaks-shots: all passed'); process.exit(bad ? 1 : 0);
