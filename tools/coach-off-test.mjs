// Levi 2026-12-18: coach Off shows no kept "Last hand" grade on the table (phone #status, desktop pane). node tools/coach-off-test.mjs
import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
import { waitHero, handOver } from './score/v7/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', m); };
const srv = await startServer(path.join(here, '..')), browser = await launch();
for (const [name, vp, mobile] of [['phone', { width: 430, height: 932 }, true], ['desktop', { width: 1366, height: 768 }, false]]) {
  const ctx = await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile });
  await ctx.addInitScript(seedScript(5));
  await ctx.addInitScript(`try{localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{speed:'fast',coach:'after',table:'clubwpt',autoFold:false,orbitReview:false,climbV:1}}));}catch(e){}`);
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash'); await sleep(300); await p.click('#modeCash').catch(() => {});
  let seen = 0, acts = 0;
  for (let i = 0; i < 12; i++) { /* play with the coach on 'After I act' until a grade is kept, then switch it Off */
    const b = await waitHero(p, 6000);
    if (!b) { if (await handOver(p)) await p.click('#actions button[data-a="next"]').catch(() => {}); continue; }
    await p.click('#actions button[data-a="check"], #actions button[data-a="call"]').catch(() => {}); await sleep(60);
  }
  await p.evaluate(() => document.querySelector('.seg[data-key="coach"] button[data-v="off"]').click()); await sleep(100);
  for (let i = 0; i < 40; i++) {
    const b = await waitHero(p, 6000);
    if (!b) { if (await handOver(p)) await p.click('#actions button[data-a="next"]').catch(() => {}); continue; }
    if (await p.evaluate(() => !!document.querySelector('#status .grade, #status [data-last-review], #status [data-kept-grade], #deskR .dk-graded .grade'))) seen++;
    await p.click('#actions button[data-a="check"], #actions button[data-a="call"]').catch(() => {}); acts++;
    await sleep(60);
    if (await p.evaluate(() => !!document.querySelector('#status .grade, #status [data-last-review], #deskR .dk-graded .grade'))) seen++;
  }
  ok(acts > 5 && seen === 0, `${name}: coach Off, no grade on the table after ${acts} actions (${seen} seen)`);
  ok(!errs.length, `${name}: no page errors ${errs.join(' | ')}`);
  await ctx.close();
}
await browser.close(); srv.close?.();
console.log(fails ? `coach-off-test: ${fails} FAIL` : 'coach-off-test OK'); process.exit(fails ? 1 : 0);
