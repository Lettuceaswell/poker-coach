#!/usr/bin/env node
// Prices the six ClubWPT POSTFLOP rungs (+ re-prices the preflop "iso-raise" lesson) in BB against the TUNED pool.
// Method: seeded PAIRED simulation (as tools/club-lessons.js): the same seeded hand (deck, seat personas, bot rng) is played
// twice at the 8-seat table, hero = a 'reg' bot; arm A follows the lesson rule in the lesson spot, arm B makes the common mistake.
// Hands where the spot never arises are identical and cancel. bbPer100Spots = mean(rule - mistake) hero BB over hands where the
// spot arose in either arm, x100; ci95 = 1.96*sd/sqrt(n) of the paired differences; n = spots.
// Stop rule (per lesson, chunks of 10k hands): stop at >= --min hands when CI half-width < 30% of |estimate|, else continue to --hands.
// Usage: taskset -c 2-7,14-15 node tools/club-post-lessons.js [--hands 300000] [--min 150000] [--only id] [--workers 8] [--out data/club-post-lessons.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Game } from '../js/engine.js';
import { decide, makeBot, CLUB_PERSONAS, CLUB_WEIGHTS, CLUB_MODEL_VERSION } from '../js/bots.js';
import { MODEL } from '../js/model.js';
import { chen, equity, evalHand, category, rankOf } from '../js/cards.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv0 = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
export const SEATS = 8, RAKE = { pct: 0.05, capBB: 6 }, SEED0 = 9200000 + (isMainThread ? +argv0('--seed-offset', 0) : workerData.off), CHUNK = 10000; // --seed-offset: independent replication block
const PASSIVE = new Set(['casual', 'fish', 'bigfish', 'nit']), STATION = new Set(['fish', 'bigfish']);

export const RUNGS = [
  { id: 'club-post-fold-river', name: 'Fold medium hands to passive big river bets', rule: 'Fold a medium hand (25-60% against a random hand) to a big river bet or raise from a passive player', mistake: 'Call with it' },
  { id: 'club-post-no-bluff-station', name: 'Do not bluff stations', rule: 'Heads-up on the river against a calling station who called your earlier bets, with nothing, check and give up', mistake: 'Bluff 60% pot' },
  { id: 'club-post-thin-value', name: 'Bet thin for value on the river', rule: 'Heads-up on the river with a good made hand (70-88% against a random hand), bet 40% pot', mistake: 'Check it back' },
  { id: 'club-post-mw-cbet', name: 'Check more flops when several players are in', rule: 'With 2+ opponents, c-bet half pot only with a strong hand and check the rest', mistake: 'C-bet half pot every time' },
  { id: 'club-post-call-maniac', name: 'Call down against maniacs', rule: 'Heads-up on the turn or river against a maniac who bets or raises, call with a good medium hand (45-70% against a random hand)', mistake: 'Fold it' },
  { id: 'club-post-pot-control', name: 'Weak one pair, several players: call or fold, do not raise', rule: 'With one pair (40-62% against a random hand) facing a bet in a multiway flop or turn pot, call (do not raise)', mistake: 'Raise to 3x the bet' },
];
export const ISO = { id: 'iso-raise', name: 'Raise bigger against limpers', rule: 'Raise to 3 BB plus 1 BB per limper (4 BB plus 1 per limper from the blinds)', mistake: 'Raise a flat 2.5 BB no matter how many limped' };
export const ALL = [...RUNGS, ISO];

export function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const KEYS = Object.keys(CLUB_PERSONAS);
export function draw(rng) { let r = rng(); for (const k of KEYS) { r -= CLUB_WEIGHTS[k]; if (r < 0) return k; } return KEYS[KEYS.length - 1]; }

function onePair(p, board) {
  if (board.length < 3) return false;
  const all = [...p.cards, ...board];
  if (category(evalHand(all)) !== 1) return false;
  const hr = p.cards.map(rankOf), br = board.map(rankOf);
  return hr[0] === hr[1] || hr.some(r => br.includes(r));
}

// One hero decision in a lesson spot: {d, fired} (d null = let the default bot decide)
export function hero(g, seat, rng, id, rule, st) {
  const p = g.players[seat], L = g.legal(), bb = g.bb, n = g.players.length;
  const raiseTo = (x) => ({ type: 'raise', to: Math.max(L.minTo, Math.min(L.maxTo, Math.round(x / g.sb) * g.sb)) });
  const opps = g.players.filter((q, i) => i !== seat && g.inHand(q)).length;
  const fromBtn = (seat - g.button + n) % n;
  const eq = () => equity(p.cards, g.board, Math.max(1, opps), 160, rng);
  const aggressors = () => g.players.filter((q, i) => i !== seat && g.inHand(q) && q.bet === g.currentBet && q.bet > 0);
  if (g.street === 'preflop') {
    if (id === 'iso-raise' && g.currentBet <= bb && L.canRaise) {
      const limpers = g.players.filter(q => !q.folded && q.bet === bb).length - 1;
      if (limpers >= 1 && chen(p.cards) >= 7) {
        const blind = fromBtn === 1 || fromBtn === 2;
        return { d: raiseTo((rule ? (blind ? 4 : 3) + limpers : 2.5) * bb), fired: true };
      }
    }
    return { d: null, fired: false };
  }
  if (id === 'club-post-mw-cbet' && g.street === 'flop' && L.canCheck && L.canRaise && opps >= 2 && st.raisedPre) {
    const e = eq(), b = 1 / (opps + 1);
    return { d: (!rule || e > b + 0.3 * (1 - b)) ? raiseTo(g.totalPot * 0.5) : { type: 'check' }, fired: true };
  }
  if (id === 'club-post-pot-control' && (g.street === 'flop' || g.street === 'turn') && !L.canCheck && L.canRaise && opps >= 2 && onePair(p, g.board)) {
    const e = eq(); // one pair that is not top-pair-good-kicker: 40-62% against random hands, facing a bet with 2+ opponents in
    if (e >= 0.40 && e <= 0.62) return { d: rule ? { type: 'call' } : raiseTo(g.currentBet * 3), fired: true };
  }
  if (g.street === 'river') {
    if (id === 'club-post-thin-value' && L.canCheck && L.canRaise && opps === 1) {
      const e = eq();
      if (e >= 0.70 && e <= 0.88) return { d: rule ? raiseTo(g.totalPot * 0.4) : { type: 'check' }, fired: true };
    }
    if (id === 'club-post-fold-river' && !L.canCheck && L.toCall >= 0.5 * (g.totalPot - L.toCall)) {
      const ag = aggressors();
      if (ag.length && ag.every(q => PASSIVE.has(q.persona))) {
        const e = eq();
        if (e >= 0.25 && e <= 0.6) return { d: { type: rule ? 'fold' : 'call' }, fired: true };
      }
    }
    if (id === 'club-post-no-bluff-station' && L.canCheck && L.canRaise && opps === 1) {
      const o = g.players.find((q, i) => i !== seat && g.inHand(q));
      if (STATION.has(o.persona) && g.history.some(h => h.seat === 0 && h.street !== 'river' && h.street !== 'preflop' && h.type === 'raise') && eq() < 0.3) return { d: rule ? { type: 'check' } : raiseTo(g.totalPot * 0.6), fired: true };
    }
  }
  if (id === 'club-post-call-maniac' && (g.street === 'turn' || g.street === 'river') && !L.canCheck && opps === 1 && L.toCall > 0) {
    const o = g.players.find((q, i) => i !== seat && g.inHand(q));
    if (o.persona === 'maniac' && o.bet === g.currentBet) {
      const e = eq();
      if (e >= 0.45 && e <= 0.70) return { d: { type: rule ? 'call' : 'fold' }, fired: true };
    }
  }
  return { d: null, fired: false };
}

function playHand(id, rule, seed, g) {
  g.rng = mulberry32(seed);
  const rngP = mulberry32(seed ^ 0x9e3779b9), rngB = mulberry32(seed + 7);
  g.players.forEach((p, i) => { p.persona = i === 0 ? 'reg' : draw(rngP); p.pool = 'clubwpt'; p.stack = 1000; });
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

// worker: plays hands [from, from+count) of one lesson, returns sums
function runSlice(id, from, count) {
  const mk = () => { const g = new Game({ sb: 5, bb: 10, rng: Math.random, rake: RAKE }); for (let i = 0; i < SEATS; i++) g.addPlayer({ ...makeBot(new Set(), mulberry32(i + 1), { pool: 'clubwpt' }), stack: 1000 }); return g; };
  const gr = mk(), gm = mk();
  let n = 0, sum = 0, sq = 0, sumR = 0, sumM = 0;
  for (let h = from; h < from + count; h++) {
    const a = playHand(id, true, SEED0 + h, gr), b = playHand(id, false, SEED0 + h, gm);
    if (a.fired || b.fired) { const d = a.net - b.net; n++; sum += d; sq += d * d; sumR += a.net; sumM += b.net; }
  }
  return { n, sum, sq, sumR, sumM };
}
const stats = (t, hands) => { const mean = t.n ? t.sum / t.n : 0, sd = t.n > 1 ? Math.sqrt(Math.max(0, (t.sq - t.n * mean * mean) / (t.n - 1))) : 0;
  return { n: t.n, hands, bbPer100Spots: +(mean * 100).toFixed(1), ci95: +(1.96 * sd / Math.sqrt(Math.max(1, t.n)) * 100).toFixed(1),
    ruleBbPer100: +(t.n ? t.sumR / t.n * 100 : 0).toFixed(1), mistakeBbPer100: +(t.n ? t.sumM / t.n * 100 : 0).toFixed(1) }; };

// I-247: tools/winrate/mimic.js imports hero() from here, so the worker and main branches run only for this tool's own runs
const SELF = !!process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (!isMainThread && workerData && workerData.tool === 'lessons') {
  parentPort.on('message', (m) => { if (m.done) process.exit(0); parentPort.postMessage({ ...m, r: runSlice(m.id, m.from, m.count) }); });
} else if (isMainThread && SELF) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const maxHands = +arg('--hands', 300000), minHands = +arg('--min', 150000), W = +arg('--workers', 8);
  const out = path.resolve(ROOT, arg('--out', 'data/club-post-lessons.json')), only = arg('--only', null);
  const isoMult = +arg('--iso-hands', 180000);
  const todo = ALL.filter(l => !only || only.split(',').includes(l.id));
  const tot = {}, done = {}, hands = {}, fin = {}, cap = {};
  for (const l of todo) { tot[l.id] = { n: 0, sum: 0, sq: 0, sumR: 0, sumM: 0 }; hands[l.id] = 0; done[l.id] = 0; cap[l.id] = l.id === 'iso-raise' ? isoMult : maxHands; }
  const t0 = Date.now();
  const workers = Array.from({ length: W }, () => new Worker(fileURLToPath(import.meta.url), { workerData: { off: SEED0 - 9200000, tool: 'lessons' } }));
  // scheduler: round-robin chunks over unfinished lessons; a lesson stops per the stop rule when all its issued chunks return
  const issued = {}; todo.forEach(l => issued[l.id] = 0);
  const stopped = (id) => { if (fin[id]) return true; const s = stats(tot[id], hands[id]); const need = id === 'iso-raise' ? Math.min(cap[id], 180000) : minHands;
    if (hands[id] >= cap[id]) return true; if (hands[id] >= need && hands[id] === issued[id] && s.n > 30 && s.ci95 < 0.3 * Math.abs(s.bbPer100Spots)) return true; return false; };
  let rr = 0;
  await new Promise((resolve) => {
    const next = (w) => {
      const open = todo.filter(l => !fin[l.id] && issued[l.id] < cap[l.id]);
      if (!open.length) { if (todo.every(l => fin[l.id] || stopped(l.id))) { workers.forEach(x => x.postMessage({ done: 1 })); return resolve(); } return; }
      // lessons past their min are only continued if their CI still isn't tight
      const l = open[rr++ % open.length];
      const from = issued[l.id]; issued[l.id] += CHUNK;
      w.postMessage({ id: l.id, from, count: CHUNK });
    };
    for (const w of workers) {
      w.on('message', (m) => { const t = tot[m.id]; for (const k of Object.keys(t)) t[k] += m.r[k]; hands[m.id] += CHUNK;
        if (stopped(m.id)) fin[m.id] = true;
        process.stderr.write(`${m.id} ${hands[m.id]}\r`); next(w); });
      w.on('error', (e) => { console.error(e); process.exit(1); });
    }
    for (const w of workers) next(w);
    // all lessons finished while workers idle
    const iv = setInterval(() => { if (todo.every(l => fin[l.id])) { clearInterval(iv); workers.forEach(x => x.postMessage({ done: 1 })); resolve(); } }, 2000);
  });
  const rows = todo.map(l => { const s = stats(tot[l.id], hands[l.id]); return { id: l.id, name: l.name, rule: l.rule, mistake: l.mistake, ...s, seeds: { start: SEED0, count: hands[l.id] }, method: 'paired-sim' }; });
  const prev = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : null;
  if (prev && prev.lessons.some(r => r.blocks || r.passes) && !process.argv.includes('--force')) { console.error(`refusing to overwrite ${out}: it holds merged passes (tools/club-post-merge.js). Write to another --out (e.g. data/club-post-passes/x.json) or pass --force.`); process.exit(2); }
  const by = {}; for (const r of (prev && prev.lessons) || []) by[r.id] = r; for (const r of rows) by[r.id] = r;
  const all = ALL.filter(l => by[l.id]).map(l => by[l.id]);
  const post = all.filter(r => r.id !== 'iso-raise').sort((a, b) => b.bbPer100Spots - a.bbPer100Spots);
  post.forEach((r, i) => { r.rank = i + 1; });
  const doc = { v: 1, model: MODEL, modelNote: 'vs this table (tuned pool model, CLUB_MODEL_VERSION ' + CLUB_MODEL_VERSION + '; assumptions, not measurements of his table)',
    method: 'Seeded paired simulation. Engine js/engine.js, 8 seats, 100 BB, 5% rake capped at 6 BB (ClubWPT default stake). Opponents: real pool bots (js/bots.js CLUB_PERSONAS drawn by CLUB_WEIGHTS, fresh table every hand). Hero: a reg bot that follows the lesson rule or makes the common mistake in the lesson spot; same seeded deck and bot rng. bbPer100Spots = mean (rule - mistake) hero BB over hands where the spot arose, x100; ci95 = 1.96*sd/sqrt(n) of paired differences; n = spots; hands = hands simulated. Stop rule: >= ' + minHands + ' hands, then stop when CI half-width < 30% of the estimate, else continue to ' + maxHands + '.',
    seeds: { start: 9200000 }, lessons: [...post, ...all.filter(r => r.id === 'iso-raise')], examples: prev && prev.examples || undefined };
  fs.writeFileSync(out, JSON.stringify(doc, null, 1) + '\n');
  for (const r of doc.lessons) console.log(`${r.id.padEnd(28)} ${String(r.bbPer100Spots).padStart(8)} BB/100 ±${r.ci95} n=${r.n} hands=${r.hands}`);
  console.log(`wrote ${out} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
