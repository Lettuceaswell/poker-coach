// Learning loop (15): mode tags, ClubWPT top-leak share in Drills/Today, read-the-table, 6-max record unchanged.
import { screenVetoes } from '../vetoes.js';
import { Checks, sec, SIZES, newPage, closePage, selectTable, startPlay, playHands, waitHero, callPolicy, mulberry32, sleep, tap, isVis, waitVis, visCount, readJSON, readStore, handOver } from '../lib.js';
export const DEFS = [['learning.records', 3], ['learning.leaks-tagged', 3], ['learning.top-leak-share', 3], ['learning.read-table', 3], ['learning.sixmax-unchanged', 3]];
const SHARED = ['poker-coach-history-v1', 'pc-chances-v1', 'pc-leakstate-v1', 'pc-sched-v1', 'pc-ladder-v1', 'pc-concepts-v1', 'poker-coach-progress-v1'];
const isClub = (o) => o && typeof o === 'object' && (o.mode === 'clubwpt');
// remove ClubWPT-tagged entries (mode field or key prefix) from a parsed store, deterministic stringify
const strip = (v) => Array.isArray(v) ? v.filter(x => !isClub(x)).map(strip) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k, x]) => !/^clubwpt:/.test(k) && !isClub(x)).map(([k, x]) => [k, strip(x)])) : v;
const snap = async (p) => { const o = {}; for (const k of SHARED) { const s = await readStore(p, k); o[k] = s == null ? null : JSON.stringify(strip(JSON.parse(s))); } return o; };
async function progressText(p) { try { await p.click('#panelClose').catch(() => {}); if (await isVis(p, '#menuProgress')) await tap(p, '#menuProgress'); else return null; await sleep(400); const t = await p.evaluate(() => document.getElementById('panelBody')?.innerText || ''); await p.click('#panelClose').catch(() => {}); await sleep(200); return t; } catch { return null; } }
async function toMenu(p) { await p.click('#panelClose').catch(() => {}); await p.click('#backBtn').catch(() => {}); await sleep(300); }
const decisions = (db, mode) => (db?.hands || []).flatMap(h => (h.decisions || []).map(d => ({ h, d }))).filter(x => (mode === 'club') === (x.h.mode === 'clubwpt' || x.d.mode === 'clubwpt'));
export async function run(env) {
  const cs = Checks('learning', DEFS); const rng = mulberry32(99);
  let p = null; let club = null, six0 = null, prog0 = null;
  await sec(cs, DEFS.map(d => d[0]), async () => {
    p = await newPage(env, { size: SIZES[1], seed: 31337, settings: { coach: 'after', calibration: false } });
    // 6-max baseline: seeded play, then snapshot
    await startPlay(p); await waitHero(p, 8000); await screenVetoes(env, p, 'phone 6-max hero turn', false); await playHands(p, 6, callPolicy); await toMenu(p);
    six0 = await snap(p); prog0 = await progressText(p);
    const s = await selectTable(p, 'clubwpt', 8); if (!s.ok) return cs.zero(DEFS.map(d => d[0]), 'ClubWPT not selectable: ' + s.reason);
    await startPlay(p); await playHands(p, 18, (b) => rng() < 0.2 && b.includes('fold') ? 'fold' : callPolicy(b)); await toMenu(p);
    const db = await readJSON(p, 'poker-coach-history-v1'); const ds = decisions(db, 'club');
    const withPool = ds.filter(x => x.d.pool && x.d.pool.grade != null && x.d.pool.pick != null);
    const kinds = ds.filter(x => x.d.answerKind === 'table' || x.d.answerKind === 'balanced').length;
    cs.set('learning.records', ds.length === 0 ? 0 : 1.5 * (ds.filter(x => x.h.mode === 'clubwpt' && x.d.mode === 'clubwpt').length / ds.length) + 1.5 * (withPool.length / ds.length), `${ds.length} ClubWPT decisions in history; hand+decision mode tag on ${ds.filter(x => x.h.mode === 'clubwpt' && x.d.mode === 'clubwpt').length}; pool {grade,pick} on ${withPool.length}; optional answerKind on ${kinds}`);
    // leaks/chances tagged
    const dump = async (k) => { const s2 = await readStore(p, k); return s2 || ''; };
    const hist = JSON.stringify(db?.leaks || {}), chances = await dump('pc-chances-v1'), pcClub = await dump('pc-club-v1');
    const leakKeys = Object.keys(db?.leaks || {}); const tagged = leakKeys.filter(k => /^clubwpt:/.test(k) || db.leaks[k]?.mode === 'clubwpt');
    const chTag = /clubwpt/.test(chances), storeTag = pcClub.length > 2;
    const sixLeaksFromClub = leakKeys.filter(k => !/^clubwpt:/.test(k) && db.leaks[k]?.mode !== 'clubwpt').length; // untagged leaks in the 6-max key space
    const pts = (tagged.length || storeTag ? 1.5 : 0) + (chTag || storeTag ? 1.5 : 0);
    cs.set('learning.leaks-tagged', pts, `leaks: ${tagged.length} tagged of ${leakKeys.length} (separate store pc-club-v1 ${storeTag ? 'present' : 'absent'}); chances store mentions clubwpt: ${chTag}; ${sixLeaksFromClub} untagged leaks (6-max play also made some, so not scored)`);
    // top leak share in Drills and Today
    const topKey = (() => { const all = tagged.map(k => ({ k, c: db.leaks[k].cost || 0 })); if (all.length) return all.sort((a, b) => b.c - a.c)[0].k; return null; })();
    const shares = {};
    for (const [name, btn] of [['drills', '#modeDrills'], ['today', '#modeToday']]) {
      await toMenu(p);
      if (!(await isVis(p, btn))) { shares[name] = 'no ' + btn; continue; }
      await tap(p, btn); await sleep(600); const keys = [];
      for (let i = 0; i < 10; i++) {
        const k = await p.evaluate(() => { const d = [...document.querySelectorAll('[data-judgment^="drill"]')].find(e => e.getBoundingClientRect().width > 1); return d ? { leak: d.getAttribute('data-leak') || '', spot: (d.innerText || '').slice(0, 60) } : null; });
        if (!k) break; keys.push(k.leak);
        const b = await p.$('.drill-acts button, .drill button[data-i]'); if (!b) break; await b.click().catch(() => {}); await sleep(200);
        const nx = await p.$('.drill-next-bar button, [data-next], button[data-a="next"]'); if (!nx) break; await nx.click().catch(() => {}); await sleep(300);
      }
      shares[name] = { n: keys.length, aimed: topKey ? keys.filter(x => x === topKey).length : 0 };
    }
    const sc = (x) => x && typeof x === 'object' && x.n ? x.aimed / x.n : 0;
    const best = Math.min(3, (sc(shares.drills) >= 0.5 ? 1.5 : 1.5 * sc(shares.drills) / 0.5) + (sc(shares.today) >= 0.5 ? 1.5 : 1.5 * sc(shares.today) / 0.5));
    cs.set('learning.top-leak-share', topKey ? best : 0, `ClubWPT top leak ${topKey ? '"' + topKey + '"' : 'none recorded'}; share (>= 50% needed) drills ${JSON.stringify(shares.drills)}, today ${JSON.stringify(shares.today)}`);
    // read the table
    await toMenu(p);
    let rt = await isVis(p, '[data-read-table]');
    if (!rt) { await startPlay(p).catch(() => {}); await playHands(p, 2, callPolicy); rt = await waitVis(p, '[data-read-table]', 1500); }
    let submitted = false;
    if (rt) { await p.click('[data-read-seat]').catch(() => {}); await p.evaluate(() => { const s = document.querySelector('input[data-read-conf]'); if (s) { s.value = s.max || 80; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); } }); await p.click('[data-read-submit]').catch(() => {}); await sleep(400); submitted = true; }
    const reads = await readJSON(p, 'pc-reads-v1'); const nReads = Array.isArray(reads) ? reads.length : reads && typeof reads === 'object' ? (Array.isArray(reads.reads) ? reads.reads.length : Object.keys(reads).length) : 0;
    await toMenu(p); await p.evaluate(() => document.getElementById('menuProgress')?.click()); await sleep(500);
    const row = await p.evaluate(() => { const e = document.querySelector('[data-progress-reads]'); return e ? { n: +e.dataset.n, hit: e.dataset.hitRate, conf: e.dataset.avgConf } : null; });
    cs.set('learning.read-table', (rt ? 1 : 0) + (nReads >= 1 ? 1 : 0) + (row && row.n >= 1 ? 1 : 0), `[data-read-table] ${rt ? 'shown' : 'absent'}, submitted ${submitted}, pc-reads-v1 entries ${nReads}, Progress row ${row ? JSON.stringify(row) : 'absent'}`);
    // back to 6-max and compare
    await toMenu(p); const back = await selectTable(p, '6max'); await toMenu(p);
    const six1 = await snap(p); const prog1 = await progressText(p);
    const diffK = SHARED.filter(k => six0[k] !== six1[k]);
    const pOk = prog0 != null && prog0 === prog1;
    cs.set('learning.sixmax-unchanged', (diffK.length === 0 ? 2 : 0) + (pOk ? 1 : 0), `ClubWPT-tagged entries filtered, then 6-max stores byte-identical before/after: ${diffK.length ? 'DIFFER in ' + diffK.join(', ') : 'yes'}; Progress text ${prog0 == null ? 'unreadable' : pOk ? 'identical' : 'changed'}; switched back: ${back.ok}`);
  });
  if (p) await closePage(p);
  return cs.list();
}
