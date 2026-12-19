// Repro for 2026-12-18 note 2: which "move comparison" bars did he see? Plays loose-table hands at 430x932 and screenshots every
// bar family that compares moves: the verdict's You/Best loss bars (reason.js vsBarsHTML, .sc-vsbars), the Why sheet's option rows
// (br-view.js evBar, .ev-bar), the review step's "Every size, scored" (size-lesson.js .sl-bar) and the Report (report.js .rp-bar).
// node research/mockups-2026-12-19/repro/bars.mjs
import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript } from '../../../tools/score/v2/lib.js';
import { waitHero, handOver } from '../../../tools/score/v7/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../../..'), out = path.join(here, '..', 'phones');
const srv = await startServer(root), browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await ctx.addInitScript(seedScript(+(process.argv[2] || 11)));
await ctx.addInitScript(`try{localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{speed:'fast',coach:'after',table:'clubwpt',autoFold:false,orbitReview:false,readTable:false}}));}catch(e){}`);
const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash'); await sleep(400);
await p.click('#modeCash').catch(() => {});
const got = { why: 0, review: 0 }; let k = 0;
const shot = async (sel, name) => { const el = await p.$(sel); if (!el) return false; await el.scrollIntoViewIfNeeded().catch(() => {}); await sleep(250); await p.screenshot({ path: path.join(out, name) }); return true; };
for (let i = 0; i < 160 && (got.why < 2 || got.review < 2); i++) {
  const b = await waitHero(p, 10000);
  if (!b) {
    if (await handOver(p)) {
      // a hand with a postflop step that wasn't the pick: open its review
      const rv = await p.$('[data-last-review]');
      if (rv && got.review < 2 && got.mistakeThisHand) {
        await rv.click(); await sleep(700);
        const steps = await p.$$('.rstep');
        for (const s of steps) { const o = await s.$('.rstep-head'); if (o) await o.click().catch(() => {}); }
        await sleep(400);
        if (await shot('#panel .sc-vsbars', `now-review-vsbars-${got.review}.png`)) got.review++;
        await shot('#panel .sl-rows', `now-review-sizes-${got.review}.png`);
        await p.click('#panelClose').catch(() => {}); await sleep(300);
      }
      got.mistakeThisHand = false;
      await p.click('#actions button[data-a="next"]').catch(() => {});
    }
    continue;
  }
  const post = await p.evaluate(() => document.querySelectorAll('#board .card, .board .card').length >= 3);
  k++;
  // preflop: call along; postflop: mix calls, checks and folds so some moves are not the pick
  const a = !post ? (b.includes('call') ? 'call' : 'check') : (k % 3 === 0 && b.includes('fold') ? 'fold' : b.includes('call') ? 'call' : 'check');
  await p.click(`#actions button[data-a="${a}"]`).catch(() => {}); await sleep(900);
  if (post) {
    const g = await p.evaluate(() => { const c = document.querySelector('#status .grade'); return c ? { cls: c.className, t: c.innerText, tap: document.querySelector('#status').classList.contains('why-tap') } : null; });
    if (g && !/\bg\b/.test(g.cls)) got.mistakeThisHand = true;
    if (g && g.tap && got.why < 2 && !/\bg\b/.test(g.cls)) {
      await p.click('#status .grade').catch(() => {}); await sleep(700);
      const ok1 = await shot('#panel .sc-vsbars', `now-why-vsbars-${got.why}.png`);
      await p.evaluate(() => { const m = [...document.querySelectorAll('#panel summary, #panel button')].find(x => /^More/.test(x.innerText.trim())); m && m.click(); }); await sleep(500);
      const more = await p.$('#panel .optrows'); if (more) await shot('#panel .optrows', `now-why-evbars-${got.why}.png`);
      if (ok1 || more) got.why++;
      await p.click('#panelClose').catch(() => {}); await sleep(300);
    }
  }
}
// the Report's leak bars
await p.evaluate(() => { const m = document.getElementById('menuReport'); m && m.click(); }); await sleep(800);
await shot('#panel .rp-bar', 'now-report-bars.png');
console.log(JSON.stringify(got), errs.slice(0, 3));
await browser.close(); srv.close();
