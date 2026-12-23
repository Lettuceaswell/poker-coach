// 24-draw truth for the marks v19 judged with 5.   node tools/score/v21-regrade/truth.mjs     -> truth24.json beside rows.json (never in the repo)
import fs from 'fs'; import os from 'os'; import { fork } from 'child_process';
import { loadHands, rebuild } from '../v19-realhands/rebuild.mjs'; import { brAnswer } from '../../../js/postflop/poolbr.js'; import { chosenValue } from '../../../js/br-view.js'; import { fineBar } from '../../../js/grade.js';
const AUDIT = process.env.PC_AUDIT || os.homedir() + '/.local/share/poker-coach-audit/2026-12-22/rows.json', K = 24, T = 2.069;
const rows = JSON.parse(fs.readFileSync(AUDIT)).filter(r => !r.err && r.own && r.app === 'mistake' && r.v !== 'DEPENDS');
const spots = loadHands().flatMap(h => rebuild(h).spots.filter(s => s.ok)), of = (r) => spots.find(s => s.no === r.no && s.t === r.t && s.d.street === r.st && s.d.line === r.line);
if (process.argv[2] === 'worker') process.on('message', (i) => {
  const r = rows[i], s = of(r); if (!s) return process.send({ i, v: null }); const river = r.st === 'river', runs = Array.from({ length: river ? 1 : K }, (_, q) => brAnswer(s.spot, { pool: 'clubwpt', seed: 5e6 + 7919 * q + i, timeBudgetMs: 700, robust: false, sensitivity: false, flips: false }));
  const opts = runs[0].options.map((o, k) => { if (river) return o; const m = runs.map(x => x.options[k].bb), mean = m.reduce((a, b) => a + b) / K, se = Math.sqrt(m.reduce((a, b) => a + (b - mean) ** 2, 0) / (K - 1) / K); return { ...o, bb: mean, lo: mean - T * se, hi: mean + T * se }; });
  const best = opts.reduce((a, b) => b.bb > a.bb ? b : a), [t, to] = r.chosen.split(':'), ch = chosenValue({ options: opts }, t === 'bet' ? 'raise' : t, +to || 0), loss = best.bb - ch.bb;
  process.send({ i, no: r.no, t: r.t, st: r.st, line: r.line, was: r.v, loss: +loss.toFixed(2), bar: fineBar(r.pot), v: loss <= fineBar(r.pot) || best.lo <= ch.hi ? 'NOT PROVEN' : 'HOLDS' }); });
else { const out = []; let k = 0;
  await Promise.all(Array.from({ length: 13 }, () => new Promise(res => { const w = fork(process.argv[1], ['worker']), go = () => k < rows.length ? w.send(k++) : (w.kill(), res()); w.on('message', m => { out.push(m); go(); }); go(); })));
  fs.writeFileSync(AUDIT.replace('rows.json', 'truth24.json'), JSON.stringify(out)); const c = {}; for (const o of out) c[o.was + ' -> ' + o.v] = (c[o.was + ' -> ' + o.v] || 0) + 1; console.log(c, out.filter(o => o.v !== o.was).map(o => `${o.no} ${o.st} ${o.was} loss ${o.loss} bar ${o.bar}`)); }
