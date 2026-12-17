// Desktop-layout screenshots at 1366x680, 1440x900, 1920x1080 into shots/desk/. Usage: node tools/desk-shots.js [size-index]
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import { startServer, launch, seedScript, sleep } from './score/v2/lib.js';
const SIZES = [[1366, 680], [1440, 900], [1920, 1080]];
const srv = await startServer(process.cwd());
const b = await launch(); homeAll(b);
const only = process.argv[2];
for (const [i, [w, h]] of SIZES.entries()) {
  if (only != null && +only !== i) continue;
  for (const coach of ['always', 'after']) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await ctx.addInitScript(seedScript(777 + i));
    await ctx.addInitScript(`try{localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{coach:'${coach}',speed:'fast',orbitReview:false}}))}catch(e){}`);
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash');
    const tag = `${w}x${h}`;
    if (coach === 'always') { await sleep(600); await p.screenshot({ path: `shots/desk/${tag}-home.png` }); }
    await p.click('#modeCash');
    const turn = '#actions button[data-a="raise"], #actions button[data-a="call"], #actions button[data-a="check"]';
    const goTurn = async (street) => { for (let k = 0; k < 200; k++) {
      const st = await p.evaluate(() => { const g = window.__poker.game(); return [g.street, !!document.querySelector('#actions [data-a="next"]')]; });
      if (st[1]) { await p.click('#actions [data-a="next"]'); await sleep(200); continue; }
      if (await p.$(turn)) { if (!street || st[0] === street) return true; await p.click('#actions [data-a="call"], #actions [data-a="check"]').catch(() => {}); }
      await sleep(150); } return false; };
    await goTurn('preflop'); await sleep(1200);
    await p.screenshot({ path: `shots/desk/${tag}-pre-${coach}.png` });
    await goTurn('flop'); await sleep(2500);
    await p.screenshot({ path: `shots/desk/${tag}-flop-${coach}.png` });
    if (coach === 'always') {
      for (let k = 0; k < 100; k++) { if (await p.$('#actions [data-a="next"]')) break; await p.click('#actions [data-a="call"], #actions [data-a="check"]').catch(() => {}); await sleep(250); }
      await sleep(600); await p.screenshot({ path: `shots/desk/${tag}-result.png` });
      await p.click('#actions [data-a="next"]').catch(() => {}); await sleep(400);
      await p.click('#backBtn'); await sleep(400); await p.click('#modeDrills'); await sleep(1500);
      await p.screenshot({ path: `shots/desk/${tag}-drill.png` });
    }
    if (p.errs.length) console.log(tag, coach, 'ERRS', p.errs);
    await ctx.close();
  }
}
await b.close(); srv.close();
