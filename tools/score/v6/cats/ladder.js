// Ladder (15): visible from home with place (3), top leak's rung first (3), each rung has idea/example/drill/checkpoint (4), checkpoint unlocks next (3), progress survives reload (2).
import { Checks, sec, newPage, closePage, sleep, tap, isVis, visText, visCount, visAttr, waitVis, reload, T0, scoreScreen, scoreAnswerRow } from '../lib.js';
import { LEARNERS, injectLive, readDrill, bestIndex } from '../learners.js';
import { mulberry32 } from '../lib.js';
export const DEFS = [['ladder.visible-place', 3], ['ladder.top-leak-first', 3], ['ladder.rung-parts', 4], ['ladder.checkpoint-unlocks', 3], ['ladder.survives-reload', 2]];
const rungs = (p) => p.evaluate(() => [...document.querySelectorAll('[data-rung-id]')].filter(e => e.getBoundingClientRect().width > 1).map(e => ({ id: e.dataset.rungId, state: e.dataset.rungState, text: (e.innerText || '').trim().slice(0, 80) })));
export async function run(env) {
  const cs = Checks('ladder', DEFS), L = LEARNERS['L-improve'], rng = mulberry32(L.seed + 9);
  const p = await newPage(env, { seed: L.seed + 1 });
  try {
    await p.clock.setSystemTime(T0 - 864e5);
    for (const lk of L.leaks) await injectLive(p, lk, 30, 0.7, rng);
    await p.clock.setSystemTime(T0); await reload(p);
    const top = await p.evaluate(async () => { const H = await import('/js/history.js'); return H.topLeaks(1)[0] || null; });
    await sec(cs, ['ladder.visible-place'], async () => {
      const t = await visText(p, '#modeLadder'); if (t == null) return cs.set('ladder.visible-place', 0, 'no visible #modeLadder on home');
      const r = (await visAttr(p, '#modeLadder', 'data-rung')) != null && (await visAttr(p, '#modeLadder', 'data-rungs')) != null;
      cs.set('ladder.visible-place', /rung\s*\d+\s*of\s*\d+/i.test(t) || r ? 3 : 1, `#modeLadder text "${t.slice(0, 60)}"; place ${/rung\s*\d+\s*of\s*\d+/i.test(t) ? 'matches "rung N of M"' : r ? 'via data-rung/data-rungs' : 'not shown'}`);
    });
    if (!(await isVis(p, '#modeLadder'))) { cs.zero(DEFS.map(d => d[0]), 'no #modeLadder'); return cs.list(); }
    await tap(p, '#modeLadder'); await sleep(500); await scoreScreen(env, p, 'phone ladder');
    let list = await rungs(p);
    await sec(cs, ['ladder.top-leak-first'], async () => {
      if (!list.length) return cs.set('ladder.top-leak-first', 0, 'no [data-rung-id] elements in ladder panel');
      const word = (top?.label || top?.key || '').toLowerCase().split(/\s+/)[0] || 'utg';
      const first = list[0]; const ok = (first.id + ' ' + first.text).toLowerCase().includes(word) && first.state === 'current';
      cs.set('ladder.top-leak-first', ok ? 3 : first.state === 'current' ? 1 : 0, `first rung ${first.id} state ${first.state}; app's top leak "${top?.label}"; rung text/id ${ok ? 'names' : 'does not name'} "${word}"`);
    });
    await sec(cs, ['ladder.rung-parts', 'ladder.checkpoint-unlocks'], async () => {
      const cur = list.find(r => r.state === 'current'); if (!cur) return cs.zero(['ladder.rung-parts', 'ladder.checkpoint-unlocks'], 'no current rung');
      await tap(p, `[data-rung-id="${cur.id}"]`); await sleep(400);
      const seen = [];
      for (let i = 0; i < 40; i++) {
        const part = await visAttr(p, '[data-rung-part]', 'data-rung-part'); if (part && seen[seen.length - 1] !== part) { seen.push(part); await scoreScreen(env, p, 'phone rung-' + part); }
        if (part === 'checkpoint') break;
        if (part === 'drill' || (await readDrill(p))) { // answer the rung drills with the solver's top option
          for (let k = 0; k < 8; k++) { const d = await readDrill(p); if (!d) break; if (!d.done) { const b = await p.$$('.drill-acts .btn'); await b[bestIndex(d)]?.click().catch(() => {}); await sleep(150); } if (!(await tap(p, '.drill-next-bar .btn, [data-next]'))) break; await sleep(150); if ((await visAttr(p, '[data-rung-part]', 'data-rung-part')) !== 'drill') break; }
        }
        if (!(await tap(p, '[data-rung-next]'))) await sleep(150);
      }
      const need = ['idea', 'example', 'drill', 'checkpoint']; const have = need.filter(n => seen.includes(n));
      cs.set('ladder.rung-parts', have.length, `parts seen in order: ${seen.join('>')} (${have.length}/4)`);
      if (!seen.includes('checkpoint')) return cs.set('ladder.checkpoint-unlocks', 0, 'checkpoint never reached');
      for (let k = 0; k < 12; k++) { const d = await readDrill(p); if (!d) break; if (!d.done) { const b = await p.$$('.drill-acts .btn'); await b[bestIndex(d)]?.click().catch(() => {}); await sleep(150); } if (await isVis(p, '[data-checkpoint]')) break; if (!(await tap(p, '.drill-next-bar .btn, [data-next]'))) await tap(p, '[data-rung-next]'); await sleep(200); }
      const res = await visAttr(p, '[data-checkpoint]', 'data-checkpoint');
      await tap(p, '[data-rung-next]'); await sleep(200); await tap(p, '#panelBack'); await sleep(300);
      if (!(await isVis(p, '[data-rung-id]'))) { await tap(p, '#modeLadder'); await sleep(400); }
      const after = await rungs(p); const a0 = after.find(r => r.id === cur.id), a1 = after[1];
      cs.set('ladder.checkpoint-unlocks', res === 'pass' && a0?.state === 'done' && a1?.state === 'current' ? 3 : res === 'pass' ? 1.5 : 0, `checkpoint result ${res}; rung ${cur.id} now ${a0?.state}; next rung ${a1?.id} ${a1?.state}`);
      list = after;
    });
    await sec(cs, ['ladder.survives-reload'], async () => {
      const before = (await rungs(p)).map(r => r.id + ':' + r.state).join(','); await reload(p); await tap(p, '#modeLadder'); await sleep(500);
      const after = (await rungs(p)).map(r => r.id + ':' + r.state).join(',');
      cs.set('ladder.survives-reload', before && before === after ? 2 : 0, before === after ? 'rung states identical after reload' : `before ${before.slice(0, 60)} after ${after.slice(0, 60)}`);
    });
  } catch (e) { cs.zero(DEFS.map(d => d[0]), 'error: ' + String(e.message).slice(0, 120)); }
  await closePage(p); return cs.list();
}
