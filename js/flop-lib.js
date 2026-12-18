// ClubWPT 8-max flop library: pre-solved Balanced flop strategies (PC overnight solves, tools/solve9/).
// Lazy: the manifest is fetched once, each (line, flop) file on first use; the browser HTTP cache / service
// worker keeps them after that. Only an EXACT match counts: 8 seats, the preflop line on the Balanced 8-max
// tree, the canonical flop (suit isomorphism), pot and stack within tolerance, the flop actions so far on the
// library tree, and the hero's combo in his stored range. Anything else returns null and the live solve runs
// unchanged.
//
// File format (written by tools/solve9/run.js, checked by tools/solve9/accept.js):
//   { v: 1, stamp: {...}, line, acts, flop, pot, stack, oop, ip,
//     nodes: [{ path: [action idx...], player, actions: [{type, amount}], combos: b64(Uint16 solver combo ids),
//               q: b64(Uint8, k per combo, each row sums to exactly 255) }] }
// Cards are ints 0..51 (rank = c >> 2, suit = c & 3); solver combo order (js/postflop/solver.js comboIndex).

export const LIB_BASE = 'data/club-flop-lib';
export const POT_TOL = 0.04, STACK_TOL = 0.04, BET_TOL = 0.06; // relative

const RK = '23456789TJQKA', SU = 'shdc';
export const cardStr = c => RK[c >> 2] + SU[c & 3];
export const parseCard = s => RK.indexOf(s[0]) * 4 + SU.indexOf(s[1]);

// --- combos (same order as js/postflop/solver.js, duplicated so this module stays dependency-free) ---
const CIDX = new Int16Array(52 * 52).fill(-1), CC = [];
{ let k = 0; for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) { CIDX[a * 52 + b] = k; CIDX[b * 52 + a] = k; CC.push([a, b]); k++; } }
export const comboOf = (a, b) => CIDX[a * 52 + b];
export const comboCardsOf = i => CC[i];

// --- suit isomorphism ---
const PERMS = [];
(function gen(cur, used) {
  if (cur.length === 4) { PERMS.push(cur.slice()); return; }
  for (let s = 0; s < 4; s++) if (!used[s]) { used[s] = true; cur.push(s); gen(cur, used); cur.pop(); used[s] = false; }
})([], [false, false, false, false]);
export const permCard = (perm, c) => (c & ~3) | perm[c & 3];

/** Canonical flop: over the 24 suit permutations, the cards sorted high to low, the lexicographically smallest
 *  string wins. Returns { key: 'AsKs7h'-style string, perm } where perm maps real suits to canonical suits. */
export function canonicalFlop(board) {
  let best = null, bestPerm = null;
  for (const perm of PERMS) {
    const cs = board.map(c => permCard(perm, c)).sort((x, y) => y - x);
    const key = cs.map(cardStr).join('');
    if (best === null || key < best) { best = key; bestPerm = perm; }
  }
  return { key: best, perm: bestPerm };
}

// --- preflop line from the game (same mapping as js/ranges.js preflopRanges: raise->r, fold->f, else c) ---
const POS8 = ['UTG', 'UTG1', 'MP', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
/** The preflop action string ('f,f,r,...') of an 8-seat hand, or null when it is not a plain tree walk.
 *  `tree` is treeFor(8) (js/coach.js); passed in so this module has no imports. When the walk leaves that tree (a pool
 *  open-limp) and `poolTree` (the limp-aware vs-table tree, coach.poolTree(8)) is given, the hand is walked there
 *  instead and an open-limp is written 'l' (tools/solve9/lines8.js limp lines). */
export function lineActs(game, tree, poolTree = null) {
  const a = walkActs(game, tree, false);
  return a || !poolTree ? a : walkActs(game, poolTree, true);
}
function walkActs(game, tree, limps) {
  if (!tree || game.players.filter(p => !p.out).length !== 8) return null;
  const labels = game.positions();
  let node = tree.nodes[0]; const out = [];
  for (const h of game.history) {
    if (h.street !== 'preflop') break;
    if (!node || node.term) return null;
    if (POS8.indexOf(labels[h.seat]) !== node.p) return null;
    let t = h.type === 'fold' ? 'f' : h.type === 'raise' ? 'r' : 'c';
    let ai = node.acts.findIndex(x => x.t === t && !x.limp);
    if (ai < 0 && limps && t === 'c') { ai = node.acts.findIndex(x => x.t === 'c' && x.limp); t = 'l'; }
    if (ai < 0) return null;
    out.push(t); node = tree.nodes[node.acts[ai].next];
  }
  return node && node.term ? out.join(',') : null;
}

// --- base64 helpers (browser and Node) ---
function b64bytes(s) {
  if (typeof atob === 'function') { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  return new Uint8Array(Buffer.from(s, 'base64'));
}
export function decodeNode(n) {
  const cb = b64bytes(n.combos), combos = new Uint16Array(cb.buffer, cb.byteOffset, cb.byteLength >> 1).slice();
  return { ...n, combos, q: b64bytes(n.q) };
}

// --- loading ---
let fetcher = (url) => fetch(url).then(r => (r.ok ? r.json() : null));
export function setFetcher(fn) { fetcher = fn; } // tests
let manifestP = null;
const fileCache = new Map();
export function resetCache() { manifestP = null; fileCache.clear(); }
export function loadManifest(base = LIB_BASE) {
  if (!manifestP) manifestP = fetcher(`${base}/manifest.json`).catch(() => null);
  return manifestP;
}
function loadFile(base, rel) {
  if (!fileCache.has(rel)) fileCache.set(rel, fetcher(`${base}/${rel}`).then(j => (j ? { ...j, nodes: j.nodes.map(decodeNode) } : null)).catch(() => null));
  return fileCache.get(rel);
}

const near = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(Math.abs(b), 1e-9);

/** Pure lookup inside one decoded library file. spot = { board, heroCards: [c1, c2], heroSide: 0 (OOP) | 1 (IP),
 *  pot, stack, acts: [{type: 'check'|'bet'|'call'|..., amount (BB, street total)}] }.
 *  Returns null or { actions: [{type, amount}], probs, node path, ... }. */
export const REACH_MIN = 0.02; // same bar as tools/solve9/accept.js: rarer nodes carry no equilibrium meaning
export function answerFromFile(file, spot, reach = null) {
  if (!file) return null;
  const { key, perm } = canonicalFlop(spot.board);
  if (key !== file.flop) return null;
  if (!near(spot.pot, file.pot, POT_TOL) || !near(spot.stack, file.stack, STACK_TOL)) return null;
  // walk the flop actions on the stored nodes
  const path = [];
  for (const a of spot.acts) {
    const node = file.nodes.find(n => same(n.path, path));
    if (!node) return null;
    const ai = matchAction(node.actions, a);
    if (ai < 0) return null;
    path.push(ai);
  }
  const node = file.nodes.find(n => same(n.path, path));
  if (!node || node.player !== spot.heroSide) return null;
  if (path.length && !(reach && reach[path.join('.')] >= REACH_MIN)) return null; // a node the solution (almost) never reaches
  const hc = comboOf(permCard(perm, spot.heroCards[0]), permCard(perm, spot.heroCards[1]));
  const k = node.actions.length;
  let h = -1; for (let i = 0; i < node.combos.length; i++) if (node.combos[i] === hc) { h = i; break; }
  if (h < 0) return null;
  const probs = []; for (let a = 0; a < k; a++) probs.push(node.q[h * k + a] / 255);
  return {
    provenance: 'solved', actions: node.actions.map(x => ({ ...x })), probs, path,
    line: file.line, flop: file.flop, iterations: file.stamp.iterations, exploit: file.stamp.maxGainPct ?? file.stamp.nashConvPct ?? 2 * file.stamp.exploitPct, // D3: the larger player's gain (older files: NashConv, which is never below it)
    secs: file.stamp.seconds, spec: file.stamp.specSha.slice(0, 8), commit: file.stamp.commit.slice(0, 8),
  };
}
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
function matchAction(actions, a) {
  const t = a.type === 'raise' ? 'bet' : a.type;
  if (t === 'check' || t === 'call' || t === 'fold') return actions.findIndex(x => x.type === t);
  // a bet/raise: the stored bet or all-in whose amount matches
  return actions.findIndex(x => (x.type === 'bet' || x.type === 'raise' || x.type === 'allin') && near(a.amount, x.amount, BET_TOL));
}

/** Async lookup for a live game. ctx = { game, heroSeat, tree (treeFor(8)), base? }. Resolves null on any miss. */
export async function lookup({ game, heroSeat, tree, poolTree = null, base = LIB_BASE }) {
  try {
    if (game.street !== 'flop' || game.board.length !== 3) return null;
    const live = game.players.map((p, i) => i).filter(i => !game.players[i].folded && !game.players[i].out);
    if (live.length !== 2 || !live.includes(heroSeat)) return null;
    const acts = lineActs(game, tree, poolTree); if (!acts) return null;
    const man = await loadManifest(base); if (!man || !man.lines) return null;
    const L = man.lines[acts]; if (!L) return null;
    const { key } = canonicalFlop(game.board);
    const rel = L.files && L.files[key]; if (!rel) return null;
    const file = await loadFile(base, rel); if (!file) return null;
    const bb = game.bb;
    const oopSeat = game.next(game.button, (p) => !p.folded && !p.out);
    const stack = Math.min(...live.map(i => game.players[i].stack + game.players[i].bet)) / bb;
    const acts2 = game.history.filter(h => h.street === 'flop').map(h => ({ type: h.type === 'raise' ? 'bet' : h.type, amount: h.amount / bb }));
    const hero = game.players[heroSeat];
    const reach = man.files && man.files[rel] ? man.files[rel].reach : null;
    return answerFromFile(file, { board: game.board, heroCards: hero.cards, heroSide: heroSeat === oopSeat ? 0 : 1, pot: game.pot / bb, stack, acts: acts2 }, reach);
  } catch { return null; }
}
