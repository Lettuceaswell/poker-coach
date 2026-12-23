// Per-leak chances, back-fill, old-format migration. node tools/run6-chances-test.js   (exit 0/1)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { homeAll } from './lib/home-all.mjs';
import { startServer, launch, sleep } from './score/v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url)), FX = path.join(here, 'score/v6/fixtures/l-old');
const rd = (f) => JSON.parse(fs.readFileSync(path.join(FX, f)));
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const day = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// independent recount (written separately from js/history.js and js/chances.js)
function recount(hands) {
  const out = {};
  for (const h of hands) for (const d of h.decisions || []) {
    if (d.assisted || !(d.quality === 'exact' || d.quality === 'solved') || !d.mix || !d.mix.length) continue;
    const where = d.street === 'preflop' ? (d.pos + ' ' + (d.sit || '')).trim()
      : d.facing ? d.street + ' facing a bet' : d.firstAct === undefined ? d.street + ' first to act' : d.street + (d.firstAct ? ' acting first' : ' checked to');
    const f = d.mix.filter(m => m.t === d.chosen).reduce((s, m) => s + m.freq, 0);
    const c = (((out[where] ||= {})[day(h.t)] ||= [0, 0]));
    c[0]++; if (f >= 0.15) c[1]++;
  }
  return out;
}

// ---- node: synthetic decisions through the real recording path ----
class Mem { constructor() { this.m = new Map(); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
globalThis.localStorage = new Mem();
const H = await import('../js/history.js'); const C = await import('../js/chances.js');
const game = { players: [{ isHero: true, cards: [1, 2], stack: 100, totalIn: 0 }], positions: () => ['BTN'], bb: 2, board: [], result: null };
const mix = (f, c, r) => [{ t: 'f', label: 'Fold', freq: f }, { t: 'c', label: 'Call', freq: c }, { t: 'r', label: 'Bet', freq: r }];
const dec = (o) => { const r = { street: 'preflop', pos: 'BTN', sit: 'first in', chosen: 'f', mix: mix(0, 0.1, 0.9), quality: 'exact', ...o }; r.leak = H.leakOf(r); return r; };
H.beginHand(game);
H.logDecision(dec({}));                                   // fold vs 90% raise: chance, wrong
H.logDecision(dec({ chosen: 'r' }));                      // right
H.logDecision(dec({ chosen: 'r', assisted: true }));      // assisted: excluded
H.logDecision(dec({ quality: 'estimate' }));              // estimate: excluded
H.logDecision(dec({ street: 'flop', facing: true, chosen: 'c', mix: mix(0.6, 0.4, 0) })); // flop facing a bet, right
H.logDecision(dec({ street: 'flop', facing: true, chosen: 'c', mix: mix(0.9, 0.05, 0.05), quality: 'solved' })); // wrong (too loose)
H.logDecision(dec({ street: 'flop', facing: true, chosen: 'r', mix: mix(0.1, 0.9, 0), quality: 'solved' })); // wrong (too aggressive), same spot
H.endHand(game);
let a = C.accuracy('BTN first in', { source: 'live' });
ok(a.chances === 2 && a.correct === 1 && a.pct === 0.5, 'BTN first in live 1/2 (assisted and estimate excluded): ' + JSON.stringify(a));
a = C.accuracy('flop facing a bet', { source: 'live' });
ok(a.chances === 3 && a.correct === 1, 'both directions share one spot: 1/3 ' + JSON.stringify(a));
const today = C.dayOf();
ok(same(C.data().spots['BTN first in'].days[today].live, [2, 1]), 'per-day live bucket [2,1] under ' + today);
H.recordDrill(true, { n: 3, label: 'x', type: 'preflop BTN first in' }); H.recordDrill(false, { n: 3, label: 'x', type: 'preflop BTN first in' }); H.recordDrill(true, { n: 3, label: 'x', type: 'preflop BTN first in' });
H.recordDrill(true, { n: 0, label: 'postflop', type: 'postflop flop', where: 'flop checked to' }); H.recordDrill(true, { n: 0, label: 'postflop', type: 'postflop flop' });
ok(same(C.data().spots['BTN first in'].days[today].drill, [3, 2]) && same(C.data().spots['BTN first in'].days[today].live, [2, 1]), 'drill bucket separate from live: drill [3,2], live still [2,1]');
ok(C.accuracy('flop checked to', { source: 'drill' }).chances === 1 && C.accuracy('BTN first in').chances === 5, 'postflop drill by where; a drill with no spot is not counted; all = live + drill');
ok(C.accuracy('BTN first in', { source: 'live', lastN: 1 }).chances === 1 && C.accuracy('BTN first in', { source: 'live', lastN: 1 }).pct === 1, 'lastN uses the newest results');
// before/now
for (let i = 0; i < 60; i++) H.logDecision(dec({ chosen: i < 20 ? 'f' : 'r' })); // 20 wrong then 40 right (hand not open: ignored)
H.beginHand(game); for (let i = 0; i < 60; i++) H.logDecision(dec({ chosen: i < 20 ? 'f' : 'r' })); H.endHand(game);
const bn = C.beforeNow('BTN first in', { source: 'live' });
ok(bn.before.n === 20 && bn.before.pct <= 0.1 && bn.now.n === 20 && bn.now.pct === 1, 'beforeNow first 20 vs last 20: ' + JSON.stringify(bn));
ok(C.summary().some(s => s.where === 'BTN first in' && s.live.chances > 0), 'summary lists spots');

// back-fill from a fixture history in a fresh storage: equals the independent recount, hands/leaks untouched, idempotent
const fx = rd('history.json'); const want = recount(fx.hands);
globalThis.localStorage = new Mem(); localStorage.setItem('poker-coach-history-v1', JSON.stringify(fx));
const before = JSON.stringify(fx);
// history.js?x is a fresh copy of the module (re-runs its load-time migrations); chances.js is shared, so reset its cache first
const nodeImp = async (q) => { C.reset(); return { H: await import('../js/history.js?' + q), C }; };
const { H: H2, C: C2 } = await nodeImp('b');
ok(!!C2.data().backfilled && H2.history.chv === 1, 'backfilled flag and history marker set');
const got = Object.fromEntries(Object.entries(C2.data().spots).map(([w, s]) => [w, Object.fromEntries(Object.entries(s.days).map(([d, v]) => [d, v.live]))]));
ok(same(Object.keys(got).sort(), Object.keys(want).sort()) && Object.keys(want).every(w => same(got[w], want[w])), `back-fill equals independent recount (${Object.keys(want).length} spots, ${Object.values(want).reduce((s, d) => s + Object.values(d).reduce((x, c) => x + c[0], 0), 0)} chances)`);
const hs = JSON.stringify(H2.history.hands.map(h => ({ ...h, decisions: h.decisions.map(d => ({ ...d, leak: d.leak && { key: d.leak.key, cost: d.leak.cost } })) })));
ok(hs === JSON.stringify(fx.hands.map(h => ({ ...h, decisions: h.decisions.map(d => ({ ...d, leak: d.leak && { key: d.leak.key, cost: d.leak.cost } })) }))), 'hands unchanged by back-fill');
const snap1 = localStorage.getItem('pc-chances-v1'), hist1 = localStorage.getItem('poker-coach-history-v1');
await nodeImp('c');
ok(localStorage.getItem('pc-chances-v1') === snap1 && localStorage.getItem('poker-coach-history-v1') === hist1, 'second load: both stores byte-identical');
// parse error is not destructive
globalThis.localStorage = new Mem(); localStorage.setItem('pc-chances-v1', '{broken'); localStorage.setItem('poker-coach-history-v1', '{also broken');
await nodeImp('d');
ok(localStorage.getItem('pc-chances-v1-corrupt') === '{broken' && localStorage.getItem('poker-coach-history-v1-corrupt') === '{also broken', 'unreadable stores kept aside (-corrupt), not silently lost');

// ---- browser: load the old fixture in the real app, twice ----
const srv = await startServer(path.join(here, '..')), br = homeAll(await launch());
const ctx = await br.newContext({ viewport: { width: 430, height: 932 } });
const seed = { 'poker-coach-history-v1': rd('history.json'), 'pc-sched-v1': rd('sched.json'), 'poker-coach-progress-v1': rd('progress.json'), 'poker-coach-v1': rd('settings.json') };
await ctx.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); } }, seed);
const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(srv.origin + '/'); await p.waitForSelector('#menuSettings'); await sleep(1500);
const dump = () => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])));
const d1 = await dump(); const h1 = JSON.parse(d1['poker-coach-history-v1']), c1 = JSON.parse(d1['pc-chances-v1'] || 'null');
const orig = seed['poker-coach-history-v1'];
ok(h1.hands.length === 300 && h1.hands.length === orig.hands.length, '300 hands after load');
const strip = (h) => h.decisions.map(d => { const { leak, ...rest } = d; return [rest, leak && { key: leak.key, label: leak.label, cost: leak.cost }]; });
ok(orig.hands.every((h, i) => h.no === h1.hands[i].no && h.t === h1.hands[i].t && same(h.cards, h1.hands[i].cards) && same(strip(h), strip(h1.hands[i]))), 'every hand and decision equal (leak ev is re-priced by VAL-PT-004, evRaw keeps the old value)');
ok(Object.keys(orig.leaks).every(k => h1.leaks[k] && h1.leaks[k].n === orig.leaks[k].n && h1.leaks[k].cost === orig.leaks[k].cost && (h1.leaks[k].ev === orig.leaks[k].ev || h1.leaks[k].evRaw === orig.leaks[k].ev)) && Object.keys(h1.leaks).length === Object.keys(orig.leaks).length, 'leak keys, n, cost equal; ev equal or kept as evRaw');
ok(same(h1.drills, orig.drills) && same(h1.calib, orig.calib) && same(h1.reviews, orig.reviews), 'drills, calibration, reviews equal');
ok(same(JSON.parse(d1['pc-sched-v1']), seed['pc-sched-v1']), 'sched items equal');
ok(same(JSON.parse(d1['poker-coach-progress-v1']).sessions, seed['poker-coach-progress-v1'].sessions), 'progress sessions equal');
ok(h1.chv === 1 && c1 && c1.backfilled, 'version marker and chances store added');
const w2 = recount(orig.hands), g2 = c1 ? Object.fromEntries(Object.entries(c1.spots).map(([w, s]) => [w, Object.fromEntries(Object.entries(s.days).map(([d, v]) => [d, v.live]))])) : {};
ok(Object.keys(w2).length > 0 && Object.keys(w2).every(w => same(g2[w], w2[w])) && Object.keys(g2).length === Object.keys(w2).length, 'browser back-fill equals independent recount');
await p.reload(); await p.waitForSelector('#menuSettings'); await sleep(1500);
const d2 = await dump();
const diff = Object.keys({ ...d1, ...d2 }).filter(k => d1[k] !== d2[k]);
ok(diff.length === 0, 'second load: localStorage diff empty ' + JSON.stringify(diff));
ok(errs.length === 0, 'no page errors ' + errs.join('|'));
await br.close(); srv.close && srv.close();
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
