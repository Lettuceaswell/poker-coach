// Desktop table overlap check: seats/chips/backs vs board, pot text, hero buttons, other seats, top bar, at 3-6 seats and three window sizes.
import { startServer, launch, seedScript, sleep } from './score/v2/lib.js';
const SIZES = [[1366, 680], [1440, 900], [1920, 1080]];
const srv = await startServer(process.cwd()); const b = await launch();
let bad = 0, polls = 0, tot = 0;
for (const [w, h] of SIZES) for (const seats of (process.argv[2] ? process.argv[2].split(",").map(Number) : [3, 4, 5, 6])) {
  polls = 0;
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(seedScript(900 + seats + w));
  await ctx.addInitScript(`try{localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{coach:'always',speed:'fast',orbitReview:false,seats:${seats}}}))}catch(e){}`);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash'); await p.click('#modeCash');
  const probe = () => p.evaluate(() => {
    const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).opacity !== '0' && !e.classList.contains('unplaced'); };
    const items = [];
    const B = document.getElementById('board'); if (B) items.push(['board', R(B)]);
    const pe = document.getElementById('pot'); if (pe.textContent.trim()) items.push(['pot', R(pe)]); const st = document.getElementById('status').firstElementChild; if (st) items.push(['status', R(st)]);
    for (const [n, sel] of [['bethero', '#quick'], ['actions', '#actions'], ['herorow', '.hero-row'], ['top', '.top']]) { const e = document.querySelector(sel); if (e) items.push([n, R(e)]); }
    document.querySelectorAll('#seats .seat').forEach((s, i) => {
      for (const [n, sel] of [['pos', '.pos'], ['line', '.seat-line'], ['chip', '.bet-chip'], ['backs', '.opp-backs'], ['mini', '.mini']]) { const e = s.querySelector(sel); if (e && vis(e) && (sel !== '.bet-chip' || e.textContent.trim())) items.push([`s${i}.${n}`, R(e)]); }
    });
    const out = []; const hit = (a, b) => a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1;
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const [a, ra] = items[i], [c, rc] = items[j];
      if (a.split('.')[0] === c.split('.')[0] && a.includes('.')) continue; // parts of one seat may overlap (backs behind circle, mini over circle)
      if (hit(ra, rc)) out.push(a + ' x ' + c);
    }
    // gap between size-chip row buttons and the action buttons
    const q = [...document.querySelectorAll('#quick button')].map(x => x.getBoundingClientRect().bottom), a = [...document.querySelectorAll('#actions button')].map(x => x.getBoundingClientRect().top);
    if (q.length && a.length && Math.min(...a) - Math.max(...q) < 4) out.push('chips touch buttons');
    const bt = document.getElementById('board').getBoundingClientRect();
    return out.filter(x => !(x.startsWith('top x') && false));
  });
  for (let k = 0; k < 160; k++) {
    if (await p.$('#actions [data-a="next"]')) { polls++; tot++; const o = await probe(); if (o.length) { bad++; console.log(`${w}x${h} ${seats}p RESULT`, o.join('; ')); } await p.click('#actions [data-a="next"]'); await sleep(250); continue; }
    if (await p.$('#actions button[data-a="check"], #actions button[data-a="call"]')) {
      await sleep(350); polls++; tot++; const o = await probe();
      if (o.length) { bad++; console.log(`${w}x${h} ${seats}p`, o.join('; ')); await p.screenshot({ path: `shots/desk/ov-${w}-${seats}.png` }); }
      await p.click('#actions [data-a="call"], #actions [data-a="check"]').catch(() => {});
    }
    await sleep(120);
    if (polls > 14) break;
  }
  if (errs.length) console.log('ERR', errs);
  await ctx.close();
}
console.log(`polls ${tot} violations ${bad}`);
await b.close(); srv.close();
