// Run 6 w-drill-layout (VAL-PT-005/006): every drill answer button fully inside the viewport minus insets (Hint closed + open),
// pre-answer coaching <= 1 line, method behind Hint and in the reveal (fading by level). Usage: node tools/run6-drill-layout-test.js [--items 30] [--root .]
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import fs from 'fs'; import path from 'path';
import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript, settingsScript } from './score/v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
import { fadeLevel, revealMethodHTML, hintBoxHTML, preflopParts, postflopParts } from '../js/drill-coach.js';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ITEMS = +arg('--items', 30), root = path.resolve(arg('--root', path.join(here, '..')));
const out = path.join(root, 'shots/run6-drill'); fs.mkdirSync(out, { recursive: true });
let fails = 0; const bad = (m) => { fails++; console.log('FAIL', m); };
const SIZES = [
  { n: '430x932-47', w: 430, h: 932, dsf: 3, t: 47, b: 34 }, { n: '430x932-59', w: 430, h: 932, dsf: 3, t: 59, b: 34 },
  { n: '430x800', w: 430, h: 800, dsf: 3, t: 47, b: 34 }, { n: '390x844', w: 390, h: 844, dsf: 1, t: 47, b: 34 },
  { n: '360x740', w: 360, h: 740, dsf: 1, t: 47, b: 34 }, { n: '1366x768', w: 1366, h: 768, dsf: 1, t: 0, b: 0, desk: true }];
// fade logic (pure): reveal contents at full / mid / min
{
  const pre = preflopParts({ pot: 1.5, toCall: 0, raiseTo: 2.5, pos: 'BTN', type: 'first', hand: 'AKs' });
  const cnt = (l) => { const h = revealMethodHTML(pre, l); return { steps: (h.match(/<div class="cb-m"[^>]*>([\s\S]*?)<\/div>/)[1].match(/<p[ >]/g) || []).length, ex: /data-coach="example"/.test(h) }; };
  const f = cnt('full'), m = cnt('mid'), n = cnt('min');
  if (!(f.steps === 3 && f.ex && m.steps === 1 && m.ex && n.steps === 1 && !n.ex)) bad('reveal fade full/mid/min ' + JSON.stringify({ f, m, n }));
  const H = (n, acc) => ({ history: { drills: { n } }, drillAccuracy: () => acc });
  if (fadeLevel(H(0, null)) !== 'full' || fadeLevel(H(10, .7)) !== 'full' || fadeLevel(H(20, .8)) !== 'mid' || fadeLevel(H(40, .9)) !== 'min') bad('fadeLevel thresholds');
}
const srv = await startServer(root), browser = await launch(); homeAll(browser);
const summary = [];
for (const S of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: S.w, height: S.h }, deviceScaleFactor: S.dsf, isMobile: !S.desk, hasTouch: !S.desk });
  await ctx.addInitScript(seedScript(20261130)); await ctx.addInitScript(settingsScript({ speed: 'fast', seats: 6, table: '6max', coach: 'after' }));
  await ctx.route('**/css/*.css', async (r) => { const res = await r.fetch(); let css = await res.text();
    css = css.replaceAll('env(safe-area-inset-top)', S.t + 'px').replaceAll('env(safe-area-inset-bottom)', S.b + 'px'); r.fulfill({ response: res, body: css }); });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeDrills'); await p.click('#modeDrills'); await p.waitForSelector('.drill-acts .btn');
  let pre = 0, post = 0, maxBtns = 0, shotPre = false, shotPost = false, hintShot = false;
  for (let i = 0; i < ITEMS; i++) {
    await p.waitForSelector(".drill-acts .btn:not([disabled])"); await sleep(i === 0 ? 700 : 60);
    const kind = await p.evaluate(() => document.querySelector('.drill').dataset.judgment);
    kind === 'drill-postflop' ? post++ : pre++;
    const measure = (tag) => p.evaluate(({ t, b, tag }) => {
      const vw = innerWidth, vh = innerHeight; const btns = [...document.querySelectorAll('.drill-acts .btn')];
      const head = document.querySelector('.panel-head').getBoundingClientRect();
      const probs = btns.map((x, k) => { const r = x.getBoundingClientRect(); const o = [];
        if (r.left < -0.5 || r.right > vw + .5) o.push('x'); if (r.top < head.bottom - 0.5) o.push('under-head'); if (r.bottom > vh - b + 0.5) o.push('under-inset'); if (r.height < 30) o.push('short');
        if (x.scrollWidth > x.clientWidth + 1) o.push('label-cut-x'); if (x.scrollHeight > x.clientHeight + 1) o.push('label-cut-y');
        return o.length ? `${tag}#${k}:${o.join(',')}` : null; }).filter(Boolean);
      return { n: btns.length, probs };
    }, { t: S.t, b: S.b, tag });
    let m = await measure('closed'); maxBtns = Math.max(maxBtns, m.n); if (m.probs.length) bad(`${S.n} item${i} ${kind} ${m.probs.join(' ')}`);
    const lines = await p.evaluate(() => { const els = [...document.querySelectorAll('.drill-leak, .drill-why, [data-coach]')].filter(e => e.offsetParent && !e.closest('.drill-out') && !e.closest('[hidden]') && e.dataset.coach !== 'hint-toggle');
      return els.map(e => ({ c: e.className || e.dataset.coach, lines: Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight || 20)) })); });
    // first-time player (no hands, <10 drills answered): the full scaffold shows before answering (decision 2026-12-01)
    const novice = await p.evaluate(() => !!document.querySelector('.drill .coach-box:not(.hint-box)'));
    if (novice !== (i < 10)) bad(`${S.n} item${i} first-timer scaffold ${novice} expected ${i < 10}`);
    if (novice) {
      const have = await p.evaluate(() => ['definition', 'inputs', 'method'].every(k => { const e = document.querySelector(`.drill [data-coach="${k}"]`); return e && e.offsetParent && !e.closest('[hidden]'); }));
      if (!have) bad(`${S.n} item${i} first-timer scaffold missing definition/inputs/method`);
    }
    const tot = lines.reduce((a, x) => a + x.lines, 0); if (!novice && tot > 1) bad(`${S.n} item${i} pre-answer coaching lines ${tot} ${JSON.stringify(lines)}`);
    if (await p.$('.drill-board, .drill-cards') && kind !== 'drill-postflop' && !shotPre) { shotPre = true; await p.screenshot({ path: path.join(out, `pre-${S.n}.png`) }); }
    if (kind === 'drill-postflop' && !shotPost) { shotPost = true; await p.screenshot({ path: path.join(out, `post-${S.n}.png`) }); }
    await p.click('[data-coach="hint-toggle"]'); await sleep(80);
    m = await measure('open'); if (m.probs.length) bad(`${S.n} item${i} ${kind} ${m.probs.join(' ')}`);
    if (!novice && !await p.evaluate(() => !document.querySelector('.hint-box [data-coach="method"]').closest('[hidden]'))) bad(`${S.n} item${i} method not shown in Hint`);
    if (!hintShot) { hintShot = true; await p.screenshot({ path: path.join(out, `hint-${S.n}.png`) }); }
    await p.click('[data-coach="hint-toggle"]');
    await p.click('.drill-acts .btn:nth-child(1)'); await p.waitForSelector('.drill-next'); await sleep(60);
    if (!await p.evaluate(() => !!document.querySelector('.drill-out [data-coach="method"]'))) bad(`${S.n} item${i} reveal lacks method`);
    await p.click('.drill-next'); await sleep(120);
  }
  if (errs.length) bad(`${S.n} pageerrors ${errs[0]}`);
  summary.push(`${S.n}: ${pre} preflop, ${post} postflop, max ${maxBtns} buttons`); await ctx.close();
}
await browser.close(); srv.close?.();
console.log(summary.join('\n')); console.log(fails ? `FAILED ${fails}` : 'OK'); process.exit(fails ? 1 : 0);
