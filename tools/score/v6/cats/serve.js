// Serve (25): day-1 leak share (8), session length (5), L-fresh placement round -> first leak (6), L-post postflop items (6).
import { Checks, sec } from '../lib.js';
import { simImprove, simFresh, simPost, memo, LEARNERS } from '../learners.js';
export const DEFS = [['serve.leak-share', 8], ['serve.session-length', 5], ['serve.fresh-placement', 6], ['serve.post-items', 6]];
const aimed = (it, top) => it.leakAttr != null && it.leakAttr !== '' ? (top ? it.leakAttr === top : true) : (it.leakAttr == null && !!it.planted && (top ? it.planted === top : true));
export async function run(env) {
  const cs = Checks('serve', DEFS);
  await sec(cs, ['serve.leak-share', 'serve.session-length'], async () => {
    const o = await memo(env, 'improve', simImprove); const d = o.day1;
    if (!d) return cs.zero(['serve.leak-share', 'serve.session-length'], 'no day-1 session: ' + (o.error || ''));
    const drills = d.items.filter(i => /^drill/.test(i.judgment)); const top = o.l.leaks[0].key; // UTG leak is the priced top leak (ev 0.30 vs 0.15)
    const n = drills.length, k = drills.filter(i => aimed(i, top)).length, share = n ? k / n : 0;
    const full = share >= 0.5 && share <= 0.85;
    const pts = !n ? 0 : full ? 8 : share < 0.5 ? 8 * share / 0.5 : 8 * Math.max(0, 1 - (share - 0.85) / 0.15);
    cs.set('serve.leak-share', pts, `${d.mode} mode, ${k}/${n} day-1 drill items aimed at top leak "${top}" (share ${(share * 100).toFixed(0)}%, full marks 50-85%); aimed = data-leak equals key, or (no data-leak attr) the on-screen spot matches the planted leak`);
    if (d.mode !== 'today') cs.set('serve.session-length', 0, 'no #modeToday: no Today session to time (drills fallback measured ' + Math.round(d.seconds) + ' s over ' + d.items.length + ' items)');
    else { const m = d.seconds / 60; const pts2 = m >= 8 && m <= 12 ? 5 : 5 * Math.max(0, 1 - (m < 8 ? 8 - m : m - 12) / 6); cs.set('serve.session-length', pts2, `estimated ${m.toFixed(1)} min from ${d.items.length} drills + ${d.hands} hand blocks of measured simulated item seconds (8-12 min full)`); }
  });
  await sec(cs, ['serve.fresh-placement'], async () => {
    const o = await memo(env, 'fresh', simFresh); const d = o.day1;
    if (!d || d.mode !== 'today') return cs.set('serve.fresh-placement', 0, 'no #modeToday: no placement round for L-fresh' + (o.error ? ' (' + o.error.slice(0, 80) + ')' : ''));
    const plc = d.steps.includes('placement'); const lk = d.placementLeak;
    cs.set('serve.fresh-placement', (plc ? 3 : 0) + (lk && lk.key ? 3 : 0), `placement step ${plc ? 'shown' : 'missing'}; first leak element [data-placement-leak] ${lk ? 'named "' + lk.key + '"' : 'missing'}; steps seen: ${d.steps.join('>')}`);
  });
  await sec(cs, ['serve.post-items'], async () => {
    const o = await memo(env, 'post', simPost); const d = o.day1;
    if (!d) return cs.set('serve.post-items', 0, 'no session: ' + (o.error || ''));
    const dr = d.items.filter(i => /^drill/.test(i.judgment)), post = dr.filter(i => /postflop/.test(i.judgment) && /^flop\b/i.test(i.spot) && /facing/i.test(i.spot));
    const share = dr.length ? post.length / dr.length : 0, first = dr[0] && post.includes(dr[0]);
    const pts = share >= 0.5 ? 6 : 6 * share / 0.5;
    cs.set('serve.post-items', pts * (first ? 1 : 0.8), `${d.mode} mode: ${post.length}/${dr.length} items are flop-facing-a-bet postflop spots (>=50% needed incl. item 1; item 1 ${first ? 'is' : 'is not'} one); drills.n was 0 (fresh)`);
  });
  return cs.list();
}
