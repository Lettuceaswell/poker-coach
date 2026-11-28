// One-off builder for fixtures/offtree-spots.json: 6 off-tree spots + the equilibrium villain BR value of each
// exact subgame (long solve, verified with frozen-br exploit <= 0.02% pot).
// usage: node tools/score/v4/make-offtree.js [--secs river,turn] (defaults 120,600) [--only R1,T2]
import fs from 'node:fs';
import { chen } from '../../../js/cards.js';
import { createSolver } from '../../../js/postflop/solver.js';
import { subgameInput } from '../../../js/postflop/offtree.js';
import { bestResponse } from '../frozen-br.js';
import { RIVER_SIZES, ONE_SIZE } from './tree-pin.js';
const OUT = new URL('./fixtures/offtree-spots.json', import.meta.url);
const C = s => s.match(/../g).map(t => '23456789TJQKA'.indexOf(t[0]) * 4 + 'shdc'.indexOf(t[1]));
const combos = []; for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) combos.push([a, b]);
const sc = combos.map(([a, b], i) => [chen([a, b]) + ((a >> 2) + (b >> 2)) / 100, i]).sort((x, y) => y[0] - x[0]);
const top = f => { const cut = sc[Math.min(Math.round(f * 1326), 1325)][0]; return sc.filter(([s]) => s >= cut).map(([, i]) => i); };
const bottom = f => sc.slice(Math.round((1 - f) * 1326)).map(([, i]) => i);
const rng = f => top(f).map(i => [i, 1]);
const polar = (f, lo) => { const s = new Set(top(f)); for (const i of bottom(lo)) s.add(i); return [...s].map(i => [i, 1]); };
// subgame: bets [oop, ip] at the node, toAct = hero, nBets so far. line = villain's real actions from the street root.
const spec = (name, street, board, pot, stack, hero, rHero, rVil, line, bets, nBets) => ({
  name, street, board: C(board), boardStr: board, pot, stack, hero, // hero side 0 = OOP, 1 = IP
  ranges: hero === 0 ? [rHero, rVil] : [rVil, rHero], line,
  subgame: { bets, toAct: hero, nBets },
});
const SP = [
  // hero OOP checked, villain IP bets 40% (tree has 33% / 75%)
  spec('R1 river bet 40%', 'river', 'Ks9h6d3c2s', 10, 50, 0, rng(0.35), polar(0.22, 0.08), [{ type: 'check' }, { type: 'bet', amount: 4 }], [0, 4], 1),
  // villain IP bets 125% pot (tree: 75% / all-in)
  spec('R2 river bet 125%', 'river', 'Qh8d5c4s2h', 12, 60, 0, rng(0.35), polar(0.2, 0.1), [{ type: 'check' }, { type: 'bet', amount: 15 }], [0, 15], 1),
  // villain OOP donks 20% into hero IP (tree: 33% / 75%)
  spec('R3 river donk 20%', 'river', 'Ac7d7h2sJc', 20, 80, 1, rng(0.3), rng(0.4), [{ type: 'bet', amount: 4 }], [4, 0], 1),
  // hero OOP bets 75% (7.5 into 10), villain IP raises to 2.5x = 18.75 (tree raise: 3x = 22.5)
  spec('R4 river raise 2.5x', 'river', 'Jh8s4d2cTh', 10, 50, 0, rng(0.35), polar(0.2, 0.08), [{ type: 'bet', amount: 7.5 }, { type: 'raise', amount: 18.75 }], [7.5, 18.75], 2),
  // turn: villain IP bets 40% (tree: 66%)
  spec('T1 turn bet 40%', 'turn', 'AsJh7s4h', 10, 30, 0, rng(0.2), polar(0.14, 0.05), [{ type: 'check' }, { type: 'bet', amount: 4 }], [0, 4], 1),
  // turn: villain IP bets 150% (tree: 66% / all-in)
  spec('T2 turn bet 150%', 'turn', 'Td8h3c9s', 12, 50, 0, rng(0.22), polar(0.14, 0.06), [{ type: 'check' }, { type: 'bet', amount: 18 }], [0, 18], 1),
];
for (const sp of SP) sp.tree = { board: sp.board, pot: sp.pot, stack: sp.stack, start: sp.subgame, sizes: sp.street === 'river' ? RIVER_SIZES : ONE_SIZE, depth: 'full' };
const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const [rs, ts] = (arg('--secs') || '120,600').split(',').map(Number);
const only = arg('--only') ? arg('--only').split(',') : null;
let prev = {}; try { prev = Object.fromEntries(JSON.parse(fs.readFileSync(OUT)).spots.map(s => [s.name, s])); } catch { /* none */ }
const spots = [];
for (const sp of SP) {
  const id = sp.name.split(' ')[0];
  if (only && !only.includes(id) && prev[sp.name]?.eq) { spots.push({ ...sp, eq: prev[sp.name].eq }); continue; }
  const secs = sp.street === 'river' ? rs : ts, vil = 1 - sp.hero;
  const s = createSolver(subgameInput(sp));
  const t0 = Date.now(); let br;
  while (Date.now() - t0 < secs * 1000) { s.step(50); if ((Date.now() - t0) / 1000 > 20 && s.iterations % 250 === 0) { br = bestResponse(s, sp); if (br.exploit <= 0.01) break; } }
  br = bestResponse(s, sp);
  const root = s.nodeInfo([]);
  console.log(id, 'iters', s.iterations, 'exploit%pot', br.exploit.toFixed(5), 'villain BR', br.br[vil].toFixed(5), 'secs', ((Date.now() - t0) / 1000).toFixed(0));
  if (br.exploit > 0.02) console.log('  WARN exploit > 0.02% pot: not verified');
  spots.push({ ...sp, eq: { villainBR: br.br[vil], rootPot: root.pot + root.bets[0] + root.bets[1], exploitPctPot: br.exploit, iterations: s.iterations, secs, verified: br.exploit <= 0.02 } });
}
fs.writeFileSync(OUT, JSON.stringify({ version: 4, budgets_ms: { river: 1000, turn: 4000 }, spots }));
