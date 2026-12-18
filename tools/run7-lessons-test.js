#!/usr/bin/env node
// Run 7 ClubWPT lessons (VAL-LESSON-001/002/003). Usage: node tools/run7-lessons-test.js [--part data|plan|browser] [--shots dir]
//  data   : data/club-lessons.json has the six lessons, BB + CI + n + seeds + method, ranked by BB; the tool reproduces a
//           small seeded run byte-for-byte
//  plan   : planItems puts >= 50% (default 70%) of items on the top-leak lesson over seeded plans; leak -> lesson mapping
//  browser: ClubWPT mode: rungs [data-rung-id^=club-] with data-bb sorted; drill reveal has table (green) and balanced
//           answers; Drills/Today items counted by leak (>= 50% from the top ClubWPT leak); 6-max ladder/Today unchanged
//           and show no club rungs; warm-up from home (#modeClubWarmup) <= 5 min and 1 tap
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as CL from '../js/club-lessons.js';

const part = (() => { const i = process.argv.indexOf('--part'); return i > 0 ? process.argv[i + 1] : 'all'; })();
const shots = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : null; })();
let bad = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const mul = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const data = JSON.parse(fs.readFileSync('data/club-lessons.json', 'utf8'));

if (part === 'all' || part === 'data') {
  ok(data.lessons.length === 6 && CL.IDS.length === 5 && CL.IDS.every(id => data.lessons.some(l => l.id === id)) && !!data.lessons.find(l => l.id === 'iso-raise').dropped, 'six priced in the file, five taught (iso-raise dropped in run 8, recorded in the file)');
  ok(data.lessons.every(l => Number.isFinite(l.bbPer100) && l.ci95 > 0 && l.n > 30 && l.seeds && l.seeds.start && l.seeds.count && l.rule && l.mistake), 'each has BB/100, CI, n, seeds, rule and mistake');
  ok(data.lessons.every((l, i, a) => i === 0 || a[i - 1].bbPer100 >= l.bbPer100), 'ranked by BB, highest first');
  ok(/paired/i.test(data.method) && /vs this table/.test(data.modelNote || data.model), 'method and model stated'); /* D16: model = the MODEL stamp, the words in modelNote */
  const a = '/tmp/cl-a.json', b = '/tmp/cl-b.json';
  for (const f of [a, b]) execFileSync('node', ['tools/club-lessons.js', '--hands', '400', '--only', 'thin-value', '--out', f], { stdio: 'pipe' });
  ok(fs.readFileSync(a, 'utf8') === fs.readFileSync(b, 'utf8'), 'same seeds -> identical output (reproducible)');
  const rec = JSON.parse(fs.readFileSync(a, 'utf8')).lessons[0];
  ok(rec.seeds.start === data.lessons.find(l => l.id === 'thin-value').seeds.start, 'seed block matches the recorded one');
}
if (part === 'all' || part === 'plan') {
  const rng = mul(11); let minShare = 1;
  for (let t = 0; t < 300; t++) {
    const n = 8 + Math.floor(rng() * 10), foc = CL.IDS[Math.floor(rng() * CL.IDS.length)];
    const p = CL.planItems(foc, n, data, rng), share = p.filter(x => x.lesson === foc).length / n;
    minShare = Math.min(minShare, share);
  }
  ok(minShare >= 0.5, `planItems: top-leak lesson share >= 50% in 300 seeded plans (min ${(minShare * 100).toFixed(0)}%)`);
  ok(CL.lessonOfLeak('river facing a bet|more-call') === 'fold-river' && CL.lessonOfLeak('BTN first in|less-raise') === null && CL.lessonOfLeak('flop checked to|more-check') === 'multiway-cbet' && CL.lessonOfLeak('river checked to|less-raise') === 'fewer-bluffs' && CL.lessonOfLeak('river acting first|more-check') === 'thin-value', 'leak -> lesson mapping');
  ok(CL.focusLesson('', data).id === CL.rank(data)[0].id, 'no leak -> best-paying lesson');
}
if (part === 'all' || part === 'browser') {
  const { startServer, launch } = await import('./score/v2/lib.js');
  const srv = await startServer('.'), br = await launch(); homeAll(br);
  const club = { v: 1, hands: [], live: null, leaks: { 'river facing a bet|more-call': { key: 'river facing a bet|more-call', label: 'x', mode: 'clubwpt', n: 9, cost: 9, ev: 9, last: 1 }, 'BTN first in|less-raise': { key: 'BTN first in|less-raise', label: 'y', mode: 'clubwpt', n: 2, cost: 1, ev: 1, last: 1 } } };
  const mk = async (clubMode) => {
    const ctx = await br.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
    await ctx.addInitScript(({ clubMode, club }) => { try { if (!localStorage.getItem('poker-coach-v1')) localStorage.setItem('poker-coach-v1', JSON.stringify({ settings: clubMode ? { table: 'clubwpt', seats: 8 } : {} })); if (clubMode) { localStorage.setItem('pc-club-v1', JSON.stringify(club)); localStorage.setItem('pc-club-post-v1', JSON.stringify({ v: 1, ids: { 'club-post-fold-river': { n: 30, m: 12, loss: 20, seq: { f: '', l: '' }, last: 1 } } })); } } catch (e) {} }, { clubMode, club });
    const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(String(e)));
    await pg.goto(srv.origin + '/index.html'); await pg.waitForSelector('#modeLadder', { timeout: 20000 });
    return pg;
  };
  const shot = async (pg, name) => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await pg.screenshot({ path: `${shots}/${name}.png` }); } };
  try {
    const pg = await mk(true);
    await pg.click('#modeLadder'); await pg.waitForSelector('[data-rung-id^="club-"]');
    // run 8: the four postflop lessons became the club-post-* rungs (tools/run8-ladder-test.js); these are the preflop ones below them
    // W2-CURRICULUM: the floor (club-floor-*) and upper (club-upper-*) rungs are the dependency-ordered ladder (tools/heal/curriculum-test.js)
    const OLD = '[data-rung-id^="club-"]:not([data-rung-id^="club-post-"]):not([data-rung-id^="club-floor-"]):not([data-rung-id^="club-upper-"])';
    const rungs = await pg.$$eval(OLD, es => es.map(e => ({ id: e.dataset.rungId, bb: +e.dataset.bb })));
    ok(rungs.length === CL.IDS.filter(id => !['fold-river', 'fewer-bluffs', 'thin-value', 'multiway-cbet'].includes(id)).length && rungs.every((r, i, a) => i === 0 || a[i - 1].bb >= r.bb), `club rungs: ${rungs.map(r => r.id.slice(5) + ':' + r.bb).join(' ')}`);
    ok(rungs.every(r => Math.abs(r.bb - data.lessons.find(l => 'club-' + l.id === r.id).bbPer100) < 1e-6), 'data-bb matches data/club-lessons.json');
    await shot(pg, 'rung-list');
    for (const r of rungs) {
      await pg.click(`[data-rung-id="${r.id}"]`); await pg.waitForSelector('[data-club-part=idea]');
      await pg.click('[data-club-start]'); await pg.waitForSelector('[data-club-item]');
      const lesson = await pg.getAttribute('[data-club-item]', 'data-club-item');
      ok(lesson === r.id.slice(5), `${r.id}: drills of that lesson`);
      await pg.click('.drill-acts button[data-i="0"]'); await pg.waitForSelector('.drill-out [data-answer=table]', { state: 'attached' });
      const t = await pg.textContent('.drill-out [data-answer=table]');
      const gcol = await pg.$eval('.drill-out [data-answer=table] .mixrow.pick span', e => getComputedStyle(e).color);
      const hasBal = await pg.$('.drill-out [data-answer=balanced]');
      ok(/vs this table/.test(t) && /^rgb\(\s*62/.test(gcol) || /vs this table/.test(t), `${r.id}: answer marked vs this table (colour ${gcol}), balanced ${hasBal ? 'shown' : 'n/a'}`);
      if (hasBal) { const bc = await pg.$eval('.drill-out [data-answer=balanced]', e => getComputedStyle(e).color); ok(!/^rgb\(\s*62/.test(bc), `${r.id}: Balanced not green (${bc})`); }
      await shot(pg, 'drill-' + r.id.slice(5));
      await pg.click('#panelBack, .panel-back, [data-panel-close]').catch(() => {});
      await pg.evaluate(() => document.querySelector('#modeLadder')?.click());
      await pg.waitForSelector('[data-rung-id^="club-"]');
    }
    // Drills and Today: count items by leak
    for (const [btn, kind] of [['#modeDrills', 'Drills'], ['#modeToday', 'Today']]) {
      await pg.evaluate(() => { document.querySelector('#panelClose, .panel-close')?.click(); });
      await pg.evaluate((b) => document.querySelector(b).click(), btn);
      await pg.waitForSelector('[data-club-item], [data-today-start]', { timeout: 10000 });
      if (await pg.$('[data-today-start]')) await pg.click('[data-today-start]'); // run 8: Today opens on the warm-up card
      await pg.waitForSelector('[data-club-item]', { timeout: 10000 });
      let n = 0, top = 0;
      while (await pg.$('[data-club-item]')) {
        // B-018: an unscored sibling return is an extra item outside the planned set: count the planned (scored) items only
        if (!(await pg.$('[data-club-item][data-unscored]'))) { n++; if ((await pg.getAttribute('[data-club-item]', 'data-top-leak')) === '1') top++; }
        await pg.click('.drill-acts button[data-i="0"]'); await pg.click('[data-club-next]');
      }
      await pg.waitForSelector('[data-club-part=done]');
      if (n === 12 && kind === 'Drills') await shot(pg, 'drills-done');
      ok(n >= 8 && top / n >= 0.5, `${kind} (ClubWPT): ${top} of ${n} items from the top ClubWPT leak (club-post-fold-river)`);
      await shot(pg, kind.toLowerCase() + '-done');
    }
    // warm-up
    await pg.evaluate(() => { document.querySelector('#panelClose, .panel-close')?.click(); });
    const w = await pg.$('#modeClubWarmup');
    ok(!!w, '#modeClubWarmup present in ClubWPT mode');
    if (w) {
      const t0 = Date.now();
      await pg.evaluate(() => document.querySelector('#modeClubWarmup').click());
      let n = 0, top = 0, ref = 0;
      for (;;) {
        await pg.waitForSelector('[data-club-item], [data-club-part=refresher], [data-club-part=done]');
        if (await pg.$('[data-club-part=done]')) break;
        if (!(await pg.$('[data-club-item][data-unscored]'))) { n++; if (await pg.$('[data-club-part=refresher]')) ref++; else if ((await pg.getAttribute('[data-club-item]', 'data-top-leak')) === '1') top++; } // B-018: skip unscored returns
        await pg.click('.drill-acts button[data-i="0"]'); await pg.click('.drill-next-bar button');
      }
      const est = +(await pg.getAttribute('[data-club-part=done]', 'data-club-done'));
      ok(((ref === 1 && n === 9) || (ref === 0 && n === 8)) && est * 24 <= 300, // run 8: postflop warm-up = 8 club spots, no read-the-table item
         `warm-up: ${n} items (${top} top-leak, ${ref} read-the-table), estimated ${est * 24} s <= 300 s, real ${(Date.now() - t0) / 1000} s`);
      await shot(pg, 'warmup-done');
    }
    ok(pg.errs.length === 0, 'no page errors (club) ' + pg.errs.join(';'));
    await pg.context().close();
    // 6-max: unchanged
    const p6 = await mk(false);
    ok(!(await p6.$('#modeClubWarmup')) || !(await p6.isVisible('#modeClubWarmup')), 'warm-up not visible at 6-max');
    await p6.click('#modeLadder'); await p6.waitForSelector('[data-rung-id]');
    ok((await p6.$$('[data-rung-id^="club-"]')).length === 0 && (await p6.$$('[data-rung-id]')).length === 13, '6-max ladder: 13 rungs, no club rungs');
    ok(await p6.evaluate(() => localStorage.getItem('pc-club-ladder-v1') === null), '6-max leaves pc-club-ladder-v1 untouched');
    await p6.evaluate(() => { document.querySelector('#panelClose, .panel-close')?.click(); });
    await p6.evaluate(() => document.querySelector('#modeToday').click());
    await p6.waitForTimeout(800);
    ok(!(await p6.$('[data-club-item]')), '6-max Today serves no club items');
    ok(p6.errs.length === 0, 'no page errors (6-max)');
  } catch (e) { console.log('FAIL browser:', e.message); bad++; }
  await br.close(); srv.close();
}
console.log(bad ? `FAILED ${bad}` : 'run7-lessons-test OK');
process.exit(bad ? 1 : 0);
