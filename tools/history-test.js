// history-test: the rating history on Progress (#10): chart with band, check-up dots, exam flags, week rows open to misses.
// Synthetic 5 weeks of rated play + 4 stamped check-ups. --shots=<dir> saves screenshots.
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import fs from 'fs';
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.split('=')[1] : d; };
const shots = arg('shots', null);
const { startServer, launch } = await import('./score/v2/lib.js');
const { CONTRAST_FN } = await import('./contrast-lib.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const CU = JSON.parse(fs.readFileSync('data/checkup-spots.json')).spots.filter(s => !s.close);
const DAY = 86400000, now = Date.now(), log = [];
let r = 1300, rd = 220;
for (let d = 34; d >= 0; d--) for (let i = 0; i < 6; i++) { const r0 = r; r += 3.2 + (i % 3 - 1) * 4; rd = Math.max(70, rd * 0.985);
  log.push({ t: now - d * DAY + i * 1000, day: 0, track: 'table', id: 'x' + d + i, kind: 'today', ok: true, r0: +r0.toFixed(1), r1: +r.toFixed(1), rd: +rd.toFixed(1), sr: 1300 }); }
const weeks = {}, mk = (k, per100, rr, rdd, beat, dAgo, off) => { const ids = CU.slice(off, off + 20).map(s => s.id);
  return { ids, answers: ids.map((id, i) => ({ id, key: 'fold', ok: i < k, lossBB: i < k ? 0 : +(per100 / 100 * 20 / (20 - k)).toFixed(2) })), stamp: { t: now - dAgo * DAY, k, n: 20, per100, best: 8, beat, r: rr, rd: rdd } }; };
weeks['2027-W01'] = mk(7, 1100, 1330, 180, false, 28, 0); weeks['2027-W02'] = mk(10, 800, 1370, 140, true, 21, 20);
weeks['2027-W03'] = mk(12, 620, 1430, 110, false, 14, 40); weeks['2027-W04'] = mk(14, 560, 1460, 90, false, 7, 60);
const seed = `try{ localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{table:'clubwpt',seats:8,speed:'fast',coach:'after'}}));
  localStorage.setItem('pc-rating-v1', ${JSON.stringify(JSON.stringify({ v: 1, table: { r, rd, vol: 0.06, n: log.length }, balanced: null, log }))});
  localStorage.setItem('pc-checkup-v1', ${JSON.stringify(JSON.stringify({ v: 1, weeks }))}); }catch(e){}`;
const srv = await startServer('.'), br = await launch(); homeAll(br);
for (const look of ['classic', 'paper']) for (const [w, h] of [[430, 932], [390, 844]]) {
  const ctx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(seed); const pg = await ctx.newPage(); pg.setDefaultTimeout(20000); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(srv.origin + '/index.html'); await pg.waitForSelector('#modeCash');
  await pg.evaluate((v) => { document.querySelector(`.seg[data-key="look"] button[data-v="${v}"]`).click(); document.querySelectorAll('.sheet').forEach(s => s.classList.remove('on')); document.getElementById('sheetBg')?.classList.remove('on'); }, look);
  await pg.waitForSelector('#clubHome [data-rate-card]'); await pg.click('#clubHome [data-rate-card]');
  await pg.waitForSelector('[data-rating-history]');
  const tag = `${look} ${w}x${h}`;
  const H = await pg.evaluate(() => { const e = document.querySelector('[data-rating-history]'), s = e.querySelector('svg').getBoundingClientRect();
    return { days: +e.dataset.ratingHistory, weeks: +e.dataset.rhWeeks, dots: e.querySelectorAll('[data-rh-dot]').length, exam: e.querySelectorAll('.rh-exam').length, flag: [...e.querySelectorAll('.rh-flag')].map(t => t.textContent), sw: s.width, vw: innerWidth, scroll: document.documentElement.scrollWidth }; });
  ok(H.days >= 30 && H.weeks === 4 && H.dots === 4, `${tag}: chart has ${H.days} days, ${H.dots} check-up dots`);
  ok(H.exam === 2 && H.flag.join() === 'Exam 1,Exam 2', `${tag}: exam flags on weeks 2 and 4 (${H.flag.join()})`);
  ok(H.sw <= H.vw && H.scroll <= H.vw, `${tag}: no sideways scroll`);
  if (shots) { fs.mkdirSync(shots, { recursive: true }); await pg.screenshot({ path: `${shots}/history-${look}-${w}.png` }); }
  await pg.click('[data-rh-week="2027-W04"] summary');
  const M = await pg.evaluate(() => [...document.querySelectorAll('[data-rh-week="2027-W04"] .rh-miss li')].map(l => l.textContent));
  ok(M.length === 6 && /players/.test(M[0]) && /cost/.test(M[0]), `${tag}: week opens to its ${M.length} misses ("${M[0]}")`);
  { const c = await pg.evaluate(CONTRAST_FN, '[data-rating-history]'); ok(c.length === 0, `${tag}: contrast ${c.slice(0, 3).join('; ')}`); }
  if (shots) await pg.screenshot({ path: `${shots}/history-open-${look}-${w}.png` });
  ok(!errs.length, `${tag}: no page errors ${errs.join(' | ')}`);
  await ctx.close();
}
await br.close(); srv.close && srv.close();
console.log(bad ? `history-test FAILED ${bad}` : 'history-test OK'); process.exit(bad ? 1 : 0);
