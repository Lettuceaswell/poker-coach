// Safe startup (B-002). Imported FIRST by app.js, so it runs before any store is loaded:
// 1. a damaged store resets only that store (raw copy kept as <key>-corrupt), and the app says so once;
// 2. if the app still fails to start, a plain screen offers Save my data / Restore a backup / Start fresh,
//    so a bad file can never leave the app permanently blank.
import { repairStores, makeBackup, validateBackup, applyBackup, fileName, DEVICE_KEYS, markRestored, takeRestoredNote } from './backup.js';

let repaired = [];
try { repaired = repairStores(localStorage); } catch (e) { /* no storage: nothing to repair */ }
const errors = [];
const onErr = (e) => errors.push((e && (e.message || (e.reason && e.reason.message))) || 'error');
addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);

const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// one-line note at the top that he can dismiss (also used for the after-restore summary)
export function note(html, cls = '') {
  let box = document.getElementById('bootNotes');
  if (!box) { box = document.createElement('div'); box.id = 'bootNotes'; box.className = 'boot-notes'; document.body.appendChild(box); }
  const n = document.createElement('div'); n.className = 'boot-note ' + cls; n.setAttribute('role', 'status');
  n.innerHTML = `<span>${html}</span><button class="btn" aria-label="Dismiss">OK</button>`;
  n.querySelector('button').addEventListener('click', () => { n.remove(); if (!box.children.length) box.remove(); });
  box.appendChild(n); return n;
}
function download(obj, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj)], { type: 'application/json' })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function rescue() {
  if (document.getElementById('bootRescue')) return;
  const d = document.createElement('div'); d.id = 'bootRescue'; d.className = 'boot-rescue';
  d.innerHTML = `<div class="boot-card"><h3>Poker Coach could not start</h3>
    <p>Something in the data saved on this device could not be read. Save a copy first, then restore a backup or start fresh.</p>
    <button class="btn wide" data-r="save">Save my data to a file</button>
    <button class="btn wide" data-r="restore">Restore a backup</button><input type="file" accept=".json,application/json" hidden aria-label="Choose a backup file">
    <button class="btn wide" data-r="fresh">Start fresh</button>
    <p class="boot-msg" role="status"></p></div>`;
  document.body.appendChild(d);
  const $ = (s) => d.querySelector(s), msg = (t) => { $('.boot-msg').textContent = t; };
  let saved = false;
  $('[data-r=save]').addEventListener('click', () => { const bk = makeBackup(localStorage); download(bk, fileName(new Date(), bk.summary)); saved = true; msg('Saved. Keep the file somewhere safe.'); });
  $('[data-r=restore]').addEventListener('click', () => $('input').click());
  $('input').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    let obj; try { obj = JSON.parse(await f.text()); } catch (err) { return msg('That file could not be read as a backup. Nothing was changed.'); }
    const v = validateBackup(obj); if (!v.ok) return msg(`${v.reason} Nothing was changed.`);
    const r = applyBackup(localStorage, obj); if (!r.ok) return msg(r.reason);
    markRestored(v); location.reload();
  });
  $('[data-r=fresh]').addEventListener('click', () => {
    if (!saved && !confirm('Start fresh without saving a copy? Everything saved on this device will be cleared.')) return;
    for (const k of Object.keys(localStorage)) if (!DEVICE_KEYS.includes(k)) localStorage.removeItem(k);
    location.reload();
  });
}
addEventListener('load', () => setTimeout(() => {
  removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr);
  if (!window.__poker && errors.length) return rescue(); // app.js never finished its boot
  const restored = takeRestoredNote(); // B-053: what a restore brought back, once
  if (restored) note(esc(restored));
  if (repaired.length) {
    const parts = repaired.map(r => (r.kept ? `damaged hands removed from ${r.label} (${r.kept} kept)` : `${r.label} reset`));
    note(`Part of your saved data could not be read: ${esc([...new Set(parts)].join('; '))}. A copy of the damaged data was kept, and everything else is as you left it.`, 'warn');
  }
}, 0));
