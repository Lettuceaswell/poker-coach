// Return (15): day-1 misses back on day 2 (4), due counts on home days 2/4/8 (4), summary names tomorrow (3), day-8 items follow 1/3/7 (4).
import { Checks, sec } from '../lib.js';
import { simImprove, memo, store } from '../learners.js';
export const DEFS = [['return.misses-back-day2', 4], ['return.due-counts', 4], ['return.summary-tomorrow', 3], ['return.schedule-1-3-7', 4]];
export async function run(env) {
  const cs = Checks('return', DEFS);
  const o = await memo(env, 'improve', simImprove);
  await sec(cs, ['return.misses-back-day2'], async () => {
    if (!o.day1 || !o.day2) return cs.set('return.misses-back-day2', 0, 'sessions missing: ' + (o.error || ''));
    const missed = o.day1.items.filter(i => !i.correct); if (!missed.length) return cs.set('return.misses-back-day2', 0, 'learner missed nothing on day 1 (cannot test)');
    const sched = await o.page.evaluate(() => { try { return JSON.parse(localStorage.getItem('pc-sched-v1')) } catch { return null; } });
    const spots = new Set(missed.map(i => i.spot)); const first = o.day2.items.slice(0, 6);
    const back = first.filter(i => spots.has(i.spot)).length, dueFirst = Math.min(missed.length, 6);
    // the miss must be due at all (sched store) AND appear among the first items of day 2
    const nDue = o.home.d2?.schedDue ?? 0;
    cs.set('return.misses-back-day2', nDue > 0 ? 4 * Math.min(1, back / Math.max(1, Math.min(3, dueFirst))) : 0, `${missed.length} day-1 misses; sched items due on day 2: ${nDue}; ${back} of the first ${first.length} day-2 items repeat a day-1 missed spot (${o.day2.mode} mode)`);
  });
  await sec(cs, ['return.due-counts'], async () => {
    let pts = 0; const det = [];
    for (const d of [2, 4, 8]) { const h = o.home['d' + d]; const n = h?.dueCountText != null ? parseInt((h.dueCountText.match(/\d+/) || [''])[0], 10) : NaN; const ok = h?.dueCountVisible && n > 0 && Math.abs(n - (h.schedDue ?? n)) <= Math.max(2, 0.25 * n); if (ok) pts += 4 / 3; det.push(`d${d}: ${h?.dueCountVisible ? n : 'no [data-due-count]'} (sched ${h?.schedDue})`); }
    cs.set('return.due-counts', pts, 'home [data-due-count] vs pc-sched-v1 due items: ' + det.join(', '));
  });
  await sec(cs, ['return.summary-tomorrow'], async () => {
    const s = o.day1?.summary;
    if (!s) return cs.set('return.summary-tomorrow', 0, o.day1?.mode === 'today' ? 'Today ended without a summary step' : 'no #modeToday: no end summary');
    const d = s.due.filter(x => x.why); cs.set('return.summary-tomorrow', d.length ? 3 : s.due.length ? 1.5 : 0, `${s.due.length} [data-due-tomorrow] items, ${d.length} with data-why`);
  });
  await sec(cs, ['return.schedule-1-3-7'], async () => {
    const st = await o.page.evaluate(() => { try { return JSON.parse(localStorage.getItem('pc-sched-v1')); } catch { return null; } });
    if (!st?.items) return cs.set('return.schedule-1-3-7', 0, 'no pc-sched-v1');
    const STEPS = [1, 3, 7, 16]; let ok = 0, tot = 0, bad = [];
    for (const [id, m] of Object.entries(o.model)) { const e = st.items['pre|' + id]; tot++; if (e && e.step === m.step && e.due - e.last === STEPS[m.step]) ok++; else if (bad.length < 3) bad.push(id + ':' + (e ? `step ${e.step} vs ${m.step}` : 'missing')); }
    const day8 = o.day8; const reach = day8 ? 1 : 0.5;
    cs.set('return.schedule-1-3-7', tot ? 4 * (ok / tot) * reach : 0, `${ok}/${tot} drilled items match the 1/3/7/16 model (miss->1 day, first right->3, then 7, 16); day-8 session ${day8 ? 'driven via ' + day8.mode : 'not run (x0.5)'}${bad.length ? '; mismatches ' + bad.join(' ') : ''}. Weakness: module-level drills call the app's schedule.record itself`);
  });
  return cs.list();
}
