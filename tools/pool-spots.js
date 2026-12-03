// Spot table: vs-this-table vs Balanced preflop mixes at 5 spots, with the expected direction fixed BEFORE reading the numbers.
//   node tools/pool-spots.js [--pool data/preflop-8-pool.bin] [--vis data/preflop-8-pool.vis] [--json out.json]
// Direction rule (VAL-ANS-003 sign rule as the gauge uses it): over the spot's hands, average mix per action class
// (raise = all raises, call = call/check, fold); the largest absolute table-minus-Balanced difference >= 10 points names
// the direction (more-/less-<action>), else 'same'. Exit 0 always; the table says MATCH / MISMATCH per spot.
import fs from 'fs';
import { Game } from '../js/engine.js';
import { loadPool, poolMixAt, balancedMixAt } from '../js/pool-answer.js';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const R = '23456789TJQKA';
const card = (s, suit) => R.indexOf(s) * 4 + suit;
const hand = (h) => { // 'AKs' 'T9o' 'JJ'
  const a = R.indexOf(h[0]), b = R.indexOf(h[1]);
  if (a === b) return [a * 4, a * 4 + 1];
  return h[2] === 's' ? [a * 4, b * 4] : [a * 4, b * 4 + 1];
};

// EXPECTATIONS (written before the file was read)
export const SPOTS = [
  { id: 'iso', name: 'Isolate one limper (BTN; UTG limps, others fold)', hero: 'BTN', script: { UTG: 'call' }, hands: ['KJo', 'A9o', '98s', '77'], expect: 'more-raise',
    why: 'pool limpers are weak and fold to a raise or call badly; Balanced treats the limp as dead money' },
  { id: 'btn-open', name: 'BTN open, folded to hero', hero: 'BTN', script: {}, hands: ['K9o', 'Q8o', 'A5o', '96s'], expect: 'more-raise',
    why: 'blinds are loose-passive callers and rarely 3-bet, so marginal hands that win on the flop gain' },
  { id: '3bet-fish-open', name: '3-bet over a UTG1 open (BTN; UTG1 raises 2.5x)', hero: 'BTN', script: { UTG1: 'raise2.5' }, hands: ['AQo', 'JJ', 'KQs'], expect: 'more-raise',
    why: 'the pool calls and under-4-bets, so strong value hands should put more money in' },
  { id: 'bb-vs-limp', name: 'BB after UTG limp and SB complete', hero: 'BB', script: { UTG: 'call', SB: 'call' }, hands: ['T9s', 'K8o', 'Q7s', 'J5o'], expect: 'more-raise',
    why: 'weak limpers fold to a raise; BB closes the action with position-less but initiative-rich raises' },
  { id: 'sb-complete', name: 'SB, folded to hero', hero: 'SB', script: {}, hands: ['85o', 'K4s', 'Q9o', '64s'], expect: 'less-call',
    why: 'pool BBs raise much of their range over a completion, so completing loses its cheap-flop advantage' },
];

function play(sp, seed) {
  let s = seed >>> 0 || 1;
  const rng = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 8 } });
  for (let i = 0; i < 8; i++) g.addPlayer({ name: 'p' + i, stack: 1000 });
  g.startHand();
  const lab = () => g.positions()[g.toAct];
  let guard = 0;
  while (lab() !== sp.hero && guard++ < 20) {
    const a = sp.script[lab()] || 'fold';
    if (a === 'fold') g.act(g.legal().canCheck ? 'check' : 'fold');
    else if (a === 'call') g.act(g.legal().canCheck ? 'check' : 'call');
    else g.act('raise', Math.round(+a.slice(5) * g.bb / 5) * 5);
  }
  return g;
}
const sumBy = (res) => {
  const o = { raise: 0, call: 0, fold: 0 };
  for (const a of res.acts) o[a.t === 'r' ? 'raise' : a.t === 'c' ? 'call' : 'fold'] += a.f;
  return o;
};
export function dirOf(t, b) {
  const d = ['raise', 'call', 'fold'].map(k => [k, t[k] - b[k]]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))[0];
  return Math.abs(d[1]) >= 0.10 ? `${d[1] > 0 ? 'more' : 'less'}-${d[0]}` : 'same';
}

const readFile = async (p) => new Uint8Array(fs.readFileSync(p));
await loadPool(8, readFile, { poolPath: arg('--pool', 'data/preflop-8-pool.bin'), visPath: arg('--vis', 'data/preflop-8-pool.vis') });
const out = [];
console.log('spot | hero hand | vs-this-table (fold/call/raise %) | Balanced | est');
for (const sp of SPOTS) {
  const tAvg = { raise: 0, call: 0, fold: 0 }, bAvg = { raise: 0, call: 0, fold: 0 };
  let nb = 0, est = 0;
  for (const h of sp.hands) {
    const g = play(sp, 11);
    g.players[g.toAct].cards = hand(h);
    const t = poolMixAt(g, g.toAct), b = balancedMixAt(g, g.toAct);
    const f = (r) => (r ? ['fold', 'call', 'raise'].map(k => Math.round(100 * sumBy(r)[k])).join('/') : 'n/a');
    console.log(`${sp.id} | ${h} | ${f(t)} | ${f(b)} | ${t && t.estimate ? 'estimate (' + (t.why || '') + ')' : 'exact'}`);
    if (t) { const x = sumBy(t); for (const k in x) tAvg[k] += x[k] / sp.hands.length; if (t.estimate) est++; }
    if (b) { const x = sumBy(b); for (const k in x) bAvg[k] += x[k]; nb++; }
  }
  if (nb) for (const k in bAvg) bAvg[k] /= nb;
  const dir = nb ? dirOf(tAvg, bAvg) : 'n/a (no Balanced answer: the limp is not on the Balanced tree)';
  const ok = dir === sp.expect;
  out.push({ id: sp.id, expect: sp.expect, got: dir, match: ok, table: tAvg, balanced: nb ? bAvg : null });
  console.log(`  ==> ${sp.name}: expected ${sp.expect}; got ${dir}; ${ok ? 'MATCH' : 'MISMATCH'}; avg table r/c/f ${Math.round(100 * tAvg.raise)}/${Math.round(100 * tAvg.call)}/${Math.round(100 * tAvg.fold)} Balanced ${nb ? Math.round(100 * bAvg.raise) + '/' + Math.round(100 * bAvg.call) + '/' + Math.round(100 * bAvg.fold) : 'n/a'}; why: ${sp.why}`);
}
if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(out, null, 1));
