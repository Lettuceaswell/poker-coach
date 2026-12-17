// UI tour: every screen at iPhone 17e size (390x844 CSS px, notch 47 px, home bar 34 px), saved to shots/<out>/NN-name.png.
// Chromium has no env(safe-area-inset-*), so css/style.css is served with the iPhone insets written in.
//   node tools/ui-tour.js [--out tour-before] [--root .] [--hands 30] [--dsf 2]
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript, settingsScript } from './score/v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const root = path.resolve(arg('--root', path.join(here, '..'))), out = path.join(here, '../shots', arg('--out', 'tour'));
const HANDS = +arg('--hands', 30), DSF = +arg('--dsf', 2);
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const SAT = 47, SAB = 34;

const srv = await startServer(root), browser = await launch(); homeAll(browser);
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: DSF, isMobile: true, hasTouch: true });
await ctx.addInitScript(seedScript(20261128));
await ctx.addInitScript(settingsScript({ speed: 'fast', seats: 6, coach: 'after' }));
await ctx.route('**/css/*.css', async (r) => {
  const res = await r.fetch(); let css = await res.text();
  css = css.replaceAll('env(safe-area-inset-top)', SAT + 'px').replaceAll('env(safe-area-inset-bottom)', SAB + 'px');
  r.fulfill({ response: res, body: css });
});
const p = await ctx.newPage(); p.setDefaultTimeout(5000);
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash');
let n = 0; const names = [];
const shot = async (name, full) => { await sleep(350); const f = `${String(++n).padStart(2, '0')}-${name}.png`; await p.screenshot({ path: path.join(out, f), fullPage: !!full }); names.push(f); };
const panelOn = () => p.evaluate(() => document.getElementById('panel').classList.contains('on'));
const closeAll = async () => { for (let i = 0; i < 4 && await panelOn(); i++) { await p.click('#panelClose').catch(() => {}); await sleep(300); } };
const tryClick = async (sel) => { const e = await p.$(sel); if (!e) return false; return e.click({ timeout: 2000 }).then(() => true, () => false); };
// long panels: one shot per viewport of scroll
const panelScroll = async (name) => {
  await shot(name);
  const h = await p.evaluate(() => { const b = document.getElementById('panelBody'); return { s: b.scrollHeight, c: b.clientHeight }; });
  for (let y = h.c, k = 2; y < h.s && k <= 4; y += h.c - 80, k++) { await p.evaluate((y) => { document.getElementById('panelBody').scrollTop = y; }, y); await shot(`${name}-${k}`); }
};

await shot('menu-fresh');
await p.click('#modeCash'); await sleep(600);
const got = {};
let hands = 0;
for (let k = 0; k < 4000 && hands < HANDS; k++) {
  if (await panelOn()) {
    const t = await p.$eval('#panelTitle', e => e.textContent).catch(() => '');
    if (/orbit/i.test(t) && !got.orbit) { got.orbit = 1; await panelScroll('orbit-review'); }
    await closeAll(); continue;
  }
  const a = await p.evaluate(() => document.querySelector('#actions button[data-a]')?.dataset.a || null);
  if (!a) { await sleep(80); continue; }
  if (a === 'next' || a === 'replay') {
    if (!got.result) { got.result = 1; await shot('table-result'); }
    if (!got.replay && await tryClick('#actions [data-a="replay"]')) { got.replay = 1; await sleep(400); await panelScroll('replay'); await closeAll(); }
    hands++; await tryClick('#actions [data-a="next"]'); continue;
  }
  const st = await p.evaluate(() => window.__poker.game().street);
  if (st === 'preflop' && !got.pre) { got.pre = 1; await shot('table-preflop');
    if (await tryClick('#actions [data-a="more"]')) { await sleep(500); await shot('raise-sheet'); await p.evaluate(() => document.getElementById('sheetBg').click()); await sleep(400); }
    await p.evaluate(() => { window.__poker.settings.coach = 'always'; window.__poker.render(); }); await sleep(800); await shot('table-coach-always');
    if (await tryClick('.why-btn')) { await sleep(700); if (await panelOn()) { got.why = 1; await panelScroll('why-coach'); } await closeAll(); }
    await p.evaluate(() => { window.__poker.settings.coach = 'after'; window.__poker.render(); });
  }
  if (st !== 'preflop' && !got.post) { got.post = 1; await sleep(500); await shot(`table-${st}`); }
  if (!got.peek) { const s = await p.$('.seat:not(.folded)'); if (s && await s.click({ timeout: 1500 }).then(() => true, () => false)) { await sleep(400); if (await panelOn()) { got.peek = 1; await panelScroll('opp-peek'); } await closeAll(); } }
  if (!got.why && await p.$('.why-btn')) { if (await tryClick('.why-btn')) { await sleep(600); if (await panelOn()) { got.why = 1; await panelScroll('why-coach'); } await closeAll(); } }
  // check/call mostly, fold junk sometimes, so hands reach showdown
  const pick = await p.evaluate(() => { const as = [...document.querySelectorAll('#actions button[data-a]')].map(b => b.dataset.a); return as.includes('check') ? 'check' : Math.random() < .55 && as.includes('call') ? 'call' : as.includes('fold') ? 'fold' : as[0]; });
  await tryClick(`#actions [data-a="${pick}"]`); await sleep(60);
}
// table analysis button (in hand)
if (await tryClick('#analysisBtn')) { await sleep(500); await shot('analysis-table'); await closeAll(); }

await p.click('#backBtn'); await sleep(500); await shot('menu');
const menuPanel = async (sel, name) => { if (await tryClick(sel)) { await sleep(700); if (await panelOn()) await panelScroll(name); await closeAll(); } };
await menuPanel('#menuLibrary', 'library');
await menuPanel('#menuLab', 'lab');
await menuPanel('#menuReview', 'review');
await menuPanel('#menuReport', 'report');
await menuPanel('#menuExport', 'export');
await menuPanel('#menuHands', 'hands');
await menuPanel('#menuLeaks', 'leaks');
await menuPanel('#menuProgress', 'progress');
if (await tryClick('#menuAnalysis')) {
  await sleep(600);
  const tabs = await p.$$eval('#panel [data-tab]', bs => bs.map(b => b.dataset.tab));
  for (const t of tabs) { await p.click(`#panel [data-tab="${t}"]`); await sleep(500); await panelScroll('analysis-' + t); await p.evaluate(() => { document.getElementById('panelBody').scrollTop = 0; }); }
  await closeAll();
}
if (await tryClick('#menuSettings')) { await sleep(500); await shot('settings'); await p.evaluate(() => document.getElementById('sheetBg').click()); await sleep(400); }
if (await tryClick('#modeDrills')) {
  await sleep(1200); await shot('drill');
  if (await tryClick('.drill-acts button')) { await sleep(600); await panelScroll('drill-answer'); }
  await closeAll();
}
if (await tryClick('#modeQuiz')) { await sleep(1000); await shot('quiz'); const b = await p.$('#panelBody button'); if (b) { await b.click().catch(() => {}); await sleep(500); await shot('quiz-answer'); } await closeAll(); }
console.log(JSON.stringify({ out, shots: names.length, hands, got: Object.keys(got), errors: errs }, null, 1));
await browser.close(); srv.close();
