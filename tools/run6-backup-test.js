// Back up / Restore test. node tools/run6-backup-test.js [--shots dir]
import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath } from 'url';
import { makeBackup, validateBackup, applyBackup, fileName, hasPlayData } from '../js/backup.js';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const si = process.argv.indexOf('--shots'); const shots = si > 0 ? process.argv[si + 1] : path.join(here, '../shots/backup'); fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
// ---- unit ----
const big = 'x'.repeat(2e6), uni = 'é日本語😀\u0000\ud800 "q" \\n\n';
const a = new Mem(); a.setItem('poker-coach-v1', '{"v":2}'); a.setItem('pc-new-v1', uni); a.setItem('big', big); a.setItem('empty', '');
const bk = makeBackup(a, new Date('2026-12-01T00:00:00Z'));
ok(bk.app === 'poker-coach' && bk.backupVersion === 1 && bk.createdAt === '2026-12-01T00:00:00.000Z', 'header fields');
ok(Object.keys(bk.stores).sort().join() === 'big,empty,pc-new-v1,poker-coach-v1', 'every key included');
const b = new Mem(); b.setItem('junk', '1');
const r = applyBackup(b, JSON.parse(JSON.stringify(bk)));
ok(r.ok && b.length === 4 && b.getItem('junk') === null && [...a.m].every(([k, v]) => b.getItem(k) === v), 'round trip string-equal (unicode, 2MB, empty), old keys replaced');
for (const [n, o] of [['null', null], ['array', []], ['foreign app', { ...bk, app: 'x' }], ['version 2', { ...bk, backupVersion: 2 }], ['no stores', { app: 'poker-coach', backupVersion: 1 }], ['non-string value', { ...bk, stores: { a: 1 } }], ['empty stores', { ...bk, stores: {} }]]) {
  const c = new Mem(); c.setItem('keep', 'me'); const x = applyBackup(c, o);
  ok(!x.ok && x.reason && c.length === 1 && c.getItem('keep') === 'me', `refused, untouched: ${n}`);
}
const f = new Mem(); f.setItem('k', 'v'); const real = f.setItem.bind(f); f.setItem = (k, v) => { if (k === 'pc-new-v1') throw new Error('quota'); real(k, v); };
ok(!applyBackup(f, bk).ok && f.length === 1 && f.getItem('k') === 'v', 'write failure rolls back');
ok(fileName(new Date(2026, 11, 1)) === 'poker-coach-backup-2026-12-01.json', 'file name');
// B-001: every play store counts, preferences and empty boot stores do not
{ const j = JSON.stringify, boot = { 'poker-coach-history-v1': j({ hands: [], orbit: 1, reviews: {}, calib: { n: 0, hits: 0, width: 0 }, leaks: {}, drills: { n: 0, good: 0, queue: [] } }), 'pc-chances-v1': j({ v: 1, backfilled: true, spots: {} }), 'poker-coach-v1': j({ settings: { table: 'clubwpt' } }), 'pc-backup-v1': j({ last: 'x' }), stray: '1' };
  const mem = (o) => { const m = new Mem(); for (const k in o) m.setItem(k, o[k]); return m; };
  ok(!hasPlayData(mem(boot)), 'B-001 fresh boot stores + settings = no play');
  for (const [k, v] of [['pc-club-v1', { v: 1, hands: [{ no: 1, mode: 'clubwpt', decisions: [] }], leaks: {} }], ['pc-club-post-sched-v1', { v: 1, items: { a: { due: 1 } }, stats: { n: 0, ok: 0 }, leaks: {} }],
    ['pc-club-post-v1', { v: 1, ids: { x: { n: 1 } } }], ['pc-club-ladder-v1', { v: 1, drills: { a: { n: 1, ok: 1 } }, sessions: [] }], ['pc-chances-club-v1', { v: 1, spots: { a: '1' } }], ['pc-leakstate-v1', { v: 1, spots: { a: {} } }], ['pc-reads-v1', [{ a: 1 }]], ['pc-some-new-store-v1', { v: 1 }]])
    ok(hasPlayData(mem({ ...boot, [k]: j(v) })), 'B-001 counts as play: ' + k);
  ok(hasPlayData(mem({ ...boot, 'pc-club-v1': '{broken' })), 'B-001 an unreadable play store counts (ask rather than overwrite)'); }
// ---- browser ----
const srv = await startServer(path.join(here, '..')), br = await launch();
const ctx = await br.newContext({ viewport: { width: 430, height: 932 }, acceptDownloads: true });
await ctx.addInitScript(seedScript(7));
await ctx.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); const j = (o) => JSON.stringify(o);
  localStorage.setItem('poker-coach-v1', j({ settings: { speed: 'fast', seats: 6 }, session: { hands: 3, net: 12 } }));
  localStorage.setItem('poker-coach-history-v1', j({ hands: [{ no: 1, note: 'é日本😀' }], leaks: {}, drills: { n: 3, good: 2 } }));
  localStorage.setItem('poker-coach-progress-v1', j({ sessions: [{ d: 1 }] })); localStorage.setItem('pc-sched-v1', j({ v: 1, items: {} }));
  localStorage.setItem('pf-drill-q', '7'); localStorage.setItem('poker-coach-keys-v1', j({ r: 'x' })); localStorage.setItem('poker-coach-keyopts-v1', j({ a: 1 }));
  localStorage.setItem('pc-future-v1', 'not json é'); } });
const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(srv.origin + '/'); await p.waitForSelector('#menuSettings');
const dump = () => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])));
const openData = async () => { await p.click('#menuSettings'); await sleep(400); await p.click('#menuData'); await p.waitForSelector('#backupBtn'); await sleep(300); };
await openData();
ok(await p.isVisible('#backupBtn') && await p.isVisible('#restoreBtn') && await p.locator('input#restoreFile').count() === 1 && await p.isVisible('#panelBack'), 'hooks present and visible');
const clip = await p.evaluate(() => [...document.querySelectorAll('#panel button, #panel p, #panel .f-line')].filter(e => e.offsetParent).some(e => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1 || e.scrollWidth > e.clientWidth + 1; }));
ok(!clip, 'no clipping at 430x932'); await p.screenshot({ path: path.join(shots, 'data-430x932.png') });
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#backupBtn')]);
const file = path.join(os.tmpdir(), 'pc-backup-' + process.pid + '.json'); await dl.saveAs(file);
ok(/^poker-coach-backup-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()), 'download name ' + dl.suggestedFilename());
const obj = JSON.parse(fs.readFileSync(file, 'utf8')); const live = await dump(); delete live['pc-backup-v1']; // the last-backup date is not in the file (stays with the device)
ok(obj.app === 'poker-coach' && obj.backupVersion === 1 && !!obj.createdAt, 'header');
ok(Object.keys(obj.stores).sort().join() === Object.keys(live).sort().join() && Object.keys(live).length >= 8, 'key set equals localStorage (' + Object.keys(live).length + ')');
ok(Object.keys(live).every(k => obj.stores[k] === live[k]), 'values string-equal to live');
ok(/Last backup/.test(await p.textContent('#backupLast')), 'last backup date shown');
// malformed/foreign refused, unchanged
for (const [n, txt] of [['garbage', '{nope'], ['foreign', JSON.stringify({ app: 'other', backupVersion: 1, stores: { a: 'b' } })]]) {
  const fp = path.join(os.tmpdir(), 'pc-bad-' + n + process.pid + '.json'); fs.writeFileSync(fp, txt);
  const before = await dump(); await p.setInputFiles('#restoreFile', fp); await sleep(300);
  ok(/Nothing was changed/.test(await p.textContent('#dataMsg')) && await p.isHidden('#restoreAsk') && JSON.stringify(await dump()) === JSON.stringify(before), 'refused + unchanged: ' + n);
}
await p.screenshot({ path: path.join(shots, 'refused.png') });
// cancel leaves data
await p.setInputFiles('#restoreFile', file); await p.waitForSelector('#restoreGo'); await p.click('#restoreNo');
{ const d = await dump(); delete d['pc-backup-v1']; ok(JSON.stringify(d) === JSON.stringify(live), 'cancel changes nothing'); }
// B-001: a device with only ClubWPT play gets the "Replace my data?" question, and Cancel keeps it
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('poker-coach-v1', JSON.stringify({ settings: { table: 'clubwpt', seats: 8 } })); localStorage.setItem('pc-club-v1', JSON.stringify({ v: 1, hands: [{ no: 1, mode: 'clubwpt', t: 1, pos: 'BTN', cards: ['As', 'Kd'], n: 8, start: 100, bb: 1, decisions: [], net: 2 }], leaks: {}, live: null })); });
{ const before = await dump(); await p.setInputFiles('#restoreFile', file); await p.waitForSelector('#restoreGo', { timeout: 3000 }).catch(() => {});
  ok(await p.isVisible('#restoreGo'), 'B-001 club-only device: restore asks first');
  if (await p.isVisible('#restoreNo')) await p.click('#restoreNo');
  const d = await dump(); delete d['pc-backup-v1']; delete before['pc-backup-v1']; ok(JSON.stringify(d) === JSON.stringify(before), 'B-001 club-only device: cancel keeps the ClubWPT hands'); }
// clear, restore
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('stray', '1'); });
await p.screenshot({ path: path.join(shots, 'confirm.png') });
// empty device: no confirm, restores at once (nothing to lose); the cancel case above covers the confirm with data present
await Promise.all([p.waitForEvent('load'), p.setInputFiles('#restoreFile', file)]); await p.waitForSelector('#menuSettings'); await sleep(500);
const after = await dump();
ok(Object.keys(live).every(k => after[k] === live[k]) && !('pc-backup-v1' in after), 'restore: every key string-equal after reload');
ok(after.stray === undefined, 'restore replaced the stray key');
ok(errs.length === 0, 'no page errors ' + errs.join('|'));
await br.close(); srv.server?.close?.(); console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
