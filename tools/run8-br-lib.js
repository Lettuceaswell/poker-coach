// Shared helpers for the run-8 BR tests: seeded ClubWPT games advanced to a hero postflop decision.
import { Game } from '../js/engine.js';
import { makeBot, decide } from '../js/bots.js';
import { spotFromGame } from '../js/postflop/poolbr.js';
export function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// plays bots (and a hero who calls/checks) until hero faces a decision on `street`; returns {game, hero} or null
export function seededDecision(seed, { seats = 8, street = 'river', minOpp = 1 } = {}) {
  const rng = mulberry32(seed);
  const g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 8 } });
  const taken = new Set();
  for (let i = 0; i < seats; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), stack: 1000, isHero: i === 0 });
  g.startHand();
  const hero = 0;
  let guard = 0;
  while (!g.handOver && guard++ < 200) {
    const s = g.toAct;
    if (s === hero && g.street === street) {
      const live = g.players.filter(p => g.inHand(p)).length - 1;
      if (live >= minOpp) return { game: g, hero };
    }
    if (s === hero) {
      // hero: call/check preflop with decent chen else fold; postflop check/call
      const L = g.legal();
      g.act(L.canCheck ? 'check' : (g.street === 'preflop' && L.toCall > g.bb * 3 ? 'fold' : 'call'));
    } else { const d = decide(g, s, rng); g.act(d.type, d.to); }
  }
  return null;
}
export { spotFromGame };
