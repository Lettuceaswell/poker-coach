// dev look, stored flop drills: live settings (6 draws, app time budget, cold caches), today against the candidate. node dev.mjs <part> <parts> <spots>
import fs from 'fs'; import path from 'path'; import { variant, ALL, DEAL, ROOT } from './lib.mjs';
const [part, parts, N] = process.argv.slice(2).map(Number), S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/postflop-club-drills.json'))).spots.filter(s => s._spot.street === 'flop');
const pick = Array.from({ length: N }, (_, i) => S[Math.floor((i + .5) * S.length / N)]).filter((_, i) => i % parts === part), O = { pool: 'clubwpt', draws: 6, robust: false, sensitivity: false, flips: false };
for (const s of pick) { const sp = s._spot, ref = await variant('ref' + part, DEAL), R = {}; let n = 0; const T = {};
  for (let k = 0; k < 6; k++) { const r = ref.brAnswer(sp, { ...O, draws: 0, seed: 5e6 + k * 104729, samples: 900 }); for (const o of r.options) T[o.key] = (T[o.key] || 0) + o.bb / 6; }
  for (const [nm, e] of [['today', []], ['deal', DEAL]]) { const er = [], ms = []; let w = 0, cover = 0, c = 0; for (let k = 0; k < 4; k++) { const P = await variant(nm + part, e), t0 = Date.now(), r = P.brAnswer(sp, { ...O, seed: 11 + k * 7919 }); ms.push(Date.now() - t0); for (const o of r.options) if (o.key !== 'fold') { er.push((o.bb - T[o.key]) ** 2); c++; cover += T[o.key] >= o.lo && T[o.key] <= o.hi; w = o.n; } }
    R[nm] = { mse: er.reduce((a, b) => a + b, 0) / er.length, ms: ms.reduce((a, b) => a + b) / 4, worlds: w, cover: cover / c }; }
  console.log(JSON.stringify({ n: sp.live.length, pot: sp.pot / sp.bb, ...R })); }
