// Open-limp extension solve for 6-max (VAL-LIMP-001).
//   node tools/solve-limp.js run <minutes> <seed> <outdir>      one MCCFR process (run several seeds on separate cores)
//   node tools/solve-limp.js merge <outdir> <seed> [<seed> ...]  merge seeds -> data/preflop-6-limp.bin(+.log)
// Model: every non-limp-subtree node plays the frozen base strategy (data/preflop-6.bin). Inside the limp subtrees
// (tree nodes the base tree does not have) the traverser best-responds (external sampling, linear discounting) while
// every other seat's open-limp probability is LOCKED to the bots' closed-form rule (tools/limp-lock.js); their other
// actions are the solved strategy. Terminal model, rake, equity matrix: identical to tools/solve.js (flat realization,
// no calibration table: the live preflop-6.bin was solved flat).
import fs from 'fs';
import crypto from 'crypto';
import { POSITIONS, postflopRank, STACK } from '../js/preflop-tree.js';
import { buildLimpTree, expandBase } from '../js/preflop-limp.js';
import { evalHand } from '../js/cards.js';
import { handClass } from '../js/coach.js';
import { lockTable, bonusOf } from './limp-lock.js';

const N = 6;
const mode = process.argv[2];
const L = buildLimpTree(N);
const nodes = L.tree.nodes, names = L.tree.names;
const OFF = new Int32Array(nodes.length).fill(-1);
let size = 0;
for (const nd of nodes) if (!nd.term) { OFF[nd.id] = size; size += 169 * nd.acts.length; }
const baseBytes = new Uint8Array(fs.readFileSync('data/preflop-6.bin'));
const LOCK = lockTable();

if (mode === 'merge') mergeMain(); else runMain();

function runMain() {
  const MINUTES = +process.argv[3], SEED = +process.argv[4], OUTD = process.argv[5];
  let seed = SEED >>> 0 || 1;
  const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
  fs.mkdirSync(OUTD, { recursive: true });
  const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(`${OUTD}/seed${SEED}.log`, s + '\n'); };
  const BASE = expandBase(L, baseBytes, OFF, size); // base rows in extension layout (limp acts 0)

  const EQ = new Float32Array(new Uint8Array(fs.readFileSync('data/eq169.bin')).buffer);
  const COMBOS = new Float64Array(169);
  for (let c = 0; c < 169; c++) { const x = Math.floor(c / 13), y = c % 13; COMBOS[c] = x === y ? 6 : x > y ? 4 : 12; }
  const PLAY = new Float64Array(169);
  for (let c = 0; c < 169; c++) {
    const x = Math.floor(c / 13), y = c % 13;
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
  // new (limp-subtree) nodes only get regret/strategy arrays
  const NOFF = new Int32Array(nodes.length).fill(-1);
  let nsize = 0;
  for (const nd of nodes) if (!nd.term && L.baseOf[nd.id] < 0) { NOFF[nd.id] = nsize; nsize += 169 * nd.acts.length; }
  const regret = new Float64Array(nsize), stratSum = new Float64Array(nsize);
  const VIS = new Uint32Array(nodes.length * 169);
  log(`limp ext solve: ${nodes.length} nodes (${L.baseCount} base), ${nsize} new entries, ${MINUTES} min, seed ${SEED}`);

  function realization(live, cls) {
    const order = live.slice().sort((a, b) => postflopRank(N, a) - postflopRank(N, b));
    const k = live.length, R = {};
    order.forEach((p, idx) => {
      const base = k === 2 ? (idx === 1 ? 1.14 : 0.83) : 0.8 + 0.32 * idx / (k - 1);
      R[p] = base * PLAY[cls[p]];
    });
    return R;
  }
  const util = new Float64Array(8);
  const RAKE = 0.05, RAKE_CAP = 4;
  function terminal(nd, hands, cls) {
    const put = nd.put;
    const potGross = put.reduce((s, x) => s + x, 0);
    const pot = nd.term === 'show' ? potGross - Math.min(RAKE * potGross, RAKE_CAP) : potGross;
    for (let i = 0; i < N; i++) util[i] = -put[i];
    if (nd.term === 'fold') { util[nd.live[0]] += pot; return; }
    const live = nd.live;
    const R = realization(live, cls);
    const spr = (STACK - Math.max(...put)) / pot;
    const w = Math.min(1, spr / 3);
    for (const p of live) R[p] = 1 + (R[p] - 1) * w;
    let eq;
    if (live.length === 2) {
      const [a, b] = live; const e = EQ[cls[a] * 169 + cls[b]];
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

  const sample = (sigma, k) => { let r = rnd(), a = 0; for (; a < k - 1; a++) { r -= sigma[a]; if (r <= 0) break; } return a; };
  function traverse(id, tr, hands, cls) {
    const nd = nodes[id];
    if (nd.term) { terminal(nd, hands, cls); return util[tr]; }
    const k = nd.acts.length, c = cls[nd.p];
    if (L.baseOf[id] >= 0) {
      // frozen base node; a seat that is not the traverser may open-limp at the bots' locked rate
      const off = OFF[id] + c * k;
      const sigma = new Float64Array(k);
      let s = 0;
      for (let a = 0; a < k; a++) { sigma[a] = BASE[off + a]; s += sigma[a]; }
      for (let a = 0; a < k; a++) sigma[a] = s ? sigma[a] / s : 1 / k;
      const li = nd.acts.findIndex(a => a.limp);
      if (li >= 0 && nd.p !== tr) {
        const lp = LOCK[bonusOf(names, nd.p)][c];
        for (let a = 0; a < k; a++) sigma[a] *= 1 - lp;
        sigma[li] = lp;
      }
      return traverse(nd.acts[sample(sigma, k)].next, tr, hands, cls);
    }
    const off = NOFF[id] + c * k;
    const free = new Float64Array(k);
    let s = 0;
    for (let a = 0; a < k; a++) { const r = regret[off + a]; free[a] = r > 0 ? r : 0; s += free[a]; }
    if (s > 0) for (let a = 0; a < k; a++) free[a] /= s; else free.fill(1 / k);
    if (nd.p === tr) {
      VIS[id * 169 + c]++;
      const v = new Float64Array(k);
      let ev = 0;
      for (let a = 0; a < k; a++) { v[a] = traverse(nd.acts[a].next, tr, hands, cls); ev += free[a] * v[a]; }
      for (let a = 0; a < k; a++) regret[off + a] += v[a] - ev;
      return ev;
    }
    for (let a = 0; a < k; a++) stratSum[off + a] += free[a];
    const li = nd.acts.findIndex(a => a.lk);
    let sigma = free;
    if (li >= 0) {
      const lp = LOCK[bonusOf(names, nd.p)][c];
      sigma = new Float64Array(k);
      const rest = 1 - free[li];
      for (let a = 0; a < k; a++) if (a !== li) sigma[a] = (rest > 1e-9 ? free[a] / rest : 1 / (k - 1)) * (1 - lp);
      sigma[li] = lp;
    }
    return traverse(nd.acts[sample(sigma, k)].next, tr, hands, cls);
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
  function avgRow(id, c) {
    const k = nodes[id].acts.length, off = NOFF[id] + c * k;
    let s = 0; for (let a = 0; a < k; a++) s += stratSum[off + a];
    return Array.from({ length: k }, (_, a) => (s > 0 ? stratSum[off + a] / s : 1 / k));
  }
  function report(it) {
    // HJ vs a UTG limp: fold / call / raise (combo weighted)
    const utg = nodes[0].acts.find(a => a.limp);
    const hj = nodes[utg.next];
    const w = hj.acts.map(() => 0); let tot = 0;
    for (let c = 0; c < 169; c++) { const r = avgRow(hj.id, c); r.forEach((v, i) => { w[i] += COMBOS[c] * v; }); tot += COMBOS[c]; }
    return `HJ vs UTG limp ${hj.acts.map((a, i) => a.t + ' ' + (100 * w[i] / tot).toFixed(1) + '%').join(' ')}`;
  }
  function save(it) {
    const bytes = new Uint8Array(nsize);
    for (const nd of nodes) {
      if (nd.term || NOFF[nd.id] < 0) continue;
      const k = nd.acts.length;
      for (let c = 0; c < 169; c++) { const r = avgRow(nd.id, c); for (let a = 0; a < k; a++) bytes[NOFF[nd.id] + c * k + a] = Math.round(r[a] * 255); }
    }
    fs.writeFileSync(`${OUTD}/seed${SEED}.rows`, bytes);
    fs.writeFileSync(`${OUTD}/seed${SEED}.vis`, VIS);
    fs.writeFileSync(`${OUTD}/seed${SEED}.it`, String(it));
  }

  const EPOCH = 100000;
  const t0 = Date.now();
  let it = 0, epoch = 0, nextSave = t0 + 5 * 60000;
  for (;;) {
    const hands = deal(), cls = hands.map(handClass);
    for (let tr = 0; tr < N; tr++) traverse(0, tr, hands, cls);
    it++;
    if (it % EPOCH === 0) {
      epoch++;
      const d = epoch / (epoch + 1);
      for (let i = 0; i < nsize; i++) { regret[i] *= d; stratSum[i] *= d; }
      const now = Date.now(), done = now - t0 >= MINUTES * 60000;
      if (now >= nextSave || done) {
        nextSave = now + 5 * 60000;
        log(`${((now - t0) / 60000).toFixed(1)}m it ${it} | ${report(it)}`);
        save(it);
      }
      if (done) break;
    }
  }
  log('done');
}

function mergeMain() {
  const OUTD = process.argv[3], seeds = process.argv.slice(4).map(Number);
  const NOFF = new Int32Array(nodes.length).fill(-1);
  let nsize = 0;
  for (const nd of nodes) if (!nd.term && L.baseOf[nd.id] < 0) { NOFF[nd.id] = nsize; nsize += 169 * nd.acts.length; }
  const out = expandBase(L, baseBytes, OFF, size);
  const runs = seeds.map(s => ({ s, rows: new Uint8Array(fs.readFileSync(`${OUTD}/seed${s}.rows`)), vis: new Uint32Array(new Uint8Array(fs.readFileSync(`${OUTD}/seed${s}.vis`)).buffer), it: +fs.readFileSync(`${OUTD}/seed${s}.it`, 'utf8') }));
  for (const nd of nodes) {
    if (nd.term || NOFF[nd.id] < 0) continue;
    const k = nd.acts.length;
    for (let c = 0; c < 169; c++) {
      let wt = 0; const acc = new Float64Array(k);
      for (const r of runs) {
        const w = r.vis[nd.id * 169 + c];
        if (!w) continue;
        let sum = 0; for (let a = 0; a < k; a++) sum += r.rows[NOFF[nd.id] + c * k + a];
        if (!sum) continue;
        for (let a = 0; a < k; a++) acc[a] += w * r.rows[NOFF[nd.id] + c * k + a] / sum;
        wt += w;
      }
      for (let a = 0; a < k; a++) out[OFF[nd.id] + c * k + a] = Math.round((wt ? acc[a] / wt : 1 / k) * 255);
    }
  }
  fs.writeFileSync('data/preflop-6-limp.bin', out);
  fs.writeFileSync('data/preflop-6-limp.locks.json', JSON.stringify({ note: 'open-limp probability per class [bonus 0 | 1 (BTN, CO)] used as the lock', lock: LOCK }));
  const sha = crypto.createHash('sha256').update(out).digest('hex');
  const totalIt = runs.reduce((s, r) => s + r.it, 0);
  const lines = [
    `limp extension for data/preflop-6.bin: ${nodes.length} nodes (${L.baseCount} base, ${nodes.length - L.baseCount} new), ${size} entries, limps<=${L.tree.limps}`,
    `seeds ${seeds.join(',')} per-seed it ${runs.map(r => r.it).join(',')}`,
    `it ${totalIt}`,
    `locks: open-limp probability of non-blind seats fixed to tools/limp-lock.js (js/bots.js closed form mixed over personas), bonus +1 on BTN/CO; locked at every limp-subtree node and at the 4 first-in nodes when the seat is not the traverser; base nodes frozen to data/preflop-6.bin`,
    `sha256 ${sha} data/preflop-6-limp.bin`,
  ];
  fs.writeFileSync('data/preflop-6-limp.log', lines.join('\n') + '\n');
  console.log(lines.join('\n'));
}
