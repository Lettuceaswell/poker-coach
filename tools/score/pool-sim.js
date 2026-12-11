// HEAL/W1-POOL (B-096): measure the ClubWPT bots AND the "vs this table" model (poolbr.modelDist) on the same decisions.
// Real js/engine.js + js/bots.js, 8 seats, rake {5%, cap 8 BB}, whole table re-seated every 250 hands (same harness as gauge v8).
//
// Two passes per seed:
//   natural  bots play as they do at the table: VPIP, PFR, WTSD, postflop aggression factor, fold to the first bet of a street
//            (heads-up / multiway at the moment of the decision).
//   probe    every first bet of a postflop street is resized to a third / two thirds / a full pot (drawn evenly), so fold-to-bet
//            is measured by bet size class for the same hands that reach that street. Preflop and later actions are unchanged.
// On a random share of fold-to-bet decisions (modelRate per street) the model's own prediction (modelDist with the posterior's
// params, exact equity vs random hands) is recorded beside what the bot did.
//
// Export: poolSim({root, seed, hands, probe, modelRate}) -> stats object; CLI prints a table.
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

export const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const SIZE_CLASSES = { small: [0, 0.45], medium: [0.45, 0.85], large: [0.85, 99] };
const PROBE_FRACS = [0.33, 0.66, 1.0];
export const RIVER_WEAK = 0.5, RIVER_MED = 0.55, RIVER_STRONG = 0.8, RIVER_LARGE = 0.65; // A-RIVER river behaviour classes (pool-targets.json river)
const sizeClass = (f) => (f < 0.45 ? 'small' : f < 0.85 ? 'medium' : 'large');

export async function poolSim({ root, seed = 5300001, hands = 30000, probe = false, modelRate = { flop: 0.025, turn: 0.15, river: 0.5 }, personas = null }) {
  // the model is priced on a random share of the fold-to-bet decisions (unbiased across size classes; flop equity is slow)
  const RARE = { reg: 3, maniac: 3 }; // seated least often: price more of their decisions so every cell has a sample
  const rateOf = (st, k) => Math.min(1, (typeof modelRate === 'number' ? modelRate : modelRate[st] || 0) * (RARE[k] || 1));
  const u = (f) => pathToFileURL(path.join(root, 'js', f)).href;
  const { Game } = await import(u('engine.js'));
  const B = await import(u('bots.js'));
  const PB = await import(u('postflop/poolbr.js'));
  if (personas) for (const k of Object.keys(personas)) Object.assign(B.CLUB_PERSONAS[k], personas[k]); // tuning only
  const params = PB.paramsFor('clubwpt');
  if (personas) for (const k of Object.keys(personas)) Object.assign(params[k], personas[k]);
  const rng = mulberry32(seed), mrng = mulberry32(seed ^ 0x51ed), srng = mulberry32(seed ^ 0x3a7c9), pool = 'clubwpt';
  const g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 8 } });
  const taken = new Set();
  for (let i = 0; i < 8; i++) g.addPlayer({ ...B.makeBot(taken, rng, { pool }), stack: 1000 });
  const seatArch = g.players.map(p => p.persona);
  const A = {};
  const arch = (k) => (A[k] ||= { obs: 0, vpip: 0, pfr: 0, flops: 0, sd: 0, betsRaises: 0, calls: 0, cell: {} });
  // A-RIVER: heads-up river behaviour (natural pass only), bots and model on the same decisions. Hand strength = exact equity vs one
  // random hand on the river (PB.equityVsRandom): weak < RIVER_WEAK, medium RIVER_MED..RIVER_STRONG, strong >= RIVER_STRONG.
  const riv = (k) => (arch(k).river ||= { chk: 0, bets: 0, betsWeak: 0, betsLarge: 0, betsLargeWeak: 0, mBets: 0, mBetsWeak: 0, mLarge: 0, mLargeWeak: 0,
    face: 0, raises: 0, raisesStrong: 0, weakFace: 0, weakRaises: 0, medFace: 0, medCalls: 0, mRaises: 0, mRaisesStrong: 0, mWeakRaises: 0, mMedCalls: 0 });
  const cell = (k, st, way, sz) => { const c = arch(k).cell; const key = `${st}.${way}.${sz}`; return (c[key] ||= { n: 0, fold: 0, mN: 0, mFold: 0 }); };
  for (let h = 0; h < hands; h++) {
    if (h > 0 && h % 250 === 0) { const t2 = new Set(); g.players.forEach((p, i) => { const b = B.makeBot(t2, rng, { pool }); p.persona = b.persona; p.pool = 'clubwpt'; p.name = b.name; seatArch[i] = b.persona; }); }
    for (const p of g.players) p.stack = 1000;
    g.startHand();
    const vp = new Set(), pr = new Set(), sawFlop = new Set();
    let flopSeen = false, street = 'preflop', streetRaises = 0, faced = new Set(), streetPot = 0, firstBet = 0;
    while (!g.handOver) {
      if (g.street !== street) { street = g.street; streetRaises = 0; faced = new Set(); streetPot = g.totalPot; firstBet = 0; }
      const s = g.toAct, st = g.street, k = seatArch[s], a = arch(k);
      const L = g.legal();
      let d = B.decide(g, s, rng);
      if (!probe && st === 'river' && g.players.filter((q, i) => i !== s && g.inHand(q)).length === 1 && (L.canCheck ? streetRaises === 0 : streetRaises === 1 && !faced.has(s))) {
        const p = g.players[s], R = riv(k), E = PB.equityVsRandom(g.board, 1, p.cards[0], p.cards[1]);
        const weak = E < RIVER_WEAK, strong = E >= RIVER_STRONG, pot = g.totalPot;
        const dist = PB.modelDist(params[k], E, { canCheck: L.canCheck, toCall: L.toCall, pot, cb: g.currentBet, rc: g.raiseCount, canRaise: L.canRaise, maxTo: L.maxTo, sb: g.sb, opps: 1, street: 'river' });
        const pR = dist.filter(x => x.type === 'raise').reduce((t, x) => t + x.p, 0);
        if (L.canCheck) { // checked to: does he bet, with what, at what size
          const pL = dist.filter(x => x.type === 'raise' && x.to >= RIVER_LARGE * pot).reduce((t, x) => t + x.p, 0);
          R.chk++; R.mBets += pR; R.mLarge += pL; if (weak) { R.mBetsWeak += pR; R.mLargeWeak += pL; }
          if (d.type === 'raise') { const lg = d.to >= RIVER_LARGE * pot; R.bets++; if (lg) R.betsLarge++; if (weak) { R.betsWeak++; if (lg) R.betsLargeWeak++; } }
        } else { // facing the first river bet: raises (value or bluff), and medium hands calling
          const med = E >= RIVER_MED && E < RIVER_STRONG, medSize = L.toCall >= 0.45 * (pot - L.toCall) && L.toCall < 0.85 * (pot - L.toCall);
          const pC = dist.filter(x => x.type === 'call').reduce((t, x) => t + x.p, 0);
          R.face++; R.mRaises += pR; if (strong) R.mRaisesStrong += pR;
          if (d.type === 'raise') { R.raises++; if (strong) R.raisesStrong++; }
          if (weak) { R.weakFace++; R.mWeakRaises += pR; if (d.type === 'raise') R.weakRaises++; }
          if (med && medSize) { R.medFace++; R.mMedCalls += pC + pR; if (d.type !== 'fold') R.medCalls++; }
        }
      }
      if (st === 'preflop') {
        if (d.type === 'raise') { pr.add(s); vp.add(s); } else if (d.type === 'call') vp.add(s);
      } else {
        if (probe && d.type === 'raise' && L.canCheck && streetRaises === 0) { // resize the first bet of the street
          const f = PROBE_FRACS[Math.floor(mrng() * PROBE_FRACS.length)];
          d = { type: 'raise', to: Math.max(L.minTo, Math.min(L.maxTo, Math.round(g.totalPot * f / g.sb) * g.sb)) };
        }
        if (d.type === 'raise') a.betsRaises++; else if (d.type === 'call') a.calls++;
        if (L.toCall > 0 && streetRaises === 1 && !faced.has(s)) { // facing the first bet of the street, first time
          faced.add(s);
          const opps = g.players.filter((q, i) => i !== s && g.inHand(q)).length;
          const way = opps >= 2 ? 'mw' : 'hu';
          const sz = sizeClass(firstBet / Math.max(1, streetPot));
          const c = cell(k, st, way, sz), ca = cell(k, st, way, 'all');
          const folded = d.type === 'fold';
          c.n++; ca.n++; if (folded) { c.fold++; ca.fold++; }
          if (srng() < rateOf(st, k)) {
            const p = g.players[s];
            const E = PB.equityVsRandom(g.board, opps, p.cards[0], p.cards[1]);
            const dist = PB.modelDist(params[k], E, { canCheck: false, toCall: L.toCall, pot: g.totalPot, cb: g.currentBet, rc: g.raiseCount, canRaise: L.canRaise, maxTo: L.maxTo, sb: g.sb, opps, street: st });
            const pf = dist.filter(x => x.type === 'fold').reduce((t, x) => t + x.p, 0);
            c.mN++; ca.mN++; c.mFold += pf; ca.mFold += pf;
          }
        }
      }
      g.act(d.type, d.to);
      if (st !== 'preflop' && d.type === 'raise' && g.street === st) { if (streetRaises === 0) firstBet = g.currentBet; streetRaises++; }
      if (!flopSeen && g.street === 'flop' && !g.handOver) { flopSeen = true; g.players.forEach((p, i) => { if (!p.folded && !p.out) { sawFlop.add(i); arch(seatArch[i]).flops++; } }); }
    }
    for (let s = 0; s < 8; s++) { const a = arch(seatArch[s]); a.obs++; if (vp.has(s)) a.vpip++; if (pr.has(s)) a.pfr++; }
    if (g.result && g.result.showdown) g.players.forEach((p, i) => { if (!p.folded && !p.out && sawFlop.has(i)) arch(seatArch[i]).sd++; });
  }
  const out = {};
  for (const [k, a] of Object.entries(A)) {
    const fold = {};
    for (const [key, c] of Object.entries(a.cell)) fold[key] = { n: c.n, bot: c.n ? 100 * c.fold / c.n : null, mN: c.mN, model: c.mN ? 100 * c.mFold / c.mN : null };
    out[k] = { obs: a.obs, vpip: 100 * a.vpip / a.obs, pfr: 100 * a.pfr / a.obs, wtsd: a.flops ? 100 * a.sd / a.flops : null, af: a.calls ? a.betsRaises / a.calls : null, flops: a.flops, fold, river: a.river || null };
  }
  return { seed, hands, probe, arch: out };
}

if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
  const r = await poolSim({ root: path.resolve(arg('root', '.')), seed: +arg('seed', 5300001), hands: +arg('hands', 20000), probe: process.argv.includes('--probe') });
  for (const [k, a] of Object.entries(r.arch)) {
    console.log(k.padEnd(8), 'obs', a.obs, 'vpip', a.vpip.toFixed(1), 'pfr', a.pfr.toFixed(1), 'wtsd', a.wtsd?.toFixed(1), 'af', a.af?.toFixed(2));
    for (const key of Object.keys(a.fold).sort()) { const f = a.fold[key]; if (key.endsWith('.all') || r.probe) console.log('   ', key.padEnd(18), 'n', String(f.n).padStart(6), 'bot', f.bot?.toFixed(1).padStart(5), 'model', f.model == null ? '  -' : f.model.toFixed(1).padStart(5), 'mN', f.mN); }
  }
}

// worker-thread runner (tools/heal/pool-target-test.js runs seeds x passes in parallel)
if (!isMainThread && workerData && workerData.__poolSim) poolSim(workerData.__poolSim).then(r => parentPort.postMessage(r)).catch(e => parentPort.postMessage({ error: String(e.stack || e) }));
export function poolSimWorker(opts) {
  return new Promise((res, rej) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { __poolSim: opts } }); w.on('message', m => (m.error ? rej(new Error(m.error)) : res(m))); w.on('error', rej); });
}
