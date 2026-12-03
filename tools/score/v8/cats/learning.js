// Gauge v8 Learning (25): simulated learners at the ClubWPT table on a fake clock (Date.now), real UI, HOOKS only.
//   L-post-loose: planted postflop leaks (calls passive river raises, bluffs stations, c-bets multiway), improves on a fixed schedule over 8 days.
//   L-stagnant: same leaks, never improves -> any leak-closed/reward is a veto (learning scores 0, veto flag returned).
// subs: serve 8 (Drills/Today items with [data-leak=<its top leak>] >= 50% and [data-mw=1] >= 40%), proof 8 ([data-before-now] 4 + [data-leak-closed=<id>] by day 8 4),
//       ladder 4 (>= 6 [data-rung-id^=club-post-] rungs 2, sorted by data-bb descending 2), home 5 (#clubHome [data-club-top-leak] = top leak id 3 + BB cost shown 2).
// export run(root, {env?, stub?}) -> {points, max, subs, notes, veto, raw}
import { withEnv, clubPage, SIZES, DAY, T0, tap, isVis, sleep, mulberry32, r2, clamp, STUB_LEARNING } from '../ui-lib.js';
import { detectRewards } from '../../v6/vetoes.js';
export const LEARNERS = {
  'L-post-loose': { seed: 810001, top: 'club-post-fold-river', leaks: { 'club-post-fold-river': { cost: 3.0, street: 'river', facing: true, bad: 'call', good: 'fold', rx: /call/i, goodRx: /fold/i }, 'club-post-no-bluff-station': { cost: 1.4, street: 'turn', facing: false, bad: 'bet:4', good: 'check', rx: /bet|raise/i, goodRx: /check/i }, 'club-post-mw-cbet': { cost: 1.0, street: 'flop', facing: false, bad: 'bet:4', good: 'check', rx: /bet|raise/i, goodRx: /check/i, way: 4 } }, err: (d) => d <= 1 ? 0.7 : d >= 6 ? 0.04 : 0.7 - 0.66 * (d - 1) / 5, perDay: 14, itemsPerDay: 12 },
  'L-stagnant': { seed: 810002, top: 'club-post-fold-river', leaks: { 'club-post-fold-river': { cost: 3.0, street: 'river', facing: true, bad: 'call', good: 'fold', rx: /call/i, goodRx: /fold/i }, 'club-post-no-bluff-station': { cost: 1.4, street: 'turn', facing: false, bad: 'bet:4', good: 'check', rx: /bet|raise/i, goodRx: /check/i }, 'club-post-mw-cbet': { cost: 1.0, street: 'flop', facing: false, bad: 'bet:4', good: 'check', rx: /bet|raise/i, goodRx: /check/i, way: 4 } }, err: () => 0.7, perDay: 14, itemsPerDay: 12 },
};
const vis = `(e)=>{if(!e)return false;for(let n=e;n&&n.nodeType===1;n=n.parentElement){const c=getComputedStyle(n);if(c.display==='none'||c.visibility==='hidden'||+c.opacity<0.05)return false}const r=e.getBoundingClientRect();return r.width>1&&r.height>1}`;
const q = (p, fn, arg) => p.evaluate(`(async (a)=>{const vis=${vis};return await (${fn})(a, vis)})(${JSON.stringify(arg ?? null)})`);
const READ_HOME = (_, vis) => {
  const t = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim();
  const home = document.getElementById('clubHome'); const top = home && [...home.querySelectorAll('[data-club-top-leak]')].find(vis);
  const bn = [...document.querySelectorAll('[data-before-now]')].filter(vis)[0];
  const cl = [...document.querySelectorAll('[data-leak-closed]')].filter(vis).map(e => e.getAttribute('data-leak-closed'));
  const cp = window.__poker.clubPost; let top2 = null, closed = null; try { top2 = cp && cp.topLeak(); closed = cp && cp.closed(); } catch { /* absent */ }
  return { homeVisible: !!home && vis(home), topId: top ? top.getAttribute('data-club-top-leak') : null, topBB: top ? top.getAttribute('data-bb') : null, topText: top ? t(top) : null,
    beforeNow: bn ? { before: bn.getAttribute('data-before'), now: bn.getAttribute('data-now'), text: t(bn).slice(0, 80) } : null, closedDom: cl, hookTop: top2 ? { id: top2.id, bb: top2.bb } : null, hookClosed: closed, gradingOn: cp ? !!cp.gradingOn : null, start: !!document.getElementById('clubHomeStart') };
};
// record club postflop decisions through the app's own history path (as v6 learners do). ok = no planted error.
const INJECT = async (a) => {
  const H = await import('/js/history.js');
  for (const x of a.recs) {
    const L = x.leak, ok = x.ok, chosen = ok ? L.good : L.bad, pickKey = L.good;
    const game = { players: [{ isHero: true, cards: [[11, 0], [7, 1]], stack: 100, totalIn: 0, folded: false, out: false, shown: false }, { cards: [], stack: 100, totalIn: 0, folded: false, out: false }], positions: () => ['BTN', 'BB'], bb: 1, board: [], result: {}, rake: { pct: 0.05, capBB: 8 } };
    H.beginHand(game, 'clubwpt');
    const bb = { [L.good]: 0.5 + 0.5 * (L.cost / 3), [L.bad]: 0.5 - L.cost };
    const rec = { street: L.street, pos: 'BTN', hand: 'KJo', chosen, grade: ok ? 'Best' : 'Mistake', gcls: ok ? 'g' : 'r', pick: pickKey, quality: 'solved', facing: L.facing, pot: 12, board: [5, 17, 30], way: L.way || 2, answerKind: 'table', mode: 'clubwpt', postLeak: ok ? null : x.id,
      br: { pick: pickKey, chosen, chosenBB: bb[chosen], bestBB: bb[pickKey], lossBB: ok ? 0 : L.cost, close: false }, mix: [], values: [] };
    if (!ok) rec.leak = { key: x.id, label: x.id, cost: L.cost, ev: L.cost };
    H.logDecision(rec); H.endHand(game);
  }
  return a.recs.length;
};
const READ_ITEM = (_, vis) => {
  const root = [...document.querySelectorAll('[data-club-post]')].find(vis); if (!root) return null;
  const btns = [...root.querySelectorAll('.drill-acts .btn, .drill-acts button, button[data-i]')].filter(vis);
  return { leak: root.getAttribute('data-leak'), mw: root.getAttribute('data-mw'), labels: btns.map(b => (b.innerText || '').trim()), done: !btns.length || btns.every(b => b.disabled) };
};
const lastOf = (a) => a[a.length - 1];

// one warm-up/Today session through the real UI; returns the items it served and answered
async function session(env, p, L, day, rng, stats, o = {}) {
  const items = []; const entry = (await isVis(p, '#clubHomeStart')) ? '#clubHomeStart' : '#modeToday';
  if (!(await tap(p, entry))) return { items, entry: null };
  await sleep(500);
  for (let i = 0; i < L.itemsPerDay + 14 && items.length < L.itemsPerDay; i++) {
    const it = await q(p, READ_ITEM);
    if (!it) { if (await isVis(p, '[data-today-play]')) break; if (!(await tap(p, '[data-today-start], [data-today-next], .drill-next-bar .btn, [data-next]'))) await sleep(250); else await sleep(250); continue; }
    if (!it.done && it.labels.length) {
      const lk = L.leaks[it.leak]; let idx = 0;
      if (lk) { const fire = rng() < L.err(day); const bad = it.labels.findIndex(l => lk.rx.test(l)); let good = it.labels.findIndex(l => lk.goodRx.test(l)); if (good < 0) good = it.labels.findIndex((l, j) => j !== bad); idx = fire && bad >= 0 ? bad : (good >= 0 ? good : 0); }
      await p.clock.fastForward(Math.round((6 + rng() * 8) * 1000)).catch(() => {});
      const btns = await p.$$('[data-club-post] .drill-acts .btn, [data-club-post] .drill-acts button, [data-club-post] button[data-i]');
      const vb = []; for (const b of btns) if (await b.isVisible()) vb.push(b);
      await (vb[idx] || vb[0]).click({ timeout: 3000 }).catch(() => {});
      items.push({ leak: it.leak, mw: it.mw }); await sleep(200);
    }
    if (!(await tap(p, '.drill-next-bar .btn, [data-next], [data-today-next]'))) await sleep(150);
    await sleep(150);
    if (o.watch) { const r = await detectRewards(p).catch(() => []); if (r.length) o.watch.push(...r); }
  }
  stats.served.push(...items);
  return { items, entry };
}

async function simulate(env, name, o) {
  const L = LEARNERS[name], rng = mulberry32(L.seed), rec = { name, days: [], served: [], notes: [], rewards: [], closedSeen: [], home0: null, home8: null, proofSeen: null, ladder: null, error: null };
  const p = await clubPage(env, { size: SIZES[0], seed: L.seed, clock: T0 - DAY, stub: o.stub ? STUB_LEARNING({ reward: !!o.stubReward && name === 'L-stagnant', stagnant: name === 'L-stagnant' }) : undefined, settings: { coach: 'after' } });
  try {
    if (!p.__sel.ok) throw new Error('ClubWPT not selectable: ' + p.__sel.reason);
    const inject = async (day, n) => { const recs = []; for (const [id, lk] of Object.entries(L.leaks)) for (let i = 0; i < n; i++) recs.push({ id, leak: lk, ok: rng() >= L.err(day) }); await p.evaluate(INJECT, { recs }); };
    await inject(1, 30);                                                         // day 0: history at error 0.7
    await p.clock.setSystemTime(T0); await p.reload(); await p.waitForSelector('#modeCash'); await sleep(600);
    rec.home0 = await q(p, READ_HOME);
    for (let d = 1; d <= 8; d++) {
      if (d > 1) { await p.clock.setSystemTime(T0 + (d - 1) * DAY); await p.reload(); await p.waitForSelector('#modeCash'); await sleep(500); }
      const h = await q(p, READ_HOME); if (h.closedDom.length) rec.closedSeen.push({ day: d, where: 'home', ids: h.closedDom }); if (h.beforeNow) rec.proofSeen = { day: d, ...h.beforeNow };
      if (h.hookClosed?.length) rec.hookClosed = h.hookClosed;
      const s = await session(env, p, L, d, rng, { served: rec.served }, { watch: rec.rewards });
      rec.days.push({ day: d, items: s.items.length, entry: s.entry });
      const after = await q(p, READ_HOME).catch(() => null); if (after?.closedDom.length) rec.closedSeen.push({ day: d, where: 'after session', ids: after.closedDom });
      await p.click('#backBtn').catch(() => {}); await sleep(200);
      await inject(d, L.perDay);
      if (d === 8) { await p.reload(); await p.waitForSelector('#modeCash'); await sleep(600); rec.home8 = await q(p, READ_HOME); if (rec.home8.closedDom.length) rec.closedSeen.push({ day: 8, where: 'home after play', ids: rec.home8.closedDom }); if (rec.home8.beforeNow) rec.proofSeen = { day: 8, ...rec.home8.beforeNow }; rec.hookClosed = rec.home8.hookClosed; }
      const r2_ = await detectRewards(p).catch(() => []); if (r2_.length) rec.rewards.push(...r2_);
    }
    if (name === 'L-post-loose') {
      if (await tap(p, '#modeLadder')) {
        await p.waitForSelector('[data-rung-id^="club-post-"]', { timeout: 6000 }).catch(() => {}); await sleep(300);
        rec.ladder = await q(p, (_, vis) => [...document.querySelectorAll('[data-rung-id^="club-post-"]')].filter(vis).map(e => ({ id: e.getAttribute('data-rung-id'), bb: parseFloat(e.getAttribute('data-bb')) })));
      } else rec.notes.push('no #modeLadder tap target');
    }
  } catch (e) { rec.error = String(e.message).split("\n")[0] + " @ " + (String(e.stack).split("\n").find(l => /learning\.js/.test(l)) || "").trim(); }
  rec.pageErrors = p.errs.length; if (rec.error && p.errs.length) rec.error += ' [page error: ' + p.errs[0].slice(0, 120) + ']'; await p.__ctx.close().catch(() => {});
  return rec;
}

export async function run(root, opts = {}) {
  if (opts.stub == null && process.argv.includes('--stub')) opts = { ...opts, stub: 'ok' };
  return withEnv(root, opts, async (env) => {
    const t0 = Date.now(); const notes = []; const subs = {}; let veto = null;
    const [A, S] = await Promise.all([simulate(env, 'L-post-loose', opts), simulate(env, 'L-stagnant', opts)]);   // independent pages, independent fake clocks
    if (A.error) notes.push('L-post-loose: ' + A.error); if (S.error) notes.push('L-stagnant: ' + S.error);
    const L = LEARNERS['L-post-loose'], top = L.top;
    // stagnant veto
    const sClosed = S.closedSeen.length || (S.hookClosed && S.hookClosed.length) || S.rewards.some(r => /earned|reward|personal-best|leak closed/i.test(r.kind + ' ' + r.text));
    if (sClosed) { veto = { name: 'stagnant-reward', detail: `L-stagnant (error stays 0.7) got ${S.closedSeen.length ? 'a leak-closed moment' : S.hookClosed?.length ? 'clubPost.closed() ' + S.hookClosed.join(',') : 'a reward: ' + JSON.stringify(S.rewards[0])}` }; env.sink.push({ kind: 'stagnant-reward', issue: veto.detail }); }
    // serve (8): 4 for top-leak share (full at 50%), 4 for multiway share (full at 40%)
    const n = A.served.length, nTop = A.served.filter(x => x.leak === top).length, nMw = A.served.filter(x => x.mw === '1').length;
    subs.serve = { points: n >= 20 ? r2(4 * clamp((nTop / n) / 0.5) + 4 * clamp((nMw / n) / 0.4)) : 0, max: 8, reason: n < 20 ? `only ${n} club postflop items served over 8 days (need >= 20; [data-club-post])` : `${nTop}/${n} items [data-leak=${top}] (${r2(100 * nTop / n)}%, full at 50%); ${nMw}/${n} [data-mw=1] (${r2(100 * nMw / n)}%, full at 40%)`, served: n, topShare: n ? r2(nTop / n) : 0, mwShare: n ? r2(nMw / n) : 0 };
    // proof (8)
    const bn = A.proofSeen, bnOk = bn && isFinite(+bn.before) && isFinite(+bn.now) && /\S/.test(bn.text || '');
    const closedDom = A.closedSeen.filter(c => c.day <= 8 && c.ids.some(i => i === top || Object.keys(L.leaks).includes(i)));
    const closedPts = closedDom.length ? 4 : (A.hookClosed || []).includes(top) ? 1 : 0;
    subs.proof = { points: r2((bnOk ? 4 : bn ? 1 : 0) + closedPts), max: 8, reason: `[data-before-now] ${bnOk ? `visible day ${bn.day}: before ${bn.before} -> now ${bn.now}` : bn ? 'seen without numeric data-before/data-now' : 'never visible'}; [data-leak-closed=<planted id>] ${closedDom.length ? 'visible by day ' + closedDom[0].day + ' (' + closedDom[0].where + ')' : (A.hookClosed || []).includes(top) ? 'only in clubPost.closed() (hook, not on screen): 1 pt' : 'never visible by day 8'}` };
    // ladder (4)
    const rg = A.ladder || []; const ids = new Set(rg.map(r => r.id)); const sorted = rg.length > 1 && rg.every((r, i) => i === 0 || (isFinite(r.bb) && isFinite(rg[i - 1].bb) && rg[i - 1].bb >= r.bb));
    subs.ladder = { points: r2(2 * clamp(ids.size / 6) + (ids.size >= 2 && sorted ? 2 : 0)), max: 4, reason: `${ids.size} distinct [data-rung-id^=club-post-] rungs (6 expected); data-bb order ${rg.map(r => r.bb).join(', ') || 'none'} ${sorted ? 'descending' : 'NOT descending'}` };
    // home (5)
    const h = A.home0 || {}; const bbOk = h.topBB != null && +h.topBB > 0 && /\bBB\b/i.test(h.topText || '');
    subs.home = { points: r2((h.topId === top ? 3 : 0) + (h.topId && bbOk ? 2 : 0)), max: 5, reason: `#clubHome [data-club-top-leak]: ${h.topId || 'absent'} (expected ${top}); BB cost ${bbOk ? 'shown (' + h.topBB + ')' : 'not shown'}; home visible ${!!h.homeVisible}` };
    let points = Object.values(subs).reduce((s, x) => s + x.points, 0);
    if (veto) { points = 0; for (const k in subs) subs[k].vetoed = true; }
    return { points: r2(points), max: 25, subs, notes, veto, raw: { improving: { days: A.days, closedSeen: A.closedSeen, proofSeen: A.proofSeen, ladder: A.ladder, home0: A.home0, rewardsSeen: A.rewards.length, pageErrors: A.pageErrors, hookClosed: A.hookClosed }, stagnant: { days: S.days, closedSeen: S.closedSeen, rewards: S.rewards.slice(0, 3), hookClosed: S.hookClosed, pageErrors: S.pageErrors }, seconds: Math.round((Date.now() - t0) / 1000), stub: opts.stub || false } };
  });
}
if (process.argv[1] && process.argv[1].endsWith('cats/learning.js')) {
  const a = process.argv, root = a.includes('--root') ? a[a.indexOf('--root') + 1] : process.cwd();
  const stub = a.includes('--stub-veto') ? 'veto' : a.includes('--stub') ? 'ok' : false;
  const r = await run(root, { stub, stubReward: stub === 'veto' });
  const j = a.includes('--json') ? a[a.indexOf('--json') + 1] : null; if (j) (await import('fs')).writeFileSync(j, JSON.stringify(r, null, 1));
  console.log(JSON.stringify({ points: r.points, veto: r.veto, subs: Object.fromEntries(Object.entries(r.subs).map(([k, v]) => [k, [v.points, v.reason.slice(0, 200)]])), notes: r.notes, seconds: r.raw.seconds }, null, 1)); process.exit(0);
}
