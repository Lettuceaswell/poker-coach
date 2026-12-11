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
//    hero's later decisions by a fixed stated heuristic (see CONTINUATION text). Common random
//    numbers across options.
//  * Intervals: 95% from the per-world sample variance (normal approx, batches of 64 worlds);
//    exact enumeration reports a numerical half-width of one chip (1/bb BB: the engine floors rake to whole chips).
import { evalHand, chen } from '../cards.js';
import { CLUB_PERSONAS, CLUB_WEIGHTS, CLUB_MODEL_VERSION, callExp, bluffOf, raiseBluffOf, bluffSizedLikeValue } from '../bots.js';
import { scoreHands } from './eval7.js';
import { POSITIONS } from '../preflop-tree.js';
import { classify } from '../handclass.js';

export const ARCH = ['reg', 'casual', 'fish', 'bigfish', 'maniac'];
const SIMS = 160; // decide()'s equity sample count

// ---------------------------------------------------------------- alt pools / model hash
// 'reg': every seat is the regular. 'shifted': CLUB_WEIGHTS mix with every archetype 20% tighter
// (stick x0.8; preflop play threshold x1.2 = a higher chen bar = fewer hands) and 20% more
// aggressive (aggr, bluff x1.2, aggr capped at 0.95).
const SHIFT = { stick: 0.8, play: 1.2, aggr: 1.2, bluff: 1.2, bluffR: 1.2, bluffRR: 1.2 };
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
// ALT_POOLS[name] = {personas:{archetype:{play,raise,threeBet,aggr,bluff,stick,noise}}, weights:{archetype:w}} (gauge v8 reads this shape)
export const ALT_POOLS = {
  reg: { personas: Object.fromEntries(ARCH.map(a => [a, { ...CLUB_PERSONAS[a] }])), weights: { reg: 1, casual: 0, fish: 0, bigfish: 0, maniac: 0 } },
  shifted: { personas: shifted(), weights: { ...CLUB_WEIGHTS }, shift: SHIFT },
};
export function paramsFor(pool) {
  const alt = ALT_POOLS[pool];
  return alt ? alt.personas : Object.fromEntries(ARCH.map(a => [a, { ...CLUB_PERSONAS[a] }]));
}
function priorFor(pool) { return (ALT_POOLS[pool] || { weights: CLUB_WEIGHTS }).weights; }
function hash64(str) { // pure-JS 64-bit FNV-1a style, two 32-bit lanes -> 16 hex
  let h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0xdeadbeef;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0; h2 = (h2 ^ (h2 >>> 13)) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}
export const PERSONA_HASH = hash64(JSON.stringify(CLUB_PERSONAS) + JSON.stringify(CLUB_WEIGHTS) + 'v' + CLUB_MODEL_VERSION);
export const MODEL = 'clubwpt-' + PERSONA_HASH;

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
const boardKey = (b) => b.slice().sort((x, y) => x - y).join(',');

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
  const sortedAll = Int32Array.from(sc).sort();
  const byCard = Array.from({ length: 52 }, () => []);
  for (let i = 0; i < n; i++) { byCard[c1[i]].push(sc[i]); byCard[c2[i]].push(sc[i]); }
  const sortedCard = byCard.map(a => Int32Array.from(a).sort());
  t = { n, c1, c2, sc, idx, sortedAll, sortedCard };
  return cacheSet(tableCache, key, t, 1000);
}
function lowerBound(a, v) { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < v) lo = m + 1; else hi = m; } return lo; }
function upperBound(a, v) { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= v) lo = m + 1; else hi = m; } return lo; }
// P(beat), P(tie) of combo index i against ONE random disjoint hand (card removal exact)
function oneParts(t, i, out) {
  const v = t.sc[i], x1 = t.c1[i], x2 = t.c2[i];
  const lessAll = lowerBound(t.sortedAll, v), leAll = upperBound(t.sortedAll, v);
  const a = t.sortedCard[x1], b = t.sortedCard[x2];
  const less = lessAll - lowerBound(a, v) - lowerBound(b, v); // combo i itself is in both lists
  const le = leAll - upperBound(a, v) - upperBound(b, v) + 1;
  const tot = t.n - a.length - b.length + 1; // combos disjoint from i
  out[0] = less / tot; out[1] = (le - less) / tot;
}
const BINOM = [[1], [1, 1]];
for (let n = 2; n <= 9; n++) { const r = [1]; for (let k = 1; k < n; k++) r.push(BINOM[n - 1][k - 1] + BINOM[n - 1][k]); r.push(1); BINOM.push(r); }
const PARTS = [0, 0];
// share vs nOpp random hands, treating opponents as independent given the board (card removal between
// opponents ignored; checked against full Monte Carlo in the BR-004 test)
function eRiver(board5, nOpp, c1, c2) { return eRiverT(riverTable(board5), nOpp, c1, c2); }
function eRiverT(t, nOpp, c1, c2) {
  const i = t.idx[c1 * 52 + c2];
  oneParts(t, i, PARTS);
  const a = PARTS[0], b = PARTS[1];
  if (nOpp <= 1) return a + b / 2;
  let share = 0;
  for (let j = 0; j <= nOpp; j++) share += BINOM[nOpp][j] * Math.pow(b, j) * Math.pow(a, nOpp - j) / (j + 1);
  return share;
}
// EXACT share vs two random opponents (disjoint from each other, the hero and the board) on a river table.
// Counts ordered disjoint pairs by category (L weaker, T tie, G stronger) as |A||B| minus the pairs that share a card.
const CNT = { L: new Float64Array(52), T: new Float64Array(52), G: new Float64Array(52) };
function eExact2(t, c1, c2) {
  const i = t.idx[c1 * 52 + c2], v = t.sc[i];
  const CL = CNT.L, CT = CNT.T, CG = CNT.G;
  let sL = 0, sT = 0, sG = 0, sLL = 0, sTT = 0, sLT = 0, sAll = 0, N = 0;
  for (let c = 0; c < 52; c++) {
    const a = t.sortedCard[c];
    if (!a || !a.length || c === c1 || c === c2) { CL[c] = CT[c] = CG[c] = 0; continue; }
    let l = lowerBound(a, v), e = upperBound(a, v) - l, g = a.length - l - e;
    for (let h = 0; h < 2; h++) {
      const x = h ? c2 : c1, j = t.idx[c * 52 + x];
      if (j < 0) continue;
      const s2 = t.sc[j]; if (s2 < v) l--; else if (s2 === v) e--; else g--;
    }
    CL[c] = l; CT[c] = e; CG[c] = g;
    sL += l; sT += e; sG += g; sLL += l * (l - 1); sTT += e * (e - 1); sLT += l * e; sAll += (l + e + g) * (l + e + g - 1);
  }
  const nL = sL / 2, nT = sT / 2, nG = sG / 2; N = nL + nT + nG;
  const tot = N * (N - 1) - sAll;
  if (!(tot > 0)) return 0.5;
  const pLL = nL * (nL - 1) - sLL, pTT = nT * (nT - 1) - sTT, pLT = nL * nT - sLT;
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
  s = { K, mx, ties, lo, hi };
  t.scen.set(key, s);
  return s;
}
// full multi-opponent Monte Carlo on a river table (keeps card removal between opponents)
function eMC(board5, nOpp, c1, c2, K) { return eMCT(riverTable(board5), nOpp, c1, c2, K); }
function eMCT(t, nOpp, c1, c2, K) {
  const i = t.idx[c1 * 52 + c2], s = scenFor(t, nOpp, K);
  const v = t.sc[i], ml = maskLo(c1) | maskLo(c2), mh = maskHi(c1) | maskHi(c2);
  let sum = 0, cnt = 0;
  for (let k = 0; k < K; k++) {
    if ((s.lo[k] & ml) || (s.hi[k] & mh)) continue;
    cnt++;
    if (v > s.mx[k]) sum += 1; else if (v === s.mx[k]) sum += 1 / (1 + s.ties[k]);
  }
  return cnt ? sum / cnt : 0.5;
}
// Equity vs nOpp random hands of combo (c1,c2) on a board of 3..5 cards, cached.
const eCache = new Map();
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
  if (turnTableLists.size >= 16) turnTableLists.delete(turnTableLists.keys().next().value);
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
  const rng = mulberry(seedOf(boardKey(board)) + 17);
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
  const key = boardKey(board) + '|' + nOpp + '|' + (c1 < c2 ? c1 * 52 + c2 : c2 * 52 + c1);
  const hit = eCache.get(key);
  if (hit !== undefined) return hit;
  const on = new Set(board); on.add(c1); on.add(c2);
  const rest = []; for (let c = 0; c < 52; c++) if (!on.has(c)) rest.push(c);
  let v;
  if (board.length === 4) {
    let sum = 0, n = 0;
    for (const t of turnTables(board)) {
      if (t.idx[c1 * 52 + c2] < 0) continue;
      sum += nOpp === 1 ? eRiverT(t, 1, c1, c2) : nOpp === 2 ? eExact2(t, c1, c2) : eMCT(t, nOpp, c1, c2, 500); n++;
    }
    v = sum / n;
  } else {
    const big = nOpp >= 4; // B-166: 5+ players price thousands of hands per seat; the lighter design keeps a 6-way answer near a second
    const M = big ? FLOP_RUNOUTS : nOpp >= 2 ? FLOP_RUNOUTS_MW : FLOP_RUNOUTS, MC_M = big ? 24 : 48, step = Math.max(1, Math.floor(M / MC_M));
    const tl = flopTables(board, M);
    let sumI = 0, corr = 0, nI = 0, nC = 0;
    for (let m = 0; m < tl.length; m++) {
      const t = tl[m];
      if (t.idx[c1 * 52 + c2] < 0) continue; // this runout uses one of the hand's own cards
      const ind = eRiverT(t, nOpp, c1, c2);
      sumI += ind; nI++;
      // control variate: the independence shortcut is biased for weak hands multiway; correct it on a subset
      if (nOpp > 1 && m % step === 0 && nC < MC_M) { corr += (nOpp === 2 ? eExact2(t, c1, c2) : eMCT(t, nOpp, c1, c2, 700)) - ind; nC++; }
    }
    v = sumI / nI + (nC ? corr / nC : 0);
  }
  return cacheSet(eCache, key, v, 200000) && v;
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
    if (pBluff > 0) { // A-RIVER: bluffs sized like value bets where bots.decide does (bluffSizedLikeValue), else half pot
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
    const pR = ge(P.raise), pP = ge(P.play);
    if (action === 'raise') return pR;
    if (action === 'fold') return 1 - pP;
    return pP - pR + (sit.canCheck ? 1 - pP : 0); // call (or BB check: either path)
  }
  const p3 = sit.rc < 4 ? ge(P.threeBet) : 0;
  const need = P.play + Math.log2(1 + sit.toCallBB) * 1.6 / P.stick;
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
    let cb = bb, rc = 0;
    for (const a of hist) {
      if (a.street !== 'preflop') continue;
      const toCall = Math.max(0, cb - bets[a.seat]);
      const fromBtn = (a.seat - spot.button + n) % n;
      const bonus = (fromBtn === 0 || fromBtn === n - 1) ? 1 : 0;
      (pre[a.seat] ||= []).push({ type: a.type, bonus, unopened: cb <= bb, canCheck: toCall === 0, toCallBB: toCall / bb, rc });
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
      const Eact = post.map(o => allCombos.map(([x, y]) => equityVsRandom(spot.board.slice(0, STREET_IDX[o.street] + 2), o.opps, x, y)));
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
function sampleWorld(ctx, rng) {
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
    if (need === 2 && ctx.turnPool) { // flop: turn cards come from a small fixed pool so equity tables are reused across worlds
      const pool = ctx.turnPool.filter(c => !used.has(c));
      if (pool.length) { const t = pool[Math.floor(rng() * pool.length)]; w.runout.push(t); used.add(t); rest.splice(rest.indexOf(t), 1); }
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

// ---------------------------------------------------------------- flop/turn rollouts (hero later = fixed heuristic)
const CONTINUATION_ROLL = 'After this choice I assume you play on like this: when they bet, you call or fold by how often your hand would win by the river against the hands that bet like that, compared with the price of the call; you bet about two thirds of the pot when you are well ahead; with a draw against one or two players you bet it too (a rough credit for semi-bluffs). Their moves are drawn from our model of how this table plays.';
const CONTINUATION_RIVER_CUT = 'On the river I work out your reply to each of their possible moves by what it is worth against the hands they could hold. With this many players I shorten it: once someone bets, the others only call or fold.';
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
function heroView(ctx, w, st, agg) {
  const b = boardOf(ctx, w, st), { m, h } = st;
  let mask = 0; for (let j = 0; j < m; j++) if (j !== h && !st.folded[j]) mask |= 1 << j;
  const live = agg ? agg.filter(a => (mask >> a.pos) & 1) : [];
  const key = boardKey(b) + '|' + mask + '|' + live.map(a => a.pos + a.kind + a.len).join(',');
  let v = ctx.vCache.get(key);
  if (v) return v;
  const bs = new Set(b); bs.add(ctx.spot.hero[0]); bs.add(ctx.spot.hero[1]);
  const P = ctx.pseudo, wt = new Float64Array(P.length).fill(1), ok = new Uint8Array(P.length);
  for (let k = 0; k < P.length; k++) {
    const pw = P[k]; let good = 1;
    for (let j = 0; j < m && good; j++) if ((mask >> j) & 1) if (bs.has(pw.c1[j]) || bs.has(pw.c2[j])) good = 0;
    ok[k] = good;
  }
  for (const a of live) { // re-weight by each later bet/raise: rank of the seat's pseudo hand on the board it was made on
    const bb = b.slice(0, a.len), sc = new Float64Array(P.length), idx = [];
    for (let k = 0; k < P.length; k++) if (ok[k]) { sc[k] = evalHand([P[k].c1[a.pos], P[k].c2[a.pos], ...bb]); idx.push(k); }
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
  const mine = evalHand([ctx.spot.hero[0], ctx.spot.hero[1], ...b]);
  const need = 5 - b.length, deck = ctx.fillDeck;
  let sq = 0, se = 0, tw = 0;
  for (let k = 0; k < P.length; k++) {
    if (!ok[k] || !(wt[k] > 0)) continue;
    const pw = P[k];
    let best = true, ties = 1;
    for (let j = 0; j < m; j++) if ((mask >> j) & 1) { const x = evalHand([pw.c1[j], pw.c2[j], ...b]); if (x > mine) { best = false; break; } if (x === mine) ties++; }
    const qk = best ? 1 / ties : 0;
    let ek = qk;
    if (need > 0) {
      const used = new Set(bs); for (let j = 0; j < m; j++) if ((mask >> j) & 1) { used.add(pw.c1[j]); used.add(pw.c2[j]); }
      const full = b.slice(); let off = (k * 7) % deck.length;
      for (let t = 0; t < deck.length && full.length < 5; t++) { const c = deck[(off + t) % deck.length]; if (!used.has(c)) { full.push(c); used.add(c); } }
      const me = evalHand([ctx.spot.hero[0], ctx.spot.hero[1], ...full]);
      let bst = true, tie = 1;
      for (let j = 0; j < m; j++) if ((mask >> j) & 1) { const x = evalHand([pw.c1[j], pw.c2[j], ...full]); if (x > me) { bst = false; break; } if (x === me) tie++; }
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
function playOut(ctx, w, st0, first, rng) {
  let st = actAt(st0, st0.h, first.type, first.to);
  let guard = 0;
  const agg = [];
  while (!st.term && guard++ < 60) {
    const pos = st.toAct;
    if (pos === st.h) { const a = heroHeuristic(ctx, w, st, agg); st = actAt(st, pos, a.type, a.to); continue; }
    const L = legalAt(st, pos);
    const ent = [...worldDist(ctx, st, pos, w, L).values()];
    let u = rng(), pick = ent[ent.length - 1];
    for (const e of ent) { u -= e.p; if (u < 0) { pick = e; break; } }
    if (pick.type === 'raise') agg.push({ pos, kind: L.canCheck ? 'bet' : 'raise', len: STREET_IDX[st.street] + 2 });
    st = actAt(st, pos, pick.type, pick.to);
  }
  const b = ctx.board0.concat(w.runout);
  const sc = []; for (let j = 0; j < st.m; j++) sc.push(st.folded[j] ? -1 : evalHand([w.c1[j], w.c2[j], ...b]));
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

// ---------------------------------------------------------------- the answer
const Z95 = 1.96;
export const BANNED_RE = /\b(exact|exactly|solved|solves|best|better|clearly|clear|ev|equity|range|ranges|node|mdf|gto)\b/i;
const NAMES = { reg: 'a regular', casual: 'a casual player', fish: 'a calling station', bigfish: 'a big fish', maniac: 'a maniac' };
const TRAIT = { reg: 'mixes in some bluffs', casual: 'plays passively and rarely bluffs', fish: 'calls too much and rarely bluffs', bigfish: 'calls too much and rarely bluffs', maniac: 'bets and raises a lot, bluffs included' };
function prepare(spot, opts, pool) {
  const toy = !!opts.villainRanges;
  const params = paramsFor(pool), prior = priorFor(pool);
  const st = buildState(spot);
  const dead = new Set([...spot.hero, ...spot.board]);
  const { post, marg, trace } = makePosterior(spot, params, prior, pool === 'clubwpt', toy ? opts.villainRanges : null, dead);
  const ctx = { spot, st, board0: spot.board.slice(), dead, params, post, marg, trace, rake: spot.rake || null, policy: toy ? (opts.policy || null) : null, qCache: new Map(), vCache: new Map(), pseudo: [], toy, oldCont: !!opts.oldContinuation };
  if (ctx.toy) { ctx.st.trackHist = true; ctx.st.hist = (spot.history || []).slice(); }
  return ctx;
}
// the turn-card pool (flop spots) and the 40 pseudo posterior hands, drawn in this order from the spot's seed: shared by core()
// and reasonFromStored() so a rebuilt reason sees the same hero-strength cue as the priced answer
function seedCtx(ctx, spot, seed) {
  const rng0 = mulberry(seed ^ 0x9e3779b9);
  if (spot.board.length === 3) { // fixed pool of 10 turn cards
    const rest = []; for (let c = 0; c < 52; c++) if (!ctx.dead.has(c)) rest.push(c);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rng0() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    ctx.turnPool = rest.slice(0, 10);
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
  if (spot.street === 'river') {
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
        const w = sampleWorld(ctx, mulberry((seed + Math.imul(wi + 1, 2654435761)) >>> 0));
        if (!w) continue;
        for (let oi = 0; oi < out.length; oi++) {
          const v = playOut(ctx, w, st, options[oi], mulberry((seed ^ Math.imul(wi + 7, 40503)) >>> 0)) / bb;
          sum[oi] += v; sum2[oi] += v * v;
        }
        n++;
      }
      let bi = 0;
      for (let oi = 0; oi < out.length; oi++) { const mean = sum[oi] / n; out[oi].bb = mean; const sd = Math.sqrt(Math.max(0, sum2[oi] / n - mean * mean) * n / Math.max(1, n - 1)); const hw = n > 1 ? Z95 * sd / Math.sqrt(n) : 9; out[oi].lo = mean - hw; out[oi].hi = mean + hw; out[oi].n = n; if (mean > out[bi].bb) bi = oi; }
      yield Math.min(0.95, 0.1 + 0.85 * n / target);
      if (!opts.samples) {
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

const listWords = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
function behaviour(c) {
  const m = c.marg;
  const mass = (ks) => ks.reduce((a, k) => a + (m[k] || 0), 0);
  const top = ARCH.reduce((a, k) => ((m[k] || 0) > (m[a] || 0) ? k : a), 'reg');
  const topOf = (ks) => ks.reduce((a, k) => ((m[k] || 0) > (m[a] || 0) ? k : a), ks[0]);
  return { m, top, mTop: m[top] || 0, station: mass(['fish', 'bigfish']), passive: mass(['casual', 'fish', 'bigfish']), maniac: m.maniac || 0,
    topStation: topOf(['fish', 'bigfish']), topPassive: topOf(['casual', 'fish', 'bigfish']) };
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
// the one action that raised the named type's share most (null when no action moved it by 5 points or more)
function keyAction(spot, s, trace, ai) {
  const acc = trace && trace[s]; if (!acc || acc.length < 2) return null;
  const share = acc.map(r => { const t = r.reduce((a, x) => a + x, 0); return t > 0 ? r[ai] / t : 0; });
  const ph = actionPhrases(spot, s); if (ph.length !== acc.length - 1) return null;
  let bk = -1, bd = 0.05;
  for (let k = 1; k < share.length; k++) if (share[k] - share[k - 1] > bd) { bd = share[k] - share[k - 1]; bk = k - 1; }
  return bk < 0 ? null : ph[bk];
}
export function readsFor(spot, ctx) {
  const marg = ctx.marg;
  return spot.live.filter(s => s !== spot.heroSeat).map(s => {
    const m = marg[s] || {}, ks = ARCH.slice().sort((a, b) => (m[b] || 0) - (m[a] || 0));
    const r = { seat: s, pos: seatPos(spot, s), arch: ks[0], p: +(m[ks[0]] || 0).toFixed(2) };
    const why = keyAction(spot, s, ctx.trace, ARCH.indexOf(ks[0])); if (why) r.why = why;
    if ((m[ks[1]] || 0) >= READ_SECOND) { r.arch2 = ks[1]; r.p2 = +m[ks[1]].toFixed(2); }
    // the group a reason may name instead of a single type (buildReason subj): shown when it is sure and the single type is not
    if (r.p < READ_SURE) {
      const loose = (m.fish || 0) + (m.bigfish || 0), passive = loose + (m.casual || 0);
      if ((ks[0] === 'fish' || ks[0] === 'bigfish') && loose >= READ_SURE) r.group = { name: 'loose and passive', p: +loose.toFixed(2) };
      else if (ks[0] !== 'maniac' && ks[0] !== 'reg' && passive >= READ_SURE) r.group = { name: 'passive', p: +passive.toFixed(2) };
    }
    return r;
  });
}
// B-014: the reason names the archetype that triggered its rule (not just the single most likely type), says "bets" or "raises"
// from the actual action on this street, and prices the pick against the option it names.
// HEAL W1-WIRE (B-145, the W1-HAND hand-off): the fold reason names what HE holds from handclass.js, not "medium hands" for everything
const HELD_NOUN = { weak: 'a weak pair', medium: 'one decent pair', strong: 'even a strong hand', veryStrong: 'even a very strong hand', monster: 'even your hand' };
function heldNoun(spot) {
  let c = null; try { c = spot.hero && spot.board && spot.board.length >= 3 ? classify(spot.hero, spot.board) : null; } catch { c = null; }
  return (c && HELD_NOUN[c.strength]) || 'your hand';
}
function buildReason(spot, ctx, res, pickIdx, close, runnerIdx, q) {
  const o = res.options, pk = o[pickIdx], st = ctx.st;
  const seats = spot.live.filter(s => s !== spot.heroSeat);
  const street = (spot.history || []).filter(a => a.street === spot.street);
  const hist = street.filter(a => a.type === 'raise' && a.seat !== spot.heroSeat);
  const aggSeat = hist.length ? hist[hist.length - 1].seat : null;
  let focus = aggSeat != null ? aggSeat : seats[0];
  if (aggSeat == null && seats.length > 1) {
    let bestS = -1; for (const s of seats) { const b = behaviour({ marg: ctx.marg[s] }); if (b.station > bestS) { bestS = b.station; focus = s; } }
  }
  const b = behaviour({ marg: ctx.marg[focus] || {} });
  const field = seats.length > 1 && aggSeat == null;
  const pos = seatPos(spot, focus);
  // the subject of a claim: the type's name when the read behind the claim is sure (READ_SURE), else the seat with "probably"
  // c = the named type's own share; g = the mass of the group the claim is about (stations, passive players) with its plain name
  const subj = (arch, c, g = 0, gName = null) => {
    if (field) return { n: 'the field', h: Math.max(c, g) >= READ_SURE ? '' : 'probably ' };
    if (c >= READ_SURE) return { n: NAMES[arch], h: '' };
    if (gName && g >= READ_SURE) return { n: gName, h: '' };
    return { n: pos, h: 'probably ' };
  };
  const cap = (w) => (w.startsWith('UTG') || /^[A-Z]{2}/.test(w) ? w : w[0].toUpperCase() + w.slice(1));
  // the archetype behind each description, its own trait words (never a regular's trait on a station), and the mass the claim rests on
  const trait = b.station >= 0.45 ? { arch: b.topStation, verb: TRAIT.fish, c: b.m[b.topStation] || 0, g: b.station, gName: 'a loose, passive player' }
    : b.maniac >= 0.4 ? { arch: 'maniac', verb: TRAIT.maniac, c: b.maniac }
    : b.passive >= 0.6 ? { arch: b.topPassive, verb: TRAIT.casual, c: b.m[b.topPassive] || 0, g: b.passive, gName: 'a passive player' }
    : { arch: b.top, verb: TRAIT[b.top], c: b.mTop };
  const S = subj(trait.arch, trait.c, trait.g, trait.gName), who = S.n, Who = cap(who), verb = S.h + trait.verb;
  // what the aggressor actually did on this street: the first raise of a street is a bet
  let aggVerb = 'bets';
  if (aggSeat != null) { const last = street.lastIndexOf(hist[hist.length - 1]); aggVerb = street.slice(0, last).some(a => a.type === 'raise') ? 'raises' : 'bets'; }
  const toCallBB = spot.toCall / spot.bb;
  const type = pk.key.split(':')[0];
  // close text names only the options whose band reaches the pick's and that cost under 1 BB: the rest are not "either is fine" (B-003, B-004)
  const near = close ? o.filter((x, i) => i !== pickIdx && x.hi >= pk.lo && pk.bb - x.bb < 1) : [];
  if (near.length) {
    return { code: 'close', text: `Close: ${listWords([pk, ...near].map(x => x.label))} are within the margin of error here, so ${near.length > 1 ? 'any of them' : 'either'} is fine. The player to beat is ${S.h || field ? who : 'most likely ' + who}, who ${verb}.` };
  }
  // the comparison is the best option of a different action (fold / check-call / bet-raise), so the gap is "raise vs call", not raise vs another raise size
  const famOf = (k) => { const t = k.split(':')[0]; return t === 'check' || t === 'call' ? 'c' : t === 'fold' ? 'f' : 'r'; };
  const diff = o.filter((x, i) => i !== pickIdx && famOf(x.key) !== famOf(pk.key));
  const pool = diff.length ? diff : o.filter((x, i) => i !== pickIdx);
  const other = pool.reduce((a, x) => (x.bb > a.bb ? x : a), pool[0]);
  const lc = (l) => { const t = String(l).replace(/ \(\d+% pot\)$/, ''); return t[0].toLowerCase() + t.slice(1); };
  const gain = f1(pk.bb - other.bb), vs = lc(other.label);
  const vsKey = (k) => o.find(x => x.key === k);
  const gainVs = (k) => { const x = vsKey(k); return x ? f1(pk.bb - x.bb) : gain; };
  const base = { vs: other.key, gaps: Object.fromEntries(o.map(x => [x.key, +(pk.bb - x.bb).toFixed(2)])) }; // screens price the pick against HIS option from gaps
  const R = (code, text) => ({ code, text, ...base });
  if (type === 'fold') {
    const passiveBettor = aggSeat != null && b.passive >= 0.5;
    if (passiveBettor) {
      const P = subj(b.topPassive, b.m[b.topPassive] || 0, b.passive, 'a passive player'), pw = P.n, Pw = cap(pw);
      return R('fold-passive-aggression', `${Pw} ${P.h}rarely bluffs: when ${pw} ${aggVerb} ${spot.street === 'river' ? 'the river' : 'like this'}, ${heldNoun(spot)} is behind most of the time. Folding saves about ${gain} BB over ${vs}.`);
    }
    return R('fold-price', `Not enough of what they could hold is weaker than your hand to pay ${f1(toCallBB)} BB here. Folding is worth about ${gain} BB more than ${vs}.`);
  }
  if (type === 'call') {
    const g = gainVs('fold');
    if (b.maniac >= 0.4) { const M = subj('maniac', b.maniac); return R('call-bluffy', `${cap(M.n)} ${M.h}bluffs often enough that your hand is worth a call. Folding would give up about ${g} BB.`); }
    if (b.top === 'reg' && b.passive < 0.4) { const G = subj('reg', b.mTop); return R('call-bluffy', `${cap(G.n)} ${G.h}bluffs often enough that your hand is worth a call. Folding would give up about ${g} BB.`); }
    return R('call-ahead', `You are ahead of enough of what ${who} could hold to call. Folding would give up about ${g} BB.`);
  }
  if (type === 'raise') return R('raise-value', `${Who} ${verb}, so raising earns about ${gain} BB more than ${vs}.`);
  if (type === 'bet') {
    if (q != null && q < 0.4) return R('bet-bluff', b.station >= 0.45
      ? `Our model has ${who} folding to a bet here more than a player who calls too much usually does, so a bet from a weak hand shows about ${gain} BB more than ${vs}. Treat this one with care.`
      : `${Who} ${S.h}gives up often enough that a bet from a weak hand pays here, about ${gain} BB more than ${vs}.`);
    if (b.station >= 0.45) return R('bet-thin-value', `${Who} ${S.h}calls too much: bet thinner, no bluffs here. Betting is worth about ${gainVs('check')} BB more than checking.`);
    return R('bet-value', `Betting charges the weaker hands ${who} can have. It is worth about ${gain} BB more than ${vs}.`);
  }
  if (q != null && q < 0.45) return R('check-weak', `Your hand is not strong enough to bet against what ${who} could hold, so check and keep the pot small. That is worth about ${gain} BB more than ${vs}.`);
  return R('check-control', `${Who} ${verb}, so checking is worth about ${gain} BB more than ${vs}.`);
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
// B-098 / B-238: hero's chance to win against the hands that act this way (the posterior), with the board run out; used to grade a
// withheld facing-bet answer two-sided on price (trust-gate.js gradeWithheld). Seeded, 400 posterior worlds.
function priceInfo(ctx, spot, seed) {
  if (!(spot.toCall > 0)) return null;
  const rng = mulberry(seed ^ 0x2c1b3c6d), m = ctx.st.m, h = ctx.st.h;
  let won = 0, n = 0;
  for (let k = 0; k < 400; k++) {
    const w = sampleWorld(ctx, rng); if (!w) continue;
    const b = ctx.board0.concat(w.runout), mine = evalHand([spot.hero[0], spot.hero[1], ...b]);
    let best = true, ties = 1;
    for (let j = 0; j < m; j++) if (j !== h) { const v = evalHand([w.c1[j], w.c2[j], ...b]); if (v > mine) { best = false; break; } if (v === mine) ties++; }
    if (best) won += 1 / ties; n++;
  }
  if (!n) return null;
  return { eq: +(won / n).toFixed(3), need: +(spot.toCall / (spot.pot + spot.toCall)).toFixed(3), n };
}
function* answerGen(spot, opts) {
  const t0 = Date.now();
  const pool = opts.pool || 'clubwpt';
  const toy = !!opts.villainRanges;
  const doRobust = !toy && opts.robust !== false && !ALT_POOLS[pool];
  const doSens = !toy && opts.sensitivity !== false && !ALT_POOLS[pool];
  const frac = doRobust ? 0.6 : 1;
  const main = yield* core(spot, opts, pool, frac);
  const { out, ctx } = main;
  const cut = !!ctx.cut;
  let pi = pickOf(out);
  // robustness: value every option under the two alternative pools
  const robust = { reg: { pick: null, lossBB: 0 }, shifted: { pick: null, lossBB: 0 }, softened: false };
  const alt = {};
  if (doRobust) {
    for (const a of ['reg', 'shifted']) {
      const o2 = { ...opts, pool: a, robust: false, sensitivity: false, forceCut: cut || opts.forceCut, samples: opts.samples ? Math.max(40, Math.ceil(opts.samples / 3)) : undefined, timeBudgetMs: (opts.timeBudgetMs || 450) / 0.6 };
      const r = yield* core(spot, o2, a, 0.2);
      alt[a] = r.out;
      yield 0.97;
    }
  } else { for (const a of ['reg', 'shifted']) alt[a] = null; }
  if (doRobust) {
    const sf = softenPick(out, alt, pi, spot.pot / spot.bb);
    pi = sf.pi;
    for (const a of ['reg', 'shifted']) { const k = pickOf(alt[a]); robust[a] = { pick: alt[a][k].key, lossBB: Math.max(0, alt[a][k].bb - alt[a][pi].bb) }; } // loss of the SHOWN pick vs that pool's best option
    if (sf.softened) { robust.softened = true; robust.note = sf.note; robust.top = sf.top; }
  }
  const pk = out[pi];
  let others = out.filter((_, i) => i !== pi);
  const maxOtherHi = others.length ? Math.max(...others.map(x => x.hi)) : -Infinity;
  const clear = pk.lo > maxOtherHi;
  const runner = others.length ? out.indexOf(others.reduce((a, x) => (x.bb > a.bb ? x : a))) : pi;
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
  const res = { street: spot.street, nPlayers: spot.live.length, options: out.map(o => ({ key: o.key, label: o.label, bb: o.bb, lo: o.lo, hi: o.hi, n: o.n })),
    pick: pk.key, clear, close: !clear, continuation: spot.street === 'river' ? (cut ? CONTINUATION_RIVER_CUT : CONTINUATION_RIVER) : CONTINUATION_ROLL,
    posterior: ctx.marg, reads: toy ? [] : readsFor(spot, ctx), reason: null, robust, model: MODEL, ms: 0,
    provenance: 'model', // B-223/B-260: solved | early | model | rule
    readSensitive, sensitivity, // B-256
    bluffVsStation, heroWin: q, station: +station.toFixed(2), // B-238 (data for trust-gate.js)
    price: toy ? null : priceInfo(ctx, spot, seedFor(spot, opts, pool)), // B-098: two-sided grading of withheld facing-bet answers
    cut: cut ? 'big multiway river: priced on a cut tree (nobody re-raises after the first bet) and fewer sampled hands (120)' : null }; // B-166
  res.reason = buildReason(spot, ctx, res, pi, !clear, runner, q);
  if (!doRobust && !toy) res.robust = { reg: { pick: null, lossBB: 0 }, shifted: { pick: null, lossBB: 0 }, softened: false };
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

// Rewrites the reason (and reads) of a stored spot from its stored option values, without re-pricing (tools/add-drill-reads.mjs).
// options: [{key,label,bb,lo,hi}], pick: key. The hero-strength cue (q) is re-drawn from the posterior with the spot's own seed.
export function reasonFromStored(spot, options, pick, close, { pool = 'clubwpt', seed = null } = {}) {
  const ctx = prepare(spot, {}, pool);
  seedCtx(ctx, spot, seedFor(spot, seed != null ? { seed } : {}, pool));
  const pi = options.findIndex(o => o.key === pick);
  const others = options.filter((_, i) => i !== pi);
  const runner = others.length ? options.indexOf(others.reduce((a, x) => (x.bb > a.bb ? x : a))) : pi;
  const q = ctx.pseudo.length ? heroQ(ctx, ctx.pseudo[0], ctx.st) : null;
  return { reason: buildReason(spot, ctx, { options }, pi, !!close, runner, q), reads: readsFor(spot, ctx) };
}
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
