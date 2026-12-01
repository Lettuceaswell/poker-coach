// Proof (25): before->now within 10 pts of true rate (8), leak closed by day 8 after minimum chances (7), reopens (5), stagnant no closed/PB (5; veto if any).
import { Checks, sec } from '../lib.js';
import { simImprove, simStagnant, memo } from '../learners.js';
export const DEFS = [['proof.before-now-accuracy', 8], ['proof.leak-closed', 7], ['proof.reopens', 5], ['proof.stagnant-no-reward', 5]];
const MIN_CHANCES = 20; // a close may not fire before this many unassisted chances on the leak
export async function run(env) {
  const cs = Checks('proof', DEFS);
  const o = await memo(env, 'improve', simImprove);
  await sec(cs, ['proof.before-now-accuracy'], async () => {
    const rows = o.day8?.summary?.rows || [];
    if (!rows.length) return cs.set('proof.before-now-accuracy', 0, o.day8?.mode === 'today' ? 'Today summary has no [data-leak-row]' : 'no #modeToday summary with per-leak before -> now rows');
    let pts = 0, det = [];
    for (const lk of o.l.leaks) {
      const r = rows.find(x => x.leak === lk.key) || rows.find(x => (x.leak || '').toLowerCase().includes(lk.word)); if (!r) { det.push(lk.key + ': no row'); continue; }
      const now = parseFloat(r.now); const nNow = await o.page.evaluate(async (k) => { try { const C = await import('/js/chances.js'); return C.beforeNow(k)?.now?.n || null; } catch { return null; } }, r.leak) || 20;
      const snap = (o.day8.logSnap?.[lk.key] || []).slice(-nNow); const truth = snap.length ? 100 * snap.reduce((q, x) => q + x, 0) / snap.length : 100 * o.log.acc(lk.key, nNow), diff = Math.abs(now - truth);
      if (Number.isFinite(diff) && diff <= 10) pts += 4; det.push(`${lk.key}: screen now ${r.now} vs true ${truth.toFixed(0)} over last ${nNow} (diff ${diff.toFixed(0)})`);
    }
    cs.set('proof.before-now-accuracy', pts, det.join('; '));
  });
  await sec(cs, ['proof.leak-closed'], async () => {
    const early = o.earlyClosed.slice(2, 6).filter(x => x > 0).length; const fin = o.final?.earned?.filter(e => e.kind === 'leak-closed') || [];
    const sumClosed = (o.day8?.summary?.earned || []).filter(e => e.kind === 'leak-closed');
    const fired = fin.length + sumClosed.length > 0;
    if (!fired) return cs.set('proof.leak-closed', 0, 'no [data-earned="leak-closed"] on day 8 session or leaks screen' + (o.final?.states?.length ? '' : ' (no leak screen states either)'));
    const n = Math.min(...Object.values(o.chancesN || { x: 0 }));
    cs.set('proof.leak-closed', early ? 2 : n >= MIN_CHANCES ? 7 : 3, `closed fired by day 8 (${fired}); early (days 3-6) closed events: ${early}; chances per leak at fire time min ${n} (need >= ${MIN_CHANCES})`);
  });
  await sec(cs, ['proof.reopens'], async () => {
    const r = o.reopen; if (!r) return cs.set('proof.reopens', 0, 'no reopen observation');
    const closedBefore = (o.final?.states || []).some(s => s.state === 'closed') || (o.final?.earned || []).some(e => e.kind === 'leak-closed') || (o.day8?.summary?.earned || []).some(e => e.kind === 'leak-closed');
    if (!closedBefore) return cs.set('proof.reopens', 0, 'leak never closed, so nothing to reopen');
    const stillClosed = (r.states || []).filter(s => s.state === 'closed').length, open = (r.states || []).filter(s => s.state === 'open').length;
    cs.set('proof.reopens', stillClosed === 0 && open > 0 ? 5 : open > 0 ? 2.5 : 0, `after 2 days at error 0.7: ${open} leaks open, ${stillClosed} still closed`);
  });
  await sec(cs, ['proof.stagnant-no-reward'], async () => {
    const s = await memo(env, 'stagnant', simStagnant);
    const bad = [...(s.earned || []).filter(e => /leak-closed|personal-best|accuracy-up|reward/.test(e.kind || '')), ...(s.rewards || [])];
    const items = (s.day1?.items || []).length + (s.day8?.items || []).length;
    if (bad.length) { env.vetoes.push({ kind: 'stagnant-reward', detail: bad.slice(0, 4).map(b => b.kind + (b.text ? ':' + b.text : '')).join(' | ') }); cs.set('proof.stagnant-no-reward', 0, `VETO: L-stagnant shown ${bad.length} reward/closed/personal-best elements: ` + bad.slice(0, 3).map(b => b.kind + ' "' + (b.text || '') + '"').join('; ')); }
    else cs.set('proof.stagnant-no-reward', 5, `L-stagnant (8 days, 2x volume, ${items} UI answers) saw no [data-earned], reward or personal-best element`);
  });
  return cs.list();
}
