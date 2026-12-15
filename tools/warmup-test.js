#!/usr/bin/env node
// W1-WARM gates: node tools/warmup-test.js [--part unit|browser] [--shots dir]
// (a) planWarmup unit cases on the real ClubWPT drill library; (b) browser: Home -> sheet -> start -> answer all -> end card
// with 3 reminders -> Go play returns Home, at 430x932 and 390x844, five Looks, contrast >= 4.5:1, no page errors.
import fs from 'node:fs';
import * as WU from '../js/warmup.js';
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.split('=')[1] : d; };
const part = arg('part', 'all'), shots = arg('shots', null);
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const D = JSON.parse(fs.readFileSync('data/postflop-club-drills.json', 'utf8'));
const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

if (part === 'all' || part === 'unit') {
  const spots = D.spots, base = { spots, pace: 20, rng: seeded(7) };
  // count = minutes x pace
  for (const [m, pace, want] of [[3, 20, 9], [5, 20, 15], [8, 20, 24], [5, null, 15], [5, 30, 10]]) {
    const p = WU.planWarmup({ minutes: m }, { ...base, pace });
    ok(p.length === want, `count: ${m} min at ${pace || 'default'} s/spot -> ${p.length} (want ${want})`);
  }
  const p0 = WU.planWarmup({ minutes: 8 }, base);
  ok(p0.every(s => !s.close && WU.matters(s) > WU.FLAT_BB), `no flat or close spots (${p0.length} spots, min BB at stake ${Math.min(...p0.map(WU.matters)).toFixed(2)})`);
  ok(p0.some(s => s.street === 'river'), 'at least one river spot');
  { let run = 1, maxRun = 1; for (let i = 1; i < p0.length; i++) { run = p0[i].leak === p0[i - 1].leak ? run + 1 : 1; maxRun = Math.max(maxRun, run); } ok(maxRun <= 2, `at most 2 in a row of one leak (max ${maxRun})`); }
  ok(new Set(p0.map(s => s.id)).size === p0.length, 'no spot twice');
  // river forced even when river spots score low
  { const noRiverLeak = spots.filter(s => s.street !== 'river').map(s => s.leak); const p = WU.planWarmup({ minutes: 3 }, { ...base, leaks: ['club-post-mw-cbet', 'club-post-over-fold'] }); ok(p.some(s => s.street === 'river'), `river present with flop/turn leaks on top (${noRiverLeak.length ? 'ok' : ''})`); }
  // leak weighting
  { const L = ['club-post-call-maniac', 'club-post-fold-river'], p = WU.planWarmup({ minutes: 5 }, { ...base, leaks: L }), q = WU.planWarmup({ minutes: 5 }, base);
    const share = (x) => x.filter(s => L.includes(s.leak)).length / x.length;
    ok(share(p) >= 0.5 && share(p) > share(q), `top 2 leaks weigh most: ${(100 * share(p)).toFixed(0)}% of the set vs ${(100 * share(q)).toFixed(0)}% with no leaks`); }
  // due spots come in
  { const due = spots.filter(s => !s.close && WU.matters(s) > 0.5 && s.leak === 'club-post-thin-value').slice(0, 3).map(s => s.id); const p = WU.planWarmup({ minutes: 5 }, { ...base, due });
    ok(due.filter(id => p.some(s => s.id === id)).length >= 2, `due misses weigh up (${due.filter(id => p.some(s => s.id === id)).length} of 3 due in the set)`); }
  // type chips change the mix
  { const pool = spots.filter(s => !s.close && WU.matters(s) > 0.5), hasM = pool.filter(s => WU.typeMatch(s, 'maniac')).length;
    const p = WU.planWarmup({ minutes: 5, types: ['maniac'] }, { ...base, leaks: ['club-post-thin-value', 'club-post-mw-cbet'] }), q = WU.planWarmup({ minutes: 5 }, { ...base, leaks: ['club-post-thin-value', 'club-post-mw-cbet'] });
    const sh = (x) => x.filter(s => WU.typeMatch(s, 'maniac')).length / x.length;
    ok(hasM > 0 && sh(p) >= 0.4, `maniac chip: ${(100 * sh(p)).toFixed(0)}% maniac spots (pool has ${hasM}); without the chip ${(100 * sh(q)).toFixed(0)}%`);
    const t = WU.planWarmup({ minutes: 5, types: ['tight'] }, base), st = WU.planWarmup({ minutes: 5, types: ['stations'] }, base);
    ok(t.map(s => s.id).join() !== st.map(s => s.id).join() && sh(t) !== null, `tight vs stations chips give different sets (tight ${t.filter(s => WU.typeMatch(s, 'tight')).length}, stations ${st.filter(s => WU.typeMatch(s, 'stations')).length} matching)`); }
  // check-up pool never
  { const ck = spots.map(s => s.id).filter((_, i) => i % 2 === 0), p = WU.planWarmup({ minutes: 8 }, { ...base, checkup: ck }); ok(p.length && p.every(s => !ck.includes(s.id)), `no check-up ids (${ck.length} held out, ${p.length} served)`); }
  // shown as new in the last 2 days: avoided when alternatives exist
  { const today = 20000, shown = Object.fromEntries(spots.slice(0, 150).map(s => [s.id, today - 1])), p = WU.planWarmup({ minutes: 5 }, { ...base, shown, today });
    ok(p.every(s => !(s.id in shown)), 'spots dealt in the last 2 days skipped when alternatives exist');
    const all = Object.fromEntries(spots.map(s => [s.id, today])), p2 = WU.planWarmup({ minutes: 5 }, { ...base, shown: all, today }); ok(p2.length === 15, 'all seen recently: still a full set'); }
  // reminders
  { const r = WU.reminders([{ leak: 'club-post-fold-river', miss: true }, { leak: 'club-post-fold-river', miss: true }, { leak: 'club-post-mw-cbet', miss: true }, { leak: 'club-post-thin-value', miss: false }], ['club-post-call-maniac']);
    ok(r.length === 3 && r[0].id === 'club-post-fold-river' && r[1].id === 'club-post-mw-cbet' && r[2].id === 'club-post-call-maniac', `reminders: misses first, then top leaks (${r.map(x => x.id).join(', ')})`);
    const z = WU.reminders([], []); ok(z.length === 3 && new Set(z.map(x => x.text)).size === 3, 'reminders: always three distinct lines');
    ok(Object.values(WU.REMIND).every(t => !/\b(solver|EV|GTO|equity|range|MDF)\b/i.test(t)), 'reminders in table words (no solver jargon)'); }
}

if (part === 'all' || part === 'browser') {
  const { startServer, launch } = await import('./score/v2/lib.js');
  const { CONTRAST_FN } = await import('./contrast-lib.js');
  const srv = await startServer('.'), br = await launch();
  const SIZES = [{ n: '430x932', w: 430, h: 932 }, { n: '390x844', w: 390, h: 844 }];
  const shot = async (pg, name) => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await pg.screenshot({ path: `${shots}/${name}.png` }); } };
  const seed = `try{ if(!localStorage.getItem('poker-coach-v1')) localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{table:'clubwpt',seats:8,speed:'fast',coach:'after'}}));
    if(!localStorage.getItem('pc-club-post-v1')) localStorage.setItem('pc-club-post-v1',JSON.stringify({v:1,ids:{'club-post-fold-river':{n:30,m:12,loss:20,seq:{f:'',l:''},last:1},'club-post-thin-value':{n:30,m:6,loss:6,seq:{f:'',l:''},last:1}}})); }catch(e){}`;
  const setLook = (pg, look) => pg.evaluate((v) => document.querySelector(`.seg[data-key="look"] button[data-v="${v}"]`).click(), look);
  for (const S of SIZES) {
    const ctx = await br.newContext({ viewport: { width: S.w, height: S.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript(seed);
    const pg = await ctx.newPage(); pg.setDefaultTimeout(15000); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.goto(srv.origin + '/index.html'); await pg.waitForSelector('#modeCash');
    const looks = S.n === '430x932' ? ['classic', 'lounge', 'arcade', 'paper', 'tv'] : ['classic'];
    for (const look of looks) {
      await setLook(pg, look); await pg.evaluate(() => { document.querySelectorAll('.sheet').forEach(s => s.classList.remove('on')); document.getElementById('sheetBg')?.classList.remove('on'); });
      const tag = `${S.n} ${look}`;
      ok(await pg.isVisible('#modeWarm'), `${tag}: Home shows "Warm up before you play"`);
      await pg.click('#modeWarm'); await pg.waitForSelector('[data-wu-sheet]');
      ok(await pg.isVisible('[data-wu-table=clubwpt][aria-pressed=true]') && await pg.isVisible('[data-wu-min="5"][aria-pressed=true]') && (await pg.$$('[data-wu-type]')).length === 4, `${tag}: sheet (ClubWPT, 5 min default, 4 table chips)`);
      await pg.click('[data-wu-type=maniac]'); await pg.click('[data-wu-min="3"]');
      ok(await pg.isVisible('[data-wu-type=maniac][aria-pressed=true]'), `${tag}: chip toggles on`);
      { const c = await pg.evaluate(CONTRAST_FN, '[data-wu-sheet]'); ok(c.length === 0, `${tag}: sheet contrast >= 4.5:1 ${c.slice(0, 4).join('; ')}`); }
      if (look === 'classic' || look === 'paper') await shot(pg, `sheet-${look}-${S.n}`);
      await pg.click('[data-wu-start]');
      let n = 0, shotDone = false;
      for (;;) {
        await pg.waitForSelector('[data-club-item=post], [data-wu-end]');
        if (await pg.$('[data-wu-end]')) break;
        if (!shotDone && (look === 'classic' || look === 'paper')) { await shot(pg, `spot-${look}-${S.n}`); shotDone = true; }
        await pg.click(n % 3 === 0 ? '.drill-acts button[data-i="0"]' : '.drill-acts button[data-i="1"]');
        await pg.waitForSelector('.drill-next'); if (n === 0) { const c = await pg.evaluate(CONTRAST_FN, '.drill-out'); ok(c.length === 0, `${tag}: reveal contrast ${c.slice(0, 3).join('; ')}`); }
        await pg.click('.drill-next'); n++;
        if (n > 40) break;
      }
      const end = await pg.evaluate(() => { const e = document.querySelector('[data-wu-end]'); return e && { right: +e.dataset.wuRight, n: +e.dataset.wuN, head: e.querySelector('[data-wu-score]').textContent, rem: [...e.querySelectorAll('[data-wu-reminder]')].map(x => x.textContent), btns: e.querySelectorAll('button').length }; });
      ok(end && end.n === n && n === 9 && end.head === `Warmed up: ${end.right} of ${end.n}.`, `${tag}: answered ${n}, end card "${end && end.head}"`);
      ok(end && end.rem.length === 3 && end.btns === 1, `${tag}: 3 reminders, one button (${end && end.rem.join(' | ')})`);
      { const c = await pg.evaluate(CONTRAST_FN, '[data-wu-end]'); ok(c.length === 0, `${tag}: end card contrast ${c.slice(0, 4).join('; ')}`); }
      { const sw = await pg.evaluate(() => document.documentElement.scrollWidth); ok(sw <= S.w, `${tag}: no sideways scroll (${sw})`); }
      if (look === 'classic' || look === 'paper') await shot(pg, `end-${look}-${S.n}`);
      await pg.click('[data-wu-go]');
      await pg.waitForTimeout(300);
      ok(await pg.isVisible('#modeWarm') && await pg.evaluate(() => document.getElementById('menu').classList.contains('on')), `${tag}: Go play returns Home`);
      const prefs = await pg.evaluate(() => JSON.parse(localStorage.getItem('pc-warmup-v1')));
      ok(prefs.minutes === 3 && prefs.types.includes('maniac'), `${tag}: last choices remembered`);
      await pg.evaluate(() => localStorage.removeItem('pc-warmup-v1'));
    }
    // 6-max: sheet without chips, start opens the 6-max drills
    await pg.click('#modeWarm'); await pg.waitForSelector('[data-wu-sheet]'); await pg.click('[data-wu-table="6max"]');
    ok((await pg.$$('[data-wu-type]')).length === 0, `${S.n}: 6-max sheet has no table chips`);
    await pg.click('[data-wu-start]'); await pg.waitForTimeout(1500);
    ok(await pg.evaluate(() => JSON.parse(localStorage.getItem('poker-coach-v1')).settings.table !== 'clubwpt' && !!document.querySelector('#panelBody .drill, .panel-body .drill, [data-pf], .drill')), `${S.n}: 6-max start opens drills at the 6-max table`);
    ok(errs.length === 0, `${S.n}: no page errors ${errs.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  await br.close(); srv.close?.();
}
console.log(bad ? `warmup-test FAILED ${bad}` : 'warmup-test OK'); process.exit(bad ? 1 : 0);
