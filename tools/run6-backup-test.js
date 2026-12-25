// Back up / Restore test. node tools/run6-backup-test.js [--shots dir]
import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath } from 'url';
import { makeBackup, validateBackup, applyBackup, fileName, hasPlayData, checkStore, repairStores } from '../js/backup.js';
import { homeAll } from './lib/home-all.mjs';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const si = process.argv.indexOf('--shots'); const shots = si > 0 ? process.argv[si + 1] : path.join(here, '../shots/backup'); fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
// ---- unit ----
const big = 'x'.repeat(2e6), uni = 'é日本語😀\u0000\ud800 "q" \\n\n';
const a = new Mem(); a.setItem('poker-coach-v1', '{"v":2}'); a.setItem('pc-new-v1', uni); a.setItem('pc-big', big); a.setItem('pc-empty', ''); a.setItem('honey:sdk', 'x');
const bk = makeBackup(a, new Date('2026-12-01T00:00:00Z'));
ok(bk.app === 'poker-coach' && bk.backupVersion === 1 && bk.createdAt === '2026-12-01T00:00:00.000Z', 'header fields');
ok(Object.keys(bk.stores).sort().join() === 'pc-big,pc-empty,pc-new-v1,poker-coach-v1', 'every app key included, no other page\'s');
const b = new Mem(); b.setItem('pc-junk', '1'); b.setItem('honey:sdk', 'x');
const r = applyBackup(b, JSON.parse(JSON.stringify(bk)));
ok(r.ok && b.length === 5 && b.getItem('pc-junk') === null && [...a.m].every(([k, v]) => b.getItem(k) === v), 'round trip string-equal (unicode, 2MB, empty), old keys replaced, another page\'s key left alone');
for (const [n, o] of [['null', null], ['array', []], ['foreign app', { ...bk, app: 'x' }], ['version 2', { ...bk, backupVersion: 2 }], ['no stores', { app: 'poker-coach', backupVersion: 1 }], ['non-string value', { ...bk, stores: { a: 1 } }], ['empty stores', { ...bk, stores: {} }]]) {
  const c = new Mem(); c.setItem('keep', 'me'); const x = applyBackup(c, o);
  ok(!x.ok && x.reason && c.length === 1 && c.getItem('keep') === 'me', `refused, untouched: ${n}`);
}
const f = new Mem(); f.setItem('k', 'v'); const real = f.setItem.bind(f); f.setItem = (k, v) => { if (k === 'pc-new-v1') throw new Error('quota'); real(k, v); };
ok(!applyBackup(f, bk).ok && f.length === 1 && f.getItem('k') === 'v', 'write failure rolls back');
ok(fileName(new Date(2026, 11, 1, 15, 7)) === 'poker-coach-backup-2026-12-01-1507.json' && fileName(new Date(2026, 11, 1, 9, 30), { club: 180, sixMax: 3, drills: 9 }) === 'poker-coach-backup-2026-12-01-0930-183-hands.json', 'B-053 file name carries date, time and hand count');
// B-001: every play store counts, preferences and empty boot stores do not
{ const j = JSON.stringify, boot = { 'poker-coach-history-v1': j({ hands: [], orbit: 1, reviews: {}, calib: { n: 0, hits: 0, width: 0 }, leaks: {}, drills: { n: 0, good: 0, queue: [] } }), 'pc-chances-v1': j({ v: 1, backfilled: true, spots: {} }), 'poker-coach-v1': j({ settings: { table: 'clubwpt' } }), 'pc-backup-v1': j({ last: 'x' }), stray: '1' };
  const mem = (o) => { const m = new Mem(); for (const k in o) m.setItem(k, o[k]); return m; };
  ok(!hasPlayData(mem(boot)), 'B-001 fresh boot stores + settings = no play');
  for (const [k, v] of [['pc-club-v1', { v: 1, hands: [{ no: 1, mode: 'clubwpt', decisions: [] }], leaks: {} }], ['pc-club-post-sched-v1', { v: 1, items: { a: { due: 1 } }, stats: { n: 0, ok: 0 }, leaks: {} }],
    ['pc-club-post-v1', { v: 1, ids: { x: { n: 1 } } }], ['pc-club-ladder-v1', { v: 1, drills: { a: { n: 1, ok: 1 } }, sessions: [] }], ['pc-chances-club-v1', { v: 1, spots: { a: '1' } }], ['pc-leakstate-v1', { v: 1, spots: { a: {} } }], ['pc-reads-v1', [{ a: 1 }]], ['pc-some-new-store-v1', { v: 1 }]])
    ok(hasPlayData(mem({ ...boot, [k]: j(v) })), 'B-001 counts as play: ' + k);
  ok(hasPlayData(mem({ ...boot, 'pc-club-v1': '{broken' })), 'B-001 an unreadable play store counts (ask rather than overwrite)'); }
// B-002: each known store is parsed and shape-checked before a restore; a damaged store at startup resets only itself
{ const j = JSON.stringify, B = (stores) => ({ app: 'poker-coach', backupVersion: 1, stores });
  for (const [n, st] of [['junk hands (T06 badhands.json)', { 'poker-coach-history-v1': j({ hands: [null, { a: 1 }, 'str'], drills: { n: 3 }, live: 1 }) }],
    ['history not JSON', { 'poker-coach-history-v1': '[[[' }], ['settings not JSON', { 'poker-coach-v1': '{{{not json' }], ['club hands not a list', { 'pc-club-v1': j({ v: 1, hands: 5 }) }],
    ['club decision null', { 'pc-club-v1': j({ v: 1, hands: [{ no: 1, decisions: [null] }], leaks: {} }) }], ['leak record null', { 'poker-coach-history-v1': j({ hands: [], leaks: { a: null } }) }],
    ['chances without spots', { 'pc-chances-v1': '7' }], ['reads not a list', { 'pc-reads-v1': j({ a: 1 }) }]]) {
    const c = new Mem(); c.setItem('keep', 'me'); const x = applyBackup(c, B({ ...st, 'pc-other-v1': '1' }));
    ok(!x.ok && /damaged/.test(x.reason) && c.length === 1 && c.getItem('keep') === 'me', `B-002 refused, untouched: ${n} (${x.reason})`);
  }
  const good = validateBackup(B({ 'pc-club-v1': j({ v: 1, hands: [{ no: 1, decisions: [{ street: 'flop' }] }, { no: 2 }], leaks: { k: { n: 1 } }, live: null }), 'pc-future-v1': 'not json', 'poker-coach-history-v1': 'null' }));
  ok(good.ok && !good.noHands && good.summary.club === 2, 'B-002 a good backup passes (unknown non-JSON store and JSON null are fine)');
  const nohands = validateBackup(B({ 'poker-coach-v1': j({ settings: {} }) }));
  ok(nohands.ok && nohands.noHands, 'B-002 a backup with no hands is flagged so the restore warns');
  ok(checkStore('poker-coach-history-v1', j({ hands: [{ no: 1, note: 'x' }] })) === '' && checkStore('stray', '{') === '', 'B-002 hands without decisions and unknown keys pass');
  const m = new Mem(); const club = j({ v: 1, hands: [{ no: 1, decisions: [] }], leaks: {} }), hist = j({ hands: [null, { no: 1, decisions: [] }, 'str', { no: 2 }], leaks: {} });
  m.setItem('pc-club-v1', club); m.setItem('poker-coach-history-v1', hist); m.setItem('pc-chances-v1', '"junk"'); m.setItem('pc-x', 'y');
  const rep = repairStores(m);
  ok(m.getItem('pc-club-v1') === club && m.getItem('pc-x') === 'y', 'B-002 repair leaves good stores byte-equal');
  ok(JSON.parse(m.getItem('poker-coach-history-v1')).hands.length === 2 && rep.find(r => r.key === 'poker-coach-history-v1').kept === 2 && m.getItem('poker-coach-history-v1-corrupt') === hist, 'B-002 repair drops only the junk hands, keeps a raw copy');
  ok(m.getItem('pc-chances-v1') === null && m.getItem('pc-chances-v1-corrupt') === '"junk"' && rep.length === 2, 'B-002 an unfixable store is reset alone (raw copy kept)');
  const again = repairStores(m); ok(again.length === 0, 'B-002 repair is idempotent'); }
// ---- browser ----
const srv = await startServer(path.join(here, '..')), br = homeAll(await launch());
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
ok(/^poker-coach-backup-\d{4}-\d\d-\d\d-\d{4}-1-hands\.json$/.test(dl.suggestedFilename()), 'B-053 download name has time and hand count: ' + dl.suggestedFilename());
const obj = JSON.parse(fs.readFileSync(file, 'utf8')); const live = await dump(); delete live['pc-backup-v1']; // the last-backup date is not in the file (stays with the device)
ok(obj.app === 'poker-coach' && obj.backupVersion === 1 && !!obj.createdAt, 'header');
ok(obj.summary && obj.summary.sixMax === 1 && obj.summary.drills === 3 && /1 6-max hand, 3 drill answers/.test(await p.textContent('#dataMsg')), 'B-053 file body and saved message carry the counts: ' + await p.textContent('#dataMsg'));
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
// B-002: the T06 badhands.json is refused at the door; a hand-less backup warns before it replaces anything
{ const fp = path.join(os.tmpdir(), 'pc-badhands' + process.pid + '.json'); fs.writeFileSync(fp, JSON.stringify({ app: 'poker-coach', backupVersion: 1, stores: { 'poker-coach-history-v1': JSON.stringify({ hands: [null, { a: 1 }, 'str'], drills: { n: 3 }, live: 1 }) } }));
  const before = await dump(); await p.setInputFiles('#restoreFile', fp); await sleep(300);
  ok(/damaged/.test(await p.textContent('#dataMsg')) && /Nothing was changed/.test(await p.textContent('#dataMsg')) && JSON.stringify(await dump()) === JSON.stringify(before), 'B-002 damaged-hands backup refused, data unchanged');
  const fn = path.join(os.tmpdir(), 'pc-nohands' + process.pid + '.json'); fs.writeFileSync(fn, JSON.stringify({ app: 'poker-coach', backupVersion: 1, stores: { 'poker-coach-v1': JSON.stringify({ settings: { speed: 'slow' } }) } }));
  await p.setInputFiles('#restoreFile', fn); await p.waitForSelector('#restoreGo', { timeout: 3000 }).catch(() => {});
  ok(/no hands in it/.test(await p.textContent('#restoreAsk')), 'B-002 a backup with no hands warns and asks');
  await p.screenshot({ path: path.join(shots, 'no-hands-warning.png') });
  await p.click('#restoreNo'); }
// cancel leaves data
await p.setInputFiles('#restoreFile', file); await p.waitForSelector('#restoreGo'); await p.click('#restoreNo');
{ const d = await dump(); delete d['pc-backup-v1']; ok(JSON.stringify(d) === JSON.stringify(live), 'cancel changes nothing'); }
// B-001: a device with only ClubWPT play gets the "Replace my data?" question, and Cancel keeps it
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('poker-coach-v1', JSON.stringify({ settings: { table: 'clubwpt', seats: 8 } })); localStorage.setItem('pc-club-v1', JSON.stringify({ v: 1, hands: [{ no: 1, mode: 'clubwpt', t: 1, pos: 'BTN', cards: ['As', 'Kd'], n: 8, start: 100, bb: 1, decisions: [], net: 2 }], leaks: {}, live: null })); });
{ const before = await dump(); await p.setInputFiles('#restoreFile', file); await p.waitForSelector('#restoreGo', { timeout: 3000 }).catch(() => {});
  ok(await p.isVisible('#restoreGo'), 'B-001 club-only device: restore asks first');
  ok(/this device \(1 ClubWPT hand\) with the backup from .+ \(1 6-max hand, 3 drill answers\)/.test(await p.textContent('#restoreAsk')), 'B-053 the question shows what is here and what is in the file: ' + await p.textContent('#restoreAsk'));
  if (await p.isVisible('#restoreNo')) await p.click('#restoreNo');
  const d = await dump(); delete d['pc-backup-v1']; delete before['pc-backup-v1']; ok(JSON.stringify(d) === JSON.stringify(before), 'B-001 club-only device: cancel keeps the ClubWPT hands'); }
// clear, restore
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('pc-road-seen-v1', '{"r":1}'); localStorage.setItem('stray', '1'); });
await p.screenshot({ path: path.join(shots, 'confirm.png') });
// empty device: no confirm, restores at once (nothing to lose); the cancel case above covers the confirm with data present
await Promise.all([p.waitForEvent('load'), p.setInputFiles('#restoreFile', file)]); await p.waitForSelector('#menuSettings'); await sleep(500);
const after = await dump();
// the app stamps the session start (session.t0) when it opens with none: not a restore difference
for (const o of [live, after]) { const j = JSON.parse(o['poker-coach-v1']); if (j.session) j.session.t0 = 0; o['poker-coach-v1'] = JSON.stringify(j); }
{ const df = Object.keys(live).filter(k => after[k] !== live[k]); if (df.length) console.log('      differs:', df.map(k => `${k} ${String(live[k]).slice(0, 90)} -> ${String(after[k]).slice(0, 90)}`).join(' | ')); }
ok(Object.keys(live).every(k => after[k] === live[k]) && !('pc-backup-v1' in after), 'restore: every key string-equal after reload');
ok(after['pc-road-seen-v1'] !== '{"r":1}' && after.stray === '1', 'restore replaced the old app key and left another page\'s key alone');
ok(/Restored 1 6-max hand, 3 drill answers from the backup of /.test(await p.textContent('.boot-note').catch(() => '')), 'B-053 after the reload a note says what came back and from when');
await p.screenshot({ path: path.join(shots, 'restored-note.png') });
ok(errs.length === 0, 'no page errors ' + errs.join('|'));
// B-002: a damaged store at startup resets only that store; the app starts and Your data opens
{ const c2 = await br.newContext({ viewport: { width: 390, height: 844 } });
  await c2.addInitScript(() => { if (!sessionStorage.getItem('s2')) { sessionStorage.setItem('s2', '1'); localStorage.setItem('poker-coach-v1', JSON.stringify({ settings: { table: 'clubwpt', seats: 8 } }));
    localStorage.setItem('pc-club-v1', JSON.stringify({ v: 1, hands: [{ no: 1, mode: 'clubwpt', t: 1, pos: 'BTN', cards: ['As', 'Kd'], n: 8, start: 100, bb: 1, decisions: [], net: 2 }], leaks: {}, live: null }));
    localStorage.setItem('poker-coach-history-v1', JSON.stringify({ hands: [null, { a: 1 }, 'str'], drills: { n: 3 }, live: 1 })); } });
  const q = await c2.newPage(); q.setDefaultTimeout(8000); const e2 = []; q.on('pageerror', e => e2.push(e.message));
  await q.goto(srv.origin + '/'); await q.waitForSelector('#menuSettings'); await sleep(600);
  ok(await q.isVisible('#modeCash') && !(await q.$('#bootRescue')), 'B-002 app starts with a damaged 6-max store');
  ok(/6-max hands reset/.test(await q.textContent('.boot-note').catch(() => '')), 'B-002 a note says which part was reset');
  const kept = await q.evaluate(() => ({ club: localStorage.getItem('pc-club-v1'), corrupt: !!localStorage.getItem('poker-coach-history-v1-corrupt') }));
  ok(JSON.parse(kept.club).hands.length === 1 && kept.corrupt, 'B-002 ClubWPT hands untouched, damaged copy kept');
  await q.screenshot({ path: path.join(shots, 'repaired-note.png') });
  await q.click('.boot-note button'); await q.click('#menuSettings'); await sleep(400); await q.click('#menuData'); await q.waitForSelector('#backupBtn');
  ok(await q.isVisible('#backupBtn'), 'B-002 Your data reachable after the repair');
  ok(e2.length === 0, 'B-002 no page errors after repair ' + e2.join('|'));
  // a failure the shape checks do not catch still never leaves him stuck: the rescue screen opens and can restore a file
  await c2.route('**/js/progress.js', async (r) => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()) + "\nthrow new Error('simulated boot failure');" }); });
  await q.reload(); await q.waitForSelector('#bootRescue', { timeout: 5000 }).catch(() => {});
  ok(await q.isVisible('#bootRescue') && await q.isVisible('#bootRescue [data-r=save]') && await q.isVisible('#bootRescue [data-r=restore]'), 'B-002 boot failure shows the rescue screen (save / restore / start fresh)');
  await q.screenshot({ path: path.join(shots, 'rescue.png') });
  await c2.unroute('**/js/progress.js');
  await Promise.all([q.waitForEvent('load'), q.setInputFiles('#bootRescue input[type=file]', file)]); await q.waitForSelector('#menuSettings'); await sleep(500);
  ok(await q.evaluate(() => !!window.__poker && localStorage.getItem('pc-future-v1') === 'not json é'), 'B-002 rescue screen restored the backup and the app starts');
  await c2.close(); }
await br.close(); srv.server?.close?.(); console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
