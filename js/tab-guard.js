// One open copy at a time (B-187). Every store is cached in memory and written whole, so an older tab would write its old copy over
// newer hands. The newest tab plays; an older one stops saving and says so. "Play here" reloads it, and it becomes the newest.
let retired = false;
export const isRetired = () => retired;

function retire() {
  if (retired) return;
  retired = true;
  // storage is read fresh by the other tab: from here on this tab may read it, never change it
  const P = Storage.prototype;
  for (const k of ['setItem', 'removeItem', 'clear']) { const real = P[k]; P[k] = function (...a) { if (this !== window.localStorage) return real.apply(this, a); }; }
  const d = document.createElement('div'); d.id = 'tabRetired'; d.className = 'boot-rescue';
  d.innerHTML = '<div class="boot-card" role="alertdialog" aria-labelledby="trH"><h3 id="trH">Poker Coach is open in another tab</h3><p>This tab stopped saving, so your newest hands stay safe.</p><button class="btn wide f-btn primary" type="button">Play here</button></div>';
  d.querySelector('button').addEventListener('click', () => location.reload());
  document.body.appendChild(d); d.querySelector('button').focus();
}

if (typeof BroadcastChannel !== 'undefined' && typeof document !== 'undefined') {
  const ch = new BroadcastChannel('poker-coach-tab'); // a channel never hears its own message
  ch.onmessage = (e) => { if (e.data && e.data.hello) retire(); };
  ch.postMessage({ hello: 1 });
}
