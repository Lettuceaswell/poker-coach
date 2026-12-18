// E004 spots: two library lines x 8 flops, ranges thinned to 60-100 combos a side.
// Ranges: the library's own line ranges (tools/solve9/lines8.js lineRanges + solverRanges, the exact weights the
// library solves on), thinned by systematic sampling of whole hand classes along a strength order, weighted by
// class weight x live combos, so the thin range keeps the full range's strength profile and stays suit-symmetric
// (the solver's suit shortcut works on two-tone and monotone boards). Pot and stack are the line's real ones.
import { lineRanges, solverRanges, LIVE_FLOP_SIZES } from '../../../../tools/solve9/lines8.js';
import { comboCards, NUM_COMBOS } from '../../../../js/postflop/solver.js';
import { handClass } from '../../../../js/coach.js';

export const LINES = { SRP: 'f,f,f,f,f,r,f,c', LMP: 'f,f,f,f,f,l,f,c' }; /* BTN-BB-SRP (pot 5.5, stack 97.5), BTN-BB-LMP (pot 2.5, stack 99) */
export const FLOPS = ['As7d2c', 'Kh9h4c', '9h8c6d', '5c4d2h', 'TcTd4s', 'Qs8s3s', 'KdQcJh', '7s6s3h'];
export const SIZES = LIVE_FLOP_SIZES;
export const TARGET = 66;
const C = s => s.match(/../g).map(t => '23456789TJQKA'.indexOf(t[0]) * 4 + 'shdc'.indexOf(t[1]));

/* rough preflop strength for ordering classes only (pairs on top, then high card, kicker, suited, connected) */
function strength(cls) {
  const x = Math.floor(cls / 13), y = cls % 13;
  if (x === y) return 100 + x;
  const hi = Math.max(x, y), lo = Math.min(x, y), suited = x > y;
  return 4 * hi + 2 * lo + (suited ? 6 : 0) - Math.max(0, hi - lo - 1);
}

export function thin(w1326, board, target = TARGET, phase = 0.5) {
  const dead = new Set(board), cls = new Map();
  for (let i = 0; i < NUM_COMBOS; i++) {
    if (!(w1326[i] > 0)) continue;
    const [a, b] = comboCards(i); if (dead.has(a) || dead.has(b)) continue;
    const c = handClass([a, b]); if (!cls.has(c)) cls.set(c, { c, w: w1326[i], ids: [] }); cls.get(c).ids.push(i);
  }
  const list = [...cls.values()].sort((p, q) => strength(q.c) - strength(p.c));
  const total = list.reduce((s, k) => s + k.ids.length, 0);
  const mass = list.reduce((s, k) => s + k.w * k.ids.length, 0);
  /* pick about target combos: n picks at even steps of mass */
  const avgSize = total / list.length;
  let best = null;
  for (let n = Math.max(1, Math.round(target / avgSize / 2)); n < Math.min(list.length, 3 * target / avgSize); n++) {
    for (const ph of [phase, 0.25, 0.75, 0.1, 0.9]) {
      const step = mass / n, out = new Float32Array(NUM_COMBOS); let acc = 0, next = ph * step, combos = 0;
      const picked = new Set();
      for (const k of list) { acc += k.w * k.ids.length; while (acc >= next && next < mass) { picked.add(k); next += step; } }
      for (const k of picked) { for (const i of k.ids) out[i] = k.w; combos += k.ids.length; }
      if (combos >= 60 && combos <= 100 && (!best || Math.abs(combos - target) < Math.abs(best.combos - target))) best = { w: out, combos, classes: picked.size, fullCombos: total };
    }
  }
  if (!best) throw new Error('cannot thin');
  return best;
}

export function spot(lineKey, flop) {
  const lr = lineRanges(LINES[lineKey].split(','));
  const board = C(flop);
  const full = solverRanges(lr, board);
  const t = full.map(w => thin(w, board));
  return { line: lineKey, flop, board, pot: lr.pot, stack: lr.stack, oop: lr.oop, ip: lr.ip, ranges: t.map(x => x.w), combos: t.map(x => x.combos), fullCombos: t.map(x => x.fullCombos), sizes: SIZES };
}
export const ALL = Object.keys(LINES).flatMap(l => FLOPS.map(f => [l, f]));
