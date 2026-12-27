// Play it again (js/retry.js): which hands come back, that the retry earns nothing and keeps the first grade, and the screens.
//   node tools/retry-test.mjs [--shots dir]
import fs from 'fs'; import path from 'path';
import * as R from '../js/retry.js';
import { PRICE_VERSION } from '../js/model.js';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const i = process.argv.indexOf('--shots'), shots = i > 0 ? process.argv[i + 1] : null; if (shots) fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const base = JSON.parse(fs.readFileSync(path.join(root, 'tools/score/v13-face/returning-store.json'), 'utf8'));
const now = Date.now(), club = JSON.parse(base['pc-club-v1']);
{ const last = Math.max(...club.hands.map(h => h.t)); club.hands.forEach(h => { h.t = h.t - last + now - 3600000; h.decisions.forEach(d => { d.pv = PRICE_VERSION; }); }); /* current prices: the background re-check has nothing to do */ }
// ---- which hands
const H = club.hands, L0 = { v: 1, t: {} }, q = R.due(H, { now, log: L0 });
ok(q.length === 3 && q.every((s, k) => !k || s.was.bb <= q[k - 1].was.bb), `three hands, the costliest first (${q.map(s => s.was.bb).join(', ')} BB)`);
ok(new Set(q.map(s => s.id.split(':')[0])).size === q.length, 'one decision a hand');
ok(q.every(s => s.opts.some(o => o.key === s.pick) && s.opts.length > 1 && s.hand.length === 2 && s.board.length >= 3 && s._spot.history.length), 'each has its hand, board, history, options and pick');
ok(q.every(s => s.reads.every(r => r.pos)), 'every read names a seat');
const top = q[0].id, hTop = H.find(h => String(h.t) === top.split(':')[0]);
ok(!R.due(H, { now: hTop.t + 5 * 60000, log: L0 }).some(s => s.id === top), 'not within 10 minutes of the hand');
ok(!R.due(H, { now: now + 15 * R.DAY, log: L0 }).length, 'gone after two weeks');
const L = (e) => ({ v: 1, t: { [top]: e } }), has = (e, t = now) => R.due(H, { now: t, log: L(e) }).some(s => s.id === top);
ok(!has({ n: 1, ok: true, at: now }), 'played right: settled'); ok(!has({ n: 1, ok: false, at: now }), 'missed again: rests today'); ok(has({ n: 1, ok: false, at: now }, now + R.DAY + 1), 'missed again: back tomorrow');
ok(!has({ n: 3, ok: false, at: now }, now + 2 * R.DAY), 'three tries, then left alone');
ok(!R.due(H, { now, log: L0, skip: () => true }).length, 'a grade still waiting to be checked again is not taught from');
// ---- the screens
const srv = await startServer(root), br = await launch(), errs = [];
const KEYS = ['pc-club-v1', 'pc-club-post-v1', 'pc-club-post-sched-v1', 'pc-rating-v1', 'pc-checkup-v1'];
async function run(name, vp) {
  const c = await br.newContext({ viewport: vp, deviceScaleFactor: 1 }); await c.addInitScript(seedScript(7));
  const p0 = await c.newPage(); await p0.goto(srv.origin + '/manifest.webmanifest');
  const d = JSON.parse(base['poker-coach-v1'] || '{}'); d.settings = { ...d.settings, table: 'clubwpt', seats: 8, coach: 'after' };
  await p0.evaluate(async (s) => { localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]);
    const day = (await import('./js/schedule.js')).dayOf(), CL = JSON.parse(localStorage.getItem('pc-club-ladder-v1') || '{"v":1,"drills":{},"sessions":[]}'); CL.sessions = [...(CL.sessions || []), { at: Date.now(), kind: 'today', runId: 'x', items: { complete: true, day } }]; localStorage.setItem('pc-club-ladder-v1', JSON.stringify(CL));
    const RU = await import('./js/rating-ui.js'), wk = RU.isoWeek(Date.now()), ck = JSON.parse(localStorage.getItem('pc-checkup-v1') || '{"v":1,"weeks":{}}'); ck.weeks[wk] = { ids: [1], answers: [{ id: 1, key: 'check', ok: true, lossBB: 0 }], stamp: { at: 1 } }; localStorage.setItem('pc-checkup-v1', JSON.stringify(ck)); }, { ...base, 'poker-coach-v1': JSON.stringify(d), 'pc-club-v1': JSON.stringify(club) });
  await p0.close();
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(srv.origin + '/'); await p.waitForFunction(() => window.__poker && window.__poker.go); await sleep(900);
  const shot = async (n) => { if (shots) await p.screenshot({ path: `${shots}/${name}-${n}.png` }); };
  /* the hand store is compared on its grades: the app's own background checks (dq) may stamp it meanwhile */
  const snap = () => p.evaluate((ks) => Object.fromEntries(ks.map(k => { const v = localStorage.getItem(k); return [k, k === 'pc-club-v1' ? JSON.stringify(JSON.parse(v).hands.map(h => h.decisions.map(d => [d.grade, d.gcls, d.br && d.br.lossBB, d.br && d.br.chosen]))) : v]; })), KEYS);
  await shot('home');
  const step = await p.evaluate(() => [...document.querySelectorAll('[data-next-step]')].filter(e => e.offsetParent).map(e => [e.dataset.nextStep, e.innerText.replace(/\s+/g, ' ')])[0]);
  ok(step && step[0] === 'retry' && /Play \d hands again|Play that hand again/i.test(step[1]) && /cost you \d+ BB/.test(step[1]), `${name}: with today done, the gold step is his own hands ("${step && step[1]}")`);
  const before = await snap();
  await p.evaluate(() => [...document.querySelectorAll('[data-next-step="retry"]')].find(e => e.offsetParent).click()); await p.waitForSelector('[data-club-post]'); await sleep(600);
  const due = await p.evaluate(async () => { const M = await import('./js/retry.js'), C = await import('./js/club-store.js'), G = await import('./js/regrade.js'); return M.due(C.hands(), { skip: G.needs }).map(s => ({ id: s.id, pick: s.pick, bb: s.was.bb, was: s.was.key })); });
  const seen = await p.evaluate(() => document.querySelector('#panelBody').innerText);
  ok(/Hand \d+: cost you/.test(seen) && !/Mistake|the pick|coach-pick/.test(seen), `${name}: the item says which hand and what it cost, not the answer`);
  ok(await p.evaluate(() => { const e = document.querySelector('.fs-ret'), b = e.getBoundingClientRect(), a = document.querySelector('.drill-acts').getBoundingClientRect(); return b.right <= innerWidth && b.height < 40 && a.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth; }), `${name}: the label sits on one line and the buttons are in view`);
  await shot('item');
  for (let k = 0; k < due.length; k++) { // right on all but the last
    const key = k < due.length - 1 ? due[k].pick : due[k].was, id = await p.getAttribute('[data-club-post]', 'data-spot-id'); ok(id === due[k].id, `${name}: item ${k + 1} is ${due[k].bb} BB`);
    await p.evaluate((key) => (document.querySelector(`.drill-acts [data-key="${key}"]`)).click(), key); await sleep(700); await shot('answer' + k);
    const t = await p.evaluate(() => ({ fixed: !!document.querySelector('.drill-out [data-fixed]'), bb: document.querySelector('.drill-out [data-fixed]')?.dataset.fixedBb, text: document.querySelector('.drill-out').innerText.slice(0, 200) }));
    ok(k < due.length - 1 ? t.fixed && +t.bb === +due[k].bb.toFixed(1) : !t.fixed, `${name}: ${k < due.length - 1 ? 'the right play says Fixed it with the first cost' : 'the same mistake is told plainly'}`);
    await p.click('[data-club-next]'); await sleep(600);
  }
  await p.waitForSelector('[data-retry-end]'); await shot('end');
  const end = await p.evaluate(() => ({ ...document.querySelector('[data-retry-end]').dataset, text: document.querySelector('[data-retry-end]').innerText })), after = await snap();
  ok(+end.n === due.length && +end.fixed === due.length - 1 && /back tomorrow/.test(end.text), `${name}: the end says ${end.fixed} fixed and what comes back`);
  ok(KEYS.every(k => before[k] === after[k]), `${name}: no rating, schedule, record or first grade changed (${KEYS.filter(k => before[k] !== after[k]).join(', ') || 'all equal'})`);
  await p.evaluate(() => document.getElementById('panelClose').click()); await sleep(600); await shot('home-after');
  const st2 = await p.evaluate(() => [...document.querySelectorAll('[data-next-step]')].filter(e => e.offsetParent).map(e => e.dataset.nextStep)[0]);
  ok(st2 === 'more', `${name}: after the set, Home says today is done (${st2})`);
  await p.evaluate(() => { document.getElementById('menuAllBtn')?.click(); document.getElementById('menuHands').click(); }); await sleep(900); await shot('my-hands');
  ok(await p.evaluate(() => !!document.querySelector('#menuRetry')), `${name}: My hands still has the rest`);
  await c.close();
}
await Promise.all([run('phone', { width: 390, height: 844 }), run('desktop', { width: 1440, height: 900 })]);
ok(!errs.length, 'no page errors ' + errs.join(' | '));
await br.close(); srv.close && srv.close();
console.log(fails ? `${fails} FAIL` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
