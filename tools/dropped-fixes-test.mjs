// The dropped-work batch (2026-12-26): B-187 one live tab, B-153 undo a restore, B-092 table switch asks first, desktop never shows 6-max leaks
// at the loose table.   node tools/dropped-fixes-test.mjs [--shots dir]
import fs from 'fs'; import path from 'path';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const i = process.argv.indexOf('--shots'), shots = i > 0 ? process.argv[i + 1] : null; if (shots) fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const base = JSON.parse(fs.readFileSync(path.join(root, 'tools/score/v13-face/returning-store.json'), 'utf8'));
const store = (table, extra = {}) => { const d = JSON.parse(base['poker-coach-v1'] || '{}'); d.settings = { ...d.settings, table, seats: table === 'clubwpt' ? 8 : 6, coach: 'after' }; return { ...base, 'poker-coach-v1': JSON.stringify(d), ...extra }; };
const srv = await startServer(root), br = await launch();
const errs = [];
async function ctxOf(st, vp = { width: 390, height: 844 }) {
  const c = await br.newContext({ viewport: vp, deviceScaleFactor: 1 }); await c.addInitScript(seedScript(7));
  const p0 = await c.newPage(); await p0.goto(srv.origin + '/manifest.webmanifest'); await p0.evaluate((s) => { localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]); }, st); await p0.close(); return c;
}
const open = async (c) => { const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(srv.origin + '/'); await p.waitForFunction(() => window.__poker && window.__poker.go); await sleep(700); return p; };
const shot = async (p, n) => { if (shots) await p.screenshot({ path: `${shots}/${n}.png` }); };

async function tabs() {
  const c = await ctxOf(store('clubwpt')), a = await open(c);
  ok(!await a.$('#tabRetired'), 'one tab: no notice');
  const b = await open(c);
  await a.waitForSelector('#tabRetired'); ok(!await b.$('#tabRetired'), 'the older tab steps aside, the newer one plays');
  await b.evaluate(() => localStorage.setItem('pc-x-test', 'new'));
  const r = await a.evaluate(() => { localStorage.setItem('pc-x-test', 'old'); localStorage.removeItem('pc-x-test'); sessionStorage.setItem('s', '1'); return [localStorage.getItem('pc-x-test'), sessionStorage.getItem('s'), window.__pokerSync && window.__pokerSync.syncNow ? 1 : 0]; });
  ok(r[0] === 'new', 'the older tab can no longer overwrite the store'); ok(r[1] === '1', 'sessionStorage still works there');
  await shot(a, 'tab-retired');
  await a.click('#tabRetired button'); await a.waitForFunction(() => window.__poker && !document.getElementById('tabRetired')); await b.waitForSelector('#tabRetired');
  ok(true, '"Play here" swaps them back'); await c.close();
}
async function undo() {
  const c = await ctxOf(store('clubwpt')), p = await open(c);
  const club = () => p.evaluate(() => JSON.parse(localStorage.getItem('pc-club-v1')).hands.length);
  const n0 = await club();
  const bk = await p.evaluate(async () => { const m = await import('./js/backup.js'); const b = m.makeBackup(localStorage); const s = JSON.parse(b.stores['pc-club-v1']); s.hands = s.hands.slice(0, 3); b.stores['pc-club-v1'] = JSON.stringify(s); delete b.summary; return JSON.stringify({ ...b, summary: m.summarize(b.stores) }); });
  const data = async () => { await p.evaluate(() => document.getElementById('menuData').click()); await p.waitForSelector('#restoreFile', { state: 'attached' }); await sleep(400); };
  await data(); ok(!await p.isVisible('#undoRestore'), 'no undo row before any restore');
  await p.setInputFiles('#restoreFile', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(bk) }); await p.waitForSelector('#restoreGo');
  await Promise.all([p.waitForNavigation(), p.click('#restoreGo')]); await p.waitForFunction(() => window.__poker && window.__poker.go); await sleep(700);
  ok(await club() === 3 && n0 > 3, `restore replaced ${n0} hands with 3`);
  await data(); await p.waitForSelector('#undoBox:not([hidden]) #undoRestore'); await p.locator('#undoRestore').scrollIntoViewIfNeeded(); await shot(p, 'undo-row');
  ok(await p.evaluate(() => { const b = document.getElementById('undoRestore'); return b.scrollWidth <= b.clientWidth + 1; }), 'the undo label fits its button');
  await p.click('#undoRestore'); ok(await club() === 3, 'first tap only asks'); await shot(p, 'undo-armed');
  await Promise.all([p.waitForNavigation(), p.click('#undoRestore')]); await p.waitForFunction(() => window.__poker && window.__poker.go); await sleep(500);
  ok(await club() === n0, `undo brought all ${n0} hands back`); await c.close();
}
async function sw() {
  const c = await ctxOf(store('clubwpt')), p = await open(c);
  await p.click('#modeCash').catch(() => p.evaluate(() => document.getElementById('modeCash').click()));
  await p.waitForFunction(() => { const g = window.__poker.game(); return g && !g.handOver && g.players.find(x => x.isHero).cards.length && !g.players.find(x => x.isHero).folded; });
  const six = '#settingsSheet button[data-key="table"][data-v="6max"]', tb = () => p.evaluate(() => window.__poker.settings.table);
  await p.evaluate(() => document.getElementById('gearBtn').click()); await sleep(450);
  await p.click(six); ok(await tb() === 'clubwpt' && /Tap again/.test(await p.textContent(six)), 'mid-hand: the first tap asks'); await shot(p, 'switch-ask');
  await sleep(4300); ok(/^Tight table$/.test((await p.textContent(six)).trim()), 'it stands down by itself');
  await p.click(six); await p.click(six); ok(await tb() === '6max' && /^Tight table$/.test((await p.textContent(six)).trim()), 'the second tap switches'); await c.close();
}
async function desk() {
  const six = JSON.parse(base['poker-coach-history-v1'] || '{}'); six.leaks = { 'x|y': { key: 'x|y', kind: 'preflop', pos: 'CO', hand: 'K2o', n: 9, cost: 9, ev: 9, should: 'fold', did: 'call' } };
  for (const [table, want] of [['clubwpt', false], ['6max', true]]) {
    const c = await ctxOf(store(table, { 'poker-coach-history-v1': JSON.stringify(six), 'pc-club-v1': '{"v":1,"hands":[],"leaks":{}}', 'pc-club-post-v1': '{"v":1,"ids":{}}' }), { width: 1440, height: 900 }), p = await open(c);
    await p.evaluate(() => document.getElementById('modeCash').click()); await p.waitForSelector('.dk-leak', { state: 'attached' }); await sleep(900);
    const t = await p.evaluate(() => document.querySelector('.dk-leak').innerText.replace(/\s+/g, ' ')); await shot(p, 'desk-' + table);
    ok(/No leaks yet/.test(t) !== want, `desktop, ${table}: rail says "${t.slice(0, 70)}"`); await c.close();
  }
}
await Promise.all([tabs, undo, sw, desk].map(f => f().catch(e => ok(false, `${f.name}: ${e.message.split('\n')[0]}`))));
ok(errs.length === 0, `no page errors ${errs.slice(0, 2).join(' | ')}`);
await br.close(); srv.close ? srv.close() : srv.server && srv.server.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
