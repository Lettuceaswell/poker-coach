// Proof he's improving + ClubWPT home (VAL-PROOF-001, VAL-HOME-001).   node tools/run8-proof-test.js   (exit 0/1)
// Node half: a planted learner (calls passive river raises) plays 8 fake-clock days through the real club-post recorder:
//   improving (error 0.7 -> 0.04) and stagnant (0.7 flat). Browser half: the stores are loaded into the real app at the
//   ClubWPT table; the home card, DOM order, before->now, leak-closed moment, Progress row, empty state and five Looks are
//   read from the screen and compared with the store. Screenshots go to $R8_SHOTS (default ~/.cache/r8/w-proof-home).
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import { CONTRAST_FN } from './contrast-lib.js';
import fs from 'fs'; import os from 'os'; import path from 'path';
import { startServer, launch, newPage, sleep } from './score/v2/lib.js';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
globalThis.localStorage = new Mem(); globalThis.addEventListener = () => {};
const CP = await import('../js/club-post.js'); const L = await import('../js/club-post-leaks.js');
const SHOTS = process.env.R8_SHOTS || path.join(os.homedir(), '.cache/r8/w-proof-home'); fs.mkdirSync(SHOTS, { recursive: true });
const ID = 'club-post-fold-river';
const R = '23456789TJQKA'; const cd = (s) => R.indexOf(s[0]) * 4 + 'shdc'.indexOf(s[1]); const cds = (s) => s.split(' ').map(cd);
const PASS = { reg: .1, casual: .5, fish: .4, bigfish: 0, maniac: 0 };
let seedN = 1; const rnd = () => { seedN = (seedN * 1664525 + 1013904223) >>> 0; return seedN / 4294967296; };
// HEAL R2: the spot type holds both answers (every 3rd spot the table answer is call), so a learner who folds everything cannot
// close it (one-button gate) and a learner who reads the spot can
let pickN = 0;
const mkRec = (bad) => { const call = pickN++ % 3 === 2, pick = call ? 'call' : 'fold', chosen = bad ? (call ? 'fold' : 'call') : pick;
  const opts = [{ k: 'fold', bb: 0, lo: -0.2, hi: 0.2 }, { k: 'call', bb: call ? 8 : -8, lo: call ? 7 : -9, hi: call ? 9 : -7 }];
  return { street: 'river', facing: true, need: 0.4, pot: 20, players: 2, mode: 'clubwpt', answerKind: 'table', hero: cds('7h Ac'), board: cds('Ks 7d 2c 9h 3c'),
    br: { pick, chosen, chosenBB: bad ? -8 : 0, bestBB: call ? 8 : 0, lossBB: bad ? 8 : 0, close: false, pickLo: call ? 7 : -0.2, chosenHi: bad ? -7 : 0.1, opts, bettor: 1, live: [1], posterior: { 1: PASS } } }; };
const rec = (bad) => { const r = mkRec(bad); r.postLeak = L.leakOfPost(r); return r; };
// one learner run on a fake clock (Date.now = day x 24 h)
function learner(improving) {
  localStorage.clear(); CP.reset(); CP.setPoolCheck({ hash: 'H', inBand: true }, 'H'); seedN = 7; pickN = 0;
  const real = Date.now; let day = 0, closedDay = null; const log = [];
  Date.now = () => 1_800_000_000_000 + day * 86_400_000;
  for (day = 1; day <= 8; day++) {
    const err = improving ? (day <= 1 ? 0.7 : day >= 6 ? 0.04 : 0.7 - 0.66 * (day - 1) / 5) : 0.7;
    for (let i = 0; i < 14; i++) CP.recordDecision(rec(rnd() < err));
    const c = CP.chances(ID), cl = CP.closed();
    if (cl.includes(ID) && closedDay == null) closedDay = day;
    log.push({ day, n: c.n, before: c.before.pct, now: c.now.pct, closed: cl.includes(ID) });
  }
  Date.now = real;
  return { store: localStorage.getItem(CP.KEY), state: localStorage.getItem(CP.STATE_KEY), closedDay, log, top: CP.topLeak(), ch: CP.chances(ID) };
}
const imp = learner(true), stag = learner(false);
console.log('improving per day', JSON.stringify(imp.log)); console.log('stagnant per day', JSON.stringify(stag.log));
ok(imp.closedDay != null && imp.closedDay <= 8, `improving learner: ${ID} closed on day ${imp.closedDay} (by day 8)`);
ok(stag.closedDay == null && (stag.state ? JSON.parse(stag.state).ids[ID]?.state : 'none') !== 'closed' && !CP.closed().length, 'stagnant learner: never closed');
ok(stag.top && stag.top.id === ID && stag.ch.n === 112, `stagnant top leak ${stag.top && stag.top.id}, ${stag.ch.n} chances`);

// ---- browser ----
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const srv = await startServer(root), browser = await launch(); homeAll(browser);
const club = { table: 'clubwpt', seats: 8 };
const seedKeys = (obj) => `if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');for(const [k,v] of Object.entries(${JSON.stringify(obj)}))if(v)localStorage.setItem(k,v);}`;
const open = (opts) => newPage(browser, srv.origin, { settings: club, ...opts });
const READ = () => {
  const home = document.getElementById('clubHome'), vis = (e) => e && e.offsetParent !== null && e.getBoundingClientRect().height > 0;
  const top = home && home.querySelector('[data-club-top-leak]'), sk = home && home.querySelector('[data-bar]'), cl = home && home.querySelector('[data-leak-closed]');
  const kids = [...document.querySelectorAll('.menu-inner > *')].filter(vis);
  const ys = kids.map(e => ({ id: e.id || e.className, y: Math.round(e.getBoundingClientRect().top) })).sort((a, b) => a.y - b.y);
  const inner = document.querySelector('.menu-inner');
  return { homeVisible: vis(home), domIndex: [...inner.children].indexOf(home), domLast: inner.children.length - 1, firstByY: ys[0] && ys[0].id,
    top: top && { id: top.getAttribute('data-club-top-leak'), bb: top.getAttribute('data-bb'), text: top.textContent.trim() },
    sk: sk && { at: sk.getAttribute('data-at'), one: sk.getAttribute('data-one'), win: sk.getAttribute('data-win'), text: sk.textContent }, closed: cl && { id: cl.getAttribute('data-leak-closed'), b: cl.getAttribute('data-acc-before'), n: cl.getAttribute('data-acc-now') },
    empty: !!(home && home.querySelector('[data-club-empty]')), start: vis(document.getElementById('clubHomeStart')), text: home ? home.innerText : '',
    leakHead: document.getElementById('leakHead').textContent, overflowX: document.documentElement.scrollWidth > innerWidth + 1 };
};
try {
  // improving learner, day 8 home
  const ip = await open({ init: seedKeys({ [CP.KEY]: imp.store, [CP.STATE_KEY]: imp.state }) });
  await sleep(500);
  let h = await ip.evaluate(READ);
  const stI = JSON.parse(imp.state).ids[ID], ch = imp.ch;
  ok(h.homeVisible && h.domIndex === h.domLast, `#clubHome visible and last in DOM (index ${h.domIndex} of ${h.domLast})`);
  ok(h.firstByY === 'clubHome', `#clubHome is first on screen (first by y: ${h.firstByY})`);
  ok(h.closed && h.closed.id === ID && h.closed.b === String(stI.before.pct) && h.closed.n === String(stI.now.pct), `leak-closed moment on home ${JSON.stringify(h.closed)} equals store before ${stI.before.pct} now ${stI.now.pct}`);
  ok(h.empty && !h.top, 'a closed leak is not shown as the top leak');
  await ip.screenshot({ path: path.join(SHOTS, 'improving-home-closed.png') });
  await ip.evaluate(() => document.getElementById('clubHomeStart').click()); await sleep(400);
  ok(await ip.evaluate(() => document.getElementById('panel').classList.contains('on')), 'start button opens the warm-up/Today panel');
  await ip.evaluate(() => document.getElementById('panelClose').click()); await sleep(200);
  await ip.evaluate(() => window.__poker.play()); await ip.evaluate(() => document.getElementById('backBtn').click()); await sleep(300);
  h = await ip.evaluate(READ);
  ok(!h.closed, 'closed moment shown once: gone after a session');
  const px = await ip.evaluate(() => { document.getElementById('menuProgress').click(); return new Promise(r => setTimeout(() => { const e = document.querySelector('[data-club-post-row="club-post-fold-river"]'), b = e && e.querySelector('[data-before-now]'); r(e && { state: e.dataset.leakState, bn: b && [b.dataset.before, b.dataset.now] }); }, 400)); });
  ok(px && px.state === 'closed' && px.bn && px.bn[0] === String(ch.before.pct) && px.bn[1] === String(ch.now.pct), `Progress row ${JSON.stringify(px)} equals store ${ch.before.pct}->${ch.now.pct}`);
  await ip.screenshot({ path: path.join(SHOTS, 'improving-progress.png') });
  const hk = await ip.evaluate(() => ({ closed: window.__poker.clubPost.closed(), grading: window.__poker.clubPost.gradingOn }));
  ok(hk.closed.includes(ID) && hk.grading === true, 'clubPost.closed() has the id: ' + JSON.stringify(hk));

  // open top leak, mid-way store: before -> now on the home equals the store
  const mid = (() => { localStorage.clear(); CP.reset(); CP.setPoolCheck({ hash: 'H', inBand: true }, 'H'); seedN = 7; for (let i = 0; i < 40; i++) CP.recordDecision(rec(rnd() < (i < 20 ? .7 : .35))); return { s: localStorage.getItem(CP.KEY), st: localStorage.getItem(CP.STATE_KEY), top: CP.topLeak(), ch: CP.chances(ID) }; })();
  const mp = await open({ init: seedKeys({ [CP.KEY]: mid.s, [CP.STATE_KEY]: mid.st }) }); await sleep(500);
  h = await mp.evaluate(READ);
  // HEAL W2-CLIMB: home shows the goal (short name), its bar and the skill line vs one button (B-230); before -> now lives on Progress
  ok(h.top && h.top.id === ID && h.top.bb === String(mid.top.bb) && /river/i.test(h.top.text), `home goal ${h.top && h.top.id} bb ${h.top && h.top.bb} equals store ${mid.top.bb}; words: "${h.top && h.top.text}"`);
  ok(h.sk && mid.ch.bar.win && h.sk.at === String(mid.ch.bar.at) && h.sk.win === String(mid.ch.bar.win.n) && h.sk.one === String(mid.ch.bar.one ?? '') && /^Right lately: \d+ of \d+/.test(h.sk.text), `the goal's one window ${JSON.stringify(h.sk)} equals the store's bar ${JSON.stringify(mid.ch.bar)}`);
  ok(!h.closed && h.start && !/\bEV\b|equity|MDF/.test(h.text), 'open leak: no closed moment, start button visible, no jargon');
  await mp.screenshot({ path: path.join(SHOTS, 'before-now-home.png') });
  for (const look of ['classic', 'arcade', 'lounge', 'paper', 'tv']) {
    const lp = await open({ settings: { ...club, look }, init: seedKeys({ [CP.KEY]: mid.s, [CP.STATE_KEY]: mid.st }) }); await sleep(450);
    const r = await lp.evaluate(READ);
    ok(r.homeVisible && r.top && r.start && !r.overflowX && r.firstByY === 'clubHome', `Look ${look}: card visible, first, no horizontal overflow`);
    { const cb = await lp.evaluate(CONTRAST_FN, '#clubHome'); ok(cb.length === 0, `Look ${look}: #clubHome text contrast >= 4.5:1 ${cb.slice(0, 5).join('; ')}`); }
    if (look !== 'classic') await lp.screenshot({ path: path.join(SHOTS, `look-${look}.png`) });
    await lp.context().close();
  }
  // stagnant: never a close or reward
  const sp = await open({ init: seedKeys({ [CP.KEY]: stag.store, [CP.STATE_KEY]: stag.state }) }); await sleep(500);
  h = await sp.evaluate(READ);
  const rew = await sp.evaluate(() => !!document.querySelector('[data-leak-closed],[data-earned="leak-closed"],[data-reward]'));
  ok(!h.closed && !rew && h.top && h.top.id === ID && h.sk, `stagnant home: top ${h.top && h.top.id}, skill ${JSON.stringify(h.sk)}, no leak-closed or reward element`);
  await sp.screenshot({ path: path.join(SHOTS, 'stagnant-home.png') });
  // empty state
  const ep = await open({}); await sleep(500);
  h = await ep.evaluate(READ);
  ok(h.homeVisible && h.empty && h.start && !h.top && /Play a few hands/.test(h.text) && h.firstByY === 'clubHome', 'empty state: plain sentence + start button');
  await ep.screenshot({ path: path.join(SHOTS, 'empty-home.png') });
  // 6-max leaks never show as the ClubWPT leak
  const six = { 'poker-coach-history-v1': JSON.stringify({ v: 1, hands: [], leaks: { 'BTN first in|x': { key: 'BTN first in|x', label: 'SIXMAX LEAK', n: 9, cost: 50, ev: 50, last: 1 } } }) };
  const xp = await open({ init: seedKeys(six) }); await sleep(500);
  h = await xp.evaluate(READ);
  ok(!/SIXMAX|first in/i.test(h.leakHead + h.text), `ClubWPT home ignores 6-max leaks (leak head "${h.leakHead}")`);
  // 6-max default: card hidden and empty
  const dp = await newPage(browser, srv.origin, { settings: {} }); await sleep(400);
  const d = await dp.evaluate(() => { const e = document.getElementById('clubHome'); return { hidden: e.hidden || e.offsetParent === null, empty: e.innerHTML.trim() === '', cs: document.body.dataset.table }; });
  ok(d.hidden && d.empty && d.cs === '6max', '6-max home: #clubHome hidden and empty ' + JSON.stringify(d));
  const errs = [ip, mp, sp, ep, xp, dp].flatMap(p => p.errs); ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2));
} finally { await browser.close(); srv.close && srv.close(); }
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
