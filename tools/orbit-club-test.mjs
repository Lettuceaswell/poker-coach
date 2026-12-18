// Playtest 2026-12-17 note 3: orbit review On at the loose table opens between hands after his BB hand. node tools/orbit-club-test.mjs
import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
import { waitHero, handOver } from './score/v7/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', m); };
const srv = await startServer(path.join(here, '..')), browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, isMobile: true, hasTouch: true });
await ctx.addInitScript(seedScript(3));
await ctx.addInitScript(`try{localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{speed:'fast',coach:'after',table:'clubwpt',autoFold:false,orbitReview:true,calibration:false,climbV:1}}));}catch(e){}`);
const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash'); await sleep(300);
await p.click('#modeCash').catch(() => {});
let seen = false;
for (let i = 0; i < 200 && !seen; i++) {
  seen = await p.evaluate(() => { const pn = document.getElementById('panel'); return !!(pn && pn.classList.contains('on') && /orbit/i.test(pn.innerText)); });
  if (seen) break;
  const b = await waitHero(p, 6000);
  if (!b) { if (await handOver(p)) await p.click('#actions button[data-a="next"]').catch(() => {}); continue; }
  await p.evaluate(() => window.__poker.act('fold')); await sleep(30);
}
ok(seen, 'orbit review opened at the loose table');
ok(!errs.length, 'no page errors ' + errs.join(' | '));
await p.screenshot({ path: process.argv[2] ? process.argv[2] + '/orbit.png' : '/tmp/orbit.png' });
await browser.close(); srv.close?.();
console.log(fails ? `orbit-club-test: ${fails} FAIL` : 'orbit-club-test OK'); process.exit(fails ? 1 : 0);
