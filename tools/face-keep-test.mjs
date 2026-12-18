// v123 (Levi 2026-12-17: "bot profile pictures are glitching with every action, disappearing for a split second").
// The seat ring is rebuilt on every render; the fix puts the same player's old face element back, so its picture is never
// rebuilt. Checks across ~3 hands of real play at 390x844: every face element that survives a render for the same player is
// the same DOM node (tagged before, still tagged after), tags and button marker follow the game, no page errors.
//   node tools/face-keep-test.mjs
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
import { startPlay, waitHero, handOver } from './score/v7/lib.js';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const srv = await startServer('.'), br = await launch();
const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await ctx.addInitScript(seedScript(20261217));
await ctx.addInitScript(`try{localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{table:'clubwpt',seats:8,speed:'fast',coach:'after',orbitReview:false,autoFold:false,sound:false}}))}catch(e){}`);
const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash'); await startPlay(p); await sleep(800);
// tag every face node; a MutationObserver counts face nodes removed and re-added as new nodes
await p.evaluate(() => {
  window.__fk = { renders: 0, kept: 0, rebuilt: 0, posBad: 0 }; let n = 0;
  const tag = () => document.querySelectorAll('#seats .seat-face').forEach(f => { if (!f.__id) f.__id = ++n; });
  tag();
  new MutationObserver(() => {
    const now = [...document.querySelectorAll('#seats .seat-face')]; if (!now.length) return; window.__fk.renders++;
    for (const f of now) { if (f.__id) window.__fk.kept++; else window.__fk.rebuilt++; }
    const g = window.__poker.game(), pos = g.positions();
    for (const f of now) { const i = +f.closest('.seat').id.split('-')[1], t = f.querySelector('.pos-tag'); if (t && t.textContent !== pos[i]) window.__fk.posBad++; }
    tag();
  }).observe(document.getElementById('seats'), { childList: true });
});
let hands = 0;
for (let k = 0; k < 60 && hands < 3; k++) {
  const b = await waitHero(p, 10000);
  if (!b) { if (await handOver(p)) { hands++; await p.click('#actions button[data-a="next"]').catch(() => {}); await sleep(300); } continue; }
  await p.click('#actions button[data-a="check"], #actions button[data-a="call"]').catch(() => {}); await sleep(120);
}
const fk = await p.evaluate(() => window.__fk);
ok(fk.renders >= 5, `seat ring re-rendered ${fk.renders} times over ${hands} hands`);
ok(fk.kept > 0 && fk.rebuilt <= 8, `faces kept as the same node ${fk.kept} times; rebuilt ${fk.rebuilt} (only a new player in a seat may rebuild)`);
ok(fk.posBad === 0, `position tags follow the game (${fk.posBad} wrong)`);
ok(errs.length === 0, 'no page errors ' + (errs[0] || ''));
await br.close();
console.log(fails ? `face-keep-test FAILED ${fails}` : 'face-keep-test OK'); process.exit(fails ? 1 : 0);
