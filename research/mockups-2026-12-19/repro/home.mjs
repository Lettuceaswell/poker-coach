// Repro for 2026-12-18 notes 1 and 3: the real Home at a rating between Sam (1347) and the loose-table mark (1450),
// weekly test 2 not passed. node research/mockups-2026-12-19/repro/home.mjs [r]
import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep } from '../../../tools/score/v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../../..'), out = path.join(here, '..', 'phones');
const r = +(process.argv[2] || 1420);
const srv = await startServer(root), browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await ctx.addInitScript(`try{localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{table:'clubwpt',coach:'after'}}));
localStorage.setItem('pc-rating-v1',JSON.stringify({v:1,table:{r:${r},rd:60,vol:0.06,day:0,n:240},balanced:null,log:[]}));
localStorage.setItem('pc-road-seen-v1',JSON.stringify({r:${r}}));}catch(e){}`);
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(srv.origin + '/'); await sleep(1500);
await p.screenshot({ path: path.join(out, `now-home-${r}.png`) });
const info = await p.evaluate(() => ({ step: document.querySelector('#roadStep')?.innerText, road: [...document.querySelectorAll('[data-road] [data-stone]')].map(x => x.dataset.stone) }));
console.log(JSON.stringify(info));
// the regulars list (tap the arena) and, if Carl is open, his card
await p.click('[data-open-regulars]').catch(() => {}); await sleep(500);
await p.screenshot({ path: path.join(out, `now-regulars-${r}.png`) });
const carl = await p.$('.rj-regs [data-open-rival="carl"]');
console.log('carl card reachable from regulars:', !!carl);
if (carl) { await carl.click(); await sleep(500); await p.screenshot({ path: path.join(out, `now-card-carl-${r}.png`) }); }
console.log('errors', errs);
await browser.close(); srv.close();
