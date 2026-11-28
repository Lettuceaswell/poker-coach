// Solver-based multiway narrowing checks: node tools/multiway-narrow-test.js
//  1. narrowed ranges stay valid weights (finite, >= 0, never above the preflop weight) and non-empty;
//  2. card removal: no combo with a board card ever has weight;
//  3. monotone narrowing: after a bet/raise a seat's range is never wider than before and is
//     measurably narrower; a bettor's average hand strength rises vs its pre-bet range;
//  4. integration: multiwayShares still sums to 1 and labels its narrowing;
//  5. the fallback is labelled: with no time budget the street is reported 'estimate', never 'solver'.
import fs from 'fs'; import zlib from 'zlib';
import { Game } from '../js/engine.js';
import { decodeStrategy } from '../js/coach.js';
import { preflopRanges, toCombos, strengthTable } from '../js/ranges.js';
import { narrowAllSolved } from '../js/narrow-solved.js';
import { multiwayShares } from '../js/multiway.js';

let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('FAIL:', m); } };
const strat = decodeStrategy(3, zlib.gunzipSync(fs.readFileSync('data/preflop-3.bin.gz')));
let seed = 7; const rng = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
const mass = w => { let t = 0; for (const x of w) t += x; return t; };
const mean = (w, pct) => { let a = 0, t = 0; for (let i = 0; i < 1326; i++) { a += w[i] * pct[i]; t += w[i]; } return a / t; };

// play hands 3-handed, scripted: everyone calls preflop until the flop, then bots bet/call by simple rule
const opts = { totalMs: 8000, maxMs: { flop: 600, turn: 400, river: 300 }, minIters: 8 };
let spots = 0, solved = 0, betSpots = 0;
const tried = Date.now();
for (let h = 0; h < 400 && betSpots < 6 && Date.now() - tried < 240000; h++) {
  const g = new Game({ sb: 5, bb: 10, rng });
  for (let i = 0; i < 3; i++) g.addPlayer({ name: 'p' + i, isHero: i === 0, stack: 1000 });
  g.startHand();
  while (!g.handOver && !(g.street === 'river' && g.history.some(x => x.street === 'river' && x.type === 'raise') && g.players.filter(p => !p.folded).length >= 3)) {
    const L = g.legal();
    let t = 'call';
    if (g.street === 'preflop') t = L.toCall > g.bb ? 'fold' : 'call';
    else if (L.toCall === 0) t = rng() < 0.45 && L.canRaise ? 'raise' : 'check';
    else t = rng() < 0.7 ? 'call' : 'fold';
    g.act(t, t === 'raise' ? Math.min(L.maxTo, Math.max(L.minTo, g.pot * 0.66 + g.currentBet)) : 0);
  }
  if (g.handOver || g.board.length < 3) continue;
  const seats = g.players.map((p, i) => i).filter(i => !g.players[i].folded && !g.players[i].out);
  if (seats.length < 3) continue;
  const { ranges } = preflopRanges(g, strat);
  const base = new Map(seats.map(i => [i, toCombos(ranges.get(i), g.board)]));
  const ws = new Map(seats.map(i => [i, Float32Array.from(base.get(i))]));
  const t0 = Date.now();
  const res = narrowAllSolved(g, seats, ws, opts);
  spots++;
  if (res.streets.some(r => r.source === 'solver')) solved++;
  for (const i of seats) {
    const w = ws.get(i), b = base.get(i);
    let valid = true, wider = false;
    for (let c = 0; c < 1326; c++) { if (!Number.isFinite(w[c]) || w[c] < 0) valid = false; if (w[c] > b[c] * (1 + 1e-6)) wider = true; }
    ok(valid, `seat ${i} weights finite, >= 0`);
    ok(!wider, `seat ${i} never wider than its preflop range`);
    ok(mass(w) > 0, `seat ${i} range non-empty`);
    // card removal
    const { COMBOS } = await import('../js/ranges.js');
    COMBOS.forEach(([a, bb], c) => { if (w[c] && (g.board.includes(a) || g.board.includes(bb))) ok(false, 'board card in range'); });
  }
  // monotone: a bettor/raiser on the flop narrows and gets stronger on the flop board
  const flopBettors = seats.filter(s => g.history.some(x => x.street === 'flop' && x.seat === s && x.type === 'raise'));
  for (const s of flopBettors) {
    betSpots++;
    const w = ws.get(s), b = base.get(s), pct = strengthTable(g.board.slice(0, 3));
    ok(mass(w) < mass(b) * 0.999, `flop bettor ${s} narrowed (${(mass(w) / mass(b)).toFixed(2)})`);
    // card-removal-free strength comparison on the flop; heuristic or solver alike must not drop strength on a bet
    ok(mean(w, pct) >= mean(b, pct) - 0.02, `flop bettor ${s} avg strength not lower (${mean(w, pct).toFixed(3)} vs ${mean(b, pct).toFixed(3)})`);
  }
  // multiwayShares integration: shares sum to 1, labelled narrowing
  const m = multiwayShares(g, strat, 300, rng, opts);
  if (m) {
    ok(Math.abs(m.players.reduce((a, p) => a + p.share, 0) - 1) < 1e-6, 'shares sum to 1');
    ok(['solver', 'mixed', 'estimate'].includes(m.narrowing), 'narrowing labelled');
  }
}
console.log(`spots ${spots}, with a solved street ${solved}, flop-bettor checks ${betSpots}`);
ok(spots >= 3, 'enough 3-way spots generated');

// labelled fallback: zero budget -> estimate
{
  const g = new Game({ sb: 5, bb: 10, rng });
  for (let i = 0; i < 3; i++) g.addPlayer({ name: 'p' + i, isHero: i === 0, stack: 1000 });
  for (let tries = 0; tries < 200; tries++) {
    g.startHand();
    while (!g.handOver && g.street !== 'flop') g.act(g.legal().toCall > g.bb ? 'fold' : 'call', 0);
    if (g.handOver) continue;
    const L = g.legal(); g.act('raise', Math.min(L.maxTo, L.minTo + 30));
    const seats = g.players.map((p, i) => i).filter(i => !g.players[i].folded);
    if (seats.length < 3) continue;
    const { ranges } = preflopRanges(g, strat);
    const ws = new Map(seats.map(i => [i, toCombos(ranges.get(i), g.board)]));
    const r = narrowAllSolved(g, seats, ws, { maxMs: { flop: 0, turn: 0, river: 0 } });
    ok(r.quality === 'estimate' && r.streets.every(x => x.source === 'estimate'), 'zero budget is labelled estimate');
    break;
  }
}
console.log(`${passes} ok, ${fails} fail`);
process.exit(fails ? 1 : 0);
