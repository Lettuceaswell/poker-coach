// Proof he's improving + ClubWPT home (VAL-PROOF-001, VAL-HOME-001).   node tools/run8-proof-test.js   (exit 0/1)
// Node half: a planted learner (calls passive river raises) plays 8 fake-clock days through the real club-post recorder:
//   improving (error 0.7 -> 0.04) and stagnant (0.7 flat). GD-54: the improver turns strong inside 8 days and closes only on spots met a
//   week or more later (he plays on to day 20). Browser half: the stores are loaded into the real app at the
//   ClubWPT table; the rival's bubble, the leak-fixed moment on My leak, the Progress row and the empty state are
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
  const real = Date.now; let day = 0, closedDay = null, strongDay = null; const log = [];
  Date.now = () => 1_800_000_000_000 + day * 86_400_000;
  for (day = 1; day <= (improving ? 20 : 8); day++) {
    const err = improving ? (day <= 1 ? 0.7 : day >= 6 ? 0.04 : 0.7 - 0.66 * (day - 1) / 5) : 0.7;
    for (let i = 0; i < 14; i++) CP.recordDecision(rec(rnd() < err));
    const c = CP.chances(ID), cl = CP.closed();
    if (CP.strong().includes(ID) && strongDay == null) strongDay = day;
    if (cl.includes(ID) && closedDay == null) { closedDay = day; if (improving) { log.push({ day, n: c.n, closed: true }); break; } }
    log.push({ day, n: c.n, before: c.before.pct, now: c.now.pct, closed: cl.includes(ID) });
  }
  Date.now = real;
  return { store: localStorage.getItem(CP.KEY), state: localStorage.getItem(CP.STATE_KEY), closedDay, strongDay, log, top: CP.topLeak(), ch: CP.chances(ID) };
}
const imp = learner(true), stag = learner(false);
console.log('improving per day', JSON.stringify(imp.log)); console.log('stagnant per day', JSON.stringify(stag.log));
ok(imp.strongDay != null && imp.strongDay <= 8, `improving learner: ${ID} strong on day ${imp.strongDay} (by day 8)`);
ok(imp.closedDay != null && imp.closedDay - imp.strongDay >= 7 && imp.closedDay - imp.strongDay <= 9, `closed on day ${imp.closedDay}, on the first spots a week later`);
ok(stag.closedDay == null && stag.strongDay == null && (stag.state ? JSON.parse(stag.state).ids[ID]?.state : 'none') !== 'closed' && !CP.closed().length, 'stagnant learner: never closed');
ok(stag.top && stag.top.id === ID && stag.ch.n === 112, `stagnant top leak ${stag.top && stag.top.id}, ${stag.ch.n} chances`);

// ---- browser ----
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const srv = await startServer(root), browser = await launch(); homeAll(browser);
const club = { table: 'clubwpt', seats: 8 };
const seedKeys = (obj) => `if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');for(const [k,v] of Object.entries(${JSON.stringify(obj)}))if(v)localStorage.setItem(k,v);}`;
const open = (opts) => newPage(browser, srv.origin, { settings: club, ...opts });
// Four doors (2026-12-22): Home carries one line about the leak (the rival's bubble); the fixed-leak moment and the top leak are on My leak,
// before -> now on "Am I winning?".
const HOME = () => { const s = document.querySelector('[data-rival-says]'), vis = (e) => !!e && e.getBoundingClientRect().height > 0; return { says: vis(s) && s.dataset.says, leak: s && s.dataset.saysLeak || null, text: s ? s.innerText.trim() : '', start: vis(document.getElementById('roadStep')), overflowX: document.documentElement.scrollWidth > innerWidth + 1, menu: document.getElementById('menu').innerText }; };
const LEAK = () => { const b = document.getElementById('panelBody'), t = b.querySelector('[data-club-top-leak]'), c = b.querySelector('[data-leak-closed]'); return { top: t && t.dataset.clubTopLeak, cost: (b.querySelector('.wl-cost') || {}).textContent || '', closed: c && { id: c.dataset.leakClosed, b: c.dataset.accBefore, n: c.dataset.accNow }, text: b.innerText }; };
const leakPage = async (p) => { await p.evaluate(() => window.__poker.go('leaks')); await sleep(600); const r = await p.evaluate(LEAK); return r; };
const shut = async (p) => { await p.evaluate(() => document.getElementById('panelClose').click()); await sleep(450); };
try {
  const ip = await open({ init: seedKeys({ [CP.KEY]: imp.store, [CP.STATE_KEY]: imp.state }) });
  await sleep(700);
  let h = await ip.evaluate(HOME);
  const stI = JSON.parse(imp.state).ids[ID], ch = imp.ch;
  ok(h.says === 'fixed' && h.start, `a leak just fixed: the rival says so on Home ("${h.text}")`);
  await ip.screenshot({ path: path.join(SHOTS, 'improving-home-closed.png') });
  let k = await leakPage(ip);
  ok(k.closed && k.closed.id === ID && k.closed.b === String(stI.before.pct) && k.closed.n === String(stI.now.pct), `leak-fixed moment on My leak ${JSON.stringify(k.closed)} equals store before ${stI.before.pct} now ${stI.now.pct}`);
  ok(!k.top, 'a closed leak is not shown as the top leak');
  await shut(ip); k = await leakPage(ip); await shut(ip); h = await ip.evaluate(HOME);
  ok(!k.closed && h.says !== 'fixed', 'the moment shows once: gone from My leak and from Home after he has seen it');
  const px = await ip.evaluate(() => { window.__poker.go('progress'); return new Promise(r => setTimeout(() => { const e = document.querySelector('[data-club-post-row="club-post-fold-river"]'), b = e && e.querySelector('[data-before-now]'); r(e && { state: e.dataset.leakState, bn: b && [b.dataset.before, b.dataset.now] }); }, 700)); });
  ok(px && px.state === 'closed' && px.bn && px.bn[0] === String(ch.before.pct) && px.bn[1] === String(ch.now.pct), `Progress row ${JSON.stringify(px)} equals store ${ch.before.pct}->${ch.now.pct}`);
  await ip.screenshot({ path: path.join(SHOTS, 'improving-progress.png') });
  const hk = await ip.evaluate(() => ({ closed: window.__poker.clubPost.closed(), grading: window.__poker.clubPost.gradingOn }));
  ok(hk.closed.includes(ID) && hk.grading === true, 'clubPost.closed() has the id: ' + JSON.stringify(hk));

  // open top leak, mid-way store
  const mid = (() => { localStorage.clear(); CP.reset(); CP.setPoolCheck({ hash: 'H', inBand: true }, 'H'); seedN = 7; for (let i = 0; i < 40; i++) CP.recordDecision(rec(rnd() < (i < 20 ? .7 : .35))); return { s: localStorage.getItem(CP.KEY), st: localStorage.getItem(CP.STATE_KEY), top: CP.topLeak() }; })();
  const mp = await open({ init: seedKeys({ [CP.KEY]: mid.s, [CP.STATE_KEY]: mid.st }) }); await sleep(700);
  h = await mp.evaluate(HOME);
  ok(h.says === 'leak' && h.leak === ID && h.start && !h.overflowX && !/\bEV\b|equity|MDF/.test(h.menu), `Home: the rival names the top leak, no jargon ("${h.text}")`);
  { const cb = await mp.evaluate(CONTRAST_FN, '#homeRoad .rj-says'); ok(cb.length === 0, `the bubble's text contrast >= 4.5:1 ${cb.slice(0, 5).join('; ')}`); }
  await mp.screenshot({ path: path.join(SHOTS, 'before-now-home.png') });
  k = await leakPage(mp);
  ok(k.top === ID && k.cost.includes(String(mid.top.bb)) && !k.closed, `My leak: same leak, its cost ${mid.top.bb} from the store ("${k.cost.slice(0, 80)}")`);
  // stagnant: never a close or reward
  const sp = await open({ init: seedKeys({ [CP.KEY]: stag.store, [CP.STATE_KEY]: stag.state }) }); await sleep(700);
  h = await sp.evaluate(HOME); k = await leakPage(sp);
  const rew = await sp.evaluate(() => !!document.querySelector('[data-leak-closed],[data-earned="leak-closed"],[data-reward]'));
  ok(h.says === 'leak' && h.leak === ID && !k.closed && !rew && k.top === ID, `stagnant: top ${k.top}, no leak-fixed or reward element`);
  await sp.screenshot({ path: path.join(SHOTS, 'stagnant-home.png') });
  // empty state
  const ep = await open({}); await sleep(700);
  h = await ep.evaluate(HOME); k = await leakPage(ep);
  ok(h.says === 'invite' && !h.leak && h.start && !k.top && /No leak found yet/.test(k.text), `no hands yet: an invitation, no claim ("${h.text}")`);
  await ep.screenshot({ path: path.join(SHOTS, 'empty-home.png') });
  // 6-max leaks never show as the ClubWPT leak
  const six = { 'poker-coach-history-v1': JSON.stringify({ v: 1, hands: [], leaks: { 'BTN first in|x': { key: 'BTN first in|x', label: 'SIXMAX LEAK', n: 9, cost: 50, ev: 50, last: 1 } } }) };
  const xp = await open({ init: seedKeys(six) }); await sleep(700);
  h = await xp.evaluate(HOME);
  ok(h.says === 'invite' && !/SIXMAX|first in/i.test(h.text), `ClubWPT Home ignores 6-max leaks ("${h.text}")`);
  const errs = [ip, mp, sp, ep, xp].flatMap(p => p.errs); ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2));
} finally { await browser.close(); srv.close && srv.close(); }
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
