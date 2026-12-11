// "vs this table" preflop solve for the ClubWPT 8-seat table (VAL-ANS-001).
//   node tools/solve-pool.js run <minutes> <seed> <outdir>        one ES-MCCFR process (one core per seed)
//   node tools/solve-pool.js merge <outdir> <seed> [<seed> ...]    visit-weighted merge -> data/preflop-8-pool.{bin,vis,log}
//   node tools/solve-pool.js check <outdir> <seed> <evalSeed 1-99> <deals>   paired EV of a seed's rows vs the base, by table
//   node tools/solve-pool.js tune <outdir> <deals> <minutes>        short solves for several p on tuning seeds, then check (p choice)
// Method: restricted-Nash-style best response (Johanson et al. 2007). Tree = buildPoolTree(8) = buildLimpTree(8,1) (base node
// ids preserved). Every seat takes turns as the traverser (external sampling, linear discounting, regret matching). Each deal
// every opponent seat draws a hidden archetype from CLUB_WEIGHTS and, with probability p (per seat per deal), plays the closed-
// form pool policy (tools/pool-lock.js, from js/bots.js) all hand; otherwise it plays its own current strategy. Solved rows
// start from the Balanced base (POOL_BASE, default data/preflop-8.bin else the poker-solve8 interim) as pseudo-regrets PRIOR,
// so a node nobody visits keeps the base row. Terminals as tools/solve.js: flat realization, 5% rake capped POOL_RAKE_CAP BB
// (default 6 BB = SOLVE-SPEC 0.05/0.10; run 7/8 used 8) at showdown.
// HEAL A-POOLSOLVE limp lock (POOL_LIMPLOCK, default 1): an open-limp act (a non-blind seat entering the limp extension;
// and the SB first-in complete) is played by EVERY seat at the bots' closed-form limp rate (pool-lock.js,
// weights-mixed pool) and is never a free choice. Locked seats already did; now the traverser and free seats do too: at its
// own open-limp node the traverser, with that class's limp probability, plays the pool limper (traverses the limp branch
// only, no regret update here; that teaches the limper's later nodes on the bots' limp range) and otherwise chooses among
// fold/raise only (the SB complete behind a limper stays free). Run 7/8 let the traverser limp freely; the 1-limper tree turns every over-limp behind it into a fold and
// the pool iso-raises over a limp with its whole open range ("limps do not count"), so limp-reraising premiums printed in
// the model and UTG..BTN first-in raised ~0% (B-085, R7-D14); the SB completed QQ+ the same way (BB pool iso-raises a
// completion with its open range). Hero first-in rows UTG..SB now hold fold/raise only (limp/complete column 0).
// Output: POOL_OUT (default data) gets preflop-8-pool.{bin,vis,log} and preflop-8-pool.stamp.json (SOLVE-SPEC §4 style).
import fs from 'fs';
import crypto from 'crypto';
import { spawn, execFileSync } from 'child_process';
import os from 'os';
import { postflopRank, STACK } from '../js/preflop-tree.js';
import { expandBase } from '../js/preflop-limp.js';
import { buildPoolTree } from '../js/preflop-pool.js';
import { evalHand } from '../js/cards.js';
import { handClass } from '../js/coach.js';
import { ARCH, ARCH_W, PERSONA_HASH, nodeSituations, lockTables } from './pool-lock.js';

const N = 8, PRIOR = +(process.env.POOL_PRIOR || 10);
const P_DEFAULT = +(process.env.POOL_P || 0.7);
const LIMPLOCK = process.env.POOL_LIMPLOCK === undefined ? 1 : +process.env.POOL_LIMPLOCK;
const POOL_OUT = process.env.POOL_OUT || 'data';
const mode = process.argv[2];
const t0 = Date.now();
const L = buildPoolTree(N);
const nodes = L.tree.nodes, names = L.tree.names;
const OFF = new Int32Array(nodes.length).fill(-1);
let size = 0;
for (const nd of nodes) if (!nd.term) { OFF[nd.id] = size; size += 169 * nd.acts.length; }
const SIT = nodeSituations(L), LOCK = lockTables(SIT.keys);
const TCODE = { f: 0, c: 1, r: 2 };
// flat copy of the decision structure (so a run can drop the 400 MB of node objects)
const NP = new Int8Array(nodes.length).fill(-1), NK = new Uint8Array(nodes.length), AS = new Int32Array(nodes.length + 1);
let nact = 0;
for (const nd of nodes) if (!nd.term) nact += nd.acts.length;
const AN = new Int32Array(nact), AT = new Uint8Array(nact);
const LIMPA = new Int8Array(nodes.length).fill(-1); // index of the open-limp act (enters the limp extension), -1 if none
{ let k = 0;
  for (const nd of nodes) {
    AS[nd.id] = k;
    if (nd.term) continue;
    NP[nd.id] = nd.p; NK[nd.id] = nd.acts.length;
    // open limp (enters the limp extension), or the SB first-in complete (a base node: no limper ahead, unopened)
    nd.acts.forEach((a, i) => { if (a.t === 'c' && (a.limp || (nd.id < L.baseCount && names[nd.p] === 'SB' && a.lk))) LIMPA[nd.id] = i; });
    for (const a of nd.acts) { AN[k] = a.next; AT[k] = TCODE[a.t]; k++; }
  }
  AS[nodes.length] = k; }
const BASE_FILE = process.env.POOL_BASE || (fs.existsSync('data/preflop-8.bin') ? 'data/preflop-8.bin' : '/home/lettuceaswell/Projects/poker-solve8/interim/preflop-8.bin');
const baseBytes = () => new Uint8Array(fs.readFileSync(BASE_FILE));
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const EQ = new Float32Array(new Uint8Array(fs.readFileSync('data/eq169.bin')).buffer);
const COMBOS = new Float64Array(169), PLAY = new Float64Array(169);
for (let c = 0; c < 169; c++) {
  const x = Math.floor(c / 13), y = c % 13;
  COMBOS[c] = x === y ? 6 : x > y ? 4 : 12;
  const hi = Math.max(x, y), lo = Math.min(x, y);
  let v = 1;
  if (x === y) v = 1.0 + (hi >= 8 ? 0.02 : 0);
  else {
    const suited = x > y, gap = hi - lo - 1;
    if (suited) v += 0.07;
    v += [0.05, 0.03, 0.0, -0.03][Math.min(gap, 3)] - (gap >= 4 ? 0.03 : 0);
    if (!suited && lo < 7 && hi < 12) v -= 0.06;
    if (hi >= 10 && lo >= 8) v += 0.03;
  }
  PLAY[c] = v;
}
let seed = 1;
const setSeed = s => { seed = s >>> 0 || 1; };
const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };

// ---- terminal model (tools/solve.js; rake 5% cap 8 BB, showdown only) ----
const RAKE = 0.05, RAKE_CAP = +(process.env.POOL_RAKE_CAP || 6);
const util = new Float64Array(8);
function realization(live, cls) {
  const order = live.slice().sort((a, b) => postflopRank(N, a) - postflopRank(N, b));
  const k = live.length, R = {};
  order.forEach((p, idx) => {
    const base = k === 2 ? (idx === 1 ? 1.14 : 0.83) : 0.8 + 0.32 * idx / (k - 1);
    R[p] = base * PLAY[cls[p]];
  });
  return R;
}
function terminal(nd, hands, cls) {
  const put = nd.put;
  const potGross = put.reduce((s, x) => s + x, 0);
  const pot = nd.term === 'show' ? potGross - Math.min(RAKE * potGross, RAKE_CAP) : potGross;
  for (let i = 0; i < N; i++) util[i] = -put[i];
  if (nd.term === 'fold') { util[nd.live[0]] += pot; return; }
  const live = nd.live, R = realization(live, cls);
  const spr = (STACK - Math.max(...put)) / pot, w = Math.min(1, spr / 3);
  for (const p of live) R[p] = 1 + (R[p] - 1) * w;
  let eq;
  if (live.length === 2) {
    const [a, b] = live, e = EQ[cls[a] * 169 + cls[b]];
    eq = { [a]: e, [b]: 1 - e };
  } else {
    eq = {}; for (const p of live) eq[p] = 0;
    const BOARDS = 6, baseSet = new Set(hands.flat());
    for (let b = 0; b < BOARDS; b++) {
      const used = new Set(baseSet), board = [];
      while (board.length < 5) { const c = Math.floor(rnd() * 52); if (!used.has(c)) { used.add(c); board.push(c); } }
      let best = -1, winners = [];
      for (const p of live) {
        const s = evalHand([...hands[p], ...board]);
        if (s > best) { best = s; winners = [p]; } else if (s === best) winners.push(p);
      }
      for (const p of winners) eq[p] += 1 / winners.length / BOARDS;
    }
  }
  let tot = 0;
  for (const p of live) tot += eq[p] * R[p];
  if (tot === 0) { for (const p of live) util[p] += pot / live.length; return; }
  for (const p of live) util[p] += pot * eq[p] * R[p] / tot;
}
function deal() {
  const deck = Array.from({ length: 52 }, (_, i) => i), hands = [];
  for (let p = 0; p < N; p++) {
    const h = [];
    for (let q = 0; q < 2; q++) { const j = Math.floor(rnd() * deck.length); h.push(deck[j]); deck[j] = deck[deck.length - 1]; deck.pop(); }
    hands.push(h);
  }
  return hands;
}
const drawArch = () => { let r = rnd(); for (let i = 0; i < ARCH.length; i++) { r -= ARCH_W[i]; if (r < 0) return i; } return ARCH.length - 1; };
// pool-policy probability of act `a` of node nd, hand class c, archetype ai (index into LOCK; ARCH.length = mixed pool)
const poolProb = (id, c, ai, a) => LOCK[ai][SIT.key[id]][c * 3 + AT[AS[id] + a]];
function sampleIdx(probs, k) { let r = rnd(), a = 0; for (; a < k - 1; a++) { r -= probs[a]; if (r <= 0) break; } return a; }

if (mode === 'merge') mergeMain();
else if (mode === 'check') checkMain();
else if (mode === 'tune') tuneMain();
else if (mode === 'tunecheck') tuneMain(true);
else runMain();

function runMain() {
  const MINUTES = +process.argv[3], SEED = +process.argv[4], OUTD = process.argv[5];
  const P = process.env.POOL_P !== undefined ? +process.env.POOL_P : P_DEFAULT;
  setSeed(SEED);
  fs.mkdirSync(OUTD, { recursive: true });
  const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(`${OUTD}/seed${SEED}.log`, s + '\n'); };
  const bb = baseBytes();
  log(`pool solve: ${nodes.length} nodes (${L.baseCount} base), ${size} entries, ${MINUTES} min, seed ${SEED}, p ${P}, prior ${PRIOR}, build ${Date.now() - t0} ms`);
  log(`base ${BASE_FILE} sha256 ${sha(bb)} persona-hash ${PERSONA_HASH} rake 0.05 cap ${RAKE_CAP} limplock ${LIMPLOCK}`);
  // Lazy per-node arrays: [regret (169*k) | average-strategy sum (169*k)], created at the first visit with the Balanced row as
  // the prior (PRIOR pseudo-regrets). A node never reached keeps its prior row, so memory follows what the run actually touches.
  const EX = expandBase(L, bb, OFF, size);
  const UTG_LIMP = L.tree.nodes[0].acts.find(a => a.limp).next;
  for (const nd of nodes) if (!nd.term) nodes[nd.id] = null; // flat arrays carry the decisions from here on
  L.tree.nodes = null;
  const ND = new Array(nodes.length), VISN = new Array(nodes.length);
  let nAlloc = 0;
  function alloc(id) {
    const k = NK[id], m = 169 * k, A = new Float32Array(2 * m), o0 = OFF[id];
    for (let c = 0; c < 169; c++) {
      let s = 0; for (let a = 0; a < k; a++) s += EX[o0 + c * k + a];
      for (let a = 0; a < k; a++) A[c * k + a] = A[m + c * k + a] = PRIOR * (s ? EX[o0 + c * k + a] / s : 1 / k);
    }
    ND[id] = A; nAlloc++;
    return A;
  }
  const SCR = Array.from({ length: 64 }, () => ({ free: new Float64Array(8), sig: new Float64Array(8), v: new Float64Array(8) }));
  const types = new Int8Array(N), locked = new Uint8Array(N);

  function traverse(id, tr, hands, cls, depth) {
    const p = NP[id];
    if (p < 0) { terminal(nodes[id], hands, cls); return util[tr]; }
    const k = NK[id], c = cls[p], S = SCR[depth], a0 = AS[id];
    const A = ND[id] || alloc(id), off = c * k, m = 169 * k;
    const free = S.free;
    let s = 0;
    for (let a = 0; a < k; a++) { const r = A[off + a]; free[a] = r > 0 ? r : 0; s += free[a]; }
    if (s > 0) for (let a = 0; a < k; a++) free[a] /= s; else for (let a = 0; a < k; a++) free[a] = 1 / k;
    const li = LIMPLOCK ? LIMPA[id] : -1;
    let lp = 0;
    if (li >= 0) { // the open limp is never a free choice: the free strategy is over the other acts
      lp = LOCK[ARCH.length][SIT.key[id]][c * 3 + 1];
      s = 0; free[li] = 0;
      for (let a = 0; a < k; a++) s += free[a];
      if (s > 0) for (let a = 0; a < k; a++) free[a] /= s; else for (let a = 0; a < k; a++) free[a] = a === li ? 0 : 1 / (k - 1);
    }
    if (p === tr) {
      if (li >= 0 && rnd() < lp) return traverse(AN[a0 + li], tr, hands, cls, depth + 1); // plays the pool limper this deal
      const V = VISN[id] || (VISN[id] = new Uint16Array(169));
      if (V[c] < 65535) V[c]++;
      const v = S.v; let ev = 0;
      for (let a = 0; a < k; a++) { if (a === li) { v[a] = 0; continue; } v[a] = traverse(AN[a0 + a], tr, hands, cls, depth + 1); ev += free[a] * v[a]; }
      for (let a = 0; a < k; a++) if (a !== li) A[off + a] += v[a] - ev;
      return ev;
    }
    if (locked[p]) {
      const sg = S.sig;
      for (let a = 0; a < k; a++) sg[a] = poolProb(id, c, types[p], a);
      return traverse(AN[a0 + sampleIdx(sg, k)], tr, hands, cls, depth + 1);
    }
    for (let a = 0; a < k; a++) A[m + off + a] += free[a];
    if (li >= 0 && rnd() < lp) return traverse(AN[a0 + li], tr, hands, cls, depth + 1);
    return traverse(AN[a0 + sampleIdx(free, k)], tr, hands, cls, depth + 1);
  }
  const avgRow = (id, c, out) => {
    const k = NK[id], A = ND[id], m = 169 * k;
    if (!A) { // never reached: the prior row
      let s = 0; for (let a = 0; a < k; a++) s += EX[OFF[id] + c * k + a];
      for (let a = 0; a < k; a++) out[a] = s ? EX[OFF[id] + c * k + a] / s : 1 / k;
      return;
    }
    let s = 0; for (let a = 0; a < k; a++) s += A[m + c * k + a];
    for (let a = 0; a < k; a++) out[a] = s > 0 ? A[m + c * k + a] / s : 1 / k;
  };
  function report() {
    const out = new Float64Array(8);
    const line = (lbl, id) => {
      const w = new Float64Array(NK[id]); let tot = 0;
      for (let c = 0; c < 169; c++) { avgRow(id, c, out); for (let a = 0; a < w.length; a++) w[a] += COMBOS[c] * out[a]; tot += COMBOS[c]; }
      return `${lbl} ${Array.from(w, (x, i) => 'fcr'[AT[AS[id] + i]] + ' ' + (100 * x / tot).toFixed(1) + '%').join(' ')}`;
    };
    const prem = [12 * 13 + 12, 11 * 13 + 11, 10 * 13 + 10, 9 * 13 + 9, 12 * 13 + 11, 11 * 13 + 12]; // AA KK QQ JJ AKs AKo
    const pr = new Float64Array(NK[0]); let pt = 0;
    for (const c of prem) { avgRow(0, c, out); for (let a = 0; a < pr.length; a++) pr[a] += COMBOS[c] * out[a]; pt += COMBOS[c]; }
    const premTxt = 'UTG AA-JJ,AK ' + Array.from(pr, (x, i) => 'fcr'[AT[AS[0] + i]] + ' ' + (100 * x / pt).toFixed(1) + '%').join(' ');
    let sbId = 0; while (NP[sbId] >= 0 && names[NP[sbId]] !== 'SB') sbId = AN[AS[sbId]]; // fold-through to the SB first-in node
    const ps = new Float64Array(NK[sbId]);
    for (const c of prem) { avgRow(sbId, c, out); for (let a = 0; a < ps.length; a++) ps[a] += COMBOS[c] * out[a]; }
    const sbTxt = 'SB AA-JJ,AK ' + Array.from(ps, (x, i) => 'fcr'[AT[AS[sbId] + i]] + ' ' + (100 * x / pt).toFixed(1) + '%').join(' ');
    return [line('UTG first in', 0), premTxt, line('SB first in', sbId), sbTxt, line('UTG1 vs UTG limp', UTG_LIMP)].join(' | ');
  }
  function save(it) {
    const bytes = EX.slice(), row = new Float64Array(8);
    for (let id = 0; id < NP.length; id++) {
      if (!ND[id]) continue;
      const k = NK[id];
      for (let c = 0; c < 169; c++) { avgRow(id, c, row); for (let a = 0; a < k; a++) bytes[OFF[id] + c * k + a] = Math.round(row[a] * 255); }
    }
    fs.writeFileSync(`${OUTD}/seed${SEED}.rows.tmp`, bytes); fs.renameSync(`${OUTD}/seed${SEED}.rows.tmp`, `${OUTD}/seed${SEED}.rows`);
    // sparse visits: Uint32 count, Uint32 ids[count], Uint16 visits[count * 169]
    const ids = []; for (let id = 0; id < VISN.length; id++) if (VISN[id]) ids.push(id);
    const buf = Buffer.alloc(4 + 4 * ids.length + 2 * 169 * ids.length);
    buf.writeUInt32LE(ids.length, 0);
    ids.forEach((id, i) => { buf.writeUInt32LE(id, 4 + 4 * i); Buffer.from(VISN[id].buffer).copy(buf, 4 + 4 * ids.length + 2 * 169 * i); });
    fs.writeFileSync(`${OUTD}/seed${SEED}.vis`, buf);
    fs.writeFileSync(`${OUTD}/seed${SEED}.it`, String(it));
  }
  const EPOCH = +(process.env.POOL_EPOCH || 20000), SAVE = +(process.env.POOL_SAVE_MIN || 5) * 60000;
  const ts = Date.now();
  let it = 0, epoch = 0, nextSave = ts + SAVE;
  for (;;) {
    const hands = deal(), cls = hands.map(handClass);
    for (let p = 0; p < N; p++) { types[p] = drawArch(); locked[p] = rnd() < P ? 1 : 0; }
    for (let tr = 0; tr < N; tr++) traverse(0, tr, hands, cls, 0);
    it++;
    if (it % EPOCH === 0) {
      epoch++;
      const d = epoch / (epoch + 1);
      for (let id = 0; id < ND.length; id++) { const A = ND[id]; if (A) for (let i = 0; i < A.length; i++) A[i] *= d; }
      const now = Date.now(), done = now - ts >= MINUTES * 60000;
      if (now >= nextSave || done) {
        nextSave = now + SAVE;
        log(`${((now - ts) / 60000).toFixed(1)}m it ${it} rss ${(process.memoryUsage().rss / 1e9).toFixed(2)}GB nodes ${nAlloc} | ${report()}`);
        save(it);
      }
      if (done) break;
    }
  }
  log('done');
}

function loadSeed(OUTD, s) {
  const buf = fs.readFileSync(`${OUTD}/seed${s}.vis`), cnt = buf.readUInt32LE(0);
  const idx = new Int32Array(nodes.length).fill(-1);
  for (let i = 0; i < cnt; i++) idx[buf.readUInt32LE(4 + 4 * i)] = i;
  const data = new Uint16Array(buf.buffer.slice(buf.byteOffset + 4 + 4 * cnt, buf.byteOffset + buf.length));
  return { s, rows: new Uint8Array(fs.readFileSync(`${OUTD}/seed${s}.rows`)), idx, data, it: +fs.readFileSync(`${OUTD}/seed${s}.it`, 'utf8') };
}

function mergeMain() {
  const OUTD = process.argv[3], seeds = process.argv.slice(4).map(Number);
  const runs = seeds.map(s => loadSeed(OUTD, s));
  const out = new Uint8Array(size), vis = new Uint8Array(nodes.length);
  let touched = 0, filled = 0;
  for (const nd of nodes) {
    if (nd.term) continue;
    const k = nd.acts.length, o0 = OFF[nd.id];
    let nodeVis = 0;
    const have = runs.filter(r => r.idx[nd.id] >= 0);
    if (have.length) touched++;
    for (let c = 0; c < 169; c++) {
      const acc = new Float64Array(k), plain = new Float64Array(k);
      let wt = 0;
      for (const r of (have.length ? have : runs.slice(0, 1))) {
        const w = r.idx[nd.id] >= 0 ? r.data[r.idx[nd.id] * 169 + c] : 0;
        let sum = 0; for (let a = 0; a < k; a++) sum += r.rows[o0 + c * k + a];
        if (!sum) continue;
        for (let a = 0; a < k; a++) { const v = r.rows[o0 + c * k + a] / sum; plain[a] += v; acc[a] += w * v; }
        wt += w; nodeVis += w;
      }
      const n = have.length || 1;
      let tot = 0;
      for (let a = 0; a < k; a++) { out[o0 + c * k + a] = Math.round((wt ? acc[a] / wt : plain[a] / n) * 255); tot += out[o0 + c * k + a]; }
      if (!tot || (!wt && nd.id >= L.baseCount)) { // limp-extension class nobody visited (no Balanced row exists): the pool-average policy, flagged by vis 0
        const T = LOCK[ARCH.length][SIT.key[nd.id]];
        for (let a = 0; a < k; a++) out[o0 + c * k + a] = Math.round(T[c * 3 + AT[AS[nd.id] + a]] * 255);
        filled++;
      }
    }
    vis[nd.id] = Math.min(255, Math.round(Math.log2(nodeVis + 1) * 4));
  }
  fs.mkdirSync(POOL_OUT, { recursive: true });
  fs.writeFileSync(`${POOL_OUT}/preflop-8-pool.bin`, out);
  fs.writeFileSync(`${POOL_OUT}/preflop-8-pool.vis`, vis);
  const totalIt = runs.reduce((s, r) => s + r.it, 0);
  const seedLogs = seeds.map(s => { try { return fs.readFileSync(`${OUTD}/seed${s}.log`, 'utf8').split('\n').slice(0, 2).join(' / '); } catch { return ''; } });
  const lines = [
    `vs-this-table preflop file: ${nodes.length} nodes (${L.baseCount} base, ${nodes.length - L.baseCount} limp-extension), ${size} entries, buildPoolTree(8) = buildLimpTree(8, 1)`,
    `method: ES-MCCFR restricted-Nash-style best response, every seat traverser; opponents play the locked pool policy w.p. p per seat per deal else their free strategy; hidden archetype per seat per deal by CLUB_WEIGHTS`,
    `p ${process.env.POOL_P || P_DEFAULT} (chosen on tuning seeds 1-99, see the tune lines in the log), prior ${PRIOR}, rake 0.05 cap ${RAKE_CAP} at showdown, persona-hash ${PERSONA_HASH}`,
    `limp lock ${LIMPLOCK}: ${LIMPLOCK ? 'open limps (non-blind, entering the limp extension) played by every seat at the bots\' mixed-pool limp rate, never a free choice; hero first-in rows UTG..SB are fold/raise only (the SB first-in complete is locked too; SB complete behind a limper stays free)' : 'off (run 7/8 behaviour: the traverser may open-limp freely)'}`,
    `seeds ${seeds.join(',')} per-seed it ${runs.map(r => r.it).join(',')} total it ${totalIt}`,
    `nodes reached by at least one seed: ${touched} of ${nodes.filter(n => !n.term).length} decision nodes; the rest keep the Balanced prior row (vis 0)`,
    `rows with no Balanced row and no visits (limp-extension nodes nobody reached) filled with the pool-average policy: ${filled} node-class rows`,
    `base ${BASE_FILE} sha256 ${sha(baseBytes())}`,
    `merge: visit-weighted per node+class (traverser visits, Uint16 saturating at 65535 per seed); vis byte = round(log2(visits+1)*4)`,
    `sha256 ${sha(out)} preflop-8-pool.bin`,
    `sha256 ${sha(vis)} preflop-8-pool.vis`,
    ...seedLogs.map((l, i) => `seed ${seeds[i]} head: ${l}`),
  ];
  fs.writeFileSync(`${POOL_OUT}/preflop-8-pool.log`, lines.join('\n') + '\n');
  // stamp (SOLVE-SPEC §4): spec sha, commit, input shas, seeds/minutes/iterations, rake, quality (visit share), host
  const git = (...a) => { try { return execFileSync('git', a, { encoding: 'utf8' }).trim(); } catch { return null; } };
  const seedHead = s => { try { return fs.readFileSync(`${OUTD}/seed${s}.log`, 'utf8').split('\n')[0]; } catch { return ''; } };
  const minutes = seeds.map(s => +((seedHead(s).match(/, ([\d.]+) min,/) || [])[1] || 0));
  const solveFiles = ['tools/solve-pool.js', 'tools/pool-lock.js', 'tools/limp-lock.js', 'js/preflop-pool.js', 'js/preflop-limp.js', 'js/preflop-tree.js', 'js/bots.js'];
  const stamp = {
    v: 1, kind: 'preflop-8-pool',
    specSha: sha(fs.readFileSync('SOLVE-SPEC.md')), commit: git('rev-parse', 'HEAD'),
    dirty: (git('status', '--porcelain', '--', ...solveFiles) || '') !== '',
    inputs: { 'data/eq169.bin': sha(fs.readFileSync('data/eq169.bin')), base: { file: BASE_FILE, sha256: sha(baseBytes()) }, personaHash: PERSONA_HASH,
      solveFiles: Object.fromEntries(solveFiles.map(f => [f, sha(fs.readFileSync(f))])) },
    rake: { pct: RAKE, capBB: RAKE_CAP, stake: '0.05/0.10', where: 'showdown terminals only (no flop, no drop)' },
    limpLock: LIMPLOCK, p: +(process.env.POOL_P || P_DEFAULT), prior: PRIOR,
    seeds, minutes, iterations: runs.map(r => r.it), totalIterations: totalIt,
    quality: { decisionNodesReached: touched, decisionNodes: nodes.filter(n => !n.term).length, filledRows: filled },
    outputs: { 'preflop-8-pool.bin': sha(out), 'preflop-8-pool.vis': sha(vis) },
    host: os.hostname(), built: new Date().toISOString(),
  };
  fs.writeFileSync(`${POOL_OUT}/preflop-8-pool.stamp.json`, JSON.stringify(stamp, null, 1) + '\n');
  console.log(lines.join('\n'));
}

// Paired EV (BB/100) of a candidate row file against the Balanced base, hero rotating over all 8 seats, opponents = hidden
// archetypes playing the locked pool policy ("pool"), or all playing the Balanced base strategy on base nodes ("balanced": the robustness check; the limp-subtree nodes have no Balanced row, so a reg-archetype pool policy plays there). Same deals and board rng in both arms.
function evalArms(cand, base, deals) {
  const res = {};
  for (const table of ['pool', 'balanced']) {
    let sa = 0, sb = 0, sd = 0, sd2 = 0;
    for (let d = 0; d < deals; d++) {
      const hands = deal(), cls = hands.map(handClass), hero = d % N;
      const types = Array.from({ length: N }, () => (table === 'balanced' ? 0 : drawArch()));
      const st = seed;
      const play = (rows) => {
        setSeed(st);
        let id = 0;
        for (;;) {
          const nd = nodes[id];
          if (nd.term) { terminal(nd, hands, cls); return util[hero]; }
          const k = nd.acts.length, c = cls[nd.p];
          const sg = new Float64Array(k);
          if (nd.p === hero) { let s = 0; for (let a = 0; a < k; a++) { sg[a] = rows[OFF[id] + c * k + a]; s += sg[a]; } for (let a = 0; a < k; a++) sg[a] = s ? sg[a] / s : 1 / k; }
          else if (table === 'balanced' && id < L.baseCount) { let s = 0; for (let a = 0; a < k; a++) { sg[a] = base[OFF[id] + c * k + a]; s += sg[a]; } for (let a = 0; a < k; a++) sg[a] = s ? sg[a] / s : 1 / k; }
          else for (let a = 0; a < k; a++) sg[a] = poolProb(id, c, types[nd.p], a);
          id = nd.acts[sampleIdx(sg, k)].next;
        }
      };
      const a = play(cand), b = play(base);
      sa += a; sb += b; sd += a - b; sd2 += (a - b) * (a - b);
    }
    const m = sd / deals, se = Math.sqrt(Math.max(0, sd2 / deals - m * m) / deals);
    res[table] = { cand: 100 * sa / deals, base: 100 * sb / deals, diff: 100 * m, ci95: 196 * se };
  }
  return res;
}
function checkMain() {
  const [OUTD, s, evalSeed, deals] = [process.argv[3], +process.argv[4], +process.argv[5], +process.argv[6]];
  if (!(evalSeed >= 1 && evalSeed <= 99)) { console.error('eval seed must be a tuning seed 1-99'); process.exit(2); }
  setSeed(evalSeed);
  const cand = new Uint8Array(fs.readFileSync(`${OUTD}/seed${s}.rows`));
  const base = expandBase(L, baseBytes(), OFF, size);
  const r = evalArms(cand, base, deals);
  console.log(JSON.stringify({ seed: s, evalSeed, deals, ...r }));
}
async function tuneMain(checkOnly = false) {
  const OUTD = process.argv[3], deals = +process.argv[4] || 20000, minutes = +process.argv[5] || 4;
  const grid = [0.5, 0.7, 0.9], seeds = [11, 12, 13], cores = [2, 3, 4];
  const lines = [`tune ${new Date().toISOString()}: p grid ${grid.join(',')} tuning solve seeds ${seeds.join(',')}, ${minutes} min each, eval seed 51 deals ${deals}; Exploit seeds (7701, 7702) and the gauge's regular-only evaluation table are not used; robustness here = opponents on the Balanced base strategy`];
  if (!checkOnly) await Promise.all(grid.map((p, i) => new Promise((res, rej) => {
    const c = spawn('taskset', ['-c', String(cores[i]), 'node', 'tools/solve-pool.js', 'run', String(minutes), String(seeds[i]), `${OUTD}/p${p}`], { env: { ...process.env, POOL_P: String(p), POOL_SAVE_MIN: '1' }, stdio: 'ignore' });
    c.on('exit', code => (code === 0 ? res() : rej(new Error('run failed ' + p))));
  })));
  const rs = await Promise.all(grid.map((p, i) => new Promise((res) => {
    let out = '';
    const c = spawn('taskset', ['-c', String(cores[i]), 'node', 'tools/solve-pool.js', 'check', `${OUTD}/p${p}`, String(seeds[i]), '51', String(deals)]);
    c.stdout.on('data', d => { out += d; });
    c.on('exit', () => res(JSON.parse(out)));
  })));
  grid.forEach((p, i) => lines.push(`p ${p}: pool diff ${rs[i].pool.diff.toFixed(2)} +-${rs[i].pool.ci95.toFixed(2)} BB/100 ; vs Balanced opponents diff ${rs[i].balanced.diff.toFixed(2)} +-${rs[i].balanced.ci95.toFixed(2)} BB/100`));
  // rule: largest pool gain among p whose regs-only paired diff is >= -3 BB/100 (the robustness tolerance used for acceptance)
  const ok = grid.map((p, i) => ({ p, i })).filter(x => rs[x.i].balanced.diff >= -3);
  const best = (ok.length ? ok : grid.map((p, i) => ({ p, i }))).sort((a, b) => rs[b.i].pool.diff - rs[a.i].pool.diff)[0];
  lines.push(`chosen p ${best.p} (rule: max pool diff among p whose paired diff against Balanced-strategy opponents is >= -3 BB/100; note short solves barely leave the base, so this check mostly guards against the lock breaking the base)`);
  fs.mkdirSync(OUTD, { recursive: true });
  fs.writeFileSync(`${OUTD}/tune.log`, lines.join('\n') + '\n');
  console.log(lines.join('\n'));
}
