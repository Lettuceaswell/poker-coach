// Playtest 2026-12-18 notes 2/4/5: play a few loose-table hands, open the last hand's review, screenshot at phone + desktop.
// node tools/review-shots.mjs [--shots dir]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
import { waitHero, handOver } from './score/v7/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const shots = arg('--shots', '/tmp/review-shots'); fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', m); };
const srv = await startServer(path.join(here, '..')), browser = await launch();
for (const [name, vp, mobile] of [['phone', { width: 430, height: 932 }, true], ['desktop', { width: 1366, height: 768 }, false]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  await ctx.addInitScript(seedScript(7));
  await ctx.addInitScript(`try{localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{speed:'fast',coach:'after',table:'clubwpt',autoFold:false,orbitReview:false}}));}catch(e){}`);
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash'); await sleep(300);
  await p.click('#modeCash').catch(() => {});
  let opened = false;
  for (let i = 0; i < 80 && !opened; i++) {
    const b = await waitHero(p, 10000);
    if (!b) {
      const rv = await p.$('[data-last-review]');
      if (rv && i > 8) { await rv.click(); await sleep(500); opened = await p.evaluate(() => !!document.querySelector('.rstep')); break; }
      if (await handOver(p)) await p.click('#actions button[data-a="next"]').catch(() => {});
      continue;
    }
    await p.click('#actions button[data-a="check"], #actions button[data-a="call"]').catch(() => {});
  }
  ok(opened, `${name}: Review opens the last hand's steps`);
  await p.screenshot({ path: path.join(shots, `${name}-review.png`), fullPage: false });
  const reds = await p.evaluate(() => [...document.querySelectorAll('.rstep')].filter(s => s.querySelector('.rstep-cost.loss') && !s.querySelector('.grade.r')).length);
  ok(reds === 0, `${name}: no red BB on a step that isn't a Mistake (${reds})`);
  ok(!errs.length, `${name}: no page errors ${errs.join(' | ')}`);
  await ctx.close();
}
await browser.close(); srv.close?.();
console.log(fails ? `review-shots: ${fails} FAIL` : 'review-shots OK'); process.exit(fails ? 1 : 0);
