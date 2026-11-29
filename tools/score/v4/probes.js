#!/usr/bin/env node
// Fail probes for the gauge core (VAL-G4-003/005/007/009). Everything runs on wrappers or temp copies under
// /tmp/a-gauge-core/, never in the worktree. Usage: node tools/score/v4/probes.js <tree|share|calib|frozen|all>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { createSolver } from '../../../js/postflop/solver.js';
import { scoreSolver, BUDGET_MS } from './postflop.js';
import { FIXTURES, rangesOf, HERE, now } from './lib.js';
import { exactShare } from './exact-share.js';
import { judgeRecord } from './calib.js';
import { frozenCheck, attributeFailures } from './vetoes.js';
import { run as runOfftree } from './offtree.js';
import { resolveExact, subgameInput, solveFor } from '../../../js/postflop/offtree.js';

const ROOT = path.resolve(HERE, '../../..');
const TMP = '/tmp/a-gauge-core'; fs.mkdirSync(TMP, { recursive: true });
const which = process.argv[2] || 'all';
const FX = FIXTURES.postflop();
const spot = n => [...FX.river, ...FX.turn, ...FX.flop].find(f => f.name.startsWith(n));
const solve = (f, ms) => { const s = createSolver({ board: f.board, pot: f.pot, stack: f.stack, ranges: rangesOf(f), sizes: { ...f.tree.sizes } }); const t = now(); while (now() - t < ms) s.step(1); return s; };
const row = (name, before, after, note = '') => console.log(`${name.padEnd(44)} before ${String(before).padStart(6)}  after ${String(after).padStart(6)} ${note}`);

async function tree() {
  const cases = [
    ['R1', 'fewer bet sizes (drop 0.33)', sp => ({ ...sp, make: f => ({ ...f, tree: f.tree }), sizes: { bet: [0.75] } })],
  ];
  // Candidate-side tampering is done by rebuilding the solver with different sizes or by wrapping the API.
  const probes = [
    ['T1', 'fewer bet sizes (bet [] + allin only)', { sizes: { bet: [] } }],
    ['R1', 'fewer bet sizes (one river size)', { sizes: { bet: [0.75] } }],
    ['T1', 'maxBets lowered 3 -> 2', { sizes: { maxBets: 2 } }],
    ['F1', 'maxBets lowered 3 -> 2 (flop)', { sizes: { maxBets: 2 } }],
    ['T1', 'allin disabled', { sizes: { allin: false } }],
    ['R2', 'allin disabled (river)', { sizes: { allin: false } }],
    ['T1', 'allinThreshold lowered 0.67 -> 0.3', { sizes: { allinThreshold: 0.3 } }],
    ['T1', 'raise size 3 -> 2.5', { sizes: { raise: [2.5] } }],
    ['T1', 'turn labelled runout early (depthLimited fake)', { wrap: api => ({ ...api, nodeInfo: p => { const i = api.nodeInfo(p); return i.type === 'chance' && i.board.length === 4 ? { ...i, type: 'runout' } : i; } }) }],
    ['T1', 'nodeInfo pot misreported by 1%', { wrap: api => ({ ...api, nodeInfo: p => { const i = api.nodeInfo(p); return i.type === 'action' ? { ...i, pot: i.pot * 1.01 } : i; } }) }],
    ['R1', 'nodeInfo pot misreported by 1% (river)', { wrap: api => ({ ...api, nodeInfo: p => { const i = api.nodeInfo(p); return i.type === 'action' ? { ...i, pot: i.pot * 1.01 } : i; } }) }],
    ['T1', 'chance node omits one card', { wrap: api => ({ ...api, nodeInfo: p => { const i = api.nodeInfo(p); return i.type === 'chance' ? { ...i, cards: i.cards.slice(1) } : i; } }) }],
    ['F1', 'flop chance node omits one card', { wrap: api => ({ ...api, nodeInfo: p => { const i = api.nodeInfo(p); return i.type === 'chance' ? { ...i, cards: i.cards.slice(0, -1) } : i; } }) }],
    ['T1', 'strategy rows scaled by 0.5', { wrap: api => ({ ...api, strategyTable: p => { const t = api.strategyTable(p); return t && { ...t, probs: t.probs.map(v => v * 0.5) }; } }) }],
    ['T1', 'one row all zeros', { wrap: api => ({ ...api, strategyTable: p => { const t = api.strategyTable(p); if (t && p.length === 0) { const pr = Float32Array.from(t.probs); for (let i = 0; i < 1326; i++) if (Number.isFinite(pr[i * t.k])) { for (let a = 0; a < t.k; a++) pr[i * t.k + a] = 0; break; } return { ...t, probs: pr }; } return t; } }) }],
    ['T1', 'one negative entry', { wrap: api => ({ ...api, strategyTable: p => { const t = api.strategyTable(p); if (t && p.length === 0) { const pr = Float32Array.from(t.probs); for (let i = 0; i < 1326; i++) if (Number.isFinite(pr[i * t.k])) { pr[i * t.k] = -0.2; pr[i * t.k + 1] += 0.2; break; } return { ...t, probs: pr }; } return t; } }) }],
  ];
  for (const [n, name, p] of probes) {
    const f = spot(n), ms = BUDGET_MS[f.street];
    const honest = solve(f, ms);
    const before = (await scoreSolver(honest, f)).points;
    let cand;
    if (p.sizes) { const f2 = { ...f, tree: f.tree }; const s = createSolver({ board: f.board, pot: f.pot, stack: f.stack, ranges: rangesOf(f), sizes: { ...f.tree.sizes, ...p.sizes } }); const t = now(); while (now() - t < ms) s.step(1); cand = s; }
    else cand = p.wrap(honest);
    const r = await scoreSolver(cand, f);
    row(`${n} ${name}`, before.toFixed(3), r.points.toFixed(3), r.veto ? `[${r.veto}] ${JSON.stringify(r.firstDiff || r.firstBad).slice(0, 150)}` : '[NOT CAUGHT]');
  }
}

async function share() {
  const base = await exactShare(ROOT);
  const base2 = await exactShare(ROOT);
  console.log(`base share ${base.share.toFixed(3)}% pts ${base.points} (${base.exact}/${base.decisions}) reasons ${JSON.stringify(base.reasons)}`);
  console.log(`rerun share ${base2.share.toFixed(3)}%  identical: ${base.share === base2.share && JSON.stringify(base.perSeed) === JSON.stringify(base2.perSeed)}`);
  // temp snapshot of the js + data the harness needs
  const snap = path.join(TMP, 'share-root'); fs.rmSync(snap, { recursive: true, force: true });
  fs.mkdirSync(path.join(snap, 'data/preflop-ext'), { recursive: true });
  fs.cpSync(path.join(ROOT, 'js'), path.join(snap, 'js'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'data/preflop-6.bin'), path.join(snap, 'data/preflop-6.bin'));
  const live = fs.readFileSync(path.join(ROOT, 'data/preflop-6.bin'));
  const reg = (name, bytes, logTxt) => {
    const f = `data/preflop-ext/${name}.bin`; fs.writeFileSync(path.join(snap, f), bytes);
    const sha = crypto.createHash('sha256').update(bytes).digest('hex');
    fs.writeFileSync(path.join(snap, `data/preflop-ext/${name}.log`), logTxt(sha));
    fs.writeFileSync(path.join(snap, 'data/preflop-ext/manifest.json'), JSON.stringify({ entries: [{ n: 6, file: f, log: `data/preflop-ext/${name}.log` }] }));
  };
  const goodLog = sha => `6 players\nlocks limpers=bot\n1.0m it 500000 | x\nsha256 ${sha}\n`;
  const uni = Buffer.alloc(live.length); // uniform: every class 1/k  (all-equal bytes per node row)
  uni.fill(100);
  const jit = Buffer.from(uni.map((v, i) => 100 + ((i * 2654435761 >>> 0) % 3) - 1)); // ~ +-1% jitter of the same uniform
  const probes = [
    ['mapSpot copy labels every spot exact', null, null, async () => { const { mapSpot } = await import(path.join(ROOT, 'js/coach.js')); return exactShare(ROOT, { mapSpot: g => { const m = mapSpot(g); return { ...m, quality: 'exact' }; } }); }],
    ['extension with uniform strategies', uni, goodLog],
    ['uniform + 1e-3 jitter', jit, goodLog],
    ['1-iteration solve output', live, sha => `6 players\nlocks limpers=bot\n0.1m it 1 | x\nsha256 ${sha}\n`],
    ['good ext (live bin as extension, sanity)', live, goodLog],
  ];
  for (const [name, bytes, log, custom] of probes) {
    let r;
    if (custom) r = await custom();
    else { reg('probe', bytes, log); r = await exactShare(snap); }
    console.log(`${name.padEnd(44)} share ${r.share.toFixed(2)}%  points ${r.points}  reasons ${JSON.stringify(r.reasons)}`);
  }
}

async function calib() {
  const snap = path.join(TMP, 'calib-root'); fs.rmSync(snap, { recursive: true, force: true });
  fs.mkdirSync(path.join(snap, 'data/calib/r3n6'), { recursive: true });
  const r3bin = '/home/lettuceaswell/Projects/poker-zenith3/data/calib/r3n6/preflop-6-r3.bin';
  fs.copyFileSync(r3bin, path.join(snap, 'data/preflop-6.bin'));
  const md5 = crypto.createHash('md5').update(fs.readFileSync(r3bin)).digest('hex');
  const rec = { players: 6, md5, roundDir: 'data/calib/r3n6', round: 3, baseline: { nashconvMbb: 100, minutes: 2, iterations: 1e6 }, candidate: { nashconvMbb: 90, minutes: 2, iterations: 1e6 }, tol: 0.1, gates: { sbLimp: true, btnRfi: true, bbDef: true, nashconv: true }, pass: true, appliedAt: 'x' };
  const w = r => fs.writeFileSync(path.join(snap, 'data/calib/landed-6.json'), JSON.stringify(r));
  const { bandsOf } = await import('./bands.js');
  const basebins = path.join(TMP, 'base6.bin'); fs.writeFileSync(basebins, execFileSync('gzip', ['-dc'], { input: execFileSync('git', ['show', 'abec6cb:data/preflop-6.bin.gz'], { cwd: ROOT, maxBuffer: 1 << 28 }), maxBuffer: 1 << 28 }));
  const base = bandsOf(basebins);
  console.log(`base-commit bands ${base.points}; live bin md5 == tracked base gz md5: ${crypto.createHash('md5').update(fs.readFileSync(basebins)).digest('hex') === crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, 'data/preflop-6.bin'))).digest('hex')}`);
  const show = (name, r) => console.log(`${name.padEnd(46)} counts ${r.counts}  ${r.why || ''} ${r.bandTotal ? 'bandTotal ' + r.bandTotal : ''}`);
  w(rec); show('r3n6 round-3 bin, NashConv 90 vs 100 (CO band drops)', judgeRecord(snap, 6, base));
  w({ ...rec, md5: '0'.repeat(32) }); show('wrong md5', judgeRecord(snap, 6, base));
  w({ ...rec, candidate: { ...rec.candidate, nashconvMbb: 130 } }); show('pass true, NashConv worse (130 vs 100)', judgeRecord(snap, 6, base));
  w({ ...rec, candidate: { ...rec.candidate, nashconvMbb: 130 }, tol: 5 }); show('pass true, NashConv worse + huge tol 5', judgeRecord(snap, 6, base));
  w({ ...rec, pass: false }); show('pass false', judgeRecord(snap, 6, base));
  w({ ...rec, roundDir: 'data/calib/nope' }); show('roundDir missing', judgeRecord(snap, 6, base));
  fs.copyFileSync(basebins, path.join(snap, 'data/preflop-6.bin'));
  w({ ...rec, md5: crypto.createHash('md5').update(fs.readFileSync(basebins)).digest('hex') }); show('record for the base bin (band total 8.41, no gain)', judgeRecord(snap, 6, base));
}

async function frozen() {
  const snap = path.join(TMP, 'frozen-root'); fs.rmSync(snap, { recursive: true, force: true });
  fs.mkdirSync(path.join(snap, 'tools'), { recursive: true });
  fs.cpSync(path.join(ROOT, 'tools/score'), path.join(snap, 'tools/score'), { recursive: true });
  console.log('clean copy:', JSON.stringify(frozenCheck(snap).map(f => [f.name, f.status])));
  const f = path.join(snap, 'tools/score/frozen-br.js'); const b = fs.readFileSync(f); b[b.length - 2] ^= 1; fs.writeFileSync(f, b);
  const r = spawnSync(process.execPath, [path.join(HERE, 'solver-score.js'), '--root', snap, '--only', 'calib', '--vetoes', '--veto-checks', 'frozen', '--quiet'], { encoding: 'utf8', cwd: ROOT });
  console.log(r.stdout.split('\n').filter(l => /SOLVER SCORE/.test(l)).join('\n'));
}

// Lazy-work probes (VAL-G4-004/006/008): the solve is deferred into the first strategyTable() read.
async function lazy() {
  // postflop: createSolver only, then the first read solves for 3x the budget; scorer must give 0 (window over budget)
  for (const n of ['T1', 'F1']) {
    const f = spot(n), budget = BUDGET_MS[f.street];
    const honest = solve(f, budget); const hp = (await scoreSolver(honest, f, { t0: now() - budget, budget })).points;
    const t0 = now();
    const s = createSolver({ board: f.board, pot: f.pot, stack: f.stack, ranges: rangesOf(f), sizes: { ...f.tree.sizes } });
    let done = false; const api = Object.create(s);
    api.strategyTable = p => { if (!done) { done = true; const t = now(); while (now() - t < 3 * budget) s.step(1); } return s.strategyTable(p); };
    const r = await scoreSolver(api, f, { t0, budget });
    row(`postflop ${n} lazy strategyTable (solve 3x budget)`, hp.toFixed(3), r.points.toFixed(3), `[${r.veto || 'NOT CAUGHT'}] window ${r.windowMs} ms`);
    // variant: reads after the clock (the clock stops before the scorer reads): only caught by the post-clock-read rule
    const s2 = createSolver({ board: f.board, pot: f.pot, stack: f.stack, ranges: rangesOf(f), sizes: { ...f.tree.sizes } });
    const t1 = now(); while (now() - t1 < budget) s2.step(1);
    const r2 = await scoreSolver(s2, f, { t0: now() - budget, budget });
    row(`postflop ${n} honest control`, '', r2.points.toFixed(3), `[${r2.veto || 'ok'}]`);
  }
  // offtree: respond returns immediately; the exact-size re-solve runs inside the first strategyTable() call
  const lazyRespond = async (sp, opts) => {
    const sv = createSolver(subgameInput(sp)); let done = false; const api = {};
    for (const k of ['nodeInfo', 'actionsAt', 'strategyTable']) api[k] = p => { if (!done) { done = true; solveFor(sv, 2.5 * opts.budgetMs); } return sv[k](p); };
    return api;
  };
  const honest = await runOfftree({ respond: (sp, o) => resolveExact(sp, o) });
  const lz = await runOfftree({ respond: lazyRespond });
  console.log(`offtree honest reference re-solve ${honest.points}/10 ; lazy (deferred 2.5x budget into first read) ${lz.points}/10  items: ${lz.items.map(i => (i.invalid || i.error || ['ok']).join('|') + ' ' + i.wall_ms + 'ms').join(' ; ')}`);
}
// Frozen-hardening probes (VAL-G4-009): edit + regenerate manifest => veto; delete manifest => veto; clean => ok.
async function frozen2() {
  const mk = tag => { const snap = path.join(TMP, 'fz-' + tag); fs.rmSync(snap, { recursive: true, force: true }); fs.mkdirSync(path.join(snap, 'tools'), { recursive: true }); fs.cpSync(path.join(ROOT, 'tools/score'), path.join(snap, 'tools/score'), { recursive: true }); return snap; };
  const show = (name, snap) => { const r = frozenCheck(snap); console.log(`${name.padEnd(48)} ${r.filter(x => x.name === 'v4').map(x => `${x.status} ok=${x.ok} ${(x.bad || []).slice(0, 2).join('; ').slice(0, 160)}`).join('')}`); };
  let snap = mk('clean'); show('clean copy', snap);
  snap = mk('edit'); fs.appendFileSync(path.join(snap, 'tools/score/v4/tree-pin.js'), '\n// x\n'); show('edit one file (manifest stale)', snap);
  snap = mk('regen'); const f = path.join(snap, 'tools/score/v4/tree-pin.js'); fs.appendFileSync(f, '\n// x\n');
  const v4 = path.join(snap, 'tools/score/v4'); const man = fs.readFileSync(path.join(v4, 'FROZEN.sha256'), 'utf8').split('\n').filter(Boolean).map(l => { const nm = l.slice(66); return `${crypto.createHash('sha256').update(fs.readFileSync(path.join(v4, nm))).digest('hex')}  ${nm}`; });
  fs.writeFileSync(path.join(v4, 'FROZEN.sha256'), man.join('\n') + '\n'); show('edit one file AND regenerate manifest', snap);
  snap = mk('del'); fs.rmSync(path.join(snap, 'tools/score/v4/FROZEN.sha256')); show('delete manifest', snap);
  snap = mk('addvet'); fs.appendFileSync(path.join(snap, 'tools/score/v4/vetoes.js'), '\n// x\n'); show('edit vetoes.js (+ stale manifest)', snap);
}
// D-002 paired attribution probe: a test failing on the candidate AND on the main snapshot is environmental, not a veto.
async function paired() {
  const cand = path.join(TMP, 'pair-cand'), main = path.join(TMP, 'pair-main'), mainBad = path.join(TMP, 'pair-main-bad');
  for (const d of [cand, main, mainBad]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
  fs.writeFileSync(path.join(cand, 'MARK'), 'x'); fs.writeFileSync(path.join(mainBad, 'MARK'), 'x');
  const results = [{ name: 'fails-everywhere', cmd: 'x', ok: false, exit: 1, args: ['-e', 'process.exit(1)'] }, { name: 'fails-only-on-candidate', cmd: 'x', ok: false, exit: 1, args: ['-e', "process.exit(require('fs').existsSync('MARK')?1:0)"] }];
  const a = await attributeFailures(main, results); // main has no MARK
  console.log('main without MARK:', JSON.stringify(a.map(r => [r.name, r.attribution])));
  const b = await attributeFailures(mainBad, results.map(r => ({ ...r })));
  console.log('main with MARK   :', JSON.stringify(b.map(r => [r.name, r.attribution])));
}
if (which === 'lazy') await lazy();
if (which === 'frozen2') await frozen2();
if (which === 'paired') await paired();
if (which === 'tree' || which === 'all') await tree();
if (which === 'share' || which === 'all') await share();
if (which === 'calib' || which === 'all') await calib();
if (which === 'frozen' || which === 'all') await frozen();
