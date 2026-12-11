#!/usr/bin/env node
// HEAL gate (A-RIVER): the river model passes the sourced direction claims, and the trust gate opens exactly where they pass.
//   1. Gauge v8's eight direction claims (tools/score/v8/claims.js, frozen rules and seeds) run on js/postflop/poolbr.js through
//      the gauge's own answer worker. River answers are priced exactly as the gauge does (time budget 1500 ms; river worlds do not
//      depend on it). Flop/turn answers (C5, C8) use a fixed 4000 worlds instead of the wall clock, so the result does not depend on
//      machine load. Gate: the five river claims C1 C2 C3 C4 C7 pass and at least 6 of 8 pass overall. (C6 fails: see NOTES.)
//   2. No bluff size tell: a ClubWPT player's river bluff is drawn from his value-bet sizes in the bots AND in the model
//      (pool-targets.json river.largeWeakRatio; source R7).
//   3. Trust gate (js/trust-gate.js): heads-up river call picks are shown (C3/C4/C7 pass), fold too; still withheld: river raises,
//      river calls with 3+ players, multiway bets, bluffs into a station.
//   node tools/heal/river-claims-test.js [--root <dir>] [--json out.json]     exit 1 on any failure
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { workerPool } from '../score/v8/lib.js';
import { CLAIMS, selfCheck } from '../score/v8/claims.js';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const root = path.resolve(arg('root', ROOT));
const imp = (rel) => import(pathToFileURL(path.join(root, rel)).href);
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const t0 = Date.now();

// ---- 3. trust gate
const { untrustedPick } = await imp('js/trust-gate.js');
ok(!untrustedPick({ street: 'river', toCall: 16, nPlayers: 2, pick: 'call' }), 'heads-up river call is shown (C3, C4, C7 pass)');
ok(!untrustedPick({ street: 'river', toCall: 16, nPlayers: 2, pick: 'fold' }), 'heads-up river fold is shown');
ok(!!untrustedPick({ street: 'river', toCall: 16, nPlayers: 2, pick: 'raise:40' }), 'heads-up river raise stays withheld (no claim tests it)');
ok(!!untrustedPick({ street: 'river', toCall: 16, nPlayers: 3, pick: 'call' }), 'river call with 3 players stays withheld (no multiway river claim)');
ok(!!untrustedPick({ street: 'river', toCall: 16, pick: 'call' }), 'river call with an unknown player count stays withheld');
ok(!!untrustedPick({ street: 'turn', toCall: 0, nPlayers: 3, pick: 'bet:9' }), 'multiway turn bet stays withheld (C8 fails)');
ok(!!untrustedPick({ street: 'river', toCall: 0, nPlayers: 2, pick: 'bet:9', answer: { bluffVsStation: true } }), 'bluff into a station stays withheld (B-238)');

// ---- 2. no size tell on river bluffs (model and bots)
{
  const B = await imp('js/bots.js'), PB = await imp('js/postflop/poolbr.js');
  const P = B.CLUB_PERSONAS.maniac, pot = 240;
  const dist = PB.modelDist(P, 0.2, { canCheck: true, toCall: 0, pot, cb: 0, rc: 0, canRaise: true, maxTo: 1e9, sb: 5, opps: 1, street: 'river' });
  const big = dist.filter(x => x.type === 'raise' && x.to >= 0.65 * pot).reduce((t, x) => t + x.p, 0);
  const all = dist.filter(x => x.type === 'raise').reduce((t, x) => t + x.p, 0);
  ok(all > 0.2 && big >= 0.4 * all, `model: a maniac's river bluffs come at 65%+ of the pot too (${(100 * big).toFixed(1)}% of ${(100 * all).toFixed(1)}% bets)`);
  // bots: a maniac with air checked to on the river, many seeded tries: bet sizes spread like value bets
  const { Game } = await imp('js/engine.js');
  const C = (t) => '23456789TJQKA'.indexOf(t[0]) * 4 + 'shdc'.indexOf(t[1]);
  const sizes = [];
  for (let i = 0; i < 400; i++) {
    let a = (i + 1) * 2654435761 >>> 0; const rng = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const g = { street: 'river', rake: { pct: 0.05, capBB: 8 }, bb: 10, sb: 5, totalPot: pot, currentBet: 0, raiseCount: 0, button: 0, board: ['Kd', '8c', '4s', '2h', '9d'].map(C),
      players: [{ persona: 'maniac', pool: 'clubwpt', cards: ['3c', '5h'].map(C), folded: false, out: false, allIn: false }, { persona: 'reg', cards: ['As', 'Ah'].map(C), folded: false, out: false, allIn: false }],
      inHand: (q) => !q.folded && !q.out, legal: () => ({ canCheck: true, toCall: 0, canRaise: true, minTo: 10, maxTo: 760 }) };
    const d = B.decide(g, 0, rng); if (d.type === 'raise') sizes.push(d.to / pot);
  }
  const bigB = sizes.filter(f => f >= 0.65).length;
  ok(sizes.length > 80 && bigB >= 0.3 * sizes.length, `bots: a maniac's river bluffs come at 65%+ of the pot too (${bigB} of ${sizes.length} bluffs)`);
  void Game;
}

// ---- 1. the eight direction claims
selfCheck();
const pool = workerPool(path.join(ROOT, 'tools/score/v8/answer-worker.js'), { root }, Math.min(8, Math.max(2, (await import('node:os')).cpus().length - 2)), 600000);
const ctx = { answer: (spot, o) => pool.run({ spot, opts: spot.street === 'river' ? { seed: o.seed, timeBudgetMs: 1500 } : { seed: o.seed, samples: 4000 } }) };
const res = [];
try {
  for (const c of await Promise.all(CLAIMS.map(async (c) => { try { return { c, r: await c.run(ctx) }; } catch (e) { return { c, r: { pass: false, detail: 'error ' + e.message } }; } }))) res.push(c);
} finally { pool.close(); }
const RIVER = ['C1', 'C2', 'C3', 'C4', 'C7'];
for (const { c, r } of res) console.log(`     ${c.id} ${r.pass ? 'PASS' : 'fail'} ${c.title}: ${r.detail}`);
const passed = res.filter(x => x.r.pass).map(x => x.c.id);
for (const id of RIVER) ok(passed.includes(id), `river claim ${id} passes`);
ok(passed.length >= 6, `claims passing: ${passed.length} of 8 (need 6): ${passed.join(' ')}`);
const out = arg('json', null);
if (out) fs.writeFileSync(out, JSON.stringify({ root, claims: res.map(({ c, r }) => ({ id: c.id, pass: !!r.pass, value: r.value, detail: r.detail })) }, null, 1));
console.log(`river-claims-test: ${bad ? 'FAILED ' + bad : 'ALL OK'} (${passed.length}/8 claims, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(bad ? 1 : 0);
