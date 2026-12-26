// Why does the engine overrate one-pair bets and raises? Same spots, one step swapped for the truth at a time (gain of the pick over the
// best check / call / fold, in BB; every spot is a flop or turn the regular bot really reached in a ClubWPT hand):
//   said    the live-style answer that chose the pick (six draws)            said - fresh   = picked because it happened to look best
//   fresh   the same engine, new seeds                                      fresh - truth  = our read of their hands (the posterior)
//   truth   the engine's rollout with the cards and types they really had   truth - bots   = our copy of how the bots act
//   bots    the real bots, seat 0 on the engine's own later-street rule     bots - played  = how the later streets are played
//   played  the real bots, seat 0 plays the coach's pick (as gauge v23)
//   node diag.mjs run --hands 6000 --seed 31 --out f.jsonl [--workers 13]    |    node diag.mjs report f.jsonl
import fs from 'fs'; import { fork } from 'child_process'; import { fileURLToPath } from 'url';
import { Game } from '../../../js/engine.js'; import { makeBot, decide } from '../../../js/bots.js';
import { spotFromGame, brAnswer, _parts as E, ARCH } from '../../../js/postflop/poolbr.js'; import { handClassOf } from '../../../js/club-post-leaks.js'; import { fineBar } from '../../../js/grade.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, kind = (k) => String(k).split(':')[0], fam = (k) => ({ bet: 'r', raise: 'r', check: 'c', call: 'c', fold: 'f' })[kind(k)];
const rngOf = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const OLD = process.argv.includes('--old') || process.env.V24_OLD === '1'; // price, pick and roll with the pre-v24 later-street rule
if (OLD) process.env.V24_OLD = '1';
const LITE = { pool: 'clubwpt', robust: false, sensitivity: false, flips: false, oldRule: OLD };
const copy = (g, rng) => { const { rng: _, ...d } = g; return Object.assign(Object.create(Game.prototype), structuredClone(d), { rng }); };
const of = (key) => { const [t, to] = key.split(':'); return t === 'bet' || t === 'raise' ? { type: 'raise', to: Math.round(+to * 10) } : { type: t, to: 0 }; };
function sims(g0, sp, keys, seed, N, NC) { // -> {truth:[a,b], bots:[a,b], played:[a,b]} mean BB of the two options
  const ctx = E.prepare(sp, { oldRule: OLD }, 'clubwpt'); E.seedCtx(ctx, sp, seed); const m = ctx.st.m, S = { truth: [0, 0], bots: [0, 0], played: [0, 0], ruleOld: [0, 0], ruleNew: [0, 0] };
  for (let k = 0; k < N; k++) for (let o = 0; o < 2; o++) {
    const z = (seed + k * 7919) | 0, mk = () => { const rng = rngOf(z), g = copy(g0, rng), d = g.deck; for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return g; };
    const g = mk(), D = g.deck, w = { arch: new Int8Array(m), c1: new Int8Array(m), c2: new Int8Array(m), runout: sp.street === 'flop' ? [D[D.length - 2], D[D.length - 4]] : [D[D.length - 2]] };
    ctx.st.ord.forEach((s, p) => { const pl = g0.players[s]; w.arch[p] = Math.max(0, ARCH.indexOf(pl.persona)); w.c1[p] = pl.cards[0]; w.c2[p] = pl.cards[1]; });
    const a = of(keys[o]); S.truth[o] += E.playOut(ctx, w, ctx.st, a, rngOf(z ^ 0x55aa)) / 10 / N;
    const go = (coach, old = OLD) => { const x = mk(), from = x.players[0].stack; let st = E.actAt(ctx.st, ctx.st.h, a.type, a.to), agg = [], obs = [], n = 0; x.act(a.type, a.to);
      while (!x.handOver) { const s = x.toAct; let c;
        if (s !== 0) c = decide(x, s, x.rng); else if (coach) c = of(brAnswer(spotFromGame(x, 0), { ...LITE, seed: z + 31 * ++n, samples: 128 }).pick); else c = old ? E.heroHeuristic(ctx, w, st, agg) : E.heroLook(ctx, w, st, obs);
        if (!coach) { const p = ctx.st.ord.indexOf(s), chk = x.legal().canCheck; if (s !== 0 && c.type === 'raise') agg.push({ pos: p, kind: chk ? 'bet' : 'raise', len: x.board.length });
          if (s !== 0 && c.type !== 'fold') { const L = E.legalAt(st, p); obs.push({ pos: p, type: c.type, len: x.board.length, v: { canCheck: L.canCheck, toCall: L.toCall, pot: E.totalPot(st), cb: st.cb, rc: st.rc, canRaise: L.canRaise, maxTo: L.maxTo, sb: st.sb, opps: E.liveCount(st) - 1, street: st.street } }); }
          st = E.actAt(st, p, c.type, c.to); }
        x.act(c.type, c.to); }
      return (x.players[0].stack - from) / 10; };
    const vo = go(false, true) / N, vn = go(false, false) / N; S.ruleOld[o] += vo; S.ruleNew[o] += vn; S.bots[o] += OLD ? vo : vn; if (k < NC) S.played[o] += go(true) / NC; }
  return S;
}
function hand(seed) {
  const rng = rngOf(seed), g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 6 } }), taken = new Set(), out = [];
  for (let i = 0; i < 8; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), ...(i ? {} : { persona: 'reg' }), stack: 1000, isHero: i === 0 }); g.startHand();
  while (!g.handOver) { const s = g.toAct;
    if (s === 0 && (g.street === 'flop' || g.street === 'turn')) { const sp = spotFromGame(g, 0), n = sp.live.length, hc = handClassOf(sp.hero, sp.board), f = sp.toCall > 0;
      if (hc === 'strong' || (hc === 'medium' && (n > 2 || !f))) { const sd = (seed * 7 + g.history.length) | 0, said = brAnswer(sp, { ...LITE, seed: sd, samples: 100, draws: 6 });
        const P = said.options.find(o => o.key === said.pick), A = said.options.filter(o => fam(o.key) !== fam(P.key)).sort((a, b) => b.bb - a.bb)[0];
        if (fam(P.key) === 'r' && A && P.bb - A.bb > fineBar(sp.pot / 10)) { const fr = brAnswer(sp, { ...LITE, seed: sd + 5555, samples: 200, draws: 6 }), v = (k) => fr.options.find(o => o.key === k).bb, S = sims(g, sp, [P.key, A.key], sd, 48, 12), d = (x) => x[0] - x[1];
          out.push({ h: seed, st: sp.street, n, hc, f, pick: P.key, alt: A.key, pot: sp.pot / 10, said: P.bb - A.bb, fresh: v(P.key) - v(A.key), truth: d(S.truth), bots: d(S.bots), played: d(S.played), rule: [S.ruleOld, S.ruleNew], P: [P.bb, S.truth[0], S.bots[0], S.played[0]], A: [A.bb, S.truth[1], S.bots[1], S.played[1]] }); } } }
    const d = decide(g, s, rng); g.act(d.type, d.to); }
  return out;
}
const cmd = process.argv[2];
if (cmd === 'worker') process.on('message', ({ from, n }) => { const out = []; for (let i = 0; i < n; i++) out.push(...hand(from + i)); process.send(out); });
else if (cmd === 'run') { const N = +arg('hands', 1000), B = 20, W = +arg('workers', 13), base = +arg('seed', 1) * 1e6, f = arg('out'); fs.writeFileSync(f, ''); let k = 0; const t0 = Date.now();
  await Promise.all(Array.from({ length: W }, () => new Promise((res, rej) => { const w = fork(fileURLToPath(import.meta.url), ['worker']), go = () => { if (k >= N) { w.kill(); return res(); } w.send({ from: base + k, n: Math.min(B, N - k) }); k += B; };
    w.on('message', (o) => { if (o.length) fs.appendFileSync(f, o.map(x => JSON.stringify(x)).join('\n') + '\n'); go(); }); w.on('exit', (c) => c ? rej(new Error('worker ' + c)) : 0); go(); })));
  console.log(N, 'hands in', Math.round((Date.now() - t0) / 1000) + 's'); }
else { const R = process.argv.slice(3).flatMap(f => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(JSON.parse)), F = {}; for (const r of R) (F[`${kind(r.pick)} ${r.n > 2 ? 'mw' : 'hu'} ${r.hc}`] ||= []).push(r);
  const K = ['said', 'fresh', 'truth', 'bots', 'played'], ms = (x) => { const m = x.reduce((a, b) => a + b, 0) / x.length; return [m, 2 * Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / x.length / Math.max(1, x.length - 1))]; }, c = ([m, s]) => `${m.toFixed(1)}±${s.toFixed(1)}`.padStart(11);
  console.log('family'.padEnd(18) + '   n' + K.map(k => k.padStart(11)).join('') + '  | step: curse       read      copy     later');
  F.ALL = R; for (const k of Object.keys(F).sort()) { const X = F[k]; console.log(k.padEnd(18) + String(X.length).padStart(4) + K.map(q => c(ms(X.map(r => r[q])))).join('') + '  |' + [0, 1, 2, 3].map(i => c(ms(X.map(r => r[K[i]] - r[K[i + 1]])))).join('')); }
  console.log('\nlater-street rule against the real bots, new minus old (BB): after the pick | after the check / call / fold;  the coach minus the new rule: pick | alt');
  for (const k of Object.keys(F).sort()) { const X = F[k]; console.log(k.padEnd(18) + String(X.length).padStart(4) + [0, 1].map(i => c(ms(X.map(r => r.rule[1][i] - r.rule[0][i])))).join('') + '  |' + [['P', 0], ['A', 1]].map(([q, i]) => c(ms(X.map(r => r[q][3] - r.rule[1][i])))).join('')); } }
