// The copy with nothing switched on = the app's engine; lineE against a brute-force count.
import * as A from '../../../../js/postflop/poolbr.js'; import * as G from './engine.gen.mjs';
import { ITEMS, buildSpot } from '../../../../tools/build-club-post-items.js'; import { evalHand } from '../../../../js/cards.js';
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m); };
const o = { seed: 7, robust: false, sensitivity: false, samples: 128 }; let same = 0, n = 0;
for (let i = 0; i < ITEMS.length; i += 5) { const s = buildSpot(ITEMS[i]); n++; same += JSON.stringify(A.brAnswer(s, o).options) === JSON.stringify(G.brAnswer(s, o).options); }
ok(same === n, `switched off, the copy answers like the app: ${same} of ${n}`);
const bd = [50, 33, 21, 7, 12], flat = G.lineE(bd, [{ who: 1, len: 5, v: { canCheck: true, toCall: 0, pot: 100, rc: 0, canRaise: true, opps: 1, street: 'river' } }]);
{ // brute: same weights, recomputed pair by pair through the public model
  const { CLUB_WEIGHTS } = await import('../../../../js/bots.js'), pp = G.paramsFor('clubwpt'), on = new Set(bd), hs = [];
  for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) if (!on.has(a) && !on.has(b)) { const E = G.equityVsRandom(bd, 1, a, b); let w = 0; for (const k of G.ARCH) w += CLUB_WEIGHTS[k] * G.modelDist(pp[k], E, { canCheck: true, toCall: 0, pot: 100, cb: 0, rc: 0, canRaise: true, maxTo: 1e9, sb: 1, opps: 1, street: 'river' }).filter(x => x.type === 'raise').reduce((p, x) => p + x.p, 0); hs.push({ a, b, w, v: evalHand([a, b, ...bd]) }); }
  let worst = 0; for (let q = 0; q < hs.length; q += 97) { const h = hs[q]; let num = 0, den = 0; for (const z of hs) if (z.a !== h.a && z.a !== h.b && z.b !== h.a && z.b !== h.b) { den += z.w; num += z.w * (h.v > z.v ? 1 : h.v === z.v ? 0.5 : 0); } worst = Math.max(worst, Math.abs(num / den - flat[h.a * 52 + h.b])); }
  ok(worst < 0.01, `win chance against a river bettor, table against brute force: worst gap ${worst.toFixed(4)}`); }
process.exit(bad ? 1 : 0);
