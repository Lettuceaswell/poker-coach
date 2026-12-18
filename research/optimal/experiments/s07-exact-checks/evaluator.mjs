// S07 part 1: the app's two hand evaluators against an independent 7-card ranker (own code, no imports of it).
// Total-order check: sort N random 7-card hands by the oracle; the app's score must be strictly increasing
// exactly where the oracle's tuple increases, and equal where it is equal.
import { evalHand } from '../../../../js/cards.js';
import { evalCards } from '../../../../js/postflop/eval7.js';
const N = +(process.argv[2] || 200000);
let s = 12345; const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
function rank5(cs) {
  const r = cs.map(c => c >> 2).sort((a, b) => b - a);
  const flush = new Set(cs.map(c => c & 3)).size === 1;
  const u = [...new Set(r)].sort((a, b) => b - a);
  let st = null;
  if (u.length === 5) { if (u[0] - u[4] === 4) st = u[0]; else if (u.join() === '12,3,2,1,0') st = 3; }
  const cnt = [...new Set(r)].map(x => [r.filter(y => y === x).length, x]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const shape = cnt.map(c => c[0]).join(), order = cnt.map(c => c[1]);
  if (flush && st !== null) return [8, st];
  if (shape === '4,1') return [7, ...order];
  if (shape === '3,2') return [6, ...order];
  if (flush) return [5, ...r];
  if (st !== null) return [4, st];
  if (shape === '3,1,1') return [3, ...order];
  if (shape === '2,2,1') return [2, ...order];
  if (shape === '2,1,1,1') return [1, ...order];
  return [0, ...r];
}
const cmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] ?? -1) - (b[i] ?? -1); if (d) return d; } return 0; };
function rank7(cs) { let best = null; for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) { const f = cs.filter((_, k) => k !== a && k !== b); const r = rank5(f); if (!best || cmp(r, best) > 0) best = r; } return best; }
const rows = [];
for (let i = 0; i < N; i++) {
  const used = new Set(), h = [];
  while (h.length < 7) { const c = Math.floor(rnd() * 52); if (!used.has(c)) { used.add(c); h.push(c); } }
  rows.push({ h, o: rank7(h), a: evalHand(h), b: evalCards(h) });
}
rows.sort((x, y) => cmp(x.o, y.o));
let badA = 0, badB = 0, cats = new Array(9).fill(0);
for (const r of rows) cats[r.o[0]]++;
for (let i = 1; i < rows.length; i++) {
  const d = cmp(rows[i].o, rows[i - 1].o);
  const da = rows[i].a - rows[i - 1].a, db = rows[i].b - rows[i - 1].b;
  if ((d > 0 && !(da > 0)) || (d === 0 && da !== 0)) badA++;
  if ((d > 0 && !(db > 0)) || (d === 0 && db !== 0)) badB++;
}
let same = 0; for (const r of rows) if (r.a === r.b) same++;
console.log(JSON.stringify({ hands: N, categories: cats, evalHand_order_breaks: badA, evalCards_order_breaks: badB, evalHand_equals_evalCards: same }));
