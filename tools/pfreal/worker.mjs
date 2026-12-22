// One (spot, flop) heads-up solve on the live flop tree with ClubWPT rake. Every hand class is dealt in with a tiny floor weight, so
// hands outside today's range get a measured value too (else a hand folded by the flat guess could never earn its way back).
import { parentPort } from 'worker_threads';
import { createSolver, comboCards } from '../../js/postflop/solver.js';
import { LIVE_FLOP_SIZES } from '../solve9/lines8.js';
import { handClass } from '../../js/coach.js';
import { evalHand } from '../../js/cards.js';
const CLS = Int16Array.from({ length: 1326 }, (_, i) => handClass(comboCards(i)));
// floor classes: every pair and suited hand, offsuit aces, two cards nine or higher, offsuit connectors and one-gappers from 54o up.
// The rest (offsuit junk) only when the range really holds it; that halves the solve.
const FLOORED = Uint8Array.from({ length: 169 }, (_, c) => { const x = Math.floor(c / 13), y = c % 13, hi = Math.max(x, y), lo = Math.min(x, y); return x >= y || hi === 12 || lo >= 7 || (hi - lo <= 2 && lo >= 2) ? 1 : 0; });
const C1 = Uint8Array.from({ length: 1326 }, (_, i) => comboCards(i)[0]), C2 = Uint8Array.from({ length: 1326 }, (_, i) => comboCards(i)[1]);
// raw equity of every live combo vs the other range over nRun random runouts (sorted sweep, card removal by per-card sums)
function equities(board, wO, nRun, seed) {
  let s = seed >>> 0 || 1; const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const deck = []; for (let c = 0; c < 52; c++) if (!board.includes(c)) deck.push(c);
  const num = new Float64Array(1326), den = new Float64Array(1326), sc = new Float64Array(1326);
  for (let r = 0; r < nRun; r++) {
    const t = deck[Math.floor(rnd() * deck.length)]; let v; do v = deck[Math.floor(rnd() * deck.length)]; while (v === t);
    const full = [...board, t, v], bad = new Uint8Array(52); for (const c of full) bad[c] = 1;
    const ids = []; for (let i = 0; i < 1326; i++) if (!bad[C1[i]] && !bad[C2[i]]) { ids.push(i); sc[i] = evalHand([C1[i], C2[i], ...full]); }
    ids.sort((a, b) => sc[a] - sc[b]);
    const cT = new Float64Array(52), cL = new Float64Array(52); let T = 0, L = 0;
    for (const i of ids) { T += wO[i]; cT[C1[i]] += wO[i]; cT[C2[i]] += wO[i]; }
    for (let i = 0; i < ids.length;) {
      let j = i, gT = 0; const gC = new Map();
      while (j < ids.length && sc[ids[j]] === sc[ids[i]]) { const x = ids[j++], w = wO[x]; gT += w; gC.set(C1[x], (gC.get(C1[x]) || 0) + w); gC.set(C2[x], (gC.get(C2[x]) || 0) + w); }
      for (let q = i; q < j; q++) { const x = ids[q], a = C1[x], b = C2[x], w = wO[x];
        const lose = L - cL[a] - cL[b], tie = gT - gC.get(a) - gC.get(b) + w, all = T - cT[a] - cT[b] + w;
        num[x] += lose + tie / 2; den[x] += all; }
      L += gT; for (const [c, w] of gC) cL[c] += w; i = j;
    }
  }
  return num.map((x, i) => (den[i] > 0 ? x / den[i] : NaN));
}
parentPort.on('message', t => {
  const t0 = Date.now();
  try {
    const step = t.full ? 5 : 20, sizes = t.maxBets ? { ...LIVE_FLOP_SIZES, maxBets: t.maxBets } : LIVE_FLOP_SIZES;
    const vec = r => Float32Array.from({ length: 1326 }, (_, i) => { const c = CLS[i]; return r[c] >= 0.02 ? r[c] : !t.nofloor && (FLOORED[c] || t.floorAll) ? Math.max(t.floor, r[c]) : 0; });
    const w = [vec(t.oop), vec(t.ip)];
    const s = createSolver({ board: t.board, pot: t.pot, stack: t.stack, ranges: w, sizes, rake: { pct: 0.05, capBB: 6, chipBB: 0.1 }, maxMemoryBytes: t.full ? 7e9 : 900e6, depthLimited: t.full ? false : true });
    let ex = Infinity;
    while (Date.now() - t0 < t.ms) { s.step(step); if (s.iterations % (t.full ? 25 : 100) === 0) { ex = s.exploitability(); if (ex < t.target) break; } }
    ex = s.exploitability();
    const out = { id: t.id, key: t.key, board: t.board, iters: s.iterations, ex, roles: [] };
    for (const p of [0, 1]) {
      const ev = s._comboEvs([], p), eq = equities(t.board, w[1 - p], 150, 777 + t.id), V = new Float64Array(169), Q = new Float64Array(169), N = new Float64Array(169);
      for (let i = 0; i < 1326; i++) if (!Number.isNaN(ev[i]) && !Number.isNaN(eq[i])) { const c = CLS[i]; V[c] += (t.pot / 2 + ev[i]) / t.pot; Q[c] += eq[i]; N[c]++; }
      out.roles.push({ V: Array.from(V, x => +x.toFixed(4)), Q: Array.from(Q, x => +x.toFixed(4)), N: Array.from(N) });
    }
    out.ms = Date.now() - t0; parentPort.postMessage(out);
  } catch (e) { parentPort.postMessage({ id: t.id, key: t.key, error: String(e && e.stack || e) }); }
});
