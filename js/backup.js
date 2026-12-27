// "Back up my play" / Restore. Pure helpers (node-testable) + the "Your data" panel.
// A backup is one JSON file holding the raw string of every localStorage key the app writes (prefixes pc-, poker-coach-, pf-), so a store
// added later can never be missed. Keys of anything else on this origin (browser extensions, other pages) are never copied, sent or wiped.
export const APP = 'poker-coach';
export const VERSION = 1;
export const META_KEY = 'pc-backup-v1'; // {last: ISO time of the last backup}
export const SYNC_KEY = 'pc-sync-v1'; // sign-in + sync state (js/sync.js)
// keys that belong to this device, not to his play: never in a backup or a synced copy, never wiped by a restore or pull
// pc-console-v1 = the desktop console's own per-visit notes: painting Home writes it, so it must never look like play or a change to sync
export const DEVICE_KEYS = [META_KEY, SYNC_KEY, 'pc-sync-show', 'pc-a2hs-v1', 'pc-console-v1'];
// logs of how he uses the app: backed up and synced with his play, but a change here alone is not a change (opening the app on a second
// device is not play), and a pull joins the two devices' logs instead of replacing one (js/sync.js)
export const SIDE_KEYS = ['pc-opens-v1', 'pc-sess-v1'];
const appKey = (k) => /^(pc-|poker-coach-|pf-)/.test(k);
export const isDeviceKey = (k) => DEVICE_KEYS.includes(k) || !appKey(k); // stays on this device

const keysOf = (st) => { const ks = []; for (let i = 0; i < st.length; i++) ks.push(st.key(i)); return ks; };

// ---- the app's play stores: what "has play in it" means for each (B-001) ----
// Every store the app writes, keyed by its localStorage key. has(o) = this parsed store holds his play (a restore or a
// first sync would destroy something). Preferences (settings, key bindings) are not play. Any OTHER key with the app's
// prefixes (pc-, poker-coach-, pf-) counts as play when present, so a store added later can never be skipped silently.
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const n0 = (a) => (Array.isArray(a) ? a.length : 0) > 0;
const k0 = (o) => isObj(o) && Object.keys(o).length > 0;
const num = (x) => typeof x === 'number' && x > 0;
export const PREF_KEYS = ['poker-coach-v1', 'poker-coach-keys-v1', 'poker-coach-keyopts-v1'];
export const PLAY_STORES = {
  'pc-rivals-met-v1': () => false, // rivals whose card he has opened (clears the New tag): backed up, never play
  'pc-retry-v1': (o) => k0(o.t), // his costly hands played again (js/retry.js)
  'pc-regrade-v1': () => false, // old marks checked again (js/regrade.js): a tally, never play
  'pc-road-seen-v1': () => false, // the rating he last saw on Home (UI marker): backed up, never play
  'pc-sess-v1': () => false, // gauge v25-session: how sessions go and end, never play (js/session-log.js)
  'pc-opens-v1': () => false, // gauge v14-pull M1: open times, backed up but never play (js/opens.js)
  'poker-coach-history-v1': (o) => n0(o.hands) || num(o.drills && o.drills.n) || !!o.live || k0(o.reviews) || num(o.calib && o.calib.n) || k0(o.leaks),
  'pc-club-v1': (o) => n0(o.hands) || !!o.live || k0(o.leaks),
  'pc-club-post-v1': (o) => k0(o.ids),
  'pc-club-post-state-v1': (o) => k0(o.ids),
  'pc-club-post-sched-v1': (o) => k0(o.items) || num(o.stats && o.stats.n) || k0(o.leaks),
  'pc-club-ladder-v1': (o) => k0(o.drills) || n0(o.sessions) || Object.keys(o).some(k => !['v', 'drills', 'sessions'].includes(k)),
  'pc-ladder-v1': (o) => n0(o.done) || k0(o.tries) || k0(o.best) || k0(o.drills),
  'pc-chances-v1': (o) => k0(o.spots),
  'pc-chances-club-v1': (o) => k0(o.spots),
  'pc-leakstate-v1': (o) => k0(o.spots),
  'pc-sched-v1': (o) => k0(o.items),
  'pc-today-v1': (o) => !isObj(o.hist) || Object.values(o.hist).some(n0) || !!o.firstLeak || !!o.placed || !!o.sess,
  'pc-reads-v1': (o) => n0(o),
  'pc-concepts-v1': (o) => k0(o.items) || Object.keys(o).some(k => k !== 'items' && k !== 'v'),
  'poker-coach-progress-v1': (o) => n0(o.sessions),
  'pc-rating-v1': (o) => n0(o.log),
  'pc-checkup-v1': (o) => !!o.weeks && Object.values(o.weeks).some(w => w && Array.isArray(w.answers) && w.answers.length > 0),
  'pc-roster-v1': () => false, // the saved regulars (js/roster.js): table cast, not his play
  'pf-drill-q': (o) => (isObj(o) ? num(o.n) || n0(o.q) : !!o),
};
// true when this one store holds play; an unreadable store counts (better to ask than to overwrite it)
export function storeHasPlay(k, raw) {
  if (isDeviceKey(k) || PREF_KEYS.includes(k) || !appKey(k) || raw == null || raw === '') return false;
  const has = PLAY_STORES[k];
  if (!has) return true;
  try { const o = JSON.parse(raw); return o == null ? false : !!has(o); } catch (e) { return true; }
}
// true when the device holds any play (hands at either table, drills, reviews, leaks, ladders...), so a restore or a
// first sync would overwrite something. Restore asks first; sync.js asks instead of pulling.
export function hasPlayData(ls) {
  try { return keysOf(ls).some(k => storeHasPlay(k, ls.getItem(k))); } catch (e) { return true; }
}
// ---- shape checks (B-002): parse each store and check the shape the app trusts, before it is applied or loaded ----
// check(o) -> '' when fine, else what is wrong. Only stores the app reads blindly are checked; unknown keys pass as strings.
const optObj = (x) => x === undefined || x === null || isObj(x);
const handOk = (h) => isObj(h) && (h.decisions === undefined || (Array.isArray(h.decisions) && h.decisions.every(isObj)));
const handsOk = (a) => Array.isArray(a) && a.every(handOk);
const mapOk = (m) => m === undefined || m === null || (isObj(m) && Object.values(m).every(isObj)); // leaks: key -> record
export const STORE_LABEL = { 'poker-coach-history-v1': 'your 6-max hands', 'pc-club-v1': 'your ClubWPT hands', 'poker-coach-v1': 'your settings' };
const labelOf = (k) => STORE_LABEL[k] || 'some saved data';
const SHAPES = {
  'poker-coach-history-v1': (o) => (!isObj(o) ? 'not a record' : o.hands !== undefined && !handsOk(o.hands) ? 'hands' : !optObj(o.drills) || !mapOk(o.leaks) || !optObj(o.reviews) || !optObj(o.calib) || !optObj(o.live) ? 'parts' : ''),
  'pc-club-v1': (o) => (!isObj(o) || o.v !== 1 ? 'not a record' : !handsOk(o.hands) ? 'hands' : !mapOk(o.leaks) || !optObj(o.live) ? 'parts' : ''),
  'poker-coach-v1': (o) => (!isObj(o) || !optObj(o.settings) || !optObj(o.session) ? 'not settings' : ''),
  'pc-chances-v1': (o) => (isObj(o) && isObj(o.spots) ? '' : 'spots'),
  'pc-chances-club-v1': (o) => (isObj(o) && isObj(o.spots) ? '' : 'spots'),
  'pc-leakstate-v1': (o) => (isObj(o) && isObj(o.spots) ? '' : 'spots'),
  'pc-sched-v1': (o) => (isObj(o) && isObj(o.items) ? '' : 'items'),
  'pc-club-post-sched-v1': (o) => (isObj(o) && isObj(o.items) ? '' : 'items'),
  'pc-club-post-v1': (o) => (isObj(o) && isObj(o.ids) ? '' : 'ids'),
  'pc-club-post-state-v1': (o) => (isObj(o) && isObj(o.ids) ? '' : 'ids'),
  'pc-today-v1': (o) => (isObj(o) && isObj(o.hist) ? '' : 'hist'),
  'poker-coach-progress-v1': (o) => (isObj(o) && Array.isArray(o.sessions) ? '' : 'sessions'),
  'pc-reads-v1': (o) => (Array.isArray(o) ? '' : 'list'),
  'pc-ladder-v1': (o) => (isObj(o) ? '' : 'not a record'),
  'pc-club-ladder-v1': (o) => (isObj(o) ? '' : 'not a record'),
  'pc-concepts-v1': (o) => (isObj(o) ? '' : 'not a record'),
};
// '' when the store is fine (or not one the app reads blindly); else a short reason. JSON null = empty = fine.
export function checkStore(k, raw) {
  const shape = SHAPES[k];
  if (!shape || raw == null) return '';
  let o; try { o = JSON.parse(raw); } catch (e) { return 'unreadable'; }
  return o === null ? '' : shape(o);
}
// what a set of stores holds, for the restore question, the after-restore note and the backup file (B-053)
export function summarize(stores) {
  const get = (k) => { try { return JSON.parse(stores[k] || 'null'); } catch (e) { return null; } };
  const h = get('poker-coach-history-v1'), c = get('pc-club-v1'), q = get('pc-club-post-sched-v1');
  const len = (o) => (o && Array.isArray(o.hands) ? o.hands.length : 0);
  const drills = (h && h.drills && typeof h.drills.n === 'number' ? h.drills.n : 0) + (q && q.stats && typeof q.stats.n === 'number' ? q.stats.n : 0);
  return { club: len(c), sixMax: len(h), drills };
}
// "183 ClubWPT hands, 12 6-max hands, 40 drill answers" (only the parts that are there)
export function summaryText(sm) {
  const parts = [];
  if (sm.club) parts.push(`${sm.club} ClubWPT hand${sm.club === 1 ? '' : 's'}`);
  if (sm.sixMax) parts.push(`${sm.sixMax} 6-max hand${sm.sixMax === 1 ? '' : 's'}`);
  if (sm.drills) parts.push(`${sm.drills} drill answer${sm.drills === 1 ? '' : 's'}`);
  return parts.length ? parts.join(', ') : 'no hands or drills';
}
// Startup safety net (B-002): a damaged store resets ONLY that store (its raw text kept as <key>-corrupt), so the
// app always starts. Hand lists with a few junk entries keep the good hands. Valid stores are never rewritten.
// -> [{key, label, kept}] of what was repaired
export function repairStores(storage) {
  const out = [];
  for (const k of keysOf(storage)) {
    const raw = storage.getItem(k), why = checkStore(k, raw);
    if (!why) continue;
    try { storage.setItem(k + '-corrupt', raw); } catch (e) { /* storage full: still reset, the app must start */ }
    let kept = 0;
    if (why === 'hands') { // keep the readable hands, drop the junk entries
      try {
        const o = JSON.parse(raw); o.hands = o.hands.filter(handOk);
        if (!checkStore(k, JSON.stringify(o))) { storage.setItem(k, JSON.stringify(o)); kept = o.hands.length; out.push({ key: k, label: labelOf(k), kept }); continue; }
      } catch (e) { /* fall through to a reset */ }
    }
    try { storage.removeItem(k); } catch (e) { /* nothing more */ }
    out.push({ key: k, label: labelOf(k), kept });
  }
  return out;
}
export function makeBackup(storage, now = new Date()) {
  const stores = {};
  for (const k of keysOf(storage)) if (!isDeviceKey(k)) stores[k] = storage.getItem(k); // the last-backup date and sign-in stay with this device
  return { app: APP, backupVersion: VERSION, createdAt: now.toISOString(), summary: summarize(stores), stores }; // summary: what is inside, for a person reading the file (B-053)
}

// -> { ok:true, keys, createdAt, summary, noHands } | { ok:false, reason }
export function validateBackup(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, reason: 'This file is not a Poker Coach backup.' };
  if (obj.app !== APP) return { ok: false, reason: 'This file is not a Poker Coach backup.' };
  if (obj.backupVersion !== VERSION) return { ok: false, reason: 'This backup was made by a version of the app this one cannot read.' };
  const s = obj.stores;
  if (!s || typeof s !== 'object' || Array.isArray(s)) return { ok: false, reason: 'This backup file is damaged: it has no saved data in it.' };
  const keys = Object.keys(s).filter(k => !isDeviceKey(k));
  if (!keys.length) return { ok: false, reason: 'This backup is empty, so restoring it would wipe your data for nothing.' };
  if (keys.some(k => typeof s[k] !== 'string')) return { ok: false, reason: 'This backup file is damaged: some saved data is unreadable.' };
  const bad = keys.find(k => checkStore(k, s[k]));
  if (bad) return { ok: false, reason: `This backup file is damaged: ${labelOf(bad)} cannot be read.` };
  const summary = summarize(s);
  return { ok: true, keys, createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : '', summary, noHands: !summary.club && !summary.sixMax };
}

// Replace every key. Validates first; rolls back if the write fails part-way.
export function applyBackup(storage, obj) {
  const v = validateBackup(obj);
  if (!v.ok) return v;
  const before = makeBackup(storage).stores;
  try {
    for (const k of keysOf(storage)) if (!isDeviceKey(k)) storage.removeItem(k);
    for (const k of v.keys) storage.setItem(k, obj.stores[k]);
  } catch (e) {
    try { for (const k of keysOf(storage)) if (!isDeviceKey(k)) storage.removeItem(k); for (const k in before) storage.setItem(k, before[k]); } catch (e2) { /* nothing more to do */ }
    return { ok: false, reason: 'Could not write the backup (storage is full). Your current data was kept.' };
  }
  return v;
}

// ---- undo copy (B-153): what a restore replaced, kept on this device. IndexedDB, because a second full copy can overflow localStorage ----
const undoDb = (mode, run) => new Promise((res, rej) => {
  const o = indexedDB.open('poker-coach-undo', 1);
  o.onupgradeneeded = () => o.result.createObjectStore('u');
  o.onerror = () => rej(o.error);
  o.onsuccess = () => { const db = o.result, t = db.transaction('u', mode), q = run(t.objectStore('u')); t.oncomplete = () => { db.close(); res(q.result); }; t.onerror = t.onabort = () => { db.close(); rej(t.error); }; };
});
export const keepUndo = (obj) => undoDb('readwrite', (s) => s.put(obj, 'last'));
export const getUndo = () => undoDb('readonly', (s) => s.get('last')).catch(() => null);

// poker-coach-backup-2026-12-07-1512-183-hands.json: date, time and hand count, so the newest and biggest file is obvious (B-053)
const p2 = (n) => String(n).padStart(2, '0');
export const fileName = (d = new Date(), sm = null) => `poker-coach-backup-${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${sm ? `-${sm.club + sm.sixMax}-hands` : ''}.json`;
const dayText = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); };
const whenText = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : `${dayText(iso)}, ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`; };
// after a restore the page reloads; this note (kept for the reload in sessionStorage) tells him what came back (B-053)
export const RESTORED_KEY = 'pc-restored-note';
export function markRestored(v) { try { sessionStorage.setItem(RESTORED_KEY, JSON.stringify({ summary: v.summary, createdAt: v.createdAt || '' })); } catch (e) { /* no note, still restored */ } }
export function takeRestoredNote() {
  try { const o = JSON.parse(sessionStorage.getItem(RESTORED_KEY) || 'null'); sessionStorage.removeItem(RESTORED_KEY); if (!o || !o.summary) return '';
    return `Restored ${summaryText(o.summary)}${o.createdAt ? ` from the backup of ${whenText(o.createdAt)}` : ''}.`; } catch (e) { return ''; }
}
export function lastBackup(storage) { try { return JSON.parse(storage.getItem(META_KEY) || '{}').last || ''; } catch (e) { return ''; } }

// Save a backup: the share sheet where the device has one (Save to Files, AirDrop, Messages, Drive), else a download.
// Must run inside a tap. -> {name, summary, at, shared} | null when he closed the share sheet
export async function saveBackup(ls = localStorage) {
  const now = new Date(), bk = makeBackup(ls, now), name = fileName(now, bk.summary);
  const text = JSON.stringify(bk), done = () => { try { ls.setItem(META_KEY, JSON.stringify({ last: now.toISOString() })); } catch (e) { /* still saved */ } return { name, summary: bk.summary, at: now.toISOString() }; };
  try {
    const file = new File([text], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ files: [file], title: 'Poker Coach backup' });
      return { ...done(), shared: true };
    }
  } catch (e) { if (e && e.name === 'AbortError') return null; /* share failed: download instead */ }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return { ...done(), shared: false };
}

// ---- nudge: after a milestone shows up on screen, offer a backup (at most once per 12 h, not if one was made in 12 h) ----
export const NUDGE_KEY = 'pc-backup-nudge-v1'; // device key: {t: last time the bar showed}
DEVICE_KEYS.push(NUDGE_KEY);
const MILESTONE = '[data-earned="leak-closed"],[data-earned="personal-best"],[data-earned="reward-tier"],[data-checkpoint="pass"],[data-rung-pass]';
const H12 = 12 * 3600e3;
export function nudgeDue(ls, now = Date.now()) {
  const last = Date.parse(lastBackup(ls) || '') || 0;
  let t = 0; try { t = JSON.parse(ls.getItem(NUDGE_KEY) || '{}').t || 0; } catch (e) { /* none */ }
  return now - last > H12 && now - t > H12 && hasPlayData(ls);
}
function showNudge(ls) {
  if (document.getElementById('backupNudge') || !nudgeDue(ls)) return;
  try { ls.setItem(NUDGE_KEY, JSON.stringify({ t: Date.now() })); } catch (e) { return; }
  const bar = document.createElement('div'); bar.id = 'backupNudge'; bar.setAttribute('role', 'status');
  bar.innerHTML = '<span>Nice progress. Save a backup so it is never lost?</span><button class="btn primary" type="button" data-nudge="save">Back up</button><button class="btn ghost" type="button" data-nudge="later">Later</button>';
  bar.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-nudge]'); if (!b) return;
    if (b.dataset.nudge === 'save') { const r = await saveBackup(ls); if (!r) return; bar.querySelector('span').textContent = 'Backup saved.'; bar.querySelectorAll('button').forEach(x => x.remove()); setTimeout(() => bar.remove(), 2500); }
    else bar.remove();
  });
  document.body.appendChild(bar);
}
export function watchMilestones(ls = localStorage) {
  let timer = 0;
  new MutationObserver((ms) => {
    if (timer) return;
    for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.matches(MILESTONE) || n.querySelector(MILESTONE))) {
      timer = setTimeout(() => { timer = 0; showNudge(ls); }, 2500); return; // let the moment land first
    }
  }).observe(document.body, { childList: true, subtree: true });
}

// ---- panel ----
export function openData(ctx) {
  const { openPanel, panelView } = ctx, ls = localStorage;
  const last = lastBackup(ls);
  // Profile sync needs the owner's own server, so it only shows on a device that already has a sign-in, or after
  // opening the app once with ?sync (a shared copy never sees a sign-in it cannot use)
  let showSync = false; try { if (/[?&]sync\b/.test(location.search)) ls.setItem('pc-sync-show', '1'); showSync = !!ls.getItem(SYNC_KEY) || !!ls.getItem('pc-sync-show'); } catch (e) { /* hide */ }
  openPanel('Your data', `<div class="feat" data-feature="data">
    <h4 class="f-h">Your face</h4><div id="faceBox"></div>
    ${showSync ? '<h4 class="f-h">Profile</h4><div id="syncBox"></div>' : ''}
    <h4 class="f-h">Backup file</h4>
    <p class="f-lead">Back your play up to a file now and then, and restore it if you change phones or clear the browser.</p>
    <div class="f-line dim" id="backupLast">${last ? `Last backup: ${whenText(last)}` : 'You have not backed up yet.'}</div>
    <button id="backupBtn" class="btn wide f-btn">Back up my play</button>
    <span class="rs-wrap"><button id="restoreBtn" class="btn wide f-btn">Restore</button><input id="restoreFile" type="file" accept=".json,application/json" aria-label="Choose a backup file"></span>
    <div id="dataMsg" class="f-line dim" role="status"></div>
    <div id="restoreAsk" hidden></div>
    <div id="undoBox" hidden><button id="undoRestore" class="btn wide f-btn">Undo the last restore</button><div class="f-line dim" id="undoLine"></div></div></div>`);
  const root = panelView(), $ = (s) => root.querySelector(s);
  import('./face-pick.js').then(m => m.renderFaceBox($('#faceBox'))).catch(() => { /* faces could not load: the rest still works */ });
  if (showSync) import('./sync.js').then(m => m.renderProfile($('#syncBox'))).catch(() => { $('#syncBox').textContent = 'Sign-in could not load.'; });
  const msg = (t, bad) => { $('#dataMsg').textContent = t; $('#dataMsg').classList.toggle('bad', !!bad); };
  $('#backupBtn').addEventListener('click', async () => {
    const r = await saveBackup();
    if (!r) return;
    $('#backupLast').textContent = `Last backup: ${whenText(r.at)}`;
    msg(r.shared ? `Backup sent (${summaryText(r.summary)}).` : `Saved ${r.name} (${summaryText(r.summary)}). Keep it somewhere safe, or send it to your other phone.`);
  });
  $('#restoreBtn').addEventListener('click', () => $('#restoreFile').click());
  // undo the last restore: the replaced copy comes back and the current one takes its place, so this can be undone too
  getUndo().then((u) => {
    const v = u && validateBackup(u), b = $('#undoRestore'); if (!v || !v.ok || !b) return;
    $('#undoBox').hidden = false; $('#undoLine').textContent = `Brings back ${summaryText(v.summary)}.`;
    let armed = false;
    b.addEventListener('click', async () => {
      if (!armed) { armed = true; b.textContent = 'Tap again to undo'; $('#undoLine').textContent = `This replaces what is here now with ${summaryText(v.summary)}. You can undo that too.`; return; }
      try { await keepUndo(makeBackup(ls)); } catch (e) { return msg('This device has no room to swap the copies. Nothing was changed.', true); }
      const r = applyBackup(ls, u); if (!r.ok) return msg(r.reason, true);
      markRestored(v); location.reload();
    });
  });
  $('#restoreFile').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = ''; $('#restoreAsk').hidden = true;
    if (!f) return;
    let obj; try { obj = JSON.parse(await f.text()); } catch (err) { return msg('That file could not be read as a backup. Nothing was changed.', true); }
    const v = validateBackup(obj);
    if (!v.ok) return msg(`${v.reason} Nothing was changed.`, true);
    msg('');
    // nothing on this device to lose (new phone, cleared browser): restore at once, no confirm
    // a backup with no hands always asks: it may be the wrong file (B-002)
    if (!hasPlayData(ls) && !v.noHands) { const r = applyBackup(ls, obj); if (!r.ok) return msg(`${r.reason}`, true); markRestored(v); return location.reload(); }
    const ask = $('#restoreAsk'); ask.hidden = false;
    const here = hasPlayData(ls), mine = summaryText(summarize(makeBackup(ls).stores));
    ask.innerHTML = `${v.noHands ? '<p class="f-line bad">This backup has no hands in it. Check it is the file you meant.</p>' : ''}<p class="f-lead">Replace everything on this device${here ? ` (${mine})` : ''} with the backup${v.createdAt ? ` from ${whenText(v.createdAt)}` : ''} (${summaryText(v.summary)})?${here ? ' Your current data will be lost.' : ''}</p>
      <button id="restoreGo" class="btn wide f-btn primary">Replace my data</button><button id="restoreNo" class="btn wide f-btn">Cancel</button>`;
    $('#restoreNo').addEventListener('click', () => { ask.hidden = true; ask.innerHTML = ''; });
    let noUndo = false;
    $('#restoreGo').addEventListener('click', async () => {
      // keep what this restore replaces; if the device can't, say so and let him decide with a second tap
      if (here && !noUndo) try { await keepUndo(makeBackup(ls)); } catch (e) { noUndo = true; $('#restoreGo').textContent = 'Replace anyway'; msg('This device has no room for an undo copy, so this could not be undone.', true); return; }
      const r = applyBackup(ls, obj);
      if (!r.ok) { ask.hidden = true; return msg(`${r.reason}`, true); }
      markRestored(v); location.reload();
    });
  });
}
