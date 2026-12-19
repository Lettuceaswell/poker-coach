// 2026-12-19 Levi (iPhone 17e, home-screen app): on Chase Carl -> Today drills the Fold / Call row sat under the screen edge;
// pulling up showed it, letting go snapped it back with only a sliver showing. Cause: html.ios-pwa stretches .panel 80px below
// the screen, and the I-422 tray layout pins the answer row to the bottom of that stretched box. Chromium never gets the
// ios-pwa class, so earlier browser checks passed. This test forces ios-pwa + the iPhone insets and checks, on several
// drill items, that after scrolling to the end every answer button is fully above the home bar and the topmost element at its
// centre is the button itself (tappable).
//   node tools/tray-reach-test.mjs [--shots dir] [--items 6]
import fs from 'fs'; import path from 'path';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const shots = arg('--shots', null); if (shots) fs.mkdirSync(shots, { recursive: true });
const ITEMS = +arg('--items', 6), SAT = 47, SAB = 34;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const store = JSON.parse(fs.readFileSync(path.join(root, 'tools/score/v13-face/returning-store.json'), 'utf8'));
{ const k = 'poker-coach-v1', d = JSON.parse(store[k] || '{}'); d.settings = { ...(d.settings || {}), table: 'clubwpt', seats: 8, coach: 'after', speed: 'fast', orbitReview: false, calibration: false, autoFold: false, sound: false }; store[k] = JSON.stringify(d); }
const srv = await startServer(root), br = await launch();
for (const pwa of [true, false]) {
  const tag = pwa ? 'home-screen app' : 'browser tab';
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.addInitScript(seedScript(20261219));
  await ctx.addInitScript((st) => { if (sessionStorage.getItem('ct')) return; localStorage.clear(); for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); sessionStorage.setItem('ct', '1'); }, store);
  await ctx.route('**/css/*.css', async (r) => {
    const res = await r.fetch(); let css = await res.text();
    css = css.replaceAll('env(safe-area-inset-top)', SAT + 'px').replaceAll('env(safe-area-inset-bottom)', SAB + 'px');
    r.fulfill({ response: res, body: css });
  });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash');
  if (pwa) await p.evaluate(() => document.documentElement.classList.add('ios-pwa')); /* as js/app.js does on an iPhone home-screen app */
  await sleep(1200);
  await p.click('#roadStep'); await sleep(1200);
  let checked = 0;
  for (let k = 0; k < ITEMS * 3 && checked < ITEMS; k++) {
    const live = await p.$('.drill-acts:not([data-done]) button:not([disabled])');
    if (!live) { const nx = await p.$('.drill-next, [data-club-next], .rung-screen .btn.primary'); if (!nx) break; await nx.click().catch(() => {}); await sleep(900); continue; }
    await p.evaluate(() => { const b = document.getElementById('panelBody'); b.scrollTop = b.scrollHeight; }); await sleep(300);
    const r = await p.evaluate((SAB) => {
      const bs = [...document.querySelectorAll('.drill-acts:not([data-done]) button')];
      return bs.map(b => { const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, hit = document.elementFromPoint(x, Math.min(y, innerHeight - 1));
        return { t: b.innerText.replace(/\s+/g, ' ').trim(), bottom: Math.round(q.bottom), limit: innerHeight - SAB, tap: !!hit && (hit === b || b.contains(hit)) }; });
    }, SAB);
    const bad = r.filter(b => b.bottom > b.limit || !b.tap);
    ok(!bad.length, `${tag}, item ${checked + 1}: ${r.length} answers reachable${bad.length ? ' — off screen: ' + bad.map(b => `"${b.t}" bottom ${b.bottom} > ${b.limit}${b.tap ? '' : ' (not tappable)'}`).join(', ') : ''}`);
    if (shots) await p.screenshot({ path: `${shots}/${pwa ? 'pwa' : 'tab'}-${checked + 1}.png` });
    checked++;
    await p.click('.drill-acts:not([data-done]) button:not([disabled])'); await sleep(900);
    const nx = await p.$('.drill-next'); if (nx) { await nx.click().catch(() => {}); await sleep(900); }
  }
  ok(checked >= Math.min(3, ITEMS), `${tag}: checked ${checked} drill items`);
  ok(!errs.length, `${tag}: no page errors${errs.length ? ': ' + errs[0] : ''}`);
  await ctx.close();
}
await br.close(); srv.close?.();
console.log(fails ? `${fails} FAIL` : 'all ok'); process.exit(fails ? 1 : 0);
