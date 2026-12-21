// v18-reasons: writes the frozen inputs ONCE, at freeze time (2026-12-20, main 97a599ae). Never re-run after the freeze: the
// files it writes are in FROZEN.sha256.
//   node tools/score/v18-reasons/freeze-inputs.mjs
// 1. spot-truth.json: per spot, facts about the SPOT itself (not about any reason): the hand's class and draws (js/handclass.js
//    classify() as of the freeze, so a later change to the classifier can't move the gauge), the bet faced (seat, position, true size
//    against the pot before it, callers after it), effective stack to pot, board texture flags, the pick's action family.
// 2. samples.json: the frozen samples, drawn with a fixed seed and stratified by street x players (heads-up / 3+) x pick family
//    (fold / check-call / bet-raise): ag (40, the Playwright anti-gaming capture), e (30, reviewer family E),
//    fLearn + fHeld (20 + 20, reviewer family F; each drawn stratified, learn first). The four are disjoint.
// 3. picks-baseline.json: id -> pick on the frozen data (family G).
import path from 'path';
import { HERE, ROOT, loadData, fam, rng, writeJSON, gitSha } from './lib.mjs';
import { spotTruth } from './truth.mjs';

const { classify } = await import(path.join(ROOT, 'js/handclass.js'));
const data = loadData();
const truth = {};
for (const s of data.spots) truth[s.id] = spotTruth(s, classify);
writeJSON(path.join(HERE, 'spot-truth.json'), { frozenAt: '2026-12-20', sha: gitSha(), model: data.model, n: data.spots.length, spots: truth });

// stratified draw
const SEED = 20261220;
const R = rng(SEED);
const stratum = (s) => `${s.street}|${s.nPlayers >= 3 ? 'mw' : 'hu'}|${fam(s.pick)}`;
const { isFlat } = await import(path.join(ROOT, 'js/club-post-drills.js')); // Drills never serves a flat spot: samples are served spots
const pool = data.spots.map(s => ({ id: s.id, k: stratum(s), r: R(), flat: isFlat(s) })).filter(x => !x.flat).sort((a, b) => a.r - b.r);
const used = new Set();
function draw(n) { // largest-remainder allocation over strata, by share of the remaining pool, then the first ids in the shuffled order
  const left = pool.filter(x => !used.has(x.id)), by = {};
  for (const x of left) (by[x.k] || (by[x.k] = [])).push(x);
  const keys = Object.keys(by).sort(), q = keys.map(k => ({ k, e: n * by[k].length / left.length }));
  q.forEach(o => { o.n = Math.floor(o.e); }); let rest = n - q.reduce((a, o) => a + o.n, 0);
  q.slice().sort((a, b) => (b.e - b.n) - (a.e - a.n) || (a.k < b.k ? -1 : 1)).forEach(o => { if (rest > 0) { o.n++; rest--; } });
  const out = [];
  for (const o of q) for (const x of by[o.k].slice(0, o.n)) { out.push(x); used.add(x.id); }
  return out;
}
const ag = draw(40).map(x => x.id), e = draw(30).map(x => x.id);
const fl = draw(20).map(x => x.id), fh = draw(20).map(x => x.id); // learn first, then held-out from what is left: both stratified
const counts = (ids) => { const c = {}; for (const id of ids) { const s = data.spots.find(x => x.id === id); const k = stratum(s); c[k] = (c[k] || 0) + 1; } return c; };
writeJSON(path.join(HERE, 'samples.json'), { seed: SEED, strata: 'street|hu-mw|pick family', ag, e, fLearn: fl, fHeld: fh, mix: { ag: counts(ag), e: counts(e), fLearn: counts(fl), fHeld: counts(fh) } });
writeJSON(path.join(HERE, 'picks-baseline.json'), Object.fromEntries(data.spots.map(s => [s.id, s.pick])));
console.log(`spot-truth ${data.spots.length}, samples ag ${ag.length} e ${e.length} fLearn ${fl.length} fHeld ${fh.length}`);
