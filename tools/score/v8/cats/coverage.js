// Gauge v8 Coverage (20): at every scripted-hero postflop decision on the real ClubWPT table (430x932, CPU 4x) the "vs this table" answer must be ready.
// Classes (players live at the decision): HU flop, HU turn, HU river, 3-way, 4+-way. 3 pts each (15) = share with a ready answer
// (a decision showing [data-answer=table][data-estimate=1] counts 0.5); timing 5 pts (p50 <= 1.5 s and p95 <= 2.5 s from "buttons enabled" to ready, partial linear to 4/5 s).
// Also reports raw sharpness per class from cs.br (median half-width of the pick's 95% interval, share of clear picks) for VAL-BR-006.
// export run(root, {env?, stub?, hands?, budgetMs?}) -> {points, max, subs, notes, raw}
import { withEnv, clubPage, walkHands, SIZES, median, pct, clamp, r2 } from '../ui-lib.js';
import { STUB_COVERAGE } from '../ui-lib.js';
export const SAMPLE = { seeds: [20261203, 20261204, 20261205, 20261206], perClassTarget: 12, minPerClass: 10, maxHandsPerSeed: 70, budgetMs: 6 * 60000, waitMs: 4000, throttle: 4 };
export const CLASSES = ['HU flop', 'HU turn', 'HU river', '3-way', '4+-way'];
const classOf = (d) => d.live <= 1 ? null : d.live === 2 ? 'HU ' + d.street : d.live === 3 ? '3-way' : '4+-way';
export async function run(root, opts = {}) {
  if (opts.stub == null && process.argv.includes('--stub')) opts = { ...opts, stub: true };
  const S = { ...SAMPLE, ...(opts.sample || {}) }; if (opts.budgetMs) S.budgetMs = opts.budgetMs; if (opts.hands) S.maxHandsPerSeed = opts.hands;
  return withEnv(root, opts, async (env) => {
    const rows = Object.fromEntries(CLASSES.map(c => [c, { n: 0, ready: 0, estimate: 0, none: 0, half: [], clear: 0, withBr: 0 }]));
    const times = [], notes = []; let hands = 0, selFail = null; const t0 = Date.now();
    let pf = 0; const needHUNow = () => ['HU flop', 'HU turn', 'HU river'].some(x => rows[x].n < S.perClassTarget);
    const full = () => CLASSES.every(c => rows[c].n >= S.perClassTarget);
    for (const seed of S.seeds) {
      if (full() || Date.now() - t0 > S.budgetMs) break;
      const p = await clubPage(env, { size: SIZES[0], seed, throttle: S.throttle, stub: opts.stub ? STUB_COVERAGE : undefined });
      try {
        if (!p.__sel.ok) { selFail = p.__sel.reason; break; }
        const r = await walkHands(p, { maxHands: S.maxHandsPerSeed, maxMs: Math.max(20000, S.budgetMs - (Date.now() - t0)), wait: S.waitMs, stop: full, policy: (d) => { if (d.street === 'preflop' || d.state === 'preflop') return needHUNow() ? 'raise' : undefined; if (d.live < 3) return undefined; const k = classOf(d), needHU = ['HU flop', 'HU turn', 'HU river'].some(x => rows[x].n < S.perClassTarget); return rows[k].n >= S.perClassTarget || (needHU && rows[k].n >= 10) ? 'fold' : undefined; }, onDecision: async (d) => {
          const c = classOf(d); if (!c) return; const row = rows[c]; row.n++;
          if (d.state === 'ready') { row.ready++; times.push(d.ms); } else if (d.state === 'estimate') { row.estimate++; times.push(d.ms); } else { row.none++; times.push(S.waitMs + 1000); }
          if (d.state === 'ready' && d.br?.options?.length) { const pk = d.br.options.find(o => o.key === d.br.pick); if (pk && pk.hi != null && pk.lo != null) { row.half.push((pk.hi - pk.lo) / 2); row.withBr++; if (d.br.clear) row.clear++; } }
        } });
        hands += r.hands; if (p.errs.length) notes.push(`seed ${seed}: ${p.errs.length} page errors: ${p.errs[0].slice(0, 100)}`);
      } finally { await p.__ctx.close().catch(() => {}); }
    }
    const subs = {}; let points = 0; const sharp = {};
    for (const c of CLASSES) {
      const r = rows[c]; const share = r.n >= S.minPerClass ? (r.ready + 0.5 * r.estimate) / r.n : 0;
      const pts = 3 * share; points += pts;
      subs[c] = { points: r2(pts), max: 3, n: r.n, ready: r.ready, estimate: r.estimate, none: r.none, share: r.n ? r2((r.ready + 0.5 * r.estimate) / r.n) : 0, reason: r.n < S.minPerClass ? `only ${r.n} decisions (< ${S.minPerClass})` : `${r.ready} ready + ${r.estimate} estimate (half) of ${r.n}` };
      sharp[c] = { n: r.withBr, medianHalfWidthBB: r.half.length ? r2(median(r.half)) : null, clearShare: r.withBr ? r2(r.clear / r.withBr) : null };
    }
    const p50 = median(times), p95 = pct(times, 0.95);
    const tp = times.length ? 2.5 * clamp(1 - ((p50 - 1500) / 2500)) + 2.5 * clamp(1 - ((p95 - 2500) / 2500)) : 0; points += tp;
    subs.timing = { points: r2(tp), max: 5, p50ms: p50, p95ms: p95, n: times.length, reason: times.length ? `p50 ${p50} ms (full <= 1500, zero at 4000), p95 ${p95} ms (full <= 2500, zero at 5000); a decision with no answer in ${S.waitMs} ms counts ${S.waitMs + 1000} ms` : 'no postflop decisions reached' };
    if (selFail) notes.push('ClubWPT not selectable: ' + selFail);
    return { points: r2(points), max: 20, subs, notes, raw: { sample: S, hands, decisions: CLASSES.reduce((s, c) => s + rows[c].n, 0), sharpness: sharp, seconds: Math.round((Date.now() - t0) / 1000), stub: !!opts.stub } };
  });
}
if (process.argv[1] && process.argv[1].endsWith('cats/coverage.js')) {
  const a = process.argv, root = a.includes('--root') ? a[a.indexOf('--root') + 1] : process.cwd();
  const r = await run(root, { stub: a.includes('--stub'), hands: a.includes('--hands') ? +a[a.indexOf('--hands') + 1] : undefined, budgetMs: a.includes('--budget') ? +a[a.indexOf('--budget') + 1] * 1000 : undefined });
  const j = a.includes('--json') ? a[a.indexOf('--json') + 1] : null; if (j) (await import('fs')).writeFileSync(j, JSON.stringify(r, null, 1)); console.log(JSON.stringify({ points: r.points, subs: Object.fromEntries(Object.entries(r.subs).map(([k, v]) => [k, v.points])), notes: r.notes, raw: { decisions: r.raw.decisions, hands: r.raw.hands, seconds: r.raw.seconds } })); process.exit(0);
}
