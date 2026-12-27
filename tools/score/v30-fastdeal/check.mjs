// Gauge v30-fastdeal (bars in claims.md). Parts run on their own, so they can run side by side:
//   node tools/score/v30-fastdeal/check.mjs same|flop|turn|memory [jobs=4]      judged spots; writes result-<part>.json
//   node tools/score/v30-fastdeal/check.mjs flop|turn 3 again                     second try, on spots nobody has seen (seed bases + 4,000,000)
//   node tools/score/v30-fastdeal/check.mjs flop 4 dev 24                        dev spots (seed base 31,000,000), writes nothing
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fork, execFileSync, execSync } from 'child_process'; import { fileURLToPath, pathToFileURL } from 'url';
import { Game } from '../../../js/engine.js'; import { makeBot, decide } from '../../../js/bots.js'; import * as APP from '../../../js/postflop/poolbr.js'; import { gradeOptions } from '../../../js/br-view.js'; import { fineBar } from '../../../js/grade.js';
const SELF = fileURLToPath(import.meta.url), HERE = path.dirname(SELF), ROOT = path.resolve(HERE, '../../..'), OLD_REF = '554ef04a';
const O = { pool: 'clubwpt', robust: false, sensitivity: false, flips: false }, A = process.argv;
const rngOf = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function spotsFrom(seed, N, streets) { const out = []; for (let h = 0; out.length < N; h++) { const rng = rngOf(seed + h), g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 6 } }), taken = new Set();
  for (let i = 0; i < 8; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), stack: 1000, isHero: i === 0 }); g.startHand(); let guard = 0; const mine = [];
  while (!g.handOver && guard++ < 250) { const s = g.toAct; if (s === 0 && streets.includes(g.street)) mine.push(APP.spotFromGame(g, 0)); const m = decide(g, s, rng); g.act(m.type, m.amount ?? m.to); }
  if (mine.length) out.push(mine[Math.floor(rng() * mine.length)]); } return out; }
const cpu = (f) => { const t = process.cpuUsage(), v = f(), u = process.cpuUsage(t); return [v, (u.user + u.system) / 1000]; };
const numbers = (r) => JSON.stringify([r.options, r.pick, r.clear, r.heroWin, r.win, r.posterior]);
if (A[2] === 'worker') {
  const E = JSON.parse(A[3]); let q = 0; const fresh = (n) => import(pathToFileURL(path.join(E[n], 'js/postflop/poolbr.js')).href + '?' + q++); // a new copy = cold caches, as the phone meets a new flop
  const T = await fresh('fast');
  process.on('message', async ({ spot, i, part }) => {
    if (!spot) process.exit(0);
    const r = { pot: spot.pot / spot.bb, n: spot.live.length, street: spot.street }, order = i % 2 ? ['today', 'fast'] : ['fast', 'today'];
    if (part === 'same') { for (const n of order) { const P = await fresh(n), [a, c] = cpu(() => P.brAnswer(spot, { ...O, seed: 5, samples: 64, draws: 6 })); r[n] = { out: numbers(a), cpu: c }; } r.same = r.today.out === r.fast.out; delete r.today.out; delete r.fast.out; }
    else {
      r.truth = {}; for (let k = 0; k < 8; k++) for (const o of T.brAnswer(spot, { ...O, seed: 7e6 + k * 104729, samples: 900 }).options) r.truth[o.key] = (r.truth[o.key] || 0) + o.bb / 8;
      for (const n of order) { const P = await fresh(n), t = Date.now(), x = P.brAnswer(spot, { ...O, draws: P.LIVE_DRAWS }); r[n] = { ms: Date.now() - t, pick: x.pick, opts: x.options.map(o => ({ key: o.key, bb: o.bb, lo: o.lo, hi: o.hi, n: o.n })) }; }
    }
    process.send(r);
  }); process.send({ ready: 1 });
} else if (A[2] === 'heap') {
  const P = await import(pathToFileURL(path.join(A[3], 'js/postflop/poolbr.js')).href); let top = 0;
  for (const s of spotsFrom(34000000, 20, ['flop'])) { P.brAnswer(s, { ...O, draws: 6 }); const m = process.memoryUsage(); top = Math.max(top, m.heapUsed + m.external + m.arrayBuffers); }
  console.log(Math.round(top / 1048576));
} else {
  const part = A[2], J = +A[3] || 4, dev = A[4] === 'dev', again = A[4] === 'again', at0 = again ? 4000000 : 0, dir = fs.mkdtempSync(path.join(os.homedir(), '.cache/pc-v30-')), E = { today: dir, fast: ROOT };
  execSync(`git archive ${OLD_REF} js data/rules.json package.json | tar -x -C ${dir}`, { cwd: ROOT });
  let out;
  if (part === 'memory') { const [a, b] = await Promise.all(['today', 'fast'].map(n => new Promise(r => { const c = fork(SELF, ['heap', E[n]], { silent: true }); let s = ''; c.stdout.on('data', d => { s += d; }); c.on('exit', () => r(+s)); }))); out = { todayMB: a, fastMB: b, P: { F7: b > 0 && b <= 1.25 * a } }; }
  else {
    const S = dev ? spotsFrom(31000000, +A[5] || 24, [part === 'turn' ? 'turn' : 'flop']) : part === 'same' ? [...spotsFrom(32000000, 40, ['flop']), ...spotsFrom(33000000, 20, ['turn']), ...spotsFrom(33000000, 20, ['river'])] : part === 'turn' ? spotsFrom(33000000 + at0, 40, ['turn']) : spotsFrom(32000000 + at0, 80, ['flop']);
    const R = []; let next = 0;
    await Promise.all(Array.from({ length: J }, () => new Promise(done => { /* a worker leaves after 6 spots: each spot loads fresh engine copies that node never frees */ const go = () => { let n = 0; const w = fork(SELF, ['worker', JSON.stringify(E)]); w.on('message', (m) => { if (!m.ready) R.push(m); w.send(next < S.length && n++ < 6 ? { spot: S[next], i: next++, part } : {}); }); w.on('exit', () => (next < S.length ? go() : done())); }; go(); })));
    if (R.length !== S.length) { console.log('NOT JUDGED: a worker died,', R.length, 'of', S.length, 'spots'); process.exit(2); }
    if (part === 'same') { const f = R.filter(r => r.street === 'flop'), s = (k) => f.reduce((a, r) => a + r[k].cpu, 0); out = { spots: R.length, same: R.filter(r => r.same).length, flopCpu: [Math.round(s('today') / f.length), Math.round(s('fast') / f.length)], P: { F1: R.length === 80 && R.every(r => r.same), F2: s('fast') <= s('today') / 3 } }; }
    else {
      const at = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * p)];
      const score = (k) => { let se = 0, c = 0, red = 0, wrong = 0, real = 0, miss = 0, give = 0, hands = 0; for (const r of R) { const best = Math.max(...Object.values(r.truth)), bar = fineBar(r.pot), pk = r[k].opts.find(o => o.key === r[k].pick); give += best - r.truth[pk.key]; hands += r[k].opts[0].n;
        for (const o of r[k].opts) { if (o.key !== 'fold') { se += (o.bb - r.truth[o.key]) ** 2; c++; } const bad = best - r.truth[o.key] > bar, m = gradeOptions(pk, o, r.pot, { street: part }).tier === 'mistake'; if (m) { red++; if (!bad) wrong++; } if (bad) { real++; if (!m) miss++; } } }
        return { mse: +(se / c).toFixed(2), rms: +Math.sqrt(se / c).toFixed(2), hands: Math.round(hands / R.length), red, wrongRedPct: +(100 * wrong / red).toFixed(1), missedPct: +(100 * miss / real).toFixed(1), pickGivesUpBB: +(give / R.length).toFixed(3), ms: at(R.map(r => r[k].ms), 0.5), ms90: at(R.map(r => r[k].ms), 0.9) }; };
      const a = score('today'), b = score('fast');
      out = { spots: R.length, today: a, fast: b, P: part === 'turn' ? { F6: b.mse <= a.mse && b.ms <= a.ms } : { F3: b.mse <= 0.6 * a.mse, F4: b.wrongRedPct <= a.wrongRedPct && b.missedPct <= a.missedPct + 1, F5: b.ms <= 0.75 * a.ms && b.ms90 <= a.ms90 } };
    }
  }
  fs.rmSync(dir, { recursive: true });
  console.log(part, JSON.stringify(out, null, 1));
  if (!dev) fs.writeFileSync(path.join(HERE, `result-${part}${again ? '-2' : ''}.json`), JSON.stringify(out, null, 1));
  process.exit(Object.values(out.P).every(Boolean) ? 0 : 1);
}
