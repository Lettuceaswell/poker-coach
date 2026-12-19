// Measurement check (not part of the frozen gauge): the console home captured exactly as tools/score/v17-console/check.mjs does it
// (same seeding, settings, clocks, GRID phase = open at 07:00 then reopen at 15:00 Chicago, same sizes, same answer key), but with
// the store given by --store. Code below is copied from check.mjs (open / settle / revisit / answerKey / section 1), unchanged
// except for the store path and the output folder, plus a consistency check (ledger vs the raw leak store) and page errors.
//   node capture.mjs --store <store.json> --out <dir>
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../../../..');
const { startServer, launch, sleep, seedScript } = await import(path.join(root, 'tools/score/v2/lib.js'));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const out = path.resolve(arg('--out')); fs.mkdirSync(out, { recursive: true });
const SIZES = [[1920, 1080], [1440, 900], [1366, 768]];
const TZ = 'America/Chicago';
const store = JSON.parse(fs.readFileSync(path.resolve(arg('--store')), 'utf8'));
{ const k = 'poker-coach-v1', d = JSON.parse(store[k] || '{}'); d.settings = { ...(d.settings || {}), table: 'clubwpt', seats: 8, coach: 'after', speed: 'fast', orbitReview: false, calibration: false, autoFold: false }; store[k] = JSON.stringify(d); }
const T = { debrief: Date.parse('2026-12-18T13:00:00Z'), grid: Date.parse('2026-12-18T21:00:00Z') };
const srv = await startServer(root), browser = await launch();
async function open(w, h, t0) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, timezoneId: TZ });
  await ctx.addInitScript(seedScript(20261218));
  const st = { ...store };
  await ctx.addInitScript((s) => { if (sessionStorage.getItem('v17')) return; localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('v17', '1'); }, st);
  const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.clock.install({ time: t0 });
  await p.goto(srv.origin + '/'); await settle(p);
  return { ctx, p };
}
async function settle(p) { await p.waitForLoadState('load'); await p.waitForFunction(() => document.querySelector('[data-console]') || document.querySelector('#menu.on') || document.querySelector('#modeCash'), null, { timeout: 20000 }).catch(() => {}); await sleep(2500); }
async function revisit(p, t) { await p.goto(srv.origin + '/manifest.webmanifest'); await p.clock.setSystemTime(t); await p.goto(srv.origin + '/'); await settle(p); }
const answerKey = (p) => p.evaluate(async () => {
  const L = await import('/js/ledger.js'), CP = await import('/js/club-post.js');
  const sum = L.summary({ scope: 'clubwpt', window: 'all' });
  const ranked = (CP.rankedLeaks() || []).slice(0, 5).map(l => ({ id: l.id, words: l.words, bbPer100Hands: l.bb, perSpot: l.perSpot, n: l.n, m: l.m, early: l.early }));
  const rt = JSON.parse(localStorage.getItem('pc-rating-v1') || '{}'), log = rt.log || [];
  const ck = JSON.parse(localStorage.getItem('pc-checkup-v1') || '{}');
  const checkups = Object.entries(ck.weeks || {}).map(([wk, w]) => ({ wk, n: (w.answers || []).length, ok: (w.answers || []).filter(a => a.ok).length, lossBB: Math.round((w.answers || []).reduce((x, a) => x + (a.lossBB || 0), 0) * 10) / 10 }));
  const days = JSON.parse(localStorage.getItem('pc-days-v1') || '{}').days || [];
  // consistency (this check only): the ledger's per-leak n / m / loss from the stored hands vs the raw pc-club-post-v1 record
  const raw = CP.data().ids, mism = [];
  for (const [id, x] of Object.entries(sum.leaks)) { const r = raw[id]; if (!r || r.n !== x.n || r.m !== x.m || Math.abs(r.loss - x.loss) > 0.05) mism.push(`${id}: ledger ${x.n}/${x.m}/${x.loss} raw ${r ? `${r.n}/${r.m}/${r.loss}` : '-'}`); }
  return { winning: { hands: sum.hands, net: sum.net, winrate: sum.winrate, graded: sum.n, right: sum.ok, mistakes: sum.m, bbLost: sum.bb, per100Hands: sum.per100Hands },
    topLeaks: ranked, nextTime: ranked.length ? `fix for the top leak: ${ranked[0].words}` : null,
    rating: { track: 'table (vs this table)', now: rt.table ? Math.round(rt.table.r) : null, band: rt.table ? Math.round(rt.table.rd) : null, entries: log.length, start: log[0] ? log[0].r0 : null, peak: log.length ? Math.round(Math.max(...log.map(x => x.r1))) : null, last5: log.slice(-5).map(x => Math.round(x.r1)), balanced: rt.balanced ? Math.round(rt.balanced.r) : null },
    checkups, daysPlayed: days, nextStepOnScreen: [...document.querySelectorAll('[data-next-step]')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean), ledgerVsRaw: mism };
});
const errs = [];
for (const [w, h] of SIZES) {
  const tag = `${w}x${h}`, { ctx, p } = await open(w, h, T.debrief);
  await revisit(p, T.grid);
  await p.screenshot({ path: path.join(out, `console-${tag}.png`) });
  if (w === 1440) fs.writeFileSync(path.join(out, 'state.json'), JSON.stringify(await answerKey(p), null, 1));
  errs.push(...p.errs.map(e => `${tag}: ${e}`)); await ctx.close();
}
fs.writeFileSync(path.join(out, 'errors.json'), JSON.stringify(errs, null, 1));
console.log('page errors:', errs.length, errs.slice(0, 3)); await browser.close(); srv.close();
