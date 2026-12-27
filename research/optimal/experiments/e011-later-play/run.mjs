// E011 run: node research/optimal/experiments/e011-later-play/run.mjs   -> rows.json and the summary (claims.md has the rulings)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { Game } from '../../../../js/engine.js'; import { makeBot, decide } from '../../../../js/bots.js'; import { brAnswer, spotFromGame, lookScope } from '../../../../js/postflop/poolbr.js'; import { gradeOptions } from '../../../../js/br-view.js'; import { fineBar } from '../../../../js/grade.js'; import { exactTurn } from './exact.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), rngOf = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const want = { look: 20, rule: 20 }, S = [];
for (let h = 0; S.length < 40; h++) { const rng = rngOf(38000000 + h), g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 6 } }), taken = new Set();
  for (let i = 0; i < 8; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), stack: 1000, isHero: i === 0 }); g.startHand(); let guard = 0; const mine = [];
  while (!g.handOver && guard++ < 250) { const s = g.toAct; if (s === 0 && g.street === 'turn') mine.push(spotFromGame(g, 0)); const m = decide(g, s, rng); g.act(m.type, m.amount ?? m.to); }
  const s = mine.filter(x => x.live.length === 2)[0]; if (!s) continue; const k = lookScope(s) ? 'look' : 'rule'; if (want[k]) { want[k]--; S.push(s); } }
const rows = [];
for (const s of S) { let t = Date.now(); const x = exactTurn(s), ms = Date.now() - t, e = brAnswer(s, { pool: 'clubwpt', robust: false, sensitivity: false, flips: false, draws: 6, samples: 1500, seed: 11 });
  rows.push({ g: lookScope(s) ? 'look' : 'rule', pot: s.pot / s.bb, ms, pick: e.pick, o: x.options.map((o, i) => ({ k: o.key, x: +o.bb.toFixed(3), e: +e.options[i].bb.toFixed(3), lo: e.options[i].lo, hi: e.options[i].hi })) }); if (rows.length % 10 === 0) console.log(rows.length); }
fs.writeFileSync(path.join(HERE, 'rows.json'), JSON.stringify(rows));
const f = (x) => x.toFixed(2);
for (const g of ['look', 'rule', 'all']) { const R = rows.filter(r => g === 'all' || r.g === g); let sh = 0, n = 0, give = 0, red = 0, wrong = 0, real = 0, miss = 0; const per = [];
  for (const r of R) { const best = Math.max(...r.o.map(o => o.x)), pk = r.o.find(o => o.k === r.pick), bar = fineBar(r.pot), v = r.o.filter(o => o.k !== 'fold').map(o => o.x - o.e); per.push(v.reduce((a, b) => a + b, 0) / v.length); sh += v.reduce((a, b) => a + b, 0); n += v.length; give += best - pk.x;
    const opt = (o) => ({ key: o.k, bb: o.e, lo: o.lo, hi: o.hi }); for (const o of r.o) { const bad = best - o.x > bar, m = gradeOptions(opt(pk), opt(o), r.pot, { street: 'turn' }).tier === 'mistake'; if (m) { red++; if (!bad) wrong++; } if (bad) { real++; if (!m) miss++; } } }
  const m = per.reduce((a, b) => a + b, 0) / per.length, se2 = 2 * Math.sqrt(per.reduce((a, b) => a + (b - m) ** 2, 0) / (per.length - 1) / per.length);
  console.log(`${g}: ${R.length} spots, shortfall ${f(sh / n)} BB an option (by spot ${f(m)} +-${f(se2)}), the pick gives up ${f(give / R.length)} BB, red ${red} of which not a mistake ${wrong} (${f(100 * wrong / red)}%), real mistakes missed ${miss} of ${real}; exact took median ${R.map(r => r.ms).sort((a, b) => a - b)[R.length >> 1]} ms, worst ${Math.max(...R.map(r => r.ms))} ms`); }
