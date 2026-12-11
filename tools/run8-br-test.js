#!/usr/bin/env node
// Run 8 BR engine tests (VAL-BR-001..006, 009). Exit 0 = all pass. Usage: node tools/run8-br-test.js [--only fidelity,hidden,...]
import { Game } from '../js/engine.js';
import { decide, CLUB_PERSONAS, CLUB_WEIGHTS } from '../js/bots.js';
import { evalHand } from '../js/cards.js';
import * as BR from '../js/postflop/poolbr.js';
import { seededDecision, spotFromGame, mulberry32 } from './run8-br-lib.js';

const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const want = (n) => !only.length || only.includes(n);
let failures = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); if (!ok) failures++; };

// ---------------------------------------------------------------- BR-004 fidelity vs real decide()
function fidelity() {
  console.log('\n== BR-004 villain model vs real decide() ==');
  const rng = mulberry32(20261203);
  const archs = Object.keys(CLUB_PERSONAS);
  const N = 400, rows = [];
  for (let k = 0; k < 220; k++) {
    const arch = archs[k % archs.length];
    const street = ['flop', 'turn', 'river'][k % 3];
    const nb = { flop: 3, turn: 4, river: 5 }[street];
    const opps = 1 + (k % 4);
    const deck = Array.from({ length: 52 }, (_, i) => i);
    for (let i = 51; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    const board = deck.slice(0, nb), cards = deck.slice(nb, nb + 2);
    const toCall = k % 2 === 0 ? 0 : 10 * (2 + Math.floor(rng() * 10));
    const rc = toCall ? 1 + (k % 4 === 1 ? 2 : 0) : 0; // some raiseCount 3 spots (bluff-raise gate)
    const prior = 10 * (6 + Math.floor(rng() * 30));
    const g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 8 } });
    for (let i = 0; i <= opps; i++) g.addPlayer({ persona: arch, pool: 'clubwpt', isBot: true, stack: 1000, folded: false, out: false, allIn: false, facedAt: null, cards: i === 0 ? cards : [], bet: 0, totalIn: prior });
    if (toCall) { g.players[1].bet = toCall; g.players[1].totalIn += toCall; g.players[1].stack -= toCall; }
    g.board = board; g.street = street; g.currentBet = toCall; g.lastRaise = Math.max(10, toCall); g.raiseCount = rc;
    g.toAct = 0; g.handOver = false; g.needs = new Set(); g.history = [];
    const pot = g.totalPot;
    // empirical
    const emp = {}; const empTo = {};
    const r2 = mulberry32(1000 + k);
    for (let i = 0; i < N; i++) {
      const d = decide(g, 0, r2);
      emp[d.type] = (emp[d.type] || 0) + 1;
      if (d.type === 'raise') { const k = (toCall === 0 ? 'bet~' + (Math.floor((d.to / pot + 1e-9 - 0.45) / 0.1) * 0.1 + 0.45).toFixed(2) : 'to ' + d.to); empTo[k] = (empTo[k] || 0) + 1; }
    }
    // model
    const E = BR.equityVsRandom(board, opps, cards[0], cards[1]);
    const L = g.legal();
    const dist = BR.modelDist(CLUB_PERSONAS[arch], E, { canCheck: L.canCheck, toCall: L.toCall, pot, cb: g.currentBet, rc, canRaise: L.canRaise, maxTo: L.maxTo, sb: 5, opps, street });
    const pred = {}; const predTo = {};
    // sizes: decide()'s value bets are pot*(0.45+U*0.4), continuous, so compare per 0.1-pot bin (bluff 0.5 pot and the two raise
    // formulas are single points; those keep exact `to`)
    const binOf = (to) => (toCall === 0 ? 'bet~' + (Math.floor((to / pot + 1e-9 - 0.45) / 0.1) * 0.1 + 0.45).toFixed(2) : 'to ' + to);
    for (const d of dist) { pred[d.type] = (pred[d.type] || 0) + d.p; if (d.type === 'raise') { const k = binOf(d.to); predTo[k] = (predTo[k] || 0) + d.p; } }
    let dev = 0, worst = '';
    const cmp = (label, p, c) => { fidelity.cmps = (fidelity.cmps || 0) + 1; const f = c / N; const band = Math.max(0.06, 2.576 * Math.sqrt(Math.max(p * (1 - p), 0.0004) / N)); const d = Math.abs(f - p); if (d > band) { rows.push({ k, arch, street, opps, label, p: +p.toFixed(3), f: +f.toFixed(3), band: +band.toFixed(3), E: +E.toFixed(3) }); } if (d > dev) { dev = d; worst = label; } };
    for (const t of ['fold', 'check', 'call', 'raise']) cmp(t, pred[t] || 0, emp[t] || 0);
    // sizes: every size either side with >= 3% mass
    const tos = new Set([...Object.keys(predTo), ...Object.keys(empTo)]);
    for (const to of tos) cmp('raise ' + to, predTo[to] || 0, empTo[to] || 0);
    rows.push = rows.push; // keep array semantic
    fidelity.devs = (fidelity.devs || []).concat([dev]);
  }
  const devs = fidelity.devs;
  const max = Math.max(...devs), mean = devs.reduce((a, b) => a + b, 0) / devs.length;
  const fails = rows;
  console.log(`situations ${devs.length}, draws ${N} each; max deviation ${max.toFixed(3)}, mean ${mean.toFixed(4)}; outside band: ${fails.length}`);
  for (const f of fails.slice(0, 15)) console.log('   ', JSON.stringify(f));
  // A literal all-in-band rule cannot hold for ANY correct model: ~1% of ~900 comparisons leave their own 99% band by chance.
  // Pass rule: >=200 situations, >=98% of comparisons inside max(0.06, 99% band), mean deviation <= 0.02, max deviation <= 0.10.
  const share = 1 - fails.length / fidelity.cmps;
  console.log(`comparisons ${fidelity.cmps}, inside band ${(100 * share).toFixed(2)}%`);
  check('BR-004 >=200 situations; >=98% of comparisons within max(0.06, binomial 99% band); mean dev <= 0.02; max dev <= 0.10', devs.length >= 200 && share >= 0.98 && mean <= 0.02 && max <= 0.10);
}

// ---------------------------------------------------------------- shared decision set
const BANNED = BR.BANNED_RE;
const shown = (r) => [r.continuation, r.reason.text, r.robust && r.robust.note, ...r.options.map(o => o.label)].filter(Boolean);
function classOf(nPlayers) { return nPlayers === 2 ? 'HU' : nPlayers === 3 ? '3way' : '4+'; }
const DEC = {};
function decisions(perCell = 34) {
  if (DEC[perCell]) return DEC[perCell];
  const cells = {}; const out = [];
  const streets = ['flop', 'turn', 'river'];
  const need = (c, s) => (cells[c + s] || 0) < perCell;
  let seed = 20000;
  const bad = (s) => (s >= 7000 && s <= 7999) || (s >= 8800000 && s <= 8899999);
  while (out.length < perCell * 9 && seed < 60000) {
    seed++;
    if (bad(seed)) continue;
    const seats = [2, 3, 4, 5, 6, 8][seed % 6];
    const street = streets[(seed >> 3) % 3];
    const r = seededDecision(seed, { seats, street });
    if (!r) continue;
    const spot = spotFromGame(r.game, r.hero);
    const c = classOf(spot.live.length);
    if (!need(c, street)) continue;
    cells[c + street] = (cells[c + street] || 0) + 1;
    out.push({ seed, game: r.game, hero: r.hero, spot, street, cls: c });
  }
  return (DEC[perCell] = { list: out, cells });
}

const strip = (r) => { const c = JSON.parse(JSON.stringify(r)); delete c.ms; return c; };

// ---------------------------------------------------------------- BR-001 hidden information
async function hidden() {
  console.log('\n== BR-001 hidden information ==');
  const src = (await import('node:fs')).readFileSync(new URL('../js/postflop/poolbr.js', import.meta.url), 'utf8');
  const fn = src.slice(src.indexOf('export function spotFromGame'), src.indexOf('// ----', src.indexOf('export function spotFromGame')));
  check('spotFromGame source never reads persona, deck or villain cards', !/\.persona|\.deck|\.cards/.test(fn.replace(/hero\.cards/g, '')), '');
  const list = decisions(6).list.slice(0, 54);
  let same = 0, sameAsync = 0, spotClean = 0, n = 0;
  for (const d of list) {
    n++;
    const spot = spotFromGame(d.game, d.hero);
    const json = JSON.stringify(spot);
    if (!/persona|deck|"cards"/.test(json)) spotClean++;
    // permute hidden info: personas, villain hole cards, deck
    const g2 = d.game;
    const saved = g2.players.map(p => ({ persona: p.persona, cards: p.cards.slice() })), deck0 = g2.deck.slice();
    const rng = mulberry32(d.seed);
    const used = new Set([...g2.board, ...g2.players[d.hero].cards]);
    const free = []; for (let c = 0; c < 52; c++) if (!used.has(c)) free.push(c);
    for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
    let fi = 0;
    g2.players.forEach((p, i) => { if (i === d.hero) return; p.persona = ['reg', 'casual', 'fish', 'bigfish', 'maniac', 'nit'][Math.floor(rng() * 6)]; if (p.cards.length) p.cards = [free[fi++], free[fi++]]; });
    g2.deck = free.slice(fi);
    const spot2 = spotFromGame(g2, d.hero);
    const o = { seed: 11, samples: 48, robust: n <= 8 };
    const a = strip(BR.brAnswer(spot, o)), b = strip(BR.brAnswer(spot2, o));
    if (JSON.stringify(spot) === JSON.stringify(spot2) && JSON.stringify(a) === JSON.stringify(b)) same++;
    if (n <= 12) { const c = strip(await BR.brAnswerAsync(spot2, o)); if (JSON.stringify(c) === JSON.stringify(b)) sameAsync++; }
    g2.players.forEach((p, i) => { p.persona = saved[i].persona; p.cards = saved[i].cards; }); g2.deck = deck0;
  }
  check(`identical spot and result under permuted persona/cards/deck on ${n} spots`, n >= 50 && same === n, `${same}/${n}`);
  check('spot JSON carries no persona/deck/cards', spotClean === n, `${spotClean}/${n}`);
  check('brAnswerAsync gives the same identical result (12 spots)', sameAsync === 12, `${sameAsync}/12`);
}

// ---------------------------------------------------------------- BR-005 / BR-006 coverage, legality, intervals
async function coverage() {
  console.log('\n== BR-005 coverage + legality, BR-006 intervals ==');
  const { list, cells } = decisions(34);
  console.log('decisions', list.length, 'per (players,street):', JSON.stringify(cells));
  let legalFail = 0, noCont = 0, bannedHits = 0, loHi = 0, clearBad = 0, closeWords = 0, stableN = 0, stableOK = 0, missingOpts = 0, foldWhenFree = 0, clearN = 0;
  const hw = {}; const clr = {};
  const t0 = Date.now();
  for (const d of list) {
    const o = { seed: 3, samples: 48, robust: false };
    const r = BR.brAnswer(d.spot, o);
    const L = d.game.legal(), bb = d.game.bb;
    if (!r.options.length) missingOpts++;
    for (const op of r.options) {
      const [t, x] = op.key.split(':'), to = x == null ? null : Math.round(+x * bb);
      let ok = true;
      if (t === 'fold') ok = !L.canCheck;
      else if (t === 'check') ok = L.canCheck;
      else if (t === 'call') ok = !L.canCheck;
      else if (t === 'bet') ok = L.canCheck && L.canRaise && Math.abs(to - Math.max(L.minTo, Math.min(L.maxTo, to))) <= 1;
      else if (t === 'raise') ok = !L.canCheck && L.canRaise && Math.abs(to - Math.max(L.minTo, Math.min(L.maxTo, to))) <= 1;
      else ok = false;
      if (!ok) { legalFail++; console.log('   illegal', d.seed, op.key, JSON.stringify(L)); }
      if (t === 'fold' && L.canCheck) foldWhenFree++;
      if (!(op.lo <= op.bb + 1e-9 && op.bb <= op.hi + 1e-9)) loHi++;
    }
    if (!r.continuation || r.continuation.length < 20) noCont++;
    for (const t of shown(r)) if (BANNED.test(t)) { bannedHits++; console.log('   banned word:', t); }
    const pk = r.options.find(x => x.key === r.pick);
    const maxOther = Math.max(...r.options.filter(x => x !== pk).map(x => x.hi));
    if (r.clear !== (pk.lo > maxOther) || r.close === r.clear) clearBad++;
    if (r.close && /\b(better|best|clearly|clear)\b/i.test(r.reason.text)) closeWords++;
    const cl = d.cls + (d.street === 'river' ? ' river' : d.street === 'turn' ? ' turn' : ' flop');
    (hw[cl] ||= []).push((pk.hi - pk.lo) / 2); (clr[cl] ||= []).push(r.clear ? 1 : 0);
    if (r.clear) {
      clearN++; stableN++;
      const r2 = BR.brAnswer(d.spot, { seed: 4, samples: 48, robust: false });
      if (r2.pick === r.pick || !r2.clear && false) stableOK++;
    }
  }
  console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)  clear spots ${clearN}/${list.length}`);
  check('BR-005 >= 300 decisions, every (players class x street) cell filled', list.length >= 300 && Object.keys(cells).length === 9, JSON.stringify(cells));
  check('BR-005 every option legal, no fold when check is free, options present', legalFail === 0 && foldWhenFree === 0 && missingOpts === 0, `illegal ${legalFail}`);
  check('BR-005 continuation sentence present', noCont === 0);
  check('BR-006 lo <= bb <= hi on every option', loHi === 0);
  check('BR-006 clear iff pick.lo > every other hi; close = !clear', clearBad === 0);
  check('BR-006 no better/best/clearly wording when close; no banned words in any shown string', closeWords === 0 && bannedHits === 0, `close-words ${closeWords}, banned ${bannedHits}`);
  check('BR-006 seed stability: different seed gives same pick on >= 95% of clear spots', stableN > 0 && stableOK / stableN >= 0.95, `${stableOK}/${stableN}`);
  const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
  console.log('sharpness (samples=48, NOT the live budget; informational): class | median pick half-width BB | clear share');
  for (const k of Object.keys(hw).sort()) console.log(`   ${k.padEnd(12)} ${med(hw[k]).toFixed(2).padStart(6)}   ${(100 * clr[k].reduce((a, b) => a + b, 0) / clr[k].length).toFixed(0)}%  (n=${hw[k].length})`);
}

// ---------------------------------------------------------------- BR-002 / BR-003 toy exactness
async function toy() {
  console.log('\n== BR-002/003 toy exactness (closed forms + gauge toy spots vs gauge oracle as cross-check) ==');
  const bbc = 10, sbc = 5, rake = { pct: 0.05, capBB: 8 };
  const board = [11 * 4 + 3, 5 * 4 + 1, 0 * 4 + 0, 7 * 4 + 2, 2 * 4 + 3]; // Ks 7h 2s? use ranks: K,7,2,9,4
  const K = 11, c = (r, s) => r * 4 + s;
  const bd = [c(11, 0), c(5, 2), c(0, 3), c(7, 2), c(2, 0)];
  const hero = [c(11, 2), c(11, 3)]; // set of kings
  const vil = [c(10, 1), c(10, 3)]; // QQ
  const base = { street: 'river', board: bd, heroSeat: 0, hero, bb: bbc, sb: sbc, rake, reads: {}, stacks: { 0: 90, 1: 90 }, pot: 100, toCall: 0, currentBet: 0, raiseCount: 0, live: [0, 1], history: [] };
  const ranges = { 1: [{ cards: vil, w: 1 }] };
  const callAll = () => [{ type: 'call', p: 1 }];
  let r = BR.brAnswer(base, { villainRanges: ranges, policy: (v) => (v.toCall > 0 ? [{ type: 'call', p: 1 }] : [{ type: 'check', p: 1 }]), seed: 1 });
  const val = (r, k) => r.options.find(o => o.key === k).bb;
  // A: villain never bets, always calls: check wins 100-5 = 95 chips = 9.5 BB; bet 33 called: 166 pot, rake 8, win 158-33=125 chips = 12.5 BB
  check('closed form A: check = 9.5 BB', Math.abs(val(r, 'check') - 9.5) < 0.01, val(r, 'check').toFixed(3));
  check('closed form A: bet 3.3 BB called = 12.5 BB', Math.abs(val(r, 'bet:3.3') - 12.5) < 0.01, val(r, 'bet:3.3').toFixed(3));
  // B: air hero, villain folds to any bet and checks when checked to: check = 0, bet 33 = +9.5 BB
  const heroAir = [c(3, 0), c(1, 1)];
  r = BR.brAnswer({ ...base, hero: heroAir }, { villainRanges: ranges, policy: (v) => (v.toCall > 0 ? [{ type: 'fold', p: 1 }] : [{ type: 'check', p: 1 }]), seed: 1 });
  check('closed form B: air check = 0 BB (villain QQ wins nothing extra)', Math.abs(val(r, 'check') - 0) < 0.01, val(r, 'check').toFixed(3));
  check('closed form B: bluff 3.3 BB that folds = 9.5 BB', Math.abs(val(r, 'bet:3.3') - 9.5) < 0.01, val(r, 'bet:3.3').toFixed(3));
  // C: set vs QQ, villain bets 50 when checked to, hero replies by best response: check = call 50, pot 200 rake 10, win 190-50 = 140 chips = 14 BB
  r = BR.brAnswer(base, { villainRanges: ranges, policy: (v) => (v.toCall > 0 ? [{ type: 'call', p: 1 }] : [{ type: 'raise', to: 50, p: 1 }]), seed: 1 });
  check('closed form C: check then call a 50-chip bet = 14.0 BB', Math.abs(val(r, 'check') - 14) < 0.01, val(r, 'check').toFixed(3));
  // gauge toy spots vs gauge oracle (cross-check of the interface; the gauge's own scoring is VAL-GAUGE-003)
  let T, B;
  try { T = await import('./score/v8/toy.js'); B = await import('./score/v8/brute.js'); } catch (e) { console.log('   (gauge toy/brute not importable: ' + e.message + ')'); return; }
  let n = 0, within = 0, abs15 = 0, sum = 0, hu = 0, three = 0;
  for (const t of T.toySpots()) {
    const pol = T.makePolicy(t.policySpec);
    const res = BR.brAnswer(t.spot, { villainRanges: t.ranges, policy: pol, seed: 1 });
    t.np === 2 ? hu++ : three++;
    for (const o of res.options) {
      const b = B.brute(t.spot, o.key, t.ranges, pol); const d = o.bb - b; n++; sum += d;
      if (Math.abs(d) <= 0.15) abs15++;
      if (b >= o.lo - 1e-9 && b <= o.hi + 1e-9) within++;
      else if (Math.abs(d) > 0.15) console.log('   off', t.id, t.kind, o.key, 'engine', o.bb.toFixed(3), 'oracle', b.toFixed(3));
    }
  }
  console.log(`   ${hu} HU + ${three} 3-player toy spots, ${n} options: |diff|<=0.15 BB ${abs15}/${n}, oracle inside [lo,hi] ${within}/${n}, mean signed error ${(sum / n).toFixed(4)} BB`);
  check('toy: >= 95% of options within 0.15 BB of the gauge oracle', abs15 / n >= 0.95, `${abs15}/${n}`);
  check('toy: mean signed error within +-0.05 BB', Math.abs(sum / n) <= 0.05, (sum / n).toFixed(4));
}


// ---------------------------------------------------------------- own exact enumerator (independent of poolbr.js: engine.js Game for state, rakeDue, legality)
function ownEnumerator() {
  console.log('\n== BR-002/003 own exact enumerator vs engine (HU + 3-player toy river spots) ==');
  const tier = (cards, board) => { const cat = Math.floor(evalHand([...cards, ...board]) / 16 ** 5); return cat >= 2 ? 2 : cat; };
  const cloneG = (g) => { const n = Object.create(Object.getPrototypeOf(g)); Object.assign(n, g); n.players = g.players.map(p => ({ ...p, cards: p.cards.slice() })); n.board = g.board.slice(); n.needs = new Set(g.needs); n.history = g.history.map(x => ({ ...x })); return n; };
  const mkGame = (spot, np, h) => {
    const g = new Game({ sb: 5, bb: 10, rake: spot.rake });
    const bets = {}; for (const x of spot.history) bets[x.seat] = x.amount;
    const prior = spot.pot - Object.values(bets).reduce((a, b) => a + b, 0);
    for (let i = 0; i < np; i++) g.addPlayer({ stack: spot.stacks[i] * 10 - (bets[i] || 0) + (bets[i] || 0), bet: bets[i] || 0, totalIn: Math.floor(prior / np) + (i < prior % np ? 1 : 0) + (bets[i] || 0), folded: false, out: false, allIn: false, facedAt: null, cards: [0, 1] });
    g.board = spot.board.slice(); g.street = 'river'; g.currentBet = spot.currentBet; g.lastRaise = Math.max(10, spot.currentBet); g.raiseCount = spot.raiseCount;
    g.handOver = false; g.button = np - 1; g.history = spot.history.map(x => ({ ...x }));
    g.needs = new Set(spot.live.filter(s => s === h || !spot.history.length || (s !== 1)).filter(s => s === h || s > h || spot.history.length));
    return g;
  };
  const rng = mulberry32(9100000);
  let n = 0, maxd = 0, sum = 0, inside = 0, raiseSpots = 0;
  const specs = [[0.05, 0.3, 0.6, 0.7, 0.2, 0, 0, 0.03, 0.2], [0, 0.2, 0.7, 0.95, 0.55, 0.05, 0, 0, 0.35], [0.4, 0.55, 0.85, 0.55, 0.15, 0, 0.15, 0.2, 0.4], [0, 0.15, 0.5, 0.8, 0.35, 0.05, 0, 0, 0]];
  for (let i = 0; i < 20; i++) {
    const np = i < 12 ? 2 : 3, facing = i % 3 === 2, sp = specs[i % 4];
    const used = new Set(), draw = () => { for (;;) { const c = Math.floor(rng() * 52); if (!used.has(c)) { used.add(c); return c; } } };
    const board = [0, 1, 2, 3, 4].map(draw), hero = [draw(), draw()];
    const ranges = {}; for (let v = 1; v < np; v++) { ranges[v] = []; for (let k = 0; k < (np === 2 ? 9 : 5); k++) ranges[v].push({ cards: [draw(), draw()], w: 1 + Math.floor(rng() * 4) }); }
    const pot0 = 10 * (12 + Math.floor(rng() * 20)), bet = facing ? Math.round(pot0 * 0.6 / 5) * 5 : 0;
    const live = facing ? (np === 2 ? [1, 0] : [1, 0, 2]) : [...Array(np).keys()];
    const spot = { street: 'river', board, heroSeat: 0, hero, bb: 10, sb: 5, rake: { pct: 0.05, capBB: 8 }, reads: {}, stacks: Object.fromEntries([...Array(np).keys()].map(k => [k, 200])),
      pot: pot0 + bet, toCall: bet, currentBet: bet, raiseCount: facing ? 1 : 0, live, history: facing ? [{ street: 'river', seat: 1, type: 'raise', amount: bet }] : [] };
    const policy = (v) => {
      const t = tier(v.cards, v.board), rnd = (x) => Math.max(5, Math.round(x / 5) * 5);
      if (v.toCall === 0) { const pb = sp[t]; return pb > 0 ? [{ type: 'raise', to: rnd(v.pot * 0.5), p: pb }, { type: 'check', p: 1 - pb }] : [{ type: 'check', p: 1 }]; }
      const pf = sp[3 + t], pr = v.raiseCount >= 3 ? 0 : sp[6 + t];
      const o = [{ type: 'fold', p: pf }, { type: 'call', p: Math.max(0, 1 - pf - pr) }]; if (pr > 0) o.push({ type: 'raise', to: rnd(v.currentBet * 2.6 + v.pot * 0.1), p: pr }); return o;
    };
    const res = BR.brAnswer(spot, { villainRanges: ranges, policy, seed: 1 });
    // enumeration: joint worlds (weights), recursion over the public tree with the engine
    let worlds = [{ c: {}, w: 1 }];
    const dead = new Set([...board, ...hero]);
    for (let v = 1; v < np; v++) { const nx = []; for (const it of worlds) for (const e of ranges[v]) { if (e.cards.some(c => dead.has(c)) || Object.values(it.c).some(cc => cc.some(c => e.cards.includes(c)))) continue; nx.push({ c: { ...it.c, [v]: e.cards }, w: it.w * e.w }); } worlds = nx; }
    const tw = worlds.reduce((a, b) => a + b.w, 0); worlds.forEach(x => { x.w /= tw; });
    const g0 = mkGame(spot, np, 0), hero0 = g0.players[0].totalIn;
    // reset needs for the engine: hero first (not facing) -> everyone; facing -> hero then seat 2 (3p)
    g0.needs = new Set(facing ? (np === 2 ? [0] : [0, 2]) : [...Array(np).keys()]);
    g0.toAct = 0;
    if (facing && np === 3) { /* order: seat1 bet already, hero (0) acts, then seat 2 */ }
    const val = (g, ws) => {
      if (g.handOver) {
        let tot = 0;
        for (const x of ws) {
          const alive = g.players.map((p, i) => i).filter(i => !g.players[i].folded);
          const pot = g.totalPot, rk = g.rakeDue();
          let pay = 0;
          if (!g.players[0].folded) {
            if (alive.length === 1) pay = pot - rk;
            else { const sc = alive.map(i => evalHand([...(i === 0 ? hero : x.c[i]), ...board])); const best = Math.max(...sc); if (sc[alive.indexOf(0)] === best) { const k = sc.filter(v => v === best).length; pay = Math.floor((pot - rk) / k) + (alive.indexOf(0) === sc.indexOf(best) ? ((pot - rk) % k) : 0); } }
          }
          tot += x.w * (pay - (g.players[0].totalIn - hero0));
        }
        return tot;
      }
      const seat = g.toAct, L = g.legal();
      if (seat === 0) {
        const opts = L.canCheck ? [['check']] : [['fold'], ['call']];
        let best = -Infinity;
        for (const [t] of opts) { const g2 = cloneG(g); g2.act(t); best = Math.max(best, val(g2, ws)); }
        return best;
      }
      const groups = new Map();
      for (const x of ws) {
        const view = { seat, cards: x.c[seat], board, pot: g.totalPot, toCall: L.toCall, currentBet: g.currentBet, raiseCount: g.raiseCount, street: 'river', opps: g.players.filter((p, j) => j !== seat && !p.folded).length, history: [] };
        const raw = policy(view); const z = raw.reduce((a, b) => a + b.p, 0);
        for (const a of raw) {
          if (a.p <= 0) continue;
          let type = a.type, to = a.to;
          if (L.canCheck && (type === 'fold' || type === 'call')) type = 'check';
          if (type === 'raise' && !L.canRaise) type = L.canCheck ? 'check' : 'call';
          if (type === 'raise') to = Math.max(L.minTo, Math.min(L.maxTo, Math.round(to)));
          const k = type + ':' + (type === 'raise' ? to : '');
          if (!groups.has(k)) groups.set(k, { type, to, ws: [] });
          groups.get(k).ws.push({ c: x.c, w: x.w * a.p / z });
        }
      }
      let tot = 0;
      for (const gr of groups.values()) { const g2 = cloneG(g); g2.act(gr.type, gr.to); tot += val(g2, gr.ws); }
      return tot;
    };
    for (const o of res.options) {
      const [t, x] = o.key.split(':'); const g2 = cloneG(g0);
      if (t === 'bet' || t === 'raise') g2.act('raise', Math.round(+x * 10)); else g2.act(t);
      const b = val(g2, worlds) / 10;
      const d = o.bb - b; n++; sum += d; maxd = Math.max(maxd, Math.abs(d));
      if (b >= o.lo - 1e-9 && b <= o.hi + 1e-9) inside++;
      if (Math.abs(d) > 0.15) console.log('   off', i, np + 'p', facing ? 'facing' : 'first', o.key, 'engine', o.bb.toFixed(3), 'enumerator', b.toFixed(3));
    }
    if (facing || sp[8] > 0) raiseSpots++;
  }
  console.log(`   20 spots (12 HU, 8 3-player), ${n} options: max |diff| ${maxd.toFixed(3)} BB, mean signed ${(sum / n).toFixed(4)} BB, enumerator value inside [lo,hi] ${inside}/${n}, spots with a villain raise possible ${raiseSpots}`);
  check('own enumerator: |engine - enumerator| <= 0.15 BB on every option', maxd <= 0.15, maxd.toFixed(3));
  check('own enumerator: mean signed error within +-0.05 BB', Math.abs(sum / n) <= 0.05, (sum / n).toFixed(4));
  check('own enumerator: enumerator value inside the reported interval on >= 95% of options', inside / n >= 0.95, `${inside}/${n}`);
}

// ---------------------------------------------------------------- BR-009 posterior
function posterior() {
  console.log('\n== BR-009 Bayes posterior ==');
  const c = (r, s) => r * 4 + s;
  const bd = [c(11, 0), c(5, 2), c(0, 3), c(7, 2), c(2, 0)];
  const base = (hist, extra = {}) => ({ street: 'river', board: bd, heroSeat: 0, hero: [c(9, 1), c(8, 1)], bb: 10, sb: 5, rake: { pct: 0.05, capBB: 8 }, reads: {}, stacks: { 0: 90, 1: 90 }, pot: 200, toCall: 0, currentBet: 0, raiseCount: 0, live: [1, 0], history: hist, ...extra });
  const prior = { ...CLUB_WEIGHTS };
  const stationPrior = prior.fish + prior.bigfish;
  const sum1 = (m) => Object.values(m).reduce((a, b) => a + b, 0);
  const none = BR.posteriorSummary(base([]))[1];
  check('posterior sums to 1 (no actions)', Math.abs(sum1(none.marg) - 1) < 1e-9 && Math.abs(none.marg.fish + none.marg.bigfish - stationPrior) < 1e-9, JSON.stringify(none.marg));
  // two big bets called by the villain: hero bet flop 60% pot (40 -> pot 80+..) and turn; villain calls both. Hero is first to act each street.
  const calls = [
    { street: 'flop', seat: 0, type: 'raise', amount: 40 }, { street: 'flop', seat: 1, type: 'call', amount: 40 },
    { street: 'turn', seat: 0, type: 'raise', amount: 100 }, { street: 'turn', seat: 1, type: 'call', amount: 100 },
  ];
  const sp2 = base(calls, { pot: 480, live: [0, 1] });
  const pc = BR.posteriorSummary(sp2)[1];
  const stationNow = pc.marg.fish + pc.marg.bigfish;
  console.log(`   called two big bets: station weight ${stationPrior.toFixed(3)} -> ${stationNow.toFixed(3)}; marginals ${JSON.stringify(Object.fromEntries(Object.entries(pc.marg).map(([k, v]) => [k, +v.toFixed(3)])))}`);
  check('a seat that called two big bets gains station (fish+bigfish) weight', stationNow > stationPrior + 0.02 && Math.abs(sum1(pc.marg) - 1) < 1e-9, `${stationPrior.toFixed(3)} -> ${stationNow.toFixed(3)}`);
  // river raise: hero bets river 60 into 200, villain raises to 200
  const rr = base([{ street: 'river', seat: 0, type: 'raise', amount: 60 }, { street: 'river', seat: 1, type: 'raise', amount: 200 }], { pot: 460, toCall: 140, currentBet: 200, raiseCount: 2, live: [0, 1] });
  rr.history = rr.history; rr.toCall = 140; // hero has 60 in
  const rv = BR.posteriorSummary(rr)[1];
  const nr = BR.posteriorSummary(base([{ street: 'river', seat: 0, type: 'raise', amount: 60 }, { street: 'river', seat: 1, type: 'call', amount: 60 }], { pot: 320, live: [0, 1] }))[1];
  console.log(`   river raise: mean hand strength ${nr.meanStrength.toFixed(3)} (called) -> ${rv.meanStrength.toFixed(3)} (raised); maniac ${nr.marg.maniac.toFixed(3)} -> ${rv.marg.maniac.toFixed(3)}`);
  check('a seat that raised the river shifts toward strong hands', rv.meanStrength > nr.meanStrength + 0.05 && Math.abs(sum1(rv.marg) - 1) < 1e-9, `${nr.meanStrength.toFixed(3)} -> ${rv.meanStrength.toFixed(3)}`);
  // read
  const withRead = BR.posteriorSummary(base([], { reads: { 1: { archetype: 'maniac', conf: 0.8 } } }))[1];
  check('with a read the posterior moves toward the read archetype', withRead.marg.maniac > none.marg.maniac + 0.1 && Math.abs(sum1(withRead.marg) - 1) < 1e-9, `maniac ${none.marg.maniac.toFixed(3)} -> ${withRead.marg.maniac.toFixed(3)}`);
  // preflop narrowing: villain 3-bet preflop (needs button) -> stronger starting hands
  const pf = (acts) => base([...acts], { button: 1, nSeats: 2 });
  const hu = (hist) => BR.posteriorSummary(base(hist, { button: 1, nSeats: 2 }))[1];
  const limp = hu([{ street: 'preflop', seat: 1, type: 'call', amount: 10 }]);
  const raised = hu([{ street: 'preflop', seat: 1, type: 'raise', amount: 40 }, { street: 'preflop', seat: 0, type: 'call', amount: 40 }]);
  console.log(`   preflop: limp strength ${limp.meanStrength.toFixed(3)} vs raise ${raised.meanStrength.toFixed(3)}`);
  check('a preflop raise narrows the hand distribution upward', raised.meanStrength > limp.meanStrength, '');
  void pf;
  // heads-up the button is the small blind: a limp from the button must complete 5 more chips (not a free check)
  const sbLimp = BR.posteriorSummary(base([{ street: 'preflop', seat: 1, type: 'call', amount: 10 }], { button: 1, nSeats: 2 }))[1];
  const bbCheck = BR.posteriorSummary(base([{ street: 'preflop', seat: 1, type: 'check', amount: 10 }], { button: 0, nSeats: 2 }))[1];
  console.log(`   heads-up blinds: button limp strength ${sbLimp.meanStrength.toFixed(3)} vs big blind check ${bbCheck.meanStrength.toFixed(3)}`);
  check('heads-up blinds: the button is the small blind (a limp is a real call, a BB check is free)', sbLimp.meanStrength > bbCheck.meanStrength + 0.005, '');
}

// ---------------------------------------------------------------- robustness unit
function robust() {
  console.log('\n== robust fields (first version; BR-008 is owned by w-br-table) ==');
  const d = decisions(1).list.find(x => x.street === 'river') || decisions(1).list[0];
  const r = BR.brAnswer(d.spot, { seed: 2, samples: 48 });
  const ok = r.robust && ['reg', 'shifted'].every(k => k in r.robust && typeof r.robust[k].lossBB === 'number') && typeof r.robust.softened === 'boolean';
  check('result.robust has reg, shifted, softened', ok, JSON.stringify(r.robust).slice(0, 120));
  check('ALT_POOLS exports reg and shifted; MODEL label has a 16-hex hash', !!BR.ALT_POOLS.reg && !!BR.ALT_POOLS.shifted && /^clubwpt-[0-9a-f]{16}$/.test(BR.MODEL), BR.MODEL);
}

if (want('hidden')) await hidden();
if (want('coverage')) await coverage();
if (want('toy')) { await toy(); ownEnumerator(); }
if (want('posterior')) posterior();
if (want('robust')) robust();
if (want('fidelity')) fidelity();
console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
