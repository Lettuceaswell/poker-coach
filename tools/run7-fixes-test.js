// Run 7 fixes (VAL-FIX-001/002/003). Usage: node tools/run7-fixes-test.js [--items 12] [--root .] [--part size|reveal|line|all]
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import fs from 'fs'; import path from 'path';
import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript, settingsScript } from './score/v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ITEMS = +arg('--items', 12), root = path.resolve(arg('--root', path.join(here, '..'))), PART = arg('--part', 'all');
const out = path.join(root, 'shots/run7-fixes'); fs.mkdirSync(out, { recursive: true });
let fails = 0; const bad = (m) => { fails++; console.log('FAIL', m); };
const SIZES = [{ n: '430x932-47', w: 430, h: 932, dsf: 3, t: 47, b: 34 }, { n: '390x844', w: 390, h: 844, dsf: 1, t: 47, b: 34 }, { n: '360x740', w: 360, h: 740, dsf: 1, t: 47, b: 34 }];

// ---- VAL-FIX-003 unit: spot -> prior-action text
if (PART === 'all' || PART === 'line') {
  const { preflopLine, postflopLine } = await import('../js/prior-action.js');
  const eq = (got, want, m) => { if (got !== want) bad(`${m}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); };
  const P6 = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
  eq(preflopLine({ type: 'first', hero: 3 }, P6), 'Folded to you on the BTN.', 'first BTN');
  eq(preflopLine({ type: 'first', hero: 0 }, P6), 'You are first to act, UTG.', 'first UTG');
  eq(preflopLine({ type: 'open', hero: 3, opener: 0 }, P6, { open: 2.5 }), 'UTG raises to 2.5, folds to you on the BTN.', 'open UTG->BTN');
  eq(preflopLine({ type: 'open', hero: 5, opener: 0 }, P6, { open: 2.5 }), 'UTG raises to 2.5, folds to you in the BB.', 'open UTG->BB');
  eq(preflopLine({ type: 'open', hero: 3, opener: 2 }, P6, { open: 2.5 }), 'CO raises to 2.5, action on you on the BTN.', 'open CO->BTN');
  eq(preflopLine({ type: 'open', hero: 5, opener: 4 }, P6, { open: 3 }), 'SB raises to 3, action on you in the BB.', 'open SB->BB');
  eq(preflopLine({ type: '3bet', hero: 3, three: 5 }, P6, { open: 2.5, three: 11 }), 'You open to 2.5 from the BTN, the BB 3-bets to 11.', '3bet');
  eq(preflopLine({ type: '3bet', hero: 0, three: 3 }, ['UTG', 'UTG1', 'MP', 'HJ', 'CO', 'BTN', 'SB', 'BB']), 'You open from the UTG, the HJ 3-bets.', '3bet 8-max, sizes unknown');
  eq(postflopLine({ line: 'BTN-BB-SRP', hero: 'OOP', street: 'flop' }), 'Preflop: BTN opens, BB calls (single raised pot). You are the BB, out of position.', 'post flop SRP OOP');
  eq(postflopLine({ line: 'SB-BB-SRP', hero: 'OOP', street: 'flop' }), 'Preflop: SB opens, BB calls (single raised pot). You are the SB, out of position.', 'post SB-BB OOP is the SB');
  eq(postflopLine({ line: 'SB-BB-SRP', hero: 'IP', street: 'flop' }).includes('You are the BB, in position'), true, 'post SB-BB IP is the BB');
  eq(postflopLine({ line: 'BTN-BB-3BP', hero: 'IP', street: 'river' }), 'Preflop: BTN opens, BB 3-bets, BTN calls (3-bet pot). You are the BTN, in position. Earlier streets are not recorded for this spot; the pot and stacks are the ones after that betting.', 'post 3BP river');
  eq(postflopLine({ hero: 'OOP', street: 'flop' }), '', 'no line in data -> no text (nothing invented)');
}
if (PART === 'line') { console.log(fails ? `FAILED ${fails}` : 'OK'); process.exit(fails ? 1 : 0); }

const srv = await startServer(root), browser = await launch(); homeAll(browser);
const ACT = '.drill-acts .btn:not([disabled]), .quiz-acts .btn:not([disabled])', ACT_ANY = ACT;

const SURF = [
  { n: 'drills', open: async (p) => { await p.click('#modeDrills'); }, items: 12 },
  { n: 'club-drills', club: true, open: async (p) => { await p.click('#modeDrills'); await p.waitForSelector('[data-club-post]'); }, items: 12 }, // run 8: ClubWPT postflop drills (VAL-DRILL-003)
  { n: 'quiz', open: async (p) => { await p.click('#modeQuiz'); await sleep(300); const b = await p.$('[data-quiz-start], .quiz-start, .panel-body .btn.primary'); if (b && !(await p.$(ACT))) await b.click(); }, items: 6 },
  { n: 'concepts', open: async (p) => { await p.click('#modeConcepts'); await p.click('.cc-start'); }, items: 6 },
  { n: 'ladder', open: async (p) => { await p.click('#modeLadder'); await p.click('.rung:not([disabled])'); await p.click('[data-rung-next="example"]'); await p.click('[data-rung-next="drill"]'); }, items: 6 },
];

// ---- VAL-FIX-001: Today card count and minutes vs items actually served (fresh / mid / heavy-review)
if (PART === 'all' || PART === 'size') {
  const SIZE_STATES = [
    { n: 'fresh', seed: async () => {} },
    { n: 'mid', seed: async (p) => { await p.evaluate(() => localStorage.setItem('pc-today-v1', JSON.stringify({ v: 1, hist: { drill: [], hand: [], item: [] }, firstLeak: null, placed: true, sess: null }))); } },
    { n: 'heavy', seed: async (p) => { await p.evaluate(() => {
        localStorage.setItem('pc-today-v1', JSON.stringify({ v: 1, hist: { drill: [], hand: [], item: [] }, firstLeak: null, placed: true, sess: null }));
        const today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000), items = {};
        for (let i = 0; i < 9; i++) items['post|' + i] = { kind: 'post', id: i, step: 0, due: today, last: today - 1, spec: { id: i }, seen: 1 };
        localStorage.setItem('pc-sched-v1', JSON.stringify({ v: 1, items })); }); } },
  ];
  for (const ST of SIZE_STATES) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await ctx.addInitScript(seedScript(20261203)); await ctx.addInitScript(settingsScript({ speed: 'fast', seats: 6, coach: 'after' }));
    const p = await ctx.newPage(); p.setDefaultTimeout(8000);
    await p.goto(srv.origin + '/'); await p.waitForSelector('#modeToday'); await ST.seed(p); await p.reload(); await p.waitForSelector('#modeToday'); await sleep(400);
    const home = (await p.textContent('#todaySub')).trim();
    await p.click('#modeToday'); await p.waitForSelector('[data-today="plan"]');
    const plan = await p.evaluate(() => ({ txt: document.querySelector('.td').innerText, min: document.querySelector('.td-h').innerText, items: [...document.querySelectorAll('.td-plan li')].map(l => l.innerText), total: +document.querySelector('#panel.on [data-today]').dataset.todayTotal }));
    await p.screenshot({ path: path.join(out, `size-${ST.n}.png`) });
    const num = (re, t) => { const m = re.exec(t); return m ? +m[1] : 0; };
    const lis = plan.items.join(' | '), hands = num(/(\d+) hands/, lis), drills = num(/(\d+) (?:drills|quick spots)/, lis), revs = num(/(\d+) reviews?/, lis), cardMin = num(/About (\d+) min/, plan.min), perItem = num(/(\d+) s per drill/, plan.txt);
    const homeMin = num(/about (\d+) min/, home), homeDrills = num(/(\d+) drills/, home) || (/Placement/.test(home) ? 10 : 0);
    console.log(`  ${ST.n}: home "${home}" | card ${hands} hands, ${drills} drills, ${revs} reviews, about ${cardMin} min, ${perItem} s per drill`);
    if (/44 drills/.test(home + plan.txt)) bad(`${ST.n}: still says 44 drills`);
    if (homeMin !== cardMin) bad(`${ST.n}: home minutes ${homeMin} != card minutes ${cardMin}`);
    if (homeDrills !== drills) bad(`${ST.n}: home drills ${homeDrills} != card drills ${drills}`);
    if (!perItem) bad(`${ST.n}: card does not state the per-item time`);
    // minutes follow from the stated per-item time (hands at the stated hand pace; placement has none)
    const perHand = num(/(\d+) s per hand/, plan.txt), est = Math.max(1, Math.round((hands * perHand + (drills + revs) * perItem) / 60));
    if (Math.abs(est - cardMin) > 1) bad(`${ST.n}: card minutes ${cardMin} not consistent with stated pace (${est})`);
    // drive the session: step to the drill stage past the table hands, then count items served
    if (ST.n !== 'fresh') await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('pc-today-v1')); o.sess.started = true; o.sess.handsDone = o.sess.plan.hands; o.sess.step = 'drill'; localStorage.setItem('pc-today-v1', JSON.stringify(o)); });
    else await p.click('[data-today-start]');
    if (ST.n !== 'fresh') { await p.reload(); await p.waitForSelector('#modeToday'); await p.click('#modeToday'); }
    let served = 0, stepNow = '';
    for (let g = 0; g < 200; g++) {
      stepNow = await p.evaluate(() => (document.querySelector('#panel.on [data-today]') || {}).dataset?.today || '');
      if (stepNow === 'summary' || stepNow === 'placementResult') break;
      if (await p.$(ACT_ANY)) { await p.click(':is(.drill-acts, .quiz-acts) .btn:first-child'); served++; await sleep(80); await p.click('.drill-next-bar button').catch(() => {}); await sleep(150); }
      else { await sleep(150); await p.click('[data-today-next]').catch(() => {}); }
    }
    console.log(`  ${ST.n}: served ${served} items, ended at ${stepNow}`);
    const want = ST.n === 'fresh' ? drills : drills + revs;
    if (stepNow !== 'summary' && stepNow !== 'placementResult') bad(`${ST.n}: session did not finish (${stepNow})`);
    if (served !== want) bad(`${ST.n}: card says ${want} items, session served ${served}`);
    await ctx.close();
  }
}
if (PART === 'size') { await browser.close(); srv.close?.(); console.log(fails ? `FAILED ${fails}` : 'OK'); process.exit(fails ? 1 : 0); }
let reveals = 0; const lineTypes = new Map();
for (const S of SIZES) for (const SF of SURF) {
  const ctx = await browser.newContext({ viewport: { width: S.w, height: S.h }, deviceScaleFactor: S.dsf, isMobile: true, hasTouch: true });
  await ctx.addInitScript(seedScript(20261203)); await ctx.addInitScript(settingsScript(SF.club ? { speed: 'fast', table: 'clubwpt', coach: 'after' } : { speed: 'fast', seats: 6, coach: 'after' }));
  if (SF.club) await ctx.addInitScript(`try{if(!localStorage.getItem('pc-club-post-v1'))localStorage.setItem('pc-club-post-v1',JSON.stringify({v:1,ids:{'club-post-fold-river':{n:30,m:12,loss:20,seq:{f:'',l:''},last:1},'club-post-thin-value':{n:30,m:6,loss:6,seq:{f:'',l:''},last:1}}}))}catch(e){}`);
  await ctx.route('**/css/*.css', async (r) => { const res = await r.fetch(); let css = await res.text();
    css = css.replaceAll('env(safe-area-inset-top)', S.t + 'px').replaceAll('env(safe-area-inset-bottom)', S.b + 'px'); r.fulfill({ response: res, body: css }); });
  const p = await ctx.newPage(); p.setDefaultTimeout(6000);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeDrills');
  try { await SF.open(p); } catch (e) { bad(`${S.n} ${SF.n}: could not open (${e.message.split('\n')[0]})`); await ctx.close(); continue; }
  let shot = 0;
  for (let i = 0; i < SF.items * (PART === 'probe' ? 1 : 1); i++) {
    try { if (SF.n === 'concepts') { await p.waitForSelector(`${ACT}, [data-ask-me], .ss-tiles`); if (await p.$('.ss-tiles')) break; /* the run's length depends on which answers were right: a set that ended is not a failure */ const a = await p.$('[data-ask-me]'); if (a) await a.click(); } // HEAL W2-CURRICULUM B-084: a new idea is taught first, then one question
      await p.waitForSelector(ACT); await sleep(i === 0 ? 600 : 60);
      if (SF.n === 'drills') { // VAL-FIX-003: prior action in its own element, drill-spot text untouched
        const d = await p.evaluate(() => ({ line: (document.querySelector('.drill-line') || {}).textContent || '', spot: (document.querySelector('.drill-spot') || {}).textContent || '', kind: document.querySelector('.drill').dataset.judgment }));
        const typ = d.kind === 'drill-postflop' ? 'post-' + d.spot.split(' · ')[0] : /folded to you/.test(d.spot) ? 'pre-first' : /3-bets/.test(d.spot) ? 'pre-3bet' : 'pre-open';
        if (!d.line) bad(`${S.n} item${i} ${typ}: no .drill-line`);
        else if (d.kind === 'drill-preflop' && !/\b(UTG|HJ|CO|BTN|SB|BB)\b/.test(d.line)) bad(`${S.n} item${i} ${typ}: line does not name hero seat: ${d.line}`);
        if (d.line.includes(d.spot)) bad(`${S.n} item${i}: line duplicates drill-spot`);
        if (/\bundefined\b|NaN/.test(d.line + d.spot)) bad(`${S.n} item${i}: bad text ${d.line}`);
        if (!lineTypes.has(typ)) { lineTypes.set(typ, d.line); if (S.n === '390x844') await p.screenshot({ path: path.join(out, `line-${typ}.png`) }); }
      }
      if (i % 2 === 1) { const h = await p.$('[data-coach="hint-toggle"]'); if (h) { await h.click(); await sleep(60); } } // hint open
      const pick = i % 3 === 0 ? 'last' : 'first';
      await p.click(`:is(.drill-acts, .quiz-acts) .btn:${pick}-child`); await p.waitForSelector('.drill-next-bar button'); await sleep(80);
    } catch (e) { bad(`${S.n} ${SF.n} item${i}: ${e.message.split('\n')[0]}`); break; }
    const m = await p.evaluate(() => {
      const body = document.querySelector('.panel-body'); body.scrollTop = body.scrollHeight;
      return new Promise(res => setTimeout(() => {
        const bars = [...document.querySelectorAll('.drill-next-bar')], bar = bars[bars.length - 1], nb = bar.querySelector('.btn').getBoundingClientRect();
        let last = 0; const w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
        for (let n; (n = w.nextNode());) { const e = n.parentElement; if (!n.textContent.trim() || e.closest('.drill-next-bar') || !e.offsetParent) continue;
          { let hid = false; for (let d = e.closest('details:not([open])'); d; d = d.parentElement && d.parentElement.closest('details:not([open])')) { const sm = e.closest('summary'); if (!(sm && sm.parentElement === d)) { hid = true; break; } } if (hid) continue; } // folded content is not on screen (Chromium still gives it boxes)
          const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (q.height) last = Math.max(last, q.bottom); }
        res({ last, nextTop: nb.top, barTop: bar.getBoundingClientRect().top, bars: bars.length });
      }, 120));
    });
    reveals++;
    if (m.last > m.nextTop + 0.5) bad(`${S.n} ${SF.n} item${i}: last text bottom ${m.last.toFixed(1)} > Next top ${m.nextTop.toFixed(1)} (bars ${m.bars})`);
    if (PART === 'probe') console.log(S.n, SF.n, i, JSON.stringify(m));
    if (shot < 1) { shot++; await p.screenshot({ path: path.join(out, `reveal-${S.n}-${SF.n}.png`) }); }
    try { await p.click('.drill-next-bar [data-rung-more], .drill-next-bar .drill-next'); } catch (e) { bad(`${S.n} ${SF.n} item${i} next: ${e.message.split('\n')[0]}`); break; }
    await sleep(120);
  }
  if (errs.length) bad(`${S.n} ${SF.n} pageerrors ${errs[0]}`);
  await ctx.close();
}
console.log('prior-action examples:', JSON.stringify([...lineTypes], null, 1)); if (lineTypes.size < 5) bad(`only ${lineTypes.size} drill types seen (need 5)`);
console.log(`reveals measured: ${reveals}`); if (reveals < 30) bad('fewer than 30 reveals');
await browser.close(); srv.close?.();
console.log(fails ? `FAILED ${fails}` : 'OK'); process.exit(fails ? 1 : 0);
