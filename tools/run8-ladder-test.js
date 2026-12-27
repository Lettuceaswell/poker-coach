#!/usr/bin/env node
// Run 8 postflop Ladder at ClubWPT (VAL-LADDER-001/002). Usage: node tools/run8-ladder-test.js [--part data|browser] [--shots dir]
//  data   : data/club-post-lessons.json prices the six rungs (BB/100 spots, ci95, n, hands, seeds, method), sorted by BB; the stop rule
//           held (>=150k hands or CI < 30% of the estimate); iso-raise re-priced with >= 180k hands and handled per its CI;
//           data/club-post-items.json has >= 8 clear items and an example per rung; pure module: gating, checkpoint judge, store, backup
//  browser: ClubWPT ladder rungs [data-rung-id^=club-post-][data-bb] sorted desc with data-locked; idea / example / drills (hint fade)
//           / checkpoint walk; fail keeps the next rung locked, pass opens it; reload keeps state; backup holds pc-club-ladder-v1;
//           430x932 and 390x844 with iPhone insets; all five Looks; 6-max ladder shows no club rungs
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import fs from 'node:fs';
import { CONTRAST_FN } from './contrast-lib.js';
import * as P from '../js/club-post-ladder.js';
import * as B from '../js/backup.js';
import * as CL from '../js/club-lessons.js';

const part = (() => { const i = process.argv.indexOf('--part'); return i > 0 ? process.argv[i + 1] : 'all'; })();
const shots = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : null; })();
let bad = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const les = JSON.parse(fs.readFileSync('data/club-post-lessons.json', 'utf8'));
// W2-CURRICULUM: the Ladder serves club-post items and the floor items (merged as js/club-post-ui.js loadData does)
const itm = P.mergeItems(JSON.parse(fs.readFileSync('data/club-post-items.json', 'utf8')), JSON.parse(fs.readFileSync('data/floor-items.json', 'utf8')));
const GRADED = P.PATH_IDS.filter(id => P.RUNGS[id].kind !== 'pledge'), ACTION = (id) => !!P.RULE_FAMS[id];
const drl = fs.existsSync('data/postflop-club-drills.json') ? JSON.parse(fs.readFileSync('data/postflop-club-drills.json', 'utf8')) : null;

if (part === 'all' || part === 'data') {
  const post = les.lessons.filter(l => P.POST_IDS.includes(l.id));
  ok(post.length === 6, 'six postflop rungs priced');
  ok(post.every(l => Number.isFinite(l.bbPer100Spots) && l.ci95 > 0 && l.n > 30 && l.hands >= 100000 && l.seeds && l.seeds.start >= 9200000 && l.method && l.rule && l.mistake), 'each: bbPer100Spots, ci95, n, hands, seeds >= 9200000, method, rule, mistake');
  ok(post.every(l => l.hands >= 150000 || l.ci95 < 0.3 * Math.abs(l.bbPer100Spots)), `stop rule: >= 150k hands or CI < 30% of the estimate (${post.map(l => Math.round(l.hands / 1000) + 'k').join(' ')})`);
  ok(post.every((l, i, a) => i === 0 || a[i - 1].bbPer100Spots >= l.bbPer100Spots), 'lessons sorted by BB desc');
  ok(/paired/i.test(les.method) && /vs this table/.test(les.modelNote || les.model), 'method and model stated'); /* D16: model = the MODEL stamp, the words in modelNote */
  const iso = les.lessons.find(l => l.id === 'iso-raise');
  ok(iso && iso.blocks && iso.blocks.length === 2 && iso.blocks.every(b => b.hands >= 180000 && b.n > 1000), `iso-raise re-priced: two independent blocks of >= 180000 hands (run 7: 60000), n=${iso && iso.blocks.map(b => b.n)}, ${iso && iso.blocks.map(b => b.bbPer100Spots + ' +-' + b.ci95)}`);
  ok(iso.blocks[0].seeds.start !== iso.blocks[1].seeds.start && iso.pooled.hands >= 360000, `blocks use different seeds (${iso.blocks.map(b => b.seeds.start)}), pooled ${iso.pooled.bbPer100Spots} +-${iso.pooled.ci95} over ${iso.pooled.hands} hands`);
  const clears = iso.pooled.bbPer100Spots - iso.pooled.ci95 > 0;
  const cl = JSON.parse(fs.readFileSync('data/club-lessons.json', 'utf8'));
  const inLadder = 'iso-raise' in (await import('../js/club-lessons.js')).LESSONS;
  ok(clears === inLadder && iso.clearsZero === clears, `iso-raise: pooled range ${clears ? 'clears' : 'does not clear'} 0 -> ${inLadder ? 'kept' : 'dropped from the ClubWPT ladder and drills'}`);
  ok(clears || !!cl.lessons.find(l => l.id === 'iso-raise').dropped, 'data/club-lessons.json records the iso-raise drop');
  let seen = 0; const rr = (() => { let a = 5; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
  for (let k = 0; k < 300; k++) for (const x of CL.planItems(CL.IDS[k % CL.IDS.length], 12, null, rr)) if (x.lesson === 'iso-raise') seen++;
  ok(seen === 0 && !CL.IDS.includes('iso-raise') && CL.lessonOfLeak('BTN first in|less-raise') === null, 'Drills/Today plans never serve iso-raise (300 plans) and no leak maps to it');
  const log = fs.readFileSync('LOG.md', 'utf8'), spec = fs.readFileSync('SPEC.md', 'utf8');
  ok(/iso-raise/i.test(log) && /iso-raise/i.test(spec) && /180000|180k/i.test(log) && /dropped/i.test(spec), 'LOG.md and SPEC.md record the iso-raise decision with n');
  // HEAL W1-LADDER: off-path rungs (P.OFF_PATH, B-116/B-243 a) are not graded; tools/heal/ladder-constant-test.js proves they still fail
  ok(P.PATH_IDS.length >= 4 && Object.keys(P.OFF_PATH).every(id => P.POST_IDS.includes(id) && /coming back after more spots are priced/i.test(P.OFF_PATH[id])), `on the path: ${P.PATH_IDS.length} rungs; off (coming back after more spots are priced): ${Object.keys(P.OFF_PATH).join(', ') || 'none'}`);
  for (const id of GRADED) {
    const all = P.itemsOf(itm, id), pool = P.checkpointPool(itm, id, drl), ex = P.exampleOf(itm, id, drl);
    ok(all.length >= 8 && pool.length >= 8, `${id}: ${all.length} items, ${pool.length} clear (not close)`);
    ok(ex && ex.opts.length >= 2 && (ex.kind === 'choice' || ex.opts.every(o => Number.isFinite(o.bb))) && ex.pick, `${id}: worked example with an answer (BR numbers per option on BB items) (${ex && ex.id}${ex && ex.fromDrills ? ', from postflop-club-drills.json' : ''})`);
    const cp = P.checkpointItems(itm, id, 0, drl), cp1 = P.checkpointItems(itm, id, 1, drl);
    ok(cp.length === 8 && new Set(cp.map(x => x.id)).size === 8 && (!ACTION(id) || cp.filter(x => P.RULE_FAMS[id].includes(x.pick.split(':')[0])).length >= 3), `${id}: checkpoint = 8 distinct items${ACTION(id) ? ', >= 3 teach the rung' : ''}`);
    ok(cp.some((x, i) => cp1[i] && x.id !== cp1[i].id), `${id}: retry draws a different checkpoint`);
  }
  { // B-030 b: what the app serves (the Ladder loader keeps trust-gated items plus the equity-counted ones)
    const served = { ...itm, spots: itm.spots.filter(P.ladderKeep) };
    const eq = itm.spots.filter(s => s.src === 'equity');
    // W2-CURRICULUM: a served equity item is clear under the tighter and the looser range: pick.lo above every other option's hi, or
    // (checked-river items, byRange) the pick is the best option under each of the three ranges. Close items never grade a pair.
    const robust = (s) => { const p = s.opts.find(o => o.key === s.pick); if (s.opts.every(o => o.key === s.pick || p.lo > o.hi)) return true;
      return !!s.byRange && Object.values(s.byRange).every(r => s.opts.every(o => o.key === s.pick || r[s.pick] > r[o.key])); };
    const eqServed = eq.filter(s => !s.close);
    ok(eqServed.length >= 16 && eqServed.every(s => s.eq && (s.reason || s.why) && robust(s)), `${eqServed.length} clear equity-counted items (${eq.length - eqServed.length} close ones drill only), each clear under the tighter and the looser range`);
    ok(eq.filter(s => s.pair).every(s => !s.close), 'no close equity item is half of a contrast pair');
    ok(['call', 'raise'].every(f => eq.some(s => s.rung === 'club-post-fold-river' && s.pick.startsWith(f))) && eq.some(s => s.rung === 'club-post-call-maniac' && s.pick === 'call'), 'contrast families: rung "fold to passive river bets" has calls (sets, two pair) and raises (the nuts); the maniac rung has calls');
    const idea = P.rungText('club-post-fold-river'); // the card's words: intro + key + steps (legibility send-back)
    ok(/even top pair with a weak kicker/.test(idea) && /only makes two pair with the board/.test(idea) && /paired board/.test(idea) && !/not top pair/.test(idea), 'rung 1 text: "one pair, even top pair with a weak kicker, or a pair that only makes two pair with the board" + a paired-board line');
    for (const id of GRADED) {
      const cpP = P.checkpointPool(served, id, drl), drP = P.drillPool(served, id, drl), both = cpP.filter(x => drP.some(y => y.id === x.id));
      let worst = 0, wf = '', dmin = 1;
      for (let a = 0; a < 10; a++) { const set = P.checkpointItems(served, id, a, drl); for (const [f, k] of Object.entries(P.constantScores(set))) if (k > worst) { worst = k; wf = f; }
        const d = P.drillItems(served, id, drl, a); dmin = Math.min(dmin, d.filter(x => /^(bet|call|raise)/.test(x.pick)).length / d.length); }
      ok(cpP.length >= 8 && both.length === 0, `${id}: checkpoint pool ${cpP.length} items, held out of the ${drP.length}-item drill pool (shared: ${both.length})`);
      ok(worst < P.CP_PASS, `${id}: no constant answer passes the checkpoint over 10 attempts (best: always ${wf} ${worst} of 8, bar ${P.CP_PASS})`);
      if (ACTION(id)) ok(dmin >= 0.3, `${id}: Ladder drill sets hold >= 30% bet/call/raise answers (min ${(dmin * 100).toFixed(0)}%)`);
    }
  }
  ok(itm.model === les.model2 || /^clubwpt-/.test(itm.model), 'items carry the pool model hash ' + itm.model);
  // gating + store (pure)
  const mem = {}; globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
  let st = P.state(les);
  ok(st[0].state === 'current' && st.slice(1).every(r => r.locked), 'fresh: first rung open, rest locked');
  const j0 = P.recordCheckpoint(st[0].id, [true, true, true, true, true, false, false, false]);
  ok(!j0.pass && P.state(les)[1].locked, 'checkpoint 5/8: fail, next rung stays locked');
  const j1 = P.recordCheckpoint(st[0].id, [true, true, true, true, true, true, false, false]);
  st = P.state(les);
  ok(j1.pass && st[0].state === 'done' && st[1].state === 'current' && st[2].locked, 'checkpoint 6/8: pass, next rung opens');
  ok(JSON.parse(mem['pc-club-ladder-v1']).post.done.length === 1 && JSON.parse(mem['pc-club-ladder-v1']).v === 1, 'stored additively in pc-club-ladder-v1');
  const bk = B.makeBackup({ length: 1, key: () => 'pc-club-ladder-v1', getItem: (k) => mem[k] ?? null });
  ok(!!bk.stores['pc-club-ladder-v1'] && JSON.parse(bk.stores['pc-club-ladder-v1']).post.done.length === 1, 'Back up my play includes the ladder store with the passed rung');
  // existing store shape (lessons drills/sessions) stays readable
  mem['pc-club-ladder-v1'] = JSON.stringify({ v: 1, drills: { 'thin-value': { n: 3, ok: 2 } }, sessions: [] });
  ok(P.state(les)[0].state === 'current' && JSON.parse(mem['pc-club-ladder-v1']).drills['thin-value'].n === 3, 'older store (no post key) loads; existing keys untouched');
}

if (part === 'all' || part === 'browser') {
  const { startServer, launch, sleep, settingsScript } = await import('./score/v2/lib.js');
  const srv = await startServer('.'), br = await launch(); homeAll(br);
  const mk = async (vp, look = 'classic', club = true) => {
    const ctx = await br.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript(settingsScript(club ? { table: 'clubwpt', seats: 8, look } : { table: '6max', look }));
    await ctx.route('**/css/*.css', async (r) => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replaceAll('env(safe-area-inset-top)', '47px').replaceAll('env(safe-area-inset-bottom)', '34px') }); });
    const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(String(e)));
    await pg.goto(srv.origin + '/index.html'); await pg.waitForSelector('#modeLadder', { timeout: 20000 });
    return pg;
  };
  const shot = async (pg, name) => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await pg.screenshot({ path: `${shots}/${name}.png` }); } };
  const list = (pg) => pg.$$eval('[data-post-rungs] [data-rung-id]', es => es.map(e => ({ id: e.dataset.rungId, bb: +e.dataset.bb, locked: e.dataset.locked, cp: e.querySelector('[data-rung-checkpoint]')?.dataset.passed })));
  const openLadder = async (pg) => { await pg.click('#modeLadder'); await pg.waitForSelector('[data-post-rungs] [data-rung-id]'); };
  const lib = drl ? drl.spots.map(P.fromDrill) : []; // Ladder drills also serve the rung's library spots (B-030)
  const itemFor = async (pg) => { const id = await pg.$eval('[data-item-id]', e => e.dataset.itemId); return [...itm.spots, ...lib].find(s => s.id === id); };
  // answer the current item; mode 'right' clicks the BR pick, 'wrong' clicks the worst-paying option
  const answer = async (pg, mode) => {
    await pg.waitForSelector('.drill-acts button[data-i]');
    const it = await itemFor(pg); if (!it) throw new Error('item not found for spot');
    const worst = it.kind === 'choice' ? it.opts.find(o => o.key !== it.pick) : it.opts.reduce((a, o) => (o.bb < a.bb ? o : a));
    const idx = it.opts.findIndex(o => o.key === (mode === 'right' ? it.pick : worst.key));
    await pg.click(`.drill-acts button[data-i="${idx}"]`); await pg.waitForSelector('.drill-out [data-answer="table"]');
    return it;
  };
  try {
    const vps = [{ width: 430, height: 932 }, { width: 390, height: 844 }];
    for (const vp of vps) {
      const pg = await mk(vp), tag = `${vp.width}x${vp.height}`;
      await openLadder(pg);
      const rows = await list(pg);
      ok(rows.length === P.PATH_IDS.length && rows.every((r, i) => r.id === P.PATH_IDS[i]), `[${tag}] ${P.PATH_IDS.length} on-path rungs in dependency order (W2-CURRICULUM): ${rows.map(r => r.id.slice(5)).join(' ')}`);
      ok(rows.every(r => { const l = les.lessons.find(x => x.id === r.id); return l ? Math.abs(r.bb - l.bbPer100Spots) < 1e-6 : true; }), `[${tag}] data-bb equals the pricing JSON where a rung is priced`);
      ok(rows[0].locked === '0' && rows.slice(1).every(r => r.locked === '1') && rows.every(r => r.cp === '0'), `[${tag}] only the first rung is unlocked; checkpoints not passed`);
      const ov = await pg.evaluate(() => { const b = document.getElementById('panelBody'); const r = [...document.querySelectorAll('[data-rung-id^="club-post-"]')].every(e => e.getBoundingClientRect().right <= window.innerWidth + 1); return { x: b.scrollWidth <= b.clientWidth + 1, r }; });
      ok((await pg.$$('[data-post-rungs] [data-rung-id="club-iso-raise"]')).length === 0, `[${tag}] no "raise bigger vs limpers" rung in the ClubWPT ladder`);
      ok(ov.x && ov.r, `[${tag}] no horizontal overflow on the list`);
      await shot(pg, `list-${tag}`);
      await pg.click(`[data-rung-id="${rows[1].id}"]`); await pg.waitForSelector('[data-rung-screen]');
      ok((await pg.$eval('[data-rung-screen]', e => e.dataset.locked)) === '1' && !(await pg.$('[data-club-start]')) && !(await pg.$('[data-club-cp]')), `[${tag}] a locked rung opens as a preview: no drills, no checkpoint`);
      await pg.click('[data-club-list]'); await pg.waitForSelector('[data-post-rungs] [data-rung-id]');
      await pg.click(`[data-rung-id="${rows[0].id}"]`); await pg.waitForSelector('[data-rung-idea]');
      const idea = await pg.$eval('[data-rung-idea]', e => e.textContent), exT = await pg.$eval('[data-rung-example]', e => e.innerText);
      ok(idea.length > 60 && !/\b(EV|equity|MDF|GTO)\b/.test(idea), `[${tag}] one idea in plain words`);
      ok(/vs this table|Balanced|same at every table/.test(exT) && (await pg.$$('[data-rung-example] [data-opt]')).length >= 2 && (await pg.$$('[data-rung-example] [data-example-item]')).length === 2 && !!(await pg.$('[data-rung-example] [data-pair-cue]')), `[${tag}] example: a contrast pair with its cue, each answer says its kind`);
      ok(await pg.$eval('[data-rung-example] .mixrow.pick', () => true).catch(() => false), `[${tag}] pick row is the green .mixrow.pick`);
      await shot(pg, `idea-${tag}`);
      if (tag !== '430x932') { await pg.context().close(); continue; }
      // drills with hint (fade) then checkpoint
      await pg.click('[data-club-start]');
      let fades = [];
      for (let k = 0; k < 4; k++) {
        await pg.waitForSelector('[data-club-post][data-leak]');
        fades.push(await pg.evaluate(() => { const e = document.querySelector('[data-hint]'); return e ? e.dataset.fade : 'min'; }));
        if (k === 0) { ok(!(await pg.$('[data-coach="hint-toggle"]')) && await pg.$eval('[data-hint] [data-coach="method"]', e => e.getBoundingClientRect().height > 0), `[${tag}] a new player sees the method without asking`); await shot(pg, `drill-hint-${tag}`); }
        await answer(pg, 'right'); if (k === 0) await shot(pg, `drill-reveal-${tag}`);
        await pg.click('.drill-next-bar .btn');
      }
      ok(fades.every(f => f === 'full'), `[${tag}] 4 answers are not enough to be sure: the method stays (${fades.join(',')})`);
      await pg.waitForSelector('[data-club-post]'); await pg.click('[data-club-exit]'); await pg.waitForSelector('[data-rung-idea]');
      ok(await pg.$eval('[data-club-cp]', e => !e.disabled), `[${tag}] checkpoint opens after ${P.DRILL_MIN} drills`);
      // fail checkpoint
      await pg.click('[data-club-cp]');
      for (let k = 0; k < 8; k++) { await answer(pg, 'wrong'); await pg.click('.drill-next-bar .btn'); }
      await pg.waitForSelector('[data-rung-checkpoint][data-passed]');
      ok((await pg.$eval('.cp-result[data-rung-checkpoint]', e => e.dataset.passed)) === '0', `[${tag}] worst answers: checkpoint data-passed=0`);
      await shot(pg, `checkpoint-fail-${tag}`);
      ok(!!(await pg.$('.misses[data-misses="8"]')), `[${tag}] B-113: the checkpoint end screen lists all 8 misses`);
      await pg.click('[data-club-list]'); await pg.waitForSelector('[data-post-rungs] [data-rung-id]');
      let r2 = await list(pg);
      ok(r2[0].locked === '0' && r2[1].locked === '1', `[${tag}] fail: the next rung stays locked`);
      await pg.click(`[data-rung-id="${r2[0].id}"]`); await pg.waitForSelector('[data-club-cp]');
      ok(await pg.$eval('[data-club-cp]', e => e.disabled), `[${tag}] B-138: after a fail the checkpoint waits for a new drill set`);
      await pg.click('[data-club-start]'); // a fresh drill set
      for (let k = 0; k < 8; k++) { await answer(pg, k % 3 ? 'right' : 'wrong'); await pg.click('.drill-next-bar .btn'); }
      await pg.waitForSelector('[data-club-part="done"]');
      ok(!!(await pg.$('[data-misses]')), `[${tag}] B-113: the drill end screen lists the misses`);
      await pg.click('[data-club-back]'); await pg.waitForSelector('[data-club-cp]');
      ok(!(await pg.$eval('[data-club-cp]', e => e.disabled)), `[${tag}] after a new drill set the checkpoint opens again`);
      await pg.click('[data-club-cp]');
      for (let k = 0; k < 8; k++) { await answer(pg, 'right'); await pg.click('.drill-next-bar .btn'); }
      await pg.waitForSelector('.cp-result[data-rung-checkpoint]');
      ok((await pg.$eval('.cp-result[data-rung-checkpoint]', e => e.dataset.passed)) === '1', `[${tag}] BR answers: checkpoint data-passed=1`);
      await shot(pg, `checkpoint-pass-${tag}`);
      await pg.click('[data-club-list]'); await pg.waitForSelector('[data-post-rungs] [data-rung-id]');
      r2 = await list(pg);
      ok(r2[0].cp === '1' && r2[1].locked === '0' && r2[2].locked === '1', `[${tag}] pass: rung 1 passed, rung 2 open, rung 3 locked`);
      await pg.reload(); await pg.waitForSelector('#modeLadder'); await openLadder(pg);
      ok(JSON.stringify(await list(pg)) === JSON.stringify(r2), `[${tag}] reload: ladder state equal`);
      const bk = await pg.evaluate(async () => { const B = await import('/js/backup.js'); const b = B.makeBackup(localStorage); const s = b.stores && b.stores['pc-club-ladder-v1']; return { has: !!s, post: !!s && JSON.parse(s).post.done.length }; });
      ok(bk.has && bk.post === 1, `[${tag}] backup holds pc-club-ladder-v1 with the passed rung`);
      ok(pg.errs.length === 0, `[${tag}] no page errors ${pg.errs.slice(0, 2).join('|')}`);
      await pg.context().close();
    }
    { // a rung whose rule lost in the simulation carries a plain warning (seed the five rungs above it as passed)
      const neg = les.lessons.filter(l => P.POST_IDS.includes(l.id)).filter(l => l.bbPer100Spots + l.ci95 < 0);
      const order = P.rank(les).map(r => r.id).filter(id => !P.OFF_PATH[id]), last = order[order.length - 1], nB = order.length - 1;
      const pg = await mk({ width: 390, height: 844 }, 'classic');
      await pg.evaluate((ids) => localStorage.setItem('pc-club-ladder-v1', JSON.stringify({ v: 1, drills: {}, sessions: [], post: { done: ids.map(id => ({ id, at: 1, score: 8, n: 8 })), tries: {}, best: {}, drills: {} } })), order.slice(0, nB));
      await pg.reload(); await pg.waitForSelector('#modeLadder'); await openLadder(pg);
      const rows = await list(pg);
      ok(rows.slice(0, nB).every(r => r.cp === '1') && rows[nB].locked === '0', `seeded: ${nB} rungs passed, the last on-path rung is open`);
      const off = await pg.$$eval('[data-rung-off]', es => es.map(e => ({ id: e.dataset.rungOff, t: e.innerText, btn: e.tagName === 'BUTTON' })));
      ok(off.length === Object.keys(P.OFF_PATH).length && off.every(o => P.OFF_PATH[o.id] && /coming back after more spots are priced/i.test(o.t) && !o.btn), `off-path rungs shown as plain cards, not steps: ${off.map(o => o.id.slice(10)).join(', ') || 'none'}`);
      const rowTxt = await pg.$eval(`[data-rung-id="${last}"]`, e => e.innerText);
      const lost = neg.some(l => l.id === last);
      ok(lost ? /LOST money/.test(rowTxt) : !/LOST money/.test(rowTxt), `list row of ${last.slice(10)}: ${lost ? 'says it lost in the simulation' : 'no loss warning'} (${neg.length} negative rungs in the data)`);
      await pg.click(`[data-rung-id="${last}"]`); await pg.waitForSelector('[data-rung-idea]');
      ok(lost === !!(await pg.$('[data-rung-warn]')), `rung screen warning matches the data (${lost})`);
      await pg.context().close();
    }
    { // every rung renders: idea, example labels (multiway = "not solved for N players"), checkpoint of 8 loads; fade reaches mid and min
      const order = P.rank(les).map(r => r.id).filter(id => !P.OFF_PATH[id]);
      const seed = (drills) => ({ v: 1, drills: { 'iso-raise': { n: 3, ok: 1 } }, sessions: [], post: { done: order.map(id => ({ id, at: 1, score: 8, n: 8 })), tries: {}, best: {}, drills } });
      const pg = await mk({ width: 390, height: 844 }, 'classic');
      await pg.evaluate((st) => localStorage.setItem('pc-club-ladder-v1', JSON.stringify(st)), seed({}));
      await pg.reload(); await pg.waitForSelector('#modeLadder');
      for (const id of order) {
        await openLadder(pg); await pg.click(`[data-rung-id="${id}"]`); await pg.waitForSelector('[data-rung-idea]');
        if (P.RUNGS[id].kind === 'pledge') { ok(!!(await pg.$('[data-pledge]')) && !!(await pg.$('.rule-box[data-rule-id]')), `${id.slice(5)}: a commitment form with its rule, not graded`); await pg.click('#panelClose').catch(() => {}); await pg.waitForTimeout(250); continue; }
        ok((await pg.$$('.rule-box[data-rule-id]')).length === 1, `${id.slice(5)}: quotes ONE rule (works / stops / next layer)`);
        const t = await pg.$eval('[data-rung-example]', e => e.innerText), items = P.itemsOf(itm, id), ex = P.exampleOf(itm, id, drl);
        if (ex.kind === 'choice') { ok(/same at every table|Balanced|vs this table|Arithmetic/.test(t) && !!(await pg.$('[data-rung-example] .mixrow.pick')), `${id.slice(5)}: example says its kind, answer marked`); }
        else {
        const mwLabel = ex.nPlayers > 2 ? new RegExp(`Balanced: not solved for ${ex.nPlayers} players`).test(t) : /Balanced: /.test(t);
        ok(/vs this table/.test(t) && mwLabel && (await pg.$$('[data-rung-example] [data-opt][data-bb]')).length >= 2, `${id.slice(10)}: example labelled (${ex.nPlayers} players: ${ex.nPlayers > 2 ? 'not solved for N players' : 'Balanced: approximate'}), BB per option`);
        }
        await pg.click('[data-club-cp]'); await pg.waitForSelector('[data-club-mode="cp"]');
        ok((await pg.$eval('.rung-count', e => e.textContent)).includes('of 8'), `${id.slice(10)}: checkpoint of 8 loads`);
        await pg.click('#panelClose').catch(() => {}); await pg.waitForTimeout(250);
      }
      const mws = [...new Set(itm.spots.filter(x => x.nPlayers > 2).map(x => x.nPlayers))];
      ok(mws.length > 0, `multiway items present (${mws.join(',')} players), labelled "not solved for N players" above`);
      for (const [d, want] of [[{ [order[0]]: { n: 12, ok: 10 } }, 'mid'], [{ [order[0]]: { n: 25, ok: 23, un: { n: 25, ok: 23 } } }, 'min']]) {
        await pg.evaluate((st) => localStorage.setItem('pc-club-ladder-v1', JSON.stringify(st)), seed(d));
        await pg.reload(); await pg.waitForSelector('#modeLadder'); await openLadder(pg); await pg.click(`[data-rung-id="${order[0]}"]`); await pg.waitForSelector('[data-club-start]'); await pg.click('[data-club-start]');
        await pg.waitForSelector('[data-club-post][data-leak]');
        ok((await pg.evaluate(() => { const e = document.querySelector('[data-hint]'); return e ? e.dataset.fade : 'min'; })) === want, `hint fades to ${want} after ${d[order[0]].n} drills at ${Math.round(100 * d[order[0]].ok / d[order[0]].n)}%`);
      }
      ok(pg.errs.length === 0, 'old store with drills.iso-raise: Ladder opens, no page errors ' + pg.errs.slice(0, 2).join('|'));
      await pg.context().close();
    }
    for (const look of ['classic', 'lounge', 'arcade', 'paper', 'tv']) {
      const pg = await mk({ width: 390, height: 844 }, look); await openLadder(pg);
      const rows = await list(pg); await pg.click(`[data-rung-id="${rows[0].id}"]`); await pg.waitForSelector('[data-rung-example]');
      const fit = await pg.evaluate(() => { const b = document.getElementById('panelBody'); return b.scrollWidth <= b.clientWidth + 1; });
      ok(rows.length === P.PATH_IDS.length && fit && pg.errs.length === 0, `Look ${look}: ladder + rung render, no overflow, no errors`);
      { const cb = await pg.evaluate(CONTRAST_FN, '#panelBody'); ok(cb.length === 0, `Look ${look}: rung idea/example/action-history text contrast >= 4.5:1 ${cb.slice(0, 5).join('; ')}`); }
      await shot(pg, `look-${look}`); await pg.context().close();
    }
    { const pg = await mk({ width: 390, height: 844 }, 'classic', false); await pg.click('#modeLadder'); await sleep(500);
      ok((await pg.$$('[data-rung-id^="club-"]')).length === 0, '6-max ladder shows no club rungs'); await pg.context().close(); }
  } catch (e) { ok(false, 'browser run threw: ' + (e && e.stack || e)); }
  await br.close(); srv.close();
}
console.log(bad ? `FAIL ${bad}` : 'ALL PASS'); process.exit(bad ? 1 : 0);
