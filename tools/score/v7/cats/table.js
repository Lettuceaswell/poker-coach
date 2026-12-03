// Table (20): node sims 8 and 7 seats with rake, positions, overlap at 3 sizes x 2 seat counts, first 8-max decision <= 3 s with data delayed.
import fs from 'fs'; import path from 'path';
import { Checks, sec, SIZES, newPage, closePage, selectTable, startPlay, waitHero, act, callPolicy, sleep, importRoot, exists, here, handOver, isVis } from '../lib.js';
export const DEFS = [['table.sim8', 4], ['table.sim7', 4], ['table.positions-engine', 1.5], ['table.positions-labels', 1.5], ['table.overlap', 6], ['table.first-decision', 3]];
const EXP = { 7: ['BTN', 'SB', 'BB', 'UTG', 'MP', 'HJ', 'CO'], 8: ['BTN', 'SB', 'BB', 'UTG', 'UTG1', 'MP', 'HJ', 'CO'] };
const lcg = (s) => () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const BB = 10, RAKE = { pct: 0.05, capBB: 8 };

async function sim(root, n, hands, seed) {
  const E = await importRoot(root, 'js/engine.js'), B = await importRoot(root, 'js/bots.js');
  const rng = lcg(seed); const g = new E.Game({ sb: 5, bb: BB, rng, rake: RAKE });
  const taken = new Set(); const pool = !!B.CLUB_PERSONAS && !!B.CLUB_WEIGHTS;
  for (let i = 0; i < n; i++) g.addPlayer({ ...(pool ? B.makeBot(taken, rng, { pool: 'clubwpt' }) : B.makeBot(taken, rng)), stack: 1000 });
  const r = { n, hands: 0, hang: false, drift: 0, rakeTotal: 0, rakeBad: 0, preflopRake: 0, poolBots: pool, posBad: 0, error: null };
  const t0 = Date.now();
  try {
    for (let h = 0; h < hands; h++) {
      if (Date.now() - t0 > 420000) { r.error = 'sim wall limit 420 s'; break; }
      for (const p of g.players) if (p.stack < BB) p.stack = 1000;
      const before = g.players.reduce((s, p) => s + p.stack, 0);
      g.startHand();
      let steps = 0;
      while (!g.handOver) { if (++steps > 600) { r.hang = true; break; } const d = B.decide(g, g.toAct, rng); g.act(d.type, d.to); }
      if (r.hang) break;
      const rake = g.result?.rake || 0, after = g.players.reduce((s, p) => s + p.stack, 0);
      if (after + rake !== before) r.drift++;
      r.rakeTotal += rake;
      const flop = (g.board || []).length >= 3;
      if (rake > 0 && !flop) r.preflopRake++;
      const won = (g.result?.winners || []).reduce((s, w) => s + (w.amount || 0), 0) + rake;
      if (rake > Math.min(RAKE.pct * won, RAKE.capBB * BB) + 1) r.rakeBad++;
      r.hands++;
    }
  } catch (e) { r.error = String(e.message).split('\n')[0]; }
  return r;
}
function scoreSim(r) {
  if (r.error && !r.hands) return [0, `sim crashed before hand 1: ${r.error}`];
  const parts = [r.hands >= 2000 ? 1.5 : 1.5 * r.hands / 2000, r.hang ? 0 : 1, r.drift === 0 ? 1 : 0, (r.rakeTotal > 0 && r.preflopRake === 0 && r.rakeBad === 0) ? 0.5 : 0];
  return [parts.reduce((a, b) => a + b, 0), `${r.hands} hands, hang=${r.hang}, chips+rake drift hands=${r.drift}, rake total ${r.rakeTotal}, rake on no-flop hands=${r.preflopRake}, rake over 5%/8bb cap=${r.rakeBad}, pool bots ${r.poolBots ? 'on' : 'absent (default personas)'}${r.error ? ', error: ' + r.error : ''}`];
}
async function enginePositions(root) {
  const E = await importRoot(root, 'js/engine.js'); const out = {};
  for (const n of [7, 8]) {
    let bad = 0, err = null;
    try {
      const g = new E.Game({ sb: 5, bb: BB, rng: lcg(5 + n) });
      for (let i = 0; i < n; i++) g.addPlayer({ name: 'p' + i, stack: 1000 });
      for (let h = 0; h < n; h++) { g.startHand(); const pos = g.positions(); for (let k = 0; k < n; k++) if (pos[(g.button + k) % n] !== EXP[n][k]) bad++; }
    } catch (e) { err = String(e.message).split('\n')[0]; bad = 99; }
    out[n] = { bad, err };
  }
  return out;
}
const SEATCHK = (sat, sab) => {
  const vis = (e) => { for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden') return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const R = (e) => e.getBoundingClientRect(); const viol = [];
  const inter = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const items = [];
  for (const s of document.querySelectorAll('#seats .seat')) for (const e of s.querySelectorAll('.pos,.nm,.stk')) if (vis(e) && (e.textContent || '').trim()) items.push({ e, seat: s.id });
  for (const e of document.querySelectorAll('#heroPos,#heroStack,#heroHand')) if (vis(e) && e.textContent.trim()) items.push({ e, seat: 'hero' });
  for (const a of items) {
    const r = R(a.e); if (r.left < -1 || r.right > innerWidth + 1 || r.top < sat - 1 || r.bottom > innerHeight - sab + 1) viol.push('outside ' + a.seat + ' ' + a.e.className + ' ' + Math.round(r.left) + ',' + Math.round(r.top));
    for (const b of items) if (a.seat !== b.seat && a.e < b.e && inter(r, R(b.e))) viol.push(`${a.seat}.${a.e.className.split(' ')[0]} hits ${b.seat}.${b.e.className.split(' ')[0]}`);
    for (const sel of ['#board', '#heroCards', '#actions']) { const o = document.querySelector(sel); if (o && vis(o) && !(a.seat === 'hero' && sel === '#heroCards') && inter(r, R(o))) viol.push(`${a.seat}.${a.e.className.split(' ')[0]} hits ${sel}`); }
  }
  const labels = [...document.querySelectorAll('#seats .seat .pos')].filter(vis).map(e => e.textContent.trim()); const hp = document.querySelector('#heroPos'); if (hp && hp.textContent.trim()) labels.push(hp.textContent.trim());
  return { viol: [...new Set(viol)].slice(0, 6), labels };
};
export async function run(env) {
  const cs = Checks('table', DEFS), root = env.root;
  for (const [id, n, seed] of [['table.sim8', 8, 20261203], ['table.sim7', 7, 20261204]]) await sec(cs, [id], async () => {
    const r = await sim(root, n, 2000, seed); const [pts, why] = scoreSim(r); cs.set(id, pts, `${n}-seat node sim (seed ${seed}, Game with rake 5% cap 8 BB): ` + why); cs.raw = { ...(cs.raw || {}), [id]: r };
  });
  await sec(cs, ['table.positions-engine'], async () => {
    const o = await enginePositions(root); const ok = [7, 8].filter(n => o[n].bad === 0).length;
    cs.set('table.positions-engine', 1.5 * ok / 2, `engine positions() per button seat vs HOOKS names: 7 seats ${o[7].bad === 0 ? 'ok' : 'bad ' + (o[7].err || o[7].bad)}; 8 seats ${o[8].bad === 0 ? 'ok' : 'bad ' + (o[8].err || o[8].bad)}`);
  });
  // browser: labels + overlap + timing
  const labelRes = {}, ovl = []; let anyTable = false, reasons = [];
  await sec(cs, ['table.positions-labels', 'table.overlap'], async () => {
    for (const n of [8, 7]) for (const size of SIZES) {
      const p = await newPage(env, { size, seed: 777 + n, settings: { coach: 'off', calibration: false } });
      try {
        const s = await selectTable(p, 'clubwpt', n); if (!s.ok) { reasons.push(`${n}p@${size.name}: ${s.reason}`); ovl.push({ n, size: size.name, ok: false }); continue; }
        anyTable = true; await startPlay(p);
        let okAll = true, labs = null, seen = 0;
        for (let t = 0; t < 3; t++) {
          const b = await waitHero(p, 15000); if (!b) break; seen++;
          const r = await p.evaluate(`(${SEATCHK})(${size.phone ? 47 : 0},${size.phone ? 34 : 0})`);
          const chips = await p.evaluate(`(${env.CHIPS})()`);
          if (t === 0) labs = r.labels; if (r.viol.length || chips.viol.length) { okAll = false; reasons.push(`${n}p@${size.name}: ${[...r.viol, ...chips.viol.map(v => v.key + ' ' + v.kind)].slice(0, 3).join('; ')}`); }
          await act(p, callPolicy);
        }
        ovl.push({ n, size: size.name, ok: okAll && seen > 0, seen });
        if (size === SIZES[0] && labs) labelRes[n] = labs;
      } finally { await closePage(p); }
    }
    cs.set('table.overlap', ovl.filter(x => x.ok).length, `${ovl.filter(x => x.ok).length}/6 table-size combos clean (seat labels/chips inside the safe area, no overlap, 3 hero turns each, frozen v2 CHIPS check): ` + (reasons.slice(0, 4).join(' | ') || 'none failed'));
    const okN = [8, 7].filter(n => labelRes[n] && [...labelRes[n]].sort().join() === [...EXP[n]].sort().join());
    cs.set('table.positions-labels', 1.5 * okN.length / 2, [8, 7].map(n => `${n} seats visible labels: ${labelRes[n] ? labelRes[n].join('/') : 'not reached'}`).join('; ') + (okN.length < 2 ? ' (expected ' + EXP[8].join('/') + ' and ' + EXP[7].join('/') + ')' : ''));
  });
  await sec(cs, ['table.first-decision'], async () => {
    const p = await newPage(env, { size: SIZES[0], seed: 4242, settings: { coach: 'off', calibration: false }, delay: { re: '/data/preflop-8[^/]*$', ms: 5000 } });
    try {
      const s = await selectTable(p, 'clubwpt', 8); if (!s.ok) return cs.set('table.first-decision', 0, 'ClubWPT not selectable: ' + s.reason);
      await startPlay(p); const t0 = Date.now(); const b = await waitHero(p, 9000); const dt = (Date.now() - t0) / 1000;
      cs.set('table.first-decision', !b ? 0 : dt <= 3 ? 3 : dt <= 5 ? 1 : 0, b ? `first 8-max hero decision after ${dt.toFixed(2)} s with data/preflop-8* held 5 s (<= 3 s required; 1 point to 5 s)` : 'no hero decision within 9 s');
    } finally { await closePage(p); }
  });
  const list = cs.list(); if (cs.raw) list[0].raw = cs.raw; return list;
}
