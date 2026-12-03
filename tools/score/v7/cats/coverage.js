// Coverage category (20 pts): share of hero decisions at 8-seat ClubWPT hands that the shipped table answer covers.
// Hero (seat 0) plays as a 'reg' via the shipped bots; villains are pool bots. Preflop: classifySpot(g, seat, 'clubwpt') ->
// 'exact'|'estimate'|'off' (an 'exact' whose poolMixAt result is flagged estimate/thin counts as estimate).
// Postflop: classifyPost({g, game: g, seat, mode: 'clubwpt', street}) -> 'solved'|'locked'|'estimate'. Only exact / solved / locked score.
import { imp, loadAnswerApi, mulberry32, CFG, zero, r2 } from './common.js';
const CAT = 'Coverage', PRE_PTS = 10, POST_PTS = 10, BUDGET_MS = 200000;

export async function run(root, opts = {}) {
  const ids = [['coverage.preflop', PRE_PTS], ['coverage.postflop', POST_PTS]];
  const bail = (why) => ids.map(([id, m]) => zero(id, CAT, m, why));
  try {
    const seeds = opts.seeds || CFG.COVERAGE_SEEDS, hands = opts.hands || CFG.COVERAGE_HANDS;
    const api = await loadAnswerApi(root);
    if (api.err) return bail(api.err);
    const { pa, cov } = api;
    if (!cov.classifySpot || !cov.classifyPost) return bail('classifySpot/classifyPost missing');
    const { Game } = await imp(root, 'engine.js');
    const bots = await imp(root, 'bots.js');
    if (!bots.CLUB_PERSONAS) return bail('pool unsupported: js/bots.js has no CLUB_PERSONAS');
    const pre = { exact: 0, estimate: 0, off: 0, n: 0 }, post = { solved: 0, locked: 0, estimate: 0, n: 0 }, thin = { pre: 0 };
    const t0 = Date.now(); let done = 0;
    outer: for (const seed of seeds) {
      const rng = mulberry32(seed);
      const g = new Game({ sb: 5, bb: 10, rng, rake: CFG.RAKE });
      const seat = (t) => { for (let i = 0; i < CFG.SEATS; i++) { const b = i === 0 ? { name: 'hero', persona: 'reg' } : bots.makeBot(t, rng, { pool: 'clubwpt' }); if (g.players[i]) Object.assign(g.players[i], b); else g.addPlayer({ ...b, stack: 1000 }); } };
      seat(new Set());
      for (let h = 0; h < hands; h++) {
        if (Date.now() - t0 > BUDGET_MS) break outer;
        if (h && h % 250 === 0) seat(new Set());
        for (const p of g.players) p.stack = 1000;
        g.startHand(); done++;
        while (!g.handOver) {
          const s = g.toAct;
          if (s === 0) {
            if (g.street === 'preflop') {
              let c = 'off'; try { c = cov.classifySpot(g, s, 'clubwpt') || 'off'; } catch {}
              if (c === 'exact') { try { const m = pa.poolMixAt(g, s); if (!m || m.estimate) { c = 'estimate'; thin.pre++; } } catch { c = 'off'; } }
              pre[c] = (pre[c] || 0) + 1; pre.n++;
            } else {
              let c = 'estimate'; try { c = cov.classifyPost({ g, game: g, seat: s, mode: 'clubwpt', street: g.street }) || 'estimate'; } catch {}
              post[c] = (post[c] || 0) + 1; post.n++;
            }
          }
          const d = bots.decide(g, s, rng); g.act(d.type, d.to);
        }
      }
    }
    if (!pre.n) return bail('no hero decisions sampled');
    const ps = pre.exact / pre.n, qs = post.n ? (post.solved + post.locked) / post.n : 0;
    const raw = { hands: done, pre, post, thinPreflopLabelledEstimate: thin.pre };
    return [
      { id: 'coverage.preflop', category: CAT, points: r2(PRE_PTS * ps), max: PRE_PTS, reason: `preflop exact ${(100 * ps).toFixed(1)}% of ${pre.n} hero decisions (estimate ${pre.estimate}, off ${pre.off}; thin-visit nodes labelled estimate)`, raw },
      { id: 'coverage.postflop', category: CAT, points: r2(POST_PTS * qs), max: POST_PTS, reason: `postflop solved+locked ${(100 * qs).toFixed(1)}% of ${post.n} hero decisions (solved ${post.solved}, locked ${post.locked}, estimate ${post.estimate})`, raw },
    ];
  } catch (e) { return bail('coverage sim failed: ' + (e.message || e)); }
}
