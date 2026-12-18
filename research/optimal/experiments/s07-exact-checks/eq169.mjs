// S07 part 2: data/eq169.bin (3,000 samples per class pair) against exact enumeration of every board,
// combo pairs grouped by suit isomorphism. Class index: x=floor(c/13), y=c%13; x==y pair, x>y suited, x<y offsuit.
import fs from 'fs';
import { evalCards } from '../../../../js/postflop/eval7.js';
const EQ = new Float32Array(new Uint8Array(fs.readFileSync('../../../../data/eq169.bin')).buffer);
const R = '23456789TJQKA';
const name = c => { const x = Math.floor(c / 13), y = c % 13; return x === y ? R[x] + R[x] : x > y ? R[x] + R[y] + 's' : R[y] + R[x] + 'o'; };
function combos(c) { const x = Math.floor(c / 13), y = c % 13, out = [];
  if (x === y) { for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) out.push([x * 4 + a, x * 4 + b]); }
  else if (x > y) { for (let s = 0; s < 4; s++) out.push([x * 4 + s, y * 4 + s]); }
  else { for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a !== b) out.push([y * 4 + a, x * 4 + b]); }
  return out; }
const PERMS = []; (function p(a, k) { if (k === 4) return PERMS.push(a.slice()); for (let i = k; i < 4; i++) { [a[k], a[i]] = [a[i], a[k]]; p(a, k + 1); [a[k], a[i]] = [a[i], a[k]]; } })([0, 1, 2, 3], 0);
const canon = (h1, h2) => { let best = null; for (const P of PERMS) { const m = c => (c & ~3) | P[c & 3]; const k = [...[m(h1[0]), m(h1[1])].sort((a, b) => a - b), ...[m(h2[0]), m(h2[1])].sort((a, b) => a - b)].join(); if (best === null || k < best) best = k; } return best; };
const buf = new Int32Array(7);
function exact(h1, h2) { const dead = new Set([...h1, ...h2]), deck = []; for (let c = 0; c < 52; c++) if (!dead.has(c)) deck.push(c);
  let w = 0, n = 0; const D = deck.length;
  for (let a = 0; a < D; a++) for (let b = a + 1; b < D; b++) for (let c = b + 1; c < D; c++) for (let d = c + 1; d < D; d++) for (let e = d + 1; e < D; e++) {
    buf[2] = deck[a]; buf[3] = deck[b]; buf[4] = deck[c]; buf[5] = deck[d]; buf[6] = deck[e];
    buf[0] = h1[0]; buf[1] = h1[1]; const s1 = evalCards(buf, 7); buf[0] = h2[0]; buf[1] = h2[1]; const s2 = evalCards(buf, 7);
    w += s1 > s2 ? 1 : s1 === s2 ? 0.5 : 0; n++; }
  return w / n; }
function classEq(i, j) { const groups = new Map();
  for (const h1 of combos(i)) for (const h2 of combos(j)) { if (h1.some(c => h2.includes(c))) continue; const k = canon(h1, h2); const g = groups.get(k); if (g) g.n++; else groups.set(k, { h1, h2, n: 1 }); }
  let s = 0, t = 0; for (const g of groups.values()) { s += g.n * exact(g.h1, g.h2); t += g.n; } return { e: s / t, reps: groups.size }; }
// 50 pairs: 15 named, 35 random (fixed seed), i != j
const idx = n => { for (let c = 0; c < 169; c++) if (name(c) === n) return c; throw n; };
const named = [['AA','KK'],['AKo','QQ'],['AKs','QQ'],['72o','AA'],['JTs','AKo'],['22','AKo'],['A5s','KK'],['KQo','AJo'],['98s','77'],['AQo','AJo'],['T9s','AA'],['55','KQs'],['AKo','AKs'],['K2o','Q3o'],['A2o','KK']].map(([a, b]) => [idx(a), idx(b)]);
let s = 777; const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
const pairs = named.slice(); while (pairs.length < 50) { const i = Math.floor(rnd() * 169), j = Math.floor(rnd() * 169); if (i !== j) pairs.push([i, j]); }
const part = +(process.argv[2] ?? 0), of = +(process.argv[3] ?? 1);
for (let k = part; k < pairs.length; k += of) { const [i, j] = pairs[k]; const t0 = Date.now(); const { e, reps } = classEq(i, j);
  console.log(JSON.stringify({ a: name(i), b: name(j), exact: e, table: EQ[i * 169 + j], err: EQ[i * 169 + j] - e, reps, s: (Date.now() - t0) / 1000 })); }
