// Continues kit/profiles/veteran-closing.json until the planted leak actually CLOSES (leakstate.js judge: latest 20 live
// chances must be ~20/20 to clear the 99% Wilson guard vs the first 20), then saves kit/profiles/veteran-closed.json with
// the leak-closed moment still unseen (shown:false), so a tester meets it on the launch page.
//   node tester-swarm/kit/extend-closed.mjs [--minutes 60] [--leak club-post-light-call]
// Plays like a person (act() waits for the coach's answer). Folds every flop/turn bet (the correct play for the light-call
// leak's chances), checks when free, travels +1 day once halfway so the history spans days.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { openApp, sleep } from './kit.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const MIN = +(process.argv[process.argv.indexOf('--minutes') + 1] || 60);
const LEAK = process.argv.includes('--leak') ? process.argv[process.argv.indexOf('--leak') + 1] : 'club-post-light-call';
const app = await openApp({ profile: path.join(here, 'profiles/veteran-closing.json'), startDays: -2 });
const { page } = app;
await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('poker-coach-v1') || '{}'); s.settings = { ...(s.settings || {}), speed: 'fast' }; localStorage.setItem('poker-coach-v1', JSON.stringify(s)); });
await page.reload(); await page.waitForSelector('#modeCash'); await page.click('#modeCash'); await sleep(800);
let r = 11; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
const dump = (f) => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k !== '__swarm_seeded') o[k] = localStorage.getItem(k); } return o; }).then(o => fs.writeFileSync(path.join(here, 'profiles', f), JSON.stringify(o)));
const info = () => page.evaluate((id) => { const cp = window.__poker.clubPost; const c = cp.chances(id); return { n: typeof c === 'object' ? (c.n ?? c.length ?? 0) : c, closed: (cp.closed ? cp.closed() : []).includes(id) }; }, LEAK).catch(() => ({ n: -1, closed: false }));
let hands = 0, travelled = false, t0 = Date.now(), waits = { ready: 0, estimate: 0, other: 0 }, done = false;
while (Date.now() - t0 < MIN * 60e3) {
  const st = await page.evaluate(() => { const p = document.getElementById('panel'); if (p.classList.contains('on')) return { panel: 1 };
    const rt = document.querySelector('[data-read-table] button'); if (rt) return { read: 1 };
    const a = [...document.querySelectorAll('#actions button[data-a]')].map(b => b.dataset.a); const g = window.__poker.game();
    return { a, street: g?.street }; });
  if (st.panel) { await page.click('#panelClose').catch(() => {}); await sleep(150); continue; }
  if (st.read) { await page.click('[data-read-table] button').catch(() => {}); await sleep(150); continue; }
  if (!st.a || !st.a.length) { await sleep(60); continue; }
  if (st.a.includes('next')) {
    hands++;
    if (hands % 5 === 0) {
      const i = await info();
      console.log(`hands ${hands} ${LEAK} chances ${i.n} closed ${i.closed} waits ${JSON.stringify(waits)}`);
      if (i.closed) { await dump('veteran-closed.json'); console.log('saved veteran-closed.json'); done = true; break; }
      if (!travelled && Date.now() - t0 > MIN * 30e3 / 2) { travelled = true; await app.travel(1); await page.click('#modeCash'); await sleep(800); console.log('travel +1 day'); continue; }
    }
    await page.click('#actions [data-a="next"]').catch(() => {}); continue;
  }
  const has = (k) => st.a.includes(k); const x = rnd(); let t;
  if (st.street === 'preflop') t = x < 0.5 ? 'fold' : x < 0.88 ? (has('call') ? 'call' : 'check') : has('raise') ? 'raise' : (has('check') ? 'check' : 'call');
  else if (st.street === 'river') t = has('check') ? 'check' : (x < 0.5 ? 'fold' : 'call');
  else t = has('check') ? 'check' : 'fold';
  if (t === 'raise' && !has('raise')) t = has('check') ? 'check' : 'call';
  if (t === 'fold' && has('check')) t = 'check';
  const w = await app.act(t, { maxMs: 15000 }).catch(() => ({ state: 'err' }));
  if (st.street !== 'preflop') waits[w.state === 'ready' ? 'ready' : w.state === 'estimate' ? 'estimate' : 'other']++;
}
if (!done) console.log('time up: leak not closed; veteran-closed.json NOT written');
console.log({ hands, waits, errors: app.errors.slice(0, 5) });
await app.close();
