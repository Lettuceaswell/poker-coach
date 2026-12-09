// "vs this table" preflop answers for the ClubWPT 8-seat table (interface: HOOKS-draft, js/pool-answer.js).
//   loadPool(n, readFile, opts?)   read data/preflop-8-pool.{bin,vis}[.gz] (the pool tree) and data/preflop-8.bin[.gz] (Balanced)
//   poolMixAt(g, seat)             vs-this-table mix at the live spot, or null
//   balancedMixAt(g, seat)         Balanced (equilibrium) mix at the same spot, or null
//   pickOf(result, rng?)           the action key: highest frequency, or a draw from the mix when rng is given
// Result shape: { mix: { fold, call, 'raise:<BB>' -> frequency 0..1 }, acts: [{ key, t, to, f }], exact, estimate, why, vis }
// Works in node (readFile = fs-backed) and the browser (readFile = fetch-backed). Both files are read through the same
// loader; gzip is detected by its magic bytes. The pool tree (523k nodes) is built with buildPoolTree on the thread that
// calls loadPool; the browser should call it from a worker or an idle task (3 s of work). opts.tree = a prebuilt tree.
import { POSITIONS } from './preflop-tree.js';
import { buildPoolTree } from './preflop-pool.js';
import { decodeStrategy, handClass, strategyAt, mapSpot } from './coach.js';

export const RARE_VIS = 64; // node visits quantised as log2*4: below this the row is a thin estimate (app.js RARE_VIS)
let POOL = null;     // { n, tree, offsets, data, vis }
let BAL = null;      // strategy object from coach.decodeStrategy

async function gunzip(u8) {
  if (!(u8.length > 2 && u8[0] === 0x1f && u8[1] === 0x8b)) return u8;
  if (typeof DecompressionStream !== 'undefined') {
    const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  const z = await import('node:zlib');
  return new Uint8Array(z.gunzipSync(u8));
}
async function readAny(readFile, base) {
  let last;
  for (const p of [base + '.gz', base]) {
    try { const b = await readFile(p); if (b && b.length) return gunzip(b); } catch (e) { last = e; }
  }
  throw last || new Error('missing ' + base);
}

export async function loadPool(n, readFile, opts = {}) {
  if (n !== 8) throw new Error('vs-this-table data exists for 8 seats only');
  const tree = opts.tree || buildPoolTree(8);
  const bytes = await readAny(readFile, opts.poolPath || 'data/preflop-8-pool.bin');
  const vis = await readAny(readFile, opts.visPath || 'data/preflop-8-pool.vis').catch(() => null);
  const offsets = new Int32Array(tree.tree.nodes.length).fill(-1);
  let off = 0;
  for (const nd of tree.tree.nodes) { if (nd.term) continue; offsets[nd.id] = off; off += 169 * nd.acts.length; }
  if (off !== bytes.length) throw new Error(`pool strategy size ${bytes.length} != ${off} (tree mismatch)`);
  if (vis && vis.length !== tree.tree.nodes.length) throw new Error(`pool vis size ${vis.length} != ${tree.tree.nodes.length}`);
  POOL = { n, tree, offsets, data: bytes, vis };
  BAL = decodeStrategy(8, await readAny(readFile, opts.balancedPath || 'data/preflop-8.bin'));
  return { poolNodes: tree.tree.nodes.length, poolBytes: bytes.length };
}

// Walk the live preflop history down the pool tree (same rules as coach.mapSpot, on the limp-aware tree).
function walkPool(g, seat) {
  const tree = POOL.tree.tree, n = 8;
  if (g.players.filter(p => !p.out).length !== n) return null;
  const labels = g.positions();
  const posOf = (s) => POSITIONS[n].indexOf(labels[s]);
  let node = tree.nodes[0], quality = 'exact', why = '';
  const soften = (w) => { if (quality === 'exact') { quality = 'approx'; why = w; } };
  const me = g.players[seat];
  const others = g.players.filter(p => !p.out && p !== me).map(p => p.stack + p.totalIn);
  const eff = Math.min(me.stack + me.totalIn, Math.max(...others)) / g.bb;
  if (eff < 70 || eff > 150) soften(`${Math.round(eff)} BB deep`);
  for (const h of g.history) {
    if (h.street !== 'preflop') break;
    if (node.term) return null;
    const p = posOf(h.seat);
    if (node.p !== p) return null;
    const want = h.type === 'fold' ? 'f' : h.type === 'raise' ? 'r' : 'c';
    let a = node.acts.find(x => x.t === want);
    if (!a) {
      if (h.seat === seat) return null;
      if (want === 'c' && node.acts.find(x => x.t === 'f')) { a = node.acts.find(x => x.t === 'f'); soften(h.amount <= g.bb ? 'second limper' : 'extra caller'); }
      else if (want === 'r') { a = node.acts.find(x => x.t === 'c'); soften('raise war'); if (!a) return null; }
      else if (want === 'f') { a = node.acts.find(x => x.t === 'c'); if (!a) return null; }
      else return null;
    } else if (want === 'r') {
      const ratio = h.amount / g.bb / a.to;
      if (ratio < 0.6 || ratio > 1.6) soften(`${+(h.amount / g.bb).toFixed(1)} BB raise`);
    }
    node = tree.nodes[a.next];
  }
  if (node.term || node.p !== posOf(seat)) return null;
  return { node, quality, why };
}

function resultFrom(node, row, exact, why, vis) {
  const acts = node.acts.map((a, i) => ({ t: a.t, to: a.to, f: row[i], key: a.t === 'f' ? 'fold' : a.t === 'c' ? 'call' : `raise:${a.to}` }));
  const mix = {};
  for (const a of acts) mix[a.key] = a.f;
  // B-223/B-260 provenance: a preflop solve (B-085/B-188: 'preflop solve with a simple postflop model'); approximate spots stay labelled
  return { mix, acts, exact, estimate: !exact, why, vis, provenance: 'solved', basis: 'preflop solve with a simple postflop model' };
}

export function poolMixAt(g, seat = g.toAct) {
  if (!POOL) return null;
  const w = walkPool(g, seat);
  if (!w) return null;
  const row = strategyAt(POOL, w.node, handClass(g.players[seat].cards));
  if (!row) return null;
  const vis = POOL.vis ? POOL.vis[w.node.id] : 255;
  const res = resultFrom(w.node, row, w.quality === 'exact' && vis >= RARE_VIS, w.quality === 'exact' ? (vis < RARE_VIS ? 'few hands seen here' : '') : w.why, vis);
  const odd = outOfLine(g, seat, res, BAL ? balancedMixAt(g, seat) : null);
  if (odd) { res.exact = false; res.estimate = true; res.suspect = odd; res.why = 'out of line with Balanced: on the re-solve list'; }
  return res;
}
// B-085 cold-call guard: the pool preflop solve (a preflop solve with a simple postflop model) plays offsuit hands such as JTo, KJo
// and A6o against an UTG/UTG+1/MP open where Balanced folds them. Until the overnight re-solve, such answers are marked (estimate,
// not graded): facing exactly one raise from an early seat, no caller yet, an offsuit non-pair hand, Balanced folds >= 90% and the
// pool answer plays it (call + raise) >= 50%. -> 'cold-call-vs-early-open' or null.
export const EARLY_OPENERS = ['UTG', 'UTG1', 'MP'];
export function outOfLine(g, seat, pool, bal) {
  if (!pool || !bal) return null;
  const pre = []; for (const h of g.history) { if (h.street !== 'preflop') break; pre.push(h); }
  const raises = pre.filter(h => h.type === 'raise');
  if (raises.length !== 1 || pre.some(h => h.type === 'call')) return null;
  const labels = g.positions();
  if (!EARLY_OPENERS.includes(labels[raises[0].seat]) || labels[seat] === 'BB') return null; // the big blind defends wide: not a cold call
  const c = g.players[seat].cards; if (!c || c.length !== 2) return null;
  if ((c[0] >> 2) === (c[1] >> 2) || (c[0] & 3) === (c[1] & 3)) return null; // pairs and suited hands: not this guard
  const play = (m) => 1 - (m.mix.fold || 0);
  return (bal.mix.fold || 0) >= 0.9 && play(pool) >= 0.5 ? 'cold-call-vs-early-open' : null;
}

export function balancedMixAt(g, seat = g.toAct) {
  if (!BAL) return null;
  const save = g.toAct;
  let m;
  try {
    if (seat !== save) g.toAct = seat;
    m = mapSpot(g);
  } finally { g.toAct = save; }
  if (!m || !m.node || m.quality === 'off') return null;
  const row = strategyAt(BAL, m.node, handClass(g.players[seat].cards));
  if (!row) return null;
  return resultFrom(m.node, row, m.quality === 'exact', m.why, null);
}

export function pickOf(res, rng) {
  if (!res) return null;
  const acts = res.acts;
  if (rng) { let r = rng(); for (const a of acts) { r -= a.f; if (r < 0) return a.key; } return acts[acts.length - 1].key; }
  let best = acts[0];
  for (const a of acts) if (a.f > best.f) best = a;
  return best.key;
}
