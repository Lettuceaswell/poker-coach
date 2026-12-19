// Concepts (js/concepts.js): every card has exactly one right choice and distinct labels; bet-family numbers match
// the formulas; schedule, meters, session planning; then a phone-sized browser pass (quick check, summary, store,
// home line, concept page, anchor table, desktop nav).   node tools/concepts-test.js [--no-browser]
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const mem = {}; globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
const C = await import('../js/concepts.js');
const shots = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : null; })();
if (shots) (await import('fs')).mkdirSync(shots, { recursive: true });
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; console.log('FAIL ' + msg); } };

// 1. card integrity, many draws per type
const H = { history: { hands: [{ no: 7, decisions: [{ facing: true, need: 0.25, pot: 12, street: 'river' }, { facing: true, need: 0.33, pot: 30, street: 'turn' }] }] } };
for (const c of C.CONCEPTS) {
  ok(c.what && c.why && c.formula && c.lies && c.fakes?.length >= 2 && c.spots?.length >= 2, `${c.id}: text fields`);
  for (const t of C.typesOf(c)) for (let i = 0; i < 300; i++) {
    const card = C.buildCard(c.id, t, i % 2 ? H : null);
    const n = card.choices.filter(x => x.ok).length, labels = card.choices.map(x => x.label);
    ok(n === 1, `${c.id}/${t}: ${n} right choices in "${card.q}" ${JSON.stringify(labels)}`);
    ok(new Set(labels).size === labels.length, `${c.id}/${t}: duplicate labels ${JSON.stringify(labels)}`);
    ok(card.choices.length >= 2 && card.q && card.explain, `${c.id}/${t}: shape`);
    ok(!/%|NaN|undefined|Infinity/.test(card.q + labels.join() + card.explain), `${c.id}/${t}: bad text "${card.q} ${labels} ${card.explain}"`);
    if (fails > 20) break;
  }
}
// 2. bet family: one pot and bet, four numbers
const near = (a, b) => Math.abs(a - b) < 1e-9;
ok(near(C.M.potOdds(1, 0.5), 0.25) && near(C.M.mdf(1, 0.5), 2 / 3) && near(C.M.alpha(1, 0.5), 1 / 3) && near(C.M.bluffShare(1, 0.5), 0.25), 'half pot: 25 / 67 / 33 / 25');
ok(near(C.M.potOdds(1, 1), 1 / 3) && near(C.M.mdf(1, 1), 0.5) && near(C.M.alpha(1, 1), 0.5), 'pot: 33 / 50 / 50');
for (const [f] of C.SIZES) { ok(near(C.M.mdf(1, f) + C.M.alpha(1, f), 1), `defend + bluff needs = 1 at ${f}`); ok(near(C.M.potOdds(1, f), C.M.bluffShare(1, f)), `caller needs = bettor bluffs at ${f}`); }
// pot-odds what card: the right label equals the formula on the card's own numbers
for (let i = 0; i < 200; i++) {
  const card = C.buildCard('potodds', 'what'), m = card.q.match(/bets ([\d.]+) BB into a ([\d.]+) BB pot/);
  const right = card.choices.find(x => x.ok).label;
  ok(m && right === `${Math.round(100 * C.M.potOdds(+m[2], +m[1]))} percent`, `potodds number: ${card.q} -> ${right}`);
  const card2 = C.buildCard('mdf', 'what'), m2 = card2.q.match(/bets ([\d.]+) BB into a ([\d.]+) BB pot/);
  ok(m2 && card2.choices.find(x => x.ok).label === `${Math.round(100 * C.M.mdf(+m2[2], +m2[1]))} percent`, `mdf number: ${card2.q}`);
}
// exact labels: a card's bet matches its pot-fraction label, so its number equals the anchor table's
for (let i = 0; i < 300; i++) {
  const card = C.buildCard('mdf', 'what'), m = card.q.match(/bets ([\d.]+) BB into a ([\d.]+) BB pot \(([^)]+)\)/);
  const f = C.SIZES.find(([, n]) => n === m[3])[0];
  ok(Math.round(100 * C.M.mdf(+m[2], +m[1])) === Math.round(100 * C.M.mdf(1, f)), `label exact: ${card.q}`);
}
// why -> what: a neighbouring idea that could also fairly answer is never offered as a wrong choice
for (const c of C.CONCEPTS) for (let i = 0; i < 200; i++) {
  const card = C.buildCard(c.id, 'why');
  if (!/Which idea decides this/.test(card.q)) continue;
  const names = card.choices.filter(x => !x.ok).map(x => x.label);
  ok(!C.CONCEPTS.some(o => names.includes(o.name) && (c.near.includes(o.id) || o.near.includes(c.id))), `${c.id}: neighbour offered as wrong in "${card.q}" ${names}`);
}
// HEAL W2-CURRICULUM: new ideas come in stage order, taught first (B-084, B-233); MDF and mixing wait for stage 3+
const V = C.visible({}).map(c => c.id);
ok(V.slice(0, 3).join() === 'equity,outs,potodds', 'first contact: your chance to win, outs, pot odds (' + V.slice(0, 5).join(', ') + ')');
ok(!V.includes('mdf') && !V.includes('mixed') && C.later({}).some(c => c.id === 'mdf') && C.later({}).some(c => c.id === 'mixed'), 'MDF and mixing are later (stage 3+) when no stage is known');
C.setStage(3); ok(C.visible({}).some(c => c.id === 'mdf'), 'stage 3: MDF opens'); C.setStage(null);
ok(V.every((id, i) => !i || C.stageOf(V[i - 1]) <= C.stageOf(id)), 'visible ideas sorted by stage');
let pl = C.planSession({ today: 19991 });
ok(pl.kind === 'learn' && pl.cards.length === 4 && pl.cards.every(x => x.teach && x.type === 'what') && pl.cards[0].cid === 'equity', 'first visit: 4 new ideas, each taught before it is asked');
C.record('equity', 'what', true, {}, 19990); C.record('outs', 'what', false, {}, 19990);
pl = C.planSession({ today: 19991 });
ok(pl.kind === 'learn' && !pl.cards.some(x => x.cid === 'equity' || x.cid === 'outs') && pl.cards[0].cid === 'potodds', 'met ideas are not taught again; the next in order comes');
C.record('mdf', 'what', true, {}, 19990); ok(C.visible().some(c => c.id === 'mdf'), 'an idea he already met stays visible whatever the stage');
for (const c of C.CONCEPTS) { const g = C.GUIDE[c.id]; ok(g && g.inputs && g.use && g.example && C.byId[g.next] && g.next !== c.id, `${c.id}: inputs, use it at the table, worked example, next idea`); ok(!/%/.test(g.use + g.example), `${c.id}: no percent sign in the guide`); }
for (const k of Object.keys(mem)) delete mem[k];
// 3. schedule and meters
const d0 = 20000;
ok(C.planSession().kind === 'learn', 'first visit teaches new ideas');
ok(C.menuLine(d0).startsWith('Start'), 'menu line before anything is learned: ' + C.menuLine(d0));
let e = C.record('mdf', 'what', true, { sweep: true }, d0); ok(e.step === 2 && e.due === d0 + 7, 'quick check right: a week out');
e = C.record('ev', 'what', false, { sweep: true }, d0); ok(e.step === 0 && e.due === d0 + 1, 'miss: tomorrow');
ok(Math.abs(C.recall(C.items()['mdf:what'], d0 + 7) - 0.9) < 1e-9, 'recall reads 90 percent on the due day');
ok(C.recall(C.items()['ev:what'], d0) === 0.45, 'missed card starts at 45 percent');
ok(C.level(C.meter('mdf', d0)) === 'Strong' && C.level(C.meter('ev', d0)) === 'Weak' && C.meter('spr', d0) === null, 'meter levels');
e = C.record('mdf', 'what', true, {}, d0 + 7); ok(e.step === 3 && e.due === d0 + 23, 'right again: 16 days');
for (const c of C.CONCEPTS) if (!['mdf', 'ev'].includes(c.id)) C.record(c.id, 'what', true, { sweep: true }, d0); // every idea met (old stores)
C.markSwept();
const nc = C.newCards(d0 + 1).map(x => x.cid + ':' + x.type).sort();
ok(nc.length === C.CONCEPTS.length && nc.every(x => x.endsWith(':why')), 'new card types unlock after what: ' + nc.length);
const plan = C.planSession({ today: d0 + 1 });
ok(plan.cards.some(x => x.cid === 'ev' && x.type === 'what') && plan.cards.length <= 10, 'due miss comes back next day');
const il = C.interleave([{ cid: 'a' }, { cid: 'a' }, { cid: 'b' }, { cid: 'a' }, { cid: 'c' }]);
ok(il.every((x, i) => !i || x.cid !== il[i - 1].cid), 'interleave: same idea never twice in a row');
console.log(`node checks ${checks}, fails ${fails}`);

// 4. browser
if (!process.argv.includes('--no-browser')) {
  const { startServer, launch, sleep, seedScript } = await import('./score/v2/lib.js');
  const browser = await launch(), srv = await startServer(path.join(here, '..')); homeAll(browser);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(seedScript(4242));
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', x => errs.push(x.message)); p.setDefaultTimeout(8000);
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeConcepts');
  const vis = await p.evaluate(() => { const r = document.getElementById('modeConcepts').getBoundingClientRect(); return { shown: r.width > 100 && r.height > 40, sub: document.getElementById('conceptSub')?.textContent || '' }; });
  ok(vis.shown, 'home: Concepts tile is visible'); ok(/Start/.test(vis.sub), 'home line: ' + vis.sub);
  const crawl = await p.evaluate(() => [...document.querySelectorAll('#menu button')].slice(0, 13).map(b => b.id).join());
  ok(!crawl.includes('modeConcepts'), 'Concepts sits after the first 13 home buttons in DOM (frozen crawl order)');
  await p.click('#modeConcepts'); await p.waitForSelector('#panelBody .cc-start');
  if (shots) await p.screenshot({ path: path.join(shots, 'concepts-first.png') });
  await p.click('#panelBody [data-start="learn"]');
  let cards = 0, dunno = 0, taught = 0, askedBefore = 0;
  for (let i = 0; i < 40; i++) {
    if (await p.$('#panelBody .cc-sum')) break;
    if (await p.$('#panelBody [data-learn]')) { // B-084: the teach screen, no question on it
      taught++; if (await p.$('#panelBody .cc-acts')) askedBefore++;
      if (taught === 1) { ok(!!(await p.$('#panelBody [data-use] [data-example]')) && !!(await p.$('#panelBody .rule-box[data-rule-id]')), 'teach screen: use it at the table, a worked example, the rule'); if (shots) await p.screenshot({ path: path.join(shots, 'concepts-teach.png') }); }
      await p.click('#panelBody [data-ask-me]'); continue;
    }
    const acts = await p.$('#panelBody .cc-acts:not([data-done])');
    if (acts) { cards++; if (cards % 3 === 0) { dunno++; await p.click('#panelBody .cc-dunno'); } else { await p.click('#panelBody .cc-acts button[data-i="0"]'); }
      const back = await p.evaluate(() => ({ why: !!document.querySelector('#panelBody .cc-back .cc-formula'), rec: document.querySelectorAll('#panelBody .cc-acts .rec').length }));
      ok(back.why && back.rec === 1, 'card back shows the why + formula and marks one right answer'); }
    await p.click('#panelBody .drill-next');
  }
  ok(await p.$('#panelBody .cc-sum'), 'the new ideas end on the summary');
  ok(taught === 4 && askedBefore === 0, `4 ideas taught, none asked before it was taught (${taught}, ${askedBefore})`);
  ok(cards >= 4 && cards <= 4 + (4 - dunno), `${cards} questions: 4 ideas plus at most one return per wrong pick; "Don't remember" (${dunno}) never comes back the same run`);
  const store = await p.evaluate(() => JSON.parse(localStorage.getItem('pc-concepts-v1')));
  ok(store.swept && Object.keys(store.items).length === 4, 'store: 4 what-cards recorded');
  await p.click('#panelBody .drill-next');
  ok(/review|new|Nothing due/.test(await p.textContent('#panelBody .cc-lead')), 'after the check, home offers review');
  await p.click('#panelBody [data-cid="equity"]'); ok(await p.isHidden('#panelBody .cc-reveal'), 'a met idea: the page hides the answer first');
  await p.click('#panelBody .reveal'); ok(/Use it at the table/.test(await p.textContent('#panelBody .cc-reveal')) && !!(await p.$('#panelBody [data-door]')), 'reveal shows use it at the table and the next idea');
  await p.click('#panelBack'); await p.click('#panelBody [data-cid="position"]'); ok(!(await p.isHidden('#panelBody .cc-reveal')) && !(await p.$('#panelBody .reveal')), 'a new idea opens taught, not quizzed (B-084)');
  if (shots) await p.screenshot({ path: path.join(shots, 'concepts-new-card.png'), fullPage: false });
  await p.click('#panelBack'); await p.click('#panelBody [data-anchor]');
  const cell = await p.$('#panelBody tbody tr:nth-child(3) td:nth-child(3) .cc-cell'); await cell.click();
  ok((await cell.textContent()) === '67', 'anchor table: half pot must defend 67');
  await p.click('#panelClose'); await sleep(200);
  ok(!/^Start/.test(await p.textContent('#conceptSub')), 'home line updates after the first ideas');
  // desktop nav
  const d = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const dp = await d.newPage(); dp.on('pageerror', x => errs.push(x.message));
  await dp.goto(srv.origin + '/'); await dp.waitForSelector('#modeConcepts', { state: 'attached' }); await sleep(800);
  const nav = await dp.$('#console [data-click="modeConcepts"]') || await dp.$('[data-go="concepts"]'); ok(!!nav, 'desktop nav has Concepts'); /* v17-console: the console's tool row (the old rail is gone on Home) */
  if (nav) { await nav.click(); await sleep(400); ok(/Concepts/.test(await dp.textContent('#panelTitle')), 'desktop nav opens Concepts'); }
  ok(!errs.length, 'no page errors: ' + errs.join(' | '));
  await browser.close(); srv.close();
}
console.log(`concepts-test: ${checks} checks, ${fails} fails`);
process.exit(fails ? 1 : 0);
