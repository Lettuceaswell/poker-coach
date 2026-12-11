#!/usr/bin/env node
// HEAL gate (W1-POOL): the honest engine. B-098 two-sided trust gate, B-238 bluffs vs stations withheld, B-256 read-sensitivity,
// B-223/B-260 provenance, B-166 big multiway river, B-192/B-259 continuation, B-085 cold-call guard. Exit 1 on any failure.
//   node tools/heal/pool-gate-test.js [--n=36]
import fs from 'node:fs';
import { untrustedPick, keepSpot, gradeWithheld, PRICE_MARGIN } from '../../js/trust-gate.js';
import { brAnswer, spotFromGame, sanityGate } from '../../js/postflop/poolbr.js';
import { estimate } from '../../js/ranges.js';
import { seededDecision } from '../run8-br-lib.js';
import { buildSpot } from './pool-spots-lib.js';
import { EXAMPLES } from './pool-continuation-examples.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const N = +(process.argv.find(a => a.startsWith('--n='))?.slice(4) || 36);

// ---- B-098 / B-238: the gate rules
ok(!!untrustedPick({ street: 'flop', toCall: 0, nPlayers: 3, pick: 'bet:4' }), 'multiway flop bet withheld');
ok(!!untrustedPick({ street: 'river', toCall: 0, nPlayers: 4, pick: 'bet:9' }), 'multiway river bet withheld');
ok(!!untrustedPick({ street: 'turn', toCall: 3, nPlayers: 3, pick: 'raise:9' }), 'multiway turn raise withheld');
ok(!untrustedPick({ street: 'flop', toCall: 0, nPlayers: 2, pick: 'bet:4' }), 'heads-up flop bet kept');
ok(!!untrustedPick({ street: 'flop', toCall: 0, nPlayers: 2, pick: 'bet:4', answer: { bluffVsStation: true } }), 'bet from a weak hand into a station withheld (answer flag)');
ok(!!untrustedPick({ street: 'turn', toCall: 0, nPlayers: 2, pick: 'bet:4', reason: 'Our model has a calling station folding to a bet here more than a player who calls too much usually does, so ...' }), 'baked "Treat this one with care" drill withheld');
ok(!keepSpot({ street: 'flop', toCall: 0, nPlayers: 3, pick: 'bet:2' }) && keepSpot({ street: 'flop', toCall: 2, nPlayers: 3, pick: 'fold' }), 'keepSpot follows the gate');
const g1 = gradeWithheld({ street: 'river', toCall: 5, price: { eq: 0.72, need: 0.31 }, chosen: 'fold' });
ok(g1 && g1.verdict === 'miss' && g1.side === 'over-fold', `fold at 72% vs a 31% price is a miss (two-sided; B-098 repro): ${JSON.stringify(g1)}`);
const g2 = gradeWithheld({ street: 'turn', toCall: 5, price: { eq: 0.12, need: 0.3 }, chosen: 'call' });
ok(g2 && g2.verdict === 'miss' && g2.side === 'over-call', 'call at 12% vs a 30% price is a miss');
const g3 = gradeWithheld({ street: 'river', toCall: 5, price: { eq: 0.33, need: 0.3 }, chosen: 'fold' });
ok(g3 && g3.verdict === 'fine', `inside +-${PRICE_MARGIN * 100} points of the price is fine either way`);
ok(gradeWithheld({ street: 'flop', toCall: 5, price: { eq: 0.9, need: 0.3 }, chosen: 'fold' }) === null, 'flop is not graded on price here');

// ---- B-223: rule-of-thumb provenance
{
  const d = seededDecision(70003, { seats: 8, street: 'flop', minOpp: 2 });
  const e = d && estimate(d.game, d.hero, null);
  ok(e && e.provenance === 'rule', `ranges.estimate() answers carry provenance "rule" (${e && e.provenance})`);
}

// ---- seeded table answers: provenance, read-sensitivity, price, B-238 count
let n = 0, sens = 0, flipsMore = 0, flipsLess = 0, bvs = 0, bvsShown = 0, withheld = {}, priced = 0, insane = 0, aggrPicks = 0;
const t0 = Date.now(), slow = [], times = [];
for (let seed = 71000; n < N && seed < 73000; seed++) {
  const d = seededDecision(seed, { seats: [2, 3, 6, 8][seed % 4], street: ['flop', 'turn', 'river'][seed % 3] }); if (!d) continue;
  const sp = spotFromGame(d.game, d.hero), t = Date.now();
  const r = brAnswer(sp, { seed: 5 }); n++;
  times.push(Date.now() - t); if (Date.now() - t > 6000) slow.push(`seed ${seed} ${sp.street} ${sp.live.length}-way ${Date.now() - t} ms`);
  if (r.provenance !== 'model' || typeof r.readSensitive !== 'boolean' || !r.sensitivity && r.options.length > 1 && new Set(r.options.map(o => o.key.split(':')[0].replace('check', 'call'))).size > 1) { ok(false, `seed ${seed}: answer lacks provenance/readSensitive/sensitivity`); continue; }
  if (r.readSensitive) { sens++; if (r.sensitivity.foldMore.flips) flipsMore++; if (r.sensitivity.foldLess.flips) flipsLess++; }
  if (sp.toCall > 0) { if (r.price && r.price.eq >= 0 && r.price.eq <= 1 && Math.abs(r.price.need - sp.toCall / (sp.pot + sp.toCall)) < 0.002) priced++; else ok(false, `seed ${seed}: facing a bet without a price`); }
  if (/^(bet|raise)/.test(r.pick)) aggrPicks++;
  if (r.bluffVsStation) { bvs++; }
  const why = untrustedPick({ street: sp.street, toCall: sp.toCall, nPlayers: sp.live.length, pick: r.pick, answer: r });
  if (why) withheld[why] = (withheld[why] || 0) + 1;
  if (r.bluffVsStation && !why) bvsShown++;
  if (sanityGate(sp, r)) insane++;
}
console.log(`\n${n} seeded answers in ${Math.round((Date.now() - t0) / 1000)} s: read-sensitive ${sens} (flips if they fold 10 points more: ${flipsMore}, less: ${flipsLess}); bet/raise picks ${aggrPicks}; bluff-into-a-station picks ${bvs} (shown ${bvsShown}); withheld ${JSON.stringify(withheld)}; facing-bet answers with a price ${priced}; sanity-gate failures ${insane}`);
ok(n >= Math.min(N, 30), `answers evaluated: ${n}`);
ok(bvsShown === 0, 'no bluff-into-a-station pick is shown (B-238)');
ok(insane === 0, `no answer fails the B-057 sanity gate after the retune (${insane})`);
times.sort((a, b) => a - b);
ok(slow.length === 0 && times[times.length >> 1] <= 1500, `median answer ${times[times.length >> 1]} ms (<= 1500), none over 6 s cold (${slow.join('; ')})`);

// ---- B-166: a 6-way river answers fast and says it was cut
{
  const pre = ['c', 'c', 'c', 'f', 'f', 'c', 'c', 'k'], chk = (k) => Array(k).fill('k');
  const { spot } = buildSpot({ heroCards: 'Kh Js', board: 'Kd 9c 4s 2h 7d', street: 'river', button: 0, acts: [...pre, ...chk(6), ...chk(6), ...chk(5)] });
  const t = Date.now(); const r = brAnswer(spot, {}); const ms = Date.now() - t;
  ok(spot.live.length === 6 && ms < 4000 && !!r.cut, `6-way river: ${ms} ms (was 11.9 s on a phone, 9 s here), labelled cut: "${r.cut}"`);
}
// ---- B-192: a free check is no longer priced far below a check-fold
{
  const ex = EXAMPLES.find(x => x.id === 'B-192');
  const { spot } = buildSpot({ ...ex, button: 0 });
  const r = brAnswer(spot, { samples: 1500, robust: false, sensitivity: false, seed: 11 });
  const ck = r.options.find(o => o.key === 'check');
  ok(ck && ck.bb >= -1, `B-192 spot: Check ${ck && ck.bb.toFixed(2)} BB (a check-fold floor is 0 from here)`);
}
// ---- B-085: cold-call guard on the vs-this-table preflop answer
{
  const PA = await import('../../js/pool-answer.js');
  const { Game } = await import('../../js/engine.js');
  const { cards } = await import('./pool-spots-lib.js');
  await PA.loadPool(8, async (p) => new Uint8Array(fs.readFileSync(new URL('../../' + p, import.meta.url))));
  const at = (opener, heroPos, h) => {
    const g = new Game({ sb: 5, bb: 10, rake: { pct: 0.05, capBB: 8 } });
    for (let i = 0; i < 8; i++) g.addPlayer({ name: 'p' + i, stack: 1000, isBot: true });
    g.button = -1; g.startHand();
    const lab = () => g.positions()[g.toAct];
    while (lab() !== opener) g.act('fold');
    g.act('raise', 25);
    while (lab() !== heroPos) g.act('fold');
    g.players[g.toAct].cards = cards(h);
    return PA.poolMixAt(g);
  };
  const a = at('UTG', 'CO', 'Jh Tc'), b = at('UTG1', 'HJ', 'Kh Jc'), c = at('MP', 'HJ', 'Ah 6c'), keep = at('UTG', 'CO', '9h 9c');
  // HEAL A-SHIP2: the 2026-12-11 re-solve (limp lock) folds these hands itself, so the guard has nothing to catch; either way the
  // table never shows a cold call of JTo / KJo / A6o vs an early open as its pick
  const playOf = (x) => x && x.mix ? 1 - (x.mix.fold || 0) : null;
  console.log('  JTo/KJo/A6o vs early open, table play share:', [a, b, c].map(x => x && (x.suspect || (playOf(x) != null ? playOf(x).toFixed(2) : 'null'))).join(' '));
  ok([a, b, c].every(x => x && ((x.suspect === 'cold-call-vs-early-open' && x.estimate && x.provenance === 'solved') || (!x.suspect && playOf(x) < 0.5))), 'JTo / KJo / A6o vs an early open: marked out of line (estimate, re-solve list), or the table folds them (re-solved file)');
  ok(keep && !keep.suspect, 'a pair vs the same open is untouched');
}
if (bad) { console.log(`\n${bad} FAILED`); process.exit(1); }
console.log('\npool-gate-test: PASS');
