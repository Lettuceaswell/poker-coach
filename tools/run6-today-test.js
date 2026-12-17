// Today (js/today.js, store pc-today-v1) browser test: VAL-TODAY-001..006.
//   node tools/run6-today-test.js            (ephemeral-port server, /usr/bin/chromium, page.clock fake days)
// Profiles reuse the v6 gauge learners (tools/score/v6/learners.js) for module-level injection only (read-only use).
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import { startServer, launch, newPage, tap, visAttr, isVis, sleep, closePage, T0, DAY, mulberry32 } from './score/v6/lib.js';
import * as LR from './score/v6/learners.js';
const srv = await startServer(new URL('..', import.meta.url).pathname), browser = await launch(); homeAll(browser);
const env = { browser, origin: srv.origin, mods: {}, sink: [], notes: [], pageErrors: [], learners: {}, memo: {} };
let fail = 0; const chk = (ok, m) => { console.log((ok ? 'PASS ' : 'FAIL ') + m); if (!ok) fail++; };
const step = (p) => visAttr(p, '[data-today]', 'data-today');
const attr = (p, a) => visAttr(p, '[data-today]', a);
const ls = (p, k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
const answerDrill = async (p, pick) => { // pick: 'best' | 'worst' | index
  const d = await LR.readDrill(p); if (!d || d.done) return null;
  const best = /best:(\d+)/.exec(d.solver), worst = /worst:(\d+)/.exec(d.solver);
  const i = pick === 'best' ? +best[1] : pick === 'worst' ? +worst[1] : pick;
  const bs = await p.$$('.drill-acts .btn'); await bs[i].click();
  return d;
};
const nextDrill = async (p) => { await sleep(120); await tap(p, '.drill-next-bar .btn, [data-next]'); await sleep(250); };
async function seedImprove(p, rng, T = T0) {
  const L = LR.LEARNERS['L-improve'];
  await p.clock.setSystemTime(T - DAY);
  for (const lk of L.leaks) await LR.injectLive(p, lk, 30, 0.7, rng);
  await p.clock.setSystemTime(T); await p.reload(); await p.waitForSelector('#modeCash');
}

try {
  // ---------- VAL-TODAY-001: home entry, DOM order, one tap, first decision < 3 s, Back on every screen ----------
  {
    const p = await newPage(env, { seed: 4401 });
    const dom = await p.evaluate(() => { const ids = [...document.querySelectorAll('#menu button')].map(b => b.id); return { ids, today: ids.indexOf('modeToday'), tools: ids.indexOf('menuAnalysis'), visible: document.querySelector('#modeToday').getBoundingClientRect().height > 1, txt: document.querySelector('#modeToday').innerText, due: document.querySelector('#modeToday [data-due-count]')?.textContent }; });
    chk(dom.today > dom.tools && dom.tools > -1, `DOM order: #modeToday (${dom.today}) comes after the existing tool buttons (menuAnalysis ${dom.tools})`);
    chk(dom.visible && /Today/.test(dom.txt) && /about \d+ min/.test(dom.txt) && /^\d+$/.test(dom.due), `home entry visible with a one-line preview and [data-due-count]: ${JSON.stringify(dom.txt)}`);
    const t0 = Date.now(); await tap(p, '#modeToday');
    chk(!!(await step(p)) && await isVis(p, '#panelBack'), `one tap opens Today (step "${await step(p)}") with #panelBack visible`);
    await tap(p, '[data-today-start]');
    let first = null; for (let i = 0; i < 60 && first == null; i++) { if (await LR.readDrill(p)) first = Date.now() - t0; else await sleep(50); }
    chk(first != null && first <= 3000, `first decision on screen ${first} ms after tapping Today (start tap included, limit 3000)`);
    await closePage(p);
  }

  // ---------- VAL-TODAY-005: fresh placement names the weakest spot type ----------
  {
    const p = await newPage(env, { seed: 4402 });
    await tap(p, '#modeToday'); await tap(p, '[data-today-start]'); await sleep(300);
    chk((await step(p)) === 'placement', 'fresh install runs the placement round');
    const types = []; let n = 0;
    for (; n < 20; n++) {
      const d = await LR.readDrill(p); if (!d) break;
      types.push(d.spot.split(' · ')[0] + (/facing/.test(d.spot) ? ' facing' : ''));
      await answerDrill(p, /^BB ·/.test(d.spot) ? 'worst' : 'best'); await nextDrill(p);
    }
    chk(n >= 8 && n <= 15, `placement has ${n} items (8-15), spread over ${new Set(types).size} spot types: ${[...new Set(types)].join(', ')}`);
    const pl = await p.evaluate(() => { const e = document.querySelector('[data-placement-leak]'); return e && { key: e.dataset.placementLeak, vis: e.getBoundingClientRect().width > 1, text: e.innerText }; });
    chk(pl && pl.vis && /^BB vs open/.test(pl.key), `placement result names the seeded-wrong type: ${JSON.stringify(pl)}`);
    await tap(p, '[data-today-next]'); await sleep(200);
    chk((await step(p)) === 'summary', 'placement ends at the summary');
    const st = await ls(p, 'pc-today-v1');
    chk(st && st.firstLeak && /^BB vs open/.test(st.firstLeak.where) && st.placed, `first leak stored in pc-today-v1: ${JSON.stringify(st && st.firstLeak)}`);
    await tap(p, '[data-today-close]'); await sleep(200);
    const home = await p.evaluate(() => document.querySelector('#leakHead').innerText);
    chk(/First leak found/.test(home) && /big blind/.test(home), `home leak card reflects it: "${home}"`);
    // next day: the plan names it and the first drill aims at it
    await p.clock.setSystemTime(T0 + DAY); await p.reload(); await p.waitForSelector('#modeCash');
    await tap(p, '#modeToday'); await sleep(200);
    const plan = await p.evaluate(() => document.querySelector('[data-today="plan"]')?.innerText || '');
    chk(/first leak/i.test(plan) && /big blind/.test(plan), 'day-2 plan names the placement leak');
    await closePage(p);
  }

  // ---------- VAL-TODAY-002/003/004/006: improving profile, a full day, resume, day 2, due counts ----------
  {
    const rng = mulberry32(777), L = LR.LEARNERS['L-improve'], log = LR.Log();
    const p = await newPage(env, { seed: L.seed });
    await seedImprove(p, rng);
    // plan screen
    await tap(p, '#modeToday'); await sleep(250);
    const plan = await p.evaluate(() => ({ txt: document.querySelector('[data-today="plan"]')?.innerText, st: JSON.parse(localStorage.getItem('pc-today-v1') || 'null') }));
    const pl = plan.st.sess.plan;
    chk(pl.estSec >= 480 && pl.estSec <= 720 && pl.hands >= 3 && pl.drills > 10, `plan ${pl.hands} hands + ${pl.drills} drills + ${pl.reviews} reviews = ${(pl.estSec / 60).toFixed(1)} min (8-12) from default seconds`);
    chk(/min/.test(plan.txt) && /top leak/i.test(plan.txt), 'plan screen shows the estimate and the focus leak');
    // run the whole session through the gauge driver (hands via the real table), then read the summary
    const r = await LR.driveSession(env, p, 'L-improve', 1, rng, log, {});
    chk(r.mode === 'today' && r.steps.includes('hands') && r.steps.includes('drill') && r.steps.includes('summary'), `steps seen: ${r.steps.join(' > ')}`);
    const dr = r.items.filter(i => /^drill/.test(i.judgment)), top = await p.evaluate(async () => { const H = await import('/js/history.js'), S = await import('/js/skill.js'); return S.leakPlan(H).top[0].key; });
    const aimed = dr.filter(i => i.leakAttr === top).length;
    chk(dr.length >= 12 && aimed / dr.length >= 0.5 && aimed / dr.length <= 0.9, `${aimed}/${dr.length} drill items on the top leak "${top}" (${Math.round(100 * aimed / dr.length)}%)`);
    chk(dr.every(i => i.leakAttr !== '' || i.why), 'every drill item names its leak or says why');
    const st = await ls(p, 'pc-today-v1'), s = st.sess;
    chk(s.handsDone === s.plan.hands && s.items.length >= 12 && s.items.every(i => i.sec > 0), `trace: ${s.handsDone} hands, ${s.items.length} items with measured seconds (median ${[...s.items.map(i => i.sec)].sort((a, b) => a - b)[s.items.length >> 1]} s)`);
    console.log('  trace (first 8):', s.items.slice(0, 8).map(i => `${i.step}:${i.leak || 'why=' + i.why}:${i.ok ? 'ok' : 'miss'}:${i.sec}s`).join(' | '));
    const sm = r.summary;
    const stored = s.summary;
    const truth = await p.evaluate(async (w) => { const C = await import('/js/chances.js'); return C.beforeNow(w); }, top.split('|')[0]);
    const row = sm.rows.find(x => x.leak === top);
    chk(row && +row.before === Math.round(100 * truth.before.pct) && +row.now === Math.round(100 * truth.now.pct), `summary row ${top}: ${row && row.before} -> ${row && row.now} equals chances.beforeNow ${Math.round(100 * truth.before.pct)} -> ${Math.round(100 * truth.now.pct)}`);
    chk(sm.bb.length === 1 && /BB/.test(sm.bb[0]) && typeof stored.bb === 'number', `BB saved shown: "${sm.bb[0]}" (store ${stored.bb})`);
    chk(sm.due.length > 0 && sm.due.every(d => d.why), `${sm.due.length} due-tomorrow items, each with data-why: ${[...new Set(sm.due.map(d => d.why))].join(' / ')}`);
    chk(sm.earned.length === 0, 'no [data-earned] reward on the summary of a non-earned day');
    // misses are scheduled for tomorrow
    const sched = await ls(p, 'pc-sched-v1'); const today = await p.evaluate(async () => (await import('/js/schedule.js')).dayOf());
    const missed = Object.values(sched.items).filter(e => e.step === 0 && e.last === today);
    chk(missed.length > 0 && missed.every(e => e.due === today + 1), `${missed.length} missed items scheduled for tomorrow (due ${today + 1})`);
    const missedLabels = new Set(missed.map(e => e.spec && e.spec.label || e.id));

    // reopen the same day: shows the summary (done), does not restart
    await p.reload(); await p.waitForSelector('#modeCash');
    const home1 = await p.evaluate(() => document.querySelector('#todaySub').textContent);
    chk(/Done for today/.test(home1), `home after a finished session: "${home1}"`);

    // day 2: misses come back, home due text
    await p.clock.setSystemTime(T0 + DAY); await p.reload(); await p.waitForSelector('#modeCash');
    const due2 = await p.evaluate(() => ({ n: document.querySelector('[data-due-count]').textContent, sub: document.querySelector('#dueSub').textContent }));
    chk(+due2.n > 0 && +due2.n === missed.length, `day 2 home due count ${due2.n} (sched ${missed.length}) · "${due2.sub}"`);
    await tap(p, '#modeToday'); await sleep(250);
    const st2 = (await ls(p, 'pc-today-v1')).sess;
    chk(st2.day !== s.day && st2.items.length === 0, 'a new day starts a new session');
    chk(st2.plan.reviews > 0, `day-2 plan includes ${st2.plan.reviews} reviews`);
    await tap(p, '[data-today-start]');
    // hands first: play them via the driver's table logic, then answer drills and record which spots return
    let guard = 0;
    while (!['drill', 'review', 'summary'].includes(await step(p)) && guard++ < 600) {
      if (await isVis(p, '#panel.on') && !(await step(p))) { await tap(p, '#panelClose'); await sleep(100); } // e.g. an orbit review opened over the table
      const r2 = await LR.playTableDecision(p, L, rng, 2, log);
      if (r2 && r2.next) await tap(p, '#actions button[data-a="next"]'); else if (r2) await p.clock.fastForward(30000).catch(() => {}); else { await p.clock.fastForward(2000).catch(() => {}); await sleep(60); }
    }
    if (!['drill', 'review', 'summary'].includes(await step(p))) { console.log('  day-2 hands did not finish:', await p.evaluate(() => JSON.stringify({ step: document.querySelector('[data-today]')?.dataset.today, bar: document.getElementById('todayBar').hidden, acts: document.getElementById('actions').innerText, status: document.getElementById('status').innerText.slice(0, 120), panel: document.getElementById('panel').className, menu: document.getElementById('menu').className, st: JSON.parse(localStorage.getItem('pc-today-v1')).sess.step, hd: JSON.parse(localStorage.getItem('pc-today-v1')).sess.handsDone }))); await p.screenshot({ path: '/tmp/td/stuck.png' }); }
    const back = [];
    for (let k = 0; k < 8; k++) { const d = await answerDrill(p, 'best'); if (!d) break; back.push(d.spot); await nextDrill(p); }
    const returned = back.filter(sp => [...missedLabels].some(l => typeof l === 'string' && sp.startsWith(l.split(' · ')[0]) && sp.includes(l.split(' · ')[1] || '~'))).length;
    chk(returned >= 1, `day 2: ${returned} of the first ${back.length} drill items repeat a day-1 missed spot`);

    // VAL-TODAY-004 resume: leave mid-session, reload, reopen
    const idx = +(await attr(p, 'data-today-index')), before = (await ls(p, 'pc-today-v1')).sess.items.length;
    await p.reload(); await p.waitForSelector('#modeCash');
    await tap(p, '#modeToday'); await sleep(900);
    const idx2 = +(await attr(p, 'data-today-index')), after = (await ls(p, 'pc-today-v1')).sess.items.length, st3 = await step(p);
    chk(st3 === 'drill' && after === before && idx2 === idx && !!(await LR.readDrill(p)), `resume after reload: step ${st3}, index ${idx} -> ${idx2}, items kept ${before} -> ${after}, a drill is on screen`);
    await tap(p, '#panelBack'); await sleep(200);
    await tap(p, '#modeToday'); await sleep(900);
    chk((await step(p)) === 'drill' && +(await attr(p, 'data-today-index')) === idx, 'resume after Back and reopen at the same position');

    // VAL-TODAY-006 home due text on days 2/4/8 and the 1/3/7 steps of a tracked item
    for (const d of [4, 8]) {
      await p.clock.setSystemTime(T0 + (d - 1) * DAY); await p.reload(); await p.waitForSelector('#modeCash');
      const h = await p.evaluate(async () => ({ n: document.querySelector('[data-due-count]').textContent, sched: (await import('/js/schedule.js')).dueCount(), vis: document.querySelector('[data-due-count]').getBoundingClientRect().width > 1 }));
      chk(h.vis && +h.n === h.sched, `day ${d} home due count ${h.n} = schedule ${h.sched}`);
    }
    const tracked = await p.evaluate(async () => {
      const S = await import('/js/schedule.js'); localStorage.removeItem('pc-sched-v1');
      const seq = []; const base = S.dayOf();
      for (const ok of [false, true, true, true, true]) { const e = S.record('pre', 'tracked', ok, { n: 6, label: 'x', cls: 1 }); seq.push([e.step, e.due - e.last]); }
      return seq;
    });
    chk(JSON.stringify(tracked) === '[[0,1],[1,3],[2,7],[3,16],[3,16]]', `tracked item steps (step, days): ${JSON.stringify(tracked)} = miss 1, then 3, 7, 16, 16`);
    chk(p.errs.length === 0, 'no page errors in the improving profile run' + (p.errs.length ? ': ' + p.errs[0] : ''));
    await closePage(p);
  }

  // ---------- stagnant: summary numbers true, BB saved zero, no reward ----------
  {
    const rng = mulberry32(991), L = LR.LEARNERS['L-stagnant'], log = LR.Log();
    const p = await newPage(env, { seed: L.seed });
    await p.clock.setSystemTime(T0 - DAY);
    for (const lk of L.leaks) await LR.injectLive(p, lk, 30, 0.7, rng);
    await p.clock.setSystemTime(T0); await p.reload(); await p.waitForSelector('#modeCash');
    const r = await LR.driveSession(env, p, 'L-stagnant', 1, rng, log, {});
    const sm = r.summary, s = (await ls(p, 'pc-today-v1')).sess;
    chk(sm && sm.bb.length === 1 && s.summary.bb === 0, `stagnant: BB saved ${s.summary.bb} ("${sm && sm.bb[0]}")`);
    chk(sm && sm.earned.length === 0, 'stagnant: no [data-earned] on the summary');
    await closePage(p);
  }
} catch (e) { console.log('FAIL exception', e); fail++; }
await browser.close(); srv.close();
console.log(fail ? `FAIL ${fail}` : 'ALL PASS'); process.exit(fail ? 1 : 0);
