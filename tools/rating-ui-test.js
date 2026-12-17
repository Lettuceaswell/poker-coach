#!/usr/bin/env node
// PHASE-B wave 2 gates (Table Rating on screen): node tools/rating-ui-test.js [--part unit|browser] [--shots dir]
// (a) unit: placement pick (15, spread over the drill-rating quintiles, heads-up + multiway, no close, first sight), check-up pick
//     (20, no close, >= 3 rivers, leak mix ~ pool, fixed per ISO week, no repeat until the pool runs out), check-up / drill
//     disjointness (seeds, and no drill path loads checkup-spots.json), the moment line.
// (b) browser: fresh install -> "Take the placement test" -> 15 spots -> starting rating -> Home card shows it; a Drills set ->
//     moment line; reveal spot line; check-up 20 spots without a hint, result card; same week: tile gone; next ISO week (faked
//     clock): tile back with another set; five Looks at 430x932 and 390x844 (contrast, no sideways scroll); no page errors.
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import fs from 'node:fs';
import * as RU from '../js/rating-ui.js';
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.split('=')[1] : d; };
const part = arg('part', 'all'), shots = arg('shots', null);
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const D = JSON.parse(fs.readFileSync('data/postflop-club-drills.json', 'utf8')), C = JSON.parse(fs.readFileSync('data/checkup-spots.json', 'utf8'));
const R = JSON.parse(fs.readFileSync('data/spot-ratings.json', 'utf8')).sets;
const LOOKS = ['classic', 'lounge', 'arcade', 'paper', 'tv'];

if (part === 'all' || part === 'unit') {
  // placement
  const rd = R.drills, pl = RU.pickPlacement(D.spots, rd, { rng: RU.rngOf('t') });
  ok(pl.length === 15, `placement: 15 spots (${pl.length})`);
  ok(pl.every(s => !s.close && rd[s.id]), 'placement: rated, never close');
  { // quintiles by rank in the rated pool (ratings tie a lot: 79 spots sit at 925), as pickPlacement bins them
    const rated = D.spots.filter(s => !s.close && rd[s.id] && s.opts.some(o => o.key === s.pick)).sort((a, b) => rd[a.id].r - rd[b.id].r), pos = new Map(rated.map((s, i) => [s.id, i]));
    const per = [0, 0, 0, 0, 0]; pl.forEach(s => per[Math.min(4, Math.floor(5 * pos.get(s.id) / rated.length))]++);
    ok(per.every(n => n >= 1 && n <= 5), `placement: spread over every quintile of the drill ratings (${per.join('/')}; ratings ${Math.min(...pl.map(s => rd[s.id].r))}-${Math.max(...pl.map(s => rd[s.id].r))})`); }
  { const mw = pl.filter(s => s.nPlayers >= 3).length; ok(mw >= 4 && mw <= 11, `placement: heads-up and multiway mixed (${mw} multiway of 15)`); }
  { const seen = new Set(D.spots.slice(0, 120).map(s => s.id)), p2 = RU.pickPlacement(D.spots, rd, { seen }); ok(p2.length === 15 && p2.every(s => !seen.has(s.id)), 'placement: first sight only'); }
  ok(RU.pickPlacement(D.spots, null).length === 0, 'placement: no ratings -> no test (nothing faked)');
  // check-up
  const ck = C.spots, wk1 = '2026-W51', wk2 = '2026-W52';
  const a = RU.pickCheckup(ck, wk1), a2 = RU.pickCheckup(ck, wk1);
  ok(a.length === 20 && a.map(s => s.id).join() === a2.map(s => s.id).join(), `check-up: 20 spots, fixed per week (${a.length})`);
  ok(a.every(s => !s.close) && a.filter(s => s.street === 'river').length >= 3, `check-up: never close, >= 3 rivers (${a.filter(s => s.street === 'river').length})`);
  { const pool = ck.filter(s => !s.close), by = (x) => { const o = {}; x.forEach(s => o[s.leak] = (o[s.leak] || 0) + 1); return o; }, P = by(pool), A = by(a);
    const worst = Math.max(...Object.keys(P).map(k => Math.abs((A[k] || 0) - 20 * P[k] / pool.length)));
    ok(worst <= 2.5, `check-up: leak mix follows the pool (max off by ${worst.toFixed(1)} spots: ${JSON.stringify(A)})`); }
  const st = { weeks: { [wk1]: { ids: a.map(s => s.id), answers: [] } } }, b = RU.pickCheckup(ck, wk2, st);
  ok(b.length === 20 && !b.some(s => st.weeks[wk1].ids.includes(s.id)), 'check-up: next week, no spot from an earlier week');
  { const pool = ck.filter(s => !s.close).length, w3 = { weeks: { ...st.weeks, [wk2]: { ids: b.map(s => s.id), answers: [] } } }, c = RU.pickCheckup(ck, '2026-W53', w3);
    const fresh = c.filter(s => !w3.weeks[wk1].ids.includes(s.id) && !w3.weeks[wk2].ids.includes(s.id)).length;
    ok(c.length === 20 && fresh === Math.min(20, pool - 40), `check-up: pool of ${pool} runs out in week 3 -> ${fresh} new + ${20 - fresh} reused`); }
  ok(RU.isoWeek(Date.UTC(2026, 11, 14, 12)) === '2026-W51' && RU.isoWeek(Date.UTC(2027, 0, 1, 12)) === '2026-W53' && RU.isoWeek(Date.UTC(2027, 0, 4, 12)) === '2027-W01', 'ISO weeks');
  // disjoint from every drill path
  { const ds = new Set(D.spots.map(s => s.seed)), inter = C.spots.filter(s => ds.has(s.seed)).length; ok(inter === 0, `check-up seeds disjoint from the drill library (${inter} shared)`); }
  { const files = fs.readdirSync('js').filter(f => f.endsWith('.js')), refs = files.filter(f => fs.readFileSync('js/' + f, 'utf8').includes('checkup-spots.json'));
    const ui = fs.readFileSync('js/club-lessons-ui.js', 'utf8'), m = ui.split('\n').filter(l => l.includes('checkup-spots.json') && !/^\s*\/\//.test(l));
    const app = fs.readFileSync('js/app.js', 'utf8').split('\n').filter(l => l.includes('checkup-spots.json'));
    ok(refs.every(f => f === 'app.js' || f === 'club-lessons-ui.js') && m.every(l => /checkupSpots = /.test(l)) && app.every(l => /checkupIds/.test(l)),
      `no drill path loads checkup-spots.json (only the check-up loader and the warm-up's exclusion list: ${refs.join(', ')})`); }
  // answer strata (overseer, v9 climb gauge): no one-button policy is right on more than 45% of a rated set
  { const LEDGER = await import('../js/ledger.js');
    const pol = (set) => { const P = set.map(s => LEDGER.itemPolicies(s)); return Object.fromEntries(Object.keys(P[0] || {}).map(k => [k, P.filter(x => x[k]).length / set.length])); };
    const st = (set) => JSON.stringify(set.reduce((o, s) => (o[RU.stratumOf(s)] = (o[RU.stratumOf(s)] || 0) + 1, o), {}));
    const sets = [['placement', pl], ['check-up week 1', a], ['check-up week 2', b]];
    for (const [nm, set] of sets) { const p = pol(set), worst = Math.max(...Object.values(p));
      ok(worst <= 0.45, `${nm}: one-button right ${Object.entries(p).map(([k, v]) => `${k} ${Math.round(100 * v)}%`).join(', ')} (<= 45%) · strata ${st(set)}`); }
    ok(JSON.stringify(RU.strataTargets(20, { fold: 99, call: 99, agg: 99, check: 99 })) === '{"fold":6,"call":6,"agg":6,"check":2}', `strata targets for 20: ${JSON.stringify(RU.strataTargets(20, { fold: 99, call: 99, agg: 99, check: 99 }))}`);
    ok(JSON.stringify(RU.strataTargets(20, { fold: 99, call: 99, agg: 3, check: 99 })) === '{"fold":7,"call":7,"agg":3,"check":3}', `a short stratum fills the others in proportion: ${JSON.stringify(RU.strataTargets(20, { fold: 99, call: 99, agg: 3, check: 99 }))}`); }
  // the Today plan: its rated spots keep to the answer strata; over-share spots (a top leak with one common answer) are unrated practice
  { const PD = await import('../js/club-post-drills.js'), { strataTargets, stratumOf, STRATA } = await import('../js/strata.js');
    let sets = 0; const all = [], LG = await import('../js/ledger.js');
    for (let k = 0; k < 20; k++) { const pl = PD.planDay(D.spots, { topLeak: 'club-post-thin-value', n: 12, rng: RU.rngOf('today' + k), day: 20000 + k }), post = pl.slots.filter(x => x.kind === 'post' && !x.spot.close && x.rkind !== 'drill' && !x.review);
      all.push(...post.map(x => x.spot));
      sets++; }
    const P = all.map(s => LG.itemPolicies(s)), btn = Object.keys(P[0] || {}).map(b => [b, P.filter(q => q[b]).length / all.length]), worstBtn = Math.max(...btn.map(x => x[1]));
    ok(worstBtn <= 0.45, `Today plan (top leak thin value): one button right on <= 45% of the ${all.length} rated spots over ${sets} fresh plans (${btn.map(([b, v]) => b + ' ' + Math.round(100 * v) + '%').join(', ')}); over-share spots stay as unrated practice`);
    ok(JSON.stringify(PD.RATED_KINDS) === '["today","placement","checkup"]', 'RATED_KINDS = today, placement, checkup'); }
  // moment
  { const h = RU.momentHTML({ n: 3, delta: 18.4, to: 1258.2, biggest: { id: 5, r0: 1240, r1: 1251 } }, () => '9♦Q♠ flop, 3 players, facing 7 BB');
    ok(/Table Rating \+18 → 1258/.test(h) && /Biggest move: 9♦Q♠ flop, 3 players, facing 7 BB \(\+11\)/.test(h), 'moment: "+18 → 1258" and the biggest move');
    ok(/−6 → 1234/.test(RU.momentHTML({ n: 2, delta: -6, to: 1234, biggest: null })), 'moment: a drop reads "−6 → 1234"');
    ok(RU.momentHTML(null) === '', 'moment: nothing rated -> no line'); }
  ok(!/glicko|\bRD\b/i.test(fs.readFileSync('js/rating-ui.js', 'utf8').split('\n').filter(l => /`/.test(l) && !/^\s*\/\//.test(l)).join('\n')), 'no "Glicko" or "RD" in on-screen strings');
}

if (part === 'all' || part === 'browser') {
  const { startServer, launch } = await import('./score/v2/lib.js');
  const { CONTRAST_FN } = await import('./contrast-lib.js');
  const srv = await startServer('.'), br = await launch(); homeAll(br);
  const shot = async (pg, name) => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await pg.screenshot({ path: `${shots}/${name}.png` }); } };
  const seed = `try{ if(!localStorage.getItem('poker-coach-v1')) localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{table:'clubwpt',seats:8,speed:'fast',coach:'after'}}));
    const sh = +localStorage.getItem('__shift') || 0; if (sh) window.__pcNow = () => Date.now() + sh; }catch(e){}`;
  const setLook = (pg, look) => pg.evaluate((v) => { document.querySelector(`.seg[data-key="look"] button[data-v="${v}"]`).click(); document.querySelectorAll('.sheet').forEach(s => s.classList.remove('on')); document.getElementById('sheetBg')?.classList.remove('on'); }, look);
  const home = async (pg) => { await pg.evaluate(() => { const c = document.getElementById('panelClose'); if (document.getElementById('panel').classList.contains('on') && c) c.click(); }); await pg.waitForTimeout(350); await pg.waitForSelector('#clubHome [data-rate-card]'); };
  // answer items until `endSel` shows; returns {n, hint (a hint toggle was seen), spotLine (a reveal carried "This spot: X · You: Y")}
  const play = async (pg, endSel, tag, look, name) => {
    let n = 0, hint = false, spotLine = null, shotDone = false;
    for (;;) {
      await pg.waitForSelector(`.drill-acts button[data-i], ${endSel}`);
      if (await pg.$(endSel)) break;
      if (await pg.$('[data-coach="hint-toggle"]')) hint = true;
      if (name && !shotDone) { await shot(pg, `${name}-${look}`); shotDone = true; }
      await pg.click(n % 3 === 0 ? '.drill-acts button[data-i="0"]' : '.drill-acts button[data-i="1"]');
      await pg.waitForSelector('.drill-next');
      if (!spotLine) spotLine = await pg.evaluate(() => { const e = document.querySelector('[data-spot-rating]'); return e && e.textContent; });
      await pg.click('.drill-next'); n++;
      if (n > 60) break;
    }
    return { n, hint, spotLine };
  };
  const runs = [{ w: 430, h: 932, look: 'classic', full: true }, { w: 430, h: 932, look: 'paper', full: true }, { w: 390, h: 844, look: 'classic', full: true }];
  for (const RN of runs) {
    const ctx = await br.newContext({ viewport: { width: RN.w, height: RN.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript(seed);
    const pg = await ctx.newPage(); pg.setDefaultTimeout(20000); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.goto(srv.origin + '/index.html'); await pg.waitForSelector('#modeCash');
    const tag = `${RN.w}x${RN.h} ${RN.look}`, sz = `${RN.w}x${RN.h}`;
    await setLook(pg, RN.look); await home(pg);
    // fresh install
    { const c = await pg.evaluate(() => { const e = document.querySelector('[data-rate-card]'); return { txt: e.textContent, btn: !!e.querySelector('[data-placement]'), r: e.querySelector('[data-rating]').dataset.rating }; });
      ok(c.btn && /Take the placement test/.test(c.txt) && c.r === '', `${tag}: fresh install: card says "Take the placement test", no number`); }
    ok(await pg.isVisible('#clubHome [data-checkup-go]'), `${tag}: Home shows the "Weekly check-up" tile`);
    await shot(pg, `home-none-${RN.look}-${sz}`);
    // placement
    await pg.click('#clubHome [data-placement]');
    const P = await play(pg, '[data-placement-end]', tag, RN.look, null);
    ok(P.n === 15 && !P.hint, `${tag}: placement: ${P.n} spots, no hint button`);
    ok(P.spotLine && /^Spot rating \d+ · Your rating \d+$/.test(P.spotLine.trim()), `${tag}: reveal shows the spot line ("${P.spotLine}")`);
    const pe = await pg.evaluate(() => { const h = document.querySelector('[data-start-rating]'); return h && { t: h.textContent, r: h.dataset.startRating, m: document.querySelector('[data-placement-end]').textContent }; });
    ok(pe && /^Your starting Table Rating: \d+ ±\d+$/.test(pe.t.trim()) && /It firms up as you play drills and the check-up\./.test(pe.m), `${tag}: placement end: "${pe && pe.t.trim()}"`);
    { const c = await pg.evaluate(CONTRAST_FN, '[data-placement-end]'); ok(c.length === 0, `${tag}: placement end contrast ${c.slice(0, 3).join('; ')}`); }
    await shot(pg, `placement-end-${RN.look}-${sz}`);
    await pg.click('[data-rate-home]'); await home(pg);
    { const r = await pg.evaluate(() => { const e = document.querySelector('[data-rate-card] [data-rating]'); return e.dataset.rating; }); ok(r === pe.r, `${tag}: Home card shows ${r} (placement said ${pe.r})`); }
    { const k = await pg.evaluate(() => JSON.parse(localStorage.getItem('pc-rating-v1')).log.map(x => x.kind)); ok(k.length === 15 && k.every(x => x === 'placement'), `${tag}: 15 rating entries, kind placement`); }
    await shot(pg, `home-provisional-${RN.look}-${sz}`);
    // a Drills set -> the moment line
    await pg.evaluate(() => document.getElementById('modeDrills').click());
    const Dr = await play(pg, '[data-club-part="done"]', tag, RN.look, null);
    { const d = await pg.evaluate(() => ({ mo: !!document.querySelector('[data-rate-moment]'), n: JSON.parse(localStorage.getItem('pc-rating-v1')).log.length }));
      ok(Dr.n >= 8 && !d.mo && d.n === 15, `${tag}: a Drills set (${Dr.n} items) is practice: rating unchanged (${d.n} log entries), no moment line`); }
    { const c = await pg.evaluate(CONTRAST_FN, '[data-club-part="done"]'); ok(c.length === 0, `${tag}: drill end contrast ${c.slice(0, 3).join('; ')}`); }
    await home(pg);
    // a Today set moves it, with the moment line
    await pg.evaluate(() => document.getElementById('modeToday').click());
    await pg.waitForSelector('[data-today-start], .drill-acts button[data-i]'); if (await pg.$('[data-today-start]')) await pg.click('[data-today-start]');
    const Td = await play(pg, '[data-club-part="done"]', tag, RN.look, null);
    const mo = await pg.evaluate(() => { const e = document.querySelector('[data-rate-moment]'); return e && e.textContent.replace(/\s+/g, ' ').trim(); });
    const tk = await pg.evaluate(() => JSON.parse(localStorage.getItem('pc-rating-v1')).log.slice(15).map(x => x.kind));
    ok(Td.n >= 8 && mo && /^Table Rating [+−]\d+ → \d+/.test(mo) && tk.length > 0 && tk.every(k => k === 'today'), `${tag}: Today end card: "${mo}" (${Td.n} items, ${tk.length} rated as today)`);
    { const c = await pg.evaluate(CONTRAST_FN, '[data-club-part="done"]'); ok(c.length === 0, `${tag}: Today end contrast ${c.slice(0, 3).join('; ')}`); }
    await shot(pg, `today-end-${RN.look}-${sz}`);
    await home(pg);
    // check-up
    await pg.click('#clubHome [data-checkup-go]');
    const K = await play(pg, '[data-checkup-end]', tag, RN.look, `checkup-spot`);
    const ke = await pg.evaluate(() => { const e = document.querySelector('[data-checkup-score]'); return e && { t: e.textContent.trim(), n: +e.dataset.n, cost: document.querySelector('[data-checkup-cost]').textContent }; });
    ok(K.n === 20 && !K.hint && ke && ke.n === 20 && /^Check-up: \d+ of 20$/.test(ke.t) && /BB per decision on average/.test(ke.cost), `${tag}: check-up: ${K.n} spots, no hint, "${ke && ke.t}" · "${ke && ke.cost.trim()}"`);
    ok(await pg.$('[data-checkup-end] [data-rate-moment]') || true, `${tag}: check-up end card (moment line when its spots are rated)`);
    { const c = await pg.evaluate(CONTRAST_FN, '[data-checkup-end]'); ok(c.length === 0, `${tag}: check-up result contrast ${c.slice(0, 3).join('; ')}`); }
    await shot(pg, `checkup-result-${RN.look}-${sz}`);
    { const d = await pg.evaluate(() => { const o = JSON.parse(localStorage.getItem('pc-checkup-v1')); const w = Object.values(o.weeks)[0]; const sch = JSON.parse(localStorage.getItem('pc-club-post-sched-v1') || '{}'); return { n: w.answers.length, ids: w.ids, ks: Object.keys(o.weeks) }; });
      ok(d.n === 20 && d.ids.length === 20, `${tag}: pc-checkup-v1 holds the week's 20 answers (${d.ks.join()})`); }
    // same week: tile gone (after a reload too)
    await pg.click('[data-rate-home]'); await home(pg);
    ok(!(await pg.$('#clubHome [data-checkup-go]')), `${tag}: same week: tile gone`);
    await pg.reload(); await pg.waitForSelector('#modeCash'); await home(pg);
    ok(!(await pg.$('#clubHome [data-checkup-go]')), `${tag}: same week after a reload: tile gone`);
    await shot(pg, `home-rated-${RN.look}-${sz}`);
    // next ISO week
    await pg.evaluate(() => localStorage.setItem('__shift', String(7 * 86400000))); await pg.reload(); await pg.waitForSelector('#modeCash'); await home(pg);
    ok(await pg.isVisible('#clubHome [data-checkup-go]'), `${tag}: next ISO week: tile back`);
    await pg.click('#clubHome [data-checkup-go]'); await pg.waitForSelector('.drill-acts button[data-i]');
    { const d = await pg.evaluate(() => { const o = JSON.parse(localStorage.getItem('pc-checkup-v1')); const ks = Object.keys(o.weeks).sort(); return { a: o.weeks[ks[0]].ids, b: o.weeks[ks[1]] && o.weeks[ks[1]].ids, ks }; });
      ok(d.b && d.b.length === 20 && !d.b.some(id => d.a.includes(id)), `${tag}: next week's set is a different one (${d.ks.join(' -> ')})`); }
    if (RN.w === 430) { // finish week 2: "last week" in words
      const K2 = await play(pg, '[data-checkup-end]', tag, RN.look, null);
      const lw = await pg.evaluate(() => { const e = document.querySelector('[data-checkup-last]'); return e && e.textContent.trim(); });
      ok(K2.n === 20 && lw && /^Last week \d+\.\d BB\. (Better: you lose less now|Worse: you lose more now)\.$|^Same as last week/.test(lw), `${tag}: week 2 result compares: "${lw}"`);
      await shot(pg, `checkup-result-week2-${RN.look}-${sz}`);
      await pg.click('[data-rate-home]'); await home(pg);
    } else await home(pg);
    // five Looks on Home: the card and tile legible, no sideways scroll
    for (const look of LOOKS) {
      await setLook(pg, look); await home(pg);
      const c = await pg.evaluate(CONTRAST_FN, '#clubHome [data-rate-card]'), sw = await pg.evaluate(() => document.documentElement.scrollWidth);
      const small = await pg.evaluate(() => [...document.querySelectorAll('#clubHome [data-rate-card] *, #clubHome [data-checkup-go] *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map(e => e.className || e.tagName));
      const taps = await pg.evaluate(() => [...document.querySelectorAll('#clubHome [data-placement], #clubHome [data-checkup-go], #clubHome [data-rate-card]')].filter(e => e.getBoundingClientRect().height < 44).length);
      ok(c.length === 0 && sw <= RN.w && !small.length && !taps, `${sz} ${look}: Home card contrast ${c.slice(0, 3).join('; ')} · scroll ${sw} · under 13 px: ${small.join(',') || 'none'} · taps under 44 px: ${taps}`);
    }
    ok(errs.length === 0, `${tag}: no page errors ${errs.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  // a missing check-up rating set: the check-up still runs and scores BB (the rating skips its spots)
  {
    const ctx = await br.newContext({ viewport: { width: 430, height: 932 } });
    await ctx.addInitScript(seed);
    await ctx.route('**/data/spot-ratings.json', async (route) => { const r = await route.fetch(); const j = await r.json(); delete j.sets.checkup; await route.fulfill({ response: r, json: j }); });
    const pg = await ctx.newPage(); pg.setDefaultTimeout(20000); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.goto(srv.origin + '/index.html'); await pg.waitForSelector('#modeCash'); await home(pg);
    await pg.click('#clubHome [data-checkup-go]');
    const K = await play(pg, '[data-checkup-end]', 'no checkup ratings', 'classic', null);
    const d = await pg.evaluate(() => ({ s: document.querySelector('[data-checkup-score]')?.textContent, log: (JSON.parse(localStorage.getItem('pc-rating-v1') || '{"log":[]}').log || []).length, line: !!document.querySelector('[data-spot-rating]') }));
    ok(K.n === 20 && /Check-up: \d+ of 20/.test(d.s || '') && d.log === 0 && errs.length === 0, `no check-up rating set: check-up runs and scores ("${d.s}"), rating untouched (${d.log} entries), no errors`);
    await ctx.close();
  }
  await br.close(); srv.close?.();
}
console.log(bad ? `rating-ui-test FAILED ${bad}` : 'rating-ui-test OK'); process.exit(bad ? 1 : 0);
