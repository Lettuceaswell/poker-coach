// Gauge v19-realhands (claims.md). Re-prices every rebuilt decision: 5 seeds on the live pool, 3 seeds on tight / loose / reg / honest.
//   node tools/score/v19-realhands/audit.mjs run <outDir> [procs=14]    then    ... audit.mjs report <outDir>
// Results stay outside the repo (it is public, the hands are his).
import fs from 'fs'; import { fork } from 'child_process';
import { loadHands, rebuild } from './rebuild.mjs';
import * as BR from '../../../js/postflop/poolbr.js';
import { brAnswerMulti } from '../../multiseed-price.js';
import { fineBar } from '../../../js/grade.js';
import { chosenValue } from '../../../js/br-view.js';
const [, , cmd, dir, a3] = process.argv;
const honest = () => { const p = BR.paramsFor('clubwpt'); for (const k in p) for (const b of ['bluff', 'bluffR', 'bluffRR']) if (p[k][b] != null) p[k][b] *= 0.5; return p; };
BR.ALT_POOLS.honest = { personas: honest(), weights: { ...BR.ALT_POOLS.tight.weights }, reads: true };
export const ALTS = ['tight', 'loose', 'reg', 'honest'];
const jobs = () => loadHands().flatMap(h => rebuild(h).spots.filter(s => s.ok));
if (cmd === 'worker') {
  const J = jobs();
  process.on('message', (i) => { if (i < 0) process.exit(0); const s = J[i], seed = 1000 + i, r = { i, no: s.no };
    try { const f = (pool, K, ms) => { const x = brAnswerMulti(s.spot, { pool, seed, timeBudgetMs: ms, K, robust: false, sensitivity: false, flips: false }); return { pick: x.pick, close: x.close, opts: x.options.map(o => ({ k: o.key, bb: +o.bb.toFixed(3), lo: +o.lo.toFixed(3), hi: +o.hi.toFixed(3) })) }; };
      r.live = f('clubwpt', 5, 6000); r.alt = {}; for (const a of ALTS) r.alt[a] = f(a, 3, 3000);
      r.post = BR.posteriorSummary(s.spot, { pool: 'clubwpt' });
    } catch (e) { r.err = String(e.stack || e).slice(0, 400); }
    process.send(r); });
  process.send({ ready: 1 });
} else if (cmd === 'run') {
  fs.mkdirSync(dir, { recursive: true }); const n = jobs().length, f = dir + '/results.jsonl'; const done = new Set(fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).i) : []);
  let next = 0; const give = (w) => { while (done.has(next)) next++; w.send(next < n ? next++ : -1); };
  for (let k = 0; k < (+a3 || 14); k++) { const w = fork(process.argv[1], ['worker']); w.on('message', (m) => { if (!m.ready) fs.appendFileSync(f, JSON.stringify(m) + '\n'); give(w); }); }
} else if (cmd === 'report') {
  const J = jobs(), R = fs.readFileSync(dir + '/results.jsonl', 'utf8').split('\n').filter(Boolean).map(JSON.parse); const kind = (k) => k.split(':')[0].replace('allin', 'raise');
  const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], rows = [];
  const flip = BR.flipBar; let menuBad = 0; const dv = [];
  const val = (x, key) => { const [t, to] = key.split(':'); const o = x.opts.find(y => y.k === key); if (o) return o; const c = chosenValue({ options: x.opts.map(y => ({ key: y.k, label: y.k, ...y })) }, t === 'bet' ? 'raise' : t, +to || 0); return c && { k: key, bb: c.bb, lo: c.lo, hi: c.hi }; };
  for (const r of R) { const j = J[r.i], d = j.d; if (r.err) { rows.push({ no: r.no, err: r.err }); continue; } if (!d.br) continue;
    const a = new Set(r.live.opts.map(o => kind(o.k))), b = new Set(d.br.opts.map(o => kind(o.k))); if ([...b].some(x => !a.has(x))) { menuBad++; continue; }
    const sp = val(r.live, d.br.pick); if (sp) dv.push(Math.abs(sp.bb - d.br.bestBB) / d.pot);
    const best = r.live.opts.find(o => o.k === r.live.pick), ch = val(r.live, d.br.chosen); if (!ch) { menuBad++; continue; }
    const loss = best.bb - ch.bb, bar = fineBar(d.pot), apart = best.lo > ch.hi, alt = {}; for (const p in r.alt) { const x = r.alt[p], c = val(x, d.br.chosen), m = Math.max(...x.opts.map(o => o.bb)); alt[p] = +(m - c.bb).toFixed(2); }
    const soft = Object.entries(alt).filter(([, v]) => v <= flip(d.pot)).map(([p]) => p);
    const v = loss <= bar || !apart ? 'NOT PROVEN' : soft.length ? 'DEPENDS' : 'HOLDS';
    rows.push({ no: j.no, t: j.t, st: d.street, own: !d.assisted, app: d.br.tier, leak: (d.postLeak || 'none').replace('club-post-', ''), hc: d.strength || d.hclass, hand: d.hand, line: d.line, pot: d.pot, chosen: d.br.chosen, was: d.br.pick, now: r.live.pick, appLoss: d.br.lossBB, loss: +loss.toFixed(1), v, soft, alt });
  }
  fs.writeFileSync(dir + '/rows.json', JSON.stringify(rows, null, 1));
  console.log({ priced: R.length, errors: rows.filter(r => r.err).length, menuBad, R3_medianDiffShareOfPot: +med(dv).toFixed(3), p90: +dv.sort((x, y) => x - y)[Math.floor(dv.length * .9)].toFixed(3) });
  const own = rows.filter(r => r.own && !r.err), M = own.filter(r => r.app === 'mistake'), sum = (a, k) => +a.reduce((x, r) => x + r[k], 0).toFixed(1), g = (a, f) => a.reduce((m, r) => ((m[f(r)] ||= []).push(r), m), {});
  console.log('own decisions', own.length, 'app mistakes', M.length, sum(M, 'appLoss'), 'BB'); for (const [k, a] of Object.entries(g(M, r => r.v))) console.log(' ', k, a.length, 'app BB', sum(a, 'appLoss'), 'deep BB', sum(a, 'loss'));
  console.log('missed mistakes', own.filter(r => r.app !== 'mistake' && r.v === 'HOLDS').map(r => `${r.no} ${r.st} ${r.chosen}->${r.now} ${r.loss}`));
  console.log('soft pools', g(M.filter(r => r.v === 'DEPENDS').flatMap(r => r.soft.map(p => ({ p }))), r => r.p) && Object.fromEntries(Object.entries(g(M.filter(r => r.v === 'DEPENDS').flatMap(r => r.soft.map(p => ({ p }))), r => r.p)).map(([k, a]) => [k, a.length])));
  for (const r of M.sort((x, y) => y.appLoss - x.appLoss)) console.log(r.v.padEnd(10), r.no, r.st, r.leak, '|', r.hand, '|', r.line, '| pot', r.pot, '|', r.chosen, '-> was', r.was, 'now', r.now, '| app', r.appLoss, 'deep', r.loss, JSON.stringify(r.alt));
}
