// HEAL W2-CLIMB gate (PLAN R6, B-231 a): the stage model, its gates, and home at every stage.
//   1. node: synthetic histories (real stores: ClubWPT hands, the club-post record, 6-max closes) land in the expected stage;
//      the always-fold player never reaches stage 3; the debug override and the stage-5 opt-in behave.
//   2. node: every gate flag per stage; Orbit review / Calibration 'auto' follow the stage, true / false are his choice.
//   3. browser (390x844): home on fresh, fresh-club, veteran, veteran-closed, synth-close (after a close) and synth-stage3
//      renders the right stage, strip (leaks fixed N of 7, closed list), goal (= club-post topLeak), bar (= chances().bar),
//      skill line (= the gate), hero button and first-run cards; the gates hold on home (orbit card, Concepts tile, hero after
//      practice, the practice line and the "fixed it" moment); no glossary word on home is left undefined; a word opens its sheet.
//   node tools/heal/stage-test.js     (exit 0/1; needs tester-swarm/kit/profiles/{veteran,veteran-closed}.json; builds the
//   synthetic profiles into heal/W2-CLIMB/profiles/ when missing)
import fs from 'fs'; import path from 'path';
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
globalThis.localStorage = new Mem(); globalThis.addEventListener = () => {};
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { console.log('  FAIL ' + m); fails++; } else if (process.env.V) console.log('  ok   ' + m); };
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const ST = await import('../../js/stage.js'), CP = await import('../../js/club-post.js'), LEDGER = await import('../../js/ledger.js');
const CLUB = await import('../../js/club-store.js'), H = await import('../../js/history.js'), LS = await import('../../js/leakstate.js');

// ---------- 1. synthetic histories through the real stores ----------
let seed = 3; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
// n hands with per-hand results ~ N(mean, sd) BB; written as the ClubWPT store (pc-club-v1) or the 6-max history
function hands(nh, mean, sd, mode = 'clubwpt') {
  const t0 = Date.now() - nh * 60e3, hs = [];
  for (let i = 0; i < nh; i++) { const z = Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd()); hs.push({ no: i + 1, t: t0 + i * 60e3, net: Math.round((mean + sd * z) * 10), bb: 10, mode, decisions: [] }); }
  return hs;
}
// a leak record whose latest answers are `right` (true/false/'fold'), with one-button bits; close = 40 right that beat one button
const enc = (r, b) => LS.encode(r, { fold: b === 0, call: b === 1, bet: b === 2 });
function rec(kind) {
  const f = Array.from({ length: 20 }, (_, i) => enc(i % 2 === 0, i % 3)).join(''); // first window 50% right
  const tail = kind === 'close' ? Array.from({ length: 40 }, (_, i) => enc(true, i % 2 ? 0 : 2)).join('')
    : kind === 'beat' ? Array.from({ length: 20 }, (_, i) => enc(i % 10 !== 0, i % 2 ? 0 : 2)).join('')
      : kind === 'fold' ? Array.from({ length: 40 }, (_, i) => { const r = i % 3 !== 0; return enc(r, r ? 0 : 1); }).join('') // always fold: right when fold is the answer
        : Array.from({ length: 20 }, (_, i) => enc(i % 2 === 0, i % 3)).join('');
  const s = f + tail; return { n: s.length, m: [...s].filter(c => !(LS.decode(c)[0].r)).length, loss: 30, maxLoss: 3, seq: { f, l: s.slice(-100) }, last: Date.now(), acts: { call: 3 } };
}
// exams passed (0-3) as stamped check-up weeks (js/exams.js); default 3 so the older cases test the rest of each exit
function examWeeks(k) { const st = (beat, per100, r, rd) => ({ ids: [], answers: [], stamp: { beat, per100, r, rd } }), w = {};
  if (k >= 1) w['2027-W01'] = st(true, 900, 1300, 150); if (k >= 2) { w['2027-W02'] = st(false, 600, 1460, 100); w['2027-W03'] = st(false, 600, 1460, 100); }
  if (k >= 3) { w['2027-W04'] = st(false, 450, 1600, 70); w['2027-W05'] = st(false, 450, 1600, 70); } return w; }
function load({ club = [], six = [], ids = {}, settings = {}, exams = 3 } = {}) {
  globalThis.localStorage = new Mem();
  localStorage.setItem('pc-checkup-v1', JSON.stringify({ v: 1, weeks: examWeeks(exams) }));
  localStorage.setItem('pc-club-v1', JSON.stringify({ v: 1, hands: club, leaks: {}, live: null }));
  localStorage.setItem('poker-coach-history-v1', JSON.stringify({ v: 1, hands: six, leaks: {}, orbit: 1 }));
  localStorage.setItem(CP.KEY, JSON.stringify({ v: 1, rules: 2, ids }));
  localStorage.setItem('poker-coach-v1', JSON.stringify({ settings }));
  CLUB.reset(); CP.reset(); LEDGER.reset(); LS.reset(); H.history.hands.splice(0, H.history.hands.length, ...six); CP.setPoolCheck({ hash: 'h', inBand: true }, 'h');
  return ST.getStage();
}
const C = { table: 'clubwpt', seats: 8 };
{
  let g = load({ settings: C }); ok(g.stage === 0 && g.next.stage === 1, `no hands -> stage 0 (${g.stage})`);
  g = load({ club: hands(60, 0, 30), settings: C }); ok(g.stage === 1, `60 hands -> stage 1 (under 300) (${g.stage})`);
  g = load({ club: hands(400, -8, 20), settings: C }); ok(g.stage === 1 && g.inp.wr.hi < 0, `400 hands, range wholly below 0 -> stage 1 (clearly losing) (${g.stage}, ${JSON.stringify(g.inp.wr)})`);
  g = load({ club: hands(400, -0.3, 40), settings: C }); ok(g.stage === 2 && g.inp.wr.lo < 0 && g.inp.wr.hi > 0, `400 hands, a result inside the noise (range spans 0) -> stage 2 (${g.stage}, ${JSON.stringify(g.inp.wr)})`);
  g = load({ club: hands(400, 2, 15), ids: { 'club-post-thin-value': rec('close') }, settings: C }); ok(g.stage === 2 && g.inp.closed === 1 && g.inp.skillFams === 1, `a close but only one family beating one button -> stage 2 (${g.stage}, fams ${g.inp.skillFams})`);
  g = load({ club: hands(400, 2, 15), ids: { 'club-post-thin-value': rec('close'), 'club-post-no-bluff-station': rec('beat') }, settings: C });
  ok(g.stage === 3 && g.inp.closed === 1 && g.inp.skillFams === 2, `1 fixed + 2 families beating one button + 400 hands not losing -> stage 3 (${g.stage})`);
  g = load({ club: hands(400, 2, 15), ids: { 'club-post-no-bluff-station': rec('beat'), 'club-post-mw-cbet': rec('beat') }, settings: C }); ok(g.stage === 2 && g.inp.skillFams === 2 && !g.inp.closed, `beats one button twice but nothing fixed -> stage 2 (${g.stage}, ${JSON.stringify(g.inp)})`);
  g = load({ club: hands(400, 2, 15), ids: { 'club-post-light-call': rec('fold'), 'club-post-over-fold': rec('fold'), 'club-post-fold-river': rec('fold') }, settings: C });
  ok(g.stage <= 2 && !g.inp.closed, `always-fold player: no close, never stage 3 (${g.stage}, closed ${g.inp.closed}, fams ${g.inp.skillFams})`);
  const three = { 'club-post-thin-value': rec('close'), 'club-post-no-bluff-station': rec('close'), 'club-post-mw-cbet': rec('close') };
  g = load({ club: hands(1500, 15, 25), ids: three, settings: C }); ok(g.stage === 4 && g.inp.wr.lo > 0 && g.inp.closed === 3, `3 fixed + a win rate sure above 0 -> stage 4 (${g.stage}, ${JSON.stringify(g.inp.wr)})`);
  g = load({ club: hands(1500, 15, 25), ids: three, settings: { ...C, aimHigher: true } }); ok(g.stage === 5, `stage 4 + Aim higher -> stage 5 (${g.stage})`);
  g = load({ club: hands(400, 2, 15), ids: { 'club-post-thin-value': rec('close'), 'club-post-no-bluff-station': rec('beat') }, settings: { ...C, aimHigher: true } }); ok(g.stage === 3, `Aim higher below stage 4 waits (${g.stage})`);
  g = load({ club: hands(1500, 15, 25), ids: { 'club-post-thin-value': rec('close'), 'club-post-no-bluff-station': rec('beat') }, settings: C }); ok(g.stage === 3 && /fix 2 more leaks/.test(g.next.need), `winning for sure but 1 fixed -> stage 3, next names the leaks (${g.next.need})`);
  { const EXm = await import('../../js/exams.js'); ok(Object.keys(EXm.passed(examWeeks(3).weeks || examWeeks(3))).length === 3 && Object.keys(EXm.passed(examWeeks(1))).length === 1, 'exam fixtures pass 1 and 3 exams'); }
  g = load({ club: hands(400, 2, 15), ids: { 'club-post-thin-value': rec('close'), 'club-post-no-bluff-station': rec('beat') }, settings: C, exams: 0 }); ok(g.stage === 1 && /exam 1/.test(g.next.need), `stage-3 play but no exam passed -> stage 1, next names exam 1 (${g.stage}: ${g.next.need})`);
  g = load({ club: hands(400, 2, 15), ids: { 'club-post-thin-value': rec('close'), 'club-post-no-bluff-station': rec('beat') }, settings: C, exams: 1 }); ok(g.stage === 2 && /exam 2/.test(g.next.need), `exam 1 only -> stage 2, next names exam 2 (${g.stage}: ${g.next.need})`);
  g = load({ club: hands(1500, 15, 25), ids: three, settings: C, exams: 2 }); ok(g.stage === 3 && /exam 3/.test(g.next.need), `stage-4 play, exams 1-2 -> stage 3 (${g.stage}: ${g.next.need})`);
  g = load({ club: hands(60, 0, 30), settings: { ...C, stageOverride: 4 } }); ok(g.stage === 4 && g.forced, 'debug override forces the stage');
  g = load({ club: hands(60, 0, 30), settings: { ...C, stageOverride: 'auto' } }); ok(g.stage === 1 && !g.forced, "override 'auto' = computed");
  g = load({ six: hands(500, 3, 30, 'six'), settings: {} }); ok(g.stage === 2 && g.inp.scope === 'six', `6-max only, 500 hands not losing -> stage 2 at most (${g.stage})`);
  g = load({ club: hands(150, 0, 30), six: hands(200, 0, 30, 'six'), settings: C }); ok(g.inp.hands === 350, `hands count from both tables (${g.inp.hands})`);
  ok(ST.computeStage({ hands: 0, override: null }) === 0 && ST.computeStage({ hands: 299, wr: { n: 299, lo: 1, hi: 9 } }) === 1 && ST.computeStage({ hands: 300, wr: { n: 300, lo: -5, hi: 9 }, exams: 1 }) === 2 && ST.computeStage({ hands: 300, wr: { n: 300, lo: -5, hi: 9 } }) === 1 && ST.computeStage({ hands: 300, wr: { n: 300, lo: -9, hi: -1 } }) === 1, 'thresholds: 300 hands; clearly losing = range hi below 0');
}
// ---------- 2. gate flags ----------
{
  const G = [0, 1, 2, 3, 4, 5].map(s => ST.stageGates(s));
  ok(G.slice(0, 2).every(g => !g.balancedMix && !g.orbitReview && !g.calibration && !g.orbitMath && g.concepts === 'basics' && !g.bothAnswers && !g.sizes && g.glossaryDepth === 'plain'), 'stage 0-1: no Balanced mix, no Orbit math or calibration, Concepts at the basics, plain glossary');
  ok(G[2].balancedMix && G[2].orbitReview && G[2].calibration && G[2].concepts === 'all' && !G[2].bothAnswers, 'stage 2: Balanced mix, orbit card and calibration open; both answers not yet');
  ok(G.slice(3).every(g => g.bothAnswers && g.bbPerOption && g.sizes && g.rangeViews && g.glossaryDepth === 'deep'), 'stage 3+: both answers with BB per option, sizes, range views, deeper glossary');
  ok(!G[3].thinkingPlayers && G[4].thinkingPlayers && G[5].thinkingPlayers, 'stage 4-5: thinking players');
  ok(G[0].firstRun && !G[1].firstRun, 'first-run cards at stage 0 only');
  ok(!ST.orbitOn('auto', 1) && ST.orbitOn('auto', 2) && ST.orbitOn(true, 0) && !ST.orbitOn(false, 5) && !ST.calibOn('auto', 1) && ST.calibOn('auto', 3) && !ST.calibOn(false, 4), "Orbit review / Calibration: 'auto' follows the stage, On / Off are his choice");
}
// ---------- 3. browser: home at every stage ----------
const { startServer } = await import('../score/v2/lib.js');
const srv = await startServer(root); process.env.KIT_ORIGIN = srv.origin;
const { openApp, sleep } = await import('../../tester-swarm/kit/kit.mjs');
const KP = path.join(root, 'tester-swarm/kit/profiles');
const BP = await import('../../heal/W2-CLIMB/tools/build-profiles.mjs');
process.env.QUIET = '1';
for (const nm of ['synth-close', 'synth-stage3']) if (!fs.existsSync(BP.profilePath(nm))) await BP.build(nm, BP.RECIPES[nm]);
const READ = async () => {
  const G = await import('./js/glossary.js'), CPm = await import('./js/club-post.js');
  const club = document.body.dataset.table === 'clubwpt', box = document.getElementById(club ? 'clubHome' : 'sixClimb');
  const q = (s) => box && box.querySelector(s), at = (s, a) => { const e = q(s); return e ? e.getAttribute(a) : null; };
  const top = CPm.topLeak(), ch = top ? CPm.chances(top.id) : null;
  // every glossary word in the visible home text sits inside a tappable term
  const menu = document.getElementById('menu'), loose = [];
  const w = document.createTreeWalker(menu, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const t = w.currentNode, p = t.parentElement; if (!p || p.closest('.gl-term') || !p.offsetParent) continue; for (const f of G.findTerms(t.nodeValue)) loose.push(f.text); }
  return { club, stage: window.__poker.stage.get().stage, boxVisible: !!(box && box.offsetParent), dataStage: q('[data-climb]') && +at('[data-climb]', 'data-stage'),
    fixed: at('[data-climb] .cl-fixed', 'data-fixed'), of: at('[data-climb] .cl-fixed', 'data-of'), closedList: [...(box ? box.querySelectorAll('[data-closed-id]') : [])].map(e => e.dataset.closedId),
    goal: at('[data-club-top-leak]', 'data-club-top-leak'), topId: top && top.id, bar: q('[data-bar]') && { need: at('[data-bar]', 'data-need'), at: at('[data-bar]', 'data-at'), of: at('[data-bar]', 'data-of') }, wantBar: ch && ch.bar && { need: String(ch.bar.need ?? ''), at: String(ch.bar.at ?? ''), of: String(ch.bar.of ?? '') },
    skill: q('[data-bar]') && { win: at('[data-bar]', 'data-win'), one: at('[data-bar]', 'data-one'), line: q('[data-bar]').textContent, target: q('[data-target]') && q('[data-target]').textContent, meter: at('[data-meter]', 'data-meter'), skillLines: box ? box.querySelectorAll('[data-skill]').length : 0 }, wantSkill: ch && ch.bar && ch.bar.win ? { win: String(ch.bar.win.n), one: String(ch.bar.one ?? ''), at: ch.bar.at, need: ch.bar.need, gateN: ch.gate.you.n, gateBase: ch.gate.base ? ch.gate.base.k : null } : null,
    hero: club ? at('#clubHomeStart', 'data-hero') : 'six', heroText: club ? (q('#clubHomeStart') || {}).textContent : '', first: !!q('[data-first-run]'), next: at('[data-next-stage]', 'data-next-stage'),
    moment: q('[data-leak-closed]') && { id: at('[data-leak-closed]', 'data-leak-closed'), fixed: at('[data-leak-closed]', 'data-fixed'), next: !!q('[data-next-up]'), past: /You now/.test(q('[data-leak-closed]').textContent), bb: /BB per 100 hands/.test(q('[data-leak-closed]').textContent), tag: /vs this table/.test(q('[data-leak-closed]').textContent) },
    orbit: !!q('[data-orbit-card]'), concepts: document.querySelector('#modeConcepts .mode-sub').textContent, winrate: (document.querySelector('#modeCash [data-winrate]') || {}).textContent || '',
    leakKicker: document.querySelector('#menuLeaks .mode-kicker').textContent, loose: [...new Set(loose)], overflowX: document.documentElement.scrollWidth > innerWidth + 1, text: box ? box.innerText : '' };
};
const CASES = [
  { p: 'fresh', stage: 0, club: false, hero: 'six', first: true },
  { p: 'fresh-club', stage: 0, club: true, hero: 'play', first: true, fixed: '0' },
  { p: path.join(KP, 'veteran.json'), stage: 1, club: true, hero: 'practice', fixed: '0', goal: true },
  { p: path.join(KP, 'veteran-closed.json'), stage: 1, club: true, hero: 'practice', fixed: '0', goal: true },
  { p: BP.profilePath('synth-close'), stage: 1, club: true, hero: 'practice', fixed: '1', goal: true, moment: 'club-post-thin-value', closed: ['club-post-thin-value'] },
  { p: BP.profilePath('synth-stage3'), stage: 3, club: true, hero: 'practice', fixed: '1', goal: true, closed: ['club-post-thin-value'] },
];
try {
  for (const c of CASES) {
    const name = path.basename(c.p).replace(/\.json$/, '');
    if (c.p.includes('/') && !fs.existsSync(c.p)) { ok(false, `${name}: profile missing (copy the swarm profiles into tester-swarm/kit/profiles/)`); continue; }
    const app = await openApp({ profile: c.p }); await sleep(700);
    const r = await app.page.evaluate(READ);
    ok(r.stage === c.stage && r.boxVisible && r.dataStage === c.stage, `${name}: stage ${r.stage} (want ${c.stage}), strip shows stage ${r.dataStage}`);
    ok(r.club === c.club && r.hero === c.hero, `${name}: hero ${r.hero} (want ${c.hero}) "${r.heroText}"`);
    ok(r.first === !!c.first, `${name}: first-run cards ${r.first ? 'shown' : 'hidden'}`);
    if (c.club) ok(r.of === '7' && r.fixed === c.fixed, `${name}: leaks fixed ${r.fixed} of ${r.of} (want ${c.fixed} of 7)`);
    if (c.goal) {
      ok(r.goal && r.goal === r.topId, `${name}: goal ${r.goal} = club-post topLeak ${r.topId}`);
      ok(r.bar && JSON.stringify(r.bar) === JSON.stringify(r.wantBar), `${name}: bar ${JSON.stringify(r.bar)} = chances().bar ${JSON.stringify(r.wantBar)}`);
      ok(!r.wantSkill || (r.skill && r.skill.win === r.wantSkill.win && r.skill.one === r.wantSkill.one && r.skill.line.startsWith(`Right lately: ${r.wantSkill.at} of ${r.wantSkill.win}`) && (r.wantSkill.one === '' || r.skill.line.includes(`tapping one button: ${r.wantSkill.one}`)) && r.skill.skillLines === 0), `${name}: one window under the goal: ${JSON.stringify(r.skill)} = bar ${JSON.stringify(r.wantSkill)}`);
      ok(!r.wantSkill || (+r.wantSkill.win === r.wantSkill.gateN && (r.wantSkill.gateBase == null || String(r.wantSkill.gateBase) === r.wantSkill.one)), `${name}: the bar's window IS the close gate's family window ${JSON.stringify(r.wantSkill)}`);
      ok(!r.wantSkill || r.wantSkill.need == null || (r.skill.target && r.skill.target.startsWith(`Fixed at about ${r.wantSkill.need} of `) && r.skill.meter === String(Math.min(100, Math.round(100 * r.wantSkill.at / r.wantSkill.need)))), `${name}: target line + meter from the same bar ${JSON.stringify(r.skill)}`);
    }
    if (c.closed) ok(JSON.stringify(r.closedList) === JSON.stringify(c.closed), `${name}: closed list ${JSON.stringify(r.closedList)}`);
    if (c.moment) ok(r.moment && r.moment.id === c.moment && r.moment.fixed === '1' && r.moment.next && r.moment.past && r.moment.bb && r.moment.tag, `${name}: leak-fixed moment: past tense, BB, tag, tally, next up ${JSON.stringify(r.moment)}`);
    else ok(!r.moment, `${name}: no leak-fixed moment`);
    ok(r.next === String(Math.min(5, c.stage + 1)), `${name}: "what unlocks next" names stage ${r.next}`);
    ok(!r.orbit, `${name}: no orbit card (none pending)`);
    ok(r.stage <= 1 ? /Short poker ideas/.test(r.concepts) : /MDF/.test(r.concepts), `${name}: Concepts tile follows the stage ("${r.concepts}")`);
    const wr = await app.page.evaluate(async () => { const L = await import('./js/ledger.js'); return L.summary({ scope: document.body.dataset.table === 'clubwpt' ? 'clubwpt' : 'six' }).winrate; });
    ok(!wr || wr.n < 30 ? true : (wr.per100 < 0 ? /^Losing about/.test(r.winrate) && /Why you're losing/i.test(r.leakKicker) : /^Winning about/.test(r.winrate) && /What to fix first/i.test(r.leakKicker)), `${name}: win rate line "${r.winrate}", leak card "${r.leakKicker}"`);
    ok(r.loose.length === 0, `${name}: every glossary word on home is tappable (left undefined: ${r.loose.join(', ')})`);
    ok(!r.overflowX && app.errors.length === 0, `${name}: no horizontal overflow, no page errors ${app.errors.slice(0, 2)}`);
    await app.close();
  }
  // gates on home with the override, the orbit card, the hero after practice, practice + "fixed it" (W2-SESSIONS data contract)
  {
    const app = await openApp({ profile: path.join(KP, 'veteran.json') }); await sleep(600); const pg = app.page;
    const day = await pg.evaluate(async () => (await import('./js/schedule.js')).dayOf());
    await pg.evaluate((day) => { localStorage.setItem('pc-climb-v1', JSON.stringify({ orbit: { key: 's3', n: 6, at: Date.now() } }));
      const PDk = 'pc-club-post-sched-v1'; const o = JSON.parse(localStorage.getItem(PDk) || 'null') || { v: 1, items: {}, stats: { n: 0, ok: 0 }, leaks: {} };
      o.leaks['club-post-light-call'] = { n: 8, ok: 6 }; o.fixed = [{ id: 'x1', leak: 'club-post-light-call', day }, { id: 'x2', leak: 'club-post-light-call', day }]; localStorage.setItem(PDk, JSON.stringify(o)); }, day);
    await pg.evaluate(() => window.__poker.stage.set('auto'));
    let r = await pg.evaluate(() => ({ orbit: !!document.querySelector('#clubHome [data-orbit-card]'), prac: document.querySelector('#clubHome [data-practice]')?.textContent || '', fix: document.querySelector('#clubHome [data-fixed-it]')?.getAttribute('data-fixed-it') }));
    ok(!r.orbit, 'stage 1 (auto): a pending orbit review is not offered');
    ok(/Practice: 6 of 8 right/.test(r.prac) && /only table hands fix it/.test(r.prac), `B-240: practice shows on the goal: "${r.prac}"`);
    ok(r.fix === '2', `B-240: the "fixed it" moment counts today's practice misses answered right (${r.fix})`);
    await pg.evaluate(() => window.__poker.stage.set(2));
    r = await pg.evaluate(() => ({ orbit: !!document.querySelector('#clubHome [data-orbit-card]'), panel: document.getElementById('panel').classList.contains('on'), concepts: document.querySelector('#modeConcepts .mode-sub').textContent, strip: document.querySelector('#clubHome [data-climb]').dataset.stage }));
    ok(r.orbit && !r.panel && r.strip === '2' && /MDF/.test(r.concepts), `stage 2 (override): the orbit review is a dismissible card on home, never a panel; Concepts opens up ${JSON.stringify(r)}`);
    ok(!(await pg.evaluate(() => !!document.querySelector('#clubHome [data-thinking]'))), 'stage 2: no thinking-players entry');
    await pg.evaluate(() => window.__poker.stage.set(4));
    ok(await pg.evaluate(() => !!document.querySelector('#clubHome [data-thinking]') && document.querySelector('#clubHome [data-climb]').dataset.stage === '4'), 'stage 4 (override): the thinking-players entry shows');
    await pg.evaluate(() => window.__poker.stage.set(2));
    await pg.click('#clubHome [data-orbit-x]'); await sleep(200);
    ok(await pg.evaluate(() => !document.querySelector('#clubHome [data-orbit-card]') && !JSON.parse(localStorage.getItem('pc-climb-v1')).orbit), 'the orbit card dismisses');
    // today's practice done -> the big button plays at the table, practice is a small link
    await pg.evaluate(async (day) => { const k = 'pc-club-ladder-v1'; const d = JSON.parse(localStorage.getItem(k) || '{}'); d.v = 1; d.sessions = [...(d.sessions || []), { at: Date.now(), kind: 'today', items: { n: 12, ok: 9, day, complete: true, post: 12, bb: 3 } }]; localStorage.setItem(k, JSON.stringify(d)); window.__poker.stage.set('auto'); }, day);
    r = await pg.evaluate(() => ({ hero: document.getElementById('clubHomeStart').dataset.hero, text: document.getElementById('clubHomeStart').textContent, link: document.querySelector('#clubHome [data-hero-link]')?.textContent, line: document.querySelector('#clubHome [data-today-status]')?.textContent }));
    ok(r.hero === 'play' && r.text === 'Play at the ClubWPT table' && r.link === 'Practice again' && /Today's practice done: 9 of 12 right/.test(r.line), `B-105: after today's practice the hero is the table ${JSON.stringify(r)}`);
    // glossary sheet: plain line at stage 1, the deeper line from stage 3; opponent types carry how to spot + the default
    await pg.click('#clubHome .cl-bar .gl-term'); await sleep(200);
    r = await pg.evaluate(() => ({ on: document.getElementById('glSheet').classList.contains('on'), term: document.getElementById('glSheet').dataset.term, deep: !!document.querySelector('#glSheet [data-gl-deep]'), panel: document.getElementById('panel').classList.contains('on') }));
    ok(r.on && r.term === 'onebutton' && !r.deep && !r.panel, `a tap on a dotted word opens its sheet (not the card under it) ${JSON.stringify(r)}`);
    await pg.click('#glSheet [data-gl-close]');
    const G = await pg.evaluate(async () => { const G = await import('./js/glossary.js'); return { s3: G.sheetHTML('maniac', 3), s1: G.sheetHTML('station', 1), keys: Object.keys(G.TERMS), wrapped: G.defineTerms('<p class="x">You lost 3 BB vs this table, <b>a calling station</b> called.</p>') }; });
    ok(/data-gl-deep/.test(G.s3) && /data-gl-spot/.test(G.s3) && /data-gl-play/.test(G.s3) && /data-gl-unsure/.test(G.s3) && !/data-gl-deep/.test(G.s1), 'opponent types: how to spot, what to do, the default when unsure; deep line from stage 3');
    ok(['bb', 'spot', 'range', 'balanced', 'vstable', 'station', 'bigfish', 'maniac', 'casual', 'reg', 'equity', 'price', 'foldeq', 'position', 'outs', 'mdf', 'spr', 'rake', 'buy-in'].every(k => G.keys.includes(k)), 'the glossary holds every word in the brief');
    ok(/data-term="bb"[^>]*>BB</.test(G.wrapped) && /data-term="vstable"[^>]*>vs this table</.test(G.wrapped) && /data-term="station"[^>]*>calling station</.test(G.wrapped) && /class="x"/.test(G.wrapped), 'defineTerms wraps text only, longest phrase first: ' + G.wrapped);
    ok(app.errors.length === 0, 'no page errors ' + app.errors.slice(0, 2));
    await app.close();
  }
} finally { srv.close(); }
console.log(fails ? `stage-test: FAIL (${fails} of ${n})` : `stage-test: all ${n} passed (stages 0-5 from synthetic histories, every gate flag, home at 6 profiles, glossary on home)`);
process.exit(fails ? 1 : 0);
