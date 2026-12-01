// Data safety (10): backup -> clear -> restore identical for every key (5); L-old loads equal with chances back-filled (5).
import fs from 'fs'; import path from 'path';
import { Checks, sec, newPage, closePage, sleep, tap, isVis, waitVis, reload, T0, here, scoreScreen } from '../lib.js';
import { store, LEARNERS, section, ui, injectLive, injectDrills } from '../learners.js';
import { mulberry32 } from '../lib.js';
export const DEFS = [['data.backup-restore-identical', 5], ['data.l-old-intact-backfilled', 5]];
const openData = async (p) => { if (!(await isVis(p, '#menuData'))) { await tap(p, '#menuSettings'); await sleep(300); } if (!(await tap(p, '#menuData'))) return false; await sleep(400); return true; };
export async function run(env) {
  const cs = Checks('datasafety', DEFS);
  await sec(cs, ['data.backup-restore-identical'], async () => {
    const L = LEARNERS['L-improve'], rng = mulberry32(L.seed + 3), p = await newPage(env, { seed: L.seed + 2 });
    try {
      for (const lk of L.leaks) { await injectLive(p, lk, 15, 0.5, rng); await injectDrills(p, lk, 6, 0.5, rng, {}); }
      await reload(p);
      if (!(await openData(p)) || !(await isVis(p, '#backupBtn'))) return cs.set('data.backup-restore-identical', 0, 'no #menuData / #backupBtn');
      await scoreScreen(env, p, 'phone backup');
      const before = await store(p);
      const dl = p.waitForEvent('download', { timeout: 6000 }); await tap(p, '#backupBtn'); const d = await dl;
      const f = path.join(os_tmp(), 'v6-backup-' + process.pid + '.json'); await d.saveAs(f);
      await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      await p.reload(); await p.waitForSelector('#modeCash'); await sleep(300);
      if (!(await openData(p)) || !(await isVis(p, '#restoreBtn'))) return cs.set('data.backup-restore-identical', 0, 'restore controls missing after clear');
      const fi = await p.$('input[type=file]#restoreFile'); await fi.setInputFiles(f); await tap(p, '#restoreBtn'); await sleep(800);
      await p.waitForSelector('#modeCash', { timeout: 5000 }).catch(() => {}); await sleep(500);
      const after = await store(p); const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
      const volatile = (k) => /^gz-/.test(k); const diff = [...keys].filter(k => !volatile(k) && before[k] !== after[k]);
      cs.set('data.backup-restore-identical', diff.length ? 5 * Math.max(0, 1 - diff.length / keys.size) * 0.5 : 5, diff.length ? `${diff.length}/${keys.size} keys differ after restore: ${diff.slice(0, 4).join(',')}` : `all ${keys.size} localStorage keys byte-identical after backup -> clear -> restore`);
      fs.rmSync(f, { force: true });
    } finally { await closePage(p); }
  });
  await sec(cs, ['data.l-old-intact-backfilled'], async () => {
    const dir = path.join(here, 'fixtures/l-old'); if (!fs.existsSync(path.join(dir, 'history.json'))) return cs.set('data.l-old-intact-backfilled', 0, 'fixtures/l-old/* not available');
    const rd = (n) => fs.readFileSync(path.join(dir, n), 'utf8');
    const storage = { 'poker-coach-history-v1': rd('history.json'), 'pc-sched-v1': rd('sched.json'), 'poker-coach-progress-v1': rd('progress.json') };
    const p = await newPage(env, { seed: LEARNERS['L-old'].seed, storage });
    const LS = section(env, 'L-old'); ui(LS, 'loaded fixtures/l-old via init script before app start (UI load only, 0 days)');
    try {
      await sleep(600); await p.evaluate(() => 0);
      const got = await store(p); const J = (s) => { try { return JSON.parse(s); } catch { return null; } };
      const h0 = J(storage['poker-coach-history-v1']), h1 = J(got['poker-coach-history-v1']);
      const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      const parts = { hands: eq(h0?.hands, h1?.hands) && (h0?.hands?.length || 0) > 0, leaks: eq(h0?.leaks, h1?.leaks), sched: eq(J(storage['pc-sched-v1'])?.items, J(got['pc-sched-v1'])?.items), sessions: eq(J(storage['poker-coach-progress-v1'])?.sessions, J(got['poker-coach-progress-v1'])?.sessions) };
      const intact = Object.values(parts).filter(Boolean).length;
      const ch = await p.evaluate(async () => { try { const C = await import('/js/chances.js'); const s = C.summary(); return s; } catch { return null; } });
      const keyed = Object.keys(got).filter(k => /^pc-chances/.test(k));
      const filled = ch ? (JSON.stringify(ch).match(/\d+/g) || []).some(x => +x > 0) : keyed.length > 0 && keyed.some(k => (got[k] || '').length > 20);
      LS.measured = { hands: h1?.hands?.length, parts, chancesBackfilled: filled };
      cs.set('data.l-old-intact-backfilled', (intact / 4) * 3 + (filled ? 2 : 0), `L-old (300 hands) loaded: ${Object.entries(parts).map(([k, v]) => k + (v ? ' equal' : ' CHANGED')).join(', ')}; chances ${filled ? 'back-filled' : 'not back-filled (no js/chances.js summary / pc-chances key)'}`);
    } finally { await closePage(p); }
  });
  return cs.list();
}
import os from 'os'; function os_tmp() { return os.tmpdir(); }
