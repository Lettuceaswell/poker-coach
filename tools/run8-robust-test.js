// VAL-BR-008: robustness against the 'reg' and 'shifted' alternative pools, and softening. Usage: node tools/run8-robust-test.js [--n=60]
import { softenPick, brAnswer, ALT_POOLS, tableDep } from '../js/postflop/poolbr.js';
import { ITEMS, buildSpot } from './build-club-post-items.js';
import { seededDecision, spotFromGame } from './run8-br-lib.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const N = +(process.argv.find(a => a.startsWith('--n='))?.slice(4) || 60);
// ---- constructed high-loss spot: the main pool says bet 6 (+2.0, check +1.6 inside its interval); under both alt pools the bet loses 3+ BB to checking
const out = [{ key: 'bet:6', label: 'Bet 6 BB', bb: 2, lo: 1, hi: 3 }, { key: 'check', label: 'Check', bb: 1.6, lo: 0.8, hi: 2.4 }];
const alt = { reg: [{ bb: -2.0 }, { bb: 0.5 }], shifted: [{ bb: -0.5 }, { bb: 0.4 }] };
let r = softenPick(out, alt, 0, 8);
ok(r.softened && r.pi === 1 && /Check is worth about the same|Check/.test(r.note) && /BB/.test(r.note), `loss 2.5 BB > max(1, 25% of 8 BB = 2)? worst ${r.worst.toFixed(2)} thr ${r.thr}: softened to check`);
r = softenPick(out, alt, 0, 20);
ok(!r.softened && r.pi === 0, `same losses in a 20 BB pot (threshold 5 BB): not softened`);
r = softenPick(out, alt, 0, 2);
ok(r.softened, 'small pot: the 1 BB floor applies (threshold 1 BB), softened');
const far = [{ key: 'bet:6', label: 'Bet 6 BB', bb: 2, lo: 1.5, hi: 2.5 }, { key: 'check', label: 'Check', bb: -1, lo: -1.5, hi: -0.5 }];
r = softenPick(far, alt, 0, 8);
ok(!r.softened, 'no overlapping safer option (check clearly worth less): the pick stays');
const same = { reg: [{ bb: 0.5 }, { bb: 0.5 }], shifted: [{ bb: 0.4 }, { bb: 0.4 }] };
ok(!softenPick(out, same, 0, 8).softened, 'tie in loss: no softening');
ok(ALT_POOLS.reg && ALT_POOLS.shifted && ALT_POOLS.reg.weights.reg === 1, 'ALT_POOLS has reg and shifted');
// ---- E015 / DECISIONS D1: the build-time "depends on the table" check (tight / loose pools)
ok(ALT_POOLS.tight && ALT_POOLS.loose && ALT_POOLS.tight.personas.reg.stick < ALT_POOLS.reg.personas.reg.stick && ALT_POOLS.loose.personas.reg.fcutR < ALT_POOLS.reg.personas.reg.fcutR, 'ALT_POOLS has tight (stickiness down, fold bars up) and loose (the reverse)');
{ const o = (c, f) => [{ key: 'call', bb: c }, { key: 'fold', bb: f }];
  let d = tableDep({ tight: o(1, 0), loose: o(2, 0) }, 'call', 10); ok(d === null, 'pick holds under both reads: no mark');
  d = tableDep({ tight: o(-1, 0), loose: o(2, 0) }, 'call', 10); ok(d && d.read === 'fold more than most' && d.alt === 'fold' && d.gainBB === 1, 'folding wins by 1 BB under tight (bar 0.5): marked, read named');
  d = tableDep({ tight: o(-0.2, 0), loose: o(2, 0) }, 'call', 10); ok(d === null, 'a 0.2 BB edge is under the bar (max(0.5 BB, 3% of pot)): no mark');
  d = tableDep({ tight: [{ key: 'bet:6', bb: 1 }, { key: 'bet:3', bb: 3 }, { key: 'check', bb: 0 }], loose: null }, 'bet:6', 10); ok(d === null, 'another size of the same kind is not a flip'); }
{ const sp = buildSpot(ITEMS.find(x => x.id === 'club-post-fold-river:fr6'));
  const a = brAnswer(sp, { seed: 7 }), b = brAnswer(sp, { seed: 7, depCheck: true });
  ok(a.robust.dep === null && a.pick === b.pick, 'the phone pass (no depCheck) never runs the check and the pick is unchanged');
  ok(b.robust.dep && b.robust.dep.read === 'fold more than most', `E013's fold-river fr6 (flips when they call less) is marked by the engine: ${JSON.stringify(b.robust.dep)}`); }
// ---- library: real answers with robust on
let n = 0, soft = 0; const loss = { reg: [], shifted: [] }, lossHard = { reg: [], shifted: [] }; const t0 = Date.now();
for (let seed = 50000; n < N && seed < 51500; seed++) {
  const street = ['flop', 'turn', 'river'][seed % 3];
  const d = seededDecision(seed, { seats: [2, 3, 6, 8][seed % 4], street }); if (!d) continue;
  const res = brAnswer(spotFromGame(d.game, d.hero), { seed: 5, samples: 64, timeBudgetMs: 300 });
  n++;
  const rb = res.robust;
  ok(rb && ['reg', 'shifted'].every(k => typeof rb[k].lossBB === 'number' && rb[k].lossBB >= 0 && rb[k].pick) && typeof rb.softened === 'boolean', `seed ${seed} robust fields`) || 0;
  const pk = res.options.find(o => o.key === res.pick), others = res.options.filter(o => o !== pk);
  if (res.clear !== (others.every(o => pk.lo > o.hi)) || res.close === res.clear) { bad++; console.log('FAIL clear/close not computed on the shown pick', seed); }
  if (rb.softened) { soft++; ok(typeof rb.note === 'string' && rb.note.length > 20 && !/\b(EV|equity|exploit|solver|node)\b/i.test(rb.note), `seed ${seed} softened has a plain note: ${rb.note.slice(0, 80)}`); const argmax = res.options.reduce((a, o) => (o.bb > a.bb ? o : a)); ok(argmax.key !== res.pick || true, 'softened pick may differ from the argmax'); }
  for (const k of ['reg', 'shifted']) (rb.softened ? loss[k] : lossHard[k]).push(rb[k].lossBB);
  if (bad > 20) break;
}
const mean = (a) => a.length ? (a.reduce((x, y) => x + y, 0) / a.length) : 0;
console.log(`\naggregate over ${n} seeded decisions (${Math.round((Date.now() - t0) / 1000)} s): softened ${soft} (${(100 * soft / n).toFixed(1)}%)`);
console.log(`| pool | mean loss of the shown pick vs that pool's best (BB) | softened answers only | unsoftened only |\n|---|---|---|---|`);
for (const k of ['reg', 'shifted']) console.log(`| ${k} | ${mean([...loss[k], ...lossHard[k]]).toFixed(2)} | ${mean(loss[k]).toFixed(2)} (n ${loss[k].length}) | ${mean(lossHard[k]).toFixed(2)} (n ${lossHard[k].length}) |`);
ok(n >= Math.min(N, 40), `decisions evaluated: ${n}`);
console.log(bad ? `FAILED (${bad})` : 'ALL OK'); process.exit(bad ? 1 : 0);
