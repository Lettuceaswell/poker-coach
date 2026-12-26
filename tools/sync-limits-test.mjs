// Public-server limits test (2026-12-18, Funnel). node tools/sync-limits-test.mjs
// A temp server/sync-server.js with tiny limits: sign-ups per IP, account cap, request rate, profile quota, device cap.
import fs from 'fs'; import path from 'path'; import os from 'os'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
let nextPort = 0;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const start = async (env) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'poker-limits-')), port = 3260 + (nextPort++) + (process.pid % 7) * 3;
  const sp = spawn(process.execPath, [path.join(here, '../server/sync-server.js')], { env: { ...process.env, POKER_SYNC_DIR: dir, POKER_SYNC_PORT: String(port), POKER_SYNC_MIN_FREE_GB: '0', POKER_SYNC_SIGNUP: '1', ...env }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok) break; } catch (e) { /* not yet */ } await sleep(100); }
  const call = async (m, p, b, { tok, ip = '1.1.1.1' } = {}) => { const r = await fetch(`http://127.0.0.1:${port}/poker-sync${p}`, { method: m, headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip, ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: b ? JSON.stringify(b) : undefined }); return { status: r.status, h: r.headers, ...(await r.json().catch(() => ({}))) }; };
  return { call, dir, stop: () => { sp.kill(); fs.rmSync(dir, { recursive: true, force: true }); } };
};

{ const S = await start({ POKER_SYNC_SIGNUPS_PER_IP: '2', POKER_SYNC_MAX_ACCOUNTS: '3' });
  const su = (u, ip) => S.call('POST', '/api/signup', { user: u, pass: 'password1', device: 't' }, { ip });
  ok((await su('a1', '9.9.9.1')).status === 200 && (await su('a2', '9.9.9.1')).status === 200, 'two sign-ups from one IP are fine');
  ok((await su('a3', '9.9.9.1')).status === 429, 'a third sign-up from the same IP in a day is refused');
  ok((await su('b1', '9.9.9.2')).status === 200, 'another IP can still sign up');
  const full = await su('c1', '9.9.9.3');
  ok(full.status === 403 && /full/.test(full.error), 'the account cap refuses new accounts in plain words');
  ok((await S.call('POST', '/api/signup', { user: 'd1', pass: 'x'.repeat(201) }, { ip: '9.9.9.4' })).status === 400, 'an absurd password is refused');
  const h = await S.call('GET', '/api/health');
  ok(h.h.get('x-content-type-options') === 'nosniff', 'nosniff header');
  S.stop(); }

{ const S = await start({ POKER_SYNC_REQS_PER_IP: '20' });
  let last = 0; for (let i = 0; i < 25; i++) last = (await S.call('GET', '/api/health', null, { ip: '7.7.7.7' })).status;
  ok(last === 429, 'too many requests from one IP -> 429');
  ok((await S.call('GET', '/api/health', null, { ip: '7.7.7.8' })).status === 200, 'other IPs are not affected');
  S.stop(); }

{ const S = await start({ POKER_SYNC_QUOTA_MB: '1' });
  const r = await S.call('POST', '/api/signup', { user: 'qq', pass: 'password1', device: 't' }); if (!r.token) console.log('signup', r);
  let rev = 0; const big = 'x'.repeat(300 * 1024);
  for (let i = 0; i < 8; i++) { const w = await S.call('PUT', '/api/snapshot', { baseRev: rev, stores: { k: big + i }, device: 't' }, { tok: r.token }); if (!w.rev) console.log('put', w.status, w.error); rev = w.rev; }
  const bytes = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? bytes(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
  const used = bytes(path.join(S.dir, 'profiles', 'qq'));
  ok(rev === 8 && used <= 1024 * 1024, `a profile stays under its quota (${Math.round(used / 1024)} KB of 1024), every save accepted`);
  ok((await S.call('GET', '/api/snapshot', null, { tok: r.token })).stores.k.endsWith('7'), 'the newest copy is never dropped');
  let tok = ''; for (let i = 0; i < 22; i++) tok = (await S.call('POST', '/api/login', { user: 'qq', pass: 'password1', device: 'd' + i }, { ip: '5.5.5.' + i })).token;
  const acc = JSON.parse(fs.readFileSync(path.join(S.dir, 'accounts.json'), 'utf8'));
  ok(Object.keys(acc.users.qq.tokens).length === 20 && (await S.call('GET', '/api/meta', null, { tok })).status === 200, 'at most 20 devices signed in; the newest works');
  ok((await S.call('GET', '/api/meta', null, { tok: r.token })).status === 401, 'the oldest device was signed out');
  S.stop(); }
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
