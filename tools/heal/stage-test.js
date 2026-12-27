// HEAL W2-CLIMB gate (PLAN R6, B-231 a): the stage model, its gates, and home at every stage.
//   1. node: synthetic histories (real stores: ClubWPT hands, the club-post record, 6-max closes) land in the expected stage;
//      the always-fold player never reaches stage 3; the debug override and the stage-5 opt-in behave.
//   2. node: every gate flag per stage; Orbit review / Calibration 'auto' follow the stage, true / false are his choice.
//   3. browser (390x844): fresh, fresh-club, veteran, veteran-closed, synth-close and synth-stage3: the stage, the rival's line (= club-post topLeak),
//      one gold step and no tallies on Home, My leak and its fixed-leak moment, the orbit card in My hands, the glossary's words.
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
  if (k >= 1) w['2027-W01'] = st(true, 900, 1300, 150); if (k >= 2) { w['2027-W02'] = st(true, 390, 1460, 100); w['2027-W03'] = st(true, 390, 1460, 100); }
  if (k >= 3) { w['2027-W04'] = st(true, 240, 1600, 70); w['2027-W05'] = st(true, 240, 1600, 70); } return w; }
function load({ club = [], six = [], ids = {}, settings = {}, exams = 3, later = true } = {}) {
  globalThis.localStorage = new Mem();
  localStorage.setItem('pc-checkup-v1', JSON.stringify({ v: 1, weeks: examWeeks(exams) }));
  localStorage.setItem('pc-club-v1', JSON.stringify({ v: 1, hands: club, leaks: {}, live: null }));
  localStorage.setItem('poker-coach-history-v1', JSON.stringify({ v: 1, hands: six, leaks: {}, orbit: 1 }));
  localStorage.setItem(CP.KEY, JSON.stringify({ v: 1, rules: 2, ids }));
  localStorage.setItem('poker-coach-v1', JSON.stringify({ settings }));
  CLUB.reset(); CP.reset(); LEDGER.reset(); LS.reset(); H.history.hands.splice(0, H.history.hands.length, ...six); CP.setPoolCheck({ hash: 'h', inBand: true }, 'h');
  // GD-54: a leak is closed on 5 right a week after it turned strong; `later: false` leaves it at strong
  if (later) { const real = Date.now; Date.now = () => real() - 8 * 864e5; CP.evaluate(); Date.now = real; for (const id of CP.strong()) for (let i = 0; i < 5; i++) CP.laterCheck(id, { src: 'today', right: true }); }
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
  g = load({ club: hands(400, 2, 15), ids: { 'club-post-thin-value': rec('close'), 'club-post-no-bluff-station': rec('beat') }, settings: C, later: false }); ok(g.stage === 2 && g.inp.closed === 0 && CP.strong().length === 1, `strong but not checked a week later -> still stage 2 (${g.stage})`);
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
// Four doors (2026-12-22): stages still open tools (js/stage.js), but Home shows no stage, strip or tally: one number, the rivals, the streak, one leak.
const READ = async () => {
  const CPm = await import('./js/club-post.js'), top = CPm.topLeak(), s = document.querySelector('[data-rival-says]'), menu = document.getElementById('menu').innerText;
  return { club: document.body.dataset.table === 'clubwpt', stage: window.__poker.stage.get().stage, says: s && s.dataset.says, leak: s && s.dataset.saysLeak || null, text: s ? s.innerText.trim() : '', top: top && top.id, closed: CPm.pendingClosed().map(m => m.id),
    gold: document.querySelectorAll('#menu [data-next-step]').length, count: (/\bstage \d|\d+ of \d+|leaks fixed|\brung\b/i.exec(menu) || [''])[0], overflowX: document.documentElement.scrollWidth > innerWidth + 1 };
};
const CASES = [
  { p: 'fresh', stage: 0, club: true, says: 'invite' }, { p: 'fresh-club', stage: 0, club: true, says: 'invite' },
  { p: path.join(KP, 'veteran.json'), stage: 1, club: true, says: 'leak' }, { p: path.join(KP, 'veteran-closed.json'), stage: 1, club: true, says: 'leak' },
  { p: BP.profilePath('synth-close'), stage: 1, club: true, says: 'fixed', closed: 'club-post-thin-value' }, { p: BP.profilePath('synth-stage3'), stage: 3, club: true, says: 'leak' },
];
try {
  for (const c of CASES) {
    const name = path.basename(c.p).replace(/\.json$/, '');
    if (c.p.includes('/') && !fs.existsSync(c.p)) { ok(false, `${name}: profile missing (copy the swarm profiles into tester-swarm/kit/profiles/)`); continue; }
    const app = await openApp({ profile: c.p }); await sleep(900);
    const r = await app.page.evaluate(READ);
    ok(r.stage === c.stage && r.club === c.club, `${name}: stage ${r.stage} (want ${c.stage})`);
    ok(r.says === c.says && (c.says !== 'leak' || r.leak === r.top), `${name}: the rival's line is "${r.says}" (want ${c.says}): "${r.text}" (${r.leak} / top ${r.top})`);
    ok(r.gold === 1 && !r.count, `${name}: one gold step, no stage or tally on Home (${r.count})`);
    await app.page.evaluate(() => window.__poker.go('leaks')); await sleep(600);
    const k = await app.page.evaluate(() => ({ top: document.querySelector('#panelBody [data-club-top-leak]')?.dataset.clubTopLeak || null, closed: document.querySelector('#panelBody [data-leak-closed]')?.dataset.leakClosed || null }));
    if (c.club) ok(k.top === (r.top || null) && (c.closed ? k.closed === c.closed : !k.closed), `${name}: My leak shows ${k.top} and ${k.closed ? 'the fixed leak ' + k.closed : 'no fixed-leak moment'}`);
    ok(!r.overflowX && app.errors.length === 0, `${name}: no horizontal overflow, no page errors ${app.errors.slice(0, 2)}`);
    await app.close();
  }
  // the orbit card opens with stage 2 and sits in My hands, never a panel over play
  {
    const app = await openApp({ profile: path.join(KP, 'veteran.json') }); await sleep(600); const pg = app.page;
    await pg.evaluate(() => localStorage.setItem('pc-climb-v1', JSON.stringify({ orbit: { key: 's3', n: 6, at: Date.now() } })));
    const hands = async (st) => { await pg.evaluate((s) => { document.getElementById('panel').classList.contains('on') && document.getElementById('panelClose').click(); window.__poker.stage.set(s); }, st); await sleep(400); await pg.evaluate(() => window.__poker.go('hands')); await sleep(600); return pg.evaluate(() => !!document.querySelector('#panelBody [data-orbit-card]')); };
    ok(!(await hands('auto')), 'stage 1 (auto): a pending orbit review is not offered');
    ok(await hands(2), 'stage 2 (override): the orbit review is a card in My hands');
    await pg.click('#panelBody [data-orbit-x]'); await sleep(200);
    ok(await pg.evaluate(() => !document.querySelector('#panelBody [data-orbit-card]') && !JSON.parse(localStorage.getItem('pc-climb-v1')).orbit), 'the orbit card dismisses');
    const G = await pg.evaluate(async () => { const G = await import('./js/glossary.js'); return { s3: G.sheetHTML('maniac', 3), s1: G.sheetHTML('station', 1), keys: Object.keys(G.TERMS), wrapped: G.defineTerms('<p class="x">You lost 3 BB vs this table, <b>a calling station</b> called.</p>') }; });
    ok(/data-gl-deep/.test(G.s3) && /data-gl-spot/.test(G.s3) && /data-gl-play/.test(G.s3) && /data-gl-unsure/.test(G.s3) && !/data-gl-deep/.test(G.s1), 'opponent types: how to spot, what to do, the default when unsure; deep line from stage 3');
    ok(['bb', 'spot', 'range', 'balanced', 'vstable', 'station', 'bigfish', 'maniac', 'casual', 'reg', 'equity', 'price', 'foldeq', 'position', 'outs', 'mdf', 'spr', 'rake', 'buy-in'].every(k => G.keys.includes(k)), 'the glossary holds every word in the brief');
    ok(/data-term="bb"[^>]*>BB</.test(G.wrapped) && /data-term="vstable"[^>]*>vs this table</.test(G.wrapped) && /data-term="station"[^>]*>calling station</.test(G.wrapped) && /class="x"/.test(G.wrapped), 'defineTerms wraps text only, longest phrase first: ' + G.wrapped);
    ok(app.errors.length === 0, 'no page errors ' + app.errors.slice(0, 2));
    await app.close();
  }
} finally { srv.close(); }
console.log(fails ? `stage-test: FAIL (${fails} of ${n})` : `stage-test: all ${n} passed (stages 0-5 from synthetic histories, every gate flag, Home and My leak at 6 profiles, the glossary)`);
process.exit(fails ? 1 : 0);
