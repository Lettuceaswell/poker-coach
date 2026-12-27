// Sign in + sync: one profile on Levi's own PC (server/sync-server.js behind `tailscale serve`) holds a copy of
// everything the app saves. Each device keeps playing from its own localStorage; sync never blocks the app.
// Rule (pure, node-testable in decide()): rev on the server + hash of the copy this device last synced.
//   server moved, device didn't  -> pull (apply, reload; or offer a Load bar if he is already using the app)
//   device moved, server didn't  -> push with baseRev (server refuses a stale push)
//   both moved                    -> ask; the copy he drops is kept in server history
//   first sign-in: empty profile -> push; empty device -> pull; both have play -> ask
import { isRetired } from './tab-guard.js';
import { SYNC_KEY, SIDE_KEYS, isDeviceKey, hasPlayData, summaryText } from './backup.js';
import { merge as mergeOpens } from './opens.js';
import { merge as mergeSessions } from './session-log.js';
const SIDE_MERGE = { 'pc-opens-v1': mergeOpens, 'pc-sess-v1': mergeSessions };

export const DEFAULT_SERVER = 'https://bigoma.tailc050cc.ts.net/poker-sync';
const TICK_MS = 20000, QUIET_MS = 300000;
// background work that rewrites the record for minutes (js/regrade.js) says so here: then the tick saves every 5 minutes, not every 20 s,
// so it can't push his restore points out of the server's history. Leaving the app still syncs at once.
let quiet = () => false;
export const setQuiet = (f) => { quiet = f; };

// ---------- pure ----------
export function playStores(storage) {
  const out = {};
  for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (!isDeviceKey(k)) out[k] = storage.getItem(k); }
  return out;
}
// stable 64-bit-ish hash of the play keys (two FNV-1a passes), cheap enough for a few MB every 20 s
// side logs are left out: they travel with the next real change, and never make one
export function hashStores(stores, skip = SIDE_KEYS) {
  let a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995;
  const feed = (s) => { for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995) ^ (b >>> 15); } };
  for (const k of Object.keys(stores).filter(k => !skip.includes(k)).sort()) { feed(k); feed('\u0000'); feed(stores[k]); feed('\u0001'); }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}
// -> 'none' | 'push' | 'pull' | 'conflict' | 'first-ask'
export function decide({ baseRev, baseHash, localHash, remoteRev, localHasPlay }) {
  if (baseRev == null) {
    if (!remoteRev) return 'push';
    if (!localHasPlay) return 'pull';
    return 'first-ask';
  }
  const localChanged = localHash !== baseHash, remoteChanged = remoteRev !== baseRev;
  if (!localChanged && !remoteChanged) return 'none';
  if (localChanged && !remoteChanged) return 'push';
  if (!localChanged && remoteChanged) return 'pull';
  return 'conflict';
}
// join: this device was already on this profile, so its side logs are his too and are merged in, not dropped
export function replaceStores(storage, stores, { join = false } = {}) {
  const before = playStores(storage);
  if (join) { stores = { ...stores }; for (const k of SIDE_KEYS) if (before[k]) stores[k] = stores[k] ? SIDE_MERGE[k](before[k], stores[k]) : before[k]; }
  try {
    for (const k of Object.keys(before)) storage.removeItem(k);
    for (const k of Object.keys(stores)) if (!isDeviceKey(k)) storage.setItem(k, stores[k]); // an older copy may still hold device or foreign keys
    return true;
  } catch (e) {
    try { for (const k of Object.keys(playStores(storage))) storage.removeItem(k); for (const k in before) storage.setItem(k, before[k]); } catch (e2) { /* nothing more */ }
    return false;
  }
}
export function deviceName(ua = (typeof navigator !== 'undefined' ? navigator.userAgent : '')) {
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua)) return 'iPad';
  if (/Android/.test(ua)) return 'Android phone';
  if (/Macintosh/.test(ua)) return 'Mac';
  if (/Windows/.test(ua)) return 'Windows computer';
  if (/Linux/.test(ua)) return 'Linux computer';
  return 'device';
}

// ---------- state ----------
const ls = () => localStorage;
export function getState() { try { return JSON.parse(ls().getItem(SYNC_KEY) || 'null') || {}; } catch (e) { return {}; } }
function setState(patch) { const s = { ...getState(), ...patch }; try { ls().setItem(SYNC_KEY, JSON.stringify(s)); } catch (e) { /* full */ } return s; }
// v173: playStores stopped counting the console's notes and other pages' keys. A device whose saved hash was made the old way, and that has not
// changed since, gets the new hash once, so the update itself never reads as "this device changed" (which could end in a false conflict).
const OLD_DEVICE_KEYS = ['pc-backup-v1', SYNC_KEY, 'pc-sync-show', 'pc-a2hs-v1', 'pc-backup-nudge-v1'];
// v179 (hashV 3): the same step for the side logs, which stopped counting too.
export function migrateHash(storage) {
  let st; try { st = JSON.parse(storage.getItem(SYNC_KEY) || 'null'); } catch (e) { return false; }
  if (!st || !st.baseHash || st.hashV === 3) return false;
  let old = {}; if (st.hashV === 2) old = playStores(storage); else for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (!OLD_DEVICE_KEYS.includes(k)) old[k] = storage.getItem(k); }
  delete old['pc-sess-v1']; // new with v179: no saved hash ever held it
  const variants = [old]; // this visit's own open is already logged by the time this runs: also try the copy from just before it
  try { const o = JSON.parse(old['pc-opens-v1']); if (o.t.length) { const was = { ...old }; if (o.t.length > 1) was['pc-opens-v1'] = JSON.stringify({ ...o, t: o.t.slice(0, -1) }); else delete was['pc-opens-v1']; variants.push(was); } } catch (e) { /* no opens yet */ }
  const same = variants.some(v => hashStores(v, []) === st.baseHash);
  try { storage.setItem(SYNC_KEY, JSON.stringify({ ...st, hashV: 3, ...(same ? { baseHash: hashStores(playStores(storage)) } : {}) })); } catch (e) { /* full */ }
  return same;
}
if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') migrateHash(localStorage); // at load, before any screen paints
const signedIn = () => !!getState().token;
const server = () => (getState().server || DEFAULT_SERVER).replace(/\/+$/, '');

async function api(method, p, bodyObj, { srv, token, timeout = 15000 } = {}) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const headers = { 'Content-Type': 'application/json' };
    const tok = token === undefined ? getState().token : token;
    if (tok) headers.Authorization = 'Bearer ' + tok;
    const r = await fetch((srv || server()) + p, { method, headers, body: bodyObj ? JSON.stringify(bodyObj) : undefined, signal: ctl.signal, cache: 'no-store' });
    let j = {}; try { j = await r.json(); } catch (e) { /* empty */ }
    return { status: r.status, ok: r.ok, ...j };
  } catch (e) {
    return { status: 0, ok: false, error: 'offline' };
  } finally { clearTimeout(t); }
}

// ---------- engine ----------
let busy = false, interacted = false, started = false, pending = null; // pending = {kind:'pull'|'conflict', remote}
const listeners = new Set();
const emit = () => listeners.forEach(f => { try { f(); } catch (e) { /* ignore */ } });
export const onChange = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const pendingAction = () => pending;

function markSynced(rev, stores, extra = {}) {
  setState({ baseRev: rev, baseHash: hashStores(stores), hashV: 3, lastSync: new Date().toISOString(), lastError: '', ...extra });
}
async function push(baseRev) {
  const stores = playStores(ls());
  const r = await api('PUT', '/api/snapshot', { baseRev, stores, device: deviceName() }, { timeout: 60000 });
  if (r.ok) { markSynced(r.rev, stores); return 'pushed'; }
  if (r.status === 409) return 'stale';
  return fail(r);
}
async function pullNow(reload = true) {
  const st = getState(), mine = playStores(ls());
  if (st.baseHash && hashStores(mine) !== st.baseHash) // he changed something since the last sync: keep his copy on BigOma first
    await api('POST', '/api/stash', { stores: mine, device: deviceName(), why: 'replaced-by-load' }, { timeout: 60000 });
  const r = await api('GET', '/api/snapshot', null, { timeout: 60000 });
  if (!r.ok) return fail(r);
  if (!replaceStores(ls(), r.stores || {}, { join: st.baseRev != null })) { setState({ lastError: 'This device is out of storage space, so the profile could not be loaded.' }); return 'error'; }
  markSynced(r.rev, playStores(ls()), { lastPullFrom: r.device || '' });
  pending = null;
  if (reload) location.reload();
  return 'pulled';
}
function fail(r) {
  if (r.status === 401) { setState({ token: '', lastError: 'You were signed out. Sign in again in Gear → Your data.' }); }
  else setState({ lastError: r.status === 0 ? 'offline' : (r.error || 'Sync failed.') });
  emit();
  return 'error';
}

// I-531: an account made on the first screen (js/account.js) waits as pendingSignup until the server answers.
// -> {status: 'ok' | 'none' | 'taken' | 'closed' | 'offline' | 'error'}
let registering = null;
export function registerPending(opts = {}) { return registering || (registering = doRegister(opts).finally(() => { registering = null; })); }
async function doRegister({ timeout = 15000 } = {}) {
  const st = getState();
  if (st.token) return { status: 'ok' };
  if (!st.pendingSignup || !st.user || !st.pass) return { status: 'none' };
  let r = await api('POST', '/api/signup', { user: st.user, pass: st.pass, device: deviceName() }, { token: '', timeout });
  if (r.status === 409 || r.status === 403) { // the name may already be his: a retry after an answer that got lost
    const l = await api('POST', '/api/login', { user: st.user, pass: st.pass, device: deviceName() }, { token: '', timeout });
    if (l.ok) r = l;
    else if (r.status === 409) { setState({ lastError: 'taken' }); emit(); return { status: 'taken' }; }
  }
  if (r.ok) { setState({ token: r.token, user: r.user, pass: '', pendingSignup: false, localOnly: false, baseRev: null, baseHash: '', lastError: '', registered: new Date().toISOString() }); emit(); return { status: 'ok' }; } // the server has it: forget the password here
  if (r.status === 403) { setState({ lastError: 'closed' }); emit(); return { status: 'closed' }; }
  setState({ lastError: r.status === 0 ? 'offline' : (r.error || 'Sync failed.') }); emit();
  return { status: r.status === 0 ? 'offline' : 'error' };
}

// I-516 Save Log rows: items newest first -> [{when, what, diff, kind}]; diff is against the next older save
const SL_PARTS = [['club', 'ClubWPT hand'], ['sixMax', '6-max hand'], ['drills', 'drill answer']];
export function saveLogRows(items, now = new Date()) {
  const day = (d) => d.toDateString(), yest = new Date(now.getTime() - 864e5);
  return items.map((it, i) => {
    const d = new Date(it.at), t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const when = day(d) === day(now) ? `Today ${t}` : day(d) === day(yest) ? `Yesterday ${t}` : `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${t}`;
    const dev = String(it.device || '').split(' · ')[0] || 'a device';
    const what = it.kind === 'current' ? `Saved from ${dev}` : `Kept before ${dev} was replaced`;
    const prev = items.slice(i + 1).find(x => x.kind === 'current'), sm = it.summary || {}, ps = prev && prev.summary;
    let diff = '';
    if (it.kind !== 'current') diff = summaryText(sm);
    else if (!ps) diff = summaryText(sm);
    else diff = SL_PARTS.map(([k, w]) => { const n = (sm[k] || 0) - (ps[k] || 0); return n ? `${n > 0 ? '+' : '−'}${Math.abs(n)} ${w}${Math.abs(n) === 1 ? '' : 's'}` : ''; }).filter(Boolean).join(', ') || 'no new hands';
    return { when, what, diff, kind: it.kind };
  });
}

// one pass; returns what happened
export async function syncNow({ mayReload = !interacted } = {}) {
  if (isRetired()) return 'retired'; // another tab is the live one (js/tab-guard.js)
  if (busy) return 'skip';
  if (!signedIn()) {
    if (!getState().pendingSignup) return 'skip';
    if ((await registerPending()).status !== 'ok') return 'skip';
  }
  busy = true;
  try {
    for (let tries = 0; tries < 3; tries++) {
      const meta = await api('GET', '/api/meta');
      if (!meta.ok) return fail(meta);
      const st = getState();
      const stores = playStores(ls());
      const what = decide({ baseRev: st.baseRev, baseHash: st.baseHash, localHash: hashStores(stores), remoteRev: meta.rev, localHasPlay: hasPlayData(ls()) });
      if (what === 'none') { setState({ lastSync: new Date().toISOString(), lastError: '' }); pending = null; return 'none'; }
      if (what === 'push') { const p = await push(st.baseRev == null ? meta.rev : st.baseRev); if (p === 'stale') continue; return p; }
      if (what === 'pull') {
        // auto-reload at most once per 2 min, so two open devices can never bounce reloads off each other
        const recent = st.lastAutoPull && Date.now() - new Date(st.lastAutoPull) < 120000;
        if (mayReload && !recent) { setState({ lastAutoPull: new Date().toISOString() }); return await pullNow(true); }
        pending = { kind: 'pull', remote: meta }; return 'pending';
      }
      pending = { kind: what === 'first-ask' ? 'first' : 'conflict', remote: meta };
      return 'pending';
    }
    return 'stale';
  } finally { busy = false; emit(); }
}

// his choice when both sides have play
export async function keepThisDevice() {
  const meta = await api('GET', '/api/meta'); if (!meta.ok) return fail(meta);
  pending = null;
  const r = await push(meta.rev); emit(); return r; // the profile's previous copy stays in server history
}
export async function useProfile() {
  await api('POST', '/api/stash', { stores: playStores(ls()), device: deviceName(), why: 'replaced-by-profile' }, { timeout: 60000 });
  return pullNow(true);
}

const offline = () => `Can't reach your account right now. Your play is saved on this ${/phone/i.test(deviceName()) ? 'phone' : deviceName() === 'iPad' ? 'iPad' : 'computer'} and will sync later.`;
export async function signIn(user, pass, { create = false, srv } = {}) {
  const base = (srv || server()).replace(/\/+$/, '');
  const r = await api('POST', create ? '/api/signup' : '/api/login', { user, pass, device: deviceName() }, { srv: base, token: '' });
  if (!r.ok) return { ok: false, error: r.status === 0 ? offline() : r.status === 401 ? 'Wrong name or password.' : (r.error || 'Sign-in failed.') };
  setState({ server: base === DEFAULT_SERVER ? '' : base, token: r.token, user: r.user, baseRev: null, baseHash: '', lastError: '', pendingSignup: false, localOnly: false });
  const res = await syncNow({ mayReload: true });
  return { ok: true, result: res };
}
export async function signOut() {
  await api('POST', '/api/logout', null, { timeout: 5000 });
  const s = getState();
  setState({ token: '', user: '', pass: '', pendingSignup: false, localOnly: false, baseRev: null, baseHash: '', lastSync: '', lastError: '', server: s.server || '' });
  pending = null; emit();
}
export async function health(srv) { return api('GET', '/api/health', null, { srv: (srv || server()).replace(/\/+$/, ''), token: '', timeout: 8000 }); }

// ---------- boot ----------
export function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  window.__pokerSync = { syncNow, decide, hashStores, getState, pendingAction, keepThisDevice, useProfile, registerPending };
  const mark = () => { interacted = true; };
  window.addEventListener('pointerdown', mark, { once: true, capture: true });
  window.addEventListener('keydown', mark, { once: true, capture: true });
  setTimeout(() => syncNow(), 300);
  setInterval(() => { if (document.visibilityState === 'visible' && !(quiet() && Date.now() - new Date(getState().lastSync || 0) < QUIET_MS)) syncNow(); }, TICK_MS);
  document.addEventListener('visibilitychange', () => syncNow({ mayReload: false }));
  onChange(paintBar);
}

// small bar at the top when there is something to choose (not shown while the Your data panel handles it)
function paintBar() {
  let bar = document.getElementById('syncBar');
  if (!pending || document.getElementById('syncBox')) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'syncBar'; bar.className = 'sync-bar'; bar.setAttribute('role', 'status'); document.body.appendChild(bar); }
  const from = pending.remote && pending.remote.device ? ` from your ${esc(pending.remote.device)}` : '';
  if (pending.kind === 'pull') {
    bar.innerHTML = `<span>Newer play${from} is ready.</span><button class="btn" data-sync="load">Load it</button>`;
  } else {
    bar.innerHTML = `<span>This device and your profile both changed.</span><button class="btn" data-sync="open">Choose</button>`;
  }
  bar.querySelector('[data-sync=load]')?.addEventListener('click', () => pullNow(true));
  bar.querySelector('[data-sync=open]')?.addEventListener('click', () => document.getElementById('menuData')?.click());
}
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ago = (iso) => {
  if (!iso) return 'never';
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return 'just now'; if (s < 3600) return `${Math.round(s / 60)} min ago`; if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString();
};

// ---------- the Profile block inside Gear → Your data ----------
export function renderProfile(box) {
  let off = null, wantsIn = false; // B-054: signed out = one quiet line until he taps Sign in; no probe, no error before that
  const paint = () => {
    if (!box.isConnected) { off && off(); return; }
    const st = getState();
    if (!st.token && st.user && (st.pendingSignup || st.localOnly)) return paintLocal(st);
    if (!st.token) return paintSignedOut();
    const err = st.lastError === 'offline' ? offline() : esc(st.lastError || '');
    let choice = '';
    if (pending && pending.kind === 'pull') {
      choice = `<p class="f-lead">Newer play${pending.remote.device ? ` from your ${esc(pending.remote.device)}` : ''} is ready.</p><button class="btn wide f-btn primary" data-s="load">Load it</button>`;
    } else if (pending) {
      const first = pending.kind === 'first';
      choice = `<p class="f-lead">${first ? 'Your profile already has play in it, and so does this device.' : 'This device and your profile both changed since the last sync.'} Which copy do you want to keep? The other one is kept in your account, not lost.</p>
        <button class="btn wide f-btn" data-s="profile">Use my profile${pending.remote.device ? ` (last from ${esc(pending.remote.device)})` : ''}</button>
        <button class="btn wide f-btn" data-s="device">Keep this device's play</button>`;
    }
    box.innerHTML = `<div class="sync-box" data-sync-state="${pending ? pending.kind : st.lastError ? 'error' : 'ok'}">
      <div class="f-line"><b>Signed in as ${esc(st.user)}</b></div>
      <div class="f-line dim" id="syncWhen">Last synced: ${ago(st.lastSync)}</div>
      ${err ? `<div class="f-line bad">${err}</div>` : ''}
      ${choice}
      <button class="btn wide f-btn" data-s="now">Sync now</button>
      <div data-s-history></div>
      <button class="btn wide f-btn" data-s="out">Sign out</button></div>`;
    const on = (k, f) => box.querySelector(`[data-s=${k}]`)?.addEventListener('click', f);
    on('now', async () => { box.querySelector('#syncWhen').textContent = 'Syncing…'; await syncNow({ mayReload: false }); paint(); });
    on('load', () => pullNow(true));
    on('profile', () => useProfile());
    on('device', async () => { await keepThisDevice(); paint(); });
    on('out', async () => { await signOut(); paint(); });
    paintHistory(box.querySelector('[data-s-history]'));
  };
  // I-516 Save Log: every copy your server keeps, newest first, with what changed since the one before. Read-only.
  const paintHistory = async (el) => {
    if (!el) return;
    const r = await api('GET', '/api/history', null, { timeout: 8000 });
    if (!el.isConnected || !r.ok || !Array.isArray(r.items) || !r.items.length) return;
    el.innerHTML = `<details class="save-log" data-save-log><summary>Save log: ${r.items.length} saved cop${r.items.length === 1 ? 'y' : 'ies'} on your server</summary>
      <ol class="save-log-list">${saveLogRows(r.items).map(x => `<li data-kind="${esc(x.kind)}"><span class="sl-when">${esc(x.when)}</span><span class="sl-what">${esc(x.what)}</span>${x.diff ? `<span class="sl-diff">${esc(x.diff)}</span>` : ''}</li>`).join('')}</ol>
      <div class="f-line dim">Your server keeps the last 30 saves, one a day for 90 days, and a copy of anything a device replaced.</div></details>`;
  };
  const paintLocal = (st) => {
    const why = st.lastError === 'taken' ? 'Someone on your server already has this name. Sign out and pick another.'
      : st.localOnly || st.lastError === 'closed' ? 'Your server takes new players by invite only, so your play stays on this device for now.'
        : `Not on the server yet: this device can't reach it right now. Your play is saved here and goes up by itself the first time it can.`;
    box.innerHTML = `<div class="sync-box" data-sync-state="local">
      <div class="f-line"><b>Your account: ${esc(st.user)}</b></div>
      <div class="f-line dim">${why}</div>
      ${st.localOnly ? '' : '<button class="btn wide f-btn" data-s="try">Try now</button>'}
</div>`;
    box.querySelector('[data-s=try]')?.addEventListener('click', async () => { await syncNow({ mayReload: false }); paint(); });
  };
  const paintSignedOut = async () => {
    const st = getState();
    if (!wantsIn) {
      box.innerHTML = `<div class="sync-box" data-sync-state="signed-out">
        <div class="f-line sync-quiet">Sync is not set up on this device. Your play is saved here.</div>
        <button class="btn wide f-btn" data-s="open">Sign in to sync</button></div>`;
      box.querySelector('[data-s=open]').addEventListener('click', () => { wantsIn = true; paintSignedOut(); box.querySelector('#syncUser')?.focus(); });
      return;
    }
    box.innerHTML = `<div class="sync-box" data-sync-state="signed-out">
      <p class="f-lead">Sign in to keep the same play on your phone and computer.</p>
      <input id="syncUser" class="f-input" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Name" aria-label="Name">
      <input id="syncPass" class="f-input" type="password" autocomplete="current-password" placeholder="Password" aria-label="Password">
      <button class="btn wide f-btn primary" data-s="in">Sign in</button>
      <button class="btn wide f-btn" data-s="create" hidden>Create my profile</button>
      <div class="f-line dim" id="syncMsg" role="status"></div>
      <details class="f-line dim"><summary>Server</summary><input id="syncSrv" class="f-input" spellcheck="false" autocapitalize="none" value="${esc(st.server || DEFAULT_SERVER)}" aria-label="Server address"></details></div>`;
    const $ = (s) => box.querySelector(s);
    const msg = (t, bad) => { $('#syncMsg').textContent = t; $('#syncMsg').classList.toggle('bad', !!bad); };
    const srv = () => $('#syncSrv').value.trim();
    const h = await health(srv());
    if (!box.isConnected || !$('#syncMsg')) return;
    if (!h.ok) msg(offline(), true);
    else if (h.signup) { $('[data-s=create]').hidden = false; if (!h.accounts) msg('No profile yet. Pick a name and password, then tap Create my profile.'); }
    const go = async (create) => {
      const u = $('#syncUser').value, p = $('#syncPass').value;
      if (!u || !p) return msg('Type a name and a password.', true);
      msg(create ? 'Creating…' : 'Signing in…');
      const r = await signIn(u, p, { create, srv: srv() });
      if (!r.ok) return msg(r.error, true);
      paint();
    };
    $('[data-s=in]').addEventListener('click', () => go(false));
    $('[data-s=create]').addEventListener('click', () => go(true));
    $('#syncPass').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(false); });
  };
  off = onChange(paint);
  paint();
  if (signedIn()) syncNow({ mayReload: false });
}
