// Read the table (VAL-READ-001/002). node tools/run7-read-test.js   (exit 0/1)  430x932, iOS insets.
// Question after N orbits (settings.readOrbits=0.25 here (2 hands); default 3), skip, answer stored, Progress = recount, 6-max never shows it, backup holds the store.
import { startServer, launch, sleep } from './score/v2/lib.js';
import fs from 'fs';
const srv = await startServer('.'); const br = await launch();
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
const SHOT = process.env.SHOTS || '/tmp/r7-read-shots'; fs.mkdirSync(SHOT, { recursive: true });
async function mk(settings) {
  const ctx = await br.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.route('**/css/style.css', async r => { const resp = await r.fetch(); let t = await resp.text(); t = t.replace(/env\(safe-area-inset-top[^)]*\)/g, '47px').replace(/env\(safe-area-inset-bottom[^)]*\)/g, '34px'); r.fulfill({ response: resp, body: t }); });
  const p = await ctx.newPage();
  await p.addInitScript(({ s }) => { if (!localStorage.getItem('poker-coach-v1')) localStorage.setItem('poker-coach-v1', JSON.stringify({ version: 2, settings: s })); let a = 12345; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, { s: settings });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(srv.origin + '/index.html'); await p.waitForSelector('#modeCash');
  return { p, errs };
}
// play (fold/check) until the sheet shows or maxHands hands are done
async function playUntil(p, sel, maxMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    if (await p.locator(sel).first().isVisible().catch(() => false)) return true;
    const b = p.locator('#actions button[data-a="call"], #actions button[data-a="fold"], #actions button[data-a="check"], #actions button[data-a="next"]');
    const vis = await b.evaluateAll(els => els.filter(e => e.offsetParent).map(e => e.dataset.a));
    if (vis.includes('check')) await p.click('#actions button[data-a="check"]').catch(() => {});
    else if (vis.includes('call')) await p.click('#actions button[data-a="call"]').catch(() => {});
    else if (vis.includes('fold')) await p.click('#actions button[data-a="fold"]').catch(() => {});
    else if (vis.includes('next')) await p.click('#actions button[data-a="next"]').catch(() => {});
    else await sleep(150);
  }
  return false;
}
const club = { table: 'clubwpt', seats: 8, readOrbits: 0.25, speed: 'fast', orbitReview: false };
try {
  // 1. question appears, skip path stores nothing
  let { p, errs } = await mk(club);
  await p.click('#modeCash');
  ok(!(await p.locator('[data-read-table]').first().isVisible().catch(() => false)), 'no question mid-hand (right after dealing)');
  ok(await playUntil(p, '[data-read-table]', 120000), 'question appears after the orbit');
  const txt = await p.locator('[data-read-table]').innerText();
  ok(/Which seat is the (Calling station|Regular|Casual|Big fish|Maniac|Nit)\?/.test(txt), 'question text: ' + txt.split('\n')[1]);
  ok(await p.locator('[data-read-seat]').count() === 7, '7 tappable opponent seats');
  // B-039: the floor is the blind-guess rate (answer seats / 7, rounded down to 5), no preset value, Lock in waits for a seat AND a slider touch
  ok(await p.locator('input[type=range][data-read-conf]').evaluate(e => +e.min >= 5 && +e.min < 50 && e.max === '100' && e.classList.contains('untouched')), 'confidence slider runs from the blind-guess rate to 100, untouched');
  await p.locator('[data-read-seat]').first().click();
  ok(await p.locator('[data-read-submit]').isDisabled(), 'Lock in stays off after a seat tap until the slider is touched');
  ok(await p.evaluate(() => { const a = document.querySelector('[data-read-submit]').getBoundingClientRect(), b = document.querySelector('[data-read-skip]').getBoundingClientRect(); return b.top - a.bottom >= 8; }), 'gap between Lock in and Skip');
  ok(await p.locator('[data-read-reveal]').count() === 0, 'no reveal before answering');
  await p.screenshot({ path: SHOT + '/question.png' });
  await p.click('[data-read-skip]'); await sleep(300);
  ok(await p.locator('[data-read-table]').count() === 0 && (await p.evaluate(() => localStorage.getItem('pc-reads-v1'))) == null, 'skip closes the sheet and stores nothing');
  // 2. answer
  ok(await playUntil(p, '[data-read-table]', 120000), 'second question appears');
  await p.locator('[data-read-seat]').nth(2).click();
  await p.evaluate(() => { const s = document.querySelector('[data-read-conf]'); s.value = 80; s.dispatchEvent(new Event('input', { bubbles: true })); });
  await p.click('[data-read-submit]'); await sleep(300);
  ok(await p.locator('[data-read-reveal] li').count() === 7, 'reveal shows all 7 seats');
  await p.screenshot({ path: SHOT + '/reveal.png' });
  const reads = JSON.parse(await p.evaluate(() => localStorage.getItem('pc-reads-v1')));
  ok(reads.length === 1 && reads[0].conf === 80 && typeof reads[0].hit === 'boolean' && Array.isArray(reads[0].truth) && reads[0].truth.length >= 1 && reads[0].archetype && reads[0].t && reads[0].seat != null && reads[0].hit === reads[0].truth.includes(reads[0].seat), 'stored entry ' + JSON.stringify(reads[0]));
  await p.click('[data-read-done]'); await sleep(300);
  // add two more reads directly through the UI for a recount with mixed hits
  for (const conf of [60, 100]) { await playUntil(p, '[data-read-table]', 120000); await p.locator('[data-read-seat]').first().click(); await p.evaluate(c => { const s = document.querySelector('[data-read-conf]'); s.value = c; s.dispatchEvent(new Event('input', { bubbles: true })); }, conf); await p.click('[data-read-submit]'); await sleep(200); await p.click('[data-read-done]'); await sleep(300); }
  const all = JSON.parse(await p.evaluate(() => localStorage.getItem('pc-reads-v1')));
  // 3. Progress recount
  await p.evaluate(() => document.getElementById('menuProgress')?.click());
  if (!(await p.locator('[data-progress-reads]').count())) { await p.evaluate(() => { document.getElementById('menuBtn')?.click(); }); }
  await sleep(300);
  let row = await p.locator('[data-progress-reads]').first().evaluate(e => ({ n: +e.dataset.n, hit: +e.dataset.hitRate, conf: +e.dataset.avgConf, brier: +e.dataset.brier, text: e.innerText })).catch(() => null);
  if (!row) { await p.evaluate(() => (document.querySelector('#gearBtn') || {}).click?.()); }
  ok(!!row, 'Progress row present'); 
  if (row) {
    const n = all.length, hit = all.filter(r => r.hit).length / n, conf = all.reduce((a, r) => a + r.conf, 0) / n / 100, br2 = all.reduce((a, r) => a + (r.conf / 100 - (r.hit ? 1 : 0)) ** 2, 0) / n;
    ok(row.n === n && Math.abs(row.hit - hit) < 0.001 && Math.abs(row.conf - conf) < 0.001 && Math.abs(row.brier - br2) < 0.001, `Progress = recount (n ${n}, hit ${hit.toFixed(3)}, conf ${conf.toFixed(3)}, brier ${br2.toFixed(3)}): ${row.text.slice(0, 140)}`);
    // B-072: every question names a type held by 1-2 seats; Progress prices the blind-guess base rate from the store
    const base = all.reduce((a, r) => a + r.base, 0) / n;
    const pr = await p.locator('[data-progress-reads]').first().evaluate(e => +e.dataset.baseRate);
    ok(all.every(r => r.truth.length >= 1 && r.truth.length <= 2 && Math.abs(r.base - r.truth.length / 7) < 0.001) && Math.abs(pr - base) < 0.001 && /blind tap would be right/.test(row.text), `base rate stored and shown (${base.toFixed(3)})`);
    await p.screenshot({ path: SHOT + '/progress.png' });
  }
  // 4. backup contains the store
  const bk = await p.evaluate(async () => { const B = await import('/js/backup.js'); return B.makeBackup(localStorage).stores['pc-reads-v1']; });
  ok(bk === JSON.stringify(all), 'Back up my play contains pc-reads-v1');
  ok(errs.length === 0, 'no page errors ' + errs.join('|').slice(0, 100));
  await p.context().close();
  // 5. 6-max never shows it
  ({ p, errs } = await mk({ table: '6max', seats: 6, readOrbits: 0.25, speed: 'fast', orbitReview: false }));
  await p.click('#modeCash');
  const seen = await playUntil(p, '[data-read-table]', 45000);
  ok(!seen && (await p.evaluate(() => localStorage.getItem('pc-reads-v1'))) == null, '6-max: no question after 45 s of hands, no store');
  ok(errs.length === 0, '6-max no page errors');
} catch (e) { console.log('FAIL', e.stack || e.message); fails++; }
await br.close(); srv.close();
console.log(fails ? 'FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
