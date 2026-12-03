// worker_threads: paired simulation chunks. job = {seed, hands, pool:'clubwpt'|'reg'|'shifted', budgetMs} -> {diffs:[A-B BB per hand], a:[...], b:[...], errors, answers, ms}
// Arm A: hero postflop = brAnswer pick (pool 'clubwpt' default model). Arm B: ranges.js estimate(game, 0, null). Preflop: fixed rule below, identical in both arms.
import { parentPort, workerData } from 'node:worker_threads';
import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { mulberry32 } from './lib.js';
const root = workerData.root, imp = (f) => import(pathToFileURL(path.join(root, f)).href);
const { Game } = await imp('js/engine.js'); const Bots = await imp('js/bots.js'); const { estimate } = await imp('js/ranges.js'); const { chen } = await imp('js/cards.js');
let BR = null, brErr = null;
try { BR = await imp('js/postflop/poolbr.js'); if (typeof BR.brAnswer !== 'function' || typeof BR.spotFromGame !== 'function') { brErr = 'poolbr.js lacks brAnswer/spotFromGame'; BR = null; } } catch (e) { brErr = 'cannot load poolbr.js: ' + String(e.message).split('\n')[0]; }
const BB = 10, SB = 5, ORIG = JSON.parse(JSON.stringify(Bots.CLUB_PERSONAS)), WEIGHTS = { ...Bots.CLUB_WEIGHTS };
const hash = (...xs) => { let h = 2166136261; for (const x of xs) { h ^= (x | 0) + 0x9e3779b9; h = Math.imul(h, 16777619); } return h >>> 0; };

// Fixed hero preflop policy (documented in SCORE.md). seat 0 = hero.
function heroPre(g) {
  const L = g.legal(), p = g.players[0], c = chen(p.cards), unopened = g.currentBet <= BB, limpers = g.players.filter(q => !q.folded && q.bet === BB).length - 1;
  const raiseTo = (x) => ({ type: 'raise', to: x });
  if (unopened) return c >= 8 && L.canRaise ? raiseTo((3 + Math.max(0, limpers)) * BB) : { type: L.canCheck ? 'check' : 'fold' };
  if (g.raiseCount <= 1 && c >= 12 && L.canRaise) return raiseTo(g.currentBet * 3);
  if (c >= 11 || (c >= 9.5 && L.toCall <= 8 * BB) || (0 === g.bbI && c >= 7 && L.toCall <= 3 * BB)) return { type: 'call' };
  return { type: 'fold' };
}
const fromEstimate = (g) => {
  const e = estimate(g, 0, null), L = g.legal(); if (!e || !e.mix || !e.mix.length) return { type: L.canCheck ? 'check' : 'fold' };
  const m = e.mix[0]; return m.t === 'r' ? { type: 'raise', to: Math.round(m.to * BB) } : m.t === 'c' ? { type: L.canCheck ? 'check' : 'call' } : { type: L.canCheck ? 'check' : 'fold' };
};
let answers = 0, errors = 0, brMs = 0;
function fromBR(g, seed, budgetMs, pool) {
  const L = g.legal();
  try {
    const spot = BR.spotFromGame(g, 0, {});
    const t0 = Date.now(); const r = BR.brAnswer(spot, { pool: 'clubwpt', seed, timeBudgetMs: budgetMs }); brMs += Date.now() - t0; answers++;
    const [t, x] = String(r.pick).split(':');
    if (t === 'fold') return { type: L.canCheck ? 'check' : 'fold' };
    if (t === 'check') return { type: 'check' };
    if (t === 'call') return { type: L.canCheck ? 'check' : 'call' };
    return { type: 'raise', to: Math.round(+x * BB) };
  } catch (e) { errors++; return fromEstimate(g); }
}
const draw = (rng, W) => { let r = rng(); const ks = Object.keys(W); for (const k of ks) { r -= W[k]; if (r < 0) return k; } return ks[ks.length - 1]; };

parentPort.on('message', ({ id, job }) => {
  try {
    if (!BR) throw new Error(brErr);
    // alternative villain pools: parameters come from poolbr.js ALT_POOLS (HOOKS)
    let W = WEIGHTS;
    Object.assign(Bots.CLUB_PERSONAS, JSON.parse(JSON.stringify(ORIG)));
    if (job.pool !== 'clubwpt') {
      const A = BR.ALT_POOLS && BR.ALT_POOLS[job.pool]; if (!A) throw new Error('poolbr.js ALT_POOLS has no ' + job.pool);
      const params = A.personas || A.params || A, wts = A.weights || (job.pool === 'reg' ? { reg: 1 } : WEIGHTS);
      for (const k of Object.keys(Bots.CLUB_PERSONAS)) if (params[k] && typeof params[k].play === 'number') Bots.CLUB_PERSONAS[k] = params[k];
      W = wts;
    }
    const t0 = Date.now(), a = [], b = [];
    const rkRng = mulberry32(hash(job.seed, 99));
    const mkGame = () => { const g = new Game({ sb: SB, bb: BB, rng: mulberry32(1), rake: { pct: 0.05, capBB: 8 } });
      g.addPlayer({ name: 'hero', isHero: true, isBot: false, stack: 1000 });
      return g; };
    const G = [mkGame(), mkGame()];
    const arch = []; for (let s = 1; s < 8; s++) arch.push(draw(rkRng, W));
    for (const g of G) arch.forEach((k, i) => g.addPlayer({ name: 'b' + (i + 1), persona: k, pool: 'clubwpt', isBot: true, stack: 1000 }));
    for (let h = 0; h < job.hands; h++) {
      const res = [0, 0];
      for (let arm = 0; arm < 2; arm++) {
        const g = G[arm]; for (const p of g.players) p.stack = 1000;
        g.rng = mulberry32(hash(job.seed, h, 1)); g.startHand();
        const cnt = {};
        while (!g.handOver) {
          const s = g.toAct; let d;
          if (s === 0) {
            if (g.street === 'preflop') d = heroPre(g);
            else d = arm === 0 ? fromBR(g, hash(job.seed, h, g.street.length, g.board.length) % 100000000, job.budgetMs, job.pool) : fromEstimate(g);
          } else { const k = s + g.street + (cnt[s + g.street] = (cnt[s + g.street] || 0) + 1); d = Bots.decide(g, s, mulberry32(hash(job.seed, h, ...[...k].map(c => c.charCodeAt(0))))); }
          g.act(d.type, d.to);
        }
        res[arm] = (g.players[0].stack - 1000) / BB;
      }
      a.push(res[0]); b.push(res[1]);
    }
    parentPort.postMessage({ id, result: { a, b, errors, answers, brMs, ms: Date.now() - t0 } });
  } catch (e) { parentPort.postMessage({ id, error: String(e.message || e) }); }
});
