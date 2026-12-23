// Keyboard layer test (desktop context: fine pointer, no touch). node tools/keys-test.js [--shots dir]
// Checks: badges on, home keys, table keys (call/check, size chip, raise, next hand, fold), size sheet keys,
// '?' opens the Keyboard screen, rebinding moves a key, drills answer by number and advance by Space, Esc backs out.
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript, settingsScript } from './score/v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const shots = arg('--shots', path.join(here, '../shots/keys')); fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
const srv = await startServer(path.join(here, '..')), b = await launch(); homeAll(b);
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(seedScript(42)); await ctx.addInitScript(settingsScript({ speed: 'fast', table: '6max', seats: 6, coach: 'after', orbitReview: false, calibration: false }));
const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash');
const on = (sel) => p.evaluate((s) => !!document.querySelector(s), sel);
const heroTurn = () => p.waitForFunction(() => document.querySelector('#actions [data-a="raise"], #actions [data-a="call"], #actions [data-a="check"]'), null, { timeout: 30000 });
const handOver = () => p.waitForFunction(() => document.querySelector('#actions [data-a="next"]'), null, { timeout: 30000 });
const decisions = () => p.evaluate(() => (window.__poker.game().history || []).filter(h => window.__poker.game().players[h.seat]?.isHero).length);

ok(await p.evaluate(() => document.body.classList.contains('kbd')), 'desktop pointer: key badges on (body.kbd)');
await p.screenshot({ path: path.join(shots, 'home.png') });
await p.keyboard.press('p'); await sleep(400);
ok(!(await on('#menu.on')), 'home: P starts play');
await heroTurn(); await sleep(300); await p.screenshot({ path: path.join(shots, 'table.png') });
ok(await p.evaluate(() => getComputedStyle(document.querySelector('#actions [data-a="raise"], #actions [data-a="call"], #actions [data-a="check"]'), '::after').content.length > 2), 'table: buttons show their key');
// size chip 1 then raise
const chip1 = await p.evaluate(() => document.querySelector('#quick button')?.dataset.to || null);
if (chip1) {
  await p.keyboard.press('1'); await sleep(150);
  ok(await p.evaluate((t) => document.querySelector('#actions [data-a="raise"]')?.dataset.to === t, chip1), 'table: 1 selects the first size chip');
  // sheet: S opens, ArrowUp grows, Escape closes
  await p.keyboard.press('s'); await sleep(350); ok(await on('#raiseSheet.on'), 'table: S opens the size sheet');
  const v0 = await p.$eval('#raiseInput', e => e.value); await p.keyboard.press('ArrowUp'); await sleep(100);
  ok((await p.$eval('#raiseInput', e => e.value)) !== v0, 'sheet: ArrowUp changes the size');
  await p.keyboard.press('Escape'); await sleep(350); ok(!(await on('#raiseSheet.on')), 'sheet: Esc closes it');
  const n0 = await decisions(); await p.keyboard.press('r'); await sleep(400);
  ok((await decisions()) > n0, 'table: R raises with the selected size');
}
// play the hand out: Space checks, C calls; then Space deals the next hand
let checked = false;
for (let i = 0; i < 40 && !(await on('#actions [data-a="next"]')); i++) { if (await on('#actions [data-a="check"]')) { await p.keyboard.press('Space'); checked = true; } else if (await on('#actions [data-a="call"]')) await p.keyboard.press('c'); await sleep(250); }
await handOver(); if (checked) ok(true, 'table: Space checks (hand reached the end through checks)'); const h0 = await p.evaluate(() => window.__poker.game().handNo);
await p.keyboard.press('Space'); await sleep(600);
ok((await p.evaluate(() => window.__poker.game().handNo)) !== h0, 'table: Space deals the next hand');
// '?' opens the Keyboard screen; rebind Fold to X
await p.keyboard.press('?'); await sleep(500);
ok((await p.$eval('#panelTitle', e => e.textContent)) === 'Keyboard', '?: opens the Keyboard screen');
await p.screenshot({ path: path.join(shots, 'keyboard.png') });
await p.click('.kb-row[data-id="fold"] .kb-add'); await sleep(100); await p.keyboard.press('x'); await sleep(300);
ok(await p.evaluate(() => [...document.querySelectorAll('.kb-row[data-id="fold"] .kb-key')].map(e => e.textContent).includes('X')), 'rebind: X added to Fold');
await p.click('.kb-row[data-id="fold"] .kb-key[data-un="F"]'); await sleep(300);
ok(!(await p.evaluate(() => [...document.querySelectorAll('.kb-row[data-id="fold"] .kb-key')].map(e => e.textContent).includes('F'))), 'rebind: F removed from Fold');
// conflict: give C (check/call) to Fold, it must leave check/call
await p.click('.kb-row[data-id="fold"] .kb-add'); await sleep(100); await p.keyboard.press('c'); await sleep(300);
ok(!(await p.evaluate(() => [...document.querySelectorAll('.kb-row[data-id="call"] .kb-key')].map(e => e.textContent).includes('C'))), 'rebind: a taken key moves (C left Call)');
ok(await p.evaluate(() => [...document.querySelectorAll('.kb-row[data-id="check"] .kb-key')].map(e => e.textContent).includes('Space') && [...document.querySelectorAll('.kb-row[data-id="next"] .kb-key')].map(e => e.textContent).includes('Space')), 'Space is both Check (table) and Next hand (hand over), no conflict');
await p.click('#kbReset'); await sleep(300);
ok(await p.evaluate(() => [...document.querySelectorAll('.kb-row[data-id="fold"] .kb-key')].map(e => e.textContent).join() === 'F'), 'reset: Fold back to F');
await p.keyboard.press('Escape'); await sleep(400); ok(!(await on('#panel.on')), 'panel: Esc closes');
// fold with F on the next decision
await heroTurn(); const fh = await p.evaluate(() => window.__poker.game().handNo);
await p.keyboard.press('f'); await sleep(700);
// after a fold the rest of the hand resolves at once and the next hand is dealt
ok(await p.evaluate((fh) => { const g = window.__poker.game(); return g.handNo !== fh || g.players.find(x => x.isHero).folded; }, fh), 'table: F folds');
// fast fold: F before your turn ends the hand for you at once, never a check/fold
let ff = null;
for (let t = 0; t < 30 && ff === null; t++) {
  await p.waitForFunction(() => document.querySelector('#actions [data-pre], #actions [data-a]'), null, { timeout: 30000 });
  if (await on('#actions [data-a="next"]')) { await p.keyboard.press('Space'); await sleep(300); continue; }
  if (!(await on('#actions [data-pre]'))) { await p.keyboard.press(await on('#actions [data-a="check"]') ? 'Space' : 'c'); await sleep(200); continue; }
  const before = await p.evaluate(() => ({ n: window.__poker.game().handNo, t: performance.now() }));
  await p.keyboard.press('f');
  await p.waitForFunction((n) => window.__poker.game().handNo !== n, before.n, { timeout: 8000 }).catch(() => {});
  const after = await p.evaluate(() => ({ n: window.__poker.game().handNo, t: performance.now() }));
  const folds = await p.evaluate((n) => { const h = (JSON.parse(localStorage.getItem('poker-coach-history-v1') || '{}').hands || []).find(x => x.no === n); return h ? (h.decisions || []).map(d => d.chosen) : null; }, before.n);
  ff = { ms: Math.round(after.t - before.t), next: after.n !== before.n, folds };
}
ok(ff && ff.next && ff.ms < 2500, `fast fold: F before your turn ends the hand and deals the next (${ff && ff.ms} ms)`);
ok(ff && (!ff.folds || ff.folds.at(-1) === 'f'), `fast fold: logged as a fold, not a check (${ff && JSON.stringify(ff.folds)})`);
// seat box: tap switches the coach always <-> after I act; T does the same; turning it on mid-decision marks the decision assisted
await p.waitForFunction(() => document.querySelector('#actions [data-a="raise"], #actions [data-a="call"], #actions [data-a="check"]'), null, { timeout: 30000 });
const c0 = await p.evaluate(() => window.__poker.settings.coach);
await p.click('#heroBox'); await sleep(200);
const c1 = await p.evaluate(() => ({ c: window.__poker.settings.coach, lbl: document.querySelector('#coachTog .ct-lbl').textContent, on: document.getElementById('coachTog').classList.contains('on'), as: window.__poker.assisted() }));
ok(c0 === 'after' && c1.c === 'always' && c1.on && c1.lbl === 'Coach on', `seat box: tap turns the coach on (${c0} -> ${c1.c}, "${c1.lbl}")`);
ok(c1.as === true, 'seat box: turning the coach on during your decision marks it assisted');
await p.keyboard.press('t'); await sleep(200);
ok(await p.evaluate(() => window.__poker.settings.coach === 'after' && document.querySelector('#coachTog .ct-lbl').textContent === 'After I act'), 'T switches it back to after I act');
// toggles: the key that opens a screen closes it
await p.waitForFunction(() => document.querySelector('#actions [data-a], #actions [data-pre]'), null, { timeout: 30000 });
await p.keyboard.press('a'); await sleep(500); const anOpen = await on('#panel.on') && (await p.$eval('#panelTitle', e => e.textContent)) === 'Analysis';
await p.keyboard.press('a'); await sleep(500);
ok(anOpen && !(await on('#panel.on')), 'toggle: A opens and closes Analysis');
await p.keyboard.press('?'); await sleep(500); const kbOpen = await on('#panel.on');
await p.keyboard.press('?'); await sleep(500);
ok(kbOpen && !(await on('#panel.on')), 'toggle: ? opens and closes the Keyboard screen');
await p.click('#analysisBtn'); await sleep(500); await p.keyboard.press('a'); await sleep(500);
ok(!(await on('#panel.on')), 'toggle: A closes Analysis opened by a tap');
// home and drills
await p.keyboard.press('Escape'); await sleep(400); ok(await on('#menu.on'), 'table: Esc goes home');
await p.keyboard.press('d'); await p.waitForSelector('#panelBody .drill-acts button, #panelBody .quiz-acts button', { timeout: 15000 }); await sleep(300);
await p.screenshot({ path: path.join(shots, 'drill.png') });
await p.keyboard.press('1'); await sleep(500);
ok(await on('#panelBody .drill-next'), 'drill: 1 answers');
const q0 = await p.evaluate(() => document.querySelector('#panelBody').innerText.slice(0, 120));
await p.keyboard.press('Space'); await sleep(900);
ok((await p.evaluate(() => document.querySelector('#panelBody').innerText.slice(0, 120))) !== q0, 'drill: Space goes to the next drill');
await p.keyboard.press('d'); await sleep(500); ok(!(await on('#panel.on')), 'toggle: D closes Drills');
// fast drills: a correct answer advances by itself
await p.evaluate(() => localStorage.setItem('poker-coach-keyopts-v1', JSON.stringify({ fast: true }))); await p.reload(); await p.waitForSelector('#modeDrills');
let auto = null;
for (let t = 0; t < 12 && auto === null; t++) {
  await p.keyboard.press('d'); await p.waitForSelector('#panelBody .drill-acts button, #panelBody .quiz-acts button', { timeout: 15000 }); await sleep(300);
  const best = await p.evaluate(() => { const d = document.querySelector('#panelBody [data-solver]'); return d ? +d.dataset.solver.split(',')[0].split(':')[1] : null; });
  if (best == null) { await p.keyboard.press('Escape'); await sleep(300); continue; }
  const s0 = await p.evaluate(() => document.querySelector('#panelBody').innerText.slice(0, 120));
  await p.keyboard.press(String(best + 1)); await sleep(1600);
  const s1 = await p.evaluate(() => document.querySelector('#panelBody').innerText.slice(0, 120));
  const good = await p.evaluate(() => !!document.querySelector('#panelBody .grade.g'));
  auto = s1 !== s0 && !good; // moved on and the answered item's grade is gone
  await p.keyboard.press('Escape'); await sleep(300);
}
ok(auto === true, 'fast drills: a correct postflop answer moves on by itself');
await p.screenshot({ path: path.join(shots, 'home-after.png') });
ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close(); srv.close();
console.log(fails ? `FAILED ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
