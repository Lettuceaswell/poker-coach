// I-531 account gate test. node tools/account-test.mjs [--shots dir]
// The gate (js/account.js) on a temp server/sync-server.js: a name before the first hand, the five-word key,
// registration, a taken name, offline signup that registers later, and "I already have an account".
import fs from 'fs'; import path from 'path'; import os from 'os'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
import { makeKey, WORDS, normKey, nameOk, gateNeeded, hasAccount } from '../js/account.js';
import { saveLogRows } from '../js/sync.js';
import { startServer, launch, sleep } from './score/v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const si = process.argv.indexOf('--shots'); const shots = si > 0 ? process.argv[si + 1] : path.join(here, '../shots/account'); fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };

// ---- pure ----
ok(new Set(WORDS).size === WORDS.length && WORDS.length >= 256, `wordlist: ${WORDS.length} unique words (5 words >= 40 bits)`);
{ const k = makeKey(); ok(k.split(' ').length === 5 && k.split(' ').every(w => WORDS.includes(w)), 'key: five list words'); }
ok(normKey('  Ace,  Bear-bell\tBEAN  barn ') === 'ace bear bell bean barn', 'key typed loosely still matches');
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
const sp = spawn(process.execPath, [path.join(here, '../server/sync-server.js')], { env: { ...process.env, POKER_SYNC_DIR: dir, POKER_SYNC_PORT: String(PORT), POKER_SYNC_SIGNUP: '1' }, stdio: 'ignore' });
for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok) break; } catch (e) { /* not yet */ } await sleep(100); }
const SRV = `http://127.0.0.1:${PORT}/poker-sync`, DEAD = 'http://127.0.0.1:9/poker-sync';

const web = await startServer(path.join(here, '..')), br = await launch();
const mk = async (vp, srv, seed) => {
  const ctx = await br.newContext({ viewport: vp, deviceScaleFactor: 2 });
  await ctx.addInitScript(([s, sd]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('pc-sync-v1', JSON.stringify({ server: s })); for (const [k, v] of Object.entries(sd || {})) localStorage.setItem(k, v); } }, [srv, seed]);
  const p = await ctx.newPage(); p.setDefaultTimeout(10000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(web.origin + '/?gate'); await p.waitForSelector('#acctGate form');
  return p;
};
const st = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('pc-sync-v1') || '{}'));
const PHONE = { width: 390, height: 844 }, DESK = { width: 1280, height: 800 };

// 1. new player: name -> key -> placement
const a = await mk(PHONE, SRV);
ok(await a.locator('#acctGate').isVisible() && await a.evaluate(() => document.documentElement.classList.contains('acct-open')), 'gate covers Home on first open');
await a.screenshot({ path: path.join(shots, 'gate-name-phone.png') });
await a.fill('#acctName', 'x'); await a.click('#acctGate .acct-go'); await sleep(200);
ok(/2 to 32/.test(await a.textContent('#acctGate .acct-msg')), 'a one-letter name is refused in plain words');
await a.fill('#acctName', '  Levi '); await a.click('#acctGate .acct-go');
await a.waitForSelector('[data-acct="key"]');
const s1 = await st(a), words = await a.$$eval('.acct-key-words span', els => els.map(e => e.textContent));
ok(s1.user === 'levi' && s1.token && !s1.pendingSignup && words.join(' ') === s1.pass && words.length === 5, 'account made on the server; key shown is the stored key');
ok(await a.getAttribute('[data-acct-where]', 'data-acct-where') === 'ok', 'says it is saved on the server');
await a.screenshot({ path: path.join(shots, 'gate-key-phone.png') });
await a.click('#acctGate .acct-go'); await sleep(800);
ok(!(await a.$('#acctGate')) && !(await a.evaluate(() => document.documentElement.classList.contains('acct-open'))), 'Deal me in closes the gate');
ok(await a.evaluate(() => document.querySelector('#panel.on') && /Placement/i.test(document.querySelector('#panel').textContent)), 'a new player goes straight into placement');
await a.screenshot({ path: path.join(shots, 'after-deal-me-in-phone.png') });
await a.reload(); await sleep(800);
ok(!(await a.$('#acctGate')), 'reload: no gate once the account exists');

// 2. same name on another device -> taken
const b = await mk(DESK, SRV);
await b.screenshot({ path: path.join(shots, 'gate-name-desktop.png') });
await b.fill('#acctName', 'levi'); await b.click('#acctGate .acct-go'); await sleep(1500);
ok(/taken/.test(await b.textContent('#acctGate .acct-msg')) && !(await st(b)).user, 'a taken name is refused and nothing is kept');

// 3. "I already have an account" with the key typed loosely
await b.click('[data-acct-have]');
await b.fill('#acctName', 'Levi'); await b.fill('#acctKey', 'wrong words here now ok'); await b.click('#acctGate .acct-go'); await sleep(1200);
ok(/Wrong name or key/.test(await b.textContent('#acctGate .acct-msg')), 'wrong key: plain message');
await b.fill('#acctName', 'Levi'); await b.fill('#acctKey', words.map(w => w.toUpperCase()).join(', '));
await b.screenshot({ path: path.join(shots, 'gate-have-desktop.png') });
await b.click('#acctGate .acct-go'); await sleep(2500);
const s2 = await st(b);
ok(s2.user === 'levi' && s2.token && s2.pass === words.join(' '), 'signs in on a second device with the five words');
ok(!(await b.$('#acctGate')), 'gate gone after sign-in');

// 4. offline: account kept locally, registers when the server is back
const c = await mk(PHONE, DEAD);
await c.fill('#acctName', 'road.trip'); await c.click('#acctGate .acct-go'); await c.waitForSelector('[data-acct="key"]', { timeout: 15000 });
ok(await c.getAttribute('[data-acct-where]', 'data-acct-where') === 'offline' && (await st(c)).pendingSignup === true, 'offline: key shown, account waits on the device');
await c.screenshot({ path: path.join(shots, 'gate-key-offline-phone.png') });
await c.click('#acctGate .acct-go'); await sleep(500);
await c.evaluate((s) => { const o = JSON.parse(localStorage.getItem('pc-sync-v1')); o.server = s; localStorage.setItem('pc-sync-v1', JSON.stringify(o)); }, SRV);
await c.evaluate(() => window.__pokerSync.syncNow({ mayReload: false })); await sleep(500);
const s3 = await st(c);
ok(s3.token && !s3.pendingSignup && s3.user === 'road.trip', 'pending account registers on the next sync');
ok((await (await fetch(SRV + '/api/meta', { headers: { Authorization: 'Bearer ' + s3.token } })).json()).rev >= 1, 'its play went up after registering');

// 5. Your data shows the key
await c.click('#panelBack').catch(() => {}); await sleep(400);
await c.click('#menuSettings'); await sleep(400); await c.click('#menuData'); await c.waitForSelector('#syncBox .sync-box'); await sleep(400);
await c.click('#syncBox [data-s=key]'); await sleep(400);
ok((await c.$$eval('#syncBox .acct-key-words span', els => els.map(e => e.textContent).join(' '))) === s3.pass, 'Gear -> Your data -> Show my key');
await c.screenshot({ path: path.join(shots, 'yourdata-key-phone.png') });
await c.evaluate(() => { const j = JSON.parse(localStorage.getItem('pc-club-v1') || '{"v":1,"hands":[],"leaks":{}}'); j.hands = (j.hands || []).concat(Array.from({ length: 7 }, (_, i) => ({ no: 900 + i, mode: 'clubwpt', decisions: [] }))); localStorage.setItem('pc-club-v1', JSON.stringify(j)); });
await c.evaluate(() => window.__pokerSync.syncNow({ mayReload: false })); await sleep(400);
await c.click('#panelBack').catch(() => {}); await sleep(300);
await c.click('#menuSettings'); await sleep(400); await c.click('#menuData'); await c.waitForSelector('#syncBox [data-save-log]'); 
await c.click('#syncBox [data-save-log] summary'); await sleep(300);
const sl = await c.$$eval('.save-log-list li', els => els.map(e => e.textContent));
ok(sl.length >= 2 && /\+7 ClubWPT hands/.test(sl[0]), `Save log lists the server's copies with what changed (${sl[0]})`);
await c.locator('[data-save-log]').scrollIntoViewIfNeeded(); await c.screenshot({ path: path.join(shots, 'yourdata-savelog-phone.png') });

for (const [n, p] of [['a', a], ['b', b], ['c', c]]) ok(!p.errs.length, `no page errors (${n}) ${p.errs.join(' | ')}`);
await br.close(); web.close?.(); sp.kill(); fs.rmSync(dir, { recursive: true, force: true });
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
