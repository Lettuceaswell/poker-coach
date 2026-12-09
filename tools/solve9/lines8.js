// 8-max preflop lines for the ClubWPT flop library. A line is the exact sequence of tree actions
// ('f'|'c'|'r') from the first decision of treeFor(8) to a terminal where exactly two players see a flop.
// Ranges: the shipped Balanced data/preflop-8.bin.gz strategy, multiplied along the line, the same way
// js/ranges.js preflopRanges() builds the live ranges (normalised row, the chosen action's share).
import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { treeFor, decodeStrategy } from '../../js/coach.js';
import { POSITIONS } from '../../js/preflop-tree.js';

export const N = 8;
export const NAMES = POSITIONS[N];
export const PREFLOP_FILE = new URL('../../data/preflop-8.bin.gz', import.meta.url);
let STRAT = null, SHA = null;
export function preflopSha() { if (!SHA) SHA = crypto.createHash('sha256').update(fs.readFileSync(PREFLOP_FILE)).digest('hex'); return SHA; }
export function loadPreflop8() {
  if (!STRAT) STRAT = decodeStrategy(N, new Uint8Array(zlib.gunzipSync(fs.readFileSync(PREFLOP_FILE))));
  return STRAT;
}

// Same arithmetic as js/ranges.js preflopRanges (row normalised over node.acts.length).
function actShare(strat, node, c, ai) {
  const off = strat.offsets[node.id], k = node.acts.length;
  let sum = 0; for (let x = 0; x < k; x++) sum += strat.data[off + c * k + x];
  return sum ? strat.data[off + c * k + ai] / sum : 1 / k;
}

/** Walk `acts` (array of 'f'|'c'|'r') down the 8-max tree. Returns
 *  { w169: {POS: Float32Array}, pot, stack, oop, ip, players, desc } or throws if off-tree / not heads-up. */
export function lineRanges(acts) {
  const strat = loadPreflop8(), tree = treeFor(N);
  const w = {}; for (const p of NAMES) w[p] = new Float32Array(169).fill(1);
  const bets = NAMES.map(n => (n === 'SB' ? 0.5 : n === 'BB' ? 1 : 0));
  const folded = NAMES.map(() => false);
  let node = tree.nodes[0];
  const seq = [];
  for (const t of acts) {
    if (node.term) throw new Error('past the tree');
    const ai = node.acts.findIndex(x => x.t === t && !x.limp);
    if (ai < 0) throw new Error(`no action ${t} for ${NAMES[node.p]}`);
    const pos = NAMES[node.p];
    for (let c = 0; c < 169; c++) w[pos][c] *= actShare(strat, node, c, ai);
    if (t === 'f') folded[node.p] = true; else if (t === 'c') bets[node.p] = Math.max(...bets); else bets[node.p] = node.acts[ai].to;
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
  const tree = treeFor(N); let node = tree.nodes[0]; const nf = [];
  for (const t of acts) { const ai = node.acts.findIndex(x => x.t === t && !x.limp); if (t !== 'f') nf.push(NAMES[node.p] + t); node = tree.nodes[node.acts[ai].next]; }
  const raises = nf.filter(x => x.endsWith('r')).length;
  const kind = raises === 0 ? 'LMP' : raises === 1 ? 'SRP' : raises === 2 ? '3BP' : raises === 3 ? '4BP' : '5BP';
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
