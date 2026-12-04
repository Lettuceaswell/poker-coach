// 7/8-seat answer loading: normal path, worker that never answers (main-thread fallback), worker that cannot start, and a
// missing file (clear message, no endless "Loading"). Phone viewport, 4x CPU throttle. node tools/load8-check.mjs
import { startServer, launch, sleep, settingsScript } from './score/v2/lib.js';
const srv = await startServer(new URL('..', import.meta.url).pathname), br = await launch();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok', m); };
async function run(label, setup) {
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(settingsScript({ speed: 'fast', coach: 'always', table: 'clubwpt', seats: 8 }));
  if (setup) await setup(ctx);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash');
  const t0 = Date.now(); await p.click('#modeCash');
  let txt = '', stages = new Set(), done = false;
  for (let i = 0; i < 110; i++) {
    await sleep(1000);
    // act so the hero keeps getting turns (fold/check), then read the coach line
    txt = await p.evaluate(() => document.getElementById('status')?.innerText || '');
    if (/Loading the 8-player answers/.test(txt)) stages.add(txt.replace(/.*answers…\s*/s, '').slice(0, 20));
    const as = await p.evaluate(() => [...document.querySelectorAll('#actions button[data-a]')].map(b => b.dataset.a));
    if (as.includes('next')) { await p.click('#actions [data-a="next"]').catch(() => {}); continue; }
    if (/Couldn't load/.test(txt)) { done = 'error'; break; }
    if (as.length && !/Loading/.test(txt) && /Fold|Call|Raise|Check|Balanced/.test(txt)) { done = 'answers'; break; }
  }
  const secs = Math.round((Date.now() - t0) / 1000);
  const stageNow = await p.evaluate(async () => (await import('./js/coach.js')).loadStage[8] || '');
  stages.add('final:' + stageNow);
  console.log(`${label}: ${done || 'STILL LOADING'} after ${secs} s | stages seen: ${[...stages].join(' | ')} | ${txt.slice(0, 90).replace(/\n/g, ' ')}`);
  await ctx.close(); return { done, secs, stages: [...stages], errs, txt };
}
const a = await run('normal');
ok(a.done === 'answers', 'normal load reaches answers'); ok(a.errs.length === 0, 'no page errors');
const b = await run('worker never answers', ctx => ctx.route('**/js/limp-worker.js', r => r.fulfill({ contentType: 'text/javascript', body: 'self.onmessage = () => {};' })));
ok(b.done === 'answers', `worker silent: main-thread fallback reaches answers (${b.secs} s)`);
const c = await run('worker cannot start', ctx => ctx.route('**/js/limp-worker.js', r => r.fulfill({ status: 404, body: '' })));
ok(c.done === 'answers', `worker 404: fallback reaches answers (${c.secs} s)`);
const d = await run('file missing', ctx => ctx.route('**/data/preflop-8.bin.gz', r => r.fulfill({ status: 404, body: '' })));
ok(d.done === 'error' && /Couldn't load the 8-player answers/.test(d.txt), 'missing file: clear message instead of endless loading');
ok(a.stages.includes('final:ready') && b.stages.includes('final:ready'), 'load progress reaches "ready" (normal and fallback)');
await br.close(); srv.close(); console.log(fails ? `load8-check: ${fails} FAIL` : 'load8-check OK'); process.exit(fails ? 1 : 0);
