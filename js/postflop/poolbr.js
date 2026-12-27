// Pool best-response engine (run 8): "vs this table" answers for ClubWPT postflop hero decisions.
//
// One-player decision problem: the villains are FIXED policies (the bots in js/bots.js), so the
// value of each hero option is an expectation we can compute against our posterior of who they
// are and what they hold. Node-importable, no DOM. API per HOOKS.md:
//   spotFromGame(game, heroSeat, {reads}) -> spot      (strips persona, deck, villain cards)
//   brAnswer(spot, opts) -> result                       (sync)
//   brAnswerAsync(spot, opts) -> Promise<result>         (yields between batches, opts.onProgress)
//
// UNITS (one convention, used everywhere): chips = game units. spot.pot (= game.totalPot, includes
// bets already on the table), toCall, currentBet, history[].amount, bb, sb are chips; spot.stacks
// are BB (remaining stack behind). Every value in the result (bb, lo, hi, lossBB) is BB.
//
// MODEL CHOICES (also in LOG.md):
//  * Villain action model = decide()'s postflop formulas replicated analytically. decide() uses
//    e = MC(160 sims) equity vs UNIFORM random hands + (rng-0.5)*noise. We take E = exact/large-
//    sample equity vs random hands (equity tables below) and integrate e ~ E + N(0, E(1-E)/160)
//    + Uniform(-noise/2, noise/2) by quadrature (normal cdf x 16 uniform points). The single `r`
//    that gates both value bet and bluff is handled jointly. Bet sizes are discretised into the
//    4 bins of pot*(0.45+U*0.4) (rounded to sb as decide does).
//  * Posterior per villain seat: joint over (archetype, combo) proportional to
//    CLUB_WEIGHTS[a] x read factor x preflop likelihood x postflop likelihood of each observed
//    action; card removal vs hero + board; across villains by rejection when sampling worlds.
//  * River = weights carried down the public betting tree, hero's later replies chosen per
//    information set (maximising the reach-weighted sum), enumerated exactly when worlds <= 6000.
//    Flop/turn = sampled worlds (villain archetype+hands+runout), villains sampled from the model,
//    hero's later decisions by a one-step look-ahead (heroLook; see CONTINUATION text). Common random
//    numbers across options.
//  * Intervals: 95% from the per-world sample variance (normal approx, batches of 64 worlds);
//    exact enumeration reports a numerical half-width of one chip (1/bb BB: the engine floors rake to whole chips).
import { evalHand, chen, RANKS, SUITS } from '../cards.js';
import { hash64, MODEL, MODEL_HASH } from '../model.js';
import { CLUB_PERSONAS, CLUB_WEIGHTS, callExp, bluffOf, raiseBluffOf, bluffSizedLikeValue } from '../bots.js';
import { scoreHands, evalCards } from './eval7.js'; // evalCards = evalHand's score without its garbage (tools/postflop-test.js checks them equal)
import { POSITIONS } from '../preflop-tree.js';
import { reasonFor } from '../reason.js';
import { focusRead, ALT_READ, NAMES } from '../decider.js';
import { classify, legacyClassOf, STRENGTH_KEYS, strengthLabel } from '../handclass.js';

export const ARCH = ['reg', 'casual', 'fish', 'bigfish', 'maniac', 'nit']; // same order as bots.js CLUB_PERSONAS (nit: real-pool retune 2026-12-11)
const SIMS = 160; // decide()'s equity sample count

// ---------------------------------------------------------------- alt pools / model hash
// 'reg': every seat is the regular. 'shifted': CLUB_WEIGHTS mix with every archetype 20% tighter
// (stick x0.8; preflop play threshold x1.2 = a higher chen bar = fewer hands) and 20% more
// aggressive (aggr, bluff x1.2, aggr capped at 0.95).
const SHIFT = { stick: 0.8, pstick: 0.8, play: 1.2, aggr: 1.2, bluff: 1.2, bluffR: 1.2, bluffRR: 1.2 };
function shifted() {
  const out = {};
  for (const a of ARCH) {
    const P = { ...CLUB_PERSONAS[a] };
    for (const k of Object.keys(SHIFT)) if (P[k] != null) P[k] *= SHIFT[k];
    P.aggr = Math.min(0.95, P.aggr); P.bluff = Math.min(0.95, P.bluff); if (P.bluffR != null) P.bluffR = Math.min(0.95, P.bluffR);
    out[a] = P;
  }
  return out;
}
// E015 / DECISIONS D1: the two reads E013 found flip most answers, each as a whole pool ('tight' = they fold more than most:
// postflop stick x0.7, fold bars x1.3; 'loose' = they call more than most: stick x1.3, fold bars x0.7). Preflop numbers unchanged.
const DEP_F = 0.2; // E015: x0.7/x1.3 flagged 29 spots E013 didn't (bar 12); x0.8/x1.2 flags 5 and finds 29 of E013's 35 (bar 30)
const DEP = { tight: { stick: 1 - DEP_F, fcut: 1 + DEP_F, fcutL: 1 + DEP_F, fcutR: 1 + DEP_F }, loose: { stick: 1 + DEP_F, fcut: 1 - DEP_F, fcutL: 1 - DEP_F, fcutR: 1 - DEP_F } };
export const DEP_READ = { tight: 'fold more than most', loose: 'call more than most' };
function depPool(f) {
  const out = {};
  for (const a of ARCH) { const P = { ...CLUB_PERSONAS[a] }; for (const k of Object.keys(f)) if (P[k] != null) P[k] *= f[k]; out[a] = P; }
  return out;
}
// reads: true keeps the spot's seat reads ("this player is a maniac") in the posterior, as the clubwpt pool does. 'reg' (every
// seat a regular) and 'shifted' never did; an alternative pool that stands for "the same table, a number off" must (E013 bug, 2026-12-17).
// ALT_POOLS[name] = {personas:{archetype:{play,raise,threeBet,aggr,bluff,stick,noise}}, weights:{archetype:w}} (gauge v8 reads this shape)
export const ALT_POOLS = {
  reg: { personas: Object.fromEntries(ARCH.map(a => [a, { ...CLUB_PERSONAS[a] }])), weights: { reg: 1, casual: 0, fish: 0, bigfish: 0, maniac: 0, nit: 0 } },
  shifted: { personas: shifted(), weights: { ...CLUB_WEIGHTS }, shift: SHIFT },
  tight: { personas: depPool(DEP.tight), weights: { ...CLUB_WEIGHTS }, shift: DEP.tight, reads: true },
  loose: { personas: depPool(DEP.loose), weights: { ...CLUB_WEIGHTS }, shift: DEP.loose, reads: true },
};
const ROBUST_POOLS = ['reg', 'shifted']; // the phone's pass; tools add 'tight', 'loose' with opts.depCheck (E015: 3.7x the time, build only)
const poolsOf = (opts) => opts.robustPools || (opts.depCheck ? [...ROBUST_POOLS, 'tight', 'loose'] : ROBUST_POOLS);
// -> { read, pool, alt, gainBB } when, under 'tight' or 'loose', the best play of another kind beats the best play of the pick's kind
// by more than flipBar (E013's bar); the read with the larger gain is named. null when the pick holds under both.
export function tableDep(alt, pickKey, potBB) {
  let top = null;
  for (const a of ['tight', 'loose']) {
    const o = alt[a]; if (!o) continue;
    const mine = Math.max(...o.filter(x => famOf(x.key) === famOf(pickKey)).map(x => x.bb));
    const best = o.reduce((m, x) => (x.bb > m.bb ? x : m));
    const gain = best.bb - mine;
    if (famOf(best.key) !== famOf(pickKey) && gain > flipBar(potBB) && (!top || gain > top.gainBB))
      top = { read: DEP_READ[a], pool: a, alt: best.key, gainBB: +gain.toFixed(2) };
  }
  return top;
}
export function paramsFor(pool) {
  const alt = ALT_POOLS[pool];
  return alt ? alt.personas : Object.fromEntries(ARCH.map(a => [a, { ...CLUB_PERSONAS[a] }]));
}
function priorFor(pool) { return (ALT_POOLS[pool] || { weights: CLUB_WEIGHTS }).weights; }
// D17 (2026-12-18): the one model stamp lives in js/model.js (personas, weights, open sizes, model + pricing versions).
// PERSONA_HASH keeps its old name for pool-check.json and the tools; it is MODEL_HASH now.
export { MODEL, MODEL_HASH as PERSONA_HASH };

// ---------------------------------------------------------------- small utils
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const seedOf = (str) => parseInt(hash64(str).slice(0, 8), 16) >>> 0;
const roundTo = (x, u) => Math.max(u, Math.round(x / u) * u);
const maskLo = (c) => (c < 26 ? 1 << c : 0);
const maskHi = (c) => (c >= 26 ? 1 << (c - 26) : 0);
function erf(x) { // Abramowitz-Stegun 7.1.26 (abs err 1.5e-7)
  const s = x < 0 ? -1 : 1; x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}
const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));

// ---------------------------------------------------------------- equity tables (E vs random hands)
const tableCache = new Map(); // river boards
const cacheGet = (m, k) => { const v = m.get(k); if (v) { m.delete(k); m.set(k, v); } return v; };
const cacheSet = (m, k, v, max) => { m.set(k, v); if (m.size > max) m.delete(m.keys().next().value); return v; };
const boardStr = (b) => b.slice().sort((x, y) => x - y).join(',');
const boardKey = (b) => { // one small whole number per set of board cards, whatever their order
  let k = 0, prev = -1;
  for (let i = 0; i < b.length; i++) { let lo = 99; for (let j = 0; j < b.length; j++) if (b[j] > prev && b[j] < lo) lo = b[j]; k = k * 64 + lo + 1; prev = lo; }
  return k;
};

function riverTable(board5) {
  const key = boardKey(board5);
  let t = cacheGet(tableCache, key);
  if (t) return t;
  const on = new Set(board5);
  const U = []; for (let c = 0; c < 52; c++) if (!on.has(c)) U.push(c);
  const n = U.length * (U.length - 1) / 2;
  const c1 = new Int8Array(n), c2 = new Int8Array(n), sc = new Int32Array(n);
  const idx = new Int16Array(52 * 52).fill(-1);
  let k = 0;
  for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) {
    c1[k] = U[i]; c2[k] = U[j];
    idx[U[i] * 52 + U[j]] = k; idx[U[j] * 52 + U[i]] = k; k++;
  }
  scoreHands(board5, c1, c2, n, sc);
  // Lookup form (gauge v30-fastdeal): hands with one score are a group, weakest first. cum[g] = hands weaker than group g, M[g * 52 + c] = how many of
  // those hold card c. "Weaker than me among hands that share no card with me" is then three lookups, the same whole number a binary search gave.
  for (let i = 0; i < n; i++) KEYS[i] = sc[i] * 2048 + i;
  const ord = KEYS.subarray(0, n).sort(), grp = new Int16Array(n);
  let G = 0; for (let q = 0, last = -1; q < n; q++) { const i = ord[q] % 2048, v = sc[i]; if (v !== last) { G++; last = v; } grp[i] = G - 1; ORDI[q] = i; }
  const cum = new Int16Array(G + 1), M = new Uint8Array((G + 1) * 52);
  for (let q = 0, g = 0; g < G; g++) {
    const at = g * 52, to = at + 52; M.copyWithin(to, at, to);
    for (; q < n && grp[ORDI[q]] === g; q++) { M[to + c1[ORDI[q]]]++; M[to + c2[ORDI[q]]]++; }
    cum[g + 1] = q;
  }
  t = { n, c1, c2, sc, idx, grp, cum, M };
  return cacheSet(tableCache, key, t, 1400); // one flop's 1,176 final boards fit
}
const KEYS = new Float64Array(1326), ORDI = new Int16Array(1326);
function lowerBound(a, v) { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < v) lo = m + 1; else hi = m; } return lo; }
function upperBound(a, v) { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= v) lo = m + 1; else hi = m; } return lo; }
const BINOM = [[1], [1, 1]];
for (let n = 2; n <= 9; n++) { const r = [1]; for (let k = 1; k < n; k++) r.push(BINOM[n - 1][k - 1] + BINOM[n - 1][k]); r.push(1); BINOM.push(r); }
// A final board leaves 47 cards, so every hand meets the same 990 hands it shares no card with: chances are k / 990 and their powers are a table.
const DISJ = 990, POW = Array.from({ length: 10 }, (_, e) => Float64Array.from({ length: DISJ + 1 }, (_, k) => Math.pow(k / DISJ, e)));
// share vs nOpp random hands, treating opponents as independent given the board (card removal between
// opponents ignored; checked against full Monte Carlo in the BR-004 test)
function eRiver(board5, nOpp, c1, c2) { return eRiverT(riverTable(board5), nOpp, c1, c2); }
function eRiverT(t, nOpp, c1, c2) {
  const g = t.grp[t.idx[c1 * 52 + c2]], at = g * 52, up = at + 52, M = t.M;
  const less = t.cum[g] - M[at + c1] - M[at + c2]; // weaker hands that share no card with his; the hand itself is in both cards' counts of ties
  const tie = t.cum[g + 1] - M[up + c1] - M[up + c2] + 1 - less;
  if (nOpp <= 1) return less / DISJ + tie / DISJ / 2;
  if (!tie) return POW[nOpp][less];
  let share = 0;
  for (let j = 0; j <= nOpp; j++) share += BINOM[nOpp][j] * POW[j][tie] * POW[nOpp - j][less] / (j + 1);
  return share;
}
// EXACT share vs two random opponents (disjoint from each other, the hero and the board) on a river table.
// Counts ordered disjoint pairs by category (L weaker, T tie, G stronger) as |A||B| minus the pairs that share a card.
function eExact2(t, c1, c2) {
  const g = t.grp[t.idx[c1 * 52 + c2]], at = g * 52, M = t.M, idx = t.idx, grp = t.grp, r1 = c1 * 52, r2 = c2 * 52;
  let sL = 0, sT = 0, sG = 0, sLL = 0, sTT = 0, sLT = 0;
  for (let c = 0; c < 52; c++) {
    const i1 = idx[r1 + c], i2 = idx[r2 + c];
    if (i1 < 0 || i2 < 0) continue; // a board card or one of his own
    let l = M[at + c], e = M[at + 52 + c] - l, w = 46 - l - e;
    const a = grp[i1], b = grp[i2];
    if (a < g) l--; else if (a === g) e--; else w--;
    if (b < g) l--; else if (b === g) e--; else w--;
    sL += l; sT += e; sG += w; sLL += l * l; sTT += e * e; sLT += l * e;
  }
  // every card he does not hold is in 44 hands that miss his two: 45 cards x 44 x 43 ordered pairs share a card
  const nL = sL / 2, nT = sT / 2, nG = sG / 2, N = nL + nT + nG, tot = N * (N - 1) - 85140;
  if (!(tot > 0)) return 0.5;
  const pLL = nL * (nL - 1) - (sLL - sL), pTT = nT * (nT - 1) - (sTT - sT), pLT = nL * nT - sLT;
  return (pLL + pLT + pTT / 3) / tot;
}
function scenFor(t, nOpp, K) {
  t.scen = t.scen || new Map();
  const key = nOpp * 100000 + K;
  let s = t.scen.get(key);
  if (s) return s;
  const rng = mulberry(7919 + nOpp * 131 + t.sc[0]);
  const mx = new Int32Array(K), ties = new Int16Array(K), lo = new Int32Array(K), hi = new Int32Array(K);
  for (let k = 0; k < K; k++) {
    for (;;) {
      let l = 0, h = 0, best = -1, tc = 0, ok = true;
      for (let o = 0; o < nOpp && ok; o++) {
        const i = Math.floor(rng() * t.n);
        const a = t.c1[i], b = t.c2[i];
        const ml = maskLo(a) | maskLo(b), mh = maskHi(a) | maskHi(b);
        if ((l & ml) || (h & mh)) { ok = false; break; }
        l |= ml; h |= mh;
        const v = t.sc[i];
        if (v > best) { best = v; tc = 1; } else if (v === best) tc++;
      }
      if (ok) { mx[k] = best; ties[k] = tc; lo[k] = l; hi[k] = h; break; }
    }
  }
  s = { K, mx, ties, lo, hi, asked: 0, bits: null };
  t.scen.set(key, s);
  return s;
}
function sortScen(s) {
  const { K, mx, ties, lo, hi } = s;
  // the same deals sorted by the best hand in them, with one bit row per card (which deals hold it): a hand's wins are counted 32 deals at a time
  const ord = Float64Array.from(mx, (v, k) => v * 8192 + k).sort(), sm = new Int32Array(K), st = new Int16Array(K), W = (K + 31) >> 5, bits = new Int32Array(52 * W);
  for (let q = 0; q < K; q++) { const k = ord[q] % 8192; sm[q] = mx[k]; st[q] = ties[k]; const b = 1 << (q & 31), x = q >> 5;
    for (let m = lo[k]; m; m &= m - 1) bits[(31 - Math.clz32(m & -m)) * W + x] |= b;
    for (let m = hi[k]; m; m &= m - 1) bits[(57 - Math.clz32(m & -m)) * W + x] |= b; }
  s.sm = sm; s.st = st; s.W = W; s.bits = bits;
}
const pop32 = (x) => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24; };
// full multi-opponent Monte Carlo on a river table (keeps card removal between opponents)
function eMC(board5, nOpp, c1, c2, K) { return eMCT(riverTable(board5), nOpp, c1, c2, K); }
function eMCT(t, nOpp, c1, c2, K) {
  const i = t.idx[c1 * 52 + c2], s = scenFor(t, nOpp, K);
  const v = t.sc[i];
  if (++s.asked > 4) { // a board asked about often: worth sorting once
  if (!s.bits) sortScen(s);
  const { sm, st, W, bits } = s, a = c1 * W, b = c2 * W, p = lowerBound(sm, v), pw = p >> 5;
  let clash = 0, win = 0, plain = true;
  for (let x = 0; x < W; x++) { const u = bits[a + x] | bits[b + x], n = pop32(u); clash += n; if (x < pw) win += 32 - n; else if (x === pw) win += pop32(~u & ((1 << (p & 31)) - 1)); }
  for (let q = p; q < K && sm[q] === v; q++) if (!(((bits[a + (q >> 5)] | bits[b + (q >> 5)]) >>> (q & 31)) & 1)) { if (st[q] === 1) win += 0.5; else if (st[q] === 3) win += 0.25; else { plain = false; break; } }
  if (plain) return K > clash ? win / (K - clash) : 0.5;
  }
  // split three ways or more: thirds do not add up exactly, so add in the deals' own order
  const ml = maskLo(c1) | maskLo(c2), mh = maskHi(c1) | maskHi(c2);
  let sum = 0, cnt = 0;
  for (let k = 0; k < K; k++) {
    if ((s.lo[k] & ml) || (s.hi[k] & mh)) continue;
    cnt++;
    if (v > s.mx[k]) sum += 1; else if (v === s.mx[k]) sum += 1 / (1 + s.ties[k]);
  }
  return cnt ? sum / cnt : 0.5;
}
// Equity vs nOpp random hands of combo (c1,c2) on a board of 3..5 cards, cached.
const riverE = new Map(); // multiway river equity: board -> Map(combo*8+nOpp -> value)
const FLOP_RUNOUTS = 196, FLOP_RUNOUTS_MW = 588; // Latin runout designs (K = 4 / 12 passes over the 49 cards), see flopTables (BR-004)
const turnTableLists = new Map();
function turnTables(board) { // river tables for every possible river card of a turn board
  const key = boardKey(board);
  let l = turnTableLists.get(key);
  if (l) return l;
  const on = new Set(board);
  l = [];
  for (let c = 0; c < 52; c++) if (!on.has(c)) l.push(riverTable([...board, c]));
  if (turnTableLists.size >= 64) turnTableLists.delete(turnTableLists.keys().next().value);
  turnTableLists.set(key, l);
  return l;
}
const flopTableLists = new Map();
// river tables for M sampled (turn, river) runouts of a flop board, resolved once per board
function flopTables(board, M) {
  const key = boardKey(board) + '|' + M;
  let l = flopTableLists.get(key);
  if (l) return l;
  const on = new Set(board);
  const rest = []; for (let c = 0; c < 52; c++) if (!on.has(c)) rest.push(c);
  const rng = mulberry(seedOf(boardStr(board)) + 17);
  // Latin design: every card appears equally often as the turn and as the river (shifts spread over 1..n-1), so the turn
  // and river main effects cancel and only their interaction is sampled. M = K * n runouts, K = round(M / n) (>= 1).
  const nr = rest.length, K = Math.max(1, Math.round(M / nr));
  const perm = rest.slice();
  for (let i = perm.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  l = [];
  for (let q = 0; q < K; q++) {
    const d = 1 + Math.floor((q + 0.5) * (nr - 1) / K);
    for (let i = 0; i < nr; i++) l.push(riverTable([...board, perm[i], perm[(i + d) % nr]]));
  }
  if (flopTableLists.size >= 2) flopTableLists.delete(flopTableLists.keys().next().value);
  flopTableLists.set(key, l);
  return l;
}
// B-166: 5+ player rivers price every posterior hand with Monte Carlo; 2000 deals each made a 6-way river take 10 s+ on a phone.
// Since the 5+ player river uses the cut tree the deal count barely moves the time (6-way: 1.3 s at 4000 vs 1.2 s at 500), and 500
// deals biased a 4-way river edge by 0.04 equity (BR-004 fidelity failed), so 4-way+ rivers get 4000 (deals that clash with the hand drop out).
const RIVER_MC_BIG = 4000;
export function equityVsRandom(board, nOpp, c1, c2) {
  nOpp = Math.max(1, nOpp);
  if (board.length === 5) {
    if (nOpp === 1) return eRiver(board, 1, c1, c2);
    const bk = boardKey(board);
    let m = riverE.get(bk);
    if (!m) { m = new Map(); cacheSet(riverE, bk, m, 300); }
    const ck = (c1 < c2 ? c1 * 52 + c2 : c2 * 52 + c1) * 8 + nOpp;
    let v = m.get(ck);
    if (v === undefined) { v = nOpp === 2 ? eExact2(riverTable(board), c1, c2) : eMC(board, nOpp, c1, c2, nOpp >= 4 ? RIVER_MC_BIG : 2000); m.set(ck, v); }
    return v;
  }
  const E = boardE(board, nOpp), at = c1 * 52 + c2;
  let v = E[at];
  if (v !== v) { // not asked before (a turn board with two or more opponents)
    let sum = 0, n = 0;
    for (const t of turnTables(board)) {
      if (t.idx[at] < 0) continue;
      sum += nOpp === 2 ? eExact2(t, c1, c2) : eMCT(t, nOpp, c1, c2, 500); n++;
    }
    v = E[at] = E[c2 * 52 + c1] = sum / n;
  }
  return v;
}
// Flop and turn boards: one array of win chances per board and number of opponents. Cheap ones are filled for every hand at once, going through each
// final board's table a single time; the rest are filled when asked, or all at once for the read at the root (equityAll).
const boardEs = new Map();
function boardE(board, nOpp, all = false) {
  const key = boardKey(board) * 16 + nOpp;
  let e = cacheGet(boardEs, key);
  if (!e) e = cacheSet(boardEs, key, { v: new Float64Array(2704).fill(NaN), all: false }, 220);
  if (!e.all && (all || board.length === 3 || nOpp === 1)) { fillE(board, nOpp, e.v); e.all = true; }
  return e.v;
}
export function equityAll(board, nOpp) { nOpp = Math.max(1, nOpp); return board.length === 5 ? null : boardE(board, nOpp, true); }
function fillE(board, nOpp, out) {
  const sum = new Float64Array(2704), cnt = new Int32Array(2704);
  if (board.length === 4) {
    for (const t of turnTables(board)) for (let i = 0; i < t.n; i++) {
      const a = t.c1[i], b = t.c2[i], at = a * 52 + b;
      sum[at] += nOpp === 1 ? eRiverT(t, 1, a, b) : nOpp === 2 ? eExact2(t, a, b) : eMCT(t, nOpp, a, b, 500); cnt[at]++;
    }
    for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) { const at = a * 52 + b; if (cnt[at]) out[at] = out[b * 52 + a] = sum[at] / cnt[at]; }
    return;
  }
  const big = nOpp >= 4; // B-166: 5+ players price thousands of hands per seat; the lighter design keeps a 6-way answer near a second
  const M = big ? FLOP_RUNOUTS : nOpp >= 2 ? FLOP_RUNOUTS_MW : FLOP_RUNOUTS, MC_M = big ? 24 : 48, step = Math.max(1, Math.floor(M / MC_M));
  const tl = flopTables(board, M), corr = new Float64Array(2704), nC = new Int32Array(2704);
  for (let m = 0; m < tl.length; m++) {
    const t = tl[m], fix = nOpp > 1 && m % step === 0;
    for (let i = 0; i < t.n; i++) { // hands that use one of this runout's cards are not in its table
      const a = t.c1[i], b = t.c2[i], at = a * 52 + b, ind = eRiverT(t, nOpp, a, b);
      sum[at] += ind; cnt[at]++;
      // control variate: the independence shortcut is biased for weak hands multiway; correct it on a subset
      if (fix && nC[at] < MC_M) { corr[at] += (nOpp === 2 ? eExact2(t, a, b) : eMCT(t, nOpp, a, b, 700)) - ind; nC[at]++; }
    }
  }
  for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) { const at = a * 52 + b; if (cnt[at]) out[at] = out[b * 52 + a] = sum[at] / cnt[at] + (nC[at] ? corr[at] / nC[at] : 0); }
}

// ---------------------------------------------------------------- villain model
// P(e > t) where e = k/SIMS + U(-noise/2, noise/2), k ~ Binomial(SIMS, E) (the 160-sim MC estimate)
const LOGC = (() => { const lf = [0]; for (let i = 1; i <= SIMS; i++) lf.push(lf[i - 1] + Math.log(i)); return Array.from({ length: SIMS + 1 }, (_, k) => lf[SIMS] - lf[k] - lf[SIMS - k]); })();
const pmfCache = new Map();
function pmfFor(E) { // Binomial(SIMS, E) pmf window, cached on E rounded to 0.0005
  const key = Math.round(E * 2000);
  let c = pmfCache.get(key);
  if (c) return c;
  const Eq = Math.min(1 - 1e-9, Math.max(1e-9, key / 2000 || 1e-9));
  const mu = SIMS * Eq, sd = Math.sqrt(SIMS * Eq * (1 - Eq)), lE = Math.log(Eq), l1 = Math.log(1 - Eq);
  const k0 = Math.max(0, Math.floor(mu - 7 * sd - 2)), k1 = Math.min(SIMS, Math.ceil(mu + 7 * sd + 2));
  const pm = new Float64Array(k1 - k0 + 1);
  for (let k = k0; k <= k1; k++) pm[k - k0] = Math.exp(LOGC[k] + k * lE + (SIMS - k) * l1);
  c = { k0, pm };
  pmfCache.set(key, c);
  return c;
}
function pGreater(E, noise, t) {
  const { k0, pm } = pmfFor(E);
  let s = 0;
  for (let i = 0; i < pm.length; i++) {
    const x = (k0 + i) / SIMS;
    const g = noise > 0 ? Math.min(1, Math.max(0, (x + noise / 2 - t) / noise)) : (x > t ? 1 : 0);
    s += pm[i] * g;
  }
  return s;
}
const SIZE_BINS = [0.5, 0.6, 0.7, 0.8]; // pot*(0.45 + U*0.4), U uniform => four equal bins
// Action distribution of a postflop bot. v = {canCheck,toCall,pot,cb,rc,canRaise,maxTo,sb,opps}
// returns [{type:'fold'|'check'|'call'|'raise', to, p}]
export function modelDist(P, E, v) {
  const out = [];
  const raiseTo = (x) => roundTo(Math.min(x, v.maxTo), v.sb);
  const opps = Math.max(1, v.opps);
  const base = 1 / (opps + 1), valueT = base + 0.25 * (1 - base), raiseT = base + 0.5 * (1 - base);
  if (v.canCheck) {
    const pV = pGreater(E, P.noise, valueT);
    const c = Math.min(1, 0.45 + P.aggr * 0.5);
    let pValue = 0, pBluff = 0;
    if (v.canRaise) {
      pValue = pV * c;
      const bl = bluffOf(P, v.street);
      pBluff = pV * Math.max(0, bl - c) + (1 - pV) * Math.min(1, bl);
    }
    for (const f of SIZE_BINS) out.push({ type: 'raise', to: raiseTo(v.pot * f), p: pValue / SIZE_BINS.length });
    if (pBluff > 0) { // A-RIVER + D27 (v9): bluffs sized like value bets where bots.decide does (bluffSizedLikeValue: every street for ClubWPT archetypes), else half pot
      if (bluffSizedLikeValue(P, v.street)) for (const f of SIZE_BINS) out.push({ type: 'raise', to: raiseTo(v.pot * f), p: pBluff / SIZE_BINS.length });
      else out.push({ type: 'raise', to: raiseTo(v.pot * 0.5), p: pBluff });
    }
    out.push({ type: 'check', to: 0, p: 1 - pValue - pBluff });
  } else {
    const po = v.toCall / (v.pot + v.toCall);
    const raiseOK = v.canRaise && v.rc < 4;
    const raiseTr = Math.max(raiseT, v.street === 'river' && P.rraise != null ? P.rraise : 0); // matches decide()
    const gR = pGreater(E, P.noise, raiseTr);
    const pRaise = raiseOK ? P.aggr * gR : 0;
    const cT = (po + (v.street === 'river' && P.fcutR != null ? P.fcutR : v.street !== 'flop' && P.fcutL != null ? P.fcutL : (P.fcut || 0))) / P.stick; // matches decide(): call iff e*stick > potOdds + fcut (flop) / fcutL (turn, river)
    const w = callExp(P, opps), cTe = w === 1 ? cT : cT > 0 ? Math.pow(cT, 1 / w) : cT; // bots.callEq: e^w > cT  <=>  e > cT^(1/w)
    const gC = pGreater(E, P.noise, cTe);
    const pCall = Math.max(0, gC - (raiseOK ? P.aggr * pGreater(E, P.noise, Math.max(raiseTr, cTe)) : 0));
    const q0 = Math.max(0, 1 - pRaise - pCall);
    const pBR = v.canRaise && v.rc < 3 ? q0 * raiseBluffOf(P, v.street) : 0;
    if (pRaise > 0) out.push({ type: 'raise', to: raiseTo(v.cb * 2.5 + v.pot * 0.3), p: pRaise });
    if (pBR > 0) out.push({ type: 'raise', to: raiseTo(v.cb * 2.5), p: pBR });
    out.push({ type: 'call', to: 0, p: pCall });
    out.push({ type: 'fold', to: 0, p: q0 - pBR });
  }
  return out;
}
// Preflop: probability of observed action type ('raise'|'call'|'fold') for a combo's chen score.
function preflopProb(P, chenS, bonus, sit, action) {
  const W = P.noise * 20, mid = chenS + bonus;
  const ge = (T) => (W <= 0 ? (mid >= T ? 1 : 0) : Math.min(1, Math.max(0, (mid + W / 2 - T) / W)));
  if (sit.unopened) {
    const pR = ge(sit.limped && P.iso ? P.raise - P.iso : P.raise), pP = ge(P.play); // iso mirrors bots.js decide
    if (action === 'raise') return pR;
    if (action === 'fold') return 1 - pP;
    return pP - pR + (sit.canCheck ? 1 - pP : 0); // call (or BB check: either path)
  }
  const p3 = sit.rc < 4 ? ge(P.threeBet) : 0;
  const need = P.play + Math.log2(1 + sit.toCallBB) * 1.6 / (P.pstick ?? P.stick); // mirrors bots.js decide (pstick)
  let pCall = Math.max(0, ge(need) - ge(Math.max(need, P.threeBet))) * (sit.rc < 4 ? 1 : 0) + (sit.rc < 4 ? 0 : ge(need));
  const pNon3 = 1 - p3;
  const callish = sit.toCallBB <= 0.5 ? pNon3 : pCall;
  if (action === 'raise') return p3;
  if (action === 'call' || action === 'check') return callish;
  return Math.max(0, pNon3 - callish);
}
// ---------------------------------------------------------------- spot from game
export function spotFromGame(game, heroSeat, { reads } = {}) {
  const ps = game.players, hero = ps[heroSeat];
  const bb = game.bb;
  const live = [];
  const n = ps.length;
  // postflop act order: first live seat left of the button, around the table
  for (let k = 1; k <= n; k++) { const i = (game.button + k) % n; if (game.inHand(ps[i])) live.push(i); }
  const toCall = Math.min(game.currentBet - hero.bet, hero.stack);
  const stacks = {};
  for (const i of live) stacks[i] = ps[i].stack / bb;
  const rd = {};
  if (reads) for (const k of Object.keys(reads)) if (reads[k] && reads[k].archetype) rd[k] = { archetype: reads[k].archetype, conf: reads[k].conf };
  return {
    street: game.street, board: game.board.slice(), heroSeat, hero: hero.cards.slice(),
    pot: game.totalPot, toCall, currentBet: game.currentBet, raiseCount: game.raiseCount,
    bb, sb: game.sb, rake: game.rake ? { pct: game.rake.pct, capBB: game.rake.capBB } : null,
    stacks, live, history: game.history.map(h => ({ street: h.street, seat: h.seat, type: h.type, amount: h.amount })),
    reads: rd, button: game.button, nSeats: n,
  };
}

// ---------------------------------------------------------------- betting state (mirror of engine.js, positions in act order)
const STREET_IDX = { preflop: 0, flop: 1, turn: 2, river: 3 };
const STREET_NAMES = ['preflop', 'flop', 'turn', 'river'];
const cloneSt = (s) => ({ ...s, bets: s.bets.slice(), stk: s.stk.slice(), commit: s.commit.slice(), folded: s.folded.slice(), allin: s.allin.slice(), need: s.need.slice() });
const canActAt = (s, j) => !s.folded[j] && !s.allin[j];
const totalPot = (s) => s.commit.reduce((a, b) => a + b, 0);
const liveCount = (s) => s.folded.filter(f => !f).length;
function legalAt(s, i) {
  const toCall = Math.min(s.cb - s.bets[i], s.stk[i]);
  let others = 0; for (let j = 0; j < s.m; j++) if (j !== i && canActAt(s, j)) others++;
  const canRaise = s.stk[i] > toCall && others > 0;
  const maxTo = s.bets[i] + s.stk[i];
  const minTo = Math.min(s.cb + s.lastRaise, maxTo);
  return { toCall, canCheck: toCall === 0, canRaise, minTo, maxTo };
}
function postChips(s, i, amt) {
  const x = Math.min(amt, s.stk[i]);
  s.stk[i] -= x; s.bets[i] += x; s.commit[i] += x;
  if (s.stk[i] === 0) s.allin[i] = true;
}
function nextPos(s, from, pred) { for (let k = 1; k <= s.m; k++) { const j = (from + k) % s.m; if (pred(j)) return j; } return -1; }
function endRound(s) {
  s.bets.fill(0); s.cb = 0; s.lastRaise = s.bb; s.heroAgg = false;
  if (s.street === 'river') { s.term = 'show'; return; }
  let able = 0; for (let j = 0; j < s.m; j++) if (canActAt(s, j)) able++;
  if (able <= 1) { s.street = 'river'; s.term = 'show'; return; }
  s.street = STREET_NAMES[STREET_IDX[s.street] + 1];
  for (let j = 0; j < s.m; j++) s.need[j] = canActAt(s, j);
  s.toAct = nextPos(s, -1 + s.m, (j) => s.need[j]); // first position (act order starts left of button)
}
function advance(s, from) {
  if (liveCount(s) === 1) { s.term = 'fold'; s.winner = s.folded.indexOf(false); return; }
  let pending = false; for (let j = 0; j < s.m; j++) if (s.need[j] && canActAt(s, j)) pending = true;
  if (pending) {
    s.toAct = nextPos(s, from, (j) => s.need[j] && canActAt(s, j));
    let able = 0; for (let j = 0; j < s.m; j++) if (canActAt(s, j)) able++;
    if (able === 1 && s.bets[s.toAct] >= s.cb) { s.need.fill(false); endRound(s); }
    return;
  }
  endRound(s);
}
// returns a NEW state after player i takes the action (engine.act semantics, bots' fold->check)
function actAt(s0, i, type, to = 0) {
  const s = cloneSt(s0); const L = legalAt(s, i);
  if (type === 'bet') type = 'raise';
  if (type === 'check' && !L.canCheck) type = 'call';
  if (type === 'call' && L.toCall === 0) type = 'check';
  if (type === 'raise' && !L.canRaise) type = L.canCheck ? 'check' : 'call';
  if (type === 'fold' && L.canCheck) type = 'check';
  if (type === 'fold') s.folded[i] = true;
  else if (type === 'call') postChips(s, i, L.toCall);
  else if (type === 'raise') {
    to = Math.max(L.minTo, Math.min(L.maxTo, Math.round(to)));
    const size = to - s.cb;
    postChips(s, i, to - s.bets[i]);
    if (size >= s.lastRaise) s.lastRaise = size;
    s.cb = Math.max(s.cb, to); s.rc++;
    if (i === s.h) s.heroAgg = true;
    for (let j = 0; j < s.m; j++) s.need[j] = j !== i && canActAt(s, j);
  }
  s.need[i] = false;
  advance(s, i);
  return s;
}
function rakeDue(s, rake) {
  if (!rake) return 0;
  const ins = s.commit.slice().sort((a, b) => b - a);
  const excess = Math.max(0, ins[0] - (ins[1] || 0));
  const base = totalPot(s) - excess;
  return Math.max(0, Math.floor(Math.min(base * rake.pct, rake.capBB * s.bb)));
}
// Plan for settling a terminal state: chips hero put in, rake, and the side pots with their eligible seats.
function settlePlan(s, rake) {
  const rk = rakeDue(s, rake);
  const put = s.commit[s.h] - s.commit0;
  if (s.term === 'fold') return { fixed: (s.winner === s.h ? totalPot(s) - rk : 0) - put };
  const live = []; for (let j = 0; j < s.m; j++) if (!s.folded[j]) live.push(j);
  const levels = [...new Set(s.commit.filter(x => x > 0))].sort((a, b) => a - b);
  let rakeLeft = rk, prev = 0;
  const pots = [];
  for (const lv of levels) {
    let amt = 0; for (let j = 0; j < s.m; j++) amt += Math.max(0, Math.min(s.commit[j], lv) - prev);
    const cut = Math.min(amt, rakeLeft); rakeLeft -= cut; amt -= cut;
    const elig = live.filter(j => s.commit[j] >= lv);
    prev = lv;
    if (!elig.length || !amt || !elig.includes(s.h)) continue; // pots hero cannot win do not change hero's net
    pots.push({ amt, elig });
  }
  return { put, pots, h: s.h };
}
function settleWith(plan, scoreOf) {
  if (plan.fixed !== undefined) return plan.fixed;
  let won = 0;
  for (const pt of plan.pots) {
    let best = -1; for (const j of pt.elig) { const v = scoreOf(j); if (v > best) best = v; }
    if (scoreOf(plan.h) !== best) continue;
    let k = 0; for (const j of pt.elig) if (scoreOf(j) === best) k++;
    const share = Math.floor(pt.amt / k);
    let odd = pt.amt - share * k, give = share;
    for (const j of pt.elig) { if (scoreOf(j) !== best) continue; if (j === plan.h) { give = share + (odd > 0 ? 1 : 0); break; } if (odd > 0) odd--; }
    won += give;
  }
  return won - plan.put;
}
const settle = (s, rake, scoreOf) => settleWith(settlePlan(s, rake), scoreOf);

function buildState(spot) {
  const bb = spot.bb, sb = spot.sb || Math.max(1, Math.round(bb / 2));
  const ord = spot.live.slice();
  if (!ord.includes(spot.heroSeat)) ord.push(spot.heroSeat);
  const m = ord.length, h = ord.indexOf(spot.heroSeat);
  const stk = ord.map(sd => Math.round((spot.stacks[sd] || 0) * bb));
  const s = { m, h, ord, bb, sb, street: spot.street, stk, bets: new Array(m).fill(0), commit: new Array(m).fill(0),
    folded: new Array(m).fill(false), allin: stk.map(x => x <= 0), need: new Array(m).fill(false), cb: spot.currentBet,
    lastRaise: bb, rc: spot.raiseCount || 0, toAct: h, term: null, heroAgg: false };
  const hist = (spot.history || []).filter(x => x.street === spot.street);
  const hasHist = hist.length > 0;
  if (hasHist) {
    for (let j = 0; j < m; j++) s.need[j] = !s.allin[j];
    s.cb = 0;
    for (const a of hist) {
      const i = ord.indexOf(a.seat);
      if (i < 0) continue;
      if (a.type === 'raise') {
        const size = a.amount - s.cb; if (size >= s.lastRaise) s.lastRaise = size;
        s.cb = Math.max(s.cb, a.amount); s.bets[i] = a.amount;
        for (let j = 0; j < m; j++) s.need[j] = j !== i && !s.allin[j];
      } else if (a.type === 'call') s.bets[i] = a.amount;
      s.need[i] = false;
      if (i === h && a.type === 'raise') s.heroAgg = true;
    }
    s.cb = spot.currentBet;
    for (let j = 0; j < m; j++) if (s.allin[j]) s.need[j] = false;
    s.need[h] = true;
    s.bets[h] = Math.max(0, spot.currentBet - spot.toCall);
  } else {
    s.bets[h] = Math.max(0, spot.currentBet - spot.toCall);
    if (spot.toCall > 0) {
      const aggr = (h - 1 + m) % m === h ? -1 : (h - 1 + m) % m;
      for (let j = 0; j < m; j++) s.need[j] = j !== aggr && !s.allin[j];
      if (aggr >= 0) s.bets[aggr] = spot.currentBet;
    } else {
      for (let j = 0; j < m; j++) s.need[j] = j >= h && !s.allin[j];
    }
    s.need[h] = true;
  }
  for (let j = 0; j < m; j++) if (s.allin[j] && j !== h) s.need[j] = false;
  const prior = Math.max(0, Math.round(spot.pot - s.bets.reduce((a, b) => a + b, 0)));
  const base = Math.floor(prior / m); let extra = prior - base * m;
  for (let j = 0; j < m; j++) { s.commit[j] = base + (extra-- > 0 ? 1 : 0) + s.bets[j]; }
  s.commit0 = s.commit[h];
  return s;
}

// ---------------------------------------------------------------- posterior
const LIK_FLOOR = (p) => 0.99 * p + 0.0003;
function combosFor(dead) {
  const out = [];
  for (let a = 0; a < 52; a++) { if (dead.has(a)) continue; for (let b = a + 1; b < 52; b++) if (!dead.has(b)) out.push([a, b]); }
  return out;
}
// Replays preflop + postflop history into per-seat observed-action situations.
function observedActions(spot) {
  const bb = spot.bb, sb = spot.sb || Math.round(bb / 2);
  const hist = spot.history || [];
  const pre = {}, post = {}; // seat -> [{...}]
  const n = spot.nSeats;
  if (spot.button != null && n) {
    const bets = new Array(n).fill(0);
    // heads-up the button is the small blind (engine.js); otherwise SB = button+1, BB = button+2
    const sbI = n === 2 ? spot.button : (spot.button + 1) % n, bbI = n === 2 ? (spot.button + 1) % n : (spot.button + 2) % n;
    bets[sbI] = sb; bets[bbI] = bb;
    let cb = bb, rc = 0, limps = 0;
    for (const a of hist) {
      if (a.street !== 'preflop') continue;
      const toCall = Math.max(0, cb - bets[a.seat]);
      const fromBtn = (a.seat - spot.button + n) % n;
      const bonus = (fromBtn === 0 || fromBtn === n - 1) ? 1 : 0;
      const limped = cb <= bb && limps - (bets[a.seat] === bb && a.seat !== bbI ? 1 : 0) > 0; // iso: someone else limped (bots.js decide)
      (pre[a.seat] ||= []).push({ type: a.type, bonus, unopened: cb <= bb, canCheck: toCall === 0, toCallBB: toCall / bb, rc, limped });
      if (cb <= bb && a.type === 'call' && a.seat !== bbI) limps++;
      bets[a.seat] = a.amount;
      if (a.type === 'raise') { cb = Math.max(cb, a.amount); rc++; }
    }
  }
  // postflop
  const postH = hist.filter(a => a.street !== 'preflop');
  if (postH.length) {
    // chips committed postflop: per street, increments of per-seat bet
    let committed = 0;
    {
      let street = null, bets = {};
      for (const a of postH) {
        if (a.street !== street) { street = a.street; bets = {}; }
        const inc = a.type === 'fold' || a.type === 'check' ? 0 : a.amount - (bets[a.seat] || 0);
        if (a.type !== 'fold' && a.type !== 'check') bets[a.seat] = a.amount;
        committed += inc;
      }
    }
    let pot = spot.pot - committed;
    const postRaises = postH.filter(a => a.type === 'raise').length;
    let rc = (spot.raiseCount || 0) - postRaises;
    const inHand = new Set(spot.live); for (const a of postH) if (a.type === 'fold') inHand.add(a.seat);
    let street = null, bets = {}, cb = 0;
    for (const a of postH) {
      if (a.street !== street) { street = a.street; bets = {}; cb = 0; }
      const toCall = Math.max(0, cb - (bets[a.seat] || 0));
      const opps = [...inHand].filter(x => x !== a.seat).length;
      (post[a.seat] ||= []).push({ type: a.type, amount: a.amount, street, boardLen: STREET_IDX[street] + 2, opps,
        view: { canCheck: toCall === 0, toCall, pot, cb, rc, canRaise: true, maxTo: Infinity, sb, opps, street } });
      if (a.type === 'fold') inHand.delete(a.seat);
      else if (a.type === 'check') { /* nothing */ }
      else { pot += a.amount - (bets[a.seat] || 0); bets[a.seat] = a.amount; if (a.type === 'raise') { cb = Math.max(cb, a.amount); rc++; } }
    }
  }
  return { pre, post };
}
function actionLik(dist, obs, sb, pot) {
  const tol = Math.max(sb, 0.06 * pot);
  let m = 0, tot = 0;
  for (const d of dist) {
    if (obs.type === 'raise') { if (d.type === 'raise') { tot += d.p; if (Math.abs(d.to - obs.amount) <= tol) m += d.p; } }
    else if (obs.type === 'fold') { if (d.type === 'fold') m += d.p; }
    else if (d.type === 'call' || d.type === 'check') m += d.p;
  }
  if (obs.type === 'raise' && m === 0) m = 0.15 * tot;
  return LIK_FLOOR(m);
}
// -> {pos: entries} for villain seats. entries {n, a, c1, c2, w, cum, total}; also marginals.
function makePosterior(spot, params, prior, readsOn, toyRanges, dead) {
  const seats = spot.live.filter(s => s !== spot.heroSeat);
  const out = {}, marg = {}, trace = {};
  const obs = toyRanges ? { pre: {}, post: {} } : observedActions(spot);
  const allCombos = combosFor(dead);
  for (const seat of seats) {
    const A = [], C1 = [], C2 = [], W = [];
    if (toyRanges) {
      for (const r of toyRanges[seat] || []) {
        const [x, y] = r.cards;
        if (dead.has(x) || dead.has(y) || x === y) continue;
        A.push(-1); C1.push(x); C2.push(y); W.push(r.w);
      }
    } else {
      const rd = readsOn && spot.reads && spot.reads[seat];
      let conf = rd ? rd.conf : 0; if (conf > 1) conf /= 100;
      const pre = obs.pre[seat] || [], post = obs.post[seat] || [];
      const archW = ARCH.map(a => (prior[a] || 0) * (rd ? (rd.archetype === a ? conf : (1 - conf) / 4) : 1));
      // equity per combo per observed postflop action (shared across archetypes)
      const Eact = post.map(o => { const bd = spot.board.slice(0, STREET_IDX[o.street] + 2); equityAll(bd, o.opps); return allCombos.map(([x, y]) => equityVsRandom(bd, o.opps, x, y)); });
      // acc[k][a]: type a's weight after the seat's first k observed actions (preflop, then postflop): which action moved the read
      const acc = Array.from({ length: pre.length + post.length + 1 }, () => new Float64Array(ARCH.length));
      trace[seat] = acc;
      for (let ai = 0; ai < ARCH.length; ai++) {
        if (archW[ai] <= 0) continue;
        const P = params[ARCH[ai]];
        for (let ci = 0; ci < allCombos.length; ci++) {
          const [x, y] = allCombos[ci];
          let w = archW[ai];
          const ch = chen([x, y]);
          acc[0][ai] += w;
          for (let k = 0; k < pre.length; k++) {
            const o = pre[k];
            w *= LIK_FLOOR(preflopProb(P, ch, o.bonus, o, o.type));
            acc[1 + k][ai] += w;
          }
          if (w < 1e-9) continue;
          for (let k = 0; k < post.length; k++) {
            const o = post[k];
            const dist = modelDist(P, Eact[k][ci], { ...o.view, maxTo: 1e9 });
            w *= actionLik(dist, o, spot.sb || Math.round(spot.bb / 2), o.view.pot);
            acc[1 + pre.length + k][ai] += w;
          }
          A.push(ai); C1.push(x); C2.push(y); W.push(w);
        }
      }
    }
    const n = W.length, cum = new Float64Array(n); let tot = 0;
    for (let i = 0; i < n; i++) { tot += W[i]; cum[i] = tot; }
    out[seat] = { n, a: Int8Array.from(A), c1: Int8Array.from(C1), c2: Int8Array.from(C2), w: Float64Array.from(W), cum, total: tot };
    const mg = Object.fromEntries(ARCH.map(a => [a, 0]));
    if (!toyRanges && tot > 0) { for (let i = 0; i < n; i++) mg[ARCH[A[i]]] += W[i] / tot; }
    else for (const a of ARCH) mg[a] = prior[a] || 0;
    marg[seat] = mg;
  }
  return { post: out, marg, trace };
}
function drawEntry(p, rng) {
  const x = rng() * p.total;
  let lo = 0, hi = p.n - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (p.cum[m] < x) lo = m + 1; else hi = m; }
  return lo;
}

// ---------------------------------------------------------------- worlds, villain distributions
// B-256 read-sensitivity: move `d` (0..1, + = they fold more) between call and fold when a villain faces a bet. Forward play only;
// the posterior (what they did before) is never shifted.
function shiftFold(raw, d) {
  if (!d) return raw;
  const f = raw.find(e => e.type === 'fold'), c = raw.find(e => e.type === 'call');
  if (!f || !c) return raw;
  const out = raw.map(e => ({ ...e })), F = out[raw.indexOf(f)], C = out[raw.indexOf(c)];
  const m = d > 0 ? Math.min(d, C.p) : -Math.min(-d, F.p);
  F.p += m; C.p -= m;
  return out;
}
// B-166: big multiway rivers (5+ players) cut the tree: a player facing a bet only calls or folds (his raise chance becomes a call).
function noReraise(raw) {
  let r = 0; for (const e of raw) if (e.type === 'raise') r += e.p;
  if (!r) return raw;
  return raw.filter(e => e.type !== 'raise').map(e => (e.type === 'call' ? { ...e, p: e.p + r } : e));
}
function normalizeEntries(L, entries, sbUnit) {
  // map raw policy entries to legal (type,to) keyed columns; returns Map key -> {type,to,p}
  const m = new Map();
  for (const e of entries) {
    if (!(e.p > 0)) continue;
    let type = e.type === 'bet' ? 'raise' : e.type, to = e.to || 0;
    if (type === 'raise' && !L.canRaise) type = L.canCheck ? 'check' : 'call';
    if (type === 'fold' && L.canCheck) type = 'check';
    if (type === 'call' && L.canCheck) type = 'check';
    if (type === 'check' && !L.canCheck) type = 'call';
    if (type === 'raise') to = Math.max(L.minTo, Math.min(L.maxTo, Math.round(to)));
    const key = type === 'raise' ? 'r' + to : type;
    const cur = m.get(key);
    if (cur) cur.p += e.p; else m.set(key, { type, to: type === 'raise' ? to : 0, p: e.p });
  }
  return m;
}
const boardOf = (ctx, w, st) => {
  const need = STREET_IDX[st.street] + 2; // flop 3, turn 4, river 5
  const b0 = ctx.board0;
  if (b0.length >= need) return b0.slice(0, need);
  return b0.concat(w.runout.slice(0, need - b0.length));
};
function toyView(ctx, st, pos, w, L) {
  return { seat: st.ord[pos], cards: [w.c1[pos], w.c2[pos]], board: boardOf(ctx, w, st), pot: totalPot(st), toCall: L.toCall,
    currentBet: st.cb, raiseCount: st.rc, street: st.street, opps: liveCount(st) - 1, history: (st.hist || []).slice(),
    canCheck: L.canCheck, canRaise: L.canRaise, minTo: L.minTo, maxTo: L.maxTo, stack: st.stk[pos], bb: st.bb };
}
// one world's villain distribution at a node -> Map key -> {type,to,p}
function worldDist(ctx, st, pos, w, L) {
  if (ctx.policy) {
    const raw = ctx.policy(toyView(ctx, st, pos, w, L)) || [];
    let tot = 0; for (const e of raw) tot += e.p;
    return normalizeEntries(L, raw.map(e => ({ ...e, p: e.p / (tot || 1) })));
  }
  const opps = liveCount(st) - 1;
  const E = equityVsRandom(boardOf(ctx, w, st), opps, w.c1[pos], w.c2[pos]);
  const P = ctx.params[ARCH[w.arch[pos]]];
  const raw = modelDist(P, E, { canCheck: L.canCheck, toCall: L.toCall, pot: totalPot(st), cb: st.cb, rc: st.rc, canRaise: L.canRaise, maxTo: L.maxTo, sb: st.sb, opps, street: st.street });
  return normalizeEntries(L, ctx.foldShift ? shiftFold(raw, ctx.foldShift) : raw);
}
function sampleWorld(ctx, rng, deal = -1) { // deal >= 0: the flop's turn card is the deal-th of the shuffled deck
  const { m, h } = ctx.st;
  const w = { arch: new Int8Array(m), c1: new Int8Array(m), c2: new Int8Array(m), runout: [] };
  w.c1[h] = ctx.spot.hero[0]; w.c2[h] = ctx.spot.hero[1];
  const used = new Set(ctx.dead);
  for (let pos = 0; pos < m; pos++) {
    if (pos === h) continue;
    const p = ctx.post[ctx.st.ord[pos]];
    let tries = 0, i;
    do { i = drawEntry(p, rng); tries++; } while ((used.has(p.c1[i]) || used.has(p.c2[i])) && tries < 60);
    if (used.has(p.c1[i]) || used.has(p.c2[i])) { // fall back: first compatible entry
      i = -1; for (let k = 0; k < p.n; k++) if (!used.has(p.c1[k]) && !used.has(p.c2[k])) { i = k; break; }
      if (i < 0) return null;
    }
    w.arch[pos] = p.a[i]; w.c1[pos] = p.c1[i]; w.c2[pos] = p.c2[i];
    used.add(p.c1[i]); used.add(p.c2[i]);
  }
  const need = 5 - ctx.board0.length;
  if (need > 0) {
    const rest = []; for (let c = 0; c < 52; c++) if (!used.has(c)) rest.push(c);
    if (need === 2 && ctx.turnDeck) { // flop: the worlds go through every turn card in a shuffled order (gauge v26-turncards); a card in someone's hand passes to the next
      const T = ctx.turnDeck, s = Math.floor(rng() * T.length);
      let q = deal < 0 ? s : deal % T.length; while (used.has(T[q])) q = (q + 1) % T.length;
      const t = T[q]; w.runout.push(t); used.add(t); rest.splice(rest.indexOf(t), 1);
    }
    for (let k = w.runout.length; k < need; k++) { const kk = k - w.runout.length; const j = kk + Math.floor(rng() * (rest.length - kk)); [rest[kk], rest[j]] = [rest[j], rest[kk]]; w.runout.push(rest[kk]); }
  }
  return w;
}
// all (joint) worlds for a river spot when small enough; null if too many
const ENUM_MAX = 6000;
function enumerateWorlds(ctx) {
  const { m, h } = ctx.st;
  const vp = []; for (let pos = 0; pos < m; pos++) if (pos !== h) vp.push(pos);
  const posts = vp.map(pos => ctx.post[ctx.st.ord[pos]]);
  let size = 1; for (const p of posts) size *= p.n;
  if (size > 4e5) return null;
  const list = [];
  const rec = (k, used, wt, pick) => {
    if (list.length > ENUM_MAX) return;
    if (k === vp.length) { list.push({ pick: pick.slice(), wt }); return; }
    const p = posts[k];
    for (let i = 0; i < p.n; i++) {
      if (used.has(p.c1[i]) || used.has(p.c2[i])) continue;
      used.add(p.c1[i]); used.add(p.c2[i]); pick.push(i);
      rec(k + 1, used, wt * p.w[i] / p.total, pick);
      pick.pop(); used.delete(p.c1[i]); used.delete(p.c2[i]);
    }
  };
  rec(0, new Set(ctx.dead), 1, []);
  if (list.length > ENUM_MAX) return null;
  const tot = list.reduce((a, b) => a + b.wt, 0);
  const prune = tot * 1e-7; // drop negligible worlds
  const keep = list.filter(x => x.wt > prune);
  const ktot = keep.reduce((a, b) => a + b.wt, 0);
  const N = keep.length;
  const W = new Float64Array(N), arch = new Int8Array(N * m), c1 = new Int8Array(N * m), c2 = new Int8Array(N * m);
  keep.forEach((x, wi) => {
    W[wi] = x.wt / ktot;
    c1[wi * m + h] = ctx.spot.hero[0]; c2[wi * m + h] = ctx.spot.hero[1];
    vp.forEach((pos, k) => { const p = posts[k], i = x.pick[k]; arch[wi * m + pos] = p.a[i]; c1[wi * m + pos] = p.c1[i]; c2[wi * m + pos] = p.c2[i]; });
  });
  return { N, W, arch, c1, c2, enumerated: true };
}
function packWorlds(ctx, list) { // sampled worlds -> struct of arrays, equal weights
  const { m } = ctx.st, N = list.length;
  const arch = new Int8Array(N * m), c1 = new Int8Array(N * m), c2 = new Int8Array(N * m), W = new Float64Array(N).fill(1 / N);
  list.forEach((w, wi) => { for (let p = 0; p < m; p++) { arch[wi * m + p] = w.arch[p]; c1[wi * m + p] = w.c1[p]; c2[wi * m + p] = w.c2[p]; } });
  return { N, W, arch, c1, c2, enumerated: false };
}

// ---------------------------------------------------------------- exact river tree (weights carried, hero replies by info set)
function riverScores(ctx, wd) {
  const { m } = ctx.st, b = ctx.board0, sc = new Int32Array(wd.N * m);
  for (let wi = 0; wi < wd.N; wi++) for (let p = 0; p < m; p++) sc[wi * m + p] = evalHand([wd.c1[wi * m + p], wd.c2[wi * m + p], b[0], b[1], b[2], b[3], b[4]]);
  return sc;
}
function nodeDists(ctx, wd, st, pos) {
  const { m } = st, N = wd.N, L = legalAt(st, pos);
  const cols = new Map(), P = [], keys = [];
  const memo = new Map();
  const opps = liveCount(st) - 1;
  const eMemo = ctx.eMemo || (ctx.eMemo = new Map());
  for (let wi = 0; wi < N; wi++) {
    let ent;
    if (ctx.policy) {
      ent = worldDist(ctx, st, pos, { arch: wd.arch.subarray(wi * m, wi * m + m), c1: wd.c1.subarray(wi * m, wi * m + m), c2: wd.c2.subarray(wi * m, wi * m + m), runout: [] }, L);
    } else {
      const a = wd.arch[wi * m + pos], x = wd.c1[wi * m + pos], y = wd.c2[wi * m + pos];
      const ek = (x * 52 + y) * 8 + opps;
      let E = eMemo.get(ek);
      if (E === undefined) { E = equityVsRandom(ctx.board0, opps, x, y); eMemo.set(ek, E); }
      const key = a * 4096 + Math.round(E * 1000);
      ent = memo.get(key);
      if (!ent) {
        const raw = modelDist(ctx.params[ARCH[a]], E, { canCheck: L.canCheck, toCall: L.toCall, pot: totalPot(st), cb: st.cb, rc: st.rc, canRaise: L.canRaise, maxTo: L.maxTo, sb: st.sb, opps, street: st.street });
        let r1 = ctx.foldShift ? shiftFold(raw, ctx.foldShift) : raw;
        if (ctx.cut && !L.canCheck) r1 = noReraise(r1);
        ent = normalizeEntries(L, r1); memo.set(key, ent);
      }
    }
    for (const [k, e] of ent) {
      let ci = cols.get(k);
      if (ci === undefined) { ci = P.length; cols.set(k, ci); P.push(new Float64Array(N)); keys.push({ type: e.type, to: e.to }); }
      P[ci][wi] = e.p;
    }
  }
  return { keys, P };
}
function heroLaterOptions(st) {
  const L = legalAt(st, st.h);
  return L.canCheck ? [{ type: 'check' }] : [{ type: 'fold' }, { type: 'call' }];
}
// returns Float64Array(N) of hero net chips per world, conditional on world
const TREE_WORK_MAX = 1.5e6; // B-166: world x node visits before a river answer switches to the cut tree
function evalTree(ctx, wd, sc, st, R) {
  const N = wd.N, m = st.m;
  if (ctx.workMax && (ctx.work += N) > ctx.workMax) throw new Error('river-tree-budget');
  if (st.term) {
    const V = new Float64Array(N), plan = settlePlan(st, ctx.rake);
    if (plan.fixed !== undefined) { V.fill(plan.fixed); return V; }
    for (let wi = 0; wi < N; wi++) V[wi] = settleWith(plan, (j) => sc[wi * m + j]);
    return V;
  }
  const pos = st.toAct;
  if (pos === st.h) {
    const opts = heroLaterOptions(st);
    if (opts.length === 1) return evalTree(ctx, wd, sc, actAt(st, pos, opts[0].type), R);
    let bestV = null, bestS = -Infinity;
    for (const o of opts) {
      const V = evalTree(ctx, wd, sc, actAt(st, pos, o.type), R);
      let s = 0; for (let wi = 0; wi < N; wi++) s += R[wi] * V[wi];
      if (s > bestS + 1e-12) { bestS = s; bestV = V; }
    }
    return bestV;
  }
  const { keys, P } = nodeDists(ctx, wd, st, pos);
  const V = new Float64Array(N);
  for (let k = 0; k < keys.length; k++) {
    const Rk = new Float64Array(N); let tot = 0;
    for (let wi = 0; wi < N; wi++) { Rk[wi] = R[wi] * P[k][wi]; tot += Rk[wi]; }
    const pk = P[k];
    let any = false; for (let wi = 0; wi < N; wi++) if (pk[wi] > 0) { any = true; break; }
    if (!any) continue;
    const child = tot > 0 ? evalTree(ctx, wd, sc, actAt(st, pos, keys[k].type, keys[k].to), Rk) : evalTree(ctx, wd, sc, actAt(st, pos, keys[k].type, keys[k].to), R);
    for (let wi = 0; wi < N; wi++) V[wi] += pk[wi] * child[wi];
  }
  return V;
}

// ---------------------------------------------------------------- flop/turn rollouts (hero later = heroLook, one step ahead)
const CONTINUATION_RULE = 'After this choice I assume you play on like this: when they bet, you call or fold by how often your hand would win by the river against the hands that bet like that, compared with the price of the call; you bet about two thirds of the pot when you are well ahead; with a draw against one or two players you bet it too (a rough credit for semi-bluffs). Their moves are drawn from our model of how this table plays.';
const CONTINUATION_ROLL = 'After this choice I assume you keep playing well: each time it is your turn again, you take the play worth the most (fold, call, check, or a small, medium or big bet or raise) against the hands that would have played this way. Their moves are drawn from our model of how this table plays.';
const CONTINUATION_RIVER_CUT = 'On the river I work out your reply to each of their possible moves by what it is worth against the hands they could hold. With this many players I shorten it: once someone bets, the others only call or fold.';
const CONTINUATION_TURN = 'I go through every river card and every hand they could hold, and each time it is your turn again I take the play worth the most, so the numbers already include your later bets, calls and folds.';
const CONTINUATION_RIVER = 'On the river I work out your reply to each of their possible moves by what it is worth against the hands they could hold, so the numbers already include your later calls and folds.';
function heroQ(ctx, w, st) { // hero win share vs the posterior (pseudo hands), cached per board+live set
  const b = boardOf(ctx, w, st), { m, h } = st;
  let mask = 0; for (let j = 0; j < m; j++) if (j !== h && !st.folded[j]) mask |= 1 << j;
  const key = boardKey(b) + '|' + mask;
  let q = ctx.qCache.get(key);
  if (q !== undefined) return q;
  const bs = new Set(b); bs.add(ctx.spot.hero[0]); bs.add(ctx.spot.hero[1]);
  const mine = evalHand([ctx.spot.hero[0], ctx.spot.hero[1], ...b]);
  let sum = 0, cnt = 0;
  for (const pw of ctx.pseudo) {
    let ok = true; for (let j = 0; j < m && ok; j++) if ((mask >> j) & 1) if (bs.has(pw.c1[j]) || bs.has(pw.c2[j])) ok = false;
    if (!ok) continue;
    let best = true, ties = 1;
    for (let j = 0; j < m; j++) if ((mask >> j) & 1) {
      const v = evalHand([pw.c1[j], pw.c2[j], ...b]);
      if (v > mine) { best = false; break; } if (v === mine) ties++;
    }
    cnt++; if (best) sum += 1 / ties;
  }
  q = cnt ? sum / cnt : 0.5;
  ctx.qCache.set(key, q);
  return q;
}
// HEAL/W1-POOL (B-192, B-259): hero's later decisions in flop/turn rollouts.
// heroView = hero's standing against the posterior's pseudo hands, updated for what the villains did AFTER this decision:
//   each later bet/raise by a seat re-weights that seat's pseudo hands by how strong they are among that seat's pseudo hands on the
//   board it was made on (weight = stab rate + (1 - stab rate) * rank^2; for a raise the stab rate is 0.4 x). Before this, a later bet
//   changed nothing, so hero called it with the hands he held at the root and checks were priced far below a check-fold (B-192:
//   check -9.8 BB in a 5-way pot). ASSUMPTION: a rough, rank-based stand-in for the model's own bet chances, stated in CONTINUATION_ROLL.
//   q  = share of the pot hero wins with the board as it is now (made hands only)
//   eq = share he wins once the board is complete (draws count): each pseudo hand gets its own completion from a fixed shuffled deck.
const SEMI = { minEq: 0.3, minGain: 0.12, maxOpps: 2 }; // B-259 semi-bluff credit: checked to, a draw (eq - q >= 0.12, eq >= 0.3), 1-2 opponents
const HAND7 = new Int32Array(7);
const score2 = (c1, c2, b, n = b.length) => { HAND7[0] = c1; HAND7[1] = c2; for (let i = 0; i < n; i++) HAND7[i + 2] = b[i]; return evalCards(HAND7, n + 2); };
function heroView(ctx, w, st, agg) {
  const b = boardOf(ctx, w, st), { m, h } = st;
  let mask = 0; for (let j = 0; j < m; j++) if (j !== h && !st.folded[j]) mask |= 1 << j;
  const live = agg ? agg.filter(a => (mask >> a.pos) & 1) : [];
  const key = boardKey(b) + '|' + mask + '|' + live.map(a => a.pos + a.kind + a.len).join(',');
  let v = ctx.vCache.get(key);
  if (v) return v;
  const hero = ctx.spot.hero, P = ctx.pseudo, wt = new Float64Array(P.length).fill(1), ok = new Uint8Array(P.length), seats = [];
  for (let j = 0; j < m; j++) if ((mask >> j) & 1) seats.push(j);
  let bl = maskLo(hero[0]) | maskLo(hero[1]), bh = maskHi(hero[0]) | maskHi(hero[1]); for (const c of b) { bl |= maskLo(c); bh |= maskHi(c); }
  const PL = new Int32Array(P.length), PH = new Int32Array(P.length); // the cards each pseudo hand's live seats hold, as bits
  for (let k = 0; k < P.length; k++) {
    const pw = P[k]; for (const j of seats) { PL[k] |= maskLo(pw.c1[j]) | maskLo(pw.c2[j]); PH[k] |= maskHi(pw.c1[j]) | maskHi(pw.c2[j]); }
    ok[k] = (PL[k] & bl) || (PH[k] & bh) ? 0 : 1;
  }
  for (const a of live) { // re-weight by each later bet/raise: rank of the seat's pseudo hand on the board it was made on
    const sc = new Float64Array(P.length), idx = [];
    for (let k = 0; k < P.length; k++) if (ok[k]) { sc[k] = score2(P[k].c1[a.pos], P[k].c2[a.pos], b, Math.min(a.len, b.length)); idx.push(k); }
    if (idx.length < 2) continue;
    const sorted = idx.map(k => sc[k]).sort((x, y) => x - y);
    for (const k of idx) {
      const lo = lowerBound(sorted, sc[k]), hi = upperBound(sorted, sc[k]);
      const r = ((lo + hi - 1) / 2) / (sorted.length - 1);
      const P0 = ctx.params[ARCH[P[k].arch[a.pos]]] || {};
      const st0 = bluffOf(P0, STREET_NAMES[a.len - 2] || 'river') || 0.05;
      const stab = Math.min(0.9, a.kind === 'raise' ? 0.4 * st0 : st0);
      wt[k] *= stab + (1 - stab) * r * r;
    }
  }
  const mine = score2(hero[0], hero[1], b), need = 5 - b.length, deck = ctx.fillDeck, full = b.concat([0, 0]).slice(0, 5);
  let sq = 0, se = 0, tw = 0;
  for (let k = 0; k < P.length; k++) {
    if (!ok[k] || !(wt[k] > 0)) continue;
    const pw = P[k];
    let best = true, ties = 1;
    for (const j of seats) { const x = score2(pw.c1[j], pw.c2[j], b); if (x > mine) { best = false; break; } if (x === mine) ties++; }
    const qk = best ? 1 / ties : 0;
    let ek = qk;
    if (need > 0) {
      const ul = bl | PL[k], uh = bh | PH[k], off = (k * 7) % deck.length; let f = b.length;
      for (let t = 0; t < deck.length && f < 5; t++) { const c = deck[(off + t) % deck.length]; if (!((ul & maskLo(c)) | (uh & maskHi(c)))) full[f++] = c; }
      const me = score2(hero[0], hero[1], full);
      let bst = true, tie = 1;
      for (const j of seats) { const x = score2(pw.c1[j], pw.c2[j], full); if (x > me) { bst = false; break; } if (x === me) tie++; }
      ek = bst ? 1 / tie : 0;
    }
    sq += wt[k] * qk; se += wt[k] * ek; tw += wt[k];
  }
  v = tw > 0 ? { q: sq / tw, eq: se / tw } : { q: 0.5, eq: 0.5 };
  ctx.vCache.set(key, v);
  return v;
}
function heroHeuristic(ctx, w, st, agg) {
  const L = legalAt(st, st.h), pot = totalPot(st);
  const n = liveCount(st) - 1, base = 1 / (n + 1), vT = base + 0.3 * (1 - base);
  if (ctx.oldCont) { // pre-HEAL continuation (kept for before/after comparisons only: opts.oldContinuation)
    const q = heroQ(ctx, w, st);
    if (L.canCheck) return q >= vT && L.canRaise ? { type: 'raise', to: roundTo(Math.min(pot * 0.66, L.maxTo), st.sb) } : { type: 'check' };
    const po = L.toCall / (pot + L.toCall);
    return { type: q - (st.heroAgg ? 0.12 : 0) > po + 0.02 ? 'call' : 'fold' };
  }
  const { q, eq } = heroView(ctx, w, st, agg);
  if (L.canCheck) {
    if (q >= vT && L.canRaise) return { type: 'raise', to: roundTo(Math.min(pot * 0.66, L.maxTo), st.sb) };
    if (st.street !== 'river' && L.canRaise && n <= SEMI.maxOpps && eq >= SEMI.minEq && eq - q >= SEMI.minGain) return { type: 'raise', to: roundTo(Math.min(pot * 0.66, L.maxTo), st.sb), semi: true };
    return { type: 'check' };
  }
  const po = L.toCall / (pot + L.toCall);
  const adj = eq - (st.heroAgg ? 0.04 : 0); // later raises already move eq (heroView); a small extra margin after his own bet is raised
  return { type: adj > po + 0.02 ? 'call' : 'fold' };
}
// Gauge v24-onepair (2026-12-25): his later decisions look one step ahead. The fixed rule above never raised a bet and re-read their hands by a
// rank shortcut, so after a call or a check he won up to 10 BB less than the coach's own later picks do, and every bet or raise looked too good
// beside them. Now: (1) the pseudo hands are re-weighted by the bots' own chance of each action taken since (the same formulas as the read at the
// root; one-opponent win chance to the power of the opponents, for speed); (2) every option (fold, call, check, a third / two thirds / full pot,
// 2.5x, all-in when short) is priced against those hands: each opponent folds or continues by the model, then the hand is shown down.
// Only where it was measured: one-pair hands (gauge v24: 'strong' and 'medium'). With a very strong hand or with air and several players in, it says to
// check more than the sourced claims do (M1, M4, C5), most likely because the bots bet too often when checked to; those keep the fixed rule until
// that is measured. opts.lookAll: every hand (tools only).
export const lookScope = (spot) => { const c = legacyClassOf(spot.hero, spot.board); return c === 'strong' || c === 'medium'; };
const LOOK_BETS = [0.33, 0.66, 1];
// per board: which pseudo hands fit it, their one-opponent win chance (filled when asked) and who wins at the end (a turn or flop board is run out
// from the fixed shuffled deck). Kept for the whole answer.
function lookBoard(ctx, b) {
  const key = boardKey(b); let t = ctx.lookCache.get(key); if (t) return t;
  const { m, h } = ctx.st, P = ctx.pseudo, hero = ctx.spot.hero, bs = new Set([...b, ...hero]), need = 5 - b.length, deck = ctx.fillDeck;
  t = { ok: new Uint8Array(P.length), win: new Float32Array(P.length * m), E: new Float32Array(P.length * m).fill(-1) };
  let mine = need ? 0 : score2(hero[0], hero[1], b);
  for (let k = 0; k < P.length; k++) {
    const pw = P[k]; let ok = 1; for (let j = 0; j < m; j++) if (j !== h && (bs.has(pw.c1[j]) || bs.has(pw.c2[j]))) { ok = 0; break; }
    if (!ok) continue; t.ok[k] = 1;
    let full = b;
    if (need) { full = b.slice(); for (let q = 0, off = (k * 7) % deck.length; q < deck.length && full.length < 5; q++) { const c = deck[(off + q) % deck.length]; let used = bs.has(c); for (let j = 0; j < m && !used; j++) if (j !== h && (pw.c1[j] === c || pw.c2[j] === c)) used = true; if (!used) full.push(c); }
      mine = score2(hero[0], hero[1], full); }
    for (let j = 0; j < m; j++) if (j !== h) { const x = score2(pw.c1[j], pw.c2[j], full); t.win[k * m + j] = x > mine ? 0 : x === mine ? 0.5 : 1; }
  }
  cacheSet(ctx.lookCache, key, t, 4000); return t;
}
const lookE = (ctx, t, b, k, j, n) => { const i = k * ctx.st.m + j; let e = t.E[i]; if (e < 0) e = t.E[i] = equityVsRandom(b, 1, ctx.pseudo[k].c1[j], ctx.pseudo[k].c2[j]); return n === 1 ? e : Math.pow(e, n); };
// modelDist's chances of raise / call or check / fold, with a normal curve in place of its sums (the look-ahead asks thousands of times)
function lookAct(P, E, v) {
  const sd = Math.sqrt(E * (1 - E) / SIMS + P.noise * P.noise / 12) || 1e-9, over = (t) => Phi((E - t) / sd), base = 1 / (v.opps + 1);
  if (v.canCheck) { if (!v.canRaise) return [0, 1, 0]; const pV = over(base + 0.25 * (1 - base)), c = Math.min(1, 0.45 + P.aggr * 0.5), bl = Math.min(1, bluffOf(P, v.street)), r = pV * Math.max(c, bl) + (1 - pV) * bl; return [r, 1 - r, 0]; }
  const riv = v.street === 'river', raiseT = Math.max(base + 0.5 * (1 - base), riv && P.rraise != null ? P.rraise : 0), raiseOK = v.canRaise && v.rc < 4;
  const cT = (v.toCall / (v.pot + v.toCall) + (riv && P.fcutR != null ? P.fcutR : v.street !== 'flop' && P.fcutL != null ? P.fcutL : (P.fcut || 0))) / P.stick, w = callExp(P, v.opps), cTe = w === 1 || cT <= 0 ? cT : Math.pow(cT, 1 / w);
  const pR = raiseOK ? P.aggr * over(raiseT) : 0, pC = Math.max(0, over(cTe) - (raiseOK ? P.aggr * over(Math.max(raiseT, cTe)) : 0)), q0 = Math.max(0, 1 - pR - pC), pB = v.canRaise && v.rc < 3 ? q0 * raiseBluffOf(P, v.street) : 0;
  return [pR + pB, pC, q0 - pB];
}
function lookHands(ctx, w, st, obs) { // the pseudo hands still possible, weighted by the bots' chance of what they did since
  const b = boardOf(ctx, w, st), { m, h } = st, P = ctx.pseudo, now = lookBoard(ctx, b), opp = []; for (let j = 0; j < m; j++) if (j !== h && !st.folded[j]) opp.push(j);
  const seen = obs.filter(o => !st.folded[o.pos]).map(o => { const bd = b.length === o.len ? b : b.slice(0, o.len); return { o, bd, t: b.length === o.len ? now : lookBoard(ctx, bd) }; });
  const hands = []; let tw = 0;
  for (let k = 0; k < P.length; k++) {
    if (!now.ok[k]) continue; let wt = 1;
    for (const { o, bd, t } of seen) { const a = lookAct(ctx.params[ARCH[P[k].arch[o.pos]]], lookE(ctx, t, bd, k, o.pos, o.v.opps), o.v); wt *= LIK_FLOOR(o.type === 'raise' ? a[0] : a[1]); }
    hands.push({ k, wt }); tw += wt;
  }
  return { b, now, opp, hands: hands.filter(x => (x.wt /= tw) > 0.004) };
}
function heroLook(ctx, w, st, obs) {
  const L = legalAt(st, st.h), pot = totalPot(st), h = st.h, m = st.m, { b, now, opp, hands } = lookHands(ctx, w, st, obs);
  if (!hands.length) return { type: L.canCheck ? 'check' : 'fold' };
  const rk = (x) => (ctx.rake ? Math.min(ctx.rake.pct * x, ctx.rake.capBB * st.bb) : 0);
  let share = 0; for (const x of hands) { let p = x.wt; for (const j of opp) p *= now.win[x.k * m + j]; share += p; }
  let best = L.canCheck ? { type: 'check' } : { type: 'fold' }, top = L.canCheck ? share * (pot - rk(pot)) : 0;
  if (!L.canCheck) { const v = share * (pot + L.toCall - rk(pot + L.toCall)) - L.toCall; if (v > top) { top = v; best = { type: 'call' }; } }
  if (!L.canRaise) return best;
  const tos = new Set(), add = (t) => tos.add(Math.max(L.minTo, Math.min(L.maxTo, roundTo(t, st.sb))));
  if (L.canCheck) for (const f of LOOK_BETS) add(pot * f); else add(st.cb * 2.5);
  if (L.maxTo <= pot * 1.5) add(L.maxTo);
  const n = opp.length;
  for (const to of tos) {
    const put = to - st.bets[h]; let ev = 0;
    for (const x of hands) {
      const pw = ctx.pseudo[x.k]; let win = 1, more = 0;
      for (let i = 0; i < n; i++) { const j = opp[i], due = Math.min(to - st.bets[j], st.stk[j]); let f = 0;
        const wj = now.win[x.k * m + j];
        if (!st.allin[j] && due > 0) f = lookAct(ctx.params[ARCH[pw.arch[j]]], lookE(ctx, now, b, x.k, j, n), { canCheck: false, toCall: due, pot: pot + put, rc: st.rc + 1, canRaise: st.stk[j] > due, opps: n, street: st.street })[2];
        const s = f + (1 - f) * wj;
        more = more * s + win * (1 - f) * wj * due; win *= s; }
      ev += x.wt * (win * (pot - rk(pot + put)) + more - (1 - win) * put);
    }
    if (ev > top) { top = ev; best = { type: 'raise', to }; }
  }
  return best;
}
function playOut(ctx, w, st0, first, rng) {
  let st = actAt(st0, st0.h, first.type, first.to);
  let guard = 0;
  const agg = [], obs = [], look = !ctx.policy && !ctx.toy && !ctx.oldRule;
  while (!st.term && guard++ < 60) {
    const pos = st.toAct;
    if (pos === st.h) { const a = look ? heroLook(ctx, w, st, obs) : heroHeuristic(ctx, w, st, agg); st = actAt(st, pos, a.type, a.to); continue; }
    const L = legalAt(st, pos);
    const ent = [...worldDist(ctx, st, pos, w, L).values()];
    let u = rng(), pick = ent[ent.length - 1];
    for (const e of ent) { u -= e.p; if (u < 0) { pick = e; break; } }
    if (look) { if (pick.type !== 'fold') obs.push({ pos, type: pick.type, len: STREET_IDX[st.street] + 2, v: { canCheck: L.canCheck, toCall: L.toCall, pot: totalPot(st), cb: st.cb, rc: st.rc, canRaise: L.canRaise, maxTo: L.maxTo, sb: st.sb, opps: liveCount(st) - 1, street: st.street } }); }
    else if (pick.type === 'raise') agg.push({ pos, kind: L.canCheck ? 'bet' : 'raise', len: STREET_IDX[st.street] + 2 });
    st = actAt(st, pos, pick.type, pick.to);
  }
  const b = ctx.board0.concat(w.runout);
  const sc = []; for (let j = 0; j < st.m; j++) sc.push(st.folded[j] ? -1 : score2(w.c1[j], w.c2[j], b));
  return settle(st, ctx.rake, (j) => sc[j]);
}

// ---------------------------------------------------------------- hero options
function rootOptions(st, spot) {
  const L = legalAt(st, st.h), pot = totalPot(st), bb = st.bb;
  const fmt = (x) => String(Math.round(x * 10) / 10);
  const opts = [];
  const lim = (to) => Math.max(L.minTo, Math.min(L.maxTo, Math.round(to)));
  const seen = new Set();
  const add = (o) => { const k = o.type + (o.to || 0); if (seen.has(k)) return; seen.add(k); opts.push(o); };
  if (L.canCheck) {
    add({ key: 'check', label: 'Check', type: 'check', to: 0 });
    if (L.canRaise) {
      for (const f of [0.33, 0.66, 1]) {
        const to = lim(pot * f); if (to >= L.maxTo) continue;
        add({ key: 'bet:' + fmt(to / bb), label: `Bet ${fmt(to / bb)} BB (${Math.round(100 * to / pot)}% pot)`, type: 'raise', to });
      }
      if (L.maxTo <= pot * 1.5 || L.maxTo <= pot * 1.01) add({ key: 'bet:' + fmt(L.maxTo / bb), label: `All-in ${fmt(L.maxTo / bb)} BB`, type: 'raise', to: L.maxTo });
    }
  } else {
    add({ key: 'fold', label: 'Fold', type: 'fold', to: 0 });
    add({ key: 'call', label: `Call ${fmt(L.toCall / bb)} BB`, type: 'call', to: 0 });
    if (L.canRaise) {
      for (const f of [2.5, 3.5]) {
        const to = lim(st.cb * f); if (to >= L.maxTo) continue;
        add({ key: 'raise:' + fmt(to / bb), label: `Raise to ${fmt(to / bb)} BB`, type: 'raise', to });
      }
      if (L.maxTo <= st.cb * 4 + pot || L.maxTo <= pot * 1.5) add({ key: 'raise:' + fmt(L.maxTo / bb), label: `All-in ${fmt(L.maxTo / bb)} BB`, type: 'raise', to: L.maxTo });
    }
  }
  return opts;
}

// ---------------------------------------------------------------- heads-up turns, worked out in full (DECISIONS D10, E011, gauge v31-exactturn)
// One opponent and one card to come is small enough to price without dealing: every hand and type the read leaves him, every river card, every play the
// bots' formula makes, and at each of his later decisions the play worth most against what is still possible (menu: rootOptions, minus the 3.5x raise; no
// raise after the third on a street). modelDist's own sums, regrouped so one node costs a pass over the hands: pGreater is linear between two edges, so two
// running totals per win chance give it in one step.
const CUMS = new Map(); // win chance (as pmfFor rounds it) -> running totals of its 160-deal estimate
function cumFor(E) {
  const key = Math.round(E * 2000); let c = CUMS.get(key); if (c) return c;
  const { k0, pm } = pmfFor(E), n = pm.length, P0 = new Float64Array(n + 1), P1 = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) { P0[i + 1] = P0[i] + pm[i]; P1[i + 1] = P1[i] + pm[i] * (k0 + i) / SIMS; }
  CUMS.set(key, c = { k0, n, P0, P1 }); return c;
}
function overT(c, noise, t) { // = pGreater
  const lo = t - noise / 2, hi = t + noise / 2, at = (x) => Math.max(0, Math.min(c.n, x - c.k0));
  if (!(noise > 0)) { const i = at(Math.floor(t * SIMS + 1e-9) + 1); return c.P0[c.n] - c.P0[i]; }
  const a = at(Math.ceil(lo * SIMS)), b = Math.max(a, at(Math.ceil(hi * SIMS)));
  return c.P0[c.n] - c.P0[b] + ((c.P1[b] - c.P1[a]) - lo * (c.P0[b] - c.P0[a])) / noise;
}
const EXACT_RAISES = 3, TOO_LONG = new Error('turn-too-long');
export const FULL_MS = 5000; // live: past this the turn is dealt instead (a small pot with deep stacks); stored answers have no clock
export const turnInFull = (spot, opts = {}) => spot.street === 'turn' && spot.live.length === 2 && spot.board.length === 4 && !opts.villainRanges && opts.inFull !== false;
function* exactTurn(ctx, options, until = Infinity) { // -> value of each option in chips; null when the clock (live answers only) runs out first
  const { spot } = ctx, st0 = { ...ctx.st }, h = st0.h, v = 1 - h, p = ctx.post[st0.ord[v]], hero = spot.hero, d = ctx.foldShift || 0;
  // worlds sorted by type; one entry per (type, hand)
  const keep = []; for (let i = 0; i < p.n; i++) if (p.w[i] > p.total * 1e-6) keep.push(i);
  keep.sort((x, y) => p.a[x] - p.a[y]);
  const N = keep.length, A = Int8Array.from(keep, i => p.a[i]), C1 = Int8Array.from(keep, i => p.c1[i]), C2 = Int8Array.from(keep, i => p.c2[i]), W = Float64Array.from(keep, i => p.w[i]);
  { let t = 0; for (const x of W) t += x; for (let i = 0; i < N; i++) W[i] /= t; }
  const sc = new Int32Array(N), R = [];
  for (let c = 0; c < 52; c++) if (!ctx.dead.has(c)) {
    const b = [...spot.board, c], mine = score2(hero[0], hero[1], b), cmp = new Int8Array(N), ok = new Uint8Array(N); scoreHands(b, C1, C2, N, sc);
    for (let i = 0; i < N; i++) { cmp[i] = mine > sc[i] ? 2 : mine === sc[i] ? 1 : 0; ok[i] = C1[i] === c || C2[i] === c ? 0 : 1; }
    R.push({ b, cmp, ok, eq: null });
  }
  const share = 1 / 44, eqOf = (b, ok) => { const E = equityAll4(b), t = E ? null : riverTable(b), out = new Array(N); for (let i = 0; i < N; i++) out[i] = !ok || ok[i] ? cumFor(E ? E[C1[i] * 52 + C2[i]] : eRiverT(t, 1, C1[i], C2[i])) : null; return out; }; // the river's table is looked up once, not once a hand
  const turnEq = eqOf(spot.board, null);
  const show = (st) => { const plan = settlePlan(st, ctx.rake); return [0, 1, 2].map(s => settleWith(plan, (j) => (j === h ? s : 1))); };
  const menu = (st) => { const L = legalAt(st, h); return st.rc - st.base >= EXACT_RAISES || !L.canRaise ? (L.canCheck ? [{ type: 'check' }] : [{ type: 'fold' }, { type: 'call' }]) : rootOptions(st, spot).filter(o => o.type !== 'raise' || L.canCheck || o.to !== Math.round(st.cb * 3.5)); };
  const free = [], take = () => (free.pop() || new Float64Array(N)).fill(0);
  function dists(st, Q, eq) { // the opponent's plays here: [{ type, to, p }]
    const L = legalAt(st, v), pot = totalPot(st), street = st.street, cols = new Map(), raiseTo = (x) => Math.max(L.minTo, Math.min(L.maxTo, Math.round(roundTo(Math.min(x, L.maxTo), st.sb))));
    const col = (type, to = 0) => { const k = type === 'raise' ? to : type; let c = cols.get(k); if (!c) cols.set(k, c = { type, to, p: take(), any: 0 }); return c; };
    let a = -1, P, f = null;
    for (let i = 0; i < N; i++) {
      if (!(Q[i] > 0)) continue;
      if (A[i] !== a) { a = A[i]; P = ctx.params[ARCH[a]];
        if (L.canCheck) { const c = Math.min(1, 0.45 + P.aggr * 0.5), bl = bluffOf(P, street); f = { c, over: Math.max(0, bl - c), bl: Math.min(1, bl), like: bluffSizedLikeValue(P, street), S: SIZE_BINS.map(x => col('raise', raiseTo(pot * x))), half: null, chk: col('check') }; if (!f.like) f.half = col('raise', raiseTo(pot * 0.5)); }
        else { const riv = street === 'river', po = L.toCall / (pot + L.toCall), ok = L.canRaise && st.rc < 4, cT = (po + (riv && P.fcutR != null ? P.fcutR : P.fcutL != null ? P.fcutL : (P.fcut || 0))) / P.stick;
          f = { ok, tr: Math.max(0.75, riv && P.rraise != null ? P.rraise : 0), cT: (() => { const w = callExp(P, 1); return w === 1 || cT <= 0 ? cT : Math.pow(cT, 1 / w); })(), br: L.canRaise && st.rc < 3 ? raiseBluffOf(P, street) : 0, call: col('call'), fold: col('fold'), R1: L.canRaise ? col('raise', raiseTo(st.cb * 2.5 + pot * 0.3)) : null, R2: L.canRaise ? col('raise', raiseTo(st.cb * 2.5)) : null }; } }
      const c = eq[i];
      if (L.canCheck) {
        if (!L.canRaise) { f.chk.p[i] = 1; continue; }
        const g = overT(c, P.noise, 0.625), val = g * f.c, blf = g * f.over + (1 - g) * f.bl, bet = f.like ? val + blf : val;
        for (const s of f.S) s.p[i] += bet / 4; if (f.half) f.half.p[i] += blf; f.chk.p[i] += Math.max(0, 1 - val - blf);
      } else {
        const r = f.ok ? P.aggr * overT(c, P.noise, f.tr) : 0; let call = Math.max(0, overT(c, P.noise, f.cT) - (f.ok ? P.aggr * overT(c, P.noise, Math.max(f.tr, f.cT)) : 0));
        const q0 = Math.max(0, 1 - r - call), rb = q0 * f.br; let fold = q0 - rb;
        if (d) { const x = d > 0 ? Math.min(d, call) : -Math.min(-d, fold); call -= x; fold += x; }
        if (r) f.R1.p[i] += r; if (rb) f.R2.p[i] += rb; f.call.p[i] += call; f.fold.p[i] += fold;
      }
    }
    return [...cols.values()];
  }
  let calls = 0;
  function ev(st, Q, r) { // Q: the chance of each world here; r: the river, null on the turn
    if ((++calls & 63) === 0 && Date.now() > until) throw TOO_LONG;
    const V = take();
    if (st.term === 'fold') return V.fill(settlePlan(st, ctx.rake).fixed);
    if (st.term) { const w = show(st); if (r) { for (let i = 0; i < N; i++) V[i] = w[r.cmp[i]]; return V; } for (const x of R) for (let i = 0; i < N; i++) if (x.ok[i]) V[i] += w[x.cmp[i]] * share; return V; }
    if (st.street === 'river' && !r) {
      const s1 = { ...st, base: st.rc }, q = take();
      for (const x of R) { let any = 0; for (let i = 0; i < N; i++) any += q[i] = x.ok[i] ? Q[i] : 0; if (!(any > 0)) continue; const U = ev(s1, q, x); for (let i = 0; i < N; i++) if (x.ok[i]) V[i] += U[i] * share; free.push(U); }
      free.push(q); return V;
    }
    if (st.toAct === h) {
      free.push(V); let best = null, top = -Infinity;
      for (const o of menu(st)) { const U = ev(actAt(st, h, o.type, o.to), Q, r); let s = 0; for (let i = 0; i < N; i++) s += Q[i] * U[i]; if (s > top) { top = s; if (best) free.push(best); best = U; } else free.push(U); }
      return best;
    }
    const cs = dists(st, Q, r ? (r.eq ||= eqOf(r.b, r.ok)) : turnEq), q = take();
    for (const c of cs) { let any = 0; for (let i = 0; i < N; i++) any += q[i] = Q[i] * c.p[i]; if (any > 1e-12) { const U = ev(actAt(st, v, c.type, c.to), q, r); for (let i = 0; i < N; i++) V[i] += c.p[i] * U[i]; free.push(U); } free.push(c.p); }
    free.push(q); return V;
  }
  st0.base = st0.rc - (spot.history || []).filter(a => a.street === spot.street && a.type === 'raise').length;
  const out = [];
  for (const o of options) { const U = ev(actAt(st0, h, o.type, o.to), W, null); let s = 0; for (let i = 0; i < N; i++) s += W[i] * U[i]; free.push(U); out.push(s); yield out; }
  return out;
}
const equityAll4 = (b) => (b.length === 4 ? boardE(b, 1, true) : null);

// ---------------------------------------------------------------- the answer
const Z95 = 1.96;
export const BANNED_RE = /\b(exact|exactly|solved|solves|best|better|clearly|clear|ev|equity|range|ranges|node|mdf|gto)\b/i;
function prepare(spot, opts, pool) {
  const toy = !!opts.villainRanges;
  const params = paramsFor(pool), prior = priorFor(pool);
  const st = buildState(spot);
  const dead = new Set([...spot.hero, ...spot.board]);
  // opts.postSpot (Reasons v2 facts, the 'players' counterfactual): the posterior is read from the full spot, so removing the other
  // callers leaves the bettor's read and hands exactly as they were; only the betting state uses spot.live
  const shared = !toy && opts.postShare; // the read does not depend on the seed: the draws of one answer build it once
  const { post, marg, trace } = (shared && shared.v) || makePosterior(opts.postSpot || spot, params, prior, pool === 'clubwpt' || !!(ALT_POOLS[pool] && ALT_POOLS[pool].reads), toy ? opts.villainRanges : null, dead);
  if (shared && !shared.v) shared.v = { post, marg, trace };
  const ctx = { spot, st, board0: spot.board.slice(), dead, params, post, marg, trace, rake: spot.rake || null, policy: toy ? (opts.policy || null) : null, qCache: new Map(), vCache: new Map(), lookCache: new Map(), pseudo: [], toy, oldCont: !!opts.oldContinuation, oldRule: !!(opts.oldRule || opts.oldContinuation || (!toy && !opts.lookAll && !lookScope(spot))) }; // oldRule: his later streets on the pre-v24 fixed rule
  if (ctx.toy) { ctx.st.trackHist = true; ctx.st.hist = (spot.history || []).slice(); }
  return ctx;
}
// the turn-card order (flop spots) and the 40 pseudo posterior hands, drawn in this order from the spot's seed: shared by core()
// and reasonFromStored() so a rebuilt reason sees the same hero-strength cue as the priced answer
function seedCtx(ctx, spot, seed) {
  const rng0 = mulberry(seed ^ 0x9e3779b9);
  if (spot.board.length === 3) { // every turn card, shuffled. Ten of them (until 2026-12-26) made an answer hang on whether his outs were in the ten: up to 12 BB apart by seed
    const rest = []; for (let c = 0; c < 52; c++) if (!ctx.dead.has(c)) rest.push(c);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rng0() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    ctx.turnDeck = rest;
  }
  // pseudo posterior hands for the later-decision heuristic
  for (let k = 0; k < 40; k++) { const w = sampleWorld(ctx, rng0); if (w) ctx.pseudo.push(w); }
  { const r2 = mulberry(seed ^ 0x5eed1e), d = []; for (let c = 0; c < 52; c++) d.push(c); for (let i = 51; i > 0; i--) { const j = Math.floor(r2() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } ctx.fillDeck = d; } // heroView board completions
  return rng0;
}
function seedFor(spot, opts, pool) { return opts.seed != null ? (opts.seed >>> 0) : seedOf(JSON.stringify({ s: spot, p: pool })); }
function* core(spot, opts, pool, budgetFrac) {
  const t0 = Date.now();
  const ctx = prepare(spot, opts, pool);
  const st = ctx.st, bb = st.bb;
  const seed = seedFor(spot, opts, pool);
  ctx.foldShift = opts.foldShift || 0;
  const options = rootOptions(st, spot).filter(o => !opts.onlyKeys || opts.onlyKeys.includes(o.key));
  const out = options.map(o => ({ key: o.key, label: o.label, type: o.type, to: o.to, bb: 0, lo: 0, hi: 0, n: 0 }));
  const rng0 = seedCtx(ctx, spot, seed);
  yield 0.1;
  let exact = false, wdN = 0;
  if (ctx.inFull = turnInFull(spot, opts)) { // no dealing: what is left is rounding of whole chips
    let r, k = 0;
    try { const g = exactTurn(ctx, options, opts.samples ? Infinity : t0 + (opts.fullMs ?? FULL_MS)); r = g.next(); while (!r.done) { k++; yield 0.1 + 0.85 * k / out.length; r = g.next(); } }
    catch (e) { if (e !== TOO_LONG) throw e; return yield* core(spot, { ...opts, inFull: false }, pool, budgetFrac); }
    out.forEach((o, i) => { o.bb = r.value[i] / bb; o.lo = o.bb - 1 / bb; o.hi = o.bb + 1 / bb; o.n = ctx.post[st.ord[1 - st.h]].n; });
    wdN = out[0].n;
  } else if (spot.street === 'river') {
    exact = true;
    let wd = enumerateWorlds(ctx);
    if (!wd) {
      const N = Math.max(60, opts.samples ? Math.min(opts.samples, 3000) : 220), list = [];
      for (let k = 0; k < N; k++) { const w = sampleWorld(ctx, rng0); if (w) list.push(w); }
      wd = packWorlds(ctx, list);
    }
    const sc0 = riverScores(ctx, wd);
    const Vs = [];
    ctx.work = 0; ctx.workMax = opts.forceCut || spot.live.length >= 5 ? 1 : opts.treeWorkMax || TREE_WORK_MAX; ctx.cut = false;
    try {
      for (const o of options) Vs.push(evalTree(ctx, wd, sc0, actAt(st, st.h, o.type, o.to), Float64Array.from(wd.W)));
    } catch (e) {
      if (String(e.message) !== 'river-tree-budget') throw e;
      // too big to price in full: cut the tree (no re-raises) on at most 120 worlds, and say so on the answer
      ctx.cut = true; ctx.workMax = 0; Vs.length = 0;
      if (wd.N > 120) { const list = []; for (let k = 0; k < 120; k++) { const w = sampleWorld(ctx, rng0); if (w) list.push(w); } wd = packWorlds(ctx, list); }
      const sc1 = riverScores(ctx, wd);
      for (const o of options) Vs.push(evalTree(ctx, wd, sc1, actAt(st, st.h, o.type, o.to), Float64Array.from(wd.W)));
    }
    ctx.workMax = 0;
    wdN = wd.N;
    for (let oi = 0; oi < out.length; oi++) {
      const V = Vs[oi];
      let mean = 0; for (let wi = 0; wi < wd.N; wi++) mean += wd.W[wi] * V[wi];
      let hw;
      if (wd.enumerated) hw = 1 / bb; // stated numerical half-width: one chip of rake rounding (engine floors rake to whole chips)
      else {
        let v2 = 0; for (let wi = 0; wi < wd.N; wi++) v2 += (V[wi] - mean) ** 2;
        hw = Z95 * Math.sqrt(v2 / Math.max(1, wd.N - 1) / wd.N) / bb;
      }
      out[oi].bb = mean / bb; out[oi].lo = out[oi].bb - hw; out[oi].hi = out[oi].bb + hw; out[oi].n = wd.N;
      yield 0.1 + 0.85 * (oi + 1) / out.length;
    }
  } else {
    const target = opts.samples ? Math.max(1, opts.samples) : 4000;
    const budget = opts.samples ? Infinity : (opts.timeBudgetMs || 450) * budgetFrac;
    const sum = new Float64Array(out.length), sum2 = new Float64Array(out.length);
    let n = 0, wi = 0;
    while (n < target) {
      const B = Math.min(64, target - n);
      for (let k = 0; k < B; k++, wi++) {
        const w = sampleWorld(ctx, mulberry((seed + Math.imul(wi + 1, 2654435761)) >>> 0), wi);
        if (!w) continue;
        for (let oi = 0; oi < out.length; oi++) {
          const v = playOut(ctx, w, st, options[oi], mulberry((seed ^ Math.imul(wi + 7, 40503)) >>> 0)) / bb;
          sum[oi] += v; sum2[oi] += v * v;
        }
        n++;
      }
      let bi = 0;
      for (let oi = 0; oi < out.length; oi++) { const mean = sum[oi] / n; out[oi].bb = mean; const sd = Math.sqrt(Math.max(0, sum2[oi] / n - mean * mean) * n / Math.max(1, n - 1)); const hw = n > 1 ? Z95 * sd / Math.sqrt(n) : 9; out[oi].lo = mean - hw; out[oi].hi = mean + hw; out[oi].n = n; if (mean > out[bi].bb) bi = oi; }
      yield opts.ctl ? { out, n } : Math.min(0.95, 0.1 + 0.85 * n / target);
      if (opts.ctl) { if (opts.ctl.stop) break; } // one of several draws dealt side by side: pooledCore says when to stop
      else if (!opts.samples) {
        if (Date.now() - t0 > budget) break;
        if (n >= 192 && out.every((o, i) => i === bi || out[bi].lo > o.hi)) break;
      }
    }
    wdN = n;
  }
  return { out, ctx, exact, n: wdN };
}
function pickOf(out) { let bi = 0; for (let i = 1; i < out.length; i++) if (out[i].bb > out[bi].bb) bi = i; return bi; }
const f1 = (x) => (Math.round(Math.abs(x) * 10) / 10).toString();

function behaviour(c) {
  const m = c.marg;
  const mass = (ks) => ks.reduce((a, k) => a + (m[k] || 0), 0);
  const top = ARCH.reduce((a, k) => ((m[k] || 0) > (m[a] || 0) ? k : a), 'reg');
  const topOf = (ks) => ks.reduce((a, k) => ((m[k] || 0) > (m[a] || 0) ? k : a), ks[0]);
  return { m, top, mTop: m[top] || 0, station: mass(['fish', 'bigfish']), passive: mass(['casual', 'fish', 'bigfish', 'nit']), maniac: m.maniac || 0,
    topStation: topOf(['fish', 'bigfish']), topPassive: topOf(['casual', 'fish', 'bigfish', 'nit']) };
}
// Levi 2026-12-08: a reason may only lean on a read he can see. readsFor() gives, per opponent still in, the seat's position, the
// model's top type (and a second one when it is a real alternative) and the plain betting it rests on; screens show it before he
// answers (drills) or beside the answer (table). buildReason names the seat, not a type, when the read behind its claim is weak.
export const READ_SURE = 0.6, READ_SECOND = 0.25;
export function seatPos(spot, s) {
  const n = spot.nSeats || 0;
  if (spot.button == null || !POSITIONS[n]) return 'Seat ' + (s + 1);
  const k = (s - spot.button + n) % n;
  const nm = n === 2 ? ['SB', 'BB'][k] : k === 0 ? 'BTN' : k === 1 ? 'SB' : k === 2 ? 'BB' : POSITIONS[n][k - 3];
  return nm === 'UTG1' ? 'UTG+1' : nm;
}
// the seat's observed actions in the posterior's order (preflop, then postflop), each as a short "-ing" phrase in table words
function actionPhrases(spot, s) {
  const H = spot.history || [], out = [];
  const havePre = spot.button != null && spot.nSeats;
  const pre = H.filter(a => a.street === 'preflop');
  let preRaiser = null; for (const a of pre) if (a.type === 'raise') preRaiser = a.seat;
  if (havePre) for (const a of pre) if (a.seat === s) {
    const rb = pre.slice(0, pre.indexOf(a)).filter(x => x.type === 'raise').length;
    out.push(a.type === 'raise' ? (rb ? 're-raising preflop' : 'raising preflop') : a.type === 'call' ? (rb ? 'calling a raise preflop' : 'limping') : a.type === 'check' ? 'checking preflop' : 'folding');
  }
  for (const a of H) if (a.street !== 'preflop' && a.seat === s) {
    const L = H.filter(x => x.street === a.street), before = L.slice(0, L.indexOf(a));
    const lead = a.type === 'raise' && !before.some(x => x.type === 'raise');
    const into = lead && a.street === 'flop' && preRaiser != null && preRaiser !== s ? ` into the preflop raiser (${preRaiser === spot.heroSeat ? 'you' : seatPos(spot, preRaiser)})` : '';
    out.push(a.type === 'raise' ? (lead ? `betting the ${a.street}${into}` : `raising the ${a.street}`)
      : a.type === 'call' ? `calling on the ${a.street}` : a.type === 'check' ? `checking the ${a.street}` : 'folding');
  }
  return out;
}
// the index (in actionPhrases order) of the bet hero is answering, when seat s made it: the last raise on this street, by s, with
// hero facing a bet. B-276: read evidence never cites it (the read is used to answer that bet, so the bet can't also be its proof).
function answeredIdx(spot, s) {
  if (!(spot.toCall > 0)) return -1;
  const H = spot.history || [], cur = H.filter(a => a.street === spot.street && a.type === 'raise');
  const last = cur[cur.length - 1]; if (!last || last.seat !== s || last.seat === spot.heroSeat) return -1;
  const havePre = spot.button != null && spot.nSeats;
  let k = havePre ? H.filter(a => a.street === 'preflop' && a.seat === s).length : 0;
  for (const a of H) if (a.street !== 'preflop' && a.seat === s) { if (a === last) return k; k++; }
  return -1;
}
// the one action that raised the named type's share most (null when no action moved it by 5 points or more). B-276: the bet being
// answered is skipped; the earlier action that moved the read most is named instead, and when only that bet moved it the answer
// is { only: true } (the read rests on this bet alone).
function keyAction(spot, s, trace, ai) {
  const acc = trace && trace[s]; if (!acc || acc.length < 2) return null;
  const share = acc.map(r => { const t = r.reduce((a, x) => a + x, 0); return t > 0 ? r[ai] / t : 0; });
  const ph = actionPhrases(spot, s); if (ph.length !== acc.length - 1) return null;
  const skip = answeredIdx(spot, s);
  let bk = -1, bd = 0.05, hitSkip = false;
  for (let k = 1; k < share.length; k++) {
    const d = share[k] - share[k - 1];
    if (k - 1 === skip) { if (d > 0.05) hitSkip = true; continue; }
    if (d > bd) { bd = d; bk = k - 1; }
  }
  return bk >= 0 ? ph[bk] : hitSkip ? { only: true } : null;
}
export function readsFor(spot, ctx) {
  const marg = ctx.marg;
  return spot.live.filter(s => s !== spot.heroSeat).map(s => {
    const m = marg[s] || {}, ks = ARCH.slice().sort((a, b) => (m[b] || 0) - (m[a] || 0));
    const r = { seat: s, pos: seatPos(spot, s), arch: ks[0], p: +(m[ks[0]] || 0).toFixed(2) };
    const why = keyAction(spot, s, ctx.trace, ARCH.indexOf(ks[0]));
    if (why && why.only) r.whyOnly = 'this bet'; // B-276: the read comes only from the bet being answered (no earlier action moved it)
    else if (why) r.why = why;
    if ((m[ks[1]] || 0) >= READ_SECOND) { r.arch2 = ks[1]; r.p2 = +m[ks[1]].toFixed(2); }
    // the group a reason may name instead of a single type (buildReason subj): shown when it is sure and the single type is not
    if (r.p < READ_SURE) {
      const loose = (m.fish || 0) + (m.bigfish || 0), passive = loose + (m.casual || 0) + (m.nit || 0);
      if ((ks[0] === 'fish' || ks[0] === 'bigfish') && loose >= READ_SURE) r.group = { name: 'loose and passive', p: +loose.toFixed(2) };
      else if (ks[0] !== 'maniac' && ks[0] !== 'reg' && passive >= READ_SURE) r.group = { name: 'passive', p: +passive.toFixed(2) };
    }
    return r;
  });
}
// HEAL W2-DECIDER (B-228, PLAN R3): the reason is no longer picked from the answer and the opponent label. answerGen() hands the
// Decider (js/decider.js) the hand, the win chance vs the hands that act this way, the price, the read and the engine's flip
// re-asks; js/reason.js writes the line. The canned per-pick templates ("calls too much and rarely bluffs", "bet thinner") are gone.
export function deciderInput(spot, res, flips) {
  const bb = spot.bb, H = (spot.history || []).filter(a => a.street === spot.street && a.type === 'raise' && a.seat !== spot.heroSeat);
  return { street: spot.street, hero: spot.hero, board: spot.board, pot: spot.pot / bb, toCall: spot.toCall / bb, nPlayers: spot.live.length,
    options: res.options, pick: res.pick, reads: res.reads || [], bettor: H.length ? H[H.length - 1].seat : null, win: res.win || null, price: res.price || null,
    flips: flips || null, facts: res.facts || null, readSensitive: !!res.readSensitive, provenance: res.provenance || 'model', answer: 'table' };
}
function reasonOf(spot, res, flips) {
  const r = reasonFor(deciderInput(spot, res, flips));
  return { code: r.code, text: r.line, next: r.next, rules: r.rules, vs: r.vs, gaps: r.gaps, flip: r.decider.flip || null, decidedBy: r.decider.decidedBy };
}
// Robustness (VAL-BR-008). out = options with bb/lo/hi under the main pool, alt = {reg, shifted} option lists (same order) under the alternative pools.
// worst(i) = most option i loses to that pool's best option over both alternative pools. When the pick's worst loss exceeds max(1 BB, 25% of pot)
// the pick moves to the option with the smallest worst-case loss among those whose interval still reaches the pick's lower end AND whose point
// value is within SOFTEN_GAP of it (B-006, Levi approved a+b: under max(1 BB, 5% of pot), so a 6-8 BB cheaper row never becomes the pick).
// The softened pick is labelled "safer pick"; the max-value option is never graded wrong (its loss vs the pick is 0).
export const softenGap = (potBB) => Math.max(1, 0.05 * potBB);
export function softenPick(out, alt, pi, potBB) {
  const worst = (i) => { let w = 0; for (const a of ['reg', 'shifted']) if (alt[a]) { const mx = Math.max(...alt[a].map(x => x.bb)); w = Math.max(w, mx - alt[a][i].bb); } return w; };
  const thr = Math.max(1, 0.25 * potBB), w0 = worst(pi), gapMax = softenGap(potBB);
  if (!(w0 > thr)) return { pi, softened: false, worst: w0, thr };
  let cand = -1, cw = w0;
  out.forEach((x, i) => { if (i !== pi && x.hi >= out[pi].lo && out[pi].bb - x.bb < gapMax && worst(i) < cw) { cw = worst(i); cand = i; } });
  if (cand < 0) return { pi, softened: false, worst: w0, thr };
  return { pi: cand, softened: true, worst: w0, thr, top: out[pi].key, note: `Safer pick: if this table plays tighter or more aggressively than we assume, ${out[pi].label} could lose about ${f1(w0)} BB; ${out[cand].label} is worth about the same here (${f1(out[pi].bb - out[cand].bb)} BB less on our main read) and risks less, so it is shown instead. Choosing ${out[pi].label} is not a mistake.` };
}
// B-256: how far the read may be off before the answer changes (villains facing a bet fold this much more / less, in points)
export const READ_SHIFT = 0.10;
const SENS_EPS = 0.1; // BB: the rival must beat the pick by more than this under the shifted read to count as a flip
const famOf = (k) => { const t = String(k).split(':')[0]; return t === 'check' || t === 'call' ? 'c' : t === 'fold' ? 'f' : 'r'; };
// B-098 / B-238 / B-228: hero's chance to win against the hands that act this way (the posterior), with the board run out. Seeded,
// 400 posterior worlds. Grades a withheld facing-bet answer two-sided on price (trust-gate.js gradeWithheld) and is the Decider's win %.
function winInfo(ctx, spot, seed) {
  const rng = mulberry(seed ^ 0x2c1b3c6d), m = ctx.st.m, h = ctx.st.h;
  let won = 0, n = 0;
  for (let k = 0; k < 400; k++) {
    const w = sampleWorld(ctx, rng); if (!w) continue;
    const b = ctx.board0.concat(w.runout), mine = evalHand([spot.hero[0], spot.hero[1], ...b]);
    let best = true, ties = 1;
    for (let j = 0; j < m; j++) if (j !== h) { const v = evalHand([w.c1[j], w.c2[j], ...b]); if (v > mine) { best = false; break; } if (v === mine) ties++; }
    if (best) won += 1 / ties; n++;
  }
  return n ? { eq: +(won / n).toFixed(3), n } : null;
}
function priceInfo(win, spot) {
  if (!(spot.toCall > 0) || !win) return null;
  return { eq: win.eq, need: +(spot.toCall / (spot.pot + spot.toCall)).toFixed(3), n: win.n };
}
// node/browser helper for screens that hold a stored spot but no win chance (drill reveals of older baked data, tests)
export function winChance(spot, { pool = 'clubwpt', seed = null } = {}) {
  const ctx = prepare(spot, {}, pool);
  return winInfo(ctx, spot, seedFor(spot, seed != null ? { seed } : {}, pool));
}
// a flip counts when, under the changed read, the new best kind of play beats the pick by at least this much (BB): half a BB or 3% of
// the pot, so Monte Carlo noise on a near tie never becomes a "Next time ... unless" rule
export const flipBar = (potBB) => Math.max(0.5, 0.03 * potBB);
// Several independent draws for one live answer (gauge v19-realhands, 2026-12-22). One draw fixes 40 pseudo hands and one turn-card order
// for every world, so its error is shared by all worlds and the per-world interval cannot see it (27% of his red flop/turn grades were
// wrong). opts.draws = K splits DRAWS_TIME x the budget over K seeds: the value is their mean, the interval comes from their spread
// (t, K-1 df), never narrower than the pooled within-draw error. River answers (enumerated) and tools without opts.draws are unchanged.
export const LIVE_DRAWS = 6;
const DRAWS_TIME = 2, DRAWS_T = { 1: 12.71, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262 };
// The draws are dealt side by side, one batch each in turn, on ONE clock (gauge v30-fastdeal, 2026-12-27). Each draw used to have its own clock that
// also ran during its setup, so a big pot with several players, the noisiest spot, got the 64-hand minimum and an easy one got the spare hands.
// Every draw deals at least one batch; then they go on until the answer is as precise as it needs to be, or LIVE_MS is up.
export const LIVE_MS = 3500;
const enough = (hw, potBB) => hw <= Math.max(0.6, 0.025 * potBB); // BB: finer than any bar the grade uses (grade.js)
function* pooledCore(spot, opts, pool, frac) {
  const K = Math.min(10, opts.draws | 0);
  if (K < 2 || spot.street === 'river' || opts.villainRanges) return yield* core(spot, opts, pool, frac);
  if (turnInFull(spot, opts)) { const r = yield* core(spot, opts, pool, frac); if (r.ctx.inFull) return r; opts = { ...opts, inFull: false }; }
  const t0 = Date.now(), s0 = seedFor(spot, opts, pool), budget = opts.timeBudgetMs ? opts.timeBudgetMs * DRAWS_TIME : LIVE_MS, postShare = {}, ctl = opts.samples ? null : { stop: false };
  const gens = Array.from({ length: K }, (_, k) => core(spot, { ...opts, seed: (s0 + Math.imul(k, 1000003)) >>> 0, postShare, ctl }, pool, frac)), runs = new Array(K).fill(null), live = [];
  if (!ctl) for (let k = 0; k < K; k++) for (;;) { const r = gens[k].next(); if (r.done) { runs[k] = r.value; break; } yield (k + r.value) / K; }
  else {
    for (let k = 0; k < K; k++) gens[k].next(); // setup
    for (let left = K; left;) {
      for (let k = 0; k < K; k++) if (!runs[k]) { const r = gens[k].next(); if (r.done) { runs[k] = r.value; left--; } else { live[k] = r.value; yield Math.min(0.95, 0.1 + 0.85 * (Date.now() - t0) / budget); } }
      if (!ctl.stop && (Date.now() - t0 > budget || (live[0].n >= 192 && poolOut(live.map(r => r.out)).every(o => enough(o.hi - o.bb, spot.pot / spot.bb))))) ctl.stop = true;
    }
  }
  const out = poolOut(runs.map(r => r.out));
  return { ...runs[0], out, n: runs.reduce((a, r) => a + r.n, 0) };
}
function poolOut(outs) { // the mean of the draws; the interval from their spread, never narrower than the pooled within-draw error
  const K = outs.length;
  return outs[0].map((o, i) => {
    const m = outs.map(r => r[i].bb), mean = m.reduce((a, b) => a + b, 0) / K;
    const between = m.reduce((a, b) => a + (b - mean) ** 2, 0) / (K - 1) / K;
    const within = outs.reduce((a, r) => a + ((r[i].hi - r[i].lo) / 2 / Z95) ** 2, 0) / K / K;
    const hw = DRAWS_T[K - 1] * Math.sqrt(Math.max(between, within));
    return { ...o, bb: mean, lo: mean - hw, hi: mean + hw, n: outs.reduce((a, r) => a + r[i].n, 0) };
  });
}
function* answerGen(spot, opts) {
  const t0 = Date.now();
  const pool = opts.pool || 'clubwpt';
  const toy = !!opts.villainRanges;
  const doRobust = !toy && opts.robust !== false && !ALT_POOLS[pool];
  const doSens = !toy && opts.sensitivity !== false && !ALT_POOLS[pool];
  const doFlips = !toy && opts.flips !== false && !ALT_POOLS[pool] && pool === 'clubwpt';
  const frac = doRobust ? 0.6 : 1;
  const main = yield* pooledCore(spot, opts, pool, frac);
  const { out, ctx } = main;
  if (turnInFull(spot, opts) && (!ctx.inFull || (!opts.samples && Date.now() - t0 > 1500))) opts = { ...opts, inFull: false }; // live, a slow turn: the side questions below are dealt
  const cut = !!ctx.cut;
  let pi = pickOf(out);
  // robustness: value every option under the two alternative pools
  const robust = { reg: { pick: null, lossBB: 0 }, shifted: { pick: null, lossBB: 0 }, softened: false, dep: null };
  const alt = {};
  if (doRobust) {
    for (const a of poolsOf(opts)) {
      const o2 = { ...opts, pool: a, robust: false, sensitivity: false, forceCut: cut || opts.forceCut, samples: opts.samples ? Math.max(40, Math.ceil(opts.samples / 3)) : undefined, timeBudgetMs: (opts.timeBudgetMs || 450) / 0.6 };
      const r = yield* core(spot, o2, a, 0.2);
      alt[a] = r.out;
      yield 0.97;
    }
  } else { for (const a of ROBUST_POOLS) alt[a] = null; }
  if (doRobust) {
    const sf = softenPick(out, { reg: alt.reg, shifted: alt.shifted }, pi, spot.pot / spot.bb); // softening keeps its frozen pools (gauge v8)
    pi = sf.pi;
    robust.dep = tableDep(alt, out[pi].key, spot.pot / spot.bb);
    for (const a of poolsOf(opts)) { const k = pickOf(alt[a]); robust[a] = { pick: alt[a][k].key, lossBB: Math.max(0, alt[a][k].bb - alt[a][pi].bb) }; } // loss of the SHOWN pick vs that pool's best option
    if (sf.softened) { robust.softened = true; robust.note = sf.note; robust.top = sf.top; }
  }
  const pk = out[pi];
  let others = out.filter((_, i) => i !== pi);
  const maxOtherHi = others.length ? Math.max(...others.map(x => x.hi)) : -Infinity;
  const clear = pk.lo > maxOtherHi;
  const q = ctx.pseudo.length ? heroQ(ctx, ctx.pseudo[0], ctx.st) : null;
  // B-256 read-sensitivity: re-price the pick and the best option of another kind (fold / check-call / bet-raise) with every villain
  // who faces a bet folding READ_SHIFT more, then less. Same worlds for both options (common random numbers).
  let sensitivity = null;
  const rivalPool = out.filter((x, i) => i !== pi && famOf(x.key) !== famOf(pk.key));
  if (doSens && rivalPool.length) {
    const rival = rivalPool.reduce((a, x) => (x.bb > a.bb ? x : a));
    sensitivity = { shift: Math.round(READ_SHIFT * 100), rival: rival.key };
    for (const [dir, d] of [['foldMore', READ_SHIFT], ['foldLess', -READ_SHIFT]]) {
      const o3 = { ...opts, robust: false, sensitivity: false, forceCut: cut || opts.forceCut, foldShift: d, onlyKeys: [pk.key, rival.key],
        samples: spot.street === 'river' || !opts.samples ? opts.samples : Math.max(64, Math.min(opts.samples, 256)), timeBudgetMs: (opts.timeBudgetMs || 450) };
      const r = yield* core(spot, o3, pool, 0.2);
      const a = r.out.find(x => x.key === pk.key), b = r.out.find(x => x.key === rival.key);
      sensitivity[dir] = { pickBB: +a.bb.toFixed(2), rivalBB: +b.bb.toFixed(2), n: a.n, flips: b.bb > a.bb + SENS_EPS };
      yield 0.98;
    }
  }
  const readSensitive = !!(sensitivity && (sensitivity.foldMore.flips || sensitivity.foldLess.flips));
  if (sensitivity) sensitivity.flipsIf = sensitivity.foldMore.flips && sensitivity.foldLess.flips ? 'either' : sensitivity.foldMore.flips ? 'foldMore' : sensitivity.foldLess.flips ? 'foldLess' : null;
  // B-238: a bet or raise from a weak hand (wins under 40% now) into a seat read as a calling station (station share >= 0.45)
  const station = Math.max(0, ...spot.live.filter(s => s !== spot.heroSeat).map(s => behaviour({ marg: ctx.marg[s] || {} }).station));
  const bluffVsStation = famOf(pk.key) === 'r' && q != null && q < 0.4 && station >= 0.45;
  // HEAL W2-DECIDER: the flip factor, re-asked by the engine. (1) the read: the player the claim is about (the bettor) re-read as the
  // opposite type (station <-> maniac, regular -> station) with the whole option menu; (2) when the read-sensitivity pass flagged a flip,
  // the full menu re-asked with folds shifted that way, so "they fold more -> bet" names the play that actually wins then.
  const reads = toy ? [] : readsFor(spot, ctx);
  let flips = null;
  if (doFlips) {
    flips = {};
    const seed = seedFor(spot, opts, pool), H = (spot.history || []).filter(a => a.street === spot.street && a.type === 'raise' && a.seat !== spot.heroSeat);
    const fr = focusRead({ reads, bettor: H.length ? H[H.length - 1].seat : null, toCall: spot.toCall });
    const flipSamples = spot.street === 'river' || !opts.samples ? opts.samples : Math.max(64, Math.min(opts.samples, 256));
    const reask = function* (sp2, extra) {
      const r = yield* core(sp2, { ...opts, robust: false, sensitivity: false, flips: false, seed, samples: flipSamples, timeBudgetMs: (opts.timeBudgetMs || 450), forceCut: cut || opts.forceCut, ...extra }, pool, 0.2);
      const k = pickOf(r.out), at = r.out.find(x => x.key === pk.key);
      return { pick: r.out[k].key, gain: +(r.out[k].bb - (at ? at.bb : r.out[k].bb)).toFixed(2), flips: famOf(r.out[k].key) !== famOf(pk.key) && r.out[k].bb > (at ? at.bb : -Infinity) + flipBar(spot.pot / spot.bb) };
    };
    if (fr && ALT_READ[fr.arch]) {
      const to = ALT_READ[fr.arch];
      const sp2 = { ...spot, reads: { ...(spot.reads || {}), [fr.seat]: { archetype: to, conf: 1 } } };
      flips.read = { seat: fr.seat, pos: fr.pos, from: fr.arch, to, ...(yield* reask(sp2, {})) };
      yield 0.985;
    }
    if (sensitivity && sensitivity.flipsIf && !(flips.read && flips.read.flips)) {
      const dir = sensitivity.flipsIf === 'foldLess' ? 'foldLess' : 'foldMore';
      flips.fold = { dir, ...(yield* reask(spot, { foldShift: dir === 'foldMore' ? READ_SHIFT : -READ_SHIFT })) };
      yield 0.99;
    }
    if (robust.reg && robust.reg.pick) flips.reg = { pick: robust.reg.pick };
  }
  const win = toy ? null : winInfo(ctx, spot, seedFor(spot, opts, pool));
  const res = { street: spot.street, nPlayers: spot.live.length, options: out.map(o => ({ key: o.key, label: o.label, bb: o.bb, lo: o.lo, hi: o.hi, n: o.n })),
    pick: pk.key, clear, close: !clear, continuation: ctx.inFull ? CONTINUATION_TURN : spot.street === 'river' ? (cut ? CONTINUATION_RIVER_CUT : CONTINUATION_RIVER) : ctx.oldRule ? CONTINUATION_RULE : CONTINUATION_ROLL,
    posterior: ctx.marg, reads, reason: null, robust, model: MODEL, ms: 0,
    provenance: 'model', ...(ctx.inFull ? { full: 1 } : {}), // B-223/B-260: solved | early | model | rule; full: his later play is worked out, not assumed (D10), so no 'at least'
    readSensitive, sensitivity, // B-256
    bluffVsStation, heroWin: q, station: +station.toFixed(2), // B-238 (data for trust-gate.js)
    win, price: priceInfo(win, spot), flips, // B-098: two-sided grading of withheld facing-bet answers; B-228: the Decider's win chance and flip re-asks
    cut: cut ? 'big multiway river: priced on a cut tree (nobody re-raises after the first bet) and fewer sampled hands (120)' : null }; // B-166
  res.reason = reasonOf(spot, res, flips);
  if (!doRobust && !toy) res.robust = { reg: { pick: null, lossBB: 0 }, shifted: { pick: null, lossBB: 0 }, softened: false, dep: null };
  res.ms = Date.now() - t0;
  return res;
}
// B-057 sanity gate (Levi approved a): every option's value must be possible from here.
//   lower: -(chips he can still put in)            he cannot lose more than his stack behind
//   upper: pot + what the others can still call     capped by his own stack behind (each opponent puts in at most min(their stack, his))
//   fold is worth 0 from here (+-0.5 BB); bands must be finite and hold the point value.
// -> null when it passes, else a short reason. The table answer is withheld (labelled, not graded) when it fails.
export function sanityGate(spot, res) {
  if (!res || !Array.isArray(res.options) || !res.options.length) return 'no options';
  const bb = spot.bb, stk = spot.stacks || {}, me = +stk[spot.heroSeat] || 0, tol = 0.5;
  const potBB = spot.pot / bb, heroBet = Math.max(0, (spot.currentBet - spot.toCall) / bb);
  const behind = me; // spot.stacks are chips behind (not yet in front), in BB
  const reach = spot.live.filter(s => s !== spot.heroSeat).reduce((a, s) => a + Math.max(0, Math.min(+stk[s] || 0, behind + heroBet)), 0);
  const lo = -behind - tol, hi = potBB + reach + tol;
  for (const o of res.options) {
    if (![o.bb, o.lo, o.hi].every(Number.isFinite)) return `${o.label}: not a number`;
    if (o.lo > o.bb + 1e-6 || o.hi < o.bb - 1e-6) return `${o.label}: band does not hold the value`;
    if (o.key === 'fold' && Math.abs(o.bb) > tol) return `fold worth ${o.bb.toFixed(1)} BB, not 0`;
    if (o.bb < lo) return `${o.label} ${o.bb.toFixed(1)} BB is below -${behind.toFixed(1)} BB (all he can still put in)`;
    if (o.bb > hi) return `${o.label} ${o.bb.toFixed(1)} BB is above ${(hi - tol).toFixed(1)} BB (pot plus every call he can get)`;
  }
  return null;
}
export function brAnswer(spot, opts = {}) {
  const g = answerGen(spot, opts);
  for (;;) { const r = g.next(); if (r.done) return r.value; if (opts.onProgress) opts.onProgress(r.value); }
}
export async function brAnswerAsync(spot, opts = {}) {
  const g = answerGen(spot, opts);
  const tick = () => new Promise(r => setTimeout(r, 0));
  for (;;) {
    const r = g.next();
    if (r.done) { if (opts.onProgress) opts.onProgress(1); return r.value; }
    if (opts.onProgress) opts.onProgress(r.value);
    await tick();
  }
}

// Rewrites the reason (and reads, win chance) of a stored spot from its stored option values, without re-pricing (tools/add-drill-reads.mjs).
// options: [{key,label,bb,lo,hi}], pick: key. No engine flips here (no re-ask): the flip factor falls back to rule thresholds.
// facts (Reasons v2): the stored counterfactual facts (factsFor) are handed to the Decider untouched; this never re-asks.
export function reasonFromStored(spot, options, pick, close, { pool = 'clubwpt', seed = null, facts = null } = {}) {
  const ctx = prepare(spot, {}, pool);
  const sd = seedFor(spot, seed != null ? { seed } : {}, pool);
  seedCtx(ctx, spot, sd);
  const reads = readsFor(spot, ctx), win = winInfo(ctx, spot, sd);
  const res = { options, pick, reads, win, price: priceInfo(win, spot), provenance: 'model', facts };
  return { reason: reasonOf(spot, res, null), reads, win, price: res.price };
}
// ---------------------------------------------------------------- Reasons v2 facts (lane L1, research/reasons-v2/SPEC.md "Data contract")
// BUILD-TIME ONLY (tools/build-club-drills.js): the live table never calls this, so its 450 ms budget is untouched.
// factsFor(spot, { options, pick, seed }) -> the `facts` object: win / need / vsCall, the stored edge and closeness, and one
// counterfactual row per input that applies to this spot. Each counterfactual is a re-ask via core() with ONE change, the spot's own
// seed and a fixed sample count (common random numbers with a same-seed base re-ask), so swingBB measures the change, not the noise
// of a new seed. Every `now` / `cf` string is built from engine values (seats, read types and their N in 10, BB, %, cards).
export const FACTS_V = 1;
export const FACT_SAMPLES = 256;
export const NOISE_SEEDS = 3; // L4: re-asks per counterfactual (a flip must hold on all) // flop/turn worlds per re-ask (the flips' cap); rivers enumerate when they can
export const TIPPED_ORDER = ['players', 'board', 'stack', 'size', 'read', 'fold', 'hand', 'reg'];
const SUIT_NAME = ['spade', 'heart', 'diamond', 'club'];
const cs = (c) => RANKS[c >> 2] + SUITS[c & 3];
const r1 = (x) => Math.round(x * 10) / 10;
const pct = (x) => Math.round(100 * x);
const n10 = (p) => Math.max(1, Math.min(9, Math.round((p || 0) * 10))); // L4 (E7): the same 1..9 as the reveal's other lines
const STREET_LEFT = { flop: 'flop: two cards to come', turn: 'turn: one card to come', river: 'river: no more cards to come' };
// the pick's kind vs the best other kind on one option list: m = best of the pick's kind minus best of any other kind (BB)
function famMargin(out, fam) {
  let p = null, r = null;
  for (const o of out) { if (famOf(o.key) === fam) { if (!p || o.bb > p.bb) p = o; } else if (!r || o.bb > r.bb) r = o; }
  return p && r ? { m: p.bb - r.bb, p, r } : null;
}
const bettorOf = (spot) => { const H = (spot.history || []).filter(a => a.street === spot.street && a.type === 'raise' && a.seat !== spot.heroSeat); return H.length ? H[H.length - 1].seat : null; };
const effStack = (spot, live = spot.live) => { const st = spot.stacks || {}, me = +st[spot.heroSeat] || 0; const opp = live.filter(s => s !== spot.heroSeat).map(s => +st[s] || 0); return Math.min(me, Math.max(0, ...opp)); };
// ---- counterfactual spots (each returns { spot, now, cf, extra } or null when the input doesn't apply)
function cfPlayers(spot, keep) {
  if (spot.live.length < 3 || keep == null) return null;
  const live = spot.live.filter(s => s === spot.heroSeat || s === keep);
  const gone = spot.live.filter(s => s !== spot.heroSeat && s !== keep).map(s => seatPos(spot, s));
  const isB = bettorOf(spot) === keep;
  const and = (L) => (L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0]);
  return { spot: { ...spot, live }, extra: { postSpot: spot },
    now: `${spot.live.length} players: you, ${and([seatPos(spot, keep) + (isB ? ' (the bettor)' : ''), ...gone])}`,
    cf: `heads-up vs ${seatPos(spot, keep)} alone (${and(gone)} out, pot unchanged)` };
}
function cfStack(spot, f) {
  const toCallBB = spot.toCall / spot.bb, stacks = {};
  for (const [k, v] of Object.entries(spot.stacks || {})) stacks[k] = +k === spot.heroSeat ? Math.max(toCallBB, v * f) : v * f;
  const sp2 = { ...spot, stacks }, potBB = spot.pot / spot.bb, e0 = effStack(spot), e1 = effStack(sp2);
  if (Math.abs(e1 - e0) < 0.5) return null;
  if (toCallBB > 0 && e1 < toCallBB) return null; /* L4 (s41, E09): a neighbour's stacks are at least the bet he faces */
  return { spot: sp2, now: `effective stack ${r1(e0)} BB (${r1(e0 / potBB)} times the pot)`, cf: `effective stack ${r1(e1)} BB (${r1(e1 / potBB)} times the pot)` };
}
function cfSize(spot, f) {
  if (!(spot.toCall > 0)) return null;
  const H = spot.history || [], cur = H.filter(a => a.street === spot.street);
  const ri = cur.map(a => a.type === 'raise').lastIndexOf(true); if (ri < 0) return null;
  const R = cur[ri]; if (R.seat === spot.heroSeat) return null;
  const heroBet = spot.currentBet - spot.toCall, bb = spot.bb, stacks = { ...spot.stacks };
  let d = heroBet + Math.round(spot.toCall * f) - R.amount;
  d = Math.min(d, Math.round((+stacks[R.seat] || 0) * bb)); // the bettor can't bet more than he has
  if (d === 0) return null;
  const X = R.amount, X2 = X + d, hist = H.map(a => ({ ...a }));
  const curIdx = hist.map((a, i) => (a.street === spot.street ? i : -1)).filter(i => i >= 0), rIdx = curIdx[ri];
  hist[rIdx].amount = X2; stacks[R.seat] = (+stacks[R.seat] || 0) - d / bb;
  let callers = 0;
  for (const i of curIdx) if (i > rIdx && hist[i].type === 'call' && hist[i].amount === X && hist[i].seat !== spot.heroSeat && (+stacks[hist[i].seat] || 0) * bb >= d) { hist[i].amount = X2; stacks[hist[i].seat] -= d / bb; callers++; }
  const toCall = Math.min(X2 - heroBet, Math.round((+spot.stacks[spot.heroSeat] || 0) * bb));
  if (toCall < X2 - heroBet || stacks[R.seat] < 0.5) return null; /* L4 (s41, E09): no neighbour that puts him or the bettor all-in (the raise leaves the menu, the lead can't be compared) */
  const sp2 = { ...spot, history: hist, stacks, pot: spot.pot + d * (1 + callers), currentBet: X2, toCall };
  const before = Math.max(1, spot.pot - spot.toCall * (1 + callers)); // the pot before the bet: his bet and the calls of it taken out
  if (toCall > before * 1.0001 && toCall > spot.toCall) return null; /* L4 (s41, E09): a bigger bet neighbour is at most the pot */
  const pos = seatPos(spot, R.seat);
  return { spot: sp2, now: `${pos}'s bet: ${r1(spot.toCall / bb)} BB to call into ${r1(spot.pot / bb)} BB (${pct(spot.toCall / before)}% of the pot before it)`,
    cf: `${pos} bets ${r1(toCall / bb)} BB to call instead (${pct(toCall / before)}% of the pot before it)` };
}
function cfBoard(spot) {
  const b = spot.board, dead = new Set([...spot.hero, ...b]), hs = new Set(spot.hero.map(c => c & 3));
  const sc = [0, 0, 0, 0]; for (const c of b) sc[c & 3]++;
  const STW = ['flop', 'flop', 'flop', 'turn', 'river'];
  // L4 (lead F, H12/H15): four of a suit on board with one in his hand: re-ask without the card that made the fourth
  for (let s = 0; s < 4; s++) if (sc[s] >= 4 && spot.hero.filter(c => (c & 3) === s).length === 1) {
    let i = -1; for (let k = b.length - 1; k >= 0; k--) if ((b[k] & 3) === s) { i = k; break; }
    const r = b[i] >> 2, alt = [0, 1, 2, 3].filter(t => t !== s && !dead.has(r * 4 + t)).sort((x, y) => sc[x] - sc[y] || x - y);
    if (alt.length) { const nc = r * 4 + alt[0], board = b.slice(); board[i] = nc;
      return { spot: { ...spot, board }, now: `the ${STW[i]} ${cs(b[i])} makes ${sc[s]} ${SUIT_NAME[s]}s on the board (you hold one)`, cf: `the ${STW[i]} is ${cs(nc)} instead (${sc[s] - 1} ${SUIT_NAME[s]}s)` }; }
  }
  for (let s = 0; s < 4; s++) if (sc[s] >= 3 && !hs.has(s)) {
    let i = -1; for (let k = b.length - 1; k >= 0; k--) if ((b[k] & 3) === s) { i = k; break; }
    const r = b[i] >> 2;
    const alt = [0, 1, 2, 3].filter(t => t !== s && !dead.has(r * 4 + t)).sort((x, y) => sc[x] - sc[y] || x - y);
    if (!alt.length) return null;
    const nc = r * 4 + alt[0], board = b.slice(); board[i] = nc;
    return { spot: { ...spot, board }, now: `the ${STW[i]} ${cs(b[i])} makes ${sc[s]} ${SUIT_NAME[s]}s on the board (you hold none)`, cf: `the ${STW[i]} is ${cs(nc)} instead (${sc[s] - 1} ${SUIT_NAME[s]}s)` };
  }
  // four to a straight: some 5-rank window (ace plays low too) holds 4 distinct board ranks
  const four = (bd) => { const R = new Set(); for (const c of bd) { R.add(c >> 2); if ((c >> 2) === 12) R.add(-1); } for (let lo = -1; lo <= 8; lo++) { let n = 0; for (let r = lo; r < lo + 5; r++) if (R.has(r)) n++; if (n >= 4) return true; } return false; };
  if (!four(b)) return null;
  const keepCls = (classify(spot.hero, b) || {}).strength || null;
  // the card that completes it: the latest board card whose removal leaves no four-straight
  for (let i = b.length - 1; i >= 0; i--) {
    const rest = b.filter((_, k) => k !== i); if (four(rest)) continue;
    const r0 = b[i] >> 2, ranks = new Set(b.map(c => c >> 2));
    const cand = [];
    for (let r = 0; r < 13; r++) if (r !== r0 && !ranks.has(r)) for (const t of [b[i] & 3, 0, 1, 2, 3]) { const c = r * 4 + t; if (dead.has(c)) continue; const bd = b.slice(); bd[i] = c; if (four(bd)) continue; if (keepCls && (classify(spot.hero, bd) || {}).strength !== keepCls) continue; /* L4 (E21): the swap keeps his own made hand */ const sc2 = [0, 0, 0, 0]; for (const x of bd) sc2[x & 3]++; if (sc2.some((n, si) => n >= 3 && n > sc[si])) continue; cand.push({ c, d: Math.abs(r - r0) * 10 + (t === (b[i] & 3) ? 0 : 1) }); break; }
    cand.sort((x, y) => x.d - y.d || x.c - y.c);
    if (!cand.length) return null;
    const board = b.slice(); board[i] = cand[0].c;
    return { spot: { ...spot, board }, now: `the ${STW[i]} ${cs(b[i])} puts four to a straight on the board`, cf: `the ${STW[i]} is ${cs(cand[0].c)} instead (no four to a straight)` };
  }
  return null;
}
// L4 (lead 6): the wide flip search. Every possible card in the last board slot (and the turn slot on a river), each named by
// what it changes on the board (gained first, then lost), with whether his own hand class moves
const NUMW_ = ['no', 'one', 'two', 'three', 'four', 'five'], RANKW = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'];
function boardFeat(bd) {
  const sc = [0, 0, 0, 0]; for (const c of bd) sc[c & 3]++; const m = Math.max(...sc), su = sc.indexOf(m);
  const R = new Set(); for (const c of bd) { R.add(c >> 2); if ((c >> 2) === 12) R.add(-1); }
  let best = 0; for (let lo = -1; lo <= 8; lo++) { let n = 0; for (let r = lo; r < lo + 5; r++) if (R.has(r)) n++; best = Math.max(best, n); }
  return { m, su, run: best, paired: new Set(bd.map(c => c >> 2)).size < bd.length };
}
// what one card in board slot i changes, in table words: the board texture first; his own hand only when the board shows nothing
export function wideDesc(spot, i, c) {
  const b = spot.board, bd = b.slice(); bd[i] = c;
  const f0 = boardFeat(b), f1 = boardFeat(bd), h0 = classify(spot.hero, b) || {}, h1 = classify(spot.hero, bd) || {};
  const si0 = STRENGTH_KEYS.indexOf(h0.strength), si1 = STRENGTH_KEYS.indexOf(h1.strength), oth = bd.filter((_, k) => k !== i).map(x => x >> 2);
  let d = null;
  if (f1.m >= 3 && f1.m > f0.m) d = `${NUMW_[f1.m]} ${SUIT_NAME[f1.su]}s on the board`;
  else if (f1.run >= 4 && f0.run < 4) d = 'four to a straight on the board';
  else if (f1.run >= 3 && f0.run < 3) d = 'a straight possible';
  else if (f1.paired && !f0.paired) d = 'the board paired';
  else if (f0.m >= 3 && f1.m < 3) d = `only ${NUMW_[f1.m]} ${SUIT_NAME[f1.su]}s`;
  else if (f0.run >= 4 && f1.run < 4) d = 'no four to a straight';
  else if (f0.run >= 3 && f1.run < 3) d = 'no straight possible';
  else if (f0.paired && !f1.paired) d = 'the board unpaired';
  else if (bd.length < 5 && f1.m === 2 && f0.m < 2) d = `two ${SUIT_NAME[f1.su]}s on the board, a flush draw`; /* L4 (s41, E03): a card that adds a draw is not a blank */
  else if (bd.length < 5 && f1.run > f0.run && f1.run >= 2) d = 'a straight draw on the board';
  else if ((c >> 2) > Math.max(...oth) && (b[i] >> 2) <= Math.max(...oth)) d = `${/^[ae]/.test(RANKW[c >> 2]) ? 'an' : 'a'} ${RANKW[c >> 2]} overcard`;
  const moved = si1 !== si0 || String(h0.name || '') !== String(h1.name || ''); /* L4 (s41, E25): his hand stays the same hand, not only the same class */
  if (!d && moved) { const nm = String(h1.name || '').split(' + ')[0].replace(/\s*\([^)]*\)/g, '').trim(); d = nm ? `you would hold ${/^(straight|flush|full house|royal)/.test(nm) ? 'a ' : ''}${nm}` : si1 > si0 ? 'your hand improves' : 'your hand gets weaker'; }
  return { d, moved };
}
function wideCards(spot) {
  const b = spot.board, dead = new Set([...spot.hero, ...b]), out = [], STW = ['flop', 'flop', 'flop', 'turn', 'river'];
  const slots = b.length === 5 ? [4, 3] : [b.length - 1];
  for (const i of slots) for (let c = 51; c >= 0; c--) {
    if (dead.has(c)) continue; const bd = b.slice(); bd[i] = c;
    const { d, moved } = wideDesc(spot, i, c);
    const whole = i < 3; /* a flop card: the whole flop is named, so the swap is visible */
    out.push({ moved, spot: { ...spot, board: bd }, nat: (moved ? 0 : 2) + (d ? 1 : 0) + (i === b.length - 1 ? 0.5 : 0),
      now: whole ? `the flop is ${b.slice(0, 3).map(cs).join('')}` : `the ${STW[i]} is ${cs(b[i])}`,
      cf: whole ? `the flop is ${bd.slice(0, 3).map(cs).join('')} instead (${d || 'a blank'})` : `the ${STW[i]} is ${cs(c)} instead (${d || 'a blank'})` });
  }
  return out;
}
// hero's hand one class up / down: the closest real combo on this board (keeps one of his cards when it can, then the nearest ranks)
function cfHand(spot, dir) {
  const h0 = classify(spot.hero, spot.board); if (!h0 || !h0.strength) return null;
  const si = STRENGTH_KEYS.indexOf(h0.strength); let want = STRENGTH_KEYS[si + dir];
  if (want === 'draw' && h0.draws && h0.draws.length) want = STRENGTH_KEYS[si + dir + Math.sign(dir)]; // L4 (E23): never 'you hold a draw' when he already holds one
  if (!want) return null;
  const bset = new Set(spot.board), [a0, b0] = spot.hero;
  let best = null, bs = Infinity;
  const dist = (x, y) => Math.abs((x >> 2) - (y >> 2)) + ((x & 3) === (y & 3) ? 0 : 0.25);
  for (let x = 0; x < 52; x++) { if (bset.has(x)) continue; for (let y = x + 1; y < 52; y++) {
    if (bset.has(y)) continue;
    const keep = x === a0 || x === b0 || y === a0 || y === b0;
    const d = Math.min(dist(x, a0) + dist(y, b0), dist(x, b0) + dist(y, a0)) + (keep ? 0 : 20);
    if (d >= bs) continue;
    const c = classify([x, y], spot.board); if (!c || c.strength !== want) continue;
    bs = d; best = { cards: [x, y], c };
  } }
  if (!best) return null;
  return { spot: { ...spot, hero: best.cards }, now: `${h0.name}: ${strengthLabel(h0.strength)}`,
    cf: `${cs(best.cards[0])}${cs(best.cards[1])}: ${best.c.name}: ${strengthLabel(want)}, ${["", "one class", "two classes", "three classes", "four classes", "five classes", "six classes"][Math.abs(dir)]} ${dir > 0 ? "up" : "down"}` };
}
// checked to: of the hands that continue vs a bet (call or raise, each opponent as if facing it first), the share hero beats by the river
function vsCallInfo(ctx, spot, seed, pick, opt2 = false) {
  const st = ctx.st, opts = rootOptions(st, spot).filter(o => o.type === 'raise');
  if (!opts.length) return null;
  const bo = opts.find(o => o.key === pick) || opts.reduce((a, o) => (Math.abs(o.to - 0.66 * totalPot(st)) < Math.abs(a.to - 0.66 * totalPot(st)) ? o : a));
  const st2 = actAt(st, st.h, 'raise', bo.to), rng = mulberry(seed ^ 0x7a11ca11);
  let wB = 0, wL = 0, nW = 0, fW = 0, nL = 0, rL = 0, fa = 0, nw = 0; /* fa: the chance everyone folds (L4 s30, bluffs) */ // L4 (E item 2): what the bet runs into: worse hands that fold, better hands that raise
  for (let k = 0; k < 400; k++) {
    const w = sampleWorld(ctx, rng); if (!w) continue;
    const b = ctx.board0.concat(w.runout), mine = evalHand([spot.hero[0], spot.hero[1], ...b]);
    let all = 1; nw++;
    for (let j = 0; j < st2.m; j++) {
      if (j === st2.h || !canActAt(st2, j)) continue;
      const dist = worldDist(ctx, st2, j, w, legalAt(st2, j)), f = dist.get('fold'), c = dist.get('call');
      const pf = f ? f.p : 0, pr = Math.max(0, 1 - pf - (c ? c.p : 0)), v = evalHand([w.c1[j], w.c2[j], ...b]); all *= pf;
      if (mine > v) { nW++; fW += pf; } else if (mine < v) { nL++; rL += pr; }
      const pc = 1 - pf; if (!(pc > 0)) continue;
      if (mine > v) wB += pc; else if (mine < v) wL += pc; else { wB += pc / 2; wL += pc / 2; }
    }
    fa += all;
  }
  const t = wB + wL; if (!(t > 0)) return null;
  // L4 (lead E1): when the pick is a bet, the next smaller size's share too (why the bigger bet earns more, or not)
  let smaller = null;
  if (!opt2 && pick && opts.some(o => o.key === pick)) { const sm = opts.filter(o => o.to < bo.to).sort((a, b) => b.to - a.to)[0]; if (sm) { const r2 = vsCallInfo(ctx, spot, seed, sm.key, true); if (r2) smaller = { key: sm.key, worse: r2.worse, worseFold: r2.worseFold }; } }
  return { smaller, worse: +(wB / t).toFixed(3), better: +(wL / t).toFixed(3), bet: bo.key, worseFold: nW ? +(fW / nW).toFixed(3) : null, betterRaise: nL ? +(rL / nL).toFixed(3) : null, foldAll: nw ? +(fa / nw).toFixed(3) : null, betTo: bo.to };
}
function* factsGen(spot, { options, pick, seed, pool = 'clubwpt', samples = FACT_SAMPLES } = {}) {
  const bb = spot.bb, potBB = spot.pot / bb, fam = famOf(pick), sd = seedFor(spot, seed != null ? { seed } : {}, pool);
  const base = { seed: sd, samples, robust: false, sensitivity: false, flips: false };
  const main = yield* core(spot, base, pool, 1);
  const cut = !!main.ctx.cut, opt = { ...base, forceCut: cut || undefined };
  const m0 = famMargin(main.out, fam);
  const reads = readsFor(spot, main.ctx), bettor = bettorOf(spot), facing = spot.toCall > 0;
  const win = winInfo(main.ctx, spot, sd);
  // the stored edge (multi-seed values): pick minus the best option of another kind; close = under 1 BB, or bands overlap and under 2
  const bar = flipBar(potBB), eps = bar / 2, rows = [];
  // L4 (lead E3, flip noise): every re-ask runs on NOISE_SEEDS seeds (each against a same-seed base). A flip counts only when it flips
  // on every seed; the swing is the mean, its band the min..max, and a band that crosses zero is "no clear push" (dir 'none')
  const seeds = [sd, ...Array.from({ length: NOISE_SEEDS - 1 }, (_, k) => (sd ^ (0x51ed + 0x9e37 * (k + 1))) >>> 0)];
  const m0s = [m0];
  for (const s2 of seeds.slice(1)) { const b2 = yield* core(spot, { ...opt, seed: s2 }, pool, 1); m0s.push(famMargin(b2.out, fam)); }
  const ask = function* (sp2, extra = {}, pl = pool) {
    let first = null, all = true; const sw = [], cfm = [];
    for (let k = 0; k < seeds.length; k++) {
      const { __early, ...ex } = extra; const r = yield* core(sp2, { ...opt, ...ex, seed: seeds[k] }, pl, 1);
      const mm = famMargin(r.out, fam), best = r.out[pickOf(r.out)];
      if (!mm || !m0s[k]) return null;
      const fl = famOf(best.key) !== fam && best.bb > mm.p.bb + bar;
      if (!fl) { all = false; if (extra.__early) return { flips: false, m0: mm.m }; }
      sw.push(m0s[k].m - mm.m); cfm.push(mm.m);
      if (k === 0) first = { r, mm, best };
    }
    const flips = all, { r, mm, best } = first;
    // no flip (another kind ahead by less than the bar is noise): the pick's kind holds, so pickCF names it (pick key when offered)
    const pickCF = flips ? best.key : famOf(best.key) === fam ? best.key : r.out.some(o => o.key === pick) ? pick : mm.p.key;
    const mean = sw.reduce((a, x) => a + x, 0) / sw.length;
    return { pickCF, flips, swingBB: +mean.toFixed(2), band: [+Math.min(...sw).toFixed(2), +Math.max(...sw).toFixed(2)], cfMargin: +(cfm.reduce((a, x) => a + x, 0) / cfm.length).toFixed(2), cfRival: (flips ? mm.p : mm.r).key, ctx: r.ctx }; /* L4 (lead E3): the pick's margin inside the changed spot, not a delta of deltas */
  };
  const row = (id, now, cf, r) => { const cross = r.band && r.band[0] < 0 && r.band[1] > 0; const dir = cross ? 'none' : r.swingBB > eps ? 'pick' : r.swingBB < -eps ? 'other' : 'none'; return { id, now, cf, pickCF: r.pickCF, flips: r.flips, swingBB: r.swingBB, band: r.band, cfMargin: r.cfMargin, cfRival: r.cfRival, dir }; };
  // two-sided inputs: keep the side that flips, else the larger swing
  const two = function* (id, cfs, far = []) {
    let keep = null;
    for (const c of cfs) { if (!c) continue; const r = yield* ask(c.spot, c.extra); if (!r) continue; const x = row(id, c.now, c.cf, r); if (!keep || (x.flips && !keep.flips) || (x.flips === keep.flips && Math.abs(x.swingBB) > Math.abs(keep.swingBB))) keep = x; }
    // L4 (Reasons v2 climb): when the near change holds, a farther one (the next rung) is tried; its first flip becomes the row
    if (keep && !keep.flips) { let last = null; for (const c of far) { if (!c) continue; const r = yield* ask(c.spot, c.extra); if (!r) continue; const x = row(id, c.now, c.cf, r); if (x.flips) { keep = x; last = null; break; } last = x; }
      if (last && !keep.flips && id === 'hand') keep.reach = last.cf; } /* L4 (lead E1): the farthest hand change tried that still holds, for "even with X" */
    if (keep) rows.push(keep);
  };
  const fr = focusRead({ reads, bettor, toCall: spot.toCall });
  yield* two('players', [cfPlayers(spot, bettor != null ? bettor : fr ? fr.seat : null)]);
  yield* two('board', [cfBoard(spot)]);
  yield* two('stack', [cfStack(spot, 2), cfStack(spot, 0.5)]);
  yield* two('size', [cfSize(spot, 0.5), cfSize(spot, 1.5)]);
  if (fr && ALT_READ[fr.arch]) {
    const to = ALT_READ[fr.arch], rd = (a) => ({ spot: { ...spot, reads: { ...(spot.reads || {}), [fr.seat]: { archetype: a, conf: 1 } } }, now: `${fr.pos}${fr.seat === bettor ? ' (the bettor)' : ''} read as ${NAMES[fr.arch]} (${n10(fr.p)} in 10)`, cf: `${fr.pos} as ${NAMES[a]}` });
    yield* two('read', [rd(to)], [...new Set([fr.arch2, 'fish', 'maniac', 'nit', 'reg', 'bigfish', 'casual'])].filter(a => a && NAMES[a] && a !== to && a !== fr.arch).map(rd)); /* the read's own second guess first, then every other type */
  }
  const fw = (d) => `everyone facing a bet folds ${Math.round(Math.abs(d) * 100)} in 100 ${d > 0 ? 'more' : 'less'} often`;
  yield* two('fold', [READ_SHIFT, -READ_SHIFT].map(d => ({ spot, extra: { foldShift: d }, now: 'players facing a bet fold as read', cf: fw(d) })));
  yield* two('hand', [cfHand(spot, 1), cfHand(spot, -1)], [2, -2, 3, -3, 4, -4, 5, -5, 6, -6].map(k => cfHand(spot, k))); /* L4 (lead E1): a clear spot names the smallest hand change that flips it, however far */
  // L4 (lead A): a clear spot (no flip anywhere) tries the last board card swapped for cards that change the texture; the first
  // that flips on every seed replaces the board row, so anchor 4 has a real neighbour he can see
  // L4 (lead 6): a clear spot with no flip anywhere searches wide: every card in the last board slot (and the turn on a river), then
  // every other read type for every opponent. Each candidate stops at the first seed that does not flip; of the flips on all seeds
  // the most natural is kept (his hand class unchanged, a named board change, the last card), then the biggest swing
  const pk0 = options.find(o => o.key === pick), rv0 = options.filter(o => famOf(o.key) !== fam).sort((a, b) => b.bb - a.bb)[0];
  const clear0 = pk0 && rv0 && pk0.bb - rv0.bb >= 1;
  let nearest = null;
  if (clear0 && !rows.some(r => r.flips)) {
    let best = null, near = null;
    for (const c of wideCards(spot)) { if (best && c.nat < best.nat) continue; const r = yield* ask(c.spot, { __early: true }); if (r && !r.flips && r.m0 != null && !c.moved && (!near || r.m0 < near.m0)) near = { m0: r.m0, c: { ...c, id: 'board' } }; /* L4 (s27): the nearest keeps his own hand class */ if (!r || !r.flips) continue; const x = row('board', c.now, c.cf, r);
      if (!best || c.nat > best.nat || (c.nat === best.nat && Math.abs(x.swingBB) > Math.abs(best.x.swingBB))) best = { nat: c.nat, x }; }
    if (best) { const i = rows.findIndex(q => q.id === 'board'); if (i >= 0) rows.splice(i, 1, best.x); else rows.splice(Math.min(1, rows.length), 0, best.x); }
    else for (const rd0 of reads) { let hit = null;
      for (const a of ['nit', 'reg', 'casual', 'fish', 'bigfish', 'maniac']) { if (a === rd0.arch || !NAMES[a]) continue;
        const sp2 = { ...spot, reads: { ...(spot.reads || {}), [rd0.seat]: { archetype: a, conf: 1 } } }, r = yield* ask(sp2, { __early: true });
        const rn = `${rd0.pos}${rd0.seat === bettor ? ' (the bettor)' : ''} read as ${NAMES[rd0.arch]} (${n10(rd0.p)} in 10)`;
        if (r && !r.flips && r.m0 != null && (!near || r.m0 < near.m0)) near = { m0: r.m0, c: { id: 'read', spot: sp2, now: rn, cf: `${rd0.pos} as ${NAMES[a]}` } };
        if (!r || !r.flips) continue;
        hit = row('read', `${rd0.pos}${rd0.seat === bettor ? ' (the bettor)' : ''} read as ${NAMES[rd0.arch]} (${n10(rd0.p)} in 10)`, `${rd0.pos} as ${NAMES[a]}`, r); break; }
      if (hit) { const i = rows.findIndex(q => q.id === 'read'); if (i >= 0) rows.splice(i, 1, hit); else rows.push(hit); break; } }
    // L4 (s33, lead D): still nothing: the stacks four times and a quarter as deep, the bet twice and a third as big
    if (!rows.some(r => r.flips)) for (const [id, c] of [['stack', cfStack(spot, 4)], ['stack', cfStack(spot, 0.25)], ['size', cfSize(spot, 2)], ['size', cfSize(spot, 0.33)]]) {
      if (!c) continue; const r = yield* ask(c.spot, { ...(c.extra || {}), __early: true });
      if (r && !r.flips && r.m0 != null && (!near || r.m0 < near.m0)) near = { m0: r.m0, c: { ...c, id } };
      if (!r || !r.flips) continue;
      const x = row(id, c.now, c.cf, r), i = rows.findIndex(q => q.id === id); if (i >= 0) rows.splice(i, 1, x); else rows.push(x); break;
    }
    // L4 (lead s22): nothing flips: the single card that came closest (first seed), re-asked on every seed, is stored as the nearest
    if (!rows.some(r => r.flips) && near) { const r = yield* ask(near.c.spot, near.c.extra || {}); if (r) nearest = { id: near.c.id || 'board', now: near.c.now, cf: near.c.cf, pickCF: r.pickCF, cfMargin: r.cfMargin, band: r.band }; }
  }
  rows.push({ id: 'street', now: STREET_LEFT[spot.street] || spot.street, cf: '', pickCF: null, flips: false, swingBB: null, dir: 'none' });
  { const r = yield* ask(spot, {}, 'reg'); if (r) { const x = row('reg', 'the table as read (loose ClubWPT players)', 'a table of regulars', r);
    /* L4 (s41, E13/E14): how often everyone folds to the bet or raise, at this table and at a table of regulars (the reason on the line) */
    if (r.ctx && (fam === 'r' || famOf(r.pickCF || '') === 'r')) { const k = fam === 'r' ? pick : r.pickCF; const a = vsCallInfo(main.ctx, spot, sd, k, true), b2 = vsCallInfo(r.ctx, spot, sd, k, true); if (a && b2 && a.foldAll != null && b2.foldAll != null) { x.foldNow = a.foldAll; x.foldReg = b2.foldAll; } }
    rows.push(x); } }
  return factsRules({ v: FACTS_V, win: win ? win.eq : null, need: facing ? +(spot.toCall / (spot.pot + spot.toCall)).toFixed(3) : null,
    vsCall: facing ? null : vsCallInfo(main.ctx, spot, sd, pick),
    vsRaise: facing && fam !== 'f' ? (() => { const rr = fam === 'r' ? options.find(o => o.key === pick) : options.filter(o => famOf(o.key) === 'r').sort((a, b) => b.bb - a.bb)[0]; const cl = options.find(o => o.key === 'call'); const v = rr ? vsCallInfo(main.ctx, spot, sd, rr.key, true) : null; return v ? { ...v, gapBB: cl ? +(cl.bb - rr.bb).toFixed(2) : null } : null; })() : null, /* L4 (s28, H16/L17): facing a bet, what the raise runs into (the pick's raise, or the best raise on a call pick) and calling minus raising */ edgeBB: null, close: null, inputs: rows, tipped: null,
    bettor: bettor != null ? { seat: bettor, pos: seatPos(spot, bettor) } : null, later: null, ...(nearest ? { nearest } : {}) }, options, pick, { potBB, toCallBB: spot.toCall / bb });
}
// the SPEC's rules over the stored option table and the rows (also used to re-apply them to stored facts without re-solving):
// edgeBB = pick minus the rival (best option of another kind); close = edge < 1, or the rival's band reaches the pick's and edge < 2;
// a row's pickCF is of another kind exactly when it flips; tipped = null when close, else the first flipping row in TIPPED_ORDER,
// else (no flip) the row with the largest |swingBB| (street excluded).
export function factsRules(f, options, pick, price = null) {
  if (price) f.later = laterOf(f, price.potBB, price.toCallBB, options);
  const fam = famOf(pick), pk = options.find(o => o.key === pick);
  const rv = options.filter(o => famOf(o.key) !== fam).sort((a, b) => b.bb - a.bb)[0] || null;
  f.edgeBB = pk && rv ? +(pk.bb - rv.bb).toFixed(2) : null;
  const overlap = !!(pk && rv && rv.hi != null && pk.lo != null && rv.hi >= pk.lo);
  f.close = f.edgeBB != null && (f.edgeBB < 1 || (overlap && f.edgeBB < 2));
  for (const r of f.inputs) if (r.pickCF && !r.flips && famOf(r.pickCF) !== fam) r.pickCF = pick;
  const flipping = f.inputs.filter(r => r.flips);
  f.tipped = f.close ? null : flipping.length ? (TIPPED_ORDER.find(id => flipping.some(r => r.id === id)) || flipping[0].id)
    : (f.inputs.filter(r => r.id !== 'street').sort((a, b) => Math.abs(b.swingBB || 0) - Math.abs(a.swingBB || 0))[0] || {}).id || null;
  return f;
}
// L4 (E item 1): the later-street effect of a call, from stored numbers only: the engine's call value (call minus fold, BB) minus the
// one-street pot-odds value (win x (pot + call) - call). Positive: what he wins after the call (later bets, implied odds) is worth more
// than the bare price shows; negative: raises behind him and later bets cost more. null when not facing a bet or no call is offered.
export function laterOf(f, potBB, toCallBB, options) {
  if (!(toCallBB > 0) || f.win == null) return null;
  const call = options.find(o => o.key === 'call'), fold = options.find(o => o.key === 'fold'); if (!call) return null;
  const po = f.win * (potBB + toCallBB) - toCallBB, eng = call.bb - (fold ? fold.bb : 0);
  return { potOddsBB: +po.toFixed(2), callBB: +eng.toFixed(2), laterBB: +(eng - po).toFixed(2) };
}
export function factsFor(spot, opts) { const g = factsGen(spot, opts); for (;;) { const r = g.next(); if (r.done) return r.value; } }

// Test/diagnostic helper: posterior marginals per villain seat plus the posterior-weighted mean strength
// (equity vs one random hand) of the hands they could hold.
export function posteriorSummary(spot, { pool = 'clubwpt' } = {}) {
  const ctx = prepare(spot, {}, pool);
  const out = {};
  for (const seat of Object.keys(ctx.post)) {
    const p = ctx.post[seat]; let s = 0;
    for (let i = 0; i < p.n; i++) s += p.w[i] * equityVsRandom(spot.board, 1, p.c1[i], p.c2[i]);
    out[seat] = { marg: ctx.marg[seat], meanStrength: p.total > 0 ? s / p.total : 0, n: p.n };
  }
  return out;
}
// tools only (tools/score/v24-onepair/diag.mjs): the pieces of one rollout, so each step can be swapped for the truth
export const _parts = { prepare, seedCtx, actAt, playOut, heroHeuristic, heroLook, lookAct, legalAt, totalPot, liveCount, seedFor, rootOptions, normalizeEntries, settlePlan, settleWith, shiftFold, exactTurn };
