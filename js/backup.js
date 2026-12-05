// "Back up my play" / Restore. Pure helpers (node-testable) + the "Your data" panel.
// A backup is one JSON file holding the raw string of EVERY localStorage key on this origin,
// so no key list or prefix can miss a store added later.
export const APP = 'poker-coach';
export const VERSION = 1;
export const META_KEY = 'pc-backup-v1'; // {last: ISO time of the last backup}
export const SYNC_KEY = 'pc-sync-v1'; // sign-in + sync state (js/sync.js)
// keys that belong to this device, not to his play: never in a backup or a synced copy, never wiped by a restore or pull
export const DEVICE_KEYS = [META_KEY, SYNC_KEY];
const isDeviceKey = (k) => DEVICE_KEYS.includes(k);

const keysOf = (st) => { const ks = []; for (let i = 0; i < st.length; i++) ks.push(st.key(i)); return ks; };

// true when the device holds hands, drill answers or scheduled reviews (so a restore would overwrite something)
export function hasPlayData(ls) {
  try {
    const h = JSON.parse(ls.getItem('poker-coach-history-v1') || 'null');
    if (h && ((h.hands && h.hands.length) || (h.drills && h.drills.n) || (h.live))) return true;
    const sc = JSON.parse(ls.getItem('pc-sched-v1') || 'null');
    if (sc && sc.items && Object.keys(sc.items).length) return true;
    return ['pc-today-v1', 'pc-ladder-v1', 'pc-leakstate-v1'].some(k => ls.getItem(k));
  } catch (e) { return true; }
}
export function makeBackup(storage, now = new Date()) {
  const stores = {};
  for (const k of keysOf(storage)) if (!isDeviceKey(k)) stores[k] = storage.getItem(k); // the last-backup date and sign-in stay with this device
  return { app: APP, backupVersion: VERSION, createdAt: now.toISOString(), stores };
}

// -> { ok:true, keys, createdAt } | { ok:false, reason }
export function validateBackup(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, reason: 'This file is not a Poker Coach backup.' };
  if (obj.app !== APP) return { ok: false, reason: 'This file is not a Poker Coach backup.' };
  if (obj.backupVersion !== VERSION) return { ok: false, reason: 'This backup was made by a version of the app this one cannot read.' };
  const s = obj.stores;
  if (!s || typeof s !== 'object' || Array.isArray(s)) return { ok: false, reason: 'This backup file is damaged: it has no saved data in it.' };
  const keys = Object.keys(s).filter(k => !isDeviceKey(k));
  if (!keys.length) return { ok: false, reason: 'This backup is empty, so restoring it would wipe your data for nothing.' };
  if (keys.some(k => typeof s[k] !== 'string')) return { ok: false, reason: 'This backup file is damaged: some saved data is unreadable.' };
  return { ok: true, keys, createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : '' };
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

export const fileName = (d = new Date()) => `poker-coach-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
const dayText = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); };
export function lastBackup(storage) { try { return JSON.parse(storage.getItem(META_KEY) || '{}').last || ''; } catch (e) { return ''; } }

// ---- panel ----
export function openData(ctx) {
  const { openPanel, panelView } = ctx, ls = localStorage;
  const last = lastBackup(ls);
  openPanel('Your data', `<div class="feat" data-feature="data">
    <h4 class="f-h">Profile</h4>
    <div id="syncBox"></div>
    <h4 class="f-h">Backup file</h4>
    <p class="f-lead">Back your play up to a file now and then, and restore it if you change phones or clear the browser.</p>
    <div class="f-line dim" id="backupLast">${last ? `Last backup: ${dayText(last)}` : 'You have not backed up yet.'}</div>
    <button id="backupBtn" class="btn wide f-btn">Back up my play</button>
    <span class="rs-wrap"><button id="restoreBtn" class="btn wide f-btn">Restore</button><input id="restoreFile" type="file" accept=".json,application/json" aria-label="Choose a backup file"></span>
    <div id="dataMsg" class="f-line dim" role="status"></div>
    <div id="restoreAsk" hidden></div></div>`);
  const root = panelView(), $ = (s) => root.querySelector(s);
  import('./sync.js').then(m => m.renderProfile($('#syncBox'))).catch(() => { $('#syncBox').textContent = 'Sign-in could not load.'; });
  const msg = (t, bad) => { $('#dataMsg').textContent = t; $('#dataMsg').classList.toggle('bad', !!bad); };
  $('#backupBtn').addEventListener('click', () => {
    const now = new Date();
    try { ls.setItem(META_KEY, JSON.stringify({ last: now.toISOString() })); } catch (e) { /* still back up */ }
    const blob = new Blob([JSON.stringify(makeBackup(ls, now))], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName(now);
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    $('#backupLast').textContent = `Last backup: ${dayText(now.toISOString())}`;
    msg(`Saved ${a.download}. Keep it somewhere safe.`);
  });
  $('#restoreBtn').addEventListener('click', () => $('#restoreFile').click());
  $('#restoreFile').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = ''; $('#restoreAsk').hidden = true;
    if (!f) return;
    let obj; try { obj = JSON.parse(await f.text()); } catch (err) { return msg('That file could not be read as a backup. Nothing was changed.', true); }
    const v = validateBackup(obj);
    if (!v.ok) return msg(`${v.reason} Nothing was changed.`, true);
    msg('');
    // nothing on this device to lose (new phone, cleared browser): restore at once, no confirm
    if (!hasPlayData(ls)) { const r = applyBackup(ls, obj); if (!r.ok) return msg(`${r.reason}`, true); return location.reload(); }
    const ask = $('#restoreAsk'); ask.hidden = false;
    ask.innerHTML = `<p class="f-lead">Replace everything on this device with the backup${v.createdAt ? ` from ${dayText(v.createdAt)}` : ''}? Your current data will be lost.</p>
      <button id="restoreGo" class="btn wide f-btn primary">Replace my data</button><button id="restoreNo" class="btn wide f-btn">Cancel</button>`;
    $('#restoreNo').addEventListener('click', () => { ask.hidden = true; ask.innerHTML = ''; });
    $('#restoreGo').addEventListener('click', () => {
      const r = applyBackup(ls, obj);
      if (!r.ok) { ask.hidden = true; return msg(`${r.reason}`, true); }
      location.reload();
    });
  });
}
