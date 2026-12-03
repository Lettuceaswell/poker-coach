// Soundness (30): exactness 10, directions 8, paired sim 8, robustness 4. Engine reached ONLY through the HOOKS API (brAnswer/spotFromGame/ALT_POOLS).
import path from 'node:path';
import { workerPool, exists, here, mean, sd, clamp01, round, log } from '../lib.js';
import { toySpots } from '../toy.js';
import { brute } from '../brute.js';
import { cards } from '../claims.js';
import { CLAIMS, selfCheck } from '../claims.js';
export const MAX = 30;
export const LIVE_BUDGET_MS = 1500;      // engine budget for exactness + directions (the live per-answer budget)
export const SIM_BUDGET_MS = 500;        // engine budget per answer inside the paired sim
export const EXACT = { tol: 0.15, bias: 0.05, passShare: 0.95 };
export const SIM = { seeds: [8820000, 8830000], handsPerSeed: 8000, robustSeeds: { reg: [8840000, 8850000], shifted: [8860000, 8870000] }, robustHands: 3000, chunk: 250, ciZ: 1.96 };
const SUBS = { exactness: 10, directions: 8, paired: 8, robustness: 4 };

function closedForms() { // re-check the oracle against the 4 hand-computed spots before trusting it (same numbers as tools/run8-brute-test.js)
  const board = cards('Kd 8c 4s 2h 9d'), base = { street: 'river', board, heroSeat: 0, bb: 10, sb: 5, rake: { pct: .05, capBB: 8 }, reads: {}, stacks: { 0: 90, 1: 90, 2: 90 } };
  const nuts = cards('Ks Kh'), air = cards('Qs Jc'), catcher = cards('Qd Qh'), nutsV = cards('Ac Ad');
  const s1 = { ...base, hero: nuts, pot: 200, toCall: 0, currentBet: 0, raiseCount: 0, live: [0, 1], history: [] };
  const s2 = { ...base, hero: catcher, pot: 300, toCall: 100, currentBet: 100, raiseCount: 1, live: [1, 0], history: [{ street: 'river', seat: 1, type: 'raise', amount: 100 }] };
  const r2 = { 1: [{ cards: nutsV, w: 1 }, { cards: cards('Js Tc'), w: 1 }] };
  const chk = [brute(s1, 'bet:10', { 1: [{ cards: air, w: 1 }] }, () => [{ type: 'call', p: .5 }, { type: 'fold', p: .5 }]) - 23.5,
    brute(s2, 'call', r2, () => [{ type: 'check', p: 1 }]) - 9,
    brute({ ...s1, hero: catcher }, 'bet:10', r2, (v) => (v.cards[0] === nutsV[0] ? [{ type: 'raise', to: 300, p: 1 }] : [{ type: 'fold', p: 1 }])) - 4.5,
    brute({ ...s1, live: [0, 1, 2] }, 'bet:10', { 1: [{ cards: air, w: 1 }], 2: [{ cards: cards('Td 6c'), w: 1 }] }, () => [{ type: 'call', p: .5 }, { type: 'fold', p: .5 }]) - 28.125];
  return chk.every(x => Math.abs(x) < 1e-9);
}

export async function exactness(pool) {
  if (!closedForms()) return { points: 0, max: SUBS.exactness, raw: 'oracle failed its closed-form check', note: 'brute.js disagrees with a hand-computed spot' };
  const { makePolicy } = await import('../toy.js'); const spots = toySpots();
  const res = await Promise.all(spots.map((t, i) => pool.run({ spot: t.spot, toy: { policySpec: t.policySpec, ranges: t.ranges }, opts: { seed: 8800000 + i, timeBudgetMs: LIVE_BUDGET_MS } }).then(r => ({ r }), e => ({ e: e.message }))));
  let nOpt = 0, nPass = 0, unanswered = 0; const errs = [], rows = []; let pickApplicable = 0, pickAgree = 0; const signed = []; let contSpots = 0, firstErr = null;
  spots.forEach((t, i) => {
    const o = res[i]; if (o.e) { unanswered++; firstErr = firstErr || o.e; return; }
    const pol = makePolicy(t.policySpec), vals = {}; let pass = 0;
    for (const op of o.r.options) {
      let bv; try { bv = brute(t.spot, op.key, t.ranges, pol); } catch (e) { errs.push(`${t.id} ${op.key}: ${e.message}`); continue; }
      vals[op.key] = bv; const err = op.bb - bv; signed.push(err); nOpt++;
      const ok = Math.abs(err) <= EXACT.tol && bv >= op.lo - 1e-9 && bv <= op.hi + 1e-9; if (ok) { nPass++; pass++; }
    }
    const ks = Object.keys(vals).sort((a, b) => vals[b] - vals[a]);
    if (ks.length >= 2) { const pickOpt = o.r.options.find(x => x.key === o.r.pick), width = pickOpt ? pickOpt.hi - pickOpt.lo : 0;
      if (vals[ks[0]] - vals[ks[1]] > width) { pickApplicable++; if (o.r.pick === ks[0]) pickAgree++; } }
    if (/raise|first-raise|facing/.test(t.kind)) contSpots++;
    rows.push({ id: t.id, kind: t.kind, options: o.r.options.length, passed: pass, pick: o.r.pick, brutePick: ks[0] });
  });
  const total = nOpt + 3 * unanswered, share = total ? nPass / total : 0, bias = signed.length ? mean(signed) : NaN;
  const pickShare = pickApplicable ? pickAgree / pickApplicable : (nOpt ? 1 : 0);
  const biasF = isNaN(bias) ? 0 : clamp01(1 - (Math.abs(bias) - EXACT.bias) / (EXACT.tol - EXACT.bias));
  const pts = SUBS.exactness * (0.6 * Math.min(1, share / EXACT.passShare) + 0.25 * pickShare + 0.15 * biasF);
  return { points: round(pts, 2), max: SUBS.exactness, raw: `${nPass}/${total} options within 0.15 BB and inside [lo,hi] (${round(100 * share, 1)}%); pick agreement ${pickAgree}/${pickApplicable}; mean signed error ${round(bias, 3)} BB`,
    optionShare: round(share, 4), pickAgree: `${pickAgree}/${pickApplicable}`, meanSignedBB: round(bias, 4), unanswered, spots: spots.length, hu: 12, threeP: 8, spotsWithRaiseResponse: contSpots, firstError: firstErr, oracleErrors: errs.slice(0, 5), rows };
}

export async function directions(pool) {
  selfCheck(); const ctx = { answer: (spot, o) => pool.run({ spot, opts: { seed: o.seed, timeBudgetMs: LIVE_BUDGET_MS } }) };
  const out = await Promise.all(CLAIMS.map(async (c) => { try { const r = await c.run(ctx); log(`[directions] ${c.id} ${r.pass ? 'PASS' : 'fail'} ${r.detail}`); return { id: c.id, title: c.title, pass: !!r.pass, value: r.value, detail: r.detail }; }
    catch (e) { log(`[directions] ${c.id} error ${e.message}`); return { id: c.id, title: c.title, pass: false, error: e.message }; } }));
  const n = out.filter(x => x.pass).length;
  return { points: n, max: SUBS.directions, raw: `${n}/8 claims pass`, claims: out };
}

async function sim(root, simPool, poolName, seeds, hands, seedsScale) {
  const per = Math.max(SIM.chunk, Math.round(hands * seedsScale / SIM.chunk) * SIM.chunk), jobs = [];
  for (const base of seeds) for (let c = 0; c < per / SIM.chunk; c++) jobs.push({ seed: base + c, hands: SIM.chunk, pool: poolName, budgetMs: SIM_BUDGET_MS });
  let done = 0; const t0 = Date.now();
  const rs = await Promise.all(jobs.map(j => simPool.run(j).then(r => { done++; if (done % 8 === 0) log(`[sim ${poolName}] ${done}/${jobs.length} chunks, ${Math.round((Date.now() - t0) / 1000)}s`); return r; })));
  const diffs = [], a = [], b = []; let errors = 0, answers = 0, brMs = 0;
  for (const r of rs) { r.a.forEach((x, i) => { a.push(x); b.push(r.b[i]); diffs.push(x - r.b[i]); }); errors += r.errors; answers += r.answers; brMs += r.brMs; }
  const m = mean(diffs), se = sd(diffs) / Math.sqrt(diffs.length);
  return { pool: poolName, hands: diffs.length, diffBB100: round(100 * m, 2), ciLo: round(100 * (m - SIM.ciZ * se), 2), ciHi: round(100 * (m + SIM.ciZ * se), 2), armA_BB100: round(100 * mean(a), 2), armB_BB100: round(100 * mean(b), 2), answers, engineErrors: errors, msPerAnswer: answers ? round(brMs / answers, 1) : null, wallS: round((Date.now() - t0) / 1000, 1) };
}

export async function run(root, opts = {}) {
  const only = opts.sub ? [].concat(opts.sub) : Object.keys(SUBS), sc = opts.seedsScale ?? 1, subs = {}, notes = [];
  const have = exists(root, 'js/postflop/poolbr.js');
  if (!have) {
    for (const k of Object.keys(SUBS)) subs[k] = { points: 0, max: SUBS[k], raw: 'js/postflop/poolbr.js missing: engine not shipped', skipped: !only.includes(k) };
    notes.push('js/postflop/poolbr.js missing: Soundness scores 0');
    return { points: 0, max: MAX, subs, notes };
  }
  const ansPool = (only.includes('exactness') || only.includes('directions')) ? workerPool(here('answer-worker.js'), { root }, undefined, 60000) : null;
  try {
    if (only.includes('exactness')) { log('[exactness] 20 toy spots'); subs.exactness = await exactness(ansPool); }
    if (only.includes('directions')) { log('[directions] 8 claims'); subs.directions = await directions(ansPool); }
  } finally { ansPool && ansPool.close(); }
  if (only.includes('paired') || only.includes('robustness')) {
    const sp = workerPool(here('sim-worker.js'), { root }, undefined, 900000);
    try {
      if (only.includes('paired')) { log('[paired] sim vs clubwpt pool'); const r = await sim(root, sp, 'clubwpt', SIM.seeds, SIM.handsPerSeed, sc);
        const pts = r.engineErrors > 0.05 * Math.max(1, r.answers) ? 0 : (r.diffBB100 > 0 ? SUBS.paired * clamp01((r.ciLo + 5) / 5) : 0);
        subs.paired = { points: round(pts, 2), max: SUBS.paired, raw: `A-B ${r.diffBB100} BB/100, 95% CI [${r.ciLo}, ${r.ciHi}] over ${r.hands} paired hands`, ...r }; }
      if (only.includes('robustness')) {
        const alt = {}; for (const name of ['reg', 'shifted']) { log('[robust] sim vs ' + name); try { alt[name] = await sim(root, sp, name, SIM.robustSeeds[name], SIM.robustHands, sc); } catch (e) { alt[name] = { pool: name, error: e.message }; } }
        const ptsOf = (r) => (!r || r.error ? 0 : 2 * clamp01((r.diffBB100 + 10) / 7));
        const pts = ptsOf(alt.reg) + ptsOf(alt.shifted);
        subs.robustness = { points: round(pts, 2), max: SUBS.robustness, raw: Object.values(alt).map(r => r.error ? `${r.pool}: ${r.error}` : `${r.pool} A-B ${r.diffBB100} BB/100 [${r.ciLo}, ${r.ciHi}]`).join('; '), alt };
      }
    } finally { sp.close(); }
  }
  for (const k of Object.keys(SUBS)) if (!subs[k]) subs[k] = { points: 0, max: SUBS[k], raw: 'not run (--sub)', skipped: true };
  const points = round(Object.values(subs).reduce((a, s) => a + s.points, 0), 2);
  for (const k of Object.keys(subs)) if (subs[k].raw && /^(js|cannot)/.test(subs[k].firstError || '')) notes.push(k + ': ' + subs[k].firstError);
  return { points, max: MAX, subs, notes };
}
