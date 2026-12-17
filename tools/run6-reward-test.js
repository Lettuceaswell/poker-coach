// VAL-PT-007: reward paths cannot fire on sampling luck. Seeded simulation of 8 days, 200 runs per learner.
// Stagnant: error 0.7 on leak spots, 2x volume (24 drills + 24 live decisions per leak-type per day).
// Improving: error 0.7 -> 0.1 over the 8 days at 12 per day. Drives the real code: history.recordDrill/typeSplit,
// reward.rewardFor/rewardHTML, noise.bestGain (what progress.js earned() calls), progress.js personal-best markup.
// usage: node tools/run6-reward-test.js [--runs 200]
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
globalThis.addEventListener = () => {};
const H = await import('../js/history.js');
const R = await import('../js/reward.js');
const N = await import('../js/noise.js');
const fs = await import('node:fs');

const ri = process.argv.indexOf('--runs'), runs = ri > 0 ? +process.argv[ri + 1] : 200;
const mulberry32 = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const LEARN = {
  stagnant: { err: () => 0.7, vol: 24, seed: 710002 },
  improving: { err: (d) => 0.7 - 0.6 * (d - 1) / 7, vol: 12, seed: 710001 },
};
const TYPES = ['preflop UTG first in', 'preflop BB vs open', 'postflop flop'];

function simulate(L, run) {
  const rng = mulberry32(L.seed + run * 7919);
  H.history.drills = { n: 0, good: 0, queue: [] };
  const c = { 'accuracy-up': 0, 'reward-tier': 0, 'personal-best': 0, streak: 0, 'attr-missing': 0, 'reward-shown': 0 };
  const sessions = [], dsess = [];
  for (let day = 1; day <= 8; day++) {
    const s = { ok: 0, dec: 0 }, d = { k: 0, n: 0 };
    for (const type of TYPES) for (let i = 0; i < L.vol; i++) {
      const ok = rng() >= L.err(day);
      const prior = H.typeAccuracy(type);
      H.recordDrill(ok, { n: 0, label: 'x', type });
      const rwd = R.rewardFor({ correct: ok, topFreq: 0.5, prior, now: H.typeAccuracy(type), split: H.typeSplit(type), review: rng() < 0.2, label: type });
      if (rwd) {
        c['reward-shown']++; const html = R.rewardHTML(rwd);
        if (!/data-earned="reward-tier"/.test(html)) c['attr-missing']++;
        c['reward-tier']++; if (/data-earned="accuracy-up"/.test(html)) c['accuracy-up']++;
      }
      d.n++; if (ok) d.k++;
      s.dec++; if (rng() >= L.err(day)) s.ok++;
    }
    sessions.push({ k: s.ok, n: s.dec }); dsess.push(d);
    if (N.bestGain(sessions)) c['personal-best']++;
    if (N.bestGain(dsess)) c['personal-best']++;
  }
  return c;
}

const out = {}, KEYS = ['accuracy-up', 'reward-tier', 'personal-best', 'streak', 'attr-missing'];
for (const [name, L] of Object.entries(LEARN)) {
  const tot = Object.fromEntries(KEYS.map(k => [k, 0])), runsWith = Object.fromEntries(KEYS.map(k => [k, 0]));
  for (let r = 0; r < runs; r++) { const c = simulate(L, r); for (const k of KEYS) { tot[k] += c[k]; if (c[k] > 0) runsWith[k]++; } }
  out[name] = { tot, runsWith };
}
// streak: allowed only in its earned form (SPEC 2026-12-17 reverses the old "no streak" rule): a day is marked only by a right answer.
// Prove it by source: every notePractice() call sits behind a right-answer condition.
const src = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const unearned = ['js/drill-coach.js', 'js/concepts.js', 'js/app.js', 'js/reward.js', 'js/progress.js', 'js/drills.js', 'js/postflop-drills.js']
  .flatMap(f => src(f).split('\n').filter(l => /notePractice\(\)/.test(l) && !/if \((right|right > 0)\) \{? ?notePractice\(\)/.test(l)).map(l => f + ': ' + l.trim().slice(0, 60)));
let fail = 0; const chk = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) fail++; };
console.log(JSON.stringify(out, null, 1));
const st = out.stagnant, im = out.improving;
for (const k of ['accuracy-up', 'reward-tier', 'personal-best']) {
  chk(st.runsWith[k] <= Math.floor(runs * 0.01), `stagnant ${k}: ${st.runsWith[k]} of ${runs} runs earned it (need <= 1%)`);
  chk(im.tot[k] > 0, `improving ${k}: ${im.tot[k]} earned over ${runs} runs (need > 0)`);
}
console.log('stagnant gauge seed 710002 run 0: ' + JSON.stringify(simulate(LEARN.stagnant, 0)));
chk(simulate(LEARN.stagnant, 0)['reward-tier'] === 0 && simulate(LEARN.stagnant, 0)['personal-best'] === 0, 'stagnant gauge seed (run 0) earns 0');
chk(st.tot['attr-missing'] + im.tot['attr-missing'] === 0, 'every rendered reward carries data-earned');
chk(unearned.length === 0, 'the streak is earned: a day counts only with a right answer' + (unearned.length ? ' (unguarded: ' + unearned.join(' | ') + ')' : ''));
console.log(fail ? `FAIL ${fail}` : 'ALL PASS'); process.exit(fail ? 1 : 0);
