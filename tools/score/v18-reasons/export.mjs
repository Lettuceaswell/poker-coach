// v18-reasons exporter: the full reveal text of every drill spot, exactly as the app renders it.
//   node tools/score/v18-reasons/export.mjs [--out <file>] [--ids 1,2,3] [--workers 6]
// It runs the REAL app (index.html, js/app.js and everything it imports), so it keeps working whatever shape the reveal code takes:
// the app's files are served from this working tree through a routed origin (no server needed), the drill file it fetches is
// narrowed to one spot, and lib.playSpot opens Drills as a player, taps the variant's answer and reads the screen with lib.GRAB
// (every <details> opened). Variants: pick (he taps the coach's pick) and miss (he taps the best option of another action family).
// One browser context per worker (pages of one context share storage, and a reveal reads stored state). Writes out/export.json.
import fs from 'fs';
import path from 'path';
import { HERE, ROOT, VIEWPORT, chromium, loadData, answerKey, VARIANTS, playSpot, gitSha, dirty, writeJSON } from './lib.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ORIGIN = 'http://v18.local';
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

export async function exportAll({ ids = null, workers = 6, log = console.log } = {}) {
  const t0 = Date.now();
  const data = loadData(), byId = new Map(data.spots.map(s => [String(s.id), s]));
  const browser = await (await chromium()).launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
  const cache = new Map(), errors = [];
  const file = (f) => { if (!cache.has(f)) cache.set(f, fs.readFileSync(f)); return cache.get(f); };
  const newPage = async () => {
    const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const st = { cur: null };
    await ctx.route(ORIGIN + '/**', async (r) => {
      const u = new URL(r.request().url()); let rel = decodeURIComponent(u.pathname); if (rel === '/') rel = '/index.html';
      const f = path.join(ROOT, rel);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      if (rel === '/data/postflop-club-drills.json') { const j = JSON.parse(file(f)); j.spots = j.spots.filter(s => String(s.id) === st.cur); return r.fulfill({ status: 200, body: JSON.stringify(j), headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } }); }
      r.fulfill({ status: 200, body: file(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' } });
    });
    await ctx.route(/^(?!http:\/\/v18\.local)/, (r) => r.abort()); // nothing outside the app's origin
    const page = await ctx.newPage(); page.setDefaultTimeout(10000);
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(ORIGIN + '/index.html'); await page.waitForSelector('#modeCash', { state: 'attached' });
    return { page, st, ctx };
  };
  const jobs = [];
  for (const s of data.spots) { if (ids && !ids.has(String(s.id))) continue; for (const v of VARIANTS) jobs.push({ id: String(s.id), v }); }
  const total = jobs.length, spots = {}; let done = 0;
  const work = async () => {
    let P = await newPage();
    for (;;) {
      const j = jobs.shift(); if (!j) break;
      const sp = byId.get(j.id), key = answerKey(sp, j.v);
      let g = null, err = null;
      for (let attempt = 0; attempt < 2 && !g; attempt++) {
        try { P.st.cur = j.id; g = await playSpot(P.page, sp, key); }
        catch (e) { err = String(e.message || e).split('\n')[0]; if (/not served/.test(err)) break; await P.ctx.close().catch(() => {}); P = await newPage(); }
      }
      (spots[j.id] || (spots[j.id] = { id: j.id }))[j.v] = g ? { chose: key, ...g } : { chose: key, error: err };
      if (++done % 100 === 0) log(`  exported ${done}/${total}`);
    }
    await P.ctx.close();
  };
  await Promise.all(Array.from({ length: workers }, work));
  await browser.close();
  const notServed = Object.values(spots).filter(s => VARIANTS.every(v => s[v] && /not served/.test(s[v].error || ''))).map(s => s.id);
  return { gauge: 'v18-reasons', at: new Date().toISOString(), sha: gitSha(), dirty: dirty(), secs: Math.round((Date.now() - t0) / 1000), n: Object.keys(spots).length, notServed, pageErrors: [...new Set(errors)].slice(0, 20), spots };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.join(HERE, 'export.mjs')) {
  const only = arg('--ids', null) ? new Set(arg('--ids').split(',')) : null;
  const out = path.resolve(arg('--out', path.join(HERE, 'out/export.json')));
  const r = await exportAll({ ids: only, workers: +arg('--workers', 6) });
  writeJSON(out, r);
  const bad = Object.values(r.spots).filter(s => !r.notServed.includes(s.id) && VARIANTS.some(v => !s[v] || s[v].error));
  console.log(`exported ${r.n} spots x ${VARIANTS.length} variants in ${r.secs}s -> ${path.relative(ROOT, out)}; not served ${r.notServed.length}; failed ${bad.length}; page errors ${r.pageErrors.length}`);
  if (bad.length) console.log('  failed:', bad.slice(0, 5).map(s => `${s.id}: ${VARIANTS.map(v => s[v] && s[v].error).join(' / ')}`).join(' | '));
  if (r.pageErrors.length) console.log('  page errors:', r.pageErrors.slice(0, 5).join(' | '));
}
