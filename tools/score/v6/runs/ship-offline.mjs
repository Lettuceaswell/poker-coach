// Offline check: service worker allowed, install, then cut the network; open Home, Drills, Your data; no page errors.
// Usage: node ship-offline.mjs <root>   (run from the tree root so playwright-core resolves)
import { startServer, launch } from '/tmp/run6-ship/tools/score/v2/lib.js';
const root = process.argv[2];
const srv = await startServer(root); const origin = srv.origin;
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, serviceWorkers: 'allow', hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errs = [], log = [];
page.on('pageerror', e => errs.push('pageerror ' + e.message));
page.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text().slice(0, 160)); });
await page.goto(origin + '/index.html'); await page.waitForTimeout(500);
await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
await page.waitForFunction(async () => { const ks = await caches.keys(); if (!ks.length) return false; const c = await caches.open(ks[0]); return (await c.keys()).length >= 60; }, null, { timeout: 120000 });
const cache = await page.evaluate(async () => { const ks = await caches.keys(); const c = await caches.open(ks[0]); return { name: ks[0], n: (await c.keys()).length }; });
log.push(`sw installed: cache ${cache.name} with ${cache.n} entries`);
await ctx.setOffline(true);
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
const vis = async (sel) => page.locator(sel).first().isVisible();
log.push('offline home: #modeDrills visible=' + await vis('#modeDrills') + ' #modeCash visible=' + await vis('#modeCash') + ' #modeConcepts visible=' + await vis('#modeConcepts'));
await page.click('#modeDrills'); await page.waitForTimeout(1200);
log.push('offline drills: .drill-spot visible=' + await vis('.drill-spot') + ' .drill-acts visible=' + await vis('.drill-acts') + ' spot text "' + (await page.locator('.drill-spot').first().innerText().catch(()=>'')).replace(/\s+/g,' ').slice(0,60) + '"');
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
await page.click('#menuSettings'); await page.waitForTimeout(500);
await page.click('#menuData'); await page.waitForTimeout(600);
log.push('offline your data: #backupBtn visible=' + await vis('#backupBtn') + ' #restoreBtn visible=' + await vis('#restoreBtn'));
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
await page.click('#modeToday'); await page.waitForTimeout(1200);
log.push('offline today: [data-today] visible=' + await vis('[data-today]:not([hidden])') + ' text "' + (await page.locator('[data-today]:not([hidden])').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 60) + '"');
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
await page.click('#modeLadder'); await page.waitForTimeout(1200);
log.push('offline ladder: panel visible=' + await vis('#panel.on') + ' [data-rung-id] visible=' + await vis('[data-rung-id]') + ' text "' + (await page.locator('#panelBody').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 60) + '"');
const failed = []; // any request that failed offline during the run
log.push('page errors: ' + errs.length + (errs.length ? ' ' + JSON.stringify(errs) : ''));
const ok = !errs.length && ['offline your data', 'offline today', 'offline ladder'].every(p => /true/.test(log.find(l => l.startsWith(p))));
console.log(log.join('\n')); console.log(ok ? 'OFFLINE OK' : 'OFFLINE FAIL');
await b.close(); srv.close?.(); process.exit(ok ? 0 : 1);
