// Gauge v6 tour (VAL-GAUGE-005): 430x932 dsf3 phone PNGs with iOS safe-area insets emulated, saved to tools/score/v6/tour/.
// Uses only the HOOKS.md selectors; a screen whose hook is absent is listed in tour/INDEX.md, never faked. Not scored.
// runTour({root, origin?, outDir?, store?}) ; CLI: node tools/score/v6/tour.js [--root .] [--out dir]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { startServer, launch, seedScript, settingsScript, sleep } from '../v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const SAT = 47, SAB = 34;
const SCREENS = [
  ['home', 'Home menu'], ['today-plan', 'Today: plan'], ['today-hands', 'Today: hands block'], ['today-drill', 'Today: drill'],
  ['today-review', 'Today: review'], ['today-summary', 'Today: end summary'], ['placement', 'Placement round'], ['ladder', 'Ladder'],
  ['rung-idea', 'Rung: idea'], ['rung-example', 'Rung: worked example'], ['rung-checkpoint', 'Rung: checkpoint'], ['leak-closed', 'Leak-closed moment'],
  ['why-losing-closed', "Why you're losing with a closed leak"], ['backup', 'Backup screen'],
];

export async function runTour({ root, origin, outDir, store } = {}) {
  root = path.resolve(root || path.join(here, '../../..')); outDir = outDir || path.join(here, 'tour');
  fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });
  const srv = origin ? null : await startServer(root); origin = origin || srv.origin;
  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.addInitScript(seedScript(20261201));
  await ctx.addInitScript(settingsScript({ speed: 'fast', seats: 6, coach: 'after' }));
  if (store) await ctx.addInitScript(`try{if(!sessionStorage.getItem('__tour_seeded')){sessionStorage.setItem('__tour_seeded','1');const s=${JSON.stringify(store)};for(const k in s)localStorage.setItem(k,JSON.stringify(s[k]));}}catch(e){}`);
  await ctx.route('**/css/*.css', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replaceAll('env(safe-area-inset-top)', SAT + 'px').replaceAll('env(safe-area-inset-bottom)', SAB + 'px') }); });
  const p = await ctx.newPage(); p.setDefaultTimeout(4000);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(origin + '/'); await p.waitForSelector('#modeCash');
  const got = {}, why = {};
  let n = 0;
  const shot = async (id) => { await sleep(400); const f = `${String(++n).padStart(2, '0')}-${id}.png`; await p.screenshot({ path: path.join(outDir, f) }); got[id] = f; };
  const has = (sel) => p.$(sel).then(e => !!e, () => false);
  const click = async (sel) => { const e = await p.$(sel); if (!e) return false; return e.click({ timeout: 2500 }).then(() => true, () => false); };
  const home = async () => { await p.goto(origin + '/'); await p.waitForSelector('#modeCash'); };
  const miss = (id, r) => { why[id] = r; };
  const step = async (id, fn) => { try { await fn(); } catch (e) { if (!got[id]) miss(id, 'error: ' + String(e.message).slice(0, 80)); } };

  await shot('home');
  // Today
  await step('today-plan', async () => {
    if (!await has('#modeToday')) { for (const id of ['today-plan', 'today-hands', 'today-drill', 'today-review', 'today-summary', 'placement']) miss(id, 'no #modeToday on home'); return; }
    await click('#modeToday'); await sleep(500);
    if (await has('[data-today]')) await shot('today-plan'); else miss('today-plan', '#modeToday opened no [data-today] root');
    if (await has('[data-today-start]')) await click('[data-today-start]');
    for (let i = 0; i < 12; i++) {
      const s = await p.evaluate(() => document.querySelector('[data-today]')?.getAttribute('data-today') || '');
      const map = { hands: 'today-hands', drill: 'today-drill', review: 'today-review', summary: 'today-summary', placement: 'placement' };
      if (map[s] && !got[map[s]]) await shot(map[s]);
      if (s === 'summary') break;
      // advance: answer a drill if present, else the next control
      if (await has('[data-judgment^="drill"] .drill-acts .btn')) { await click('[data-judgment^="drill"] .drill-acts .btn'); await sleep(300); await click('.drill-next-bar .btn, [data-next]'); }
      if (!await click('[data-today-next]')) await click('[data-today-return]');
      await sleep(400);
    }
    for (const id of ['today-hands', 'today-drill', 'today-review', 'today-summary', 'placement']) if (!got[id]) miss(id, 'step never reached via [data-today] values');
  });
  // Ladder
  await step('ladder', async () => {
    await home();
    if (!await has('#modeLadder')) { for (const id of ['ladder', 'rung-idea', 'rung-example', 'rung-checkpoint']) miss(id, 'no #modeLadder on home'); return; }
    await click('#modeLadder'); await sleep(500); await shot('ladder');
    if (!await click('[data-rung-id][data-rung-state="current"]')) { for (const id of ['rung-idea', 'rung-example', 'rung-checkpoint']) miss(id, 'no current rung'); return; }
    await sleep(400);
    for (const part of ['idea', 'example', 'checkpoint']) {
      for (let i = 0; i < 6 && !await has(`[data-rung-part="${part}"]`); i++) { if (!await click('[data-rung-next]')) break; await sleep(300); }
      if (await has(`[data-rung-part="${part}"]`)) await shot('rung-' + part); else miss('rung-' + part, `no [data-rung-part="${part}"]`);
    }
  });
  await step('leak-closed', async () => {
    if (await has('[data-earned="leak-closed"]')) await shot('leak-closed'); else miss('leak-closed', 'no [data-earned="leak-closed"] reachable in this build/store');
  });
  await step('why-losing-closed', async () => {
    await home();
    if (!await click('#menuLeaks')) { miss('why-losing-closed', 'no #menuLeaks'); return; }
    await sleep(500);
    if (await has('[data-leak-state="closed"]')) await shot('why-losing-closed'); else miss('why-losing-closed', 'no [data-leak-state="closed"] row');
  });
  await step('backup', async () => {
    await home();
    if (!await has('#backupBtn')) { if (await has('#menuData')) await click('#menuData'); else if (await click('#menuSettings')) await sleep(400); }
    await sleep(400);
    if (await has('#backupBtn')) await shot('backup'); else miss('backup', 'no #backupBtn / #menuData');
  });

  const lines = ['# Gauge v6 tour index', '', `Viewport 430x932 dsf3, safe-area ${SAT}/${SAB} emulated. Pageerrors: ${errs.length}${errs.length ? ' (' + errs.slice(0, 3).join(' | ') + ')' : ''}.`, '', '## Saved', ...SCREENS.filter(([id]) => got[id]).map(([id, t]) => `- ${got[id]}: ${t}`), '', '## Missing (feature absent or hook not found; not faked)', ...SCREENS.filter(([id]) => !got[id]).map(([id, t]) => `- ${id}: ${t}: ${why[id] || 'not reached'}`)];
  fs.writeFileSync(path.join(outDir, 'INDEX.md'), lines.join('\n') + '\n');
  await browser.close(); if (srv) srv.close();
  return { saved: Object.values(got), missing: SCREENS.filter(([id]) => !got[id]).map(([id]) => id), errs };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
  const store = (() => { const d = path.join(here, 'fixtures/l-old'); try { return { 'poker-coach-history-v1': JSON.parse(fs.readFileSync(d + '/history.json')), 'pc-sched-v1': JSON.parse(fs.readFileSync(d + '/sched.json')), 'poker-coach-progress-v1': JSON.parse(fs.readFileSync(d + '/progress.json')) }; } catch { return null; } })();
  console.log(JSON.stringify(await runTour({ root: a('--root'), outDir: a('--out'), store }), null, 1));
}
