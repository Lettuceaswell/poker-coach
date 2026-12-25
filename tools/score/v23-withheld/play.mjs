// Gauge v23-withheld (claims.md): play out the picks js/trust-gate.js refuses to judge against the best trusted play of another kind.
//   node tools/score/v23-withheld/play.mjs run  --hands 40000 --seed 1 [--workers 14] [--rolls 12] --out f.jsonl     (long: systemd-run --user)
//   node tools/score/v23-withheld/play.mjs report f.jsonl [g.jsonl]      W1-W5 per family; a second file = the fresh-seed run (W4)
import fs from 'fs'; import { fork } from 'child_process'; import { fileURLToPath } from 'url';
import { Game } from '../../../js/engine.js'; import { makeBot, decide } from '../../../js/bots.js'; import { spotFromGame, brAnswer, LIVE_DRAWS } from '../../../js/postflop/poolbr.js';
import { handClassOf } from '../../../js/club-post-leaks.js'; import { classify } from '../../../js/handclass.js'; import { untrustedPick } from '../../../js/trust-gate.js'; import { fineBar } from '../../../js/grade.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, kind = (k) => String(k).split(':')[0], famOf = (k) => ({ bet: 'r', raise: 'r', check: 'c', call: 'c', fold: 'f' })[kind(k)];
const rngOf = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const LITE = { pool: 'clubwpt', robust: false, sensitivity: false, flips: false };
const copy = (g, rng) => { const { rng: _, ...d } = g; return Object.assign(Object.create(Game.prototype), structuredClone(d), { rng }); };
const act = (g, key) => { const [t, to] = key.split(':'); if (t === 'bet' || t === 'raise') g.act('raise', Math.round(+to * g.bb)); else g.act(t); };
// one play-out from the spot: seat 0 makes `key` now, then the coach's pick on every later decision -> chips won in BB from here
function playOut(g0, key, seed) {
  const rng = rngOf(seed), g = copy(g0, rng), d = g.deck; for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  const from = g.players[0].stack; act(g, key); let n = 0;
  while (!g.handOver) { const s = g.toAct; if (s !== 0) { const x = decide(g, s, rng); g.act(x.type, x.to); } else act(g, brAnswer(spotFromGame(g, 0), { ...LITE, seed: seed + 31 * ++n, timeBudgetMs: 80 }).pick); }
  return (g.players[0].stack - from) / g.bb;
}
function hand(seed, rolls) {
  const rng = rngOf(seed), g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 6 } }), taken = new Set(), out = [];
  for (let i = 0; i < 8; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), ...(i ? {} : { persona: 'reg' }), stack: 1000, isHero: i === 0 }); g.startHand();
  while (!g.handOver) { const s = g.toAct;
    if (s === 0 && g.street !== 'preflop') {
      const sp = spotFromGame(g, 0), n = sp.live.length, hc = handClassOf(sp.hero, sp.board), gate = (r) => untrustedPick({ street: sp.street, toCall: sp.toCall, nPlayers: n, pick: r.pick, answer: r, hclass: hc });
      const ctl = (r) => n === 2 && !(sp.toCall > 0) && kind(r.pick) === 'bet' && (hc === 'medium' || hc === 'strong');
      const sd = seed * 7 + g.history.length, q = brAnswer(sp, { ...LITE, seed: sd, timeBudgetMs: 80 });
      if (gate(q) || (ctl(q) && rng() < 0.5)) { const r = brAnswer(sp, { ...LITE, seed: sd, draws: LIVE_DRAWS }), why = gate(r);
        if (why || ctl(r)) { const P = r.options.find(o => o.key === r.pick), A = r.options.filter(o => famOf(o.key) !== famOf(P.key) && !gate({ ...r, pick: o.key, bluffVsStation: false })).sort((a, b) => b.bb - a.bb)[0];
          if (A) { const N = sp.street === 'river' ? Math.ceil(rolls / 2) : rolls; let p = 0, a = 0; for (let k = 0; k < N; k++) { const z = (seed * 101 + g.history.length * 13 + k * 7919) | 0; p += playOut(g, P.key, z); a += playOut(g, A.key, z); }
            out.push({ h: seed, st: sp.street, n, hc, str: (classify(sp.hero, sp.board) || {}).strength, pick: P.key, alt: A.key, pot: sp.pot / sp.bb, said: P.bb - A.bb, clear: P.lo > A.hi, played: (p - a) / N, why: why ? (/calls too much/.test(why) ? 'station' : 'gate') : 'control' }); } } }
    }
    const d = decide(g, s, rng); g.act(d.type, d.to); }
  return out;
}
const cmd = process.argv[2];
if (cmd === 'worker') process.on('message', ({ from, n, rolls }) => { const out = []; for (let i = 0; i < n; i++) out.push(...hand(from + i, rolls)); process.send(out); });
else if (cmd === 'run') { const N = +arg('hands', 1000), B = 50, W = +arg('workers', 14), base = +arg('seed', 1) * 1e7, f = arg('out'); fs.writeFileSync(f, ''); let k = 0; const t0 = Date.now();
  await Promise.all(Array.from({ length: W }, () => new Promise((res, rej) => { const w = fork(fileURLToPath(import.meta.url), ['worker']), go = () => { if (k >= N) { w.kill(); return res(); } w.send({ from: base + k, n: Math.min(B, N - k), rolls: +arg('rolls', 12) }); k += B; };
    w.on('message', (o) => { if (o.length) fs.appendFileSync(f, o.map(x => JSON.stringify(x)).join('\n') + '\n'); go(); }); w.on('exit', (c) => c ? rej(new Error('worker ' + c)) : 0); go(); })));
  console.log(N, 'hands in', Math.round((Date.now() - t0) / 1000) + 's'); }
else { const read = (f) => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(JSON.parse);
  const name = (r) => r.why === 'control' ? 'CONTROL hu one-pair bet' : `${r.why === 'station' ? 'station ' : ''}${kind(r.pick)} ${r.n >= 3 ? 'mw' : 'hu'} ${r.st === 'river' ? 'river' : 'early'} ${r.hc}`;
  const judge = (R) => { const F = {}; for (const r of R) (F[name(r)] ||= []).push(r); return Object.fromEntries(Object.entries(F).map(([k, xs]) => { const red = xs.filter(r => r.said > fineBar(r.pot)), m = (a, f) => a.reduce((s, x) => s + f(x), 0) / (a.length || 1), p = m(red, r => r.played), s = m(red, r => r.said), by = {}; for (const r of red) by[r.h] = (by[r.h] || 0) + r.played - p;
    const se = Math.sqrt(Object.values(by).reduce((a, x) => a + x * x, 0)) / (red.length || 1); return [k, { all: xs.length, allSaid: m(xs, r => r.said), allPlayed: m(xs, r => r.played), n: red.length, said: s, played: p, se, ok: red.length >= 100 && p - 2 * se > 0 && p >= 0.6 * s }]; })); };
  const J = process.argv.slice(3).filter(f => !f.startsWith('--')).map(f => judge(read(f)));
  console.log('family'.padEnd(34) + J.map(() => 'all said/played      red n  said  played +-2se   ').join('| '));
  for (const k of Object.keys(J[0]).sort()) console.log(k.padEnd(34) + J.map(j => { const x = j[k]; return x ? `${String(x.all).padStart(5)} ${x.allSaid.toFixed(1).padStart(5)} ${x.allPlayed.toFixed(1).padStart(5)}  ${String(x.n).padStart(5)} ${x.said.toFixed(1).padStart(5)} ${x.played.toFixed(1).padStart(6)} ${(2 * x.se).toFixed(1).padStart(5)} ${x.ok ? 'PASS' : x.n < 100 ? 'few ' : 'no  '}` : ''.padEnd(48); }).join(' | '));
}
