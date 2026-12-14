// 8-max preflop lines for the ClubWPT flop library. A line is the exact sequence of tree actions
// ('f'|'c'|'r') from the first decision of treeFor(8) to a terminal where exactly two players see a flop.
// Ranges: the shipped Balanced data/preflop-8.bin.gz strategy, multiplied along the line, the same way
// js/ranges.js preflopRanges() builds the live ranges (normalised row, the chosen action's share).
import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { treeFor, decodeStrategy } from '../../js/coach.js';
import { POSITIONS } from '../../js/preflop-tree.js';
import { buildPoolTree } from '../../js/preflop-pool.js';
import { ARCH, nodeSituations, lockTables } from '../pool-lock.js';

export const N = 8;
export const NAMES = POSITIONS[N];
export const PREFLOP_FILE = new URL('../../data/preflop-8.bin.gz', import.meta.url);
let STRAT = null, SHA = null;
export function preflopSha() { if (!SHA) SHA = crypto.createHash('sha256').update(fs.readFileSync(PREFLOP_FILE)).digest('hex'); return SHA; }
export function loadPreflop8() {
  if (!STRAT) STRAT = decodeStrategy(N, new Uint8Array(zlib.gunzipSync(fs.readFileSync(PREFLOP_FILE))));
  return STRAT;
}

// Limp lines ('l' = an open-limp into the limp extension, js/preflop-limp.js) walk the limp-aware pool tree
// (js/preflop-pool.js buildPoolTree(8)) with the pool ("vs this table") strategy data/preflop-8-pool.bin.gz for BOTH
// players. Rows are read as shares of the FULL row in file order (as coach.withPoolCols/strategyAt).
export const POOL_FILE = new URL('../../data/preflop-8-pool.bin.gz', import.meta.url);
let POOL = null, POOL_SHA = null;
export function preflopPoolSha() { if (!POOL_SHA) POOL_SHA = crypto.createHash('sha256').update(fs.readFileSync(POOL_FILE)).digest('hex'); return POOL_SHA; }
export function loadPool8() {
  if (POOL) return POOL;
  const L = buildPoolTree(8), tree = L.tree, data = new Uint8Array(zlib.gunzipSync(fs.readFileSync(POOL_FILE)));
  const offsets = new Int32Array(tree.nodes.length).fill(-1);
  let off = 0;
  for (const nd of tree.nodes) { if (nd.term) continue; offsets[nd.id] = off; off += 169 * nd.acts.length; }
  if (off !== data.length) throw new Error(`pool strategy size ${data.length} != ${off}`);
  // Open limps are locked in the pool solve (tools/solve-pool.js LIMPLOCK): every seat open-limps at the bots'
  // weights-mixed closed-form rate lp (pool-lock.js), never by choice; the file row holds the other acts (limp col 0).
  // So the line share of the limp act is lp and of any other act (1 - lp) x its file share. Same LIMPA rule as the solve.
  const names = tree.names, limpA = new Int32Array(tree.nodes.length).fill(-1);
  for (const nd of tree.nodes) if (!nd.term) nd.acts.forEach((a, i) => { if (a.t === 'c' && (a.limp || (nd.id < L.baseCount && names[nd.p] === 'SB' && a.lk))) limpA[nd.id] = i; });
  const SIT = nodeSituations(L), LOCK = lockTables(SIT.keys)[ARCH.length];
  POOL = { tree, strat: { offsets, data, limpA, limpRate: (id, c) => LOCK[SIT.key[id]][c * 3 + 1] } };
  return POOL;
}
export const isLimpLine = (acts) => acts.includes('l');
// Act index at `node` for code t: 'l' = the limp-entering call, 'c' = a plain call (never the limp), 'f'/'r' as named.
function findAct(node, t) {
  if (t === 'l') return node.acts.findIndex(x => x.t === 'c' && x.limp);
  return node.acts.findIndex(x => x.t === t && !x.limp);
}
function walkTree(acts) {
  if (isLimpLine(acts)) { const P = loadPool8(); return { tree: P.tree, strat: P.strat }; }
  return { tree: treeFor(N), strat: loadPreflop8() };
}

// Same arithmetic as js/ranges.js preflopRanges (row normalised over node.acts.length).
function actShare(strat, node, c, ai) {
  if (strat.limpA && strat.limpA[node.id] >= 0) {
    const li = strat.limpA[node.id], lp = strat.limpRate(node.id, c);
    if (ai === li) return lp;
    const off = strat.offsets[node.id], k = node.acts.length;
    let sum = 0; for (let x = 0; x < k; x++) if (x !== li) sum += strat.data[off + c * k + x];
    return (1 - lp) * (sum ? strat.data[off + c * k + ai] / sum : 1 / (k - 1));
  }
  const off = strat.offsets[node.id], k = node.acts.length;
  let sum = 0; for (let x = 0; x < k; x++) sum += strat.data[off + c * k + x];
  return sum ? strat.data[off + c * k + ai] / sum : 1 / k;
}

/** Walk `acts` (array of 'f'|'c'|'r') down the 8-max tree. Returns
 *  { w169: {POS: Float32Array}, pot, stack, oop, ip, players, desc } or throws if off-tree / not heads-up. */
// Limp lines need the 523k-node pool tree, which overflows a runner's heap under MemoryMax 800M. Their ranges are
// precomputed once into tools/solve9/limp-ranges.json (node tools/solve9/lines8.js --cache-limp), keyed by the pool
// file's sha256; a stale or missing entry falls back to the tree walk. Float32 values round-trip exactly.
const LIMP_CACHE = new URL('./limp-ranges.json', import.meta.url);
let limpCache;
function cachedLimp(acts) {
  if (limpCache === undefined) {
    try { const j = JSON.parse(fs.readFileSync(LIMP_CACHE, 'utf8')); limpCache = j.poolSha === preflopPoolSha() ? j.lines : null; } catch { limpCache = null; }
  }
  const e = limpCache && limpCache[acts.join(',')];
  if (!e) return null;
  const w169 = {}; for (const p of Object.keys(e.w169)) w169[p] = Float32Array.from(e.w169[p]);
  return { ...e, w169, seq: e.seq.slice(), players: e.players.slice() };
}
export function lineRanges(acts) {
  if (isLimpLine(acts)) { const c = cachedLimp(acts); if (c) return c; }
  return lineRangesWalk(acts);
}
function lineRangesWalk(acts) {
  const { strat, tree } = walkTree(acts);
  const w = {}; for (const p of NAMES) w[p] = new Float32Array(169).fill(1);
  const bets = NAMES.map(n => (n === 'SB' ? 0.5 : n === 'BB' ? 1 : 0));
  const folded = NAMES.map(() => false);
  let node = tree.nodes[0];
  const seq = [];
  for (const t of acts) {
    if (node.term) throw new Error('past the tree');
    const ai = findAct(node, t);
    if (ai < 0) throw new Error(`no action ${t} for ${NAMES[node.p]}`);
    const pos = NAMES[node.p];
    for (let c = 0; c < 169; c++) w[pos][c] *= actShare(strat, node, c, ai);
    if (t === 'f') folded[node.p] = true; else if (t === 'c' || t === 'l') bets[node.p] = Math.max(...bets); else bets[node.p] = node.acts[ai].to;
    seq.push(pos + ':' + t);
    node = tree.nodes[node.acts[ai].next];
  }
  if (!node.term) throw new Error(`not terminal (${NAMES[node.p]} to act)`);
  const live = NAMES.filter((_, i) => !folded[i]);
  if (live.length !== 2) throw new Error(`${live.length} players see the flop`);
  // postflop: SB first, then BB, then the rest in preflop order
  const rank = p => (p === 'SB' ? 0 : p === 'BB' ? 1 : 2 + NAMES.indexOf(p));
  const [oop, ip] = live.slice().sort((a, b) => rank(a) - rank(b));
  const pot = +bets.reduce((s, b) => s + b, 0).toFixed(2);
  const stack = +(100 - Math.max(...bets)).toFixed(2);
  return { w169: w, pot, stack, oop, ip, seq, players: live };
}

/** Short readable name: e.g. BTN-BB-SRP, CO-BTN-3BP (opener first). */
export function lineName(acts) {
  const { tree } = walkTree(acts); let node = tree.nodes[0]; const nf = [];
  for (const t of acts) { const ai = findAct(node, t); if (t !== 'f') nf.push(NAMES[node.p] + t); node = tree.nodes[node.acts[ai].next]; }
  const raises = nf.filter(x => x.endsWith('r')).length;
  const limp = isLimpLine(acts);
  // limp lines: LMP (limped, nobody raised), ISO (one raise over a limp), ISO3B (re-raised), ...
  const kind = limp ? (raises === 0 ? 'LMP' : raises === 1 ? 'ISO' : raises === 2 ? 'ISO3B' : 'ISO4B')
    : raises === 0 ? 'LMP' : raises === 1 ? 'SRP' : raises === 2 ? '3BP' : raises === 3 ? '4BP' : '5BP';
  const who = [...new Set(nf.map(x => x.slice(0, -1)))];
  return who.join('-') + '-' + kind + (nf.length > 2 + (raises > 1 ? raises - 1 : 0) ? '-' + nf.join('.') : '');
}

/** Solver-order 1326 ranges [oop, ip] exactly as js/postflop-coach.js request() builds them at the flop:
 *  class weight -> combo, board cards removed, weights < 0.02 dropped. */
import { comboCards } from '../../js/postflop/solver.js';
import { handClass } from '../../js/coach.js';
export function solverRanges(lr, board) {
  const dead = new Set(board);
  return [lr.oop, lr.ip].map(pos => {
    const w = new Float32Array(1326);
    for (let i = 0; i < 1326; i++) {
      const [a, b] = comboCards(i);
      if (dead.has(a) || dead.has(b)) continue;
      const x = lr.w169[pos][handClass([a, b])];
      w[i] = x < 0.02 ? 0 : x;
    }
    return w;
  });
}
// The live phone flop/turn tree (js/postflop-coach.js request(), flop branch). Kept as a literal so a change there
// shows up as a spec mismatch in tools/solve9/accept.js (it re-reads postflop-coach.js and compares).
export const LIVE_FLOP_SIZES = Object.freeze({ bet: [0.66], raise: [3], allin: true, maxBets: 3, allinThreshold: 0.67 });

// node tools/solve9/lines8.js --cache-limp [plan.json]: write limp-ranges.json for every limp line of the plan.
if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1] && process.argv.includes('--cache-limp')) {
  const planFile = process.argv.find(a => a.endsWith('.json')) || new URL('./plan.json', import.meta.url).pathname;
  const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
  const lines = {};
  for (const L of plan.lines) {
    const acts = L.acts.split(',');
    if (!isLimpLine(acts)) continue;
    const r = lineRangesWalk(acts), w169 = {};
    for (const p of Object.keys(r.w169)) w169[p] = Array.from(r.w169[p]);
    lines[L.acts] = { ...r, w169 };
  }
  fs.writeFileSync(LIMP_CACHE, JSON.stringify({ poolSha: preflopPoolSha(), made: new Date().toISOString(), lines }));
  console.log(`limp-ranges.json: ${Object.keys(lines).length} limp lines`);
}
