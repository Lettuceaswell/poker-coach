// Gauge v12-shape measurement. Method frozen in claims.md. node tools/score/v12-shape/measure.js [--hands N] [--seeds a,b,c]
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../../..');
const STINT = 1000, SEEDS = [12000001, 12000002, 12000003, 12000004, 12000005, 12000006, 12000007, 12000008], HANDS = 100000, FLOP_MIN = 100, SD_MIN = 40;

async function run({ seed, hands }) {
  const C = await import(pathToFileURL(path.join(root, 'tools/score/v9-pool/pool-config.js')).href);
  const { mulberry32 } = await import(pathToFileURL(path.join(root, 'tools/score/v8/lib.js')).href);
  const { Game } = await import(pathToFileURL(path.join(root, 'js/engine.js')).href); const B = await import(pathToFileURL(path.join(root, 'js/bots.js')).href);
  const rng = mulberry32(seed), pool = 'clubwpt', g = new Game({ sb: 5, bb: 10, rng, rake: { ...C.RAKE } });
  const taken = new Set(); for (let i = 0; i < C.SEATS; i++) g.addPlayer({ ...B.makeBot(taken, rng, { pool }), stack: 1000 });
  const arch = g.players.map(p => p.persona), stints = [];
  let cur = arch.map(a => ({ arch: a, hands: 0, flops: 0, sd: 0, sdWon: 0, net: 0 }));
  for (let h = 0; h < hands; h++) {
    if (h > 0 && h % STINT === 0) {
      stints.push(...cur);
      const t2 = new Set(); g.players.forEach((p, i) => { const b = B.makeBot(t2, rng, { pool }); p.persona = b.persona; p.pool = 'clubwpt'; p.name = b.name; arch[i] = b.persona; });
      cur = arch.map(a => ({ arch: a, hands: 0, flops: 0, sd: 0, sdWon: 0, net: 0 }));
    }
    for (const p of g.players) p.stack = 1000;
    g.startHand(); const saw = new Set(); let flopSeen = false;
    while (!g.handOver) {
      const s = g.toAct, d = B.decide(g, s, rng); g.act(d.type, d.to);
      if (!flopSeen && g.street === 'flop' && !g.handOver) { flopSeen = true; g.players.forEach((p, i) => { if (!p.folded && !p.out) saw.add(i); }); }
    }
    const sd = !!g.result.showdown;
    g.players.forEach((p, i) => {
      const c = cur[i], net = (p.stack - 1000) / 10; c.hands++; c.net += net;
      if (saw.has(i)) { c.flops++; if (sd && !p.folded) { c.sd++; if (net > 0) c.sdWon++; } }
    });
  }
  stints.push(...cur);
  return { seed, stints };
}
if (!isMainThread && workerData && workerData.__m) { run(workerData.__m).then(r => parentPort.postMessage(r)).catch(e => parentPort.postMessage({ error: String(e.stack || e) })); }
else if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
  const hands = +arg('hands', HANDS), seeds = arg('seeds', null) ? arg('seeds').split(',').map(Number) : SEEDS;
  const parts = await Promise.all(seeds.map(seed => new Promise((res, rej) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { __m: { seed, hands } } }); w.on('message', m => (m.error ? rej(new Error(m.error)) : res(m))); w.on('error', rej); })));
  const all = parts.flatMap(p => p.stints);
  const pctile = (a, q) => { const s = [...a].sort((x, y) => x - y); if (!s.length) return null; const k = (s.length - 1) * q, lo = Math.floor(k), hi = Math.ceil(k); return s[lo] + (s[hi] - s[lo]) * (k - lo); };
  const mean = (a) => a.reduce((t, x) => t + x, 0) / a.length, sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((t, x) => t + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };
  const archs = [...new Set(all.map(s => s.arch))].sort(), table = {};
  for (const a of archs) {
    const ss = all.filter(s => s.arch === a), r100 = ss.map(s => 100 * s.net / s.hands), m = mean(r100), se = sd(r100) / Math.sqrt(ss.length);
    const w = ss.filter(s => s.flops >= FLOP_MIN).map(s => 100 * s.sd / s.flops), v = ss.filter(s => s.sd >= SD_MIN).map(s => 100 * s.sdWon / s.sd);
    table[a] = { stints: ss.length, net100: +m.toFixed(2), lo: +(m - 1.96 * se).toFixed(2), hi: +(m + 1.96 * se).toFixed(2), winner: m - 1.96 * se > 0, wtsd: w.length ? +mean(w).toFixed(1) : null, wtsdN: w.length, wsd: v.length ? +mean(v).toFixed(1) : null, wsdN: v.length };
  }
  const winners = archs.filter(a => table[a].winner), isW = (s) => winners.includes(s.arch);
  const stat = (set, f, n, min) => set.filter(s => s[n] >= min).map(s => 100 * s[f] / s[n]);
  const grp = (set) => { const w = stat(set, 'sd', 'flops', FLOP_MIN), v = stat(set, 'sdWon', 'sd', SD_MIN); return { wtsdN: w.length, wsdN: v.length, wtsd: { p10: pctile(w, 0.1), p50: pctile(w, 0.5), p90: pctile(w, 0.9) }, wsd: { p10: pctile(v, 0.1), p50: pctile(v, 0.5), p90: pctile(v, 0.9) } }; };
  const W = grp(all.filter(isW)), L = grp(all.filter(s => !isW(s)));
  const CUR = { wtsdHigh: 32, wtsdEdgeLo: 22, wsdLow: 46 };
  const measured = winners.length ? { wtsdHigh: Math.round(W.wtsd.p90), wtsdEdgeLo: Math.round(W.wtsd.p10), wsdLow: Math.round(W.wsd.p10) } : null;
  const decide = {}; for (const k of Object.keys(CUR)) decide[k] = measured ? { current: CUR[k], measured: measured[k], diff: measured[k] - CUR[k], use: Math.abs(measured[k] - CUR[k]) > 2 ? measured[k] : CUR[k], changed: Math.abs(measured[k] - CUR[k]) > 2 } : { current: CUR[k], use: CUR[k], changed: false };
  const out = { hands: hands * seeds.length, seeds, stint: STINT, winners, table, winnersStints: W, otherStints: L, decide };
  fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify(out, null, 1));
  console.log(`${out.hands} hands, ${all.length} stints; winners: ${winners.join(', ') || 'none'}`);
  for (const a of archs) { const t = table[a]; console.log(a.padEnd(8), `stints ${t.stints}`.padEnd(12), `net ${t.net100} [${t.lo}, ${t.hi}] BB/100`.padEnd(34), t.winner ? 'WINNER' : '      ', `WTSD ${t.wtsd} (n ${t.wtsdN})  W$SD ${t.wsd} (n ${t.wsdN})`); }
  const f = (x) => (x == null ? 'n/a' : x.toFixed(1));
  console.log(`winners WTSD p10/p50/p90 ${f(W.wtsd.p10)}/${f(W.wtsd.p50)}/${f(W.wtsd.p90)} (n ${W.wtsdN}); W$SD p10/p50/p90 ${f(W.wsd.p10)}/${f(W.wsd.p50)}/${f(W.wsd.p90)} (n ${W.wsdN})`);
  console.log(`others  WTSD p10/p50/p90 ${f(L.wtsd.p10)}/${f(L.wtsd.p50)}/${f(L.wtsd.p90)} (n ${L.wtsdN}); W$SD p10/p50/p90 ${f(L.wsd.p10)}/${f(L.wsd.p50)}/${f(L.wsd.p90)} (n ${L.wsdN})`);
  for (const [k, d] of Object.entries(decide)) console.log(k.padEnd(11), JSON.stringify(d));
}
