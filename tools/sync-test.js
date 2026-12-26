// Sign-in + sync test. node tools/sync-test.js [--shots dir]
// Pure decide()/hash, then a real server/sync-server.js on a temp dir and two Playwright contexts ("phone", "computer").
import fs from 'fs'; import path from 'path'; import os from 'os'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
import { decide, hashStores, playStores, replaceStores, migrateHash } from '../js/sync.js';
import { makeBackup, applyBackup, hasPlayData } from '../js/backup.js';
import { homeAll } from './lib/home-all.mjs';
import { startServer, launch, sleep } from './score/v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const si = process.argv.indexOf('--shots'); const shots = si > 0 ? process.argv[si + 1] : path.join(here, '../shots/sync'); fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }

// ---- pure ----
const D = (o) => decide({ baseRev: 3, baseHash: 'h', localHash: 'h', remoteRev: 3, localHasPlay: true, ...o });
ok(D({}) === 'none', 'nothing moved -> none');
ok(D({ localHash: 'x' }) === 'push', 'device moved -> push');
ok(D({ remoteRev: 4 }) === 'pull', 'server moved -> pull');
ok(D({ localHash: 'x', remoteRev: 4 }) === 'conflict', 'both moved -> conflict');
ok(D({ baseRev: null, remoteRev: 0 }) === 'push', 'first link, empty profile -> push');
ok(D({ baseRev: null, remoteRev: 5, localHasPlay: false }) === 'pull', 'first link, empty device -> pull');
ok(D({ baseRev: null, remoteRev: 5, localHasPlay: true }) === 'first-ask', 'first link, both have play -> ask');
{ const m = new Mem(); m.setItem('poker-coach-history-v1', JSON.stringify({ hands: [], drills: { n: 0 }, leaks: {} })); m.setItem('pc-club-v1', JSON.stringify({ v: 1, hands: [{ no: 1, mode: 'clubwpt', decisions: [] }], leaks: {} }));
  ok(D({ baseRev: null, remoteRev: 5, localHasPlay: hasPlayData(m) }) === 'first-ask', 'B-001 first link, device with only ClubWPT play -> ask (not a silent pull)'); }
ok(hashStores({ a: '1', b: '2' }) === hashStores({ b: '2', a: '1' }) && hashStores({ a: '1' }) !== hashStores({ a: '2' }) && hashStores({ ab: '' }) !== hashStores({ a: 'b' }), 'hash: order-free, value- and boundary-sensitive');
{ const m = new Mem(); m.setItem('pc-sync-v1', '{"token":"t"}'); m.setItem('pc-backup-v1', '{}'); m.setItem('poker-coach-v1', 'a');
  ok(Object.keys(playStores(m)).join() === 'poker-coach-v1', 'sync + backup-date keys are not play');
  ok(Object.keys(makeBackup(m).stores).join() === 'poker-coach-v1', 'backup file leaves out the sign-in');
  applyBackup(m, { app: 'poker-coach', backupVersion: 1, stores: { 'pc-x': '1', 'pc-sync-v1': '{"token":"evil"}' } });
  ok(m.getItem('pc-sync-v1') === '{"token":"t"}' && m.getItem('pc-x') === '1' && m.getItem('poker-coach-v1') === null, 'restore keeps the sign-in, ignores one inside the file');
  replaceStores(m, { 'pc-y': '2' });
  ok(m.getItem('pc-sync-v1') === '{"token":"t"}' && m.getItem('pc-y') === '2' && m.getItem('pc-x') === null, 'pull keeps the sign-in');
  m.setItem('pc-console-v1', '{"v":1,"seen":{}}'); m.setItem('honey:sdk', 'x');
  ok(Object.keys(playStores(m)).join() === 'pc-y' && !hasPlayData(Object.assign(new Mem(), { m: new Map([['pc-console-v1', '{"v":1}']]) })), 'v173: the console\'s notes and other pages\' keys are never synced and never count as play');
  replaceStores(m, { 'pc-y': '3', 'pc-console-v1': 'old', 'honey:sdk': 'old' });
  ok(m.getItem('pc-console-v1') === '{"v":1,"seen":{}}' && m.getItem('honey:sdk') === 'x' && m.getItem('pc-y') === '3', 'v173: an older profile copy that holds them can\'t overwrite this device\'s'); }
{ const mk = (sync) => { const m = new Mem(); m.setItem('pc-y', '1'); m.setItem('pc-console-v1', 'c'); m.setItem('honey:sdk', 'x'); m.setItem('pc-sync-v1', JSON.stringify(sync)); return m; }, oldHash = hashStores({ 'pc-y': '1', 'pc-console-v1': 'c', 'honey:sdk': 'x' });
  const a = mk({ baseRev: 3, baseHash: oldHash }), b = mk({ baseRev: 3, baseHash: 'played-since' }); migrateHash(a); migrateHash(b);
  const st = (m) => JSON.parse(m.getItem('pc-sync-v1')), dec = (m, remoteRev) => decide({ ...st(m), localHash: hashStores(playStores(m)), remoteRev, localHasPlay: true });
  ok(dec(a, 3) === 'none' && dec(a, 4) === 'pull' && dec(b, 3) === 'push' && dec(b, 4) === 'conflict' && !migrateHash(a), 'v173: the update is not a change on an untouched device; real play since the last sync still counts'); }

{ const { pickPrune } = await import('../server/sync-server.js');
  const f = []; for (let d = 1; d <= 3; d++) for (let i = 0; i < 20; i++) f.push(`2026-11-0${d}T10-${String(i).padStart(2, '0')}-00-000Z-rev${String(d * 100 + i).padStart(6, '0')}.json`);
  f.push('2026-11-01T09-00-00-000Z-stash-replaced-by-profile.json'); f.sort();
  const del = pickPrune(f), kept = f.filter(x => !del.includes(x));
  ok(kept.includes('2026-11-01T09-00-00-000Z-stash-replaced-by-profile.json'), 'prune: an old stash survives 60 revs');
  ok(kept.filter(x => /rev/.test(x)).length === 30 + 2 && kept.includes('2026-11-01T10-19-00-000Z-rev000119.json') && kept.includes('2026-11-02T10-19-00-000Z-rev000219.json'), 'prune: newest 30 revs + last rev of each older day'); }

// ---- server ----
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'poker-sync-test-'));
const PORT = 3290 + (process.pid % 9);
process.on('exit', () => sp && sp.kill()); // a crashed run must not leave its server on the port for the next one
let sp;
const startSync = async () => {
  sp = spawn(process.execPath, [path.join(here, '../server/sync-server.js')], { env: { ...process.env, POKER_SYNC_DIR: dir, POKER_SYNC_PORT: String(PORT), POKER_SYNC_MIN_FREE_GB: '0' }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok) return; } catch (e) { /* not yet */ } await sleep(100); }
  throw new Error('sync server did not start');
};
await startSync();
const SRV = `http://127.0.0.1:${PORT}/poker-sync`;
const raw = async (m, p, b, tok) => { const r = await fetch(SRV + p, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: b ? JSON.stringify(b) : undefined }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
ok((await raw('GET', '/api/health')).signup === true, 'fresh server allows the first profile');
ok((await raw('GET', '/api/meta')).status === 401, 'no token -> 401');

// ---- browser ----
const web = await startServer(path.join(here, '..')), br = homeAll(await launch());
const mk = async (name, ua, vp) => {
  const ctx = await br.newContext({ viewport: vp, userAgent: ua });
  const p = await ctx.newPage(); p.setDefaultTimeout(10000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.name = name;
  await p.goto(web.origin + '/?sync'); await p.waitForSelector('#menuSettings');
  return p;
};
const phone = await mk('phone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', { width: 430, height: 932 });
const comp = await mk('computer', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36', { width: 1366, height: 800 });
const play = (p) => p.evaluate(async () => { const { isDeviceKey, SIDE_KEYS } = await import('/js/backup.js'), o = {}; for (const k of Object.keys(localStorage)) if (!isDeviceKey(k) && !SIDE_KEYS.includes(k)) o[k] = localStorage.getItem(k); return o; });
const st = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('pc-sync-v1') || '{}'));
const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
const openData = async (p) => { await p.click('#menuSettings'); await sleep(400); await p.click('#menuData'); await p.waitForSelector('#syncBox .sync-box'); await sleep(400); };
const closePanel = async (p) => { await p.click('#panelBack').catch(() => {}); await sleep(300); };

// phone has real play (seeded), computer has played a little too
await phone.evaluate(() => { const j = JSON.stringify;
  localStorage.setItem('poker-coach-history-v1', j({ hands: [{ no: 1, note: 'phone é😀' }, { no: 2 }], leaks: {}, drills: { n: 9, good: 7 } }));
  localStorage.setItem('pc-sched-v1', j({ v: 1, items: { a: 1 } })); localStorage.setItem('pc-phone-only', 'p'); });
await phone.reload(); await phone.waitForSelector('#menuSettings');
await comp.evaluate(() => { localStorage.setItem('poker-coach-history-v1', JSON.stringify({ hands: [{ no: 1, note: 'computer' }], leaks: {}, drills: { n: 1, good: 0 } })); });
await comp.reload(); await comp.waitForSelector('#menuSettings');

// 1. phone creates the profile -> its play is pushed
for (const p of [phone, comp]) await p.evaluate((s) => localStorage.setItem('pc-sync-v1', JSON.stringify({ server: s })), SRV); // the Server field's value
await openData(phone);
// B-054: signed out, Your data shows one quiet line and no probe/error until he taps Sign in
ok(/Sync is not set up/.test(await phone.textContent('#syncBox')) && !(await phone.$('#syncBox .bad')) && !/Tailscale|BigOma/.test(await phone.textContent('#syncBox')) && !(await phone.$('#syncUser')), 'B-054 signed out: quiet "Sync is not set up", no red error, no jargon');
await phone.screenshot({ path: path.join(shots, '0-phone-sync-quiet.png') });
await phone.click('[data-s=open]');
await phone.waitForSelector('[data-s=create]:not([hidden])');
await phone.screenshot({ path: path.join(shots, '1-phone-signed-out.png') });
await phone.fill('#syncUser', 'levi'); await phone.fill('#syncPass', 'correct horse');
await phone.click('[data-s=create]');
await phone.waitForSelector('[data-sync-state=ok]', { timeout: 15000 });
await phone.screenshot({ path: path.join(shots, '2-phone-signed-in.png') });
const phonePlay = await play(phone);
let snap = (await raw('POST', '/api/login', { user: 'levi', pass: 'correct horse', device: 'test' }));
const TOK = snap.token;
let cur = await raw('GET', '/api/snapshot', null, TOK);
ok(cur.rev === 1 && same(Object.fromEntries(Object.entries(cur.stores).filter(([k]) => !['pc-opens-v1', 'pc-sess-v1'].includes(k))), phonePlay) && !('pc-sync-v1' in cur.stores), 'phone created profile: server rev 1 holds exactly the phone\'s play, no token inside');
ok((await raw('POST', '/api/signup', { user: 'other', pass: '12345678' })).status === 403, 'second profile refused (signup closes after the first)');
ok((await raw('POST', '/api/login', { user: 'levi', pass: 'wrong pass' })).status === 401, 'wrong password -> 401');

// 2. computer signs in: both have play -> asks; he picks "Use my profile" -> computer gets phone's play, its own copy stashed
await openData(comp); await comp.click('[data-s=open]');
await comp.fill('#syncUser', 'Levi'); await comp.fill('#syncPass', 'correct horse');
await comp.click('[data-s=in]');
await comp.waitForSelector('[data-sync-state=first]', { timeout: 15000 });
await comp.screenshot({ path: path.join(shots, '3-computer-first-ask.png') });
ok(true, 'computer with its own play is asked which copy to keep');
await Promise.all([comp.waitForEvent('load'), comp.click('[data-s=profile]')]);
await comp.waitForSelector('#menuSettings'); await sleep(800);
ok(same(await play(comp), phonePlay), 'computer now has the phone\'s play (string-equal)');
const hist = fs.readdirSync(path.join(dir, 'profiles/levi/history'));
ok(hist.some(f => f.includes('stash-replaced-by-profile')), 'computer\'s own copy was kept in server history');

// 3. boot writes don't cause a push (no reload ping-pong)
await sleep(500);
ok(await comp.evaluate(() => window.__pokerSync.syncNow({ mayReload: false })) === 'none', 'after the pull + reload, next sync is "none" (boot writes nothing new)');

// 4. computer changes -> push; phone pulls (auto reload while untouched)
await comp.evaluate(() => { const h = JSON.parse(localStorage.getItem('poker-coach-history-v1')); h.hands.push({ no: 3, note: 'from computer' }); localStorage.setItem('poker-coach-history-v1', JSON.stringify(h)); });
ok(await comp.evaluate(() => window.__pokerSync.syncNow()) === 'pushed', 'computer change pushed');
ok((await raw('GET', '/api/meta', null, TOK)).rev === 2, 'server rev 2');
const compPlay = await play(comp);
await Promise.all([phone.waitForEvent('load'), phone.evaluate(() => window.__pokerSync.syncNow({ mayReload: true }))]);
await phone.waitForSelector('#menuSettings'); await sleep(800);
ok(same(await play(phone), compPlay), 'phone pulled the computer\'s change and reloaded');

// 5. stale push refused
ok((await raw('PUT', '/api/snapshot', { baseRev: 1, stores: { x: 'y' }, device: 't' }, TOK)).status === 409, 'stale push (baseRev 1 vs rev 2) refused with 409');

// 6. both change -> conflict; keep this device -> profile = computer copy
await phone.evaluate(() => localStorage.setItem('pc-phone-edit', '1'));
ok(await phone.evaluate(() => window.__pokerSync.syncNow()) === 'pushed', 'phone edit pushed (rev 3)');
await comp.evaluate(() => localStorage.setItem('pc-comp-edit', '1'));
ok(await comp.evaluate(() => window.__pokerSync.syncNow({ mayReload: false })) === 'pending' && (await comp.evaluate(() => window.__pokerSync.pendingAction().kind)) === 'conflict', 'both changed -> conflict, nothing overwritten');
ok(await comp.isVisible('#syncBar'), 'conflict bar shows on the computer');
await comp.screenshot({ path: path.join(shots, '4-computer-conflict-bar.png') });
ok(await comp.evaluate(() => window.__pokerSync.keepThisDevice()) === 'pushed', 'keep this device -> pushed');
cur = await raw('GET', '/api/snapshot', null, TOK);
ok(cur.rev === 4 && cur.stores['pc-comp-edit'] === '1' && !cur.stores['pc-phone-edit'], 'profile now = computer copy; phone copy (rev 3) is in history');

// 7. phone untouched since rev 3, but user has tapped: pull becomes a Load bar, not a surprise reload
await phone.mouse.click(5, 5); await sleep(200);
ok(await phone.evaluate(() => window.__pokerSync.syncNow()) === 'pending', 'after a tap, newer data waits for him');
await sleep(200); ok(await phone.isVisible('#syncBar'), 'Load bar visible on the phone');
await phone.screenshot({ path: path.join(shots, '5-phone-load-bar.png') });
await phone.evaluate(() => localStorage.setItem('pc-unsynced-edit', '1'));
await Promise.all([phone.waitForEvent('load'), phone.click('#syncBar [data-sync=load]')]);
await phone.waitForSelector('#menuSettings'); await sleep(500);
ok((await play(phone))['pc-comp-edit'] === '1', 'Load it pulled the profile');
ok(fs.readdirSync(path.join(dir, 'profiles/levi/history')).some(f => f.includes('stash-replaced-by-load')), 'his unsynced edit was kept on the server before Load replaced it');

// 8. server down: app boots and plays, status says offline, then recovers
sp.kill(); await sleep(300);
await phone.reload(); await phone.waitForSelector('#menuSettings'); await sleep(1200);
ok(await phone.evaluate(() => window.__pokerSync.syncNow()) === 'error' && (await st(phone)).lastError === 'offline', 'server down: sync reports offline, app still boots');
await openData(phone);
ok(/Can't reach your account right now\. Your play is saved on this phone/.test(await phone.textContent('#syncBox')) && !/BigOma|Tailscale/.test(await phone.textContent('#syncBox')), 'offline: Your data says it can\'t reach the account, play saved on this phone');
await phone.screenshot({ path: path.join(shots, '6-phone-offline.png') });
await closePanel(phone);
await phone.evaluate(() => localStorage.setItem('pc-offline-edit', '1'));
await startSync();
ok(await phone.evaluate(() => window.__pokerSync.syncNow()) === 'pushed', 'server back: offline edit pushed');

// 9. sign out keeps play on the device, removes token
await openData(phone); await phone.click('[data-s=out]'); await phone.waitForSelector('[data-sync-state=signed-out]'); await phone.click('[data-s=open]');
ok(!(await st(phone)).token && (await play(phone))['pc-offline-edit'] === '1', 'sign out: token gone, play stays');
// 10. signing in after boot starts the 20 s auto-sync without a reload
await phone.fill('#syncUser', 'levi'); await phone.fill('#syncPass', 'correct horse'); await phone.click('[data-s=in]');
await phone.waitForSelector('[data-sync-state=first]', { timeout: 15000 }); // his play here + play in the profile -> asks again
await phone.click('[data-s=device]'); await phone.waitForSelector('[data-sync-state=ok]', { timeout: 15000 });
const r0 = (await raw('GET', '/api/meta', null, TOK)).rev;
await phone.evaluate(() => localStorage.setItem('pc-tick-edit', '1'));
await sleep(23000);
ok((await raw('GET', '/api/meta', null, TOK)).rev === r0 + 1 && (await raw('GET', '/api/snapshot', null, TOK)).stores['pc-tick-edit'] === '1', 'auto-sync pushed an edit within one tick after an in-app sign-in');
// layout: nothing clipped at phone width
const clip = await phone.evaluate(() => [...document.querySelectorAll('#panel button, #panel input, #panel .f-line')].filter(e => e.offsetParent).some(e => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }));
ok(!clip, 'no clipping in Your data at 430 px');

ok(!phone.errs.length && !comp.errs.length, 'no page errors ' + JSON.stringify([...phone.errs, ...comp.errs]).slice(0, 300));
await br.close(); web.close?.(); sp.kill(); fs.rmSync(dir, { recursive: true, force: true });
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
