// Ranks the Ladder rungs by what a typical mistake costs, from the solver's own saved data (no new solves).
//   node tools/ladder-rank.js            writes data/ladder.json
// Preflop (data/preflop-6.bin.gz): for every hand the solver actually plays in the spot (reach >= 0.15, weighted by
//   combos), the cost of a typical wrong action = mean over the actions the solver avoids (frequency < 15%) of the
//   same BB estimate the Drills screen shows: (1 - f) * pot * 0.25 * (1 - min(1, f / 0.15)). Hands where nothing is
//   avoided cost 0. Occurrence = how often the spot comes up per 100 hands dealt (hero sits in each seat 1 hand in 6), from the solver's own reach (product over
//   the players on the path of their combo-weighted chance to take that path).
// Postflop (data/postflop-drills.json): for every solved spot, the mean over its options the solver avoids
//   (mix < 15%) of (best EV - option EV) in BB. Occurrence per 100 hands = how often the street is reached (ASSUMPTION,
//   not solver data: flop 15, turn 8, river 5 of 100 hands for a typical 6-max player) split by the spot counts.
// score = occurrence per 100 hands * cost per typical mistake = BB per 100 hands at stake if every decision were
//   a typical mistake. The ladder starts with the biggest score.
import fs from 'fs'; import zlib from 'zlib';
import { treeFor, decodeStrategy, strategyAt, reachAt } from '../js/coach.js';
import { RUNGS } from '../js/ladder.js';
globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = v; } };
const { scenarios, walk } = await import('../js/drills.js');

const N = 6, ASSUME = { flop: 15, turn: 8, river: 5 };
const strat = decodeStrategy(N, zlib.gunzipSync(fs.readFileSync('data/preflop-6.bin.gz')));
const tree = treeFor(N);
const r2 = (x, d = 3) => Math.round(x * 10 ** d) / 10 ** d;
const combos = (c) => c % 14 === 0 ? 6 : Math.floor(c / 13) > c % 13 ? 4 : 12; // pair 6, one orientation of suited/offsuit
const W = Array.from({ length: 169 }, (_, c) => combos(c));
const WT = W.reduce((a, b) => a + b, 0);

function pricePot(node, hero) {
  const bets = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'].map(x => x === 'SB' ? 0.5 : x === 'BB' ? 1 : 0);
  for (const st of node.path) { const a = tree.nodes[st.id].acts[st.ai]; if (a.t === 'r') bets[st.p] = a.to; else if (a.t === 'c') bets[st.p] = Math.max(...bets); }
  return bets.reduce((x, y) => x + y, 0);
}

function preSpot(sc) {
  const node = walk(N, sc); if (!node) return null;
  const reach = reachAt(strat, N, node.path, sc.hero);
  // occurrence: every player's combo-weighted chance to take the path
  const players = [...new Set(node.path.map(s => s.p))];
  let occ = 1;
  for (const p of players) {
    const r = reachAt(strat, N, node.path, p);
    let s = 0; for (let c = 0; c < 169; c++) s += W[c] * r[c];
    occ *= s / WT;
  }
  const pot = sc.type === 'first' ? 1.5 : sc.type === 'open' ? 4 : 9; // same pots the Drills screen prices with
  let num = 0, den = 0;
  for (let c = 0; c < 169; c++) {
    if (reach[c] < 0.15) continue;
    const p = strategyAt(strat, node, c); if (!p) continue;
    const byT = {}; node.acts.forEach((a, k) => { byT[a.t] = (byT[a.t] || 0) + p[k]; });
    const avoided = Object.values(byT).filter(f => f < 0.15);
    const cost = avoided.length ? avoided.reduce((s, f) => s + (1 - f) * pot * 0.25 * (1 - Math.min(1, f / 0.15)), 0) / avoided.length : 0;
    num += W[c] * cost; den += W[c];
  }
  return { label: sc.label, occ, cost: den ? num / den : 0, hands: den };
}

const out = [];
const scs = scenarios(N);
for (const r of RUNGS) {
  if (r.kind === 'pre') {
    const spots = scs.filter(r.pre).map(preSpot).filter(Boolean);
    const occ = spots.reduce((s, x) => s + x.occ, 0) * 100 / N; // hero sits in each seat 1 hand in 6
    const cost = occ ? spots.reduce((s, x) => s + x.occ * 100 / N * x.cost, 0) / occ : 0;
    out.push({ id: r.id, name: r.name, kind: 'pre', spots: spots.length, per100: r2(occ), cost: r2(cost), score: r2(occ * cost), source: 'data/preflop-6.bin.gz frequencies' });
  }
}
const SP = JSON.parse(fs.readFileSync('data/postflop-drills.json', 'utf8')).spots;
const cnt = {}; for (const s of SP) cnt[s.street] = (cnt[s.street] || 0) + 1;
for (const r of RUNGS) {
  if (r.kind !== 'post') continue;
  const sel = SP.filter(r.post);
  let num = 0;
  for (const s of sel) {
    const best = Math.max(...s.ev), av = s.opts.map((_, k) => k).filter(k => s.mix[k] < 0.15);
    num += av.length ? av.reduce((t, k) => t + (best - s.ev[k]), 0) / av.length : 0;
  }
  const cost = num / sel.length, street = sel[0].street;
  const per100 = ASSUME[street] * sel.length / cnt[street];
  out.push({ id: r.id, name: r.name, kind: 'post', spots: sel.length, per100: r2(per100), cost: r2(cost), score: r2(per100 * cost), source: 'data/postflop-drills.json option EVs (occurrence assumed)' });
}
out.sort((a, b) => b.score - a.score);
const doc = { v: 1, built: 'tools/ladder-rank.js', note: 'score = per100 (spot occurrences per 100 hands) x cost (BB lost by a typical wrong action, from solver frequencies/EVs). Preflop occurrence is solver reach; postflop occurrence is an assumption (flop 15, turn 8, river 5 per 100 hands).', assume: ASSUME, rungs: out, order: out.map(x => x.id) };
fs.writeFileSync('data/ladder.json', JSON.stringify(doc, null, 1) + '\n');
console.log('rank  id            kind  spots  per100   cost    score');
out.forEach((x, i) => console.log(String(i + 1).padEnd(5), x.id.padEnd(13), x.kind.padEnd(5), String(x.spots).padEnd(6), String(x.per100).padEnd(8), String(x.cost).padEnd(7), x.score));
