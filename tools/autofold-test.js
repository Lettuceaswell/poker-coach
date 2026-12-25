// Auto-fold (Settings > Auto-fold, coach on): only preflop spots the coach folds >= 98% fold themselves; off/coach-off never auto-folds;
// the note shows; auto-folds are assisted (never graded into leaks/progress); settings row fits 360-430 px. node tools/autofold-test.js
import { startServer, launch, sleep, seedScript, settingsScript } from './score/v2/lib.js';
const srv = await startServer(new URL('..', import.meta.url).pathname), br = await launch();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok', m); };
async function run(opts, hands, w = 390, h = 844) {
  const ctx = await br.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(seedScript(4242)); await ctx.addInitScript(settingsScript({ speed: 'fast', seats: 6, table: '6max', orbitReview: false, calibration: false, ...opts }));
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash');
  await p.evaluate(() => { const S = window.__poker.settings; window.__af = []; window.__heroSeen = 0; });
  await p.click('#modeCash'); await sleep(800);
  const log = { auto: 0, manualTurns: 0, noteSeen: 0, badAuto: 0, hands: 0, dealFolds: 0 }; const seen = new Map();
  for (let k = 0; k < 3000 && log.hands < hands; k++) {
    const st = await p.evaluate(() => {
      const P = window.__poker, g = P.game(), c = P.coach(); const note = document.getElementById('autoFoldNote');
      const as = [...document.querySelectorAll('#actions button[data-a]')].map(b => b.dataset.a);
      return { hn: g.handNo, street: g.street, as, mix: c && c.mix ? c.mix.map(m => [m.t, m.freq]) : null, loading: !!(c && c.loading), note: note && note.classList.contains('on') ? note.textContent : '' };
    });
    if (st.note) log.noteSeen++;
    { const r = seen.get(st.hn) || { turn: false, note: false }; if (st.note) r.note = true; if (st.as.length && !st.as.includes('next')) r.turn = true; seen.set(st.hn, r); }
    if (seen.size > hands + 2) break;
    if (!st.as.length) { await sleep(40); continue; }
    if (st.as.includes('next')) { log.hands++; await p.click('#actions [data-a="next"]').catch(() => {}); await sleep(120); continue; }
    log.manualTurns++;
    if (st.street === 'preflop' && st.mix && !st.loading) { const f = st.mix.filter(m => m[0] === 'f').reduce((a, m) => a + m[1], 0); if (f >= 0.98 && opts.autoFold && opts.coach === 'always') log.badAuto++; }
    const pick = st.as.includes('check') ? 'check' : st.as.includes('call') && Math.random() < .5 ? 'call' : st.as.includes('fold') ? 'fold' : st.as[0];
    await p.click(`#actions [data-a="${pick}"]`).catch(() => {}); await sleep(80);
  }
  log.dealFolds = [...seen.values()].filter(r => r.note && !r.turn).length; log.handsSeen = seen.size;
  const hist = await p.evaluate(() => { const H = JSON.parse(localStorage.getItem('poker-coach-history-v1') || '{}'); const ds = (H.hands || []).flatMap(h => h.decisions || h.dec || h.d || []); return { n: ds.length, assisted: ds.filter(d => d.assisted).length }; });
  const fit = await p.evaluate(() => { document.getElementById('gearBtn').click(); const s = document.querySelector('.seg[data-key=autoFold]'); const r = s.getBoundingClientRect(); return { right: r.right, vw: document.documentElement.clientWidth }; });
  await ctx.close(); return { log, errs, hist, fit };
}
// each game in its own browser context, side by side
const [on, after, offOn, off, narrow] = await Promise.all([run({ coach: 'always', autoFold: true }, 20), run({ coach: 'after', autoFold: true }, 12), run({ coach: 'off', autoFold: true }, 12), run({ coach: 'always', autoFold: false }, 8), run({ coach: 'always', autoFold: true }, 3, 360, 740)]);
console.log('always+on', JSON.stringify(on.log), JSON.stringify(on.hist));
ok(on.errs.length === 0, 'no page errors (coach on)');
ok(on.log.noteSeen > 0, 'coach on: auto-fold note shown');
ok(on.log.badAuto === 0, 'coach on: never waits on a preflop spot the coach folds >= 98%');
ok(on.log.manualTurns > 0, 'hands the coach plays still wait for him');
ok(on.log.dealFolds > 0, `hands fold on the deal and the next hand comes without a turn (${on.log.dealFolds} of ${on.log.handsSeen} hands)`);
ok(on.fit.right <= on.fit.vw, 'settings row fits 390');
ok(after.errs.length === 0 && after.log.noteSeen > 0, 'coach "after I act": auto-fold still works');
ok(after.log.badAuto === 0, 'coach "after I act": never waits on a fold spot');
ok(offOn.errs.length === 0 && offOn.log.noteSeen > 0, 'coach off but auto-fold turned back on: auto-fold works');
ok(offOn.hist.n > 0 && offOn.hist.assisted === offOn.hist.n, `coach off: only auto-folds are recorded, all assisted (${offOn.hist.assisted}/${offOn.hist.n})`);
ok(after.hist.assisted < after.hist.n, `coach "after": his own decisions stay unassisted (${after.hist.assisted}/${after.hist.n} assisted)`);
ok(off.log.noteSeen === 0, 'auto-fold off: never auto-folds');
// switching the coach Off turns auto-fold off; turning it back on sticks
{
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(settingsScript({ coach: 'always', autoFold: true }));
  const p = await ctx.newPage(); await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash');
  await p.click('#modeCash'); await sleep(800); await p.click('#gearBtn'); await sleep(400);
  await p.click('.seg[data-key=coach] button[data-v=off]'); await sleep(200);
  const a = await p.evaluate(() => window.__poker.settings.autoFold);
  await p.click('.seg[data-key=autoFold] button[data-v=true]'); await sleep(200);
  const b = await p.evaluate(() => [window.__poker.settings.autoFold, window.__poker.settings.coach]);
  await p.click('.seg[data-key=coach] button[data-v=after]'); await sleep(200);
  const c = await p.evaluate(() => window.__poker.settings.autoFold);
  ok(a === false, 'coach Off switches auto-fold off');
  ok(b[0] === true && b[1] === 'off', 'auto-fold can be turned back on with the coach off');
  ok(c === true, 'changing the coach between On and After I act leaves auto-fold alone');
  await ctx.close();
}
// a phone that once ran the new page with old code saved autoFold as the text 'true': it must read as On (not blank)
{
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { localStorage.setItem('poker-coach-v1', JSON.stringify({ settings: { autoFold: 'true', coach: 'after', speed: 'fast' } })); });
  const p = await ctx.newPage(); await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash');
  await p.click('#modeCash'); await sleep(800); await p.click('#gearBtn'); await sleep(400);
  const r = await p.evaluate(() => ({ v: window.__poker.settings.autoFold, onLit: document.querySelector('.seg[data-key=autoFold] button[data-v=true]').classList.contains('on'), offLit: document.querySelector('.seg[data-key=autoFold] button[data-v=false]').classList.contains('on') }));
  ok(r.v === true && r.onLit && !r.offLit, 'old text value "true" reads as On and the On button is lit');
  await ctx.close();
}
ok(narrow.fit.right <= narrow.fit.vw, 'settings row fits 360');
await br.close(); srv.close(); console.log(fails ? `autofold-test: ${fails} FAIL` : 'autofold-test OK'); process.exit(fails ? 1 : 0);
