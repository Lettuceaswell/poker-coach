// I-531 account gate test. node tools/account-test.mjs [--shots dir]
// The gate (js/account.js) on a temp server/sync-server.js: a name before the first hand, the five-word key,
// registration, a taken name, offline signup that registers later, and "I already have an account".
import fs from 'fs'; import path from 'path'; import os from 'os'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
import { makeKey, WORDS, normKey, nameOk, gateNeeded, hasAccount } from '../js/account.js';
import { saveLogRows } from '../js/sync.js';
import { homeAll } from './lib/home-all.mjs';
import { startServer, launch, sleep } from './score/v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const si = process.argv.indexOf('--shots'); const shots = si > 0 ? process.argv[si + 1] : path.join(here, '../shots/account'); fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };

// ---- pure ----
ok(new Set(WORDS).size === WORDS.length && WORDS.length >= 256, `wordlist: ${WORDS.length} unique words (5 words >= 40 bits)`);
{ const k = makeKey(); ok(k.split(' ').length === 5 && k.split(' ').every(w => WORDS.includes(w)), 'key: five list words'); }
ok(normKey('  Ace,  Bear-bell\tBEAN  barn ') === 'ace bear bell bean barn', 'key typed loosely still matches');
{ const k = makeKey(); ok(normKey(k.replace(/ /g, '')) === k && normKey(k.toUpperCase().replace(/ /g, '-')) === k, `key typed with no spaces still matches (${k.replace(/ /g, '')})`); }
ok(nameOk('levi') && nameOk('a.b_c-1') && !nameOk('l') && !nameOk('le vi'), 'name rules match the server');
ok(!hasAccount({}) && hasAccount({ user: 'a', token: 't' }) && hasAccount({ user: 'a', pendingSignup: true }) && hasAccount({ user: 'a', localOnly: true }) && !hasAccount({ user: 'a' }), 'hasAccount');
ok(gateNeeded({}, { navigator: {}, location: { search: '' } }) && !gateNeeded({}, { navigator: { webdriver: true }, location: { search: '' } }) && gateNeeded({}, { navigator: { webdriver: true }, location: { search: '?gate' } }), 'gate: real browsers always; test runs only with ?gate');

{ const now = new Date('2026-12-18T20:00:00'), at = (h) => new Date(now.getTime() - h * 36e5).toISOString();
  const rows = saveLogRows([
    { at: at(1), kind: 'current', device: 'iPhone', summary: { club: 46, sixMax: 0, drills: 12 } },
    { at: at(2), kind: 'replaced-by-profile', device: 'Linux computer', summary: { club: 3, sixMax: 0, drills: 0 } },
    { at: at(3), kind: 'current', device: 'iPhone', summary: { club: 12, sixMax: 0, drills: 14 } },
    { at: at(30), kind: 'current', device: 'iPhone', summary: { club: 12, sixMax: 0, drills: 14 } }], now);
  ok(rows[0].diff === '+34 ClubWPT hands, −2 drill answers' && rows[0].when.startsWith('Today'), `save log: diff against the older save (${rows[0].diff})`);
  ok(/Kept before Linux computer/.test(rows[1].what) && rows[1].diff === '3 ClubWPT hands', 'save log: a kept copy says what it held');
  ok(rows[2].diff === 'no new hands' && rows[3].when.startsWith('Yesterday') && rows[3].diff === '12 ClubWPT hands, 14 drill answers', 'save log: no change, and the oldest shows its totals'); }

// ---- server ----
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'poker-acct-test-'));
const PORT = 3280 + (process.pid % 9);
process.on('exit', () => sp.kill()); // a crashed run must not leave its server on the port for the next one
const sp = spawn(process.execPath, [path.join(here, '../server/sync-server.js')], { env: { ...process.env, POKER_SYNC_DIR: dir, POKER_SYNC_PORT: String(PORT), POKER_SYNC_MIN_FREE_GB: '0', POKER_SYNC_SIGNUP: '1' }, stdio: 'ignore' });
for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok) break; } catch (e) { /* not yet */ } await sleep(100); }
const SRV = `http://127.0.0.1:${PORT}/poker-sync`, DEAD = 'http://127.0.0.1:9/poker-sync';

const web = await startServer(path.join(here, '..')), br = homeAll(await launch());
const mk = async (vp, srv, seed) => {
  const ctx = await br.newContext({ viewport: vp, deviceScaleFactor: 2 });
  await ctx.addInitScript(([s, sd]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('pc-sync-v1', JSON.stringify({ server: s })); for (const [k, v] of Object.entries(sd || {})) localStorage.setItem(k, v); } }, [srv, seed]);
  const p = await ctx.newPage(); p.setDefaultTimeout(10000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(web.origin + '/?gate'); await p.waitForSelector('#acctGate form');
  return p;
};
const st = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('pc-sync-v1') || '{}'));
const PHONE = { width: 390, height: 844 }, DESK = { width: 1280, height: 800 };

// 1. new player: name + own password -> straight into placement
const PW = 'my own pass 9';
const a = await mk(PHONE, SRV);
ok(await a.locator('#acctGate').isVisible() && await a.evaluate(() => document.documentElement.classList.contains('acct-open')), 'gate covers Home on first open');
ok(await a.$('#acctName') && (await a.getAttribute('#acctPass', 'autocomplete')) === 'new-password', 'one screen: name + password (password managers offer to save it)');
await a.screenshot({ path: path.join(shots, 'gate-name-phone.png') });
await a.fill('#acctName', 'x'); await a.fill('#acctPass', PW); await a.click('#acctGate .acct-go'); await sleep(200);
ok(/2 to 32/.test(await a.textContent('#acctGate .acct-msg')), 'a one-letter name is refused in plain words');
await a.fill('#acctName', 'levi'); await a.fill('#acctPass', 'short'); await a.click('#acctGate .acct-go'); await sleep(200);
ok(/at least 8/.test(await a.textContent('#acctGate .acct-msg')), 'a short password is refused in plain words');
await a.click('[data-acct-eye]'); ok((await a.getAttribute('#acctPass', 'type')) === 'text', 'Show reveals the password');
await a.fill('#acctName', '  Levi '); await a.fill('#acctPass', PW); await a.click('#acctGate .acct-go'); await sleep(1200);
const s1 = await st(a);
ok(s1.user === 'levi' && s1.token && !s1.pendingSignup && !s1.pass, 'account made on the server; the password is not kept on the device');
ok(!(await a.$('#acctGate')) && !(await a.evaluate(() => document.documentElement.classList.contains('acct-open'))), 'Sit down closes the gate when the server has it');
ok(await a.evaluate(() => document.querySelector('#panel.on') && /Placement/i.test(document.querySelector('#panel').textContent)), 'a new player goes straight into placement');
await a.screenshot({ path: path.join(shots, 'after-sit-down-phone.png') });
await a.reload(); await sleep(800);
ok(!(await a.$('#acctGate')), 'reload: no gate once the account exists');

// 2. same name on another device -> taken
const b = await mk(DESK, SRV);
await b.screenshot({ path: path.join(shots, 'gate-name-desktop.png') });
await b.fill('#acctName', 'levi'); await b.fill('#acctPass', 'another one 1'); await b.click('#acctGate .acct-go'); await sleep(1500);
ok(/taken/.test(await b.textContent('#acctGate .acct-msg')) && !(await st(b)).user, 'a taken name is refused and nothing is kept');

// 3. "I already have an account" with his own password
await b.click('[data-acct-have]');
await b.fill('#acctName', 'Levi'); await b.fill('#acctKey', 'not it at all'); await b.click('#acctGate .acct-go'); await sleep(1200);
ok(/Wrong name or password/.test(await b.textContent('#acctGate .acct-msg')), 'wrong password: plain message that says what to do');
await b.screenshot({ path: path.join(shots, 'gate-have-desktop.png') });
await b.fill('#acctName', 'Levi'); await b.fill('#acctKey', PW); await b.click('#acctGate .acct-go'); await sleep(2500);
const s2 = await st(b);
ok(s2.user === 'levi' && s2.token && !s2.pass, 'signs in on a second device with his password');
ok(!(await b.$('#acctGate')), 'gate gone after sign-in');

// 4. offline: account kept locally, registers when the server is back
const c = await mk(PHONE, DEAD);
await c.fill('#acctName', 'road.trip'); await c.fill('#acctPass', 'roadtrip99'); await c.click('#acctGate .acct-go'); await c.waitForSelector('[data-acct="saved"]', { timeout: 15000 });
ok(await c.getAttribute('[data-acct-where]', 'data-acct-where') === 'offline' && (await st(c)).pendingSignup === true, 'offline: says plainly it is only on this device, account waits');
await c.screenshot({ path: path.join(shots, 'gate-saved-offline-phone.png') });
await c.click('#acctGate .acct-go'); await sleep(500);
await c.evaluate((s) => { const o = JSON.parse(localStorage.getItem('pc-sync-v1')); o.server = s; localStorage.setItem('pc-sync-v1', JSON.stringify(o)); }, SRV);
await c.evaluate(() => window.__pokerSync.syncNow({ mayReload: false })); await sleep(500);
const s3 = await st(c);
ok(s3.token && !s3.pendingSignup && s3.user === 'road.trip' && !s3.pass, 'pending account registers on the next sync, then forgets the password');
ok((await (await fetch(SRV + '/api/meta', { headers: { Authorization: 'Bearer ' + s3.token } })).json()).rev >= 1, 'its play went up after registering');
// 4b. an account made with the old five-word key (v134-v141) still signs in, typed with no spaces
{ const k = makeKey(); const r = await fetch(SRV + '/api/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: 'oldkey', pass: k, device: 't' }) });
  const d = await mk(PHONE, SRV); await d.click('[data-acct-have]'); await d.fill('#acctName', 'oldkey'); await d.fill('#acctKey', k.replace(/ /g, '').toUpperCase()); await d.click('#acctGate .acct-go'); await d.waitForSelector('#acctGate', { state: 'detached', timeout: 10000 }).catch(() => {});
  ok(r.ok && (await st(d)).token && !(await d.$('#acctGate')), 'an old five-word key still signs in, however it is typed'); }

// 5. Save Log
await c.evaluate(() => { const j = JSON.parse(localStorage.getItem('pc-club-v1') || '{"v":1,"hands":[],"leaks":{}}'); j.hands = (j.hands || []).concat(Array.from({ length: 7 }, (_, i) => ({ no: 900 + i, mode: 'clubwpt', decisions: [] }))); localStorage.setItem('pc-club-v1', JSON.stringify(j)); });
await c.evaluate(() => window.__pokerSync.syncNow({ mayReload: false })); await sleep(400);
await c.reload(); await sleep(800); // the placement test is full screen (no Back arrow): a reload lands on Home
await c.click('#menuSettings'); await sleep(400); await c.click('#menuData'); await c.waitForSelector('#syncBox [data-save-log]'); 
await c.click('#syncBox [data-save-log] summary'); await sleep(300);
const sl = await c.$$eval('.save-log-list li', els => els.map(e => e.textContent));
ok(sl.length >= 2 && /\+7 ClubWPT hands/.test(sl[0]), `Save log lists the server's copies with what changed (${sl[0]})`);
await c.locator('[data-save-log]').scrollIntoViewIfNeeded(); await c.screenshot({ path: path.join(shots, 'yourdata-savelog-phone.png') });

for (const [n, p] of [['a', a], ['b', b], ['c', c]]) ok(!p.errs.length, `no page errors (${n}) ${p.errs.join(' | ')}`);
await br.close(); web.close?.(); sp.kill(); fs.rmSync(dir, { recursive: true, force: true });
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
