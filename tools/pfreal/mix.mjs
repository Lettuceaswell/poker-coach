// Reach-weighted average of two strategies on the same 8-seat tree (fictitious-play step).  node tools/pfreal/mix.mjs A.bin B.bin weightB out.bin
import fs from 'fs'; import { loadBin } from '../calib/lib.js';
const [fa, fb, w, out] = process.argv.slice(2), A = loadBin(8, fa), B = loadBin(8, fb), wB = +w, o = Buffer.from(A.bytes);
const walk = (id, ra, rb) => { const nd = A.nodes[id]; if (nd.term) return; const k = nd.acts.length, p = nd.p, na = nd.acts.map(() => new Float32Array(169)), nb = nd.acts.map(() => new Float32Array(169)); let live = 0;
  for (let c = 0; c < 169; c++) { const a = A.avg(id, c), b = B.avg(id, c), x = (1 - wB) * ra[p][c] + 1e-6, y = wB * rb[p][c] + 1e-6; for (let i = 0; i < k; i++) { o[A.OFF[id] + c * k + i] = Math.round(255 * (x * a[i] + y * b[i]) / (x + y)); na[i][c] = ra[p][c] * a[i]; nb[i][c] = rb[p][c] * b[i]; } live += ra[p][c] + rb[p][c]; }
  if (live < .02) return; nd.acts.forEach((a, i) => { const R = ra.slice(), S = rb.slice(); R[p] = na[i]; S[p] = nb[i]; walk(a.next, R, S); }); };
const one = () => Array.from({ length: 8 }, () => new Float32Array(169).fill(1)); walk(0, one(), one()); fs.writeFileSync(out, o);
