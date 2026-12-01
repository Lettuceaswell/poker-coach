// Friction (10): one tap home->Today (2), first decision <3 s (3), resume after reload (2), every screen has Back (3).
import { Checks, sec, newPage, closePage, sleep, tap, isVis, visCount, visAttr, waitVis, reload, T0, scoreScreen, loadMods } from '../lib.js';
import { LEARNERS, readDrill, chooseAnswer } from '../learners.js';
import { mulberry32 } from '../lib.js';
export const DEFS = [['friction.one-tap-today', 2], ['friction.first-decision-3s', 3], ['friction.resume-reload', 2], ['friction.every-screen-back', 3]];
export async function run(env) {
  const cs = Checks('friction', DEFS);
  const p = await newPage(env, { seed: 710010 });
  try {
    const hasToday = await isVis(p, '#modeToday');
    await sec(cs, ['friction.one-tap-today', 'friction.first-decision-3s', 'friction.resume-reload'], async () => {
      if (!hasToday) return cs.zero(['friction.one-tap-today', 'friction.first-decision-3s', 'friction.resume-reload'], 'no #modeToday');
      const t0 = Date.now(); await tap(p, '#modeToday');
      const root = await waitVis(p, '[data-today]', 3000);
      cs.set('friction.one-tap-today', root ? 2 : 0, root ? 'one tap on #modeToday shows [data-today]' : 'tap did not show [data-today] within 3 s');
      let first = null; const to = Date.now();
      for (let i = 0; i < 40 && first == null; i++) {
        if ((await readDrill(p)) || (await isVis(p, '#actions button[data-a]')) ) first = Date.now() - t0;
        else if ((await visAttr(p, '[data-today]', 'data-today')) === 'plan') await tap(p, '[data-today-start]');
        await sleep(100);
      }
      cs.set('friction.first-decision-3s', first == null ? 0 : first <= 3000 ? 3 : 3 * Math.max(0, 1 - (first - 3000) / 6000), first == null ? 'no decision on screen within 4 s of tapping Today' : `first decision on screen ${first} ms after the Today tap (wall clock; start tap included)`);
      // answer 2 items then reload: Today must resume where it was
      const rng = mulberry32(5), L = LEARNERS['L-improve'];
      for (let k = 0; k < 2; k++) { const d = await readDrill(p); if (!d || d.done) break; const a = chooseAnswer(L, d, rng, 1); const b = await p.$$('.drill-acts .btn'); await b[a.idx]?.click().catch(() => {}); await sleep(200); await tap(p, '.drill-next-bar .btn, [data-next]'); await sleep(300); }
      const idx = await visAttr(p, '[data-today]', 'data-today-index'); const st = await visAttr(p, '[data-today]', 'data-today');
      await reload(p); await tap(p, '#modeToday'); await sleep(400); await tap(p, '[data-today-start]'); await sleep(300);
      const idx2 = await visAttr(p, '[data-today]', 'data-today-index');
      cs.set('friction.resume-reload', idx != null && idx2 != null && +idx2 >= +idx && +idx > 0 ? 2 : 0, `before reload step ${st} index ${idx}; after reload+reopen index ${idx2}`);
    });
    // every screen reached has Back: tap each home button, check #panelBack visible; repeat on desktop for the docked shell
    await sec(cs, ['friction.every-screen-back'], async () => {
      await reload(p);
      const ids = await p.evaluate(() => [...document.querySelectorAll('#menu button')].filter(b => { const r = b.getBoundingClientRect(); return r.width > 1 && r.height > 1 && !b.disabled; }).map(b => ({ id: b.id, t: (b.innerText || '').trim().slice(0, 24) })).filter(b => b.id && !['modeCash', 'menuSettings'].includes(b.id)));
      let ok = 0, tot = 0, bad = [];
      for (const b of ids.slice(0, 16)) {
        await reload(p); if (!(await tap(p, '#' + b.id))) continue; await sleep(500);
        const panel = await isVis(p, '#panel.on'); if (!panel) { await scoreScreen(env, p, 'phone ' + b.id); continue; } // opened something other than a panel (e.g. the table)
        tot++; const back = await isVis(p, '#panelBack'); if (back) ok++; else bad.push(b.id);
        await scoreScreen(env, p, 'phone ' + b.id);
      }
      cs.set('friction.every-screen-back', tot ? 3 * ok / tot : 0, `${ok}/${tot} home-reachable panels show #panelBack${bad.length ? ' (missing: ' + bad.join(',') + ')' : ''}; reached: ${ids.map(i => i.id).join(',')}`);
    });
  } catch (e) { cs.zero(DEFS.map(d => d[0]), 'error: ' + String(e.message).slice(0, 120)); }
  await closePage(p);
  // desktop pass: clipping/green on the docked workspace home + drills (new screens at 1366x768)
  try { const d = await newPage(env, { seed: 710011, desktop: true }); await scoreScreen(env, d, 'desktop home'); if (await tap(d, '#modeToday') || await tap(d, '#modeDrills')) { await sleep(900); await scoreScreen(env, d, 'desktop drills-or-today'); } await closePage(d); } catch (e) { env.notes.push('desktop pass: ' + e.message); }
  return cs.list();
}
