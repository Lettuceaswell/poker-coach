#!/usr/bin/env node
// Exam gauge v22 (ROADMAP B.4, 2026-12-25; replaces v9/climb.js for the marks). v9 drew its own check-ups, let "depends on the table"
// spots move the rating and re-rated spots he had seen; this one runs the app's own code end to end:
//   rated answers: 13 a day in the answer strata (js/strata.js), first sight only, rateSkip (close, table-dependent) as in the app;
//   check-up: pickCheckup (js/rating-ui.js) every 7th day from data/checkup-spots.json, stamped by stampWeek, judged by passed (js/exams.js).
// Learners: as v9 (a learner of skill S knows a spot with p = 1/(1+10^((1800-S)/400)), else answers by a beginner habit), plus steady
// players at fixed skills, so a mark can be read as "who passes this". One-button players press one button all day.
//   node tools/score/v22-exams/climb.js [--days 84] [--runs 40] [--marks r2,c2,r3,band3,c3] [--grid] [--json out]
import fs from 'node:fs';
globalThis.localStorage = { s: {}, getItem(k) { return this.s[k] ?? null; }, setItem(k, v) { this.s[k] = String(v); }, removeItem(k) { delete this.s[k]; }, key(i) { return Object.keys(this.s)[i] ?? null; }, get length() { return Object.keys(this.s).length; } };
const { gradeOptions } = await import('../../../js/br-view.js'), RT = await import('../../../js/rating.js'), RU = await import('../../../js/rating-ui.js');
const { stampWeek, passed, EXAMS } = await import('../../../js/exams.js'), { STRATA, stratumOf } = await import('../../../js/strata.js'), { rateSkip } = await import('../../../js/club-post-drills.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const DAYS = +arg('--days', 84), RUNS = +arg('--runs', 40);
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), SR = read('data/spot-ratings.json').sets;
const DR = read('data/postflop-club-drills.json').spots.filter(s => SR.drills[s.id] && !s.close && !s.tableDep), CU = read('data/checkup-spots.json').spots;
let seed = 1; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function habit(sp, which) {
  const ks = sp.opts.map(o => o.key), facing = ks.includes('fold'), agg = ks.filter(k => /^(bet|raise)/.test(k)).sort((a, b) => parseFloat(a.split(':')[1]) - parseFloat(b.split(':')[1]));
  const mid = agg[Math.floor((agg.length - 1) / 2)] || null, pass = facing ? 'fold' : 'check', call = facing ? 'call' : 'check', hc = sp.hclass;
  const H = { rule: hc === 'monster' || hc === 'strong' ? (mid || call) : hc === 'medium' ? call : pass, pass, call, bet: agg[0] || call };
  if (which) return H[which];
  const u = rnd(); return u < .35 ? H.rule : u < .7 ? pass : u < .85 ? call : H.bet;
}
const gc = new Map();
function grade(sp, key) {
  const k = sp.id + '|' + key + '|' + (sp.line || '').length; if (gc.has(k)) return gc.get(k);
  const g = gradeOptions(sp.opts.find(o => o.key === sp.pick), sp.opts.find(o => o.key === key), sp.pot, { street: sp.street, facts: sp.facts || null });
  const r = { ok: key === sp.pick || !g.mistake, close: key !== sp.pick && g.tier === 'close', lossBB: key === sp.pick ? 0 : g.lossBB || 0 }; gc.set(k, r); return r;
}
// a careful player's miss: the wrong options, the cheaper the likelier (weight e^(-cost / a quarter of the pot)); ASSUMPTION, real misses cost far less than a habit's
const careful = (sp) => { const w = sp.opts.map(o => Math.exp(-grade(sp, o.key).lossBB / (0.25 * sp.pot))), t = w.reduce((a, b) => a + b, 0); let u = rnd() * t; for (let i = 0; i < w.length; i++) { u -= w[i]; if (u < 0) return sp.opts[i].key; } return sp.pick; };
const answer = (sp, L, day) => grade(sp, L.button ? habit(sp, L.button) : L.careful ? (rnd() < 1 / (1 + 10 ** ((1800 - L.skill(day)) / 400)) ? sp.pick : careful(sp)) : rnd() < 1 / (1 + 10 ** ((1800 - L.skill(day)) / 400)) ? sp.pick : habit(sp));
const at = (s) => ({ skill: () => s });
const LEARNERS = { improver: { skill: d => 1150 + 750 * Math.min(1, d / 50) }, stagnant: at(1250), 'habits only': at(600),
  'one-button passive': { button: 'pass' }, 'one-button call': { button: 'call' }, 'one-button bet': { button: 'bet' },
  'steady 1400': at(1400), 'steady 1600': at(1600), 'steady 1800': at(1800), 'steady 2000': at(2000), 'steady 2200': at(2200),
  'careful 1000': { careful: true, ...at(1000) }, 'careful 1400': { careful: true, ...at(1400) }, 'careful 1700': { careful: true, ...at(1700) }, 'careful 2000': { careful: true, ...at(2000) },
  'careful improver': { careful: true, skill: d => 1150 + 750 * Math.min(1, d / 50) } };
const week = (i) => `2030-W${String(i + 1).padStart(2, '0')}`;
function run(L) {
  localStorage.s = {}; RT.reset();
  const left = {}; for (const s of DR) (left[stratumOf(s)] ||= []).push(s);
  const store = { weeks: {} }, ks = Object.keys(STRATA);
  for (let day = 0; day < DAYS; day++) {
    for (let i = 0; i < 13; i++) {
      let u = rnd(), st = ks[ks.length - 1]; for (const k of ks) { u -= STRATA[k]; if (u < 0) { st = k; break; } }
      const a = left[st]; if (!a.length) continue; const sp = a.splice(Math.floor(rnd() * a.length), 1)[0], x = answer(sp, L, day);
      if (!rateSkip(sp, x)) RT.rateDecision({ track: 'table', id: sp.id, spot: SR.drills[sp.id], ok: x.ok, first: true, day, kind: 'today' });
    }
    if (day % 7 === 6) {
      const wk = week((day - 6) / 7), seen = new Set(Object.values(store.weeks).flatMap(w => w.ids));
      const list = RU.pickCheckup(CU, wk + 'r' + (seed >>> 0), store), w = { ids: list.map(s => s.id), answers: [] };
      for (const sp of list) { const x = answer(sp, L, day); w.answers.push({ id: sp.id, ok: x.ok, lossBB: x.lossBB }); if (!x.close) RT.rateDecision({ track: 'table', id: 'ck' + sp.id, spot: SR.checkup[sp.id], ok: x.ok, kind: 'checkup', first: !seen.has(sp.id), day }); }
      w.stamp = stampWeek(w, CU, RT.get('table')); store.weeks[wk] = w;
    }
  }
  return store.weeks;
}
const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1), q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
const sims = {}; let li = 0;
const KIM_RUNS = Math.max(RUNS, 120); // the improver's weeks are shown to him as Kim's ghosts, so they get more runs
for (const [name, L] of Object.entries(LEARNERS)) { li++; sims[name] = Array.from({ length: name === 'improver' ? KIM_RUNS : RUNS }, (_, r) => { seed = 1000 + r * 7919 + li * 104729; return run(L); }); }
// Kim's ghosts on the road (js/road.js GHOSTS): the improver's mean rating at the end of each week
const kimWeeks = Object.values(sims.improver[0]).map((_, i) => Math.round(sims.improver.reduce((a, w) => a + Object.values(w)[i].stamp.r, 0) / KIM_RUNS));
const setMarks = (m) => { [EXAMS[1].r, EXAMS[1].per100, EXAMS[2].r, EXAMS[2].band, EXAMS[2].per100] = m; };
const shipped = [EXAMS[1].r, EXAMS[1].per100, EXAMS[2].r, EXAMS[2].band, EXAMS[2].per100], marks = arg('--marks', null) ? arg('--marks').split(',').map(Number) : shipped;
const table = (m) => { setMarks(m); return Object.fromEntries(Object.entries(sims).map(([n, rs]) => { const ps = rs.map(w => passed(w)), d = (k) => ps.filter(p => p[k] != null).map(p => +p[k].slice(-2)); return [n, [1, 2, 3].map(k => ({ pass: d(k).length / rs.length, week: d(k).length ? Math.round(avg(d(k))) : null }))]; })); };
const T = table(marks), out = { kimWeeks, made: new Date().toISOString().slice(0, 10), days: DAYS, runs: RUNS, marks, learners: {} };
console.log(`exam gauge v22: ${DAYS} days x ${RUNS} runs, ${DR.length} rated drill spots, marks ${marks.join(' / ')}`);
console.log('learner'.padEnd(20), 'S1 / S2 / S3 passed (mean week)'.padEnd(36), 'rating p10 p50 p90'.padEnd(20), 'BB per decision p10 p50 p90'.padEnd(28), 'right of 20');
for (const [n, rs] of Object.entries(sims)) {
  const S = rs.flatMap(w => Object.values(w).slice(-4).map(x => x.stamp)), r = S.map(s => s.r), c = S.map(s => s.per100 / 100), k = S.map(s => s.k);
  out.learners[n] = { pass: T[n], rating: [q(r, .1), q(r, .5), q(r, .9)], bb: [q(c, .1), q(c, .5), q(c, .9)], right: [q(k, .1), q(k, .5), q(k, .9)] };
  const o = out.learners[n]; console.log(n.padEnd(20), T[n].map(x => `${Math.round(100 * x.pass)}%${x.week ? ' w' + x.week : ''}`).join(' / ').padEnd(36), o.rating.join(' ').padEnd(20), o.bb.map(x => x.toFixed(1)).join(' ').padEnd(28), o.right.join(' '));
}
console.log('improver by week:', kimWeeks.join(' '));
if (process.argv.includes('--grid')) {
  const show = ['stagnant', 'one-button passive', 'steady 1800', 'steady 2000', 'steady 2200', 'improver', 'careful 1000', 'careful 1400', 'careful 1700', 'careful 2000', 'careful improver'];
  console.log('\nmarks'.padEnd(29) + show.map(s => s.replace('one-button ', 'btn ').replace('steady ', 's').replace('careful ', 'c ').padEnd(13)).join('') + ' (S2 / S3 %)');
  for (const m of arg('--gridmarks', '1450,650,1575,160,500;1450,400,1600,160,250;1475,350,1600,160,200;1500,350,1625,160,200;1500,300,1650,160,150').split(';').map(s => s.split(',').map(Number))) { const t = table(m); console.log(m.join('/').padEnd(28) + show.map(n => `${Math.round(100 * t[n][1].pass)} / ${Math.round(100 * t[n][2].pass)}`.padEnd(13)).join('')); }
}
if (arg('--json', null)) fs.writeFileSync(arg('--json'), JSON.stringify(out, null, 1));
