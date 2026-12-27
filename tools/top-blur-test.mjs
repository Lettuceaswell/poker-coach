// 2026-12-25 Levi (iPhone home-screen app): the top of Home was blurred. iOS 26 blurs whatever the app draws near the top edge, down to
// about 36 px below the clock area (83 px on his phone, measured from his screenshot), and Chromium never shows it. So this test checks the
// cause instead: on every screen, at rest and scrolled, no text, picture or button is visible inside the band.
//   node tools/top-blur-test.mjs [--shots dir] [--root .]
import fs from 'fs'; import path from 'path';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const here = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), root = path.resolve(arg('--root', here));
const shots = arg('--shots', null); if (shots) fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const REACH = 36, SIZES = [[390, 844, 47], [402, 874, 62], [375, 667, 20]];
// the rule itself: one safe-top value; nobody pads by the raw inset again
{ const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  ok((css.match(/safe-area-inset-top/g) || []).length === 1, 'css: the raw top inset is read once (--inset-top); every layer uses --top');
  const js = fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js') && fs.readFileSync(path.join(root, 'js', f), 'utf8').includes('safe-area-inset-top'));
  ok(!js.length, 'js: no layer pads by the raw top inset ' + js.join(', ')); }
const store = JSON.parse(fs.readFileSync(path.join(here, 'tools/score/v13-face/returning-store.json'), 'utf8'));
{ const k = 'poker-coach-v1', d = JSON.parse(store[k] || '{}'); d.settings = { ...(d.settings || {}), table: 'clubwpt', seats: 8, coach: 'after', speed: 'fast', orbitReview: false, calibration: false, autoFold: false, sound: false }; store[k] = JSON.stringify(d); }
const inBand = (band) => {
  const out = [], seen = (el, r) => {
    const b = Math.min(r.bottom, band); if (r.width < 2 || r.height < 2 || r.top >= band - 1 || b <= 1) return false;
    for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.visibility === 'hidden' || +s.opacity < .05) return false; }
    const y = Math.max(1, (Math.max(r.top, 0) + b) / 2); // sampled where it shows: a solid cap or another layer on top hides it
    const was = el.style.getPropertyValue('pointer-events'), pri = el.style.getPropertyPriority('pointer-events'); el.style.setProperty('pointer-events', 'auto', 'important'); // a label that ignores taps still shows
    const hit = [.2, .5, .8].some(f => { const h = document.elementFromPoint(r.left + r.width * f, y); return !!h && (h === el || el.contains(h)); });
    el.style.setProperty('pointer-events', was, pri); return hit;
  };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const t = w.currentNode; if (!t.textContent.trim() || /SCRIPT|STYLE/.test(t.parentElement.tagName)) continue; const g = document.createRange(); g.selectNodeContents(t); if ([...g.getClientRects()].some(r => seen(t.parentElement, r))) out.push('"' + t.textContent.trim().slice(0, 24) + '"'); }
  for (const e of document.querySelectorAll('img, svg, button, input, canvas, .card')) { const r = e.getBoundingClientRect(); if (seen(e, r)) out.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + (e.getAttribute('class') || '')) + ' top ' + Math.round(r.top)); }
  return [...new Set(out)];
};
const srv = await startServer(root), br = await launch();
await Promise.all(SIZES.map(async ([W, H, SAT]) => { // side by side: three pages, one browser
  const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: shots ? 2 : 1, isMobile: true, hasTouch: true });
  await ctx.addInitScript(seedScript(20261225));
  await ctx.addInitScript((st) => { Object.defineProperty(navigator, 'standalone', { value: true }); Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' });
    if (sessionStorage.getItem('tb')) return; localStorage.clear(); for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); sessionStorage.setItem('tb', '1'); }, store);
  await ctx.route('**/css/*.css', async (r) => { const q = await r.fetch(); r.fulfill({ response: q, body: (await q.text()).replace(/env\(safe-area-inset-top[^)]*\)/g, SAT + 'px').replaceAll('env(safe-area-inset-bottom)', (SAT > 20 ? 34 : 0) + 'px') }); });
  const p = await ctx.newPage(); p.setDefaultTimeout(30000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const band = SAT + (H < 700 ? 10 : Math.min(SAT, REACH)); // the SE's reach is not measured; its table only has 13 px to give
  const home = async () => { await p.goto(srv.origin + '/'); await p.waitForFunction(() => window.__poker && window.__poker.go); await sleep(1300); };
  const look = async (name) => {
    for (const at of ['rest', 'scrolled']) {
      if (at === 'scrolled' && !await p.evaluate(() => { let n = 0; for (const e of document.querySelectorAll('#menu, #panelBody, .sheet.on, .gl-sheet.on')) if (e.scrollHeight > e.clientHeight + 20 && e.clientHeight) { e.scrollTop = 70; n += e.scrollTop > 0; } return n; })) break;
      await sleep(200); const bad = await p.evaluate(inBand, band);
      ok(!bad.length, `${W}x${H} ${name} (${at}): clear above ${band} px${bad.length ? ': ' + bad.slice(0, 5).join(', ') : ''}`);
      if (shots) await p.screenshot({ path: `${shots}/${W}-${name}-${at}.png` });
    }
  };
  const step = async (name, f) => { try { await f(); await look(name); } catch (e) { ok(false, `${W}x${H} ${name}: could not open (${e.message.split('\n')[0]})`); } };
  await home(); ok(await p.evaluate(() => document.documentElement.classList.contains('ios-pwa')), `${W}x${H}: the app knows it is an iPhone home-screen app`);
  await step('home', async () => {});
  ok(await p.evaluate((sab) => { const m = document.getElementById('menu'), y = () => document.getElementById('menuAllBtn').getBoundingClientRect().bottom; if (innerHeight < 700) m.scrollTop = 9999; const r = y() <= innerHeight - sab; m.scrollTop = 0; return r; }, SAT > 20 ? 34 : 0), `${W}x${H}: Home's last row is above the home bar${H < 700 ? ' after a scroll' : ''}`);
  await step('more', async () => { await p.click('#menuAllBtn'); await sleep(500); });
  for (const id of ['menuLeaks', 'menuHands', 'menuLook', 'menuSettings']) { await home(); await step(id, async () => { await p.click('#menuAllBtn'); await sleep(450); await p.click('#' + id); await sleep(1500); }); }
  await home(); await step('practice', async () => { await p.click('#roadStep'); await sleep(1500); });
  await step('practice-answered', async () => { await p.click('.drill-acts:not([data-done]) button:not([disabled])'); await sleep(1200); });
  await home(); await step('table', async () => { await p.click('#modeCash'); await sleep(2500); });
  ok(await p.evaluate(() => document.getElementById('heroBox').getBoundingClientRect().bottom <= innerHeight), `${W}x${H}: the table still fits, his cards are whole`);
  await step('table-settings', async () => { await p.click('#gearBtn'); await sleep(600); });
  ok(!errs.length, `${W}x${H}: no page errors ${errs[0] || ''}`); await ctx.close();
}));
await br.close(); srv.close?.();
console.log(fails ? `${fails} FAIL` : 'all ok'); process.exit(fails ? 1 : 0);
