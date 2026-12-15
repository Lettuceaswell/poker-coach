#!/usr/bin/env node
// Seed spot ratings (SPEC #4, PHASE-B W1-RATE): node tools/rate-spots.js [--learners 4000] -> data/spot-ratings.json
// No real population exists yet (one player), so difficulty comes from a simulated one. A learner of true rating R knows a spot's
// answer with p = 1/(1+10^(-(R-1800)/400)) (an average 1500 player knows ~15% of subtle answers outright); otherwise he answers by a beginner habit: the hand-strength rule (bet/raise strong,
// call medium, fold/check air) 35%, always the passive button 35% (v9 gauge 2026-12-14: at 20% a Check/Fold-only player out-rated a stuck learner), always call/check 15%, always the smallest bet/raise 15%.
// Right = not a mistake by the app's one grade rule (br-view gradeOptions). Each spot's rating D is the MLE of the Elo curve
// P(right | R) = 1/(1+10^((D-R)/400)) over the simulated answers (grid 800..2600, step 5), rd from the Fisher information
// (floored 40). ASSUMPTION, labelled: real misses will replace this once players exist. Deterministic (seeded).
import fs from 'node:fs';
import { gradeOptions } from '../js/br-view.js';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const NL = +arg('--learners', 4000), files = [['drills', 'data/postflop-club-drills.json'], ['checkup', 'data/checkup-spots.json']];
let seed = 12345; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
const R = Array.from({ length: NL }, () => 1500 + 350 * gauss());
const kind = (k) => String(k).split(':')[0];
function habitKeys(sp) {
  const ks = sp.opts.map(o => o.key), facing = ks.includes('fold'), agg = ks.filter(k => /^(bet|raise)/.test(k)).sort((a, b) => parseFloat(a.split(':')[1]) - parseFloat(b.split(':')[1]));
  const mid = agg[Math.floor((agg.length - 1) / 2)] || null, small = agg[0] || null, pass = facing ? 'fold' : 'check', call = facing ? 'call' : 'check';
  const hc = sp.hclass, rule = hc === 'monster' || hc === 'strong' ? (mid || call) : hc === 'medium' ? call : pass;
  return [[rule, .35], [pass, .35], [call, .15], [small || call, .15]].filter(([k]) => ks.includes(k));
}
const rightOf = (sp, key) => { const pk = sp.opts.find(o => o.key === sp.pick), ch = sp.opts.find(o => o.key === key); return key === sp.pick || !gradeOptions(pk, ch, sp.pot).mistake; };
const memo = new Map(); // D depends on the spot only through pHabit
function rateSpot(sp) {
  const habits = habitKeys(sp), wsum = habits.reduce((a, [, w]) => a + w, 0);
  const pHabit = habits.reduce((a, [k, w]) => a + (rightOf(sp, k) ? w : 0), 0) / (wsum || 1);
  const mk = pHabit.toFixed(3); if (memo.has(mk)) return memo.get(mk);
  const n = [], k = []; // simulated answers grouped by learner (exact expectation per learner, no sampling noise)
  let best = null, bestLL = -Infinity;
  const pr = R.map(r => { const know = 1 / (1 + 10 ** (-(r - 1800) / 400)); return know + (1 - know) * pHabit; });
  for (let D = 800; D <= 2600; D += 5) {
    let ll = 0; for (let i = 0; i < NL; i++) { const e = 1 / (1 + 10 ** ((D - R[i]) / 400)), p = Math.min(1 - 1e-9, Math.max(1e-9, e)); ll += pr[i] * Math.log(p) + (1 - pr[i]) * Math.log(1 - p); }
    if (ll > bestLL) { bestLL = ll; best = D; }
  }
  let info = 0; const c = Math.log(10) / 400; for (let i = 0; i < NL; i++) { const e = 1 / (1 + 10 ** ((best - R[i]) / 400)); info += c * c * e * (1 - e); }
  const res = { r: best, rd: Math.max(40, Math.round(1 / Math.sqrt(info / NL * 25))), habit: +pHabit.toFixed(2) }; // rd as if from 25 real answers
  memo.set(mk, res); return res;
}
const out = { v: 1, made: new Date().toISOString().slice(0, 10), method: 'simulated learners (tools/rate-spots.js header); ASSUMPTION until real misses exist', learners: NL, sets: {} };
for (const [name, f] of files) {
  if (!fs.existsSync(f)) { console.log(`skip ${name}: ${f} missing`); continue; }
  const D = JSON.parse(fs.readFileSync(f, 'utf8')); out.sets[name] = {};
  for (const sp of D.spots) out.sets[name][sp.id] = rateSpot(sp);
  const rs = Object.values(out.sets[name]).map(x => x.r).sort((a, b) => a - b), q = (p) => rs[Math.floor(p * (rs.length - 1))];
  console.log(`${name}: ${rs.length} spots, rating p10 ${q(.1)} p50 ${q(.5)} p90 ${q(.9)}, min ${rs[0]} max ${rs[rs.length - 1]}`);
}
fs.writeFileSync('data/spot-ratings.json', JSON.stringify(out));
