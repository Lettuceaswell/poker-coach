import { startServer, launch, sleep } from '/home/lettuceaswell/Projects/poker-coach/lanes/vibes/ship/tools/score/v2/lib.js';
const srv = await startServer('/home/lettuceaswell/Projects/poker-coach/lanes/vibes/ship'), br = await launch();
const out = '/tmp/look-check'; (await import('fs')).mkdirSync(out, { recursive: true });
for (const lk of ['classic', 'lounge', 'arcade', 'paper', 'tv']) {
  const ctx = await br.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const reqs = []; p.on('request', r => { if (!r.url().startsWith(srv.origin)) reqs.push(r.url()); });
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash');
  await p.click('#modeCash'); await sleep(800);
  await p.click('#gearBtn'); await sleep(400);
  await p.click(`.seg[data-key=look] button[data-v=${lk}]`); await sleep(600);
  const st = await p.evaluate(() => ({ href: document.getElementById('lookCss')?.getAttribute('href') || null, w: [...document.querySelectorAll('.seg[data-key=look] button')].map(b => Math.round(b.getBoundingClientRect().width)), segRight: Math.round(document.querySelector('.seg[data-key=look]').getBoundingClientRect().right) }));
  await p.screenshot({ path: `${out}/${lk}-settings.png` });
  await p.reload(); await p.waitForSelector('#modeCash'); await sleep(500);
  const after = await p.evaluate(() => document.getElementById('lookCss')?.getAttribute('href') || null);
  await p.click('#modeCash'); await sleep(1500); await p.screenshot({ path: `${out}/${lk}-table.png` });
  console.log(lk, JSON.stringify(st), 'afterReload', after, 'errs', errs.length, 'external', reqs.length);
  await ctx.close();
}
await br.close(); srv.close(); process.exit(0);
