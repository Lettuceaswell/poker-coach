// HEAL/W1-POOL (B-096): check pool-sim.js stats against tools/score/pool-targets.json. Returns {rows, fails}.
// stats = {natural: poolSim(...), probe: poolSim({probe:true})} (one seed), or arrays of those merged by mergeSims().
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const TARGETS = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'pool-targets.json'), 'utf8'));
const STREETS = ['flop', 'turn', 'river'], WAYS = ['hu', 'mw'], SIZES = ['small', 'medium', 'large'];

// merge several poolSim results (weighted by counts)
export function mergeSims(list) {
  const out = { arch: {} };
  for (const r of list) for (const [k, a] of Object.entries(r.arch)) {
    const m = (out.arch[k] ||= { obs: 0, _v: 0, _p: 0, flops: 0, _sd: 0, _br: 0, _c: 0, fold: {} });
    m.obs += a.obs; m._v += a.vpip * a.obs; m._p += a.pfr * a.obs; m.flops += a.flops; m._sd += (a.wtsd || 0) * a.flops;
    m._br += (a.af || 0) * 1000 * a.flops; m._c += a.flops; // af averaged by flops seen
    if (a.river) { const rv = (m.river ||= {}); for (const [f, v] of Object.entries(a.river)) rv[f] = (rv[f] || 0) + v; } // A-RIVER counts
    for (const [key, f] of Object.entries(a.fold)) {
      const x = (m.fold[key] ||= { n: 0, _b: 0, mN: 0, _m: 0 });
      x.n += f.n; x._b += (f.bot || 0) * f.n; x.mN += f.mN; x._m += (f.model || 0) * f.mN;
    }
  }
  for (const m of Object.values(out.arch)) {
    m.vpip = m._v / m.obs; m.pfr = m._p / m.obs; m.wtsd = m.flops ? m._sd / m.flops : null; m.af = m._c ? m._br / 1000 / m._c : null;
    for (const x of Object.values(m.fold)) { x.bot = x.n ? x._b / x.n : null; x.model = x.mN ? x._m / x.mN : null; }
  }
  return out;
}

// A-RIVER: heads-up river behaviour from the summed counts (pool-sim.js riv()). Each stat: {bot, model, n} in percent (ratio for largeWeakRatio).
export function riverStats(r) {
  if (!r) return null;
  const pc = (a, b) => (b > 0 ? 100 * a / b : null);
  const ratio = (a, b, c, d) => (b > 0 && d > 0 && c > 0 ? (a / b) / (c / d) : null);
  return {
    betWeak: { bot: pc(r.betsWeak, r.bets), model: pc(r.mBetsWeak, r.mBets), n: r.bets, mN: r.mBets },
    largeWeakRatio: { bot: ratio(r.betsLargeWeak, r.betsLarge, r.betsWeak, r.bets), model: ratio(r.mLargeWeak, r.mLarge, r.mBetsWeak, r.mBets), n: r.betsLargeWeak, mN: r.mLargeWeak },
    raiseStrong: { bot: pc(r.raisesStrong, r.raises), model: pc(r.mRaisesStrong, r.mRaises), n: r.raises, mN: r.mRaises },
    bluffRaise: { bot: pc(r.weakRaises, r.weakFace), model: pc(r.mWeakRaises, r.weakFace), n: r.weakFace, mN: r.weakFace },
    medCall: { bot: pc(r.medCalls, r.medFace), model: pc(r.mMedCalls, r.medFace), n: r.medFace, mN: r.medFace },
  };
}
export function checkRiver(nat, T = TARGETS) {
  const rows = [], fails = [], RV = T.river; if (!RV) return { rows, fails };
  const inB = (v, b) => v != null && v >= b[0] && v <= b[1];
  for (const [k, bands] of Object.entries(RV.bands)) {
    const st = riverStats(nat.arch[k] && nat.arch[k].river);
    if (!st) { fails.push(`${k}: no heads-up river decisions`); continue; }
    for (const [stat, b] of Object.entries(bands)) {
      if (!Array.isArray(b)) continue;
      const x = st[stat], isRatio = stat === 'largeWeakRatio';
      const min = RV.minSample[stat] || RV.minSample.default;
      if (x.n < min) { rows.push({ k, stat: 'river ' + stat, bot: x.bot, model: x.model, n: x.n, band: b, ok: true, thin: true }); continue; } // reported, not judged
      // sampling slack: binomial se on the bot share (percent stats); ratios get a fixed 0.15
      const se = (v, n) => (isRatio ? 0.15 : n > 0 && v != null ? 100 * Math.sqrt(Math.max(0.0025, v / 100 * (1 - v / 100)) / n) : 99);
      const sB = se(x.bot, x.n), wB = [b[0] - 1.5 * sB, b[1] + 1.5 * sB];
      const okB = inB(x.bot, wB), okM = inB(x.model, [b[0] - 1.5 * sB, b[1] + 1.5 * sB]);
      const gapMax = isRatio ? 0.3 : RV.modelVsBotMaxGap, gap = x.bot != null && x.model != null ? Math.abs(x.bot - x.model) - 2 * sB : 0;
      const ok = okB && okM && gap <= gapMax;
      rows.push({ k, stat: 'river ' + stat, bot: x.bot, model: x.model, n: x.n, band: b, ok });
      const f = (v) => (v == null ? 'n/a' : v.toFixed(isRatio ? 2 : 1));
      if (!okB) fails.push(`${k} river ${stat}: bots ${f(x.bot)} (n ${x.n}) not in ${b.join('-')}`);
      if (!okM) fails.push(`${k} river ${stat}: model ${f(x.model)} not in ${b.join('-')}`);
      if (gap > gapMax) fails.push(`${k} river ${stat}: model ${f(x.model)} vs bots ${f(x.bot)} differ by more than ${gapMax} beyond sampling error`);
    }
  }
  return { rows, fails };
}

export function checkTargets(nat, prb, T = TARGETS) {
  const fails = [], rows = [];
  const R = T.rules;
  const inB = (v, b) => v != null && v >= b[0] && v <= b[1];
  for (const [k, t] of Object.entries(T.archetypes)) {
    const a = nat.arch[k]; if (!a) { fails.push(`${k}: not seen`); continue; }
    for (const s of ['vpip', 'pfr', 'wtsd', 'af']) {
      const v = a[s]; const ok = inB(v, t[s]);
      rows.push({ k, stat: s, v, band: t[s], ok }); if (!ok) fails.push(`${k} ${s} ${v == null ? 'n/a' : v.toFixed(2)} not in ${t[s].join('-')}`);
    }
    const get = (src, st, w, sz) => (src.arch[k] && src.arch[k].fold[`${st}.${w}.${sz}`]) || { n: 0, bot: null, model: null, mN: 0 };
    for (const st of STREETS) for (const w of WAYS) {
      const b = t.fold[st][w], f = get(nat, st, w, 'all');
      const okN = f.n >= R.minSample.fold;
      // sampling error: bots from n decisions, the model from mN priced decisions (a mean of probabilities: binomial se is an upper bound)
      const se = (n, v) => (n > 0 && v != null ? 100 * Math.sqrt(Math.max(0.01, v / 100 * (1 - v / 100)) / n) : 99);
      const seB = se(f.n, f.bot), seM = se(f.mN, f.model);
      const widen = (bd, e) => [bd[0] - 1.5 * e, bd[1] + 1.5 * e];
      const okB = inB(f.bot, widen(b, seB)), okM = f.mN >= R.minSample.model && inB(f.model, widen(b, seM));
      const gapRaw = f.bot != null && f.model != null ? Math.abs(f.bot - f.model) : 0;
      const gap = Math.max(0, gapRaw - 2 * Math.hypot(seB, seM));
      rows.push({ k, stat: `fold ${st} ${w}`, bot: f.bot, model: f.model, n: f.n, mN: f.mN, band: b, ok: okN && okB && okM && gap <= R.modelVsBotMaxGap });
      if (!okN) fails.push(`${k} fold ${st} ${w}: sample ${f.n} < ${R.minSample.fold}`);
      if (!okB) fails.push(`${k} fold ${st} ${w}: bots ${f.bot?.toFixed(1)} not in ${b.join('-')}`);
      if (!okM) fails.push(`${k} fold ${st} ${w}: model ${f.model?.toFixed(1)} (n ${f.mN}) not in ${b.join('-')}`);
      if (gap > R.modelVsBotMaxGap) fails.push(`${k} fold ${st} ${w}: model ${f.model.toFixed(1)} (n ${f.mN}) vs bots ${f.bot.toFixed(1)} differ by more than ${R.modelVsBotMaxGap} beyond sampling error`);
    }
    // shape rules (bots and model), on the natural sizes
    const seOf = (f, src) => { const v = f[src], n = src === 'bot' ? f.n : f.mN; return n > 0 && v != null ? 100 * Math.sqrt(Math.max(0.01, v / 100 * (1 - v / 100)) / n) : 99; };
    for (const src of ['bot', 'model']) for (const w of WAYS) {
      const F = get(nat, 'flop', w, 'all'), T = get(nat, 'turn', w, 'all'), V = get(nat, 'river', w, 'all');
      const fl = F[src], rv = V[src], tu = T[src] == null ? null : T[src] - 2 * Math.hypot(seOf(F, src), seOf(T, src)); // turn judged at its sampling-error-adjusted value
      if (fl == null || tu == null || rv == null) continue;
      if (R.stationArchetypes.includes(k) && tu > fl + R.stationTurnOverFlopMax) fails.push(`${k} ${src} ${w}: station turn fold ${tu.toFixed(1)} > flop ${fl.toFixed(1)} + ${R.stationTurnOverFlopMax}`);
      if (tu > Math.max(fl, rv) + R.turnOverFlopAndRiverMax) fails.push(`${k} ${src} ${w}: turn fold ${tu.toFixed(1)} above both flop ${fl.toFixed(1)} and river ${rv.toFixed(1)} by more than ${R.turnOverFlopAndRiverMax}`);
    }
    // size classes from the probe pass: inside the street band widened by 10 for small/large, large not below small, river large cap for stations
    if (prb) for (const st of STREETS) for (const w of WAYS) {
      const b = t.fold[st][w], fs = {};
      for (const sz of SIZES) {
        const f = get(prb, st, w, sz); fs[sz] = f;
        if (f.n < R.minSample.foldProbe) continue;
        const wide = sz === 'medium' ? b : [Math.max(0, b[0] - 10), Math.min(100, b[1] + (sz === 'large' ? 12 : 5))];
        const seB = 100 * Math.sqrt(Math.max(0.01, (f.bot || 0) / 100 * (1 - (f.bot || 0) / 100)) / f.n);
        const seM = f.mN ? 100 * Math.sqrt(Math.max(0.01, (f.model || 0) / 100 * (1 - (f.model || 0) / 100)) / f.mN) : 99;
        const ok = inB(f.bot, [wide[0] - 1.5 * seB, wide[1] + 1.5 * seB]) && (f.mN < R.minSample.model || inB(f.model, [wide[0] - 1.5 * seM, wide[1] + 1.5 * seM]));
        rows.push({ k, stat: `fold ${st} ${w} ${sz}`, bot: f.bot, model: f.model, n: f.n, mN: f.mN, band: wide, ok });
        if (!ok) fails.push(`${k} fold ${st} ${w} ${sz}-bet: bots ${f.bot?.toFixed(1)} / model ${f.model?.toFixed(1)} not in ${wide.join('-')}`);
      }
      for (const src of ['bot', 'model']) {
        const ok3 = SIZES.every(sz => fs[sz].n >= R.minSample.foldProbe && fs[sz][src] != null && (src === 'bot' || fs[sz].mN >= R.minSample.model));
        if (!ok3) continue;
        const sl = 2 * Math.max(...SIZES.map(sz => seOf(fs[sz], src))); // sampling slack
        if (fs.large[src] - fs.small[src] + sl < R.largeVsSmallMinDelta) fails.push(`${k} ${src} ${st} ${w}: fold does not rise with size (pot ${fs.large[src].toFixed(1)} vs third ${fs.small[src].toFixed(1)}, need +${R.largeVsSmallMinDelta})`);
        if (fs.medium[src] < fs.small[src] - R.sizeMonotoneSlack - sl || fs.large[src] < fs.medium[src] - R.sizeMonotoneSlack - sl) fails.push(`${k} ${src} ${st} ${w}: fold not rising with size (${fs.small[src].toFixed(1)} / ${fs.medium[src].toFixed(1)} / ${fs.large[src].toFixed(1)})`);
      }
      // judged at its sampling-error-adjusted value like every other rule (A-RIVER: was raw, so n ~250 multiway cells flipped on noise)
      if (st === 'river' && R.stationArchetypes.includes(k) && fs.large.n >= R.minSample.foldProbe && fs.large.bot - 1.5 * seOf(fs.large, 'bot') > R.riverLargeStationMax) fails.push(`${k} river ${w} pot-size bet: station folds ${fs.large.bot.toFixed(1)} > ${R.riverLargeStationMax} beyond sampling error`);
    }
  }
  const rv = checkRiver(nat, T); rows.push(...rv.rows); fails.push(...rv.fails);
  return { rows, fails };
}

export function foldTable(nat, label) {
  const L = [`${label}`, '', '| archetype | flop HU | turn HU | river HU | flop MW | turn MW | river MW | WTSD |', '|---|---|---|---|---|---|---|---|'];
  const c = (a, key) => { const f = a.fold[key]; return f && f.bot != null ? `${f.bot.toFixed(0)}${f.model != null ? ' / ' + f.model.toFixed(0) : ''}` : '-'; };
  for (const k of Object.keys(TARGETS.archetypes)) { const a = nat.arch[k]; if (!a) continue; L.push(`| ${k} | ${c(a, 'flop.hu.all')} | ${c(a, 'turn.hu.all')} | ${c(a, 'river.hu.all')} | ${c(a, 'flop.mw.all')} | ${c(a, 'turn.mw.all')} | ${c(a, 'river.mw.all')} | ${a.wtsd?.toFixed(1)} |`); }
  return L.join('\n');
}
