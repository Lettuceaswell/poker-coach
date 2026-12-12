// Gauge v8 pool measurement (gauge-owned; does NOT edit tools/pool-stats.js). Real js/engine.js + js/bots.js, 8 seats, rake {5%, cap 8 BB},
// whole table re-seated every 250 hands. One pass measures the v7 preflop stats AND the v8 postflop stats.
// CLI: node postflop-stats.js --root <dir> --seed S --hands N [--json out]
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as C from './pool-config.js';
import { mulberry32 } from '../v8/lib.js';
const pct = (n, d) => (d ? 100 * n / d : null);

export async function postflopStats({ root, seed, hands = C.POOL_HANDS, seats = C.SEATS }) {
  const u = (f) => pathToFileURL(path.join(root, 'js', f)).href;
  const { Game } = await import(u('engine.js')); const B = await import(u('bots.js'));
  if (!B.CLUB_PERSONAS) return { unsupported: true, reason: 'js/bots.js has no CLUB_PERSONAS' };
  const rng = mulberry32(seed), pool = 'clubwpt';
  const g = new Game({ sb: 5, bb: 10, rng, rake: { ...C.RAKE } });
  const taken = new Set();
  for (let i = 0; i < seats; i++) g.addPlayer({ ...B.makeBot(taken, rng, { pool }), stack: 1000 });
  const mk = () => ({ obs: 0, vpip: 0, pfr: 0, olOpp: 0, ol: 0, f3Opp: 0, f3Fold: 0, rivAct: 0, rivAgg: 0, rivFace: 0, rivRaise: 0, cbFace: 0, cbFold: 0, flops: 0, sd: 0 });
  const A = {}; const arch = (k) => (A[k] ||= mk());
  const seatArch = g.players.map(p => p.persona);
  let flops = 0, multi = 0, showdowns = 0, tableFlopSeats = 0, tableSd = 0;
  for (let h = 0; h < hands; h++) {
    if (h > 0 && h % C.RESEAT_EVERY === 0) { const t2 = new Set(); g.players.forEach((p, i) => { const b = B.makeBot(t2, rng, { pool }); p.persona = b.persona; p.pool = 'clubwpt'; p.name = b.name; seatArch[i] = b.persona; }); }
    for (const p of g.players) p.stack = 1000;
    g.startHand();
    const vp = new Set(), pr = new Set(), acted = new Set(); const sawFlop = new Set();
    let raises = 0, opener = -1, pendOpener = -1, flopSeen = false, lastAggr = -1, cbetAmt = -1, cbetOpen = false;
    while (!g.handOver) {
      const s = g.toAct, st = g.street, a = arch(seatArch[s]);
      const d = B.decide(g, s, rng);
      if (st === 'preflop') {
        if (raises === 0 && !acted.has(s) && s !== g.sbI && s !== g.bbI) { a.olOpp++; if (d.type === 'call') a.ol++; }
        if (s === pendOpener) { a.f3Opp++; if (d.type === 'fold') a.f3Fold++; pendOpener = -1; }
        if (d.type === 'raise') { pr.add(s); vp.add(s); raises++; lastAggr = s; if (raises === 1) opener = s; else if (raises === 2) pendOpener = opener; }
        else if (d.type === 'call') vp.add(s);
        acted.add(s);
      } else if (st === 'flop') {
        if (cbetAmt < 0 && g.currentBet === 0 && d.type === 'raise' && s === lastAggr) { cbetAmt = 0; cbetOpen = true; }  // c-bet about to be made
        else if (cbetOpen && cbetAmt > 0 && g.currentBet === cbetAmt && s !== lastAggr) { a.cbFace++; if (d.type === 'fold') a.cbFold++; if (d.type === 'raise') cbetOpen = false; }
      } else if (st === 'river') {
        a.rivAct++; if (d.type === 'raise') a.rivAgg++;
        if (g.legal().toCall > 0) { a.rivFace++; if (d.type === 'raise') a.rivRaise++; }
      }
      const before = g.street; g.act(d.type, d.to);
      if (before === 'flop' && cbetAmt === 0) cbetAmt = g.currentBet > 0 ? g.currentBet : -1;  // amount of the c-bet (currentBet after it was made)
      if (!flopSeen && g.street === 'flop' && !g.handOver) {
        flopSeen = true; flops++; if (g.players.filter(p => !p.folded && !p.out).length >= 3) multi++;
        g.players.forEach((p, i) => { if (!p.folded && !p.out) { sawFlop.add(i); arch(seatArch[i]).flops++; tableFlopSeats++; } });
      }
    }
    for (let s = 0; s < seats; s++) { const a = arch(seatArch[s]); a.obs++; if (vp.has(s)) a.vpip++; if (pr.has(s)) a.pfr++; }
    if (g.result.showdown) { showdowns++; g.players.forEach((p, i) => { if (!p.folded && !p.out && sawFlop.has(i)) { arch(seatArch[i]).sd++; tableSd++; } }); }
  }
  const sum = (keys, f) => keys.reduce((t, k) => t + (A[k]?.[f] || 0), 0);
  const all = Object.keys(A), fish = ['fish', 'bigfish'].filter(k => A[k]), passive = ['casual', 'fish', 'bigfish'].filter(k => A[k]);
  const T = { obs: sum(all, 'obs'), vpip: sum(all, 'vpip'), pfr: sum(all, 'pfr'), olOpp: sum(all, 'olOpp'), ol: sum(all, 'ol') };
  const S = {
    vpip: { v: pct(T.vpip, T.obs), n: T.obs, band: C.PRE_BANDS.vpip, min: C.PRE_MIN_SAMPLE.vpip },
    pfr: { v: pct(T.pfr, T.obs), n: T.obs, band: C.PRE_BANDS.pfr, min: C.PRE_MIN_SAMPLE.pfr },
    openLimp: { v: pct(T.ol, T.olOpp), n: T.olOpp, band: C.PRE_BANDS.openLimp, min: C.PRE_MIN_SAMPLE.openLimp },
    multiway: { v: pct(multi, flops), n: flops, band: C.MULTIWAY_FLOP, min: C.POST_MIN_SAMPLE.multiway },
    fishFoldTo3bet: { v: pct(sum(fish, 'f3Fold'), sum(fish, 'f3Opp')), n: sum(fish, 'f3Opp'), band: C.PRE_BANDS.fishFoldTo3bet, min: C.PRE_MIN_SAMPLE.fishFoldTo3bet },
    passiveRiverAggr: { v: pct(sum(passive, 'rivAgg'), sum(passive, 'rivAct')), n: sum(passive, 'rivAct'), band: C.PRE_BANDS.passiveRiverAggr, min: C.POST_MIN_SAMPLE.passiveRiverAggr },
    passiveRiverRaise: { v: pct(sum(passive, 'rivRaise'), sum(passive, 'rivFace')), n: sum(passive, 'rivFace'), band: C.PASSIVE_RIVER_RAISE, min: C.POST_MIN_SAMPLE.passiveRiverRaise },
    wtsdTable: { v: pct(tableSd, tableFlopSeats), n: tableFlopSeats, band: C.WTSD_TABLE, min: C.POST_MIN_SAMPLE.tableWtsd },
  };
  for (const k of C.ARCHETYPES) {
    const a = A[k] || mk();
    S['foldToCbet.' + k] = { v: pct(a.cbFold, a.cbFace), n: a.cbFace, band: C.FOLD_TO_CBET[k], min: C.POST_MIN_SAMPLE.foldToCbet };
    S['wtsd.' + k] = { v: pct(a.sd, a.flops), n: a.flops, band: C.WTSD[k], min: C.POST_MIN_SAMPLE.wtsd };
  }
  for (const s of Object.values(S)) { s.enough = s.n >= s.min; s.inBand = s.v != null && s.enough && s.v >= s.band[0] && s.v <= s.band[1]; }
  const mix = Object.fromEntries(C.ARCHETYPES.map(k => [k, pct(A[k]?.obs || 0, T.obs) / 100]));
  // v9: seat mix judged in VPIP/PFR buckets against the real profile cards (not against the bots' own weights, which would be circular).
  const buckets = Object.fromEntries(C.BUCKETS.map(b => [b, 0]));
  for (const k of C.ARCHETYPES) { const a = A[k]; if (a && a.obs) buckets[C.bucketOf(pct(a.vpip, a.obs), pct(a.pfr, a.obs))] += 100 * a.obs / T.obs; }
  const mixOk = C.BUCKETS.every(b => Math.abs(buckets[b] - C.REAL_BUCKETS[b]) <= C.BUCKET_TOL);
  return { seed, hands, seats, stats: S, mix, buckets, mixInBand: mixOk, flops, showdownPct: pct(showdowns, hands) };
}

if (!isMainThread && workerData && workerData.__pfs) {
  postflopStats(workerData.__pfs).then(r => parentPort.postMessage(r)).catch(e => parentPort.postMessage({ error: String(e.stack || e) }));
} else if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
  const r = await postflopStats({ root: path.resolve(arg('root', '.')), seed: +arg('seed', C.POOL_SEEDS[0]), hands: +arg('hands', C.POOL_HANDS) });
  for (const [k, s] of Object.entries(r.stats || {})) console.log(k.padEnd(22), s.v == null ? 'n/a' : s.v.toFixed(1), 'n=' + s.n, 'band', s.band.join('-'), s.inBand ? 'IN' : 'out' + (s.enough ? '' : ' (sample)'));
  const o = arg('json', null); if (o) fs.writeFileSync(o, JSON.stringify(r, null, 1));
}
// run in a worker thread: returns a promise
export function postflopStatsWorker(opts) {
  return new Promise((res, rej) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { __pfs: opts } }); w.on('message', m => (m.error ? rej(new Error(m.error)) : res(m))); w.on('error', rej); });
}
