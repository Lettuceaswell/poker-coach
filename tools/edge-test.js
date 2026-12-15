// edge-test: Today draws new spots at his edge (expected 70-85% right) when he has a rating; quotas unchanged.
import fs from 'fs';
const PD = await import('../js/club-post-drills.js'), RT = await import('../js/rating.js');
const D = JSON.parse(fs.readFileSync('data/postflop-club-drills.json')), SR = JSON.parse(fs.readFileSync('data/spot-ratings.json'));
PD.setSpotRatings(SR.sets || SR);
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const rngOf = (seed) => { let s = seed >>> 0 || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
function stats(edge) { let inB = 0, n = 0, sum = 0, top = 0, tot = 0;
  for (let k = 0; k < 40; k++) { const pl = PD.planDay(D.spots, { topLeak: 'club-post-thin-value', n: 12, rng: rngOf(77 + k), day: 30000 + k, edge, strata: false });
    for (const x of pl.slots.filter(x => x.kind === 'post')) { tot++; top += x.spot.leak === 'club-post-thin-value' ? 1 : 0; const e = PD.edgeOf({ r: 1400, rd: 60 }, x.spot); if (e == null) continue; n++; sum += PD.spotRating(x.spot).r; inB += e >= PD.EDGE_LO && e <= PD.EDGE_HI ? 1 : 0; } }
  return { inB: inB / n, mean: sum / n, top: top / tot }; }
const off = stats(null), on = stats({ r: 1400, rd: 60 }), hi = stats({ r: 1800, rd: 60 });
ok(on.inB >= off.inB + 0.15, `rated 1400: ${Math.round(100 * on.inB)}% of rated new spots in his 70-85% band (no edge ${Math.round(100 * off.inB)}%)`);
ok(hi.mean > on.mean + 50, `a stronger player gets harder spots (mean spot rating ${Math.round(on.mean)} at 1400, ${Math.round(hi.mean)} at 1800)`);
ok(on.top >= 0.5 && hi.top >= 0.5, `top-leak share kept (${Math.round(100 * on.top)}%, ${Math.round(100 * hi.top)}%)`);
console.log(bad ? `edge-test FAILED ${bad}` : 'edge-test OK'); process.exit(bad ? 1 : 0);
