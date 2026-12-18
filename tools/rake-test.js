// Rake in the postflop solver: node tools/rake-test.js
// 1. Off by default: no rake / rake pct 0 solve bit-identically to before.
// 2. River toy hand math: a bluff-catcher facing an all-in; the call's EV
//    from actionValues matches air*(P + B - rake) - nuts*B, with rake =
//    floor(min(5% of P + 2B, 6 BB)) to 0.1 BB, both JS and WASM.
// 3. Pot odds shift: an air share between the unraked and raked break-even
//    makes the call +EV without rake and -EV with it.
// 4. Equilibrium: on a river solve, the IP range calls a bet less often with
//    rake, and NashConv is reported (exploitability = NashConv / 2).
import { createSolver, comboIndex, NUM_COMBOS } from '../js/postflop/solver.js';
import { maxGainPct } from '../js/postflop/gain.js';

const C = s => s.match(/../g).map(t => '23456789TJQKA'.indexOf(t[0]) * 4 + 'shdc'.indexOf(t[1]));
const combo = s => { const [a, b] = C(s); return comboIndex(Math.min(a, b), Math.max(a, b)); };
let fail = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ok  ' : '  FAIL'} ${msg}`); if (!cond) fail++; };
const RAKE = { pct: 0.05, capBB: 6 };
const rakeOf = T => Math.floor(Math.min(T * 0.05, 6) / 0.1 + 1e-9) * 0.1;

// 1. off by default
{
  const r = () => { const w = new Float32Array(NUM_COMBOS); for (let i = 0; i < NUM_COMBOS; i += 3) w[i] = 1; return w; };
  const base = { board: C('Qh8d5c4s2h'), pot: 10, stack: 40, ranges: [r(), r()] };
  const a = createSolver(base), b = createSolver({ ...base, rake: { pct: 0, capBB: 6 } }), c = createSolver({ ...base, rake: null });
  a.step(30); b.step(30); c.step(30);
  ok(a.exploitability() === b.exploitability() && a.exploitability() === c.exploitability(), 'rake absent / pct 0 / null: identical exploitability');
  const ta = a.strategyTable([]).probs, tb = b.strategyTable([]).probs;
  let same = true; for (let i = 0; i < ta.length; i++) if (!(ta[i] === tb[i] || (ta[i] !== ta[i] && tb[i] !== tb[i]))) same = false;
  ok(same, 'identical root strategy');
}

// 2 + 3. bluff-catcher vs nuts/air facing an all-in on the river.
function callEv(airShare, rake, backend) {
  const board = C('Kd9c6s3h2c');
  const P = 10, B = 20;
  const oop = new Float32Array(NUM_COMBOS), ip = new Float32Array(NUM_COMBOS);
  oop[combo('AhKh')] = 1 - airShare; // top pair top kicker: beats the catcher
  oop[combo('8h7h')] = airShare; // air: loses
  ip[combo('KsQs')] = 1; // bluff-catcher
  const s = createSolver({ board, pot: P, stack: B, ranges: [oop, ip], start: { bets: [B, 0], toAct: 1 }, rake, backend });
  s.step(1);
  const acts = s.actionsAt([]).map(a => a.type);
  const v = s.actionValues([], combo('KsQs'));
  return { call: v[acts.indexOf('call')], fold: v[acts.indexOf('fold')], P, B };
}
for (const backend of ['js', undefined]) {
  const tag = backend || 'wasm';
  for (const air of [0.2, 0.4]) {
    const { call, P, B } = callEv(air, RAKE, backend);
    const want = air * (P + B - rakeOf(P + 2 * B)) - (1 - air) * B;
    ok(Math.abs(call - want) < 1e-6, `[${tag}] call EV air ${air}: ${call.toFixed(4)} = hand math ${want.toFixed(4)} (rake ${rakeOf(P + 2 * B).toFixed(1)} BB)`);
    const u = callEv(air, undefined, backend).call, wantU = air * (P + B) - (1 - air) * B;
    ok(Math.abs(u - wantU) < 1e-6, `[${tag}] unraked call EV air ${air}: ${u.toFixed(4)} = ${wantU.toFixed(4)}`);
  }
  // break-evens: unraked B/(P+2B) = 0.4; raked B/(P+2B-r) = 20/47.5 = 0.421
  const mid = 0.41;
  const u = callEv(mid, undefined, backend).call, r = callEv(mid, RAKE, backend).call;
  ok(u > 0 && r < 0, `[${tag}] air 41%: call +${u.toFixed(3)} BB unraked, ${r.toFixed(3)} BB raked (thin call becomes a fold)`);
}
// cap binds: P 100, B 50 -> pot 200, 5% = 10 -> capped 6
{
  const board = C('Kd9c6s3h2c');
  const oop = new Float32Array(NUM_COMBOS), ip = new Float32Array(NUM_COMBOS);
  oop[combo('8h7h')] = 1; ip[combo('KsQs')] = 1;
  const s = createSolver({ board, pot: 100, stack: 50, ranges: [oop, ip], start: { bets: [50, 0], toAct: 1 }, rake: RAKE });
  s.step(1);
  const acts = s.actionsAt([]).map(a => a.type);
  const v = s.actionValues([], combo('KsQs'));
  ok(Math.abs(v[acts.indexOf('call')] - (150 - 6)) < 1e-6, `cap: winning 200 BB pot nets 144 (6 BB cap), got ${v[acts.indexOf('call')].toFixed(3)}`);
  // fold terminal: uncalled bet not raked; OOP wins pot 100 when IP folds -> rake 5
  const ev = s.evs(); // IP plays its best (call) after 1 iter? average strategy is uniform after 1 iteration
  ok(Number.isFinite(ev[0]) && Number.isFinite(ev[1]) && ev[0] + ev[1] < 0, `non-zero-sum: evs sum ${(ev[0] + ev[1]).toFixed(3)} < 0 (the house takes rake)`);
}

// 4. equilibrium: polar river toy. OOP nuts/air bets all-in or checks; IP
//    holds a bluff-catcher. IP's calling frequency makes OOP's air
//    indifferent: c = (P - rakeFold) / (P + B - rakeFold): 50% unraked,
//    9.5 / 19.5 = 48.7% with rake (thin calls fold more often).
{
  const board = C('Kd9c6s3h2c');
  const oop = new Float32Array(NUM_COMBOS), ip = new Float32Array(NUM_COMBOS);
  oop[combo('AhKh')] = 0.5; oop[combo('8h7h')] = 0.5; ip[combo('KsQs')] = 1;
  const base = { board, pot: 10, stack: 10, ranges: [oop, ip], sizes: { bet: [], raise: [], allin: true } };
  const callFreq = (s) => {
    const bi = s.actionsAt([]).findIndex(a => a.type !== 'check');
    const acts = s.actionsAt([bi]).map(a => a.type);
    return s.strategyAt([bi], combo('KsQs'))[acts.indexOf('call')];
  };
  const a = createSolver(base), b = createSolver({ ...base, rake: RAKE });
  a.step(3000); b.step(3000);
  const fa = callFreq(a), fb = callFreq(b), want = 9.5 / 19.5;
  ok(Math.abs(fa - 0.5) < 0.01 && Math.abs(fb - want) < 0.01 && fb < fa, `polar toy: IP calls ${(fa * 100).toFixed(1)}% unraked (theory 50.0%), ${(fb * 100).toFixed(1)}% raked (theory ${(want * 100).toFixed(1)}%)`);
  const nc = b.nashConv(), ex = b.exploitability();
  ok(Math.abs(nc / 2 - ex) < 1e-9 && nc < 0.5, `NashConv ${nc.toFixed(3)}% of pot (exploitability = NashConv/2 = ${ex.toFixed(3)}%)`);
  // DECISIONS D3: the shown accuracy is the larger player's gain: between the mean and NashConv; on a lopsided early solve it is
  // well above the mean (the mean would hide it)
  const mg = maxGainPct(b); ok(mg >= ex - 1e-9 && mg <= nc + 1e-9, `larger player's gain ${mg.toFixed(3)}% sits in [mean ${ex.toFixed(3)}, NashConv ${nc.toFixed(3)}]`);
  const e = createSolver({ ...base, rake: RAKE }); e.step(5);
  const [g0, g1] = [0, 1].map(p => e.bestResponseValues()[p] - e.evs()[p]), mge = maxGainPct(e), exe = e.exploitability();
  ok(Math.abs(mge - Math.max(g0, g1) / base.pot * 100) < 1e-6 || mge >= exe, `5 iterations: larger gain ${mge.toFixed(2)}% vs mean ${exe.toFixed(2)}% (gains ${g0.toFixed(2)} / ${g1.toFixed(2)} chips)`);
}

console.log(fail ? `\n${fail} FAILED` : '\nAll rake checks passed.');
process.exit(fail ? 1 : 0);
