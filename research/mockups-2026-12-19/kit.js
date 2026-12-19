// Mockup kit for the 2026-12-19 round (PLAYTEST 2026-12-18 notes 1-3). Pages load with <base href="../../">, so the app's own
// modules (js/road.js) and faces (img/faces) resolve exactly as in the app. Nothing here is imported by the app.
import * as ROAD from '../../js/road.js';
export { ROAD };
export const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const R = (x) => Math.round(x);
export const RIV = Object.fromEntries(ROAD.RIVALS.map(x => [x.id, x]));
// Levi's state at the time of the notes (reproduced in repro/home.mjs): rating between Sam and the loose-table mark, weekly test 2 open
export const STATE = { r: 1420, step: { kind: 'today', label: 'call less light', min: 6, n: 12 } };
export const model = (r = STATE.r) => ROAD.roadModel({ r, provisional: false, examsAt: {}, fixed: [], fixedOf: 7 });
export const GEAR = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>';
export const PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
export const LOCK = '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1zm2 0h6V7a3 3 0 0 0-6 0v3z"/></svg>';
export const CHECK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
export const TROPHY = '<svg class="rj-trophy" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 3h10v2h3a1 1 0 0 1 1 1v2a5 5 0 0 1-4.6 5 5 5 0 0 1-3.4 2.9V18h3v3H8v-3h3v-2.1A5 5 0 0 1 7.6 13 5 5 0 0 1 3 8V6a1 1 0 0 1 1-1h3V3zm10 4v4a3 3 0 0 0 2-2.8V7h-2zM5 7v1.2A3 3 0 0 0 7 11V7H5z"/></svg>';
const BOTTOM = `<div class="rd-row"><button id="modeCash" class="mode mode-play rd-play"><span class="mode-kicker">Play</span> <span id="modeTitle" class="mode-title">ClubWPT 6‑Max</span> <span id="modeSub" class="mode-sub">6 players · 100 BB each · No-Limit Hold'em</span></button> <button id="menuAllBtn" class="rd-more" type="button">All tools</button></div>`;
// the real Home shell (#menu > #homeFace > .rd-top + #homeRoad + .rd-row), as the app draws it (dumped 2026-12-19)
export const homeShell = (road, { bottom = true } = {}) => `<div id="menu" class="menu on"><div id="homeFace" class="home-face"><div class="rd-top"><button class="icon-btn menu-gear" aria-label="Settings">${GEAR}</button></div><div id="homeRoad" class="rd">${road}</div>${bottom ? BOTTOM : ''}</div></div>`;
// app.js placeYou(): the gold line runs from the You marker down
export function placeYou(root) {
  root.querySelectorAll('[data-road]').forEach(road => {
    const you = road.querySelector('.rd-you'); if (!you) return;
    const mid = you.offsetTop + you.offsetHeight / 2, H = Math.max(1, road.offsetHeight);
    road.style.setProperty('--you', you.nextElementSibling ? `${(100 * mid / H).toFixed(1)}%` : '100%');
  });
}
// one option = one or more phones. Page modes: default = compare grid; ?only=<id> = that phone alone at 0,0 (430x932 shots);
// ?desk=<id> = that phone's content at desktop size (1366x768).
export function mount(note, opts) {
  const q = new URLSearchParams(location.search), only = q.get('only'), desk = q.get('desk'), img = q.has('img'); // img: the compare grid uses the 430x932 shots (phone media rules, not the wide page's)
  document.body.classList.toggle('only', !!(only || desk)); document.body.classList.toggle('desk', !!desk);
  const want = only || desk;
  const host = document.getElementById('opts');
  const figs = [];
  for (const o of opts) {
    const list = (o.phones || [o.phone]).map(ph => ({ ...ph, id: o.phones ? `${o.id}-${ph.view}` : o.id }));
    if (want) { const ph = list.find(x => x.id === want); if (ph) figs.push(`<figure class="opt" data-opt="${ph.id}"><div class="phone" data-phone="${ph.id}">${ph.html}</div></figure>`); continue; }
    const cap = `<figcaption><span class="cap-h"><b>${esc(o.id)}${o.now ? '' : '.'} ${esc(o.name)}</b>${o.score != null ? `<i class="sc">${o.score}</i>` : ''}${o.pick ? '<em class="pk">My pick</em>' : ''}</span><span>${esc(o.line)}</span></figcaption>`;
    figs.push(`<figure class="opt${o.pick ? ' pick' : ''}${o.now ? ' now' : ''}" data-opts="${list.map(x => x.id).join(' ')}">${cap}<div class="phones">${list.map(ph => `<div class="ph"><div class="pw">${img ? `<img src="research/mockups-2026-12-19/phones/${note}-${ph.id}.png" width="258" height="559" alt="">` : `<div class="phone" data-phone="${ph.id}">${ph.html}</div>`}</div>${ph.view ? `<small class="view">${esc(ph.view)}</small>` : ''}</div>`).join('')}</div></figure>`);
  }
  host.innerHTML = figs.join('');
  placeYou(host);
  for (const o of opts) o.after && o.after(host);
  if (img) Promise.all([...host.querySelectorAll('img')].map(i => i.decode().catch(() => {}))).then(() => { document.body.dataset.ready = '1'; });
  else document.body.dataset.ready = '1';
}
