// Builds the Round 02 test profiles with GRADED answers (waits for the coach like a human; Round 01's profile acted in 0.12 s and was all "estimate").
//   node tester-swarm/kit/build-profile.mjs [--minutes 45] [--leak club-post-light-call|club-post-fold-river]
// Phase 1 (loose-passive leak): calls every river bet, checks behind rivers, calls a lot postflop -> plants the leak.
//   Default leak since R1-fix: club-post-light-call (B-058; calling flop/turn bets too light), which loose calling produces at once.
//   club-post-fold-river got 0 chances in 196 hands after the R1 classifier order, so it is opt-in.
//   Saves kit/profiles/veteran.json once that leak has >= 25 graded chances.
// Phase 2 (improving): folds the leak's bets (flop/turn for light-call, river for fold-river) for 24+ more chances, spread over 3 simulated days.
//   Saves kit/profiles/veteran-closing.json (the leak should be at or near "closed"; leak-closed moment, before -> now and Trend reachable).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { openApp, sleep } from './kit.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const MIN = +(process.argv[process.argv.indexOf('--minutes') + 1] || 45);
const LEAK = process.argv.includes('--leak') ? process.argv[process.argv.indexOf('--leak') + 1] : 'club-post-light-call';
const RIVER = LEAK === 'club-post-fold-river';
const app = await openApp({ profile: 'fresh-club', startDays: -6 });
const { page } = app;
await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('poker-coach-v1') || '{}'); s.settings = { ...(s.settings || {}), table: 'clubwpt', seats: 8, coach: 'after', speed: 'fast' }; localStorage.setItem('poker-coach-v1', JSON.stringify(s)); });
await page.reload(); await page.waitForSelector('#modeCash'); await page.click('#modeCash'); await sleep(800);
let r = 7; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
const dump = (f) => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k !== '__swarm_seeded') o[k] = localStorage.getItem(k); } return o; }).then(o => fs.writeFileSync(path.join(here, 'profiles', f), JSON.stringify(o)));
const chances = () => page.evaluate((id) => { try { return window.__poker.clubPost.chances(id) || 0; } catch { return -1; } }, LEAK).then(v => typeof v === 'object' ? (v.n ?? v.length ?? 0) : v);
let phase = 1, hands = 0, waits = { ready: 0, estimate: 0, other: 0 }, t0 = Date.now(), phase2Start = 0, day = 0;
while (Date.now() - t0 < MIN * 60e3) {
  const st = await page.evaluate(() => { const p = document.getElementById('panel'); if (p.classList.contains('on')) return { panel: 1 };
    const rt = document.querySelector('[data-read-table] button'); if (rt) return { read: 1 };
    const a = [...document.querySelectorAll('#actions button[data-a]')].map(b => b.dataset.a); const g = window.__poker.game();
    const h = g && g.players ? g.players.find(p => p.hero || p.isHero) : null;
    return { a, street: g?.street, toCall: g ? (g.currentBet || 0) : 0 }; });
  if (st.panel) { await page.click('#panelClose').catch(() => {}); await sleep(150); continue; }
  if (st.read) { await page.click('[data-read-table] button').catch(() => {}); await sleep(150); continue; }
  if (!st.a || !st.a.length) { await sleep(60); continue; }
  if (st.a.includes('next')) {
    hands++;
    if (hands % 10 === 0) {
      const c = await chances();
      console.log(`hands ${hands} phase ${phase} ${LEAK} chances ${c} waits ${JSON.stringify(waits)}`);
      if (phase === 1 && c >= 25) { await dump('veteran.json'); console.log('saved veteran.json'); phase = 2; phase2Start = c; }
      else if (phase === 2 && c - phase2Start >= 8 * (day + 1) && day < 3) { day++; await app.travel(1); await page.click('#modeCash'); await sleep(800); console.log('day', day); continue; }
      else if (phase === 2 && c - phase2Start >= 24) { await dump('veteran-closing.json'); console.log('saved veteran-closing.json'); break; }
    }
    await page.click('#actions [data-a="next"]').catch(() => {}); continue;
  }
  const has = (k) => st.a.includes(k); const x = rnd(); let t;
  if (st.street === 'preflop') t = x < 0.5 ? 'fold' : x < 0.88 ? (has('call') ? 'call' : 'check') : has('raise') ? 'raise' : (has('check') ? 'check' : 'call');
  else if (st.street === 'river') t = has('check') ? (x < 0.9 ? 'check' : 'raise') : (phase === 1 || !RIVER ? 'call' : (x < 0.85 ? 'fold' : 'call'));
  else t = has('check') ? (x < 0.85 ? 'check' : 'raise') : (phase === 1 || RIVER ? (x < 0.8 ? 'call' : 'fold') : (x < 0.85 ? 'fold' : 'call'));
  if (t === 'raise' && !has('raise')) t = has('check') ? 'check' : 'call';
  if (t === 'fold' && has('check')) t = 'check';
  const w = await app.act(t, { maxMs: 15000 }).catch(() => ({ state: 'err' }));
  if (st.street !== 'preflop') waits[w.state === 'ready' ? 'ready' : w.state === 'estimate' ? 'estimate' : 'other']++;
}
if (phase === 1) { await dump('veteran.json'); console.log('time up in phase 1; saved veteran.json only'); }
console.log({ hands, phase, waits, errors: app.errors.slice(0, 5) });
await app.close();
