#!/usr/bin/env node
// Home plan section 8 (research/home-diagnosis-2026-12-17/PLAN.md): the road's rivals become the table types he plays.
// Each ClubWPT type (js/bots.js CLUB_PERSONAS) plays the rated spots with its own decide(), and its Table Rating comes from
// the real rating code (js/rating.js), served exactly like gauge v9's learners (tools/score/v9/climb.js): 13 first-sight drills
// a day, a 20-spot check-up every 7th day, close spots never rate. Measurement only: nothing in the app reads this yet.
//   node tools/rivals-rate.js [--days 60] [--runs 20]   -> tools/rivals-rate.json
import fs from 'node:fs';
import { gradeOptions } from '../js/br-view.js';
import * as RT from '../js/rating.js';
import { decide, CLUB_PERSONAS } from '../js/bots.js';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : d; };
const DAYS = arg('--days', 60), RUNS = arg('--runs', 20);
const SR = JSON.parse(fs.readFileSync('data/spot-ratings.json', 'utf8')).sets;
const DR = JSON.parse(fs.readFileSync('data/postflop-club-drills.json', 'utf8')).spots.filter(s => SR.drills && SR.drills[s.id] && s._spot);
const CU = JSON.parse(fs.readFileSync('data/checkup-spots.json', 'utf8')).spots.filter(s => !s.close && s._spot);
// --balanced: serve rated spots by answer family like climb.js --balanced (fold/call/agg .3 each, check .1), so no type wins by one habit
const BAL = process.argv.includes('--balanced');
const fam = (sp) => { const k = sp.pick.split(':')[0]; return k === 'fold' ? 'fold' : k === 'call' ? 'call' : k === 'check' ? 'check' : 'agg'; };
const W = { fold: .3, call: .3, agg: .3, check: .1 };
const byFam = (L) => { const m = { fold: [], call: [], agg: [], check: [] }; for (const s of L) m[fam(s)].push(s); return m; };
const DRF = byFam(DR), CUF = byFam(CU);
const draw = (L, M) => { if (!BAL) return L[Math.floor(rnd() * L.length)]; const ks = Object.keys(M).filter(k => M[k].length), tot = ks.reduce((x, k) => x + W[k], 0); let u = rnd() * tot, kk = ks[ks.length - 1]; for (const k of ks) { u -= W[k]; if (u < 0) { kk = k; break; } } const a = M[kk]; return a[Math.floor(rnd() * a.length)]; };
let seed = 1; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

// a minimal game the bot can read: its seat, the live seats, the price, the pot (chips), legal actions
function gameOf(sp, persona) {
  const g = sp._spot, n = g.nSeats || 8, live = new Set(g.live);
  const players = Array.from({ length: n }, (_, i) => ({ seat: i, folded: !live.has(i), out: false, persona, pool: 'clubwpt', bet: 0, cards: i === g.heroSeat ? g.hero : null }));
  const stackBB = (g.stacks && g.stacks[g.heroSeat]) || 100;
  return { players, street: g.street, board: g.board, bb: g.bb, sb: g.sb, totalPot: g.pot, currentBet: g.currentBet || 0, raiseCount: g.raiseCount || 0,
    rake: g.rake || { pct: 0.05, capBB: 6 }, button: g.button || 0, inHand: (p) => !p.folded && !p.out,
    legal: () => ({ toCall: g.toCall || 0, canCheck: !(g.toCall > 0), canRaise: true, maxTo: (g.currentBet || 0) + stackBB * g.bb }) };
}
// the bot's action -> the spot's option key (a raise lands on the nearest offered size, in BB)
function keyOf(sp, act) {
  const ks = sp.opts.map(o => o.key), has = (k) => ks.includes(k);
  if (act.type === 'fold') return has('fold') ? 'fold' : 'check';
  if (act.type === 'check') return has('check') ? 'check' : 'call';
  if (act.type === 'call') return has('call') ? 'call' : 'check';
  const to = act.to / sp._spot.bb, agg = ks.filter(k => /^(bet|raise):/.test(k));
  if (!agg.length) return has('call') ? 'call' : 'check';
  return agg.reduce((a, k) => (Math.abs(+k.split(':')[1] - to) < Math.abs(+a.split(':')[1] - to) ? k : a));
}
function answer(sp, persona) {
  const key = keyOf(sp, decide(gameOf(sp, persona), sp._spot.heroSeat, rnd));
  const pick = sp.opts.find(o => o.key === sp.pick), mine = sp.opts.find(o => o.key === key);
  const g = gradeOptions(pick, mine, sp.pot);
  return { ok: key === sp.pick || !g.mistake, loss: key === sp.pick ? 0 : g.lossBB || 0, key };
}
function run(persona) {
  RT.reset(); globalThis.localStorage = { s: {}, getItem(k) { return this.s[k] ?? null; }, setItem(k, v) { this.s[k] = v; } };
  let right = 0, n = 0, loss = 0, cuN = 0; const acts = {};
  for (let day = 0; day < DAYS; day++) {
    for (let i = 0; i < 13; i++) {
      const sp = draw(DR, DRF), a = answer(sp, persona);
      acts[a.key.split(':')[0]] = (acts[a.key.split(':')[0]] || 0) + 1; right += a.ok ? 1 : 0; n++;
      if (!sp.close) RT.rateDecision({ track: 'table', id: sp.id, spot: SR.drills[sp.id], ok: a.ok, first: true, day, kind: 'drill' });
    }
    if (day % 7 === 6) for (let i = 0; i < 20; i++) {
      const sp = draw(CU, CUF), a = answer(sp, persona); loss += a.loss; cuN++;
      if (SR.checkup && SR.checkup[sp.id]) RT.rateDecision({ track: 'table', id: 'c' + sp.id, spot: SR.checkup[sp.id], ok: a.ok, day, kind: 'checkup' });
    }
  }
  return { rating: RT.get('table').r, right: right / n, per100: 100 * loss / Math.max(1, cuN), acts };
}
const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const out = {};
for (const persona of Object.keys(CLUB_PERSONAS)) {
  const rs = []; for (let r = 0; r < RUNS; r++) { seed = 1000 + r * 7919; rs.push(run(persona)); }
  const rt = rs.map(r => r.rating).sort((a, b) => a - b), acts = {};
  for (const r of rs) for (const [k, v] of Object.entries(r.acts)) acts[k] = (acts[k] || 0) + v;
  const tot = Object.values(acts).reduce((x, y) => x + y, 0);
  out[persona] = { rating: avg(rt), lo: rt[0], hi: rt[rt.length - 1], right: avg(rs.map(r => r.right)), per100: avg(rs.map(r => r.per100)),
    acts: Object.fromEntries(Object.entries(acts).map(([k, v]) => [k, +(v / tot).toFixed(3)])) };
  console.log(persona.padEnd(9), `${out[persona].rating.toFixed(0)} (${rt[0].toFixed(0)}..${rt[rt.length - 1].toFixed(0)})`.padEnd(20),
    `right ${(100 * out[persona].right).toFixed(0)}%`.padEnd(11), `check-up ${out[persona].per100.toFixed(0)} BB/100`.padEnd(22), JSON.stringify(out[persona].acts));
}
fs.writeFileSync(BAL ? 'tools/rivals-rate-balanced.json' : 'tools/rivals-rate.json', JSON.stringify({ made: new Date().toISOString(), days: DAYS, runs: RUNS, balanced: BAL, drills: DR.length, checkup: CU.length, types: out }, null, 1));
