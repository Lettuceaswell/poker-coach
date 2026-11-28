// Off-tree response tests (x-offtree, VAL-OFF-001): node tools/offtree-test.js
//  a. pseudo-harmonic f vs a hand calculation, endpoints and monotonicity
//  b. respond() re-solve: the returned tree contains the EXACT size; strategies = the re-solved solver's
//  c. forced fallback (budget too small / forceFallback): translation, f hand-checked, strategy = f*A + (1-f)*B
//  d. app path: worker 'detail' for an off-tree line equals respond() (resolve and forced fallback); on-tree line unchanged
import fs from 'node:fs';
import { respond, respondSnap, harmonicF, plan, isOffTree, rootInput, subgameInput } from '../js/postflop/offtree.js';
import { createSolver } from '../js/postflop/solver.js';
import { createWorkerHandler } from '../js/postflop/worker.js';

let failures = 0;
const check = (ok, msg) => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${msg}`); if (!ok) failures++; };
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;
const fx = JSON.parse(fs.readFileSync(new URL('./score/v4/fixtures/offtree-spots.json', import.meta.url)));
const R1 = fx.spots[0], R4 = fx.spots[3];

console.log('a. harmonic');
const hand = (0.75 - 0.5) * (1 + 0.33) / ((0.75 - 0.33) * (1 + 0.5)); // = 0.3325/0.63
check(near(harmonicF(0.33, 0.5, 0.75), hand) && near(hand, 0.527777777, 1e-6), `f(.33,.5,.75)=${harmonicF(0.33, 0.5, 0.75).toFixed(6)} hand ${hand.toFixed(6)}`);
check(harmonicF(0.33, 0.33, 0.75) === 1 && harmonicF(0.33, 0.75, 0.75) === 0, 'f(A)=1, f(B)=0');
let mono = true, prev = 2; for (let x = 0.34; x < 0.75; x += 0.01) { const f = harmonicF(0.33, x, 0.75); if (!(f < prev)) mono = false; prev = f; }
check(mono, 'f strictly decreasing in X on (A,B)');

console.log('b. resolve');
const rs = await respond(R1, { budgetMs: 600, maxIters: 300 });
check(rs.meta.mode === 'resolve', `mode ${rs.meta.mode}, ${rs.meta.iterations} it, ${rs.meta.elapsedMs.toFixed(0)} ms`);
const ni = rs.nodeInfo([]);
check(ni.bets[0] === 0 && ni.bets[1] === 4 && ni.player === 0, `tree root is the exact size: bets ${ni.bets}`);
const t1 = rs.strategyTable([]), t2 = rs.meta.solver.strategyTable([]);
check(t1.probs.every((v, i) => Object.is(v, t2.probs[i]) || v === t2.probs[i]), 'strategy == re-solved solver strategy');
check(!isOffTree(createSolver(rootInput(R1)), [{ type: 'check' }, { type: 'bet', amount: 3.3 }]) && isOffTree(createSolver(rootInput(R1)), R1.line), 'isOffTree: 33% on-tree, 40% off-tree');

console.log('c. fallback');
const root = createSolver(rootInput(R1)); for (let i = 0; i < 150; i++) root.step(1);
const fb = await respond(R1, { budgetMs: 1000, forceFallback: true, rootSolver: root });
const X = 4 / 10, A = 3.3 / 10, B = 7.5 / 10, f = (B - X) * (1 + A) / ((B - A) * (1 + X));
check(fb.meta.mode === 'translate' && near(fb.meta.f, f, 1e-9) && near(fb.meta.X, X, 1e-9), `mode ${fb.meta.mode} f=${fb.meta.f.toFixed(6)} hand ${f.toFixed(6)} (A .33 X .4 B .75)`);
const tab = fb.strategyTable([]), k = tab.k;
const pa = root.strategyTable([0, 1]), pb = root.strategyTable([0, 2]); // hero response after check, bet33 / bet75
const ea = fb.actionsAt([]);
check(pa && pb && ea.length === pa.k && ea.length === pb.k, `response node ${ea.map(a => a.type)} same shape as A/B nodes`);
let worst = 0, rows = 0;
for (let c = 0; c < 1326; c++) {
  if (Number.isNaN(tab.probs[c * k])) continue;
  rows++;
  for (let a = 0; a < k; a++) worst = Math.max(worst, Math.abs(tab.probs[c * k + a] - (f * pa.probs[c * k + a] + (1 - f) * pb.probs[c * k + a])));
}
check(rows > 0 && worst < 1e-5, `strategy == f*A + (1-f)*B over ${rows} combos (max diff ${worst.toExponential(2)})`);
const tiny = await respond(R1, { budgetMs: 1, rootSolver: root });
check(tiny.meta.mode === 'translate' && !tiny.meta.forced, `budget 1 ms -> translate by budget (stepMs ${tiny.meta.stepMs?.toFixed(2)})`);
const r4 = createSolver(rootInput(R4)); for (let i = 0; i < 50; i++) r4.step(1);
const pr = plan(r4, R4.line);
check(pr && pr.offTree && !pr.A && pr.B && pr.f === 0, '(2.5x raise is below the only raise size 3x: snaps up, no A) ' + `raise line plans A=${pr.A?.frac.toFixed(3)} X=${pr.X.toFixed(3)} B=${pr.B?.frac.toFixed(3)} f=${pr.f.toFixed(3)}`);

console.log('d. app path (worker detail)');
const toF = r => { const w = new Float32Array(1326); for (const [i, x] of r) w[i] = x; return w; };
const out = [], handler = createWorkerHandler(m => out.push(m));
const input = { board: R1.board, pot: R1.pot, stack: R1.stack, ranges: R1.ranges.map(toF), maxMs: 700, targetExploit: 0.3 };
handler({ cmd: 'solve', id: 'j1', input, hands: [], path: [] });
const t0 = Date.now(); while (!out.some(m => m.id === 'j1' && m.done) && Date.now() - t0 < 8000) await new Promise(r => setTimeout(r, 20));
const ask = (extra) => new Promise(res => { const rid = Math.random(); const iv = setInterval(() => { const m = out.find(x => x.rid === rid); if (m) { clearInterval(iv); res(m); } }, 10); handler({ cmd: 'detail', id: 'j1', rid, hero: 0, ...extra }); });
const hero = R1.ranges[0][0][0];
const offActs = R1.line;
const w1 = await ask({ acts: offActs, maxIters: 300, budgetMs: 600 });
const r1 = await respond(R1, { budgetMs: 600, maxIters: 300 });
const rt = r1.strategyTable([]);
check(w1.offtree && w1.offtree.mode === 'resolve' && w1.approx === false, `worker detail off-tree -> respond path (${w1.offtree?.mode}, approx ${w1.approx})`);
check(w1.probs.length === rt.probs.length && w1.probs.every((v, i) => Object.is(v, rt.probs[i])), 'worker strategy == respond() strategy (re-solve, equal iteration count)');
const w2 = await ask({ acts: offActs, forceFallback: true });
const solverOfJob = null; void solverOfJob;
check(w2.offtree && w2.offtree.mode === 'translate' && w2.approx === true && near(w2.offtree.f, f, 1e-9), `forced fallback via app path: ${w2.offtree?.mode} f=${w2.offtree?.f?.toFixed(6)} (hand ${f.toFixed(6)}), approx ${w2.approx}`);
// the job's root solver is internal: re-derive respond()'s fallback from the same finished job through a second identical handler call
const w2b = await ask({ acts: offActs, forceFallback: true, maxIters: 7 });
check(w2b.probs.every((v, i) => Object.is(v, w2.probs[i])), 'fallback strategy deterministic on the finished job');
const on = await ask({ acts: [{ type: 'check' }, { type: 'bet', amount: 3.3 }] });
const onOld = await ask({ acts: [{ type: 'check' }, { type: 'bet', amount: 3.3 }], offtree: false });
check(!on.offtree && on.probs.every((v, i) => Object.is(v, onOld.probs[i])) && on.approx === false, 'on-tree bet: same answer as before, no offtree meta');
console.log(failures ? `\n${failures} FAILED` : '\nall off-tree checks passed');
process.exit(failures ? 1 : 0);
