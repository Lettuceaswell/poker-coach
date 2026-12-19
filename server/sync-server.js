#!/usr/bin/env node
// Poker Coach sync server: one profile = one copy of the app's saved data, shared by every device that signs in.
// No dependencies. Runs on BigOma as a systemd user service behind `tailscale serve` (HTTPS on the tailnet).
// Data and password hashes live in POKER_SYNC_DIR (default ~/.local/share/poker-sync), never in the repo.
//
// API (JSON; mount prefix such as /poker-sync is optional):
//   GET  /api/health                         -> {ok, accounts:boolean, signup:boolean}
//   POST /api/signup {user, pass, device}    -> {token, user}       only while no account exists (or POKER_SYNC_SIGNUP=1)
//   POST /api/login  {user, pass, device}    -> {token, user}
//   POST /api/logout                          (Bearer)
//   GET  /api/meta                            (Bearer) -> {rev, updatedAt, device}
//   GET  /api/snapshot                        (Bearer) -> {rev, updatedAt, device, stores}
//   PUT  /api/snapshot {baseRev, stores, device} (Bearer) -> {rev} | 409 {rev}   rev guard: a stale device can't overwrite
//   POST /api/stash {stores, device, why}     (Bearer) -> {ok}     keeps a device's copy before it is replaced (history only)
//   GET  /api/history                         (Bearer) -> {items: [{at, rev, kind, device, summary}]} newest first (I-516 Save Log; counts only, never the play)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { summarize } from '../js/backup.js';

const PORT = +(process.env.POKER_SYNC_PORT || 3200);
const HOST = process.env.POKER_SYNC_HOST || '127.0.0.1';
const DIR = process.env.POKER_SYNC_DIR || path.join(os.homedir(), '.local/share/poker-sync');
const SIGNUP_OPEN = process.env.POKER_SYNC_SIGNUP === '1';
const KEEP = +(process.env.POKER_SYNC_KEEP || 30); // newest revs kept per profile; older revs thin to the last one of each day
const KEEP_DAYS = 90, KEEP_STASH = 100; // stashes (a device's dropped copy) have their own cap, never pushed out by revs
const MAX_BODY = +(process.env.POKER_SYNC_MAX_BODY || 15 * 1024 * 1024);
// Public limits (2026-12-18, Funnel: anyone on the internet can reach this). All tunable by env for tests.
const MAX_ACCOUNTS = +(process.env.POKER_SYNC_MAX_ACCOUNTS || 300);
const SIGNUPS_PER_IP_DAY = +(process.env.POKER_SYNC_SIGNUPS_PER_IP || 5), SIGNUPS_PER_HOUR = +(process.env.POKER_SYNC_SIGNUPS_PER_HOUR || 30);
const REQS_PER_IP_10MIN = +(process.env.POKER_SYNC_REQS_PER_IP || 900); // one device syncs ~30 times in 10 min
const QUOTA = +(process.env.POKER_SYNC_QUOTA_MB || 300) * 1024 * 1024; // per profile, history included
const MIN_FREE = +(process.env.POKER_SYNC_MIN_FREE_GB || 5) * 1024 ** 3; // refuse writes before the disk fills
const MAX_TOKENS = 20; // devices signed in per account; the oldest drops off
const ORIGINS = (process.env.POKER_SYNC_ORIGINS || 'https://lettuceaswell.github.io').split(',').map(s => s.trim()).filter(Boolean);
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/; // tests and local dev

fs.mkdirSync(DIR, { recursive: true, mode: 0o700 });
const ACCOUNTS = path.join(DIR, 'accounts.json');

const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const writeJSON = (f, obj) => { const tmp = f + '.tmp' + process.pid; fs.writeFileSync(tmp, JSON.stringify(obj), { mode: 0o600 }); fs.renameSync(tmp, f); };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const normUser = (u) => String(u || '').trim().toLowerCase();
const okUser = (u) => /^[a-z0-9._-]{2,32}$/.test(u);

let accounts = readJSON(ACCOUNTS, { users: {} }); // users[name] = {salt, hash, tokens:{sha256(token): {device, t}}}
const saveAccounts = () => writeJSON(ACCOUNTS, accounts);
const profileDir = (u) => path.join(DIR, 'profiles', u);
const metaOf = (u) => readJSON(path.join(profileDir(u), 'meta.json'), { rev: 0, updatedAt: '', device: '' });

const hashPass = (pass, salt) => new Promise((res, rej) => crypto.scrypt(pass, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => e ? rej(e) : res(k.toString('hex'))));

// login throttle: per IP and per user, 8 failures -> wait 10 min
const fails = new Map();
const blocked = (k) => { const f = fails.get(k); return f && f.n >= 8 && Date.now() - f.t < 10 * 60e3; };
const fail = (k) => { const f = fails.get(k) || { n: 0, t: 0 }; if (Date.now() - f.t > 10 * 60e3) f.n = 0; f.n++; f.t = Date.now(); fails.set(k, f); };

// rolling counters: key -> [times]
const hits = new Map();
function over(key, max, windowMs) {
  const now = Date.now(), a = (hits.get(key) || []).filter(t => now - t < windowMs);
  if (a.length >= max) { hits.set(key, a); return true; }
  a.push(now); hits.set(key, a); return false;
}
setInterval(() => { const now = Date.now(); for (const [k, a] of hits) if (!a.length || now - a[a.length - 1] > 864e5) hits.delete(k); }, 36e5).unref();
const dirBytes = (d) => { let n = 0; try { for (const e of fs.readdirSync(d, { withFileTypes: true })) n += e.isDirectory() ? dirBytes(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size; } catch (e) { /* none */ } return n; };
function diskFull() { try { const st = fs.statfsSync(DIR); return st.bavail * st.bsize < MIN_FREE; } catch (e) { return false; } }
// keep a profile under its quota: drop its oldest history copies (current.json is never dropped)
function enforceQuota(u) {
  const hd = path.join(profileDir(u), 'history');
  let total = dirBytes(profileDir(u)); if (total <= QUOTA) return true;
  let files = []; try { files = fs.readdirSync(hd).sort(); } catch (e) { return total <= QUOTA; }
  for (const f of files) { if (total <= QUOTA) break; const fp = path.join(hd, f); try { total -= fs.statSync(fp).size; fs.rmSync(fp, { force: true }); sumCache.delete(fp); } catch (e) { /* gone */ } }
  return total <= QUOTA;
}

function newToken(u, device) {
  const token = crypto.randomBytes(32).toString('base64url');
  const rec = accounts.users[u];
  rec.tokens = rec.tokens || {};
  rec.tokens[sha(token)] = { device: String(device || '').slice(0, 60), t: new Date().toISOString() };
  const ks = Object.keys(rec.tokens); if (ks.length > MAX_TOKENS) for (const k of ks.sort((a, b) => String(rec.tokens[a].t).localeCompare(String(rec.tokens[b].t))).slice(0, ks.length - MAX_TOKENS)) delete rec.tokens[k];
  saveAccounts();
  return token;
}
function userOf(req) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  if (!m) return null;
  const h = sha(m[1]);
  for (const [u, rec] of Object.entries(accounts.users)) if (rec.tokens && rec.tokens[h]) return { u, h };
  return null;
}

function validStores(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return false;
  return Object.values(s).every(v => typeof v === 'string');
}
function writeSnapshot(u, stores, device, kind) {
  const d = profileDir(u);
  fs.mkdirSync(path.join(d, 'history'), { recursive: true, mode: 0o700 });
  const now = new Date().toISOString();
  const meta = metaOf(u);
  const body = { stores, device: String(device || '').slice(0, 60), at: now };
  if (kind === 'current') {
    meta.rev += 1; meta.updatedAt = now; meta.device = body.device;
    writeJSON(path.join(d, 'current.json'), { ...body, rev: meta.rev });
    writeJSON(path.join(d, 'meta.json'), meta);
  }
  const tag = kind === 'current' ? `rev${String(meta.rev).padStart(6, '0')}` : `stash-${kind}`;
  writeJSON(path.join(d, 'history', `${now.replace(/[:.]/g, '-')}-${tag}.json`), { ...body, rev: meta.rev, kind });
  pruneHistory(path.join(d, 'history'));
  enforceQuota(u);
  return meta;
}

// I-516 Save Log: what each kept copy held, as counts. Summaries are cached per file (files are write-once).
const sumCache = new Map();
export function historyOf(u) {
  const hd = path.join(profileDir(u), 'history');
  let files = []; try { files = fs.readdirSync(hd).filter(f => f.endsWith('.json')).sort().reverse(); } catch (e) { return []; }
  return files.map(f => {
    const fp = path.join(hd, f);
    if (!sumCache.has(fp)) {
      const j = readJSON(fp, null);
      sumCache.set(fp, j ? { at: j.at, rev: j.rev, kind: j.kind || (/-rev\d+\.json$/.test(f) ? 'current' : 'stash'), device: j.device || '', summary: summarize(j.stores || {}) } : null);
    }
    return sumCache.get(fp);
  }).filter(Boolean);
}

export function pickPrune(files, now = Date.now()) {
  // files: '<iso-ish>-rev000123.json' | '<iso-ish>-stash-why.json', sorted oldest first. -> names to delete
  const revs = files.filter(f => /-rev\d+\.json$/.test(f)), stash = files.filter(f => /-stash-/.test(f));
  const del = stash.slice(0, Math.max(0, stash.length - KEEP_STASH));
  const old = revs.slice(0, Math.max(0, revs.length - KEEP)), lastOfDay = new Map();
  for (const f of old) lastOfDay.set(f.slice(0, 10), f);
  const keepDays = [...lastOfDay.keys()].sort().slice(-KEEP_DAYS);
  for (const f of old) if (lastOfDay.get(f.slice(0, 10)) !== f || !keepDays.includes(f.slice(0, 10))) del.push(f);
  return del;
}
function pruneHistory(h) { for (const f of pickPrune(fs.readdirSync(h).sort())) { fs.rmSync(path.join(h, f), { force: true }); sumCache.delete(path.join(h, f)); } }

function cors(req, res) {
  const o = req.headers.origin;
  if (o && (ORIGINS.includes(o) || LOCAL_ORIGIN.test(o))) {
    res.setHeader('Access-Control-Allow-Origin', o);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
    res.setHeader('Access-Control-Max-Age', '600');
    if (req.headers['access-control-request-private-network']) res.setHeader('Access-Control-Allow-Private-Network', 'true');
  }
}
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' }); res.end(JSON.stringify(obj)); };
function body(req) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on('data', c => { n += c.length; if (n > MAX_BODY) { reject(Object.assign(new Error('too big'), { code: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(Object.assign(new Error('bad json'), { code: 400 })); } });
    req.on('error', reject);
  });
}

async function handle(req, res) {
  cors(req, res);
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const url = new URL(req.url, 'http://x');
  const p = url.pathname.replace(/^\/poker-sync/, '').replace(/\/+$/, '');
  // behind tailscale serve/funnel the socket is local; the client is the first X-Forwarded-For entry
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (over('r:' + ip, REQS_PER_IP_10MIN, 10 * 60e3)) return send(res, 429, { error: 'Too many requests. Wait a few minutes.' });

  if (p === '/api/health' && req.method === 'GET') {
    const has = Object.keys(accounts.users).length > 0;
    return send(res, 200, { ok: true, accounts: has, signup: SIGNUP_OPEN || !has });
  }
  if ((p === '/api/signup' || p === '/api/login') && req.method === 'POST') {
    const b = await body(req);
    const u = normUser(b.user), pass = String(b.pass || '');
    if (blocked('ip:' + ip) || blocked('u:' + u)) return send(res, 429, { error: 'Too many tries. Wait 10 minutes and try again.' });
    if (!okUser(u)) return send(res, 400, { error: 'Pick a name of 2-32 letters or numbers.' });
    if (p === '/api/signup') {
      if (!(SIGNUP_OPEN || !Object.keys(accounts.users).length)) return send(res, 403, { error: 'This server already has a profile. Sign in instead.' });
      if (accounts.users[u]) return send(res, 409, { error: 'That name is taken. Sign in instead.' });
      if (pass.length < 8) return send(res, 400, { error: 'Use a password of at least 8 characters.' });
      if (pass.length > 200) return send(res, 400, { error: 'That password is too long.' });
      if (Object.keys(accounts.users).length >= MAX_ACCOUNTS) return send(res, 403, { error: 'The server is full right now. Your play is saved on this device.' });
      if (over('s:' + ip, SIGNUPS_PER_IP_DAY, 864e5) || over('s:all', SIGNUPS_PER_HOUR, 36e5)) return send(res, 429, { error: 'Too many new accounts right now. Try again later.' });
      const salt = crypto.randomBytes(16).toString('hex');
      accounts.users[u] = { salt, hash: await hashPass(pass, salt), tokens: {}, created: new Date().toISOString() };
      saveAccounts();
      return send(res, 200, { token: newToken(u, b.device), user: u });
    }
    const rec = accounts.users[u];
    const h = rec ? await hashPass(pass, rec.salt) : await hashPass(pass, 'x'.repeat(32)); // same cost either way
    if (!rec || !crypto.timingSafeEqual(Buffer.from(h, 'hex'), Buffer.from(rec.hash, 'hex'))) {
      fail('ip:' + ip); fail('u:' + u);
      return send(res, 401, { error: 'Wrong name or password.' });
    }
    fails.delete('u:' + u);
    return send(res, 200, { token: newToken(u, b.device), user: u });
  }

  const who = userOf(req);
  if (!who) return send(res, 401, { error: 'Signed out. Sign in again.' });
  const u = who.u;

  if (p === '/api/logout' && req.method === 'POST') {
    delete accounts.users[u].tokens[who.h]; saveAccounts();
    return send(res, 200, { ok: true });
  }
  if (p === '/api/meta' && req.method === 'GET') return send(res, 200, metaOf(u));
  if (p === '/api/snapshot' && req.method === 'GET') {
    const cur = readJSON(path.join(profileDir(u), 'current.json'), null);
    const meta = metaOf(u);
    return send(res, 200, { rev: meta.rev, updatedAt: meta.updatedAt, device: meta.device, stores: cur ? cur.stores : {} });
  }
  if (p === '/api/snapshot' && req.method === 'PUT') {
    const b = await body(req);
    if (!validStores(b.stores)) return send(res, 400, { error: 'Damaged data, not saved.' });
    const meta = metaOf(u);
    if (b.baseRev !== meta.rev) return send(res, 409, { error: 'The profile changed on another device.', rev: meta.rev });
    if (diskFull()) return send(res, 507, { error: 'The server is out of room. Your play is saved on this device.' });
    const m = writeSnapshot(u, b.stores, b.device, 'current');
    return send(res, 200, { rev: m.rev, updatedAt: m.updatedAt });
  }
  if (p === '/api/history' && req.method === 'GET') return send(res, 200, { items: historyOf(u) });
  if (p === '/api/stash' && req.method === 'POST') {
    const b = await body(req);
    if (diskFull()) return send(res, 507, { error: 'The server is out of room.' });
    if (!validStores(b.stores)) return send(res, 400, { error: 'Damaged data, not saved.' });
    writeSnapshot(u, b.stores, b.device, String(b.why || 'replaced').replace(/[^a-z0-9-]/gi, '').slice(0, 30) || 'replaced');
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: 'Not found' });
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) http.createServer((req, res) => {
  handle(req, res).catch(e => { try { send(res, e.code === 413 ? 413 : e.code === 400 ? 400 : 500, { error: e.code === 413 ? 'Too much data.' : e.code === 400 ? 'Bad request.' : 'Server error.' }); } catch (e2) { /* closed */ } });
}).listen(PORT, HOST, () => console.log(`poker-sync on http://${HOST}:${PORT} data ${DIR}`));
