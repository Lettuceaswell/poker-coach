// Gauge v25-session in the real app: a drill set and table hands land in pc-sess-v1; the log puts nothing on screen.
// node tools/session-log-browser-test.mjs (one phone page for drills, one for the table, side by side)
import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
import { startPlay, waitHero, handOver } from './score/v7/lib.js';
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? '  ok  ' : '  FAIL', m); };
const srv = await startServer(path.join(path.dirname(fileURLToPath(import.meta.url)), '..')), br = await launch();
async function mk() {
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(seedScript(20261225));
  await ctx.addInitScript(`if(!localStorage.getItem('poker-coach-v1'))localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{speed:'fast',coach:'after',seats:6,autoFold:false,orbitReview:false}}));`);
  const p = await ctx.newPage(); p.setDefaultTimeout(15000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForFunction(() => window.__poker && window.__poker.go); await sleep(300); return p;
}
const log = (p) => p.evaluate(async () => { const m = await import('./js/session-log.js'); m.log().mark(); m.log().flush(); return m.parse(localStorage.getItem(m.KEY)).s; });
async function drills() {
  const p = await mk(); await p.evaluate(() => { window.__poker.go('quick'); });
  for (let i = 0; i < 2; i++) {
    await p.waitForSelector('#panel.on .drill-acts:not([data-done]) button'); await p.locator('#panel.on .drill-acts button').first().click();
    await p.waitForSelector('#panel.on .drill-next'); await sleep(900);
    if (i === 0) await p.click('#panel.on .drill-next');
  }
  let s = await log(p); ok(s.length === 1 && s[0].x.p === 'set-grade', `the exit names the reveal he left on (${JSON.stringify(s[0].x)})`);
  await p.click('#panel.on [data-club-exit]'); await sleep(300); s = await log(p); const e = s[0].e;
  ok(e.filter(x => x[0] === 'w').length === 2 && e.filter(x => x[0] === 'w').every(x => x[2] > 3 && x[3] >= 0.5), `two reveals with words and reading time (${JSON.stringify(e)})`);
  ok(e.some(x => x[0] === 'u' && x[3] === 0 && x[2] === 'today'), 'a stopped set is logged as not complete');
  ok(s[0].x.p === 'set-end', 'the end screen is a designed stopping point');
  ok(s[0].lat.answer && s[0].lat.answer[0] === 2, `tap delay counted per kind (${JSON.stringify(s[0].lat)})`);
  await p.reload(); await p.waitForFunction(() => window.__poker && window.__poker.go); await sleep(300);
  ok((await log(p)).length === 1, 'a reload is the same session'); ok(!p.errs.length, 'drills: no page errors ' + p.errs.join(' | '));
}
async function table() {
  const p = await mk(); await startPlay(p); const t0 = Date.now(); let hands = 0;
  while (Date.now() - t0 < 45000 && hands < 3) {
    if (!(await waitHero(p, 6000))) { if (await handOver(p)) { hands++; await p.click('#actions button[data-a="next"]').catch(() => {}); } continue; }
    await p.click('#actions button[data-a="check"], #actions button[data-a="call"]', { timeout: 2000 }).catch(() => {});
  }
  // late table answers land first (the app waits up to 60 s for one, so this waits longer than that)
  for (let i = 0; i < 140; i++) { const s = await log(p); if (s[0].e.filter(x => x[0] === 'h').length >= hands) break; await sleep(500); }
  const { s, club } = await p.evaluate(async () => { const m = await import('./js/session-log.js'), L = await import('./js/ledger.js'), C = await import('./js/club-post-leaks.js'); m.log().mark(); m.log().flush();
    const o = JSON.parse(localStorage.getItem('pc-club-v1')); return { s: m.parse(localStorage.getItem(m.KEY)).s, club: o.hands.map(h => ({ t: h.t, late: h.decisions.map(d => [d.street, d.early ? 'early' : '', d.lateGraded ? 'late' : '', d.auto ? 'auto' : '', d.br ? d.br.lossBB : null]), d: h.decisions.filter(d => L.isClubGraded(d) && !d.auto).map(d => !C.isMistake(d)) })) }; });
  const H = s[0].e.filter(x => x[0] === 'h');
  ok(club.length > 0 && H.length === club.length, `every finished hand is logged once (${H.length} of ${club.length})`);
  const off = H.map(h => { const c = club.find(x => x.t === h[5]), want = c && (c.d.length ? +c.d.every(Boolean) : null); return { got: h[2], want, late: c && c.late }; }).filter(x => x.got !== x.want);
  ok(!off.length, `right / wrong is the ledger's own (${club.reduce((a, c) => a + c.d.length, 0)} judged decisions) ${off.length ? JSON.stringify(off) : ''}`);
  ok(['hand', 'hand-end', 'hand-wait'].includes(s[0].x.p) && s[0].lat.act, `table position and tap delay (${s[0].x.p}, ${JSON.stringify(s[0].lat.act)})`);
  ok(!p.errs.length, 'table: no page errors ' + p.errs.join(' | '));
}
const res = await Promise.allSettled([drills(), table()]); res.forEach(r => { if (r.status === 'rejected') ok(false, String(r.reason).slice(0, 400)); });
await br.close(); srv.close?.(); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
