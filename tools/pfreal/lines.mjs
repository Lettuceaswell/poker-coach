// Real heads-up endings of a preflop file, by TRUE frequency (every seat's reach counts, the folders' too).
// tools/calib/lib.js enumerateEndings multiplies only the two live players' reach, so lines through nodes nobody reaches
// ("UTG raises, UTG1 calls, MP 3-bets, CO 4-bets ...", 22% "frequency") outranked BTN vs BB. This one replaces it for 7-8 seats.
import { loadBin, COMBOS } from '../calib/lib.js';
import { POSITIONS, postflopRank, STACK } from '../../js/preflop-tree.js';
export { loadBin, COMBOS };
const mass = r => { let m = 0; for (let c = 0; c < 169; c++) m += COMBOS[c] * r[c]; return m / 1326; };
export function endings(S, minFreq = 1e-7) {
  const { n, nodes, avg } = S, nm = POSITIONS[n], all = []; let multi = 0, hu = 0;
  const walk = (id, reach, ms, raises, path) => {
    const nd = nodes[id], freq = ms.reduce((a, b) => a * b, 1);
    if (freq < minFreq) return;
    if (nd.term) {
      if (nd.term !== 'show') return;
      if (nd.live.length > 2) { multi += freq; return; }
      hu += freq;
      const [lo, hi] = nd.live.slice().sort((a, b) => postflopRank(n, a) - postflopRank(n, b));
      all.push({ id, key: `${nm[hi]}|${nm[lo]}|${raises}`, ip: nm[hi], oop: nm[lo], raises, freq, pot: nd.put.reduce((s, x) => s + x, 0),
        stack: STACK - Math.max(...nd.put), path, ranges: { oop: reach[lo], ip: reach[hi] } });
      return;
    }
    const p = nd.p, k = nd.acts.length, rows = Array.from({ length: 169 }, (_, c) => avg(id, c));
    for (let a = 0; a < k; a++) {
      const r = new Float64Array(169); for (let c = 0; c < 169; c++) r[c] = reach[p][c] * rows[c][a];
      const R = reach.slice(), M = ms.slice(); R[p] = r; M[p] = mass(r);
      walk(nd.acts[a].next, R, M, raises + (nd.acts[a].t === 'r' ? 1 : 0), path + nd.acts[a].t);
    }
  };
  walk(0, Array.from({ length: n }, () => new Float64Array(169).fill(1)), new Array(n).fill(1), 0, '');
  const best = new Map();
  for (const e of all) { const b = best.get(e.key); if (!b) best.set(e.key, { ...e, keyFreq: e.freq }); else { const kf = b.keyFreq + e.freq; if (e.freq > b.freq) best.set(e.key, { ...e, keyFreq: kf }); else b.keyFreq = kf; } }
  return { list: [...best.values()].sort((a, b) => b.keyFreq * b.pot - a.keyFreq * a.pot), hu, multi };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const S = loadBin(8, process.argv[2] || 'data/preflop-8.bin'), E = endings(S), live = E.list.filter(e => e.stack > 0);
  console.log(`heads-up flops+all-ins ${(100 * E.hu).toFixed(1)}% of hands, multiway ${(100 * E.multi).toFixed(1)}%, keys ${E.list.length}, with chips behind ${live.length}`);
  const tot = live.reduce((a, e) => a + e.keyFreq * e.pot, 0); let cum = 0;
  for (const e of live.slice(0, 50)) { cum += e.keyFreq * e.pot; console.log(e.key.padEnd(12), e.path.padEnd(12), (100 * e.keyFreq).toFixed(3) + '%', `cum chips ${(100 * cum / tot).toFixed(0)}%`, 'pot', e.pot, 'stack', e.stack, `oop ${(100 * mass(e.ranges.oop)).toFixed(1)}% ip ${(100 * mass(e.ranges.ip)).toFixed(1)}%`); }
}
