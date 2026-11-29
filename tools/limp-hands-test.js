// VAL-LIMP-003/004: the real app in headless Chromium plays seeded 6-max hands that face open-limpers.
//   node tools/limp-hands-test.js [--mode online|abort|404|offline] [--throttle 1|4] [--hands 30] [--port 8793]
//                                 [--seeds 1,2,3] [--search N] [--out file.json]
// Each hand is a fresh page whose Math.random is a seeded PRNG installed by addInitScript before any app script, so the
// hand (seat, deal, bot actions up to the hero's first decision) is a pure function of its seed. `--search N` looks for N seeds whose first hero decision faces 1-2
// open-limpers and prints them; `--seeds` replays a recorded list (the default list below was found that way).
// Checks: buttons within 5 s of every hero decision, 20 s per-hand deadline, buffered longtask observer (> 200 ms fails
// at 1x, informational at throttle > 1), no pageerror / unhandled rejection, limper spots exact after the extension
// loaded (online, offline) or approximate without it (abort, 404).
import { createRequire } from 'module';
import { spawn } from 'child_process';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const MODE = arg('mode', 'online'), THROTTLE = +arg('throttle', 1), PORT = +arg('port', 8793);
const SEARCH = +arg('search', 0), OUT = arg('out', '');
// found with --search (hero's first decision faces 1-2 open-limpers): seeds 1000.. up to 1162
const DEFAULT_SEEDS = [1002, 1007, 1009, 1017, 1019, 1027, 1031, 1037, 1040, 1055, 1059, 1067, 1072, 1079, 1080, 1081, 1086, 1089, 1092, 1106, 1115, 1116, 1122, 1126, 1128, 1133, 1140, 1150, 1159, 1162];
const SEEDS = (arg('seeds', '') ? arg('seeds', '').split(',').map(Number) : DEFAULT_SEEDS);
const HANDS = SEARCH || +arg('hands', MODE === 'online' || MODE === 'offline' ? 30 : 10);
const HAND_DEADLINE = 20000, BUTTON_DEADLINE = 5000;

const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { stdio: 'ignore' });
const stop = async (b) => { try { if (b) await Promise.race([b.close(), new Promise(r => setTimeout(r, 5000))]); } catch { } srv.kill(); };
await new Promise(r => setTimeout(r, 1200));
try { const r = await fetch(`http://127.0.0.1:${PORT}/index.html`); if (!r.ok) throw new Error(String(r.status)); } catch (e) { console.log('FAIL: server not serving this directory on port ' + PORT + ': ' + e.message); srv.kill(); process.exit(2); }

const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: MODE === 'abort' || MODE === '404' ? 'block' : 'allow' });
if (MODE === 'abort') await ctx.route('**/preflop-6-limp.bin.gz', r => r.abort());
if (MODE === '404') await ctx.route('**/preflop-6-limp.bin.gz', r => r.fulfill({ status: 404, body: 'nope' }));
const errs = [], reqs = [], lts = [], rejs = [];
let ok = true; const check = (c, m) => { if (!c) { ok = false; console.log('FAIL:', m); } };
const BTN = '#actions [data-a="call"], #actions [data-a="check"], #actions [data-a="raise"]';
const url = `http://127.0.0.1:${PORT}/`;
const INIT = (seed) => `(() => { let s = ${seed};
  Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.__lt = []; window.__rej = [];
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) { }
  window.addEventListener('unhandledrejection', e => window.__rej.push(String(e.reason && e.reason.stack || e.reason)));
})();`;
async function newPage(seed, tag) {
  const p = await ctx.newPage();
  await p.addInitScript(INIT(seed));
  p.on('pageerror', e => errs.push(`[${tag}] ` + (e.stack || e.message)));
  p.on('console', m => m.type() === 'error' && !/Failed to load resource|ERR_FAILED|404/.test(m.text()) && errs.push(`[${tag}] ` + m.text()));
  p.on('response', r => { if (/preflop-6|limp-worker/.test(r.url())) reqs.push(`[${tag}] ${r.status()} ${new URL(r.url()).pathname}`); });
  if (THROTTLE > 1) { const c = await ctx.newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE }); }
  await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.reload();
  await p.evaluate(() => { window.__poker.settings.speed = 'fast'; });
  return p;
}
const harvest = async (p, tag) => {
  const lt = await p.evaluate(() => window.__lt).catch(() => []), rj = await p.evaluate(() => window.__rej).catch(() => []);
  lts.push(...lt.map(x => [tag, ...x])); rejs.push(...rj.map(x => `[${tag}] ${x}`));
};
if (MODE === 'offline') {
  // one online load with the service worker installed and the whole precache filled, then every hand page loads offline
  const p0 = await newPage(1, 'sw-install');
  await p0.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  await p0.waitForFunction(async () => !!(await caches.match('data/preflop-6-limp.bin.gz')) && !!(await caches.match('js/limp-worker.js')), null, { timeout: 60000 });
  await harvest(p0, 'sw-install'); await p0.close();
  await ctx.setOffline(true);
  reqs.push('-- offline from here --');
}
const waitExt = MODE === 'online' || MODE === 'offline';
// One hand: fresh page, hero's first decision; returns its log.
async function playHand(seed) {
  const tag = 'seed' + seed, log = { seed, decisions: [], over: false };
  const p = await newPage(seed, tag);
  try {
    const t = Date.now();
    await p.click('#modeCash');
    let st = 'wait';
    while (Date.now() - t < HAND_DEADLINE && st === 'wait') {
      st = await p.evaluate((BTN) => [...document.querySelectorAll(BTN)].some(e => e.getBoundingClientRect().width > 0) ? 'hero' : (document.querySelector('#actions [data-a="next"]') ? 'over' : 'wait'), BTN);
      if (st === 'wait') await p.waitForTimeout(25);
    }
    const latency = Date.now() - t;
    if (st === 'hero') {
      // the extension must be loaded before the spot is read (the hero's decision waits for us)
      if (waitExt) await p.waitForFunction(() => window.__limpExtLoaded === true, null, { timeout: 30000 }).catch(() => { log.extMissing = true; });
      else await p.waitForTimeout(2500); // let a blocked/404 fetch settle
      const info = await p.evaluate(async () => {
        const coach = await import('/js/coach.js'); const g = window.__poker.game();
        const m = coach.mapSpot(g);
        const pre = g.history.filter(x => x.street === 'preflop');
        const opened = pre.some(x => x.type === 'raise');
        const limpers = opened ? 0 : pre.filter(x => x.type === 'call' && x.amount <= g.bb).length;
        return { street: g.street, q: m.quality, why: m.why, node: m.node && m.node.id, limpers, ext: !!window.__limpExtLoaded, hist: pre.map(x => x.seat + x.type[0] + x.amount).join(' ') };
      });
      info.latency = latency; log.decisions.push(info); log.over = true;
      await p.evaluate(() => window.__poker.act('fold')); // a preflop limper spot is the point; later streets would only measure the postflop solver
      await p.waitForTimeout(300);
    } else { log.stuck = await p.evaluate(() => document.querySelector('#actions').innerText.replace(/\s+/g, ' ') + ' | ' + document.querySelector('#status').innerText.slice(0, 120)); log.over = st === 'over'; }
    log.ms = Date.now() - t;
  } catch (e) { log.err = String(e.message || e).slice(0, 300); }
  await harvest(p, tag); await p.close();
  return log;
}
const hands = [], found = [];
const seeds = SEARCH ? Array.from({ length: 4000 }, (_, i) => +arg('from', 1000) + i) : SEEDS;
if (!SEARCH && seeds.length < HANDS) check(false, `need ${HANDS} seeds (--seeds or DEFAULT_SEEDS), have ${seeds.length}`);
for (let i = 0; i < seeds.length && hands.length < HANDS; i++) {
  const h = await playHand(seeds[i]);
  if (h.err || !h.over) { check(false, `hand seed ${seeds[i]} had no hero decision within ${HAND_DEADLINE} ms (${h.err || 'stuck at: ' + h.stuck})`); hands.push(h); if (!SEARCH) continue; else break; }
  if (SEARCH) { if (h.decisions.some(d => d.limpers >= 1 && d.limpers <= 2 && d.street === 'preflop')) { found.push(seeds[i]); hands.push(h); } } else hands.push(h);
}
const maxLT = lts.reduce((m, x) => Math.max(m, x[2]), 0);
const dec = hands.flatMap(h => h.decisions.map(d => ({ ...d, seed: h.seed })));
const limpDec = dec.filter(d => d.street === 'preflop' && d.limpers >= 1);
const within = limpDec.filter(d => d.limpers <= 2);
for (const h of hands) console.log(`seed ${h.seed}: ${h.ms} ms` + (h.extMissing ? ' EXT-MISSING' : '') + ' ' + h.decisions.map(d => `[${d.street} limpers=${d.limpers} ${d.q}${d.why ? ' (' + d.why + ')' : ''} node=${d.node} ext=${d.ext} buttons ${d.latency}ms | ${d.hist}]`).join(' '));
console.log(`mode=${MODE} throttle=${THROTTLE}x hands=${hands.length} hero decisions=${dec.length} limper decisions=${limpDec.length} (<=2 limpers: ${within.length})`);
console.log('max button latency ms:', dec.reduce((m, d) => Math.max(m, d.latency), 0));
console.log('longtasks [page, start, ms]:', JSON.stringify(lts), 'max', maxLT, 'ms');
console.log('requests:', reqs);
console.log('pageerrors:', errs.length ? errs : 'none', 'unhandled rejections:', rejs.length ? rejs : 'none');
if (SEARCH) console.log('FOUND SEEDS', found.join(','));
else {
  check(hands.length >= HANDS, `played ${hands.length}/${HANDS} hands`);
  check(dec.every(d => d.latency <= BUTTON_DEADLINE), 'every hero decision had buttons within 5 s');
  check(errs.length === 0 && rejs.length === 0, 'no pageerror / unhandled rejection');
  if (THROTTLE === 1) check(maxLT <= 200, `no main-thread task over 200 ms (max ${maxLT})`);
  if (waitExt) {
    check(limpDec.length >= 15, `>= 15 limper decisions (got ${limpDec.length})`);
    check(hands.every(h => !h.extMissing), 'extension loaded on every page');
    check(within.every(d => d.q === 'exact'), 'every <=2-limper spot exact: ' + JSON.stringify(within.filter(d => d.q !== 'exact')));
    if (MODE === 'online') check(reqs.some(r => /200 \/data\/preflop-6-limp\.bin\.gz/.test(r)), 'extension fetched 200 (online)');
  } else {
    check(limpDec.length >= 5, `>= 5 limper decisions (got ${limpDec.length})`);
    // without the extension a limper is walked as a fold (approximate); where that leaves the hero past the tree the app labels it off, with the limper reason
    const lab = (d) => d.q !== 'exact' && /limper/.test(d.why) && !d.ext;
    check(limpDec.every(lab), 'limper spots carry the approximate/limper label, extension not loaded: ' + JSON.stringify(limpDec.filter(d => !lab(d))));
  }
}
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ mode: MODE, throttle: THROTTLE, seeds: hands.map(h => h.seed), hands, longtasks: lts, maxLT, reqs, errs, rejs, ok }, null, 1));
await stop(b);
console.log(SEARCH ? 'search done' : ok ? 'limp-hands-test ok' : 'limp-hands-test FAIL');
process.exit(SEARCH || ok ? 0 : 1);
