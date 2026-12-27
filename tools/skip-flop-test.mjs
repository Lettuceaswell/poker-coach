/* Skip to the flop (I-041): node tools/skip-flop-test.mjs [root] [flops=6] [shotsDir]
   He only ever gets a turn after the flop; nothing that ended before it is stored; hands played and BB won still add up to the table's. */
import path from 'path'; import fs from 'fs';
import { startServer, launch, sleep, seedScript, settingsScript } from './score/v2/lib.js';
import { skipStory } from '../js/reason.js';
const root = path.resolve(process.argv[2] || '.'), want = +(process.argv[3] || 6), shots = process.argv[4];
let bad = 0; const ok = (c, m, x = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c ? '' : ' ' + JSON.stringify(x)}`); };
/* the one-line story */
{ const pos = ['BB', 'UTG', 'CO', 'BTN'], h = (seat, type, amount) => ({ street: 'preflop', seat, type, amount });
  const say = (history, hero, skipped = 0) => skipStory({ history, pos, hero, bb: 10, live: 3, skipped }).replace(/<br>/, ' | ').replace(/<[^>]+>/g, '');
  ok(say([h(1, 'raise', 30), h(2, 'call', 30), h(0, 'call', 30)], 0, 5) === 'UTG raised to 3 BB, you called | 3 players see the flop · 5 hands skipped', 'story: facing a raise', say([h(1, 'raise', 30), h(2, 'call', 30), h(0, 'call', 30)], 0, 5));
  ok(say([h(1, 'call', 10), h(0, 'raise', 50), h(1, 'call', 50)], 0) === 'You raised to 5 BB, UTG called | 3 players see the flop', 'story: he raised', say([h(1, 'call', 10), h(0, 'raise', 50), h(1, 'call', 50)], 0));
  ok(say([h(1, 'call', 10), h(0, 'check', 10)], 0, 1) === 'Nobody raised: you checked | 3 players see the flop · 1 hand skipped', 'story: free flop', say([h(1, 'call', 10), h(0, 'check', 10)], 0, 1));
  ok(say([h(1, 'raise', 30), h(3, 'raise', 100), h(0, 'call', 100), h(1, 'fold', 30)], 0).startsWith('BTN 3-bet to 10 BB, you called |'), 'story: 3-bet pot'); }
const srv = await startServer(root), br = await launch();
async function run(name, vp, coach, flops) {
  const ctx = await br.newContext({ viewport: vp, deviceScaleFactor: 1 }), errs = [];
  await ctx.addInitScript(seedScript(41)); await ctx.addInitScript(settingsScript({ speed: 'fast', table: 'clubwpt', seats: 8, coach, orbitReview: false, calibration: false }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForFunction(() => window.__poker?.go); await p.evaluate(() => document.getElementById('modeCash').click());
  await p.waitForFunction(() => document.querySelector('#actions button[data-a]'), null, { timeout: 60000 }); /* his turn before the flop, switch off */
  const before = await p.evaluate(() => ({ street: window.__poker.game().street, on: document.getElementById('skipBtn').getAttribute('aria-checked') }));
  ok(before.street === 'preflop' && before.on === 'false', `${name}: off by default, he plays before the flop`, before);
  await p.click('#skipBtn');
  if (shots) { await sleep(400); }
  const t0 = Date.now(), seen = []; let n = 0, acts = 0, story = 0, lastHand = null;
  while (n < flops && Date.now() - t0 < 60000) {
    const s = await p.evaluate(() => { const g = window.__poker.game(), a = [...document.querySelectorAll('#actions button[data-a]')].map(b => b.dataset.a); return { a, street: g.street, over: g.handOver, no: g.handNo, story: !!document.querySelector('[data-skip-story]'), st: document.getElementById('status').innerText }; });
    if (s.a.includes('next')) { await p.evaluate(() => document.querySelector('#actions button[data-a=next]')?.click()); await sleep(30); continue; }
    if (!s.a.length || s.over) { await sleep(30); continue; }
    seen.push(s.street);
    if (s.no !== lastHand) { lastHand = s.no; n++; if (s.story) story++; if (shots && n === 2) { await sleep(700); await p.screenshot({ path: `${shots}/skip-${name}.png` }); } }
    acts++; await p.evaluate((k) => { const L = window.__poker.game().legal(); window.__poker.act(L.canCheck ? 'check' : k % 3 ? 'call' : 'fold'); }, acts); await sleep(30);
  }
  const secs = (Date.now() - t0) / 1000;
  /* leave the last hand unfinished: only finished hands are counted */
  const r = await p.evaluate(async () => { const L = await import('/js/ledger.js'), H = await import('/js/history.js'); const hs = H.clubHands(), S = JSON.parse(localStorage.getItem('poker-coach-v1')).session, live = (await import('/js/history.js')).clubLive?.() || null;
    return { rows: hs.map(h => ({ no: h.no, skip: h.skip || null, board: h.board.length, pre: h.decisions.filter(d => d.street === 'preflop').map(d => !!(d.auto && d.assisted)), post: h.decisions.filter(d => d.street !== 'preflop').length, own: h.decisions.some(d => !d.assisted) })), hands: L.handsPlayed('clubwpt'), liveSkip: (live && live.skip) || { n: 0, net: 0 }, sum: L.summary({ scope: 'clubwpt' }), S, bb: hs[0]?.bb }; });
  ok(n >= flops, `${name}: ${n} flops, ${acts} choices in ${secs.toFixed(0)} s`, { n, seen });
  ok(seen.every(s => s !== 'preflop'), `${name}: every turn is after the flop`, seen);
  ok(coach === 'always' || story === n, `${name}: the line says how he got there`, { story, n });
  ok(r.rows.every(h => h.board >= 3), `${name}: no hand that ended before the flop is stored`, r.rows);
  ok(r.rows.every(h => h.pre.every(Boolean)), `${name}: the coach's preflop plays are never his`, r.rows);
  ok(r.rows.some(h => h.skip && h.skip.n > 0), `${name}: skipped hands are carried`, r.rows);
  const dealt = r.S.hands - r.liveSkip.n; ok(r.hands === dealt && r.sum.hands === dealt, `${name}: hands played = hands dealt (${r.S.hands})`, [r.hands, r.sum.hands, r.S.hands, r.liveSkip]);
  ok(Math.abs(r.sum.net + r.liveSkip.net - r.S.net / 10) < 0.25, `${name}: BB won = the table's (${(r.S.net / 10).toFixed(1)})`, [r.sum.net, r.S.net / 10]);
  await p.evaluate(() => { document.getElementById('skipBtn').click(); });
  /* switched off: the next hand starts before the flop again */
  const t1 = Date.now(); let back = false;
  while (!back && Date.now() - t1 < 20000) { back = await p.evaluate(() => { const g = window.__poker.game(), a = [...document.querySelectorAll('#actions button[data-a]')].map(b => b.dataset.a); if (a.includes('next')) document.querySelector('#actions button[data-a=next]')?.click(); else if (a.length && g.street === 'preflop') return true; else if (a.length) window.__poker.act('fold'); return false; }); await sleep(40); }
  ok(back, `${name}: switched off, he plays before the flop again`);
  ok(!errs.length, `${name}: no page errors`, errs); await ctx.close();
}
await Promise.all([run('phone', { width: 390, height: 844 }, 'after', want), run('desk', { width: 1440, height: 900 }, 'always', Math.ceil(want / 2))]);
await br.close(); srv.close?.(); console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exit(bad ? 1 : 0);
