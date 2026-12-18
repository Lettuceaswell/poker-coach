#!/usr/bin/env node
// Prices the six ClubWPT exploit lessons in BB against the pool model (CLUBWPT §D5).
// Method: seeded PAIRED simulation with the real engine and the real pool bots (js/bots.js, CLUB_PERSONAS, rake on).
// For each lesson, the hero (a 'reg' bot) plays the same seeded hands twice: once following the lesson's rule, once making
// the common mistake. Same deck, same seat personas, same bot random stream, so hands where no lesson spot arises are
// identical and cancel. Result = mean (rule - mistake) hero BB over hands where the spot arose, x100 (BB per 100 spots),
// with a 95% CI (1.96 * sd / sqrt(n) of the paired differences) and n.
// Usage: taskset -c 2-7,14-15 node tools/club-lessons.js [--hands 60000] [--out data/club-lessons.json]
// Deterministic: seeds are recorded; rerun with the same --hands reproduces the file (modulo no timing fields).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Game } from '../js/engine.js';
import { decide, makeBot, CLUB_PERSONAS, CLUB_WEIGHTS } from '../js/bots.js';
import { MODEL } from '../js/model.js';
import { chen, equity } from '../js/cards.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SEATS = 8, RAKE = { pct: 0.05, capBB: 6 };
const PASSIVE = new Set(['casual', 'fish', 'bigfish', 'nit']), STATION = new Set(['fish', 'bigfish']);

export const LESSONS = [
  { id: 'iso-raise', name: 'Raise bigger against limpers', rule: 'Raise to 3 BB plus 1 BB per limper (4 BB plus 1 per limper from the blinds)', mistake: 'Raise a flat 2.5 BB no matter how many limped' },
  { id: 'value-3bet', name: 'Re-raise strong hands against fish', rule: '3-bet TT+ and AK against a loose opener (3x in position, 4x out of position)', mistake: 'Just call with them' },
  { id: 'multiway-cbet', name: 'Check more flops when several players are in', rule: 'With 2+ opponents, c-bet half pot only with a strong hand and check the rest', mistake: 'C-bet half pot every time' },
  { id: 'thin-value', name: 'Bet thin for value on the river', rule: 'Heads-up on the river with a decent made hand (55-72% against a random hand), bet 40% pot', mistake: 'Check it back' },
  { id: 'fold-river', name: 'Fold medium hands to passive big river bets', rule: 'Fold a medium hand to a big river bet or raise from a passive player', mistake: 'Call with it' },
  { id: 'fewer-bluffs', name: 'Do not bluff stations', rule: 'Heads-up on the river against a calling station with nothing, check and give up', mistake: 'Bluff 60% pot' },
];

function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const KEYS = Object.keys(CLUB_PERSONAS);
function draw(rng) { let r = rng(); for (const k of KEYS) { r -= CLUB_WEIGHTS[k]; if (r < 0) return k; } return KEYS[KEYS.length - 1]; }

// One hero decision. Returns {d, fired}. st: per-hand scratch {raisedPre}
function hero(g, seat, rng, id, rule, st) {
  const p = g.players[seat], L = g.legal(), bb = g.bb, n = g.players.length;
  const base = () => decide(g, seat, rng);
  const raiseTo = (x) => ({ type: 'raise', to: Math.max(L.minTo, Math.min(L.maxTo, Math.round(x / g.sb) * g.sb)) });
  const opps = g.players.filter((q, i) => i !== seat && g.inHand(q)).length;
  const fromBtn = (seat - g.button + n) % n;
  const eq = () => equity(p.cards, g.board, Math.max(1, opps), 160, rng);
  const aggressors = () => g.players.filter((q, i) => i !== seat && g.inHand(q) && q.bet === g.currentBet && q.bet > 0);
  if (g.street === 'preflop') {
    const unopened = g.currentBet <= bb;
    if (id === 'iso-raise' && unopened && L.canRaise) {
      const limpers = g.players.filter(q => !q.folded && q.bet === bb).length - 1;
      if (limpers >= 1 && chen(p.cards) >= 7) {
        const blind = fromBtn === 1 || fromBtn === 2;
        const to = rule ? (blind ? 4 : 3) + limpers : 2.5;
        return { d: raiseTo(to * bb), fired: true };
      }
    }
    if (id === 'value-3bet' && !unopened && g.raiseCount === 1 && L.toCall > 0 && L.canRaise && chen(p.cards) >= 10) {
      const ag = aggressors()[0];
      if (ag && PASSIVE.has(ag.persona)) {
        if (!rule) return { d: { type: 'call' }, fired: true };
        const ip = fromBtn === 0 || fromBtn === n - 1;
        return { d: raiseTo(g.currentBet * (ip ? 3 : 4)), fired: true };
      }
    }
    return { d: null, fired: false };
  }
  if (id === 'multiway-cbet' && g.street === 'flop' && L.canCheck && L.canRaise && opps >= 2 && st.raisedPre) {
    const e = eq(), b = 1 / (opps + 1);
    const strong = e > b + 0.3 * (1 - b);
    return { d: (!rule || strong) ? raiseTo(g.totalPot * 0.5) : { type: 'check' }, fired: true };
  }
  if (g.street === 'river') {
    if (id === 'thin-value' && L.canCheck && L.canRaise && opps === 1) {
      const e = eq();
      if (e >= 0.55 && e <= 0.72) return { d: rule ? raiseTo(g.totalPot * 0.4) : { type: 'check' }, fired: true };
    }
    if (id === 'fold-river' && !L.canCheck && L.toCall >= 0.5 * (g.totalPot - L.toCall)) {
      const ag = aggressors();
      if (ag.length && ag.every(q => PASSIVE.has(q.persona))) {
        const e = eq();
        if (e >= 0.25 && e <= 0.6) return { d: { type: rule ? 'fold' : 'call' }, fired: true };
      }
    }
    if (id === 'fewer-bluffs' && L.canCheck && L.canRaise && opps === 1) {
      const o = g.players.find((q, i) => i !== seat && g.inHand(q));
      if (STATION.has(o.persona) && eq() < 0.3) return { d: rule ? { type: 'check' } : raiseTo(g.totalPot * 0.6), fired: true };
    }
  }
  return { d: null, fired: false };
}

function playHand(id, rule, seed, g) {
  g.rng = mulberry32(seed);
  const rngP = mulberry32(seed ^ 0x9e3779b9), rngB = mulberry32(seed + 7);
  g.players.forEach((p, i) => { p.persona = i === 0 ? 'reg' : draw(rngP); p.pool = 'clubwpt'; p.stack = 10 * g.bb * 10; });
  g.startHand();
  const st = { raisedPre: false };
  let fired = false;
  while (!g.handOver) {
    const s = g.toAct;
    let d;
    if (s === 0) {
      const r = hero(g, 0, rngB, id, rule, st);
      d = r.d || decide(g, 0, rngB);
      if (r.fired) fired = true;
      if (g.street === 'preflop' && d.type === 'raise') st.raisedPre = true;
    } else d = decide(g, s, rngB);
    g.act(d.type, d.to);
  }
  return { fired, net: (g.players[0].stack - 100 * g.bb) / g.bb };
}

function runLesson(idx, hands) {
  const id = LESSONS[idx].id, seed0 = 8000000 + idx * 1000000;
  const mk = () => { const g = new Game({ sb: 5, bb: 10, rng: Math.random, rake: RAKE }); for (let i = 0; i < SEATS; i++) g.addPlayer({ ...makeBot(new Set(), mulberry32(i + 1), { pool: 'clubwpt' }), stack: 1000 }); return g; };
  const gr = mk(), gm = mk();
  let n = 0, sum = 0, sq = 0, sumR = 0, sumM = 0;
  for (let h = 0; h < hands; h++) {
    const a = playHand(id, true, seed0 + h, gr), b = playHand(id, false, seed0 + h, gm);
    if (a.fired || b.fired) { const d = a.net - b.net; n++; sum += d; sq += d * d; sumR += a.net; sumM += b.net; }
  }
  const mean = n ? sum / n : 0, sd = n > 1 ? Math.sqrt(Math.max(0, (sq - n * mean * mean) / (n - 1))) : 0;
  return { id, n, hands, bbPer100: +(mean * 100).toFixed(1), ci95: +(1.96 * sd / Math.sqrt(Math.max(1, n)) * 100).toFixed(1),
    ruleBbPer100: +(n ? sumR / n * 100 : 0).toFixed(1), mistakeBbPer100: +(n ? sumM / n * 100 : 0).toFixed(1), seeds: { start: seed0, count: hands } };
}

if (!isMainThread) {
  parentPort.postMessage(runLesson(workerData.idx, workerData.hands));
} else {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const hands = +arg('--hands', 60000), out = path.resolve(ROOT, arg('--out', 'data/club-lessons.json'));
  const only = arg('--only', null);
  const t0 = Date.now();
  const results = await Promise.all(LESSONS.map((l, idx) => (only && only !== l.id) ? null : new Promise((res, rej) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { idx, hands } });
    w.on('message', res); w.on('error', rej);
  })));
  const rows = results.filter(Boolean).map((r, i) => ({ ...LESSONS.find(l => l.id === r.id), ...r }));
  rows.sort((a, b) => b.bbPer100 - a.bbPer100);
  rows.forEach((r, i) => { r.rank = i + 1; });
  const doc = { v: 1, method: 'Seeded paired simulation. Engine: js/engine.js, 8 seats, 100 BB, 5% rake capped at ' + RAKE.capBB + ' BB. Opponents: real pool bots (js/bots.js CLUB_PERSONAS drawn by CLUB_WEIGHTS, fresh table every hand). Hero: a reg bot that follows the lesson rule or makes the common mistake in the lesson spot, same seeded deck and bot random stream. bbPer100 = mean (rule - mistake) hero BB over hands where the spot arose, x100; ci95 = 1.96*sd/sqrt(n) on the paired differences; n = spots.',
    model: MODEL, modelNote: 'vs this table (pool model, tools/score/v7/POOL.md); the pool bots are assumptions, not measurements of his table', handsPerLesson: hands, lessons: rows };
  fs.writeFileSync(out, JSON.stringify(doc, null, 1) + '\n');
  for (const r of rows) console.log(`${r.rank}. ${r.id.padEnd(14)} ${String(r.bbPer100).padStart(7)} BB/100 ±${r.ci95} (n=${r.n}) rule ${r.ruleBbPer100} mistake ${r.mistakeBbPer100}`);
  console.log(`wrote ${out} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
