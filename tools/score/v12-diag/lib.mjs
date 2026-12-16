// Gauge v12-diag: the planted leaks for the serve claim (claims.md S, U). Real recorder (history.beginHand / turnStart / logDecision /
// endHand -> club-post.js), real priced drill spots, the real grade rule; same helpers as the v12-why gauge. node-only.
import { ROOT, mods, recOf, fakeGame, reset, mul, dump } from '../v12-why/lib.mjs';
export { ROOT, mods, reset, mul, dump };
const RK = '23456789TJQKA', cd = (s) => RK.indexOf(s[0]) * 4 + 'shdc'.indexOf(s[1]);
export const LC = 'club-post-light-call', OF = 'club-post-over-fold';
// plant mistakes on the given leak ids: `per` hands for each id, each a real priced drill spot of that id, wrong with probability wrongP
// (a wrong option is one the shared grade rule and the stored-record rule both call a mistake). -> the modules (mods())
export async function plantLeaks(ids, { per = 45, wrongP = 0.85, seed = 1 } = {}) {
  const m = await mods(), rnd = mul(777 + seed);
  reset(m);
  const real = Date.now; let now = 1_796_000_000_000 + seed * 1e8; Date.now = () => now;
  try {
    for (let i = 0; i < per * ids.length; i++) {
      const id = ids[i % ids.length], pool = m.byId[id]; if (!pool || !pool.length) throw new Error('no usable drill spots for ' + id);
      const sp = pool[Math.floor(rnd() * pool.length)], key = rnd() < wrongP ? sp.wrong[Math.floor(rnd() * sp.wrong.length)] : sp.pick;
      const cards = sp.hand.map(cd), board = sp.board.map(cd);
      m.H.beginHand(fakeGame(cards, board, 100), 'clubwpt'); m.H.turnStart && m.H.turnStart(); now += 6000;
      m.H.logDecision(recOf(m, sp, key));
      m.H.endHand(fakeGame(cards, board, 100 + Math.round(8 * (rnd() - 0.5)))); now += 90000;
    }
  } finally { Date.now = real; }
  m.CP.evaluate();
  return m;
}
