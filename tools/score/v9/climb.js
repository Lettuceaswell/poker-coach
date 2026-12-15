#!/usr/bin/env node
// Climb gauge v9 (PHASE-B wave 3, ROADMAP B.4): simulated learners on the real rating code (js/rating.js) and the real spots
// (drills + held-out check-up pool, data/spot-ratings.json). Proposes stage pass marks that separate them. NOT FROZEN: freezing
// the marks needs Levi's go (then copy to BANDS.json + FROZEN.sha256 like v9-pool), and nothing may tune them afterwards.
//   node tools/score/v9/climb.js [--days 60] [--runs 20]
// Answer model (same as tools/rate-spots.js): a learner of skill S knows a spot's answer with p = 1/(1+10^(-(S-1800)/400)),
// else answers by a beginner habit (hand-strength rule .35, passive .35, call .15, smallest bet .15); right = not a mistake by
// br-view gradeOptions; cost = its lossBB. Each day: 13 first-sight drill answers (fresh spots drawn from the drill pool's
// difficulty mix) feed the rating; each 7th day: a 20-spot check-up from the held-out pool (BB lost per 100 decisions).
import fs from 'node:fs';
import { gradeOptions } from '../../../js/br-view.js';
import * as RT from '../../../js/rating.js';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : d; };
const DAYS = arg('--days', 60), RUNS = arg('--runs', 20);
const SR = JSON.parse(fs.readFileSync('data/spot-ratings.json', 'utf8')).sets;
const DR = JSON.parse(fs.readFileSync('data/postflop-club-drills.json', 'utf8')).spots.filter(s => SR.drills && SR.drills[s.id]);
// strata by which one-button policy is right: fold (passive only), call (station only), agg (bettor only), check (passive + station)
const fam = (sp) => { const k = sp.pick.split(':')[0]; return k === 'fold' ? 'fold' : k === 'call' ? 'call' : k === 'check' ? 'check' : 'agg'; };
const W = { fold: .3, call: .3, agg: .3, check: .1 }; // each button right on <= ~40% of rated decisions
const BAL = process.argv.includes('--balanced'); // rated sets served in thirds by answer family (no one button above ~1/3 + its overlap)
const byFam = (L) => { const m = { fold: [], call: [], agg: [], check: [] }; for (const s of L) m[fam(s)].push(s); return m; };
const draw = (L, M) => { if (!BAL) return L[Math.floor(rnd() * L.length)]; const ks = Object.keys(M).filter(k => M[k].length), tot = ks.reduce((x, k) => x + W[k], 0); let u = rnd() * tot, kk = ks[ks.length - 1]; for (const k of ks) { u -= W[k]; if (u < 0) { kk = k; break; } } const a = M[kk]; return a[Math.floor(rnd() * a.length)]; };
const CU = JSON.parse(fs.readFileSync('data/checkup-spots.json', 'utf8')).spots.filter(s => !s.close);
const DRF = byFam(DR), CUF = byFam(CU);
let seed = 1; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const pickOf = (sp) => sp.opts.find(o => o.key === sp.pick);
function habit(sp, which) {
  const ks = sp.opts.map(o => o.key), facing = ks.includes('fold'), agg = ks.filter(k => /^(bet|raise)/.test(k)).sort((a, b) => parseFloat(a.split(':')[1]) - parseFloat(b.split(':')[1]));
  const mid = agg[Math.floor((agg.length - 1) / 2)] || null, pass = facing ? 'fold' : 'check', call = facing ? 'call' : 'check', hc = sp.hclass;
  const rule = hc === 'monster' || hc === 'strong' ? (mid || call) : hc === 'medium' ? call : pass;
  const H = { rule, pass, call, bet: agg[0] || call };
  if (which) return H[which];
  const u = rnd(); return u < .35 ? rule : u < .7 ? pass : u < .85 ? call : H.bet;
}
function answer(sp, L, day, seen) {
  let key;
  if (L.button) key = habit(sp, L.button);
  else if (L.memo && seen && seen.has(sp.id)) key = sp.pick;
  else { const S = L.skill(day), know = 1 / (1 + 10 ** (-(S - 1800) / 400)); key = rnd() < know ? sp.pick : habit(sp); }
  const g = gradeOptions(pickOf(sp), sp.opts.find(o => o.key === key), sp.pot);
  return { ok: key === sp.pick || !g.mistake, loss: key === sp.pick ? 0 : g.lossBB || 0 };
}
const LEARNERS = {
  improver: { skill: d => 1150 + 750 * Math.min(1, d / 50) },
  stagnant: { skill: () => 1250 },
  'one-button passive': { button: 'pass' }, 'one-button call': { button: 'call' }, 'one-button bet': { button: 'bet' },
  memoriser: { memo: true, skill: () => 1150 },
  'habits only': { skill: () => 600 },
};
function run(L) {
  RT.reset(); globalThis.localStorage = { s: {}, getItem(k) { return this.s[k] ?? null; }, setItem(k, v) { this.s[k] = v; } };
  const seen = new Set(), weeks = [];
  for (let day = 0; day < DAYS; day++) {
    for (let i = 0; i < 13; i++) { // drills: L.memo re-meets seen spots (that is what memorising exploits); others get fresh spots
      const sp = draw(DR, DRF), first = !seen.has(sp.id) || !L.memo;
      const a = answer(sp, L, day, seen); seen.add(sp.id);
      if (!sp.close) RT.rateDecision({ track: 'table', id: sp.id, spot: SR.drills[sp.id], ok: a.ok, first, day, kind: 'drill' }); // the app: close spots never rate
    }
    if (day % 7 === 6) {
      let loss = 0, k = 0; const btnRight = { pass: 0, call: 0, bet: 0 }; for (let i = 0; i < 20; i++) { const sp = draw(CU, CUF), a = answer(sp, L, day, null); loss += a.loss; k += a.ok ? 1 : 0;
        for (const b of ['pass', 'call', 'bet']) btnRight[b] += answer(sp, { button: b }, day, null).ok ? 1 : 0;
        if (SR.checkup && SR.checkup[sp.id]) RT.rateDecision({ track: 'table', id: 'c' + sp.id, spot: SR.checkup[sp.id], ok: a.ok, day, kind: 'checkup' }); }
      // one-button scores on the same 20 spots (Stage 1: he must beat every button)
      weeks.push({ day, right: k, per100: 100 * loss / 20, rating: RT.get('table').r, rd: RT.get('table').rd, beatButtons: k > Math.max(...['pass', 'call', 'bet'].map(b => btnRight[b])) });
    }
  }
  return { rating: RT.get('table').r, rd: RT.get('table').rd, weeks };
}
// exams (frozen 2026-12-15 in js/exams.js): S1 a check-up beating every button; S2 rating >= S2_R and two check-ups in a row <= S2_COST;
// S3 rating >= S3_R with band (2 RD) <= 160 and two check-ups in a row <= S3_COST
const { EXAMS } = await import('../../../js/exams.js'); // FROZEN 2026-12-15; env overrides only for what-if runs
const S2_COST = +(process.env.S2 || EXAMS[1].per100), S2_R = +(process.env.S2R || EXAMS[1].r), S3_COST = +(process.env.S3C || EXAMS[2].per100), S3_R = +(process.env.S3R || EXAMS[2].r);
function stages(r) { const W = r.weeks, at = {};
  for (let i = 0; i < W.length; i++) { const w = W[i], p = W[i - 1];
    if (at[1] == null && w.beatButtons) at[1] = w.day;
    if (at[1] != null && at[2] == null && p && w.per100 <= S2_COST && p.per100 <= S2_COST && w.rating >= S2_R) at[2] = w.day;
    if (at[2] != null && at[3] == null && p && w.per100 <= S3_COST && p.per100 <= S3_COST && w.rating >= S3_R && 2 * w.rd <= 160) at[3] = w.day; }
  return at; }
const out = {};
for (const [name, L] of Object.entries(LEARNERS)) {
  const rs = []; for (let r = 0; r < RUNS; r++) { seed = 1000 + r * 7919; rs.push(run(L)); }
  const last2 = (r) => r.weeks.slice(-2), avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  out[name] = { rating: avg(rs.map(r => r.rating)), ratingLo: Math.min(...rs.map(r => r.rating)), ratingHi: Math.max(...rs.map(r => r.rating)),
    cost: avg(rs.map(r => avg(last2(r).map(w => w.per100)))), costHi: Math.max(...rs.map(r => avg(last2(r).map(w => w.per100)))), costLo: Math.min(...rs.map(r => avg(last2(r).map(w => w.per100)))),
    right: avg(rs.map(r => avg(last2(r).map(w => w.right)))), firstWeekCost: avg(rs.map(r => r.weeks[0].per100)),
    stage: [1, 2, 3].map(k => { const d = rs.map(r => stages(r)[k]).filter(x => x != null); return { pass: d.length / rs.length, day: d.length ? Math.round(avg(d)) : null }; }) };
}
console.log(`climb gauge v9 (PROPOSAL, not frozen)${BAL ? ' BALANCED serving' : ''}: ${DAYS} days x ${RUNS} runs; drills ${DR.length} rated, check-up pool ${CU.length} (non-close)`);
console.log(`exams: S1 beat every button on a check-up; S2 rating >= ${S2_R} and two check-ups <= ${S2_COST}; S3 rating >= ${S3_R}, band <= 160, two check-ups <= ${S3_COST}`);
console.log('learner'.padEnd(22), 'S1 / S2 / S3 passed (mean day)'.padEnd(40), 'rating (lo..hi)'.padEnd(22), 'check-up BB/100 last 2 wk (lo..hi)'.padEnd(36), 'right of 20', 'week-1 cost');
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(22), v.stage.map(x => `${Math.round(100 * x.pass)}%${x.day != null ? ' d' + x.day : ''}`).join(' / ').padEnd(40), `${v.rating.toFixed(0)} (${v.ratingLo.toFixed(0)}..${v.ratingHi.toFixed(0)})`.padEnd(22), `${v.cost.toFixed(1)} (${v.costLo.toFixed(1)}..${v.costHi.toFixed(1)})`.padEnd(36), v.right.toFixed(1).padEnd(11), v.firstWeekCost.toFixed(1));
fs.writeFileSync('tools/score/v9/proposal.json', JSON.stringify({ made: new Date().toISOString(), days: DAYS, runs: RUNS, learners: out }, null, 1));
